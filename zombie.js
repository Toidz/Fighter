// Chế độ Zombie Apocalypse (map "zombie") – chạy trên server: nhiệm vụ từng khu, wave, 8 loại zombie, 6 boss,
// cổng khoá, nhà an toàn, hồi sinh, nhiễm virus, EXP / cấp độ, chế tạo, ngày / đêm.
// server.js gọi: setup → start → tick / onDeath / checkEnd / noise / craft.
module.exports = function createZombie(A) {
  const { S, C, now } = A;
  const ZM = S.ZM, T = ZM.types;
  const TEAM = 9; // zombie, boss và ổ lây nhiễm cùng một phe (không đánh nhau)
  const r2 = (v) => Math.round(v * 100) / 100;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

  const humans = (room) => [...room.players.values()].filter((p) => !p.bot);
  const living = (room) => [...room.players.values()].filter((p) => p.alive);
  const zombies = (room) => { const a = []; for (const m of room.mobs.values()) if (m.alive && m.kind === 'zm') a.push(m); return a; };
  const msg = (room, text, color) => A.bcast(room, { t: 'zmsg', text, c: color || '' });
  const fx = (room, o) => A.bcast(room, { t: 'zfx', ...o });
  const isNight = (room) => room.zm.night;
  // sức mạnh của đội: nhân vật nguyên tác (7000 máu, 100 tấn công) tính gấp 3
  const power = (room) => Math.max(1, [...room.players.values()].reduce((s, p) => s + (S.SIG_WEAPON[p.profile.outfit] ? 3 : 1), 0));
  const zHpMul = (room) => ([...room.players.values()].some((p) => S.SIG_WEAPON[p.profile.outfit]) ? 2.5 : 1) * (1 + 0.2 * (room.players.size - 1)) * (1 + 0.12 * room.zm.stage);

  /* ------------------------------------------------------------ Khởi tạo */
  function setup(room) { // trước khi xếp chỗ: cả phòng là một đội
    for (const p of room.players.values()) p.team = 0;
    room.mapKey = 'zombie@0';
  }
  function start(room) {
    const t = room.goAt;
    room.zm = { stage: 0, phase: 'explore', wave: 0, queue: 0, waveAt: 0, waveEnd: 0, kills: 0, quota: 0, obj: [], lives: 3 + 2 * humans(room).length, lv: 1, exp: 0, parts: 2,
      pools: [], traps: [], boss: null, nextSpawn: t + 2000, nextSync: 0, nextSec: t + 1000, born: t, night: false, checkpoint: 0 };
    for (const p of room.players.values()) { p.inf = 0; p.respawnAt = 0; }
    beginStage(room, 0, t);
  }
  function beginStage(room, i, t) {
    const z = room.zm, Z = ZM.zones[i];
    z.stage = i; z.phase = 'explore'; z.kills = 0; z.quota = 8 + i * 3; z.wave = 0; z.queue = 0; z.boss = null;
    z.obj = Z.obj.pts.map(([x, zz]) => ({ x, z: zz, p: 0, done: false, mob: 0 }));
    if (Z.obj.k === 'node') for (const o of z.obj) o.mob = spawnNode(room, o.x, o.z, 2500, t).id;
    if (i > 0) msg(room, '🔓 Đã mở cổng: ' + Z.name + ' – ' + Z.vn + ' (' + Z.diff + ')', '#ffd75a');
    else msg(room, '🏚️ ' + Z.name + ' – tìm người sống sót và thuốc giải!', '#ffd75a');
  }

  /* ------------------------------------------------------------ Sinh quái */
  function baseMob(room, kind, x, z, hp, rad, h) {
    return { id: A.nextId(), mob: true, kind, sw: '', owner: 0, team: TEAM, x, y: 0, z, yaw: rnd(-3, 3), sp: 0, flags: 0, hp, maxHp: hp, rad, h, alive: true,
      nextAtk: 0, kx: 0, kz: 0, lastAtkAt: 0, lastHitAt: 0, dmgMul: 1, alertUntil: 0, path: null };
  }
  function add(room, m) { S.resolveCircles(A.mapOf(room), m, m.rad); room.mobs.set(m.id, m); A.bcast(room, { t: 'mob', ...A.mobInfo(m) }); return m; }
  function spawnZ(room, type, x, z, extra) {
    const K = T[type], m = baseMob(room, 'zm', x, z, Math.round(K.hp * zHpMul(room)), K.rad, K.h);
    m.zt = m.sw = type; m.skillAt = now() + rnd(2000, 5000); m.minDef = K.def || 0; m.wan = 0;
    Object.assign(m, extra || {});
    return add(room, m);
  }
  function spawnNode(room, x, z, hp) {
    const m = baseMob(room, 'zm', x, z, Math.round(hp * zHpMul(room)), 1.3, 3);
    m.zt = m.sw = 'node'; m.node = true;
    return add(room, m);
  }
  function pickType(zi) {
    const tb = ZM.spawnTable[zi]; let sum = 0; for (const [, w] of tb) sum += w;
    let r = Math.random() * sum; for (const [k, w] of tb) if ((r -= w) <= 0) return k;
    return 'walker';
  }
  // điểm sinh quái trong khu zi: không kẹt vật cản, cách người chơi ≥ 12 m, ngoài nhà an toàn
  function spot(room, zi, near) {
    const map = A.mapOf(room), Z = ZM.zones[zi], ps = living(room);
    for (let i = 0; i < 40; i++) {
      let x, z;
      if (near && i < 30) { const a = Math.random() * 6.28, d = rnd(13, 26); x = near.x + Math.sin(a) * d; z = near.z + Math.cos(a) * d; } else { x = Z.x + rnd(-27, 27); z = Z.z + rnd(-27, 27); }
      if (S.zmZoneAt(x, z) !== zi || Math.abs(x - Z.x) > 28 || Math.abs(z - Z.z) > 28) continue;
      if (Math.hypot(x - Z.safe[0], z - Z.safe[1]) < 12) continue;
      if (ps.some((p) => Math.hypot(p.x - x, p.z - z) < 12)) continue;
      if (map.cols.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 0.9)) continue;
      return [x, z];
    }
    return null;
  }
  function trySpawn(room, t, alerted) {
    const z = room.zm, ps = living(room); if (!ps.length) return false;
    const inStage = ps.filter((p) => S.zmZoneAt(p.x, p.z) === z.stage);
    const near = inStage.length ? A.rand(inStage) : A.rand(ps);
    let zi = S.zmZoneAt(near.x, near.z); if (zi < 0 || zi > z.stage) zi = z.stage;
    if (alerted) zi = z.stage;
    const s = spot(room, zi, near); if (!s) return false;
    spawnZ(room, pickType(zi), s[0], s[1], alerted ? { alertUntil: t + 120000, wave: true } : null);
    return true;
  }

  /* ------------------------------------------------------------ Sát thương */
  // đòn của zombie / boss: theo % máu tối đa (người 500 máu hay nhân vật 7000 máu đều đau như nhau), vẫn đỡ được bằng khiên
  function zHit(room, m, tg, pct, knock, wk, eff) {
    if (!tg.alive) return;
    const dx = tg.x - m.x, dz = tg.z - m.z, d = Math.hypot(dx, dz) || 1;
    const mul = (isNight(room) ? 1.3 : 1) * (m.rage || 1) * (1 + 0.06 * room.zm.stage);
    const before = tg.hp;
    A.damage(room, m, tg, ((tg.mob ? 800 : tg.maxHp) * pct * mul) / C.DMGX, dx / d, dz / d, knock || 0, wk || 'zombie', eff ? { eff } : undefined);
    if (!tg.mob && tg.hp < before) infect(room, tg, m.zt === 'abom' || m.kind === 'boss' ? 6 : m.zt === 'crawler' || m.zt === 'bloater' ? 5 : 2);
  }
  function infect(room, p, n) {
    const old = p.inf || 0; p.inf = Math.min(100, old + n);
    if (old < 50 && p.inf >= 50 && !p.bot) A.send(p, { t: 'zmsg', text: '☣️ Bạn đang nhiễm virus! Về nhà an toàn hoặc chế thuốc (phím 4)', c: '#b8ff3a' });
    if (old < 100 && p.inf >= 100 && !p.bot) A.send(p, { t: 'zmsg', text: '☠️ Nhiễm nặng – máu đang tụt! Dùng thuốc ngay!', c: '#ff4a4a' });
  }
  function areaPct(room, m, x, z, r, pct, knock, wk, eff, hit) {
    for (const tg of A.targets(room)) {
      if (A.friendly(m, tg) || tg.y > 2.5) continue;
      if (hit && hit.has(tg.id)) continue;
      if (Math.hypot(tg.x - x, tg.z - z) > r + (tg.rad || C.PLAYER_R)) continue;
      if (hit) hit.add(tg.id);
      zHit(room, m, tg, pct, knock, wk, eff);
    }
  }
  function linePct(room, m, x, z, yaw, len, width, pct, knock, wk, eff) {
    const sx = Math.sin(yaw), sz = Math.cos(yaw);
    for (const tg of A.targets(room)) {
      if (A.friendly(m, tg) || tg.y > 2.5) continue;
      const dx = tg.x - x, dz = tg.z - z, u = dx * sx + dz * sz, v = Math.abs(dx * sz - dz * sx);
      if (u < 0 || u > len || v > width / 2 + (tg.rad || C.PLAYER_R)) continue;
      zHit(room, m, tg, pct, knock, wk, eff);
    }
  }
  const later = (room, ms, fn) => room.actions.push({ at: now() + ms, fn });
  // vòng báo trước rồi mới gây sát thương
  function warnCircle(room, m, x, z, r, delay, pct, knock, c, after) {
    fx(room, { k: 'warn', x: r2(x), z: r2(z), r, d: delay / 1000, c });
    later(room, delay, () => { if (!m.alive) return; fx(room, { k: 'boom', x: r2(x), z: r2(z), r, c }); areaPct(room, m, x, z, r, pct, knock, 'boss_' + (m.bt || '')); if (after) after(); });
  }
  function warnLine(room, m, yaw, len, width, delay, pct, knock, c, eff) {
    const x = m.x, z = m.z;
    fx(room, { k: 'line', x: r2(x), z: r2(z), yaw: r2(yaw), len, w: width, d: delay / 1000, c });
    later(room, delay, () => { if (!m.alive) return; fx(room, { k: 'tracer', x: r2(x), z: r2(z), yaw: r2(yaw), len, c }); linePct(room, m, x, z, yaw, len, width, pct, knock, 'boss_' + (m.bt || ''), eff); });
  }
  function pool(room, m, x, z, r, ms, c) {
    room.zm.pools.push({ x, z, r, until: now() + ms, next: now() + 600, m });
    fx(room, { k: 'pool', x: r2(x), z: r2(z), r, d: ms / 1000, c: c || '#7ad83a' });
  }

  /* ------------------------------------------------------------ AI zombie */
  function walk(room, m, tx, tz, speed, dt, t, map) {
    let mx, mz;
    if (S.lineBlocked(map, m.x, m.z, tx, tz) && Math.hypot(tx - m.x, tz - m.z) < 45) [mx, mz] = A.steer(m, tx, tz, t, map);
    else { const l = Math.hypot(tx - m.x, tz - m.z) || 1; mx = (tx - m.x) / l; mz = (tz - m.z) / l; }
    for (const o of room.mobs.values()) {
      if (o === m || !o.alive) continue;
      const dx = m.x - o.x, dz = m.z - o.z, d = Math.hypot(dx, dz), min = m.rad + o.rad;
      if (d < min && d > 1e-3) { mx += (dx / d) * 0.9; mz += (dz / d) * 0.9; }
    }
    A.moveMob(m, mx, mz, speed * (isNight(room) ? 1.22 : 1) * (t < (m.slowUntil || 0) ? 0.5 : 1), dt, t, speed > 4 ? 1.4 : 0.8);
  }
  const face = (m, tg, dt, k) => { let d = Math.atan2(tg.x - m.x, tg.z - m.z) - m.yaw; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; m.yaw += Math.max(-k * dt, Math.min(k * dt, d)); };
  function zombieThink(room, m, dt, t, map) {
    if (m.node) { m.sp = 0; return; }
    const K = T[m.zt], night = isNight(room);
    if (m.lastHitAt && t - m.lastHitAt < 100) m.alertUntil = Math.max(m.alertUntil, t + 8000);
    const alert = t < m.alertUntil;
    let see = m.zt === 'runner' ? 20 : 15; if (night) see *= 1.4;
    if (m.zt === 'crawler' && !m.woke) see = 7; // phục kích
    const tg = A.nearestFoe(room, m, t, alert ? 90 : see);
    if (!tg) { // lang thang
      if (m.zt === 'crawler' && !m.woke) { m.sp = 0; return; }
      if (t > m.wan) { m.wan = t + rnd(2500, 6000); m.wx = Math.random() < 0.5 ? null : m.x + rnd(-7, 7); m.wz = m.z + rnd(-7, 7); }
      if (m.wx == null || Math.hypot(m.wx - m.x, m.wz - m.z) < 1) { m.sp = 0; return; }
      m.yaw = Math.atan2(m.wx - m.x, m.wz - m.z); walk(room, m, m.wx, m.wz, K.speed * 0.35, dt, t, map); return;
    }
    if (m.zt === 'crawler' && !m.woke) { m.woke = true; m.lunge = t + 700; fx(room, { k: 'burst', x: r2(m.x), z: r2(m.z), c: '#3a2a1a' }); }
    const d = dist(m, tg), reach = K.range + (tg.rad || C.PLAYER_R) - C.PLAYER_R;
    face(m, tg, dt, 8);
    if (t >= m.skillAt && zombieSkill(room, m, tg, d, t)) return;
    if (t < (m.busyUntil || 0)) { m.sp = 0; return; }
    const wall = S.lineBlocked(map, m.x, m.z, tg.x, tg.z);
    if (d > reach * 0.85 || wall) walk(room, m, tg.x, tg.z, K.speed * (t < (m.lunge || 0) ? 2 : 1), dt, t, map);
    else m.sp = 0;
    if (!wall && d < reach + 0.2 && t >= m.nextAtk && Math.abs(tg.y - m.y) < 2) {
      m.nextAtk = t + K.cd; m.lastAtkAt = t;
      A.bcast(room, { t: 'matk', id: m.id, w: 'fist' });
      later(room, 320, () => { if (m.alive && t + 320 >= (m.stunUntil || 0) && tg.alive && dist(m, tg) < reach + 0.9) zHit(room, m, tg, K.pct, m.zt === 'tank' || m.zt === 'abom' ? 9 : 2); });
    }
  }
  function zombieSkill(room, m, tg, d, t) {
    const z = room.zm;
    if (m.zt === 'screamer') {
      if (d > 15) return false;
      m.skillAt = t + 11000; m.busyUntil = t + 900;
      fx(room, { k: 'scream', id: m.id, x: r2(m.x), z: r2(m.z), r: 14 });
      for (const o of zombies(room)) if (dist(m, o) < 30) o.alertUntil = t + 10000;
      tg.invisUntil = 0; // làm lộ vị trí
      if (zombies(room).length < 34) for (let i = 0; i < 3; i++) { const a = i * 2.1 + Math.random(); spawnZ(room, i ? 'walker' : 'runner', m.x + Math.sin(a) * 3, m.z + Math.cos(a) * 3, { alertUntil: t + 15000 }); }
      return true;
    }
    if (m.zt === 'tank') {
      if (d > 4.5) return false;
      m.skillAt = t + 8000; m.busyUntil = t + 1200; A.bcast(room, { t: 'matk', id: m.id, w: 'fist' });
      warnCircle(room, m, m.x, m.z, 4.5, 900, 0.18, 14, '#ff9a3a');
      return true;
    }
    if (m.zt === 'abom') { // nhiều đòn: đập đất · nhổ axit · vồ tới
      m.skillAt = t + 6000; m.busyUntil = t + 1200;
      const n = (m.combo = ((m.combo || 0) + 1) % 3);
      if (n === 0 && d < 8) warnCircle(room, m, m.x, m.z, 5.5, 900, 0.18, 14, '#ff4a6a');
      else if (n === 1) { const x = tg.x, zz = tg.z; fx(room, { k: 'warn', x: r2(x), z: r2(zz), r: 3, d: 0.9, c: '#9ae83a' }); later(room, 900, () => { if (m.alive) pool(room, m, x, zz, 3, 6000); }); }
      else { const yaw = Math.atan2(tg.x - m.x, tg.z - m.z); charge(room, m, yaw, Math.min(14, d + 3), 2.6, 800, 0.16, '#ff4a6a'); }
      return true;
    }
    return false;
  }
  function charge(room, m, yaw, len, width, delay, pct, c) {
    const map = A.mapOf(room), L = Math.max(2, S.lineLen(map, m.x, m.z, yaw, len));
    fx(room, { k: 'line', x: r2(m.x), z: r2(m.z), yaw: r2(yaw), len: L, w: width, d: delay / 1000, c });
    m.busyUntil = now() + delay + 600; m.yaw = yaw;
    later(room, delay, () => { if (m.alive) m.dash = { yaw, fx: m.x, fz: m.z, len: L, start: now(), end: now() + 380, width, pct, hit: new Set() }; });
  }
  function dashTick(room, m, t) {
    const d = m.dash, u = Math.min(1, (t - d.start) / (d.end - d.start));
    m.x = d.fx + Math.sin(d.yaw) * d.len * u; m.z = d.fz + Math.cos(d.yaw) * d.len * u; m.sp = 1.5;
    areaPct(room, m, m.x, m.z, d.width / 2 + 0.4, d.pct, 14, m.bt ? 'boss_' + m.bt : 'zombie', null, d.hit);
    if (u >= 1) m.dash = null;
  }

  /* ------------------------------------------------------------ Boss */
  // mỗi chiêu: k, cd, min/max tầm, ph = chỉ dùng từ pha này
  const BOSS_SKILLS = {
    zbrute: [{ k: 'slam', cd: 7000, max: 7, r: 7 }, { k: 'charge', cd: 9000, min: 6, max: 22 }],
    zqueen: [{ k: 'scream', cd: 11000, max: 11 }, { k: 'summon', cd: 15000, types: ['runner', 'walker', 'runner', 'walker', 'screamer'] }, { k: 'spikes', cd: 6000, max: 22 }],
    zcolonel: [{ k: 'gun', cd: 7000, max: 30 }, { k: 'grenade', cd: 9000, max: 30 }, { k: 'shield', cd: 20000 }, { k: 'summon', cd: 18000, types: ['armored', 'armored', 'armored'] }],
    zstalker: [{ k: 'burrow', cd: 8000, max: 40 }, { k: 'cloak', cd: 16000 }, { k: 'charge', cd: 7000, min: 5, max: 18 }],
    zexperiment: [{ k: 'poison', cd: 7000, max: 30 }, { k: 'slam', cd: 9000, max: 7.5, r: 7.5 }, { k: 'regen', cd: 24000 }, { k: 'charge', cd: 11000, min: 7, max: 20, ph: 2 }],
    zapoc: [{ k: 'summon', cd: 16000, types: ['runner', 'runner', 'walker', 'walker', 'crawler', 'armored'] }, { k: 'disease', cd: 10000, max: 34 }, { k: 'slam', cd: 9000, max: 9, r: 9 }, { k: 'charge', cd: 10000, min: 7, max: 26, ph: 2 }, { k: 'spikes', cd: 8000, max: 30, ph: 2 }, { k: 'grenade', cd: 11000, max: 34, ph: 3 }],
  };
  function spawnBoss(room, bt, t) {
    const z = room.zm, B = ZM.bosses[bt], Z = ZM.zones[z.stage], P = power(room);
    const hp = Math.round(B.hp * (0.55 + 0.45 * P));
    const m = baseMob(room, 'boss', Z.arena[0], Z.arena[1], hp, B.rad, B.h);
    Object.assign(m, { bt, name: S.BOSSES[bt].name, atk: Math.round(B.pct * 100), def: 40 + z.stage * 12, home: { x: Z.arena[0], z: Z.arena[1] }, next: {}, phase: 1, spawnAt: t, dmgBy: {}, nextAtk: t + 2500, godUntil: t + 2000 });
    BOSS_SKILLS[bt].forEach((K, i) => { m.next[K.k] = t + 3500 + i * 1800; });
    z.boss = add(room, m);
    msg(room, S.BOSSES[bt].icon + ' BOSS XUẤT HIỆN: ' + S.BOSSES[bt].name.toUpperCase(), '#ff5a4a');
    A.bcast(room, { t: 'bsk', id: m.id, k: 'slam', x: r2(m.x), z: r2(m.z), r: 5, d: 1.5 });
  }
  function bossThink(room, m, dt, t, map) {
    const B = ZM.bosses[m.bt];
    if (m.dash) return dashTick(room, m, t);
    if (m.burrow) return burrowTick(room, m, t);
    // chuyển pha
    const ratio = m.hp / m.maxHp;
    if (m.bt === 'zapoc') { if (ratio < 0.66 && m.phase === 1) apocPhase(room, m, 2, t); else if (ratio < 0.33 && m.phase === 2) apocPhase(room, m, 3, t); }
    else if (ratio < 0.5 && m.phase === 1) {
      m.phase = 2; m.rage = 1.2;
      A.bcast(room, { t: 'benrage', id: m.id });
      if (m.bt === 'zexperiment') { m.rad *= 1.15; fx(room, { k: 'mutate', id: m.id }); msg(room, '🧬 Biohazard Experiment biến đổi hình dạng!', '#b8ff3a'); }
      else msg(room, '🔥 ' + m.name + ' nổi giận – giai đoạn 2!', '#ff5a4a');
    }
    if (m.cores) { // đang được ổ lây nhiễm che chở
      if (!m.cores.some((id) => { const c = room.mobs.get(id); return c && c.alive; })) { m.cores = null; m.godUntil = 0; msg(room, '💥 Điểm yếu đã bị phá – tấn công The Apocalypse!', '#ffd75a'); }
      else m.godUntil = t + 500;
    }
    if (m.regenEnd > t) { m.hp = Math.min(m.maxHp, m.hp + m.maxHp * 0.015 * dt); if (t > m.regenFx) { m.regenFx = t + 700; A.bcast(room, { t: 'mrg', id: m.id, hp: Math.ceil(m.hp) }); } }
    // chỉ đuổi người trong khu của mình; không còn ai thì về chỗ cũ
    const Z = ZM.zones[room.zm.stage];
    let tg = null, bd = 1e9;
    for (const o of A.targets(room)) {
      if (A.friendly(m, o) || Math.abs(o.x - Z.x) > 31 || Math.abs(o.z - Z.z) > 31) continue;
      const d = dist(m, o);
      if (o.invisUntil > t && d > 3) continue;
      if (d < bd) { bd = d; tg = o; }
    }
    if (!tg) {
      if (dist(m, m.home) > 1.5) { m.yaw = Math.atan2(m.home.x - m.x, m.home.z - m.z); walk(room, m, m.home.x, m.home.z, B.speed, dt, t, map); } else m.sp = 0;
      return;
    }
    if (t < (m.busyUntil || 0)) { m.sp = 0; return; }
    face(m, tg, dt, 6);
    const cdm = m.rage ? 0.75 : 1;
    for (const K of BOSS_SKILLS[m.bt]) {
      if (t < m.next[K.k] || (K.ph && m.phase < K.ph) || (K.max && bd > K.max) || (K.min && bd < K.min)) continue;
      m.next[K.k] = t + K.cd * cdm;
      bossSkill(room, m, K, tg, bd, t);
      return;
    }
    const reach = B.range;
    const wall = S.lineBlocked(map, m.x, m.z, tg.x, tg.z);
    if (bd > reach * 0.8 || wall) walk(room, m, tg.x, tg.z, B.speed * (m.rage ? 1.25 : 1), dt, t, map); else m.sp = 0;
    if (!wall && bd < reach + 0.3 && t >= m.nextAtk) {
      m.nextAtk = t + 1500 * cdm; m.lastAtkAt = t;
      A.bcast(room, { t: 'matk', id: m.id, w: 'fist' });
      later(room, 350, () => { if (m.alive && tg.alive && dist(m, tg) < reach + 1) zHit(room, m, tg, B.pct, 8, 'boss_' + m.bt); });
    }
  }
  function apocPhase(room, m, n, t) {
    m.phase = n; m.rage = 1 + 0.15 * (n - 1);
    fx(room, { k: 'mutate', id: m.id });
    A.bcast(room, { t: 'benrage', id: m.id });
    const Z = ZM.zones[room.zm.stage];
    m.cores = [[-13, -8], [13, -8], [0, 13]].map(([dx, dz]) => spawnNode(room, Z.arena[0] + dx, Z.arena[1] + dz, 1200).id);
    m.godUntil = t + 1000;
    msg(room, '💀 The Apocalypse biến đổi (giai đoạn ' + n + ')! Phá 3 điểm yếu 🦠 để gây sát thương', '#ff3a3a');
  }
  function bossSkill(room, m, K, tg, bd, t) {
    const yaw = Math.atan2(tg.x - m.x, tg.z - m.z), foes = living(room).filter((p) => dist(p, m) < (K.max || 30));
    m.yaw = yaw; m.lastAtkAt = t;
    if (K.k === 'slam') { m.busyUntil = t + 1500; A.bcast(room, { t: 'matk', id: m.id, w: 'fist' }); warnCircle(room, m, m.x, m.z, K.r, 1100, 0.22, 16, '#ff9a3a'); }
    else if (K.k === 'charge') charge(room, m, yaw, bd + 6, m.rad * 2 + 1, 850, 0.2, '#ff3a3a');
    else if (K.k === 'scream') {
      m.busyUntil = t + 1600; fx(room, { k: 'warn', x: r2(m.x), z: r2(m.z), r: 11, d: 1.1, c: '#ff6ac8' });
      later(room, 1100, () => { if (!m.alive) return; fx(room, { k: 'scream', id: m.id, x: r2(m.x), z: r2(m.z), r: 11 }); areaPct(room, m, m.x, m.z, 11, 0.06, 4, 'boss_' + m.bt, { stun: 1500 }); });
    } else if (K.k === 'summon') {
      m.busyUntil = t + 1000; fx(room, { k: 'scream', id: m.id, x: r2(m.x), z: r2(m.z), r: 8 });
      const n = Math.max(0, Math.min(K.types.length, 26 - zombies(room).length));
      for (let i = 0; i < n; i++) { const a = (i / n) * 6.28; spawnZ(room, K.types[i], m.x + Math.sin(a) * 4, m.z + Math.cos(a) * 4, { alertUntil: t + 60000 }); }
    } else if (K.k === 'spikes') { m.busyUntil = t + 1100; for (const o of [-0.5, -0.25, 0, 0.25, 0.5]) warnLine(room, m, yaw + o, 22, 1.2, 800, 0.11, 6, '#ff6ac8'); }
    else if (K.k === 'gun') {
      m.busyUntil = t + 2300;
      for (let i = 0; i < 6; i++) later(room, i * 320, () => { if (m.alive && tg.alive) { m.yaw = Math.atan2(tg.x - m.x, tg.z - m.z); A.bcast(room, { t: 'matk', id: m.id, w: 'fist' }); warnLine(room, m, m.yaw, 32, 1.1, 380, 0.055, 2, '#ffd24a'); } });
    } else if (K.k === 'grenade') { m.busyUntil = t + 900; for (const p of foes) warnCircle(room, m, p.x, p.z, 3.6, 1300, 0.18, 10, '#ff7a2a'); }
    else if (K.k === 'shield') { m.armor = m.maxHp * 0.07; m.armorUntil = t + 9000; fx(room, { k: 'shield', id: m.id, d: 9 }); msg(room, '🛡️ Colonel Mutant bật lớp giáp!', '#8ac86a'); }
    else if (K.k === 'burrow') {
      const map = A.mapOf(room), pos = { x: tg.x, y: 0, z: tg.z }; S.resolveCircles(map, pos, m.rad);
      m.burrow = { fx: m.x, fz: m.z, tx: pos.x, tz: pos.z, start: t, end: t + 1700 }; m.godUntil = t + 1700;
      fx(room, { k: 'burst', x: r2(m.x), z: r2(m.z), c: '#2a2a3a' });
      fx(room, { k: 'warn', x: r2(pos.x), z: r2(pos.z), r: 4.5, d: 1.7, c: '#8a8aff' });
    } else if (K.k === 'cloak') { fx(room, { k: 'cloak', id: m.id, d: 5 }); m.invisUntil = t + 5000; }
    else if (K.k === 'poison' || K.k === 'disease') {
      m.busyUntil = t + 800;
      const r = K.k === 'disease' ? 5.5 : 3.6, c = K.k === 'disease' ? '#b02a4a' : '#7ad83a';
      for (const p of foes.slice(0, 4)) { const x = p.x, z = p.z; fx(room, { k: 'warn', x: r2(x), z: r2(z), r, d: 1.1, c }); later(room, 1100, () => { if (m.alive) pool(room, m, x, z, r, 9000, c); }); }
    } else if (K.k === 'regen') {
      if (m.hp > m.maxHp * 0.85) return;
      m.regenEnd = t + 4000; m.regenFx = t; msg(room, '🩸 Biohazard Experiment đang tái tạo – dồn sát thương!', '#b8ff3a');
    }
  }
  function burrowTick(room, m, t) {
    const b = m.burrow, u = Math.min(1, (t - b.start) / (b.end - b.start));
    m.x = b.fx + (b.tx - b.fx) * u; m.z = b.fz + (b.tz - b.fz) * u; m.y = u >= 1 ? 0 : -6; m.sp = 0;
    if (u >= 1) {
      m.burrow = null; m.busyUntil = t + 600;
      fx(room, { k: 'boom', x: r2(m.x), z: r2(m.z), r: 4.5, c: '#8a8aff' });
      areaPct(room, m, m.x, m.z, 4.5, 0.22, 14, 'boss_' + m.bt);
      for (const p of living(room)) if (dist(p, m) < 4.5) A.knockUp(room, p, 900);
    }
  }

  function bossReward(room, m) {
    const z = room.zm, ps = [...room.players.values()];
    const bump = (p, k, n) => { p.st[k] += n; p.maxHp = A.maxHpOf(p); A.bcast(room, { t: 'stat', id: p.id, k, st: p.st, mh: p.maxHp, hp: p.hp }); };
    A.addDrop(room, S.BOSSES[m.bt].drop, m.x, m.z);
    for (const p of ps) {
      if (m.bt === 'zbrute') bump(p, 'def', 40);
      else if (m.bt === 'zstalker') bump(p, 'atk', 25);
      else if (m.bt === 'zexperiment') { p.inf = 0; bump(p, 'hp', Math.round(S.baseHp(p) * 0.25)); p.hp = p.maxHp; }
      else if (m.bt === 'zqueen') A.addDrop(room, A.rand(A.RARE), m.x + rnd(-2, 2), m.z + rnd(-2, 2));
    }
    z.parts += 5; z.lives += 2;
    msg(room, '🏆 Hạ ' + m.name + '! Thưởng: ' + ZM.bosses[m.bt].reward + ' · +2 mạng', '#ffd75a');
  }

  /* ------------------------------------------------------------ Sự kiện */
  function onDeath(room, m, by) {
    const z = room.zm, t = now(); if (!z) return;
    if (m.kind === 'boss') {
      A.recordBossKill(room, m, by);
      for (const o of zombies(room)) { o.alive = false; o.deadAt = t; A.bcast(room, { t: 'mdead', id: o.id, by: 0 }); }
      z.pools = []; bossReward(room, m); gainExp(room, 300 + z.stage * 150);
      if (z.stage >= ZM.zones.length - 1) { z.phase = 'win'; A.endGame(room, { zm: 1, win: 1, w: null, team: 0 }); return; }
      // mở cổng sang khu tiếp theo
      const next = z.stage + 1;
      room.mapKey = 'zombie@' + next;
      A.bcast(room, { t: 'zgate', open: next });
      beginStage(room, next, t);
      return;
    }
    if (m.kind !== 'zm') return;
    if (m.node) { const o = z.obj.find((q) => q.mob === m.id); if (o) { o.done = true; o.p = 1; msg(room, '🦠 Đã phá một ổ lây nhiễm!', '#ffd75a'); } return; }
    const K = T[m.zt];
    z.kills++;
    gainExp(room, K.exp);
    if (Math.random() < (m.zt === 'tank' || m.zt === 'abom' ? 1 : 0.3)) z.parts += m.zt === 'abom' ? 3 : 1;
    const roll = Math.random();
    if (roll < 0.07) drop(room, 'hp', m.x, m.z); else if (roll < 0.14) drop(room, 'ammo', m.x, m.z); else if (roll < 0.165 || m.zt === 'abom') A.addDrop(room, A.rollWeapon(), m.x, m.z);
    if (m.zt === 'bloater') { // phát nổ + vùng độc
      fx(room, { k: 'boom', x: r2(m.x), z: r2(m.z), r: 4, c: '#a8c84a' });
      areaPct(room, m, m.x, m.z, 4, 0.16, 12, 'zombie');
      pool(room, m, m.x, m.z, 3.4, 7000);
    }
  }
  function drop(room, k, x, z) {
    const pk = { id: room.pkseq++, k, x: r2(x), z: r2(z), on: true, at: Infinity, once: true, dyn: true };
    room.pk.push(pk); A.bcast(room, { t: 'pkadd', id: pk.id, k, x: pk.x, z: pk.z });
    if (room.pk.length > 160) room.pk = room.pk.filter((q) => !(q.dyn && !q.on));
  }
  function gainExp(room, n) {
    const z = room.zm; z.exp += n;
    while (z.exp >= need(z)) {
      z.exp -= need(z); z.lv++;
      for (const p of room.players.values()) {
        p.st.atk += 4; p.st.hp += Math.round(S.baseHp(p) * 0.04); p.maxHp = A.maxHpOf(p);
        if (p.alive) p.hp = Math.min(p.maxHp, p.hp + p.maxHp * 0.3);
        A.bcast(room, { t: 'stat', id: p.id, k: 'atk', st: p.st, mh: p.maxHp, hp: p.hp });
      }
      msg(room, '⬆️ Cả đội lên cấp ' + z.lv + ' (+tấn công, +máu)', '#7ad8ff');
    }
  }
  const need = (z) => 100 + z.lv * 70;

  // tiếng súng: zombie quanh đó nghe thấy và kéo đến
  function noise(room, att) {
    const t = now(); if (!room.zm || t < (att.noiseAt || 0)) return;
    att.noiseAt = t + 1200;
    for (const o of zombies(room)) if (!o.node && dist(o, att) < 32) { o.alertUntil = t + 9000; o.woke = true; }
  }

  function craft(room, p, k) {
    const z = room.zm, R = ZM.craft[k]; if (!z || !R || !p.alive) return;
    if (now() < (p.craftAt || 0)) return;
    if (z.parts < R.cost) return A.send(p, { t: 'zmsg', text: 'Thiếu linh kiện (cần ' + R.cost + ')', c: '#ff8a8a' });
    p.craftAt = now() + 1200; z.parts -= R.cost;
    if (k === 'med') { p.inf = 0; p.hp = Math.min(p.maxHp, p.hp + p.maxHp * 0.5); A.bcast(room, { t: 'rg', id: p.id, hp: Math.ceil(p.hp) }); }
    else if (k === 'ammo') { for (let s = 0; s < 2; s++) { const w = A.WEAPONS[p.profile.weapons[s]]; if (w && w.type === 'ranged') { p.ammo[s] += 20; A.sendAmmo(p, s, 20); } } }
    else if (k === 'trap') { z.traps.push({ x: p.x, z: p.z, by: p.id, at: now() + 900 }); if (z.traps.length > 8) z.traps.shift(); }
  }

  // người chơi gục: còn mạng thì 8 giây sau hồi sinh ở nhà an toàn
  function checkEnd(room) {
    const z = room.zm; if (!z || room.state !== 'playing') return;
    const t = now();
    for (const p of room.players.values()) {
      if (p.alive || p.respawnAt) continue;
      if (p.bot) p.respawnAt = t + 8000;
      else if (z.lives > 0) { z.lives--; p.respawnAt = t + 8000; }
      else p.respawnAt = -1;
    }
    const hs = humans(room);
    if (hs.length && hs.every((p) => !p.alive && p.respawnAt < 0)) A.endGame(room, { zm: 1, win: 0, w: null, team: -1 });
  }
  function respawn(room, p) {
    const z = room.zm, Z = ZM.zones[z.checkpoint];
    p.respawnAt = 0; p.inf = 0; p.form = 0; p.maxHp = A.maxHpOf(p);
    Object.assign(p, { x: Z.safe[0] + rnd(-2, 2), y: 0, z: Z.safe[1] + rnd(-2, 2), yaw: 0, vy: 0, sp: 0, flags: 0, hp: p.maxHp, shield: C.SHIELD, alive: true, nextAtk: 0, stunUntil: 0, shieldBroken: false,
      freezeUntil: 0, slowUntil: 0, bleedUntil: 0, bleedNext: 0, markUntil: 0, weakUntil: 0, silenceUntil: 0, rootUntil: 0, airUntil: 0, hangUntil: 0, godUntil: now() + 3000 });
    S.resolveCircles(A.mapOf(room), p, C.PLAYER_R);
    const sig = S.SIG_WEAPON[p.profile.outfit];
    A.bcast(room, { t: 'respawn', id: p.id, x: r2(p.x), z: r2(p.z), yaw: 0, hp: p.maxHp, mh: p.maxHp });
    if (sig && A.WEAPONS[sig] && p.profile.weapons[0] !== sig) { p.profile.weapons[0] = sig; p.ammo[0] = A.startAmmo(sig); A.bcast(room, { t: 'wset', id: p.id, s: 0, w: sig }); A.sendAmmo(p, 0); }
  }

  /* ------------------------------------------------------------ Nhịp chính */
  function tick(room, dt, t) {
    const z = room.zm; if (!z || t < room.goAt) return;
    const ps = living(room), n = room.players.size, Z = ZM.zones[z.stage];

    for (const p of room.players.values()) if (!p.alive && p.respawnAt > 0 && t >= p.respawnAt) respawn(room, p);

    const cyc = (t - z.born) % (ZM.day + ZM.night), night = cyc >= ZM.day;
    if (night !== z.night) { z.night = night; msg(room, night ? '🌙 Đêm xuống – zombie nhanh và mạnh hơn!' : '🌅 Trời sáng rồi.', night ? '#8ab0ff' : '#ffd75a'); }

    // bot kẹt quá xa đồng đội (sau cổng, sau tường) thì được đưa về cạnh người chơi
    const lead = ps.find((p) => !p.bot);
    if (lead) for (const b of ps) if (b.bot && dist(b, lead) > 34) { b.x = lead.x + rnd(-2, 2); b.z = lead.z + rnd(-2, 2); S.resolveCircles(A.mapOf(room), b, C.PLAYER_R); }

    // tiến trình khu
    if (ps.some((p) => !p.bot && S.zmZoneAt(p.x, p.z) === z.stage)) z.checkpoint = z.stage;
    if (z.phase === 'explore') {
      if (Z.obj.k !== 'node') for (const o of z.obj) {
        if (o.done) continue;
        const near = ps.some((p) => Math.hypot(p.x - o.x, p.z - o.z) < 2.8);
        o.p = Math.max(0, Math.min(1, o.p + (near ? dt / 3 : -dt / 8)));
        if (o.p >= 1) {
          o.done = true; z.parts += 2; gainExp(room, 60);
          if (Z.obj.k === 'npc') { z.lives++; msg(room, '🙋 Đã cứu một người sống sót! +1 mạng, +2 linh kiện', '#7fdc6a'); }
          else msg(room, Z.obj.icon + ' Xong ' + z.obj.filter((q) => q.done).length + '/' + z.obj.length + ' – +2 linh kiện', '#7fdc6a');
          for (let i = 0; i < 3 + z.stage; i++) trySpawn(room, t, true); // động tĩnh kéo zombie tới
        }
      }
      if (z.obj.every((o) => o.done) && z.kills >= z.quota) { z.phase = 'wave'; z.wave = 0; z.waveAt = t + 3000; z.queue = 0; msg(room, '🚨 Zombie Wave sắp ập tới – chuẩn bị!', '#ff8a3a'); }
    } else if (z.phase === 'wave') {
      const alive = zombies(room).filter((m) => m.wave).length;
      if (z.waveAt && t >= z.waveAt) { z.waveAt = 0; z.wave++; z.queue = 9 + z.stage * 2 + 2 * (n - 1); z.waveEnd = t + 75000; msg(room, '🌊 Wave ' + z.wave + '/2', '#ff8a3a'); }
      else if (!z.waveAt && !z.queue && (alive === 0 || t > z.waveEnd)) {
        if (z.wave >= 2) { z.phase = 'boss'; spawnBoss(room, Z.boss, t); }
        else z.waveAt = t + 5000;
      }
    }

    // sinh quái: hàng đợi wave + quái lang thang
    if (t >= z.nextSpawn) {
      const count = zombies(room).filter((m) => !m.node).length;
      if (z.queue > 0 && count < 36) { z.nextSpawn = t + 450; if (trySpawn(room, t, true)) z.queue--; }
      else {
        const cap = z.phase === 'boss' ? 5 : z.phase === 'wave' ? 6 : Math.min(7 + z.stage * 2 + 2 * (n - 1) + (z.night ? 5 : 0), 26);
        z.nextSpawn = t + (count < cap / 2 ? 500 : 1400);
        if (count < cap) trySpawn(room, t, false);
      }
    }

    // vùng độc
    z.pools = z.pools.filter((q) => q.until > t);
    for (const q of z.pools) if (t >= q.next) {
      q.next = t + 700;
      for (const p of ps) if (p.alive && p.y < 1 && Math.hypot(p.x - q.x, p.z - q.z) < q.r) { zHit(room, q.m, p, 0.025, 0); infect(room, p, 3); }
    }
    // bẫy nổ
    z.traps = z.traps.filter((q) => {
      if (t < q.at || !zombies(room).some((m) => !m.node && Math.hypot(m.x - q.x, m.z - q.z) < 1.8) && !(z.boss && z.boss.alive && Math.hypot(z.boss.x - q.x, z.boss.z - q.z) < 2.4)) return true;
      const own = room.players.get(q.by) || ps[0]; if (!own) return false;
      fx(room, { k: 'boom', x: r2(q.x), z: r2(q.z), r: 4.5, c: '#ff8a3a' });
      A.areaHit(room, own, q.x, 0.8, q.z, 4.5, 90, 14, 'fireball', { flat: 1 });
      return false;
    });

    // mỗi giây: nhà an toàn, nhiễm virus, dọn quái ở quá xa
    if (t >= z.nextSec) {
      z.nextSec = t + 1000;
      for (const p of ps) {
        if (!p.alive) continue;
        const zi = S.zmZoneAt(p.x, p.z), home = zi >= 0 && zi <= z.stage && Math.hypot(p.x - ZM.zones[zi].safe[0], p.z - ZM.zones[zi].safe[1]) < 5.5;
        if (home) {
          p.inf = Math.max(0, p.inf - 12);
          if (p.hp < p.maxHp) { p.hp = Math.min(p.maxHp, p.hp + p.maxHp * 0.06); A.bcast(room, { t: 'rg', id: p.id, hp: Math.ceil(p.hp) }); }
        } else if (p.inf >= 100 && p.godUntil < t) A.damage(room, p, p, p.maxHp * 0.025, 0, 0, 0, 'bleed', { tr: 1, noEff: 1 });
        if (p.bot && (p.inf > 80 || p.hp < p.maxHp * 0.35) && z.parts >= 6) craft(room, p, 'med');
      }
      for (const m of zombies(room)) if (!m.node && ps.length && ps.every((p) => dist(p, m) > 70)) { m.alive = false; m.deadAt = t; A.bcast(room, { t: 'mdead', id: m.id, by: 0, exp: 1 }); }
    }
    // dọn boss cũ đã gục
    for (const [id, m] of room.mobs) if (m.kind === 'boss' && !m.alive && t - (m.deadAt || t) > 3500) room.mobs.delete(id);

    if (t >= z.nextSync) { z.nextSync = t + 300; A.bcast(room, state(room)); }
  }
  function state(room) {
    const z = room.zm, inf = {};
    for (const p of room.players.values()) inf[p.id] = Math.round(p.inf || 0);
    return { t: 'zm', stage: z.stage, phase: z.phase, wave: z.wave, night: z.night ? 1 : 0, lives: z.lives, lv: z.lv, exp: z.exp, need: need(z), parts: z.parts,
      kills: z.kills, quota: z.quota, left: z.queue + zombies(room).filter((m) => m.wave).length,
      obj: z.obj.map((o) => [o.x, o.z, r2(o.p), o.done ? 1 : 0]), inf, traps: z.traps.map((q) => [r2(q.x), r2(q.z)]) };
  }

  function think(room, m, dt, t, map) {
    if (m.kind === 'boss') bossThink(room, m, dt, t, map);
    else if (m.dash) dashTick(room, m, t);
    else zombieThink(room, m, dt, t, map);
  }

  return { setup, start, tick, think, onDeath, checkEnd, noise, craft };
};
