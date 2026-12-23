// Chiêu riêng của nhóm nhân vật mới (Quan Vũ, Musashi, Ichigo, Saitama, Deku, Jotaro) và sự kiện của map Phố Neon / Trạm Không Gian.
// server.js gọi: c[kind](room, p, K, m) trong useC, z[kind](room, p, K, m) trong useZ (cả hai đã tính hồi chiêu trước khi gọi), mapTick(room, t) mỗi nhịp.
// Mọi sát thương đi qua damage / areaHit / beamHit của server.js.
module.exports = function createHeroes(A) {
  const { S, C, now, bcast, damage, areaHit, beamHit, targets, friendly, invis, setHaste, pullTo, mapOf, dismount } = A;
  const r2 = (v) => Math.round(v * 100) / 100;
  const wkOf = (p, slot) => 'sp_' + p.profile.outfit + slot;
  const later = (room, ms, fn) => room.actions.push({ at: now() + ms, fn });
  const yawOf = (p, m) => (m && m.y !== undefined && m.y !== null && Number.isFinite(+m.y) ? +m.y : p.yaw);
  const pos = (p) => ({ x: r2(p.x), y: r2(p.y), z: r2(p.z) });
  // kẻ địch còn sống trong bán kính rad, gần nhất trước
  const foesNear = (room, p, rad, t) => targets(room)
    .filter((o) => o !== p && !friendly(p, o) && o.alive && !invis(o, t) && o.kind !== 'tower' && Math.hypot(o.x - p.x, o.z - p.z) < rad + (o.rad || 0))
    .sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z));
  const busy = (p, t, ms) => { p.invisUntil = 0; p.lastAtkAt = t; p.nextAtk = Math.max(p.nextAtk || 0, t + ms); };
  const shield = (p, t, ms) => { p.godUntil = Math.max(p.godUntil || 0, t + ms); p.ccImmUntil = Math.max(p.ccImmUntil || 0, t + ms); p.stunUntil = 0; p.freezeUntil = 0; p.rootUntil = 0; };
  const hpCost = (room, p, pct) => { if (!pct) return; p.hp = Math.max(1, p.hp - p.maxHp * pct); bcast(room, { t: 'rg', id: p.id, hp: Math.ceil(p.hp) }); };

  /* ------------------------------------------------------------ Phím C */
  const c = {
    // Quan Vũ (cưỡi Xích Thố) · Deku (Full Cowl): tăng tốc chạy / tốc đánh, có thể tốn máu
    haste(room, p, K) {
      setHaste(room, p, { spd: K.spd || 0, asp: K.asp || 0, dur: K.dur });
      hpCost(room, p, K.hpCost);
      bcast(room, { t: 'spc', id: p.id, k: 'hhaste', ...pos(p), d: K.dur });
      return true;
    },
    // Saitama: bước né – client tự lướt, server cho bất tử ngắn
    dodge(room, p, K, m) {
      const t = now(), yaw = yawOf(p, m);
      p.godUntil = Math.max(p.godUntil || 0, t + K.god); p.invisUntil = 0;
      if (p.veh) dismount(room, p);
      if (p.bot) { const [nx, nz] = S.blinkDest(mapOf(room), p.x, p.z, yaw, K.dist); p.x = nx; p.z = nz; }
      bcast(room, { t: 'spc', id: p.id, k: 'hdodge', ...pos(p), yaw: r2(yaw), d: K.god / 1000 });
      return true;
    },
  };

  /* ------------------------------------------------------------ Phím Z */
  const z = {
    // Quan Vũ: dịch chuyển chém lần lượt K.n kẻ địch gần nhất rồi về chỗ cũ (client tự di chuyển người chơi theo danh sách ids)
    fiveslash(room, p, K) {
      const t = now(), foes = foesNear(room, p, K.rad, t);
      if (!foes.length) { p.zCd = 0; return false; } // không có ai: không tính hồi chiêu
      if (p.veh) dismount(room, p);
      const seq = []; for (let i = 0; i < K.n; i++) seq.push(foes[i % foes.length]);
      const dur = K.n * K.every + 200, ox = p.x, oz = p.z, wk = wkOf(p, '.z');
      busy(p, t, dur); shield(p, t, dur);
      bcast(room, { t: 'zsk', id: p.id, k: 'fiveslash', ...pos(p), ids: seq.map((o) => o.id), every: K.every / 1000 });
      seq.forEach((tg, i) => later(room, 90 + i * K.every, () => {
        if (!p.alive || !tg.alive) return;
        const dx = tg.x - ox, dz = tg.z - oz, d = Math.hypot(dx, dz) || 1;
        damage(room, p, tg, K.dmg, dx / d, dz / d, K.knock, wk);
      }));
      later(room, dur, () => { if (p.alive && p.bot) { p.x = ox; p.z = oz; } });
      return true;
    },
    // Musashi: K.n nhát chém xoay quanh người, nhát cuối chí mạng
    slashstorm(room, p, K) {
      const t = now(), dur = K.n * K.every + 250, wk = wkOf(p, '.z');
      busy(p, t, dur); shield(p, t, dur);
      bcast(room, { t: 'zsk', id: p.id, k: 'slashstorm', ...pos(p), n: K.n, every: K.every / 1000, r: K.rad });
      for (let i = 0; i < K.n; i++) later(room, 120 + i * K.every, () => {
        if (!p.alive) return;
        areaHit(room, p, p.x, p.y + 0.9, p.z, K.rad, K.dmg, K.knock, wk, { flat: 1, maxY: p.y + 3, fx: i === K.n - 1 ? { crit: 1 } : undefined });
      });
      return true;
    },
    // Ichigo · Saitama · Deku: gồng K.charge ms rồi phóng luồng sát thương thẳng (xuyên vật cản), có thể tốn máu
    zbeam(room, p, K, m) {
      const t = now(), yaw = yawOf(p, m), wk = wkOf(p, '.z');
      if (p.veh) dismount(room, p);
      p.yaw = yaw; busy(p, t, K.charge + 400);
      bcast(room, { t: 'zsk', id: p.id, k: 'zbeam', ...pos(p), yaw: r2(yaw), len: K.len, w: K.w, d: K.charge / 1000 });
      later(room, K.charge, () => {
        if (!p.alive) return;
        beamHit(room, p, p.x, p.y, p.z, yaw, K.len, K.w, K.dmg, K.knock, wk);
        hpCost(room, p, K.hpCost);
      });
      return true;
    },
    // Jotaro: ngừng thời gian – kẻ địch trong K.rad đứng im K.dur ms (boss một nửa); bỏ qua ai đang bất tử / miễn khống chế
    timestop(room, p, K) {
      const t = now(), ids = [];
      busy(p, t, 300);
      for (const o of targets(room)) {
        if (o === p || friendly(p, o) || !o.alive || o.kind === 'tower' || Math.hypot(o.x - p.x, o.z - p.z) > K.rad + (o.rad || 0)) continue;
        if (o.godUntil > t || o.ccImmUntil > t) continue;
        if (o.mob) { o.stunUntil = Math.max(o.stunUntil || 0, t + K.dur * (o.kind === 'boss' ? 0.5 : 1)); o.sp = 0; }
        else { o.freezeUntil = Math.max(o.freezeUntil || 0, t + K.dur); o.freezeImm = t + K.dur + 5000; o.flags &= ~C.F_BLOCK; if (o.veh) dismount(room, o); }
        ids.push(o.id);
      }
      bcast(room, { t: 'zsk', id: p.id, k: 'timestop', ...pos(p), d: K.dur / 1000, r: K.rad, ids });
      return true;
    },
  };

  /* ------------------------------------------------------------ Sự kiện map */
  // Phố Neon: mất điện định kỳ (client làm tối màn hình) · Trạm Không Gian: thủng vách, hút người về phía lỗ thủng
  function mapTick(room, t) {
    const meta = S.MAPS[room.map] || {};
    if (!(meta.blackout || meta.breach) || room.state !== 'playing' || t < room.goAt || room.demo) return;
    if (!room.mapEv || room.mapEv.go !== room.goAt) room.mapEv = { go: room.goAt, next: room.goAt + 25000, b: null };
    const ev = room.mapEv;
    if (meta.blackout && t >= ev.next) { ev.next = t + 30000 + Math.random() * 15000; bcast(room, { t: 'mapev', k: 'blackout', d: 6 }); }
    if (!meta.breach) return;
    if (!ev.b && t >= ev.next) {
      const h = mapOf(room).half - 2, pts = [[h, 0], [-h, 0], [0, h], [0, -h]], [x, zz] = pts[Math.floor(Math.random() * pts.length)];
      ev.b = { x, z: zz, from: t + 2500, until: t + 6500, tick: 0 };
      bcast(room, { t: 'mapev', k: 'breach', x, z: zz, warn: 2.5, d: 4 });
    }
    const b = ev.b;
    if (!b || t < b.from || t < b.tick) return;
    b.tick = t + 400;
    for (const p of room.players.values()) {
      if (!p.alive) continue;
      const dx = b.x - p.x, dz = b.z - p.z, d = Math.hypot(dx, dz);
      if (d > 30 || d < 0.6) continue;
      const step = Math.min(d - 0.6, 0.6 + 2.2 * (1 - d / 34));
      pullTo(room, p, p.x + (dx / d) * step, p.z + (dz / d) * step, 380);
      if (d < 4 && !(p.godUntil > t)) damage(room, p, p, p.maxHp * 0.03, 0, 0, 0, 'bleed', { tr: 1, noEff: 1 });
    }
    if (t >= b.until) { ev.b = null; ev.next = t + 26000 + Math.random() * 10000; }
  }

  return { c, z, mapTick };
};
