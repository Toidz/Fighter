// Chiêu riêng của nhóm nhân vật mới (Quan Vũ, Ichigo, Saitama, Deku, Jotaro) và sự kiện của map Phố Neon / Trạm Không Gian.
// server.js gọi: sp[kind](room, p, K, yaw, second, m) trong useSpecial, c[kind](room, p, K, m) trong useC, z[kind](room, p, K, m) trong useZ (cả hai đã tính hồi chiêu trước khi gọi), mapTick(room, t) mỗi nhịp.
// Mọi sát thương đi qua damage / areaHit / beamHit của server.js.
module.exports = function createHeroes(A) {
  const { S, C, now, bcast, damage, areaHit, beamHit, coneHit, targets, friendly, invis, setHaste, pullTo, mapOf, dismount } = A;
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
  const setCd = (p, second, K, t) => { p[second ? 'rCd' : 'spCd'] = t + K.cd * 1000; };
  const spMsg = (p, second, yaw) => ({ t: 'sp', id: p.id, o: p.profile.outfit, r: second ? 1 : 0, ...pos(p), yaw: r2(yaw) });
  const hpCost = (room, p, pct) => { if (!pct) return; p.hp = Math.max(1, p.hp - p.maxHp * pct); bcast(room, { t: 'rg', id: p.id, hp: Math.ceil(p.hp) }); };

  /* ------------------------------------------------------------ Phím Q / E (useSpecial gọi sp[kind] thay phần chung, tự tính hồi chiêu) */
  const sp = {
    // Deku Q: lao K.len m (người chơi tự lướt ở client như kind 'dash', bot do server dời) rồi đá vòng cung trước mặt, hất ngang sang trái
    arckick(room, p, K, yaw, second) {
      const t = now(), wk = wkOf(p, second ? '.r' : '');
      setCd(p, second, K, t); busy(p, t, K.at + 200); p.yaw = yaw;
      if (p.veh) dismount(room, p);
      bcast(room, spMsg(p, second, yaw));
      if (p.bot) { const len = S.lineLen(mapOf(room), p.x, p.z, yaw, K.len); p.x += Math.sin(yaw) * len; p.z += Math.cos(yaw) * len; }
      later(room, K.at, () => {
        if (!p.alive) return;
        const fx = Math.sin(yaw), fz = Math.cos(yaw), cosA = Math.cos((K.arc / 2) * Math.PI / 180);
        for (const o of foesNear(room, p, K.rad, now())) {
          const dx = o.x - p.x, dz = o.z - p.z, d = Math.hypot(dx, dz) || 1;
          if (d > 1.2 && (dx * fx + dz * fz) / d < cosA) continue; // ngoài cung đá (sát người vẫn trúng)
          damage(room, p, o, K.dmg, Math.cos(yaw), -Math.sin(yaw), K.knock, wk);
        }
      });
      return true;
    },
    // Deku E (Hắc Tiên): roi thẳng K.range m. Trúng địch: trói K.root ms rồi kéo về sát Deku (boss / quái to: kéo Deku tới nó).
    // Trúng tường / vật cản: Deku đu tới điểm bám. Trượt: hồi chiêu chỉ K.missCd giây.
    blackwhip(room, p, K, yaw, second) {
      const t = now(), map = mapOf(room), wk = wkOf(p, second ? '.r' : ''), fx = Math.sin(yaw), fz = Math.cos(yaw);
      setCd(p, second, K, t); busy(p, t, 300); p.yaw = yaw;
      const free = S.lineLen(map, p.x, p.z, yaw, K.range);
      let tg = null, best = Infinity;
      for (const o of foesNear(room, p, free + 2, t)) {
        const dx = o.x - p.x, dz = o.z - p.z, along = dx * fx + dz * fz, side = Math.abs(dx * fz - dz * fx);
        if (along < 0.3 || along > free + (o.rad || 0) || side > K.w + (o.rad || 0)) continue;
        if (along < best) { best = along; tg = o; }
      }
      const msg = spMsg(p, second, yaw);
      if (tg) {
        const heavy = tg.kind === 'boss' || (tg.rad || 0) > 1.5, d = Math.hypot(tg.x - p.x, tg.z - p.z) || 1;
        msg.tg = tg.id; msg.tx = r2(tg.x); msg.tz = r2(tg.z);
        damage(room, p, tg, K.dmg, 0, 0, 0, wk, { eff: { root: K.root } });
        if (tg.mob && !(tg.godUntil > t)) tg.stunUntil = Math.max(tg.stunUntil || 0, t + K.root * (heavy ? 0.5 : 1));
        if (heavy) { const stop = Math.max(0, d - (tg.rad || 0.6) - 1.2); msg.zip = 1; msg.zx = r2(p.x + (tg.x - p.x) / d * stop); msg.zz = r2(p.z + (tg.z - p.z) / d * stop); }
        else later(room, 120, () => { if (tg.alive && p.alive) pullTo(room, tg, p.x + Math.sin(p.yaw) * 1.6, p.z + Math.cos(p.yaw) * 1.6, 260); });
      } else if (free < K.range - 0.3) {
        const stop = Math.max(0, free - 0.8);
        msg.wall = 1; msg.zip = 1; msg.tx = r2(p.x + fx * free); msg.tz = r2(p.z + fz * free); msg.zx = r2(p.x + fx * stop); msg.zz = r2(p.z + fz * stop);
        p.godUntil = Math.max(p.godUntil || 0, t + 350); // đu đi: né được chiêu đang bay tới
      } else { msg.miss = 1; p[second ? 'rCd' : 'spCd'] = t + K.missCd * 1000; }
      if (msg.zip && p.bot) { p.x = msg.zx; p.z = msg.zz; }
      bcast(room, msg);
      return true;
    },
    // Jotaro Q (ORA Rush): Star Platinum lao lên trước, đấm liên hoàn vào hình nón trước mặt trong K.dur ms (bám theo hướng Jotaro đang nhìn),
    // mỗi cú hất rất nhẹ để giữ kẻ địch trong tầm; cú cuối K.fin hất văng K.finKnock
    orarush(room, p, K, yaw, second) {
      const t = now(), wk = wkOf(p, second ? '.r' : ''), n = Math.floor(K.dur / K.every);
      setCd(p, second, K, t); busy(p, t, K.dur + 250); p.yaw = yaw;
      if (p.veh) dismount(room, p);
      bcast(room, { ...spMsg(p, second, yaw), d: K.dur / 1000, every: K.every / 1000 });
      for (let i = 0; i < n; i++) later(room, 150 + i * K.every, () => { if (p.alive) coneHit(room, p, p.x, p.z, p.yaw, K.len, K.arc, K.dmg, K.knock, wk); });
      later(room, 150 + K.dur, () => { if (p.alive) coneHit(room, p, p.x, p.z, p.yaw, K.len + 0.4, K.arc + 10, K.fin, K.finKnock, wk); });
      return true;
    },
    // Jotaro E: Star Platinum phóng Jotaro lướt K.len m trong K.time ms (người chơi tự lướt ở client, tự bẻ hướng vào mục tiêu; bot do server dời).
    // Tới nơi: đấm thẳng kẻ địch gần nhất trong K.hitR m phía trước, làm khựng K.stun ms
    stardash(room, p, K, yaw, second) {
      const t = now(), wk = wkOf(p, second ? '.r' : '');
      setCd(p, second, K, t); busy(p, t, K.time + 200); p.yaw = yaw;
      if (p.veh) dismount(room, p);
      bcast(room, { ...spMsg(p, second, yaw), d: K.time / 1000 });
      if (p.bot) {
        const fx = Math.sin(yaw), fz = Math.cos(yaw); let len = S.lineLen(mapOf(room), p.x, p.z, yaw, K.len);
        for (const o of foesNear(room, p, len + 2, t)) { const dx = o.x - p.x, dz = o.z - p.z, along = dx * fx + dz * fz; if (along > 0.5 && Math.abs(dx * fz - dz * fx) < 1.2 + (o.rad || 0)) { len = Math.min(len, Math.max(0, along - 1.1 - (o.rad || 0))); break; } }
        p.x += fx * len; p.z += fz * len;
      }
      later(room, K.time + 60, () => {
        if (!p.alive) return;
        const t2 = now(), fx = Math.sin(p.yaw), fz = Math.cos(p.yaw);
        const tg = foesNear(room, p, K.hitR, t2).find((o) => { const dx = o.x - p.x, dz = o.z - p.z, d = Math.hypot(dx, dz) || 1; return d < 1.3 + (o.rad || 0) || (dx * fx + dz * fz) / d > 0.3; });
        if (!tg) return;
        const dx = tg.x - p.x, dz = tg.z - p.z, d = Math.hypot(dx, dz) || 1;
        damage(room, p, tg, K.dmg, dx / d, dz / d, K.knock, wk, { eff: { stun: K.stun } });
        if (tg.mob && !(tg.godUntil > t2)) tg.stunUntil = Math.max(tg.stunUntil || 0, t2 + K.stun * (tg.kind === 'boss' ? 0.5 : 1));
        bcast(room, { t: 'spc', id: p.id, k: 'hstarhit', ...pos(p), yaw: r2(Math.atan2(dx, dz)), tx: r2(tg.x), ty: r2(tg.y || 0), tz: r2(tg.z) });
      });
      return true;
    },
  };

  // Viego E (Hắc Long Phá): tụ lực K.charge ms, lướt K.len m trong K.time ms (người chơi tự lướt ở client, bot do server dời),
  // tới nơi chém rồng khí hình nón trước mặt (K.strike m, cung K.arc°) gây choáng K.stun ms
  sp.viegodash = function (room, p, K, yaw, second) {
    const t = now(), wk = wkOf(p, second ? '.r' : ''), hitAt = K.charge + K.time + 40;
    setCd(p, second, K, t); busy(p, t, hitAt + 250); p.yaw = yaw;
    if (p.veh) dismount(room, p);
    bcast(room, { ...spMsg(p, second, yaw), d: K.charge / 1000, dt: K.time / 1000 });
    if (p.bot) later(room, K.charge, () => {
      if (!p.alive) return;
      const fx = Math.sin(yaw), fz = Math.cos(yaw); let len = S.lineLen(mapOf(room), p.x, p.z, yaw, K.len);
      for (const o of foesNear(room, p, len + 2, now())) { const dx = o.x - p.x, dz = o.z - p.z, along = dx * fx + dz * fz; if (along > 0.5 && Math.abs(dx * fz - dz * fx) < 1.2 + (o.rad || 0)) { len = Math.min(len, Math.max(0, along - 1 - (o.rad || 0))); break; } }
      p.x += fx * len; p.z += fz * len;
    });
    later(room, hitAt, () => {
      if (!p.alive) return;
      const t2 = now(), hits = coneHit(room, p, p.x, p.z, p.yaw, K.strike, K.arc, K.dmg, K.knock, wk, { eff: { stun: K.stun } }) || [];
      for (const o of hits) if (o.mob && o.alive && !(o.godUntil > t2)) o.stunUntil = Math.max(o.stunUntil || 0, t2 + K.stun * (o.kind === 'boss' ? 0.5 : 1));
      bcast(room, { t: 'spc', id: p.id, k: 'hdragon', ...pos(p), yaw: r2(p.yaw), r: K.strike, arc: K.arc });
    });
    return true;
  };

  /* ------------------------------------------------------------ Phím C */
  const c = {
    // Quan Vũ: lên / xuống ngựa Xích Thố, cưỡi không giới hạn (tốc chạy tính ở client theo K.spd)
    horse(room, p, K) {
      p.horse = !p.horse;
      if (p.horse && p.veh) dismount(room, p);
      bcast(room, { t: 'spc', id: p.id, k: 'hhorse', on: p.horse ? 1 : 0, ...pos(p) });
      return true;
    },
    // Deku: búng ngón tay bắn sóng xung kích thẳng K.len m (xuyên qua mọi kẻ trên đường)
    flickwave(room, p, K, m) {
      const t = now(), yaw = yawOf(p, m);
      p.yaw = yaw; busy(p, t, K.delay + 200);
      bcast(room, { t: 'spc', id: p.id, k: 'hflick', ...pos(p), yaw: r2(yaw), len: K.len, w: K.w, d: K.delay / 1000 });
      later(room, K.delay, () => { if (p.alive) beamHit(room, p, p.x, p.y, p.z, yaw, K.len, K.w, K.dmg, K.knock, wkOf(p, '.c')); });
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
    // Ichigo: đeo mặt nạ Hollow K.dur giây – useSpecial (server.js) đọc p.hollowUntil: Getsuga đen viền đỏ, hồi chiêu giảm K.qcd
    hollowmask(room, p, K) {
      const t = now();
      p.hollowUntil = t + K.dur * 1000; busy(p, t, 300);
      bcast(room, { t: 'zsk', id: p.id, k: 'hollowmask', ...pos(p), d: K.dur });
      return true;
    },
    // Saitama · Deku: gồng K.charge ms rồi phóng luồng sát thương thẳng (xuyên vật cản), có thể tốn máu.
    // K.cross: dài qua cả bản đồ · K.travel: sóng đi hết đường trong K.travel ms, trúng ai khi sóng tới chỗ người đó
    // K.pen: xuyên giáp · K.blow: hất người khỏi xe và thổi bay xe trên đường
    zbeam(room, p, K, m) {
      const t = now(), yaw = yawOf(p, m), wk = wkOf(p, '.z'), map = mapOf(room), len = K.cross ? Math.round(map.half * 2.3) : K.len;
      if (p.veh) dismount(room, p);
      p.yaw = yaw; busy(p, t, K.charge + 400);
      bcast(room, { t: 'zsk', id: p.id, k: 'zbeam', ...pos(p), yaw: r2(yaw), len, w: K.w, d: K.charge / 1000, tr: (K.travel || 0) / 1000 });
      later(room, K.charge, () => {
        if (!p.alive) return;
        hpCost(room, p, K.hpCost);
        const sx = Math.sin(yaw), sz = Math.cos(yaw), x0 = p.x, y0 = p.y, z0 = p.z, fx = { once: new Set() };
        if (K.pen) fx.pen = 1;
        if (!K.travel) { beamHit(room, p, x0, y0, z0, yaw, len, K.w, K.dmg, K.knock, wk, fx); return; }
        // sóng đi dần: mỗi 100 ms xét đoạn đường sóng vừa quét qua
        const speed = len / K.travel, steps = Math.ceil(K.travel / 100), h = map.half - 3, pushed = new Set();
        const seg = (o, a0, a1, pad) => { const dx = o.x - x0, dz = o.z - z0, a = dx * sx + dz * sz; return a >= a0 && a <= a1 && Math.abs(dx * sz - dz * sx) <= K.w + pad; };
        for (let i = 0; i < steps; i++) later(room, 120 + i * 100, () => {
          const a0 = Math.max(0, i * 100 * speed - 2), a1 = Math.min(len, (i + 1) * 100 * speed);
          if (K.blow) for (const o of room.players.values()) if (o.veh && o.alive && !friendly(p, o) && seg(o, a0, a1, 1)) dismount(room, o);
          for (const tg of targets(room)) {
            if (friendly(p, tg) || fx.once.has(tg.id) || tg.y - y0 > 2.2 || tg.y - y0 < -3.2 || !seg(tg, a0, a1 + (tg.rad || C.PLAYER_R), tg.rad || C.PLAYER_R)) continue;
            damage(room, p, tg, K.dmg, sx, sz, K.knock, wk, fx);
          }
          if (K.blow && room.veh) for (const v of room.veh.values()) if (!v.rider && !pushed.has(v.id) && seg(v, a0, a1, 1.5)) { pushed.add(v.id); const push = 14 + Math.random() * 6; v.x = Math.max(-h, Math.min(h, v.x + sx * push)); v.z = Math.max(-h, Math.min(h, v.z + sz * push)); v.yaw += (Math.random() - 0.5) * 3; }
        });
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

  /* ------------------------------------------------------------ Viego: cướp xác */
  // hạ gục một nhân vật: xác để lại linh hồn 6 giây, chỉ Viego đã hạ mới nhặt được · Viego chết thì thoát xác ngay
  function onPlayerDeath(room, att, tg) {
    if (tg.poss) endPossess(room, tg);
    if (!att || att === tg || att.mob || !att.profile || att.profile.outfit !== 'viego' || !tg.profile) return;
    room.souls = room.souls || new Map();
    const s = { id: tg.id, by: att.id, x: tg.x, z: tg.z, o: tg.profile.outfit, prof: tg.profile, until: now() + 6000 };
    room.souls.set(tg.id, s);
    bcast(room, { t: 'soul', id: tg.id, by: att.id, x: r2(s.x), z: r2(s.z), d: 6 });
  }
  // bấm F ở xác: hồi 10% máu, nhập vào nhân vật đó 10 giây (Q / E / C dùng chiêu của nó qua asPossessed ở server.js), Z của Viego hồi ngay
  function possess(room, p, m) {
    const t = now(), s = room.souls && room.souls.get(+m.id);
    if (!s || s.by !== p.id || s.until < t || p.profile.outfit !== 'viego' || Math.hypot(p.x - s.x, p.z - s.z) > 4.5) return false;
    room.souls.delete(s.id);
    p.hp = Math.min(p.maxHp, p.hp + p.maxHp * 0.1);
    const tok = {}, o = S.SPECIALS[s.o] && s.o !== 'viego' ? s.o : null;
    p.poss = { o, until: t + 10000, tok };
    p.spCd = p.rCd = p.cCd = p.zCd = 0;
    bcast(room, { t: 'poss', id: p.id, o: s.o, prof: s.prof, tg: s.id, hp: Math.ceil(p.hp), d: 10 });
    later(room, 10000, () => { if (p.poss && p.poss.tok === tok) endPossess(room, p); });
    return true;
  }
  function endPossess(room, p) { p.poss = null; bcast(room, { t: 'possend', id: p.id }); }
  c.mistline = function (room, p, K, m) { // Viego C: dải sương thẳng hết bản đồ rộng K.w m trong K.dur giây; Viego đứng trong sương (không vừa ra đòn) thì tàng hình
    const t = now(), yaw = yawOf(p, m), len = Math.round(mapOf(room).half * 2.3), x0 = p.x, z0 = p.z, sx = Math.sin(yaw), sz = Math.cos(yaw);
    p.yaw = yaw; p.lastAtkAt = t - 900;
    bcast(room, { t: 'spc', id: p.id, k: 'hmist', ...pos(p), yaw: r2(yaw), len, w: K.w, d: K.dur });
    for (let at = 0; at < K.dur * 1000; at += 150) later(room, at, () => {
      if (!p.alive) return;
      const dx = p.x - x0, dz = p.z - z0, a = dx * sx + dz * sz;
      if (a >= -1.5 && a <= len && Math.abs(dx * sz - dz * sx) <= K.w / 2 && now() - (p.lastAtkAt || 0) >= 900) p.invisUntil = Math.max(p.invisUntil || 0, now() + 250);
    });
    return true;
  };
  z.viegoslam = function (room, p, K, m) { // Viego Z: nhảy vồ tới mục tiêu (người chơi tự bay ở client, bot do server dời) rồi đâm kiếm xuống, nứt đất K.rad m
    const t = now(), wk = wkOf(p, '.z'), yaw = yawOf(p, m);
    if (p.veh) dismount(room, p);
    if (p.bot) { const fx = Math.sin(yaw), fz = Math.cos(yaw); let best = null, bd = K.range; for (const o of foesNear(room, p, K.range, t)) { const dx = o.x - p.x, dz = o.z - p.z, d = Math.hypot(dx, dz) || 1; if ((dx * fx + dz * fz) / d > 0.6 && d < bd) { bd = d; best = o; } }
      if (best) { const d = Math.hypot(best.x - p.x, best.z - p.z) || 1, k = Math.max(0, d - 1) / d; p.x += (best.x - p.x) * k; p.z += (best.z - p.z) * k; } else { const l = S.lineLen(mapOf(room), p.x, p.z, yaw, K.fwd); p.x += fx * l; p.z += fz * l; } }
    busy(p, t, K.delay + 300);
    bcast(room, { t: 'zsk', id: p.id, k: 'viegoslam', ...pos(p), d: K.delay / 1000, r: K.rad });
    later(room, K.delay, () => {
      if (!p.alive) return;
      areaHit(room, p, p.x, p.y + 0.6, p.z, K.rad, K.dmg, K.knock, wk, { flat: 1, maxY: p.y + 3 });
      bcast(room, { t: 'zsk', id: p.id, k: 'viegoland', ...pos(p), r: K.rad });
    });
    return true;
  };

  /* ------------------------------------------------------------ Đội trưởng Mỹ · Hulk · Người Nhện */
  const hitMsg = (att, tg, wk, ps) => ({ t: 'hit', a: att.id, v: tg.id, d: 0, b: 0, g: 1, hp: Math.ceil(tg.hp), sh: Math.round(tg.shield || 0), kx: 0, kz: 0, st: 0, w: wk, ps });
  const stunMob = (o, ms, t) => { if (o.mob && o.alive && !(o.godUntil > t)) o.stunUntil = Math.max(o.stunUntil || 0, t + ms * (o.kind === 'boss' ? 0.5 : 1)); };
  // gọi từ damage() trước khi tính sát thương: false = đòn bị huỷ (né), số = sát thương gốc mới
  function preDamage(room, att, tg, dmg, dx, dz, wk, fx, pure) {
    const t = now();
    if (!pure && att && att !== tg && tg.sense && tg.sense.until > t && tg.sense.n > 0) { // Người Nhện: Giác quan nhện né rồi phản đòn
      tg.sense.n--; bcast(room, hitMsg(att, tg, wk, '🕷️ GIÁC QUAN NHỆN'));
      const K = tg.sense.K, d = Math.hypot(att.x - tg.x, att.z - tg.z);
      if (att.alive && d <= K.crange + (att.rad || 0)) later(room, 120, () => { if (tg.alive && att.alive) { const l = Math.hypot(att.x - tg.x, att.z - tg.z) || 1; damage(room, tg, att, K.cdmg, (att.x - tg.x) / l, (att.z - tg.z) / l, K.knock, 'sp_spiderman.r'); bcast(room, { t: 'spc', id: tg.id, k: 'hsense', tg: att.id, ...pos(tg), tx: r2(att.x), tz: r2(att.z) }); } });
      return false;
    }
    if (!pure && att && att !== tg && tg.aegis && tg.aegis.until > t) { // Đội trưởng Mỹ: khiên chặn đòn từ phía trước, tích động lực
      const fx2 = Math.sin(tg.yaw), fz2 = Math.cos(tg.yaw), ax = att.x - tg.x, az = att.z - tg.z, l = Math.hypot(ax, az) || 1, A = tg.aegis;
      if ((ax * fx2 + az * fz2) / l >= Math.cos((A.K.arc / 2) * Math.PI / 180)) { const cut = dmg * A.K.block; A.stored += cut; dmg -= cut; }
    }
    if (att && att !== tg) { // Hulk: tích Nộ khi đánh trúng / bị đánh
      for (const [h, gain] of [[att, 7], [tg, 5]]) if (h && !h.mob && h.profile && h.profile.outfit === 'hulk' && !(h.rageOnUntil > t)) {
        const before = Math.floor((h.rage || 0) / 10); h.rage = Math.min(100, (h.rage || 0) + gain);
        if (Math.floor(h.rage / 10) !== before) bcast(room, { t: 'hrage', id: h.id, v: Math.round(h.rage) });
      }
    }
    return dmg;
  }
  // Đội trưởng Mỹ Q: khiên bay tới kẻ địch gần hướng ngắm, bật nảy sang tối đa K.bounces kẻ gần đó rồi về tay
  sp.shieldbounce = function (room, p, K, yaw, second) {
    const t = now(), wk = wkOf(p, second ? '.r' : ''), fx = Math.sin(yaw), fz = Math.cos(yaw);
    setCd(p, second, K, t); busy(p, t, 300); p.yaw = yaw;
    let first = null, bd = Infinity;
    for (const o of foesNear(room, p, K.range, t)) { const dx = o.x - p.x, dz = o.z - p.z, d = Math.hypot(dx, dz) || 1; if ((dx * fx + dz * fz) / d > 0.85 && d < bd && !S.lineBlocked(mapOf(room), p.x, p.z, o.x, o.z)) { bd = d; first = o; } }
    const chain = [];
    if (first) { chain.push(first); let cur = first; while (chain.length < K.bounces + 1) { let nx = null, nd = K.bounceR; for (const o of targets(room)) { if (o === p || friendly(p, o) || !o.alive || chain.includes(o) || o.kind === 'tower') continue; const d = Math.hypot(o.x - cur.x, o.z - cur.z); if (d < nd) { nd = d; nx = o; } } if (!nx) break; chain.push(nx); cur = nx; } }
    const STEP = 170, L = S.lineLen(mapOf(room), p.x, p.z, yaw, K.range);
    bcast(room, { ...spMsg(p, second, yaw), ids: chain.map((o) => o.id), pts: chain.map((o) => [r2(o.x), r2(o.z)]), len: r2(L), step: STEP / 1000 });
    chain.forEach((o, i) => later(room, 150 + i * STEP, () => { if (!o.alive || !p.alive) return; const l = Math.hypot(o.x - p.x, o.z - p.z) || 1; damage(room, p, o, K.dmg, (o.x - p.x) / l, (o.z - p.z) / l, K.knock, wk, { eff: { stun: K.stun } }); stunMob(o, K.stun, now()); }));
    return true;
  };
  // Đội trưởng Mỹ E: giơ khiên K.dur giây (preDamage chặn đòn phía trước), hết giờ đập khiên phản công hình nón, mạnh thêm theo sát thương đã chặn
  sp.aegis = function (room, p, K, yaw, second) {
    const t = now(), wk = wkOf(p, second ? '.r' : '');
    setCd(p, second, K, t); p.yaw = yaw; p.lastAtkAt = t;
    const A = p.aegis = { until: t + K.dur * 1000, stored: 0, K };
    bcast(room, { ...spMsg(p, second, yaw), d: K.dur });
    later(room, K.dur * 1000, () => {
      if (p.aegis !== A) return; p.aegis = null; if (!p.alive) return;
      const dmg = K.dmg + Math.min(K.cap, A.stored * K.store);
      coneHit(room, p, p.x, p.z, p.yaw, K.len, K.carc, dmg, K.knock, wk);
      bcast(room, { t: 'spc', id: p.id, k: 'haegis', ...pos(p), yaw: r2(p.yaw), r: K.len, arc: K.carc, pw: r2(Math.min(1, A.stored * K.store / K.cap)) });
    });
    return true;
  };
  // Hulk E: chỉ dùng được khi đầy Nộ – to lớn, mạnh, đánh nhanh, miễn khống chế K.dur giây
  sp.ragesurge = function (room, p, K, yaw, second) {
    const t = now(); if ((p.rage || 0) < 100) return false;
    setCd(p, second, K, t); p.rage = 0; p.rageOnUntil = t + K.dur * 1000;
    p.buff = { atk: K.atk, def: K.def, spd: K.spd, dur: K.dur }; p.buffUntil = t + K.dur * 1000;
    setHaste(room, p, { asp: K.asp, dur: K.dur }); p.buff = { atk: K.atk, def: K.def, spd: K.spd, dur: K.dur }; p.buffUntil = t + K.dur * 1000;
    p.ccImmUntil = t + K.dur * 1000; p.stunUntil = 0; p.freezeUntil = 0; p.rootUntil = 0; p.slowUntil = 0;
    bcast(room, { ...spMsg(p, second, yaw), d: K.dur });
    bcast(room, { t: 'hrage', id: p.id, v: 0, on: K.dur });
    return true;
  };
  // Người Nhện E: né K.n đòn trong K.dur giây, mỗi lần né phản đòn (preDamage)
  sp.spidersense = function (room, p, K, yaw, second) {
    const t = now(); setCd(p, second, K, t);
    p.sense = { until: t + K.dur * 1000, n: K.n, K };
    bcast(room, { ...spMsg(p, second, yaw), d: K.dur });
    return true;
  };
  // Đội trưởng Mỹ C: lao K.len m (client tự lướt), húc văng kẻ trên đường, phá thế đỡ / khiên giáp
  c.capcharge = function (room, p, K, m) {
    const t = now(), yaw = yawOf(p, m), x0 = p.x, y0 = p.y, z0 = p.z, len = S.lineLen(mapOf(room), x0, z0, yaw, K.len);
    p.yaw = yaw; busy(p, t, K.time + 200); if (p.veh) dismount(room, p);
    if (p.bot) { p.x += Math.sin(yaw) * len; p.z += Math.cos(yaw) * len; }
    bcast(room, { t: 'spc', id: p.id, k: 'hcharge', x: r2(x0), y: r2(y0), z: r2(z0), yaw: r2(yaw), len: r2(len), d: K.time / 1000 });
    later(room, K.time * 0.6, () => { if (!p.alive) return; const sx = Math.sin(yaw), sz = Math.cos(yaw);
      const hits = beamHit(room, p, x0, y0, z0, yaw, len + 1, K.w, K.dmg, 0, wkOf(p, '.c')) || [];
      for (const o of hits) { if (!o.alive) continue; const side = ((o.x - x0) * sz - (o.z - z0) * sx) >= 0 ? 1 : -1; o.shieldBroken = true; o.shield = 0; o.armor = 0; if (!o.mob) { o.flags &= ~C.F_BLOCK; pullTo(room, o, o.x + (sx * 0.6 + sz * side * 0.8) * K.knock * 0.25, o.z + (sz * 0.6 - sx * side * 0.8) * K.knock * 0.25, 250); } }
    });
    return true;
  };
  // Hulk C / Người Nhện C: nhảy hoặc đu tới chỗ chỉ định (client tự bay), đáp xuống đánh
  c.hulkleap = function (room, p, K, m) {
    const t = now(), yaw = yawOf(p, m); p.yaw = yaw; busy(p, t, K.delay + 200); if (p.veh) dismount(room, p);
    if (p.bot) leapBot(room, p, K, yaw, K.range, K.fwd, 1.2);
    bcast(room, { t: 'spc', id: p.id, k: 'hleap', ...pos(p), yaw: r2(yaw), d: K.delay / 1000 });
    later(room, K.delay, () => { if (!p.alive) return; areaHit(room, p, p.x, p.y + 0.6, p.z, K.rad, K.dmg, K.knock, wkOf(p, '.c'), { flat: 1, maxY: p.y + 3, fx: { eff: { slow: K.slow } } }); bcast(room, { t: 'spc', id: p.id, k: 'hland', ...pos(p), r: K.rad }); });
    return true;
  };
  c.swingkick = function (room, p, K, m) {
    const t = now(), yaw = yawOf(p, m); p.yaw = yaw; busy(p, t, K.time + 200); if (p.veh) dismount(room, p);
    if (p.bot) leapBot(room, p, K, yaw, K.len, K.len, 1.1);
    bcast(room, { t: 'spc', id: p.id, k: 'hswing', ...pos(p), yaw: r2(yaw), len: K.len, d: K.time / 1000 });
    later(room, K.time + 50, () => {
      if (!p.alive) return; const t2 = now(), fx = Math.sin(p.yaw), fz = Math.cos(p.yaw);
      const tg = foesNear(room, p, K.hitR, t2).find((o) => { const dx = o.x - p.x, dz = o.z - p.z, d = Math.hypot(dx, dz) || 1; return d < 1.3 + (o.rad || 0) || (dx * fx + dz * fz) / d > 0.3; });
      if (!tg) return; const dx = tg.x - p.x, dz = tg.z - p.z, d = Math.hypot(dx, dz) || 1;
      damage(room, p, tg, K.dmg, dx / d, dz / d, K.knock, wkOf(p, '.c'));
      bcast(room, { t: 'spc', id: p.id, k: 'hkick', ...pos(p), yaw: r2(Math.atan2(dx, dz)), tx: r2(tg.x), ty: r2(tg.y || 0), tz: r2(tg.z) });
    });
    return true;
  };
  function leapBot(room, p, K, yaw, range, fwd, stop) {
    const fx = Math.sin(yaw), fz = Math.cos(yaw); let best = null, bd = range;
    for (const o of foesNear(room, p, range, now())) { const dx = o.x - p.x, dz = o.z - p.z, d = Math.hypot(dx, dz) || 1; if ((dx * fx + dz * fz) / d > 0.6 && d < bd) { bd = d; best = o; } }
    if (best) { const d = Math.hypot(best.x - p.x, best.z - p.z) || 1, k = Math.max(0, d - stop) / d; p.x += (best.x - p.x) * k; p.z += (best.z - p.z) * k; }
    else { const l = S.lineLen(mapOf(room), p.x, p.z, yaw, fwd); p.x += fx * l; p.z += fz * l; }
  }
  // Đội trưởng Mỹ Z: bản thân + đồng minh trong K.rad m được buff tấn công / phòng thủ / tốc chạy
  z.rally = function (room, p, K) {
    const t = now(), ids = [];
    for (const o of room.players.values()) {
      if (!o.alive || (o !== p && !(p.team >= 0 && o.team === p.team)) || Math.hypot(o.x - p.x, o.z - p.z) > K.rad) continue;
      o.buff = { atk: K.atk, def: K.def, spd: K.spd, dur: K.dur }; o.buffUntil = t + K.dur * 1000; ids.push(o.id);
    }
    busy(p, t, 300);
    bcast(room, { t: 'zsk', id: p.id, k: 'rally', ...pos(p), ids, d: K.dur, r: K.rad });
    return true;
  };
  // Hulk Z: gầm – kẻ địch trong K.rad m giảm tấn công K.weak ms; quái / boss bị khiêu khích K.taunt ms (nearestFoe ở server.js đọc tauntBy)
  z.roar = function (room, p, K) {
    const t = now(), ids = [];
    busy(p, t, 600);
    for (const o of foesNear(room, p, K.rad, t)) {
      o.weakUntil = Math.max(o.weakUntil || 0, t + K.weak);
      if (o.mob) { o.tauntBy = p.id; o.tauntUntil = t + K.taunt; }
      ids.push(o.id);
    }
    areaHit(room, p, p.x, p.y + 0.9, p.z, K.rad, K.dmg, K.knock, wkOf(p, '.z'), { flat: 1 });
    bcast(room, { t: 'zsk', id: p.id, k: 'roar', ...pos(p), ids, r: K.rad, d: K.weak / 1000 });
    return true;
  };
  // Người Nhện Z: lưới tơ toả tròn – trói chân K.root ms, rồi lưới trên đất K.trap giây làm chậm kẻ đi vào
  z.webblossom = function (room, p, K) {
    const t = now(), x = p.x, y = p.y, zz = p.z, wk = wkOf(p, '.z');
    busy(p, t, 400);
    bcast(room, { t: 'zsk', id: p.id, k: 'webblossom', x: r2(x), y: r2(y), z: r2(zz), r: K.rad, d: K.trap });
    later(room, 200, () => { if (!p.alive) return; const h = areaHit(room, p, x, y + 0.6, zz, K.rad, K.dmg, K.knock, wk, { flat: 1, fx: { eff: { root: K.root } } }) || []; for (const o of h) stunMob(o, K.root, now()); });
    for (let at = 200 + K.tick; at < K.trap * 1000; at += K.tick) later(room, at, () => { if (p.alive) areaHit(room, p, x, y + 0.6, zz, K.rad, K.tdmg, 0, wk, { flat: 1, fx: { eff: { slow: K.slow } } }); });
    return true;
  };

  return { sp, c, z, mapTick, onPlayerDeath, possess, preDamage };
};
