// Chiêu riêng của nhóm nhân vật mới (Quan Vũ, Ichigo, Saitama, Deku, Jotaro) và sự kiện của map Phố Neon / Trạm Không Gian.
// server.js gọi: sp[kind](room, p, K, yaw, second, m) trong useSpecial, c[kind](room, p, K, m) trong useC, z[kind](room, p, K, m) trong useZ (cả hai đã tính hồi chiêu trước khi gọi), mapTick(room, t) mỗi nhịp.
// Mọi sát thương đi qua damage / areaHit / beamHit của server.js.
module.exports = function createHeroes(A) {
  const { S, C, now, bcast, damage, areaHit, beamHit, coneHit, targets, friendly, invis, setHaste, pullTo, knockUp, mapOf, dismount } = A;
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
    if (!pure && att && att !== tg && tg.sense && tg.sense.until > t && tg.sense.n > 0) { // Người Nhện: Giác quan nhện né đòn thần tốc
      tg.sense.n--; bcast(room, hitMsg(att, tg, wk, '🕷️ NÉ ĐÒN'));
      const K = tg.sense.K, ax = att.x - tg.x, az = att.z - tg.z, l = Math.hypot(ax, az) || 1, side = Math.random() < 0.5 ? 1 : -1;
      const dyaw = Math.atan2(az / l * side, -ax / l * side), len = S.lineLen(mapOf(room), tg.x, tg.z, dyaw, K.dash); // lướt ngang, vuông góc với hướng đòn tới
      tg.godUntil = Math.max(tg.godUntil || 0, t + 300);
      bcast(room, { t: 'spc', id: tg.id, k: 'hsdodge', ...pos(tg), yaw: r2(dyaw), len: r2(len), d: 0.16 });
      if (tg.bot) { tg.x += Math.sin(dyaw) * len; tg.z += Math.cos(dyaw) * len; }
      return false;
    }
    if (!pure && att && att !== tg && tg.aegis && tg.aegis.until > t) { // Đội trưởng Mỹ: khiên chặn đòn từ phía trước, tích động lực
      const fx2 = Math.sin(tg.yaw), fz2 = Math.cos(tg.yaw), ax = att.x - tg.x, az = att.z - tg.z, l = Math.hypot(ax, az) || 1, A = tg.aegis;
      if ((ax * fx2 + az * fz2) / l >= Math.cos((A.K.arc / 2) * Math.PI / 180)) { const cut = dmg * A.K.block; A.stored += cut; dmg -= cut; }
    }
    return dmg;
  }
  // Đội trưởng Mỹ Q: khiên tự ngắm kẻ địch gần hướng ngắm (không có thì kẻ gần nhất), nảy qua mọi mục tiêu xung quanh (tối đa K.bounces) rồi về tay
  sp.shieldbounce = function (room, p, K, yaw, second) {
    const t = now(), wk = wkOf(p, second ? '.r' : ''), fx = Math.sin(yaw), fz = Math.cos(yaw);
    setCd(p, second, K, t); busy(p, t, 300); p.yaw = yaw;
    let first = null, bd = Infinity;
    for (const o of foesNear(room, p, K.range, t)) { const dx = o.x - p.x, dz = o.z - p.z, d = Math.hypot(dx, dz) || 1; if ((dx * fx + dz * fz) / d > K.aim && d < bd && !S.lineBlocked(mapOf(room), p.x, p.z, o.x, o.z)) { bd = d; first = o; } }
    if (!first) first = foesNear(room, p, K.range, t).find((o) => !S.lineBlocked(mapOf(room), p.x, p.z, o.x, o.z)) || null; // độ chính xác cao: không ai trước mặt thì khiên tự tìm kẻ gần nhất
    const chain = [];
    if (first) { chain.push(first); let cur = first; while (chain.length < K.bounces + 1) { let nx = null, nd = K.bounceR; for (const o of targets(room)) { if (o === p || friendly(p, o) || !o.alive || chain.includes(o) || o.kind === 'tower') continue; const d = Math.hypot(o.x - cur.x, o.z - cur.z); if (d < nd) { nd = d; nx = o; } } if (!nx) break; chain.push(nx); cur = nx; } }
    const STEP = 170, L = S.lineLen(mapOf(room), p.x, p.z, yaw, K.range);
    bcast(room, { ...spMsg(p, second, yaw), ids: chain.map((o) => o.id), pts: chain.map((o) => [r2(o.x), r2(o.z)]), len: r2(L), step: STEP / 1000 });
    chain.forEach((o, i) => later(room, 150 + i * STEP, () => { if (!o.alive || !p.alive) return; const l = Math.hypot(o.x - p.x, o.z - p.z) || 1; damage(room, p, o, K.dmg, (o.x - p.x) / l, (o.z - p.z) / l, K.knock, wk, { eff: { stun: K.stun } }); stunMob(o, K.stun, now()); }));
    return true;
  };
  // Đội trưởng Mỹ E: giơ cao khiên lao thẳng K.len m (tự bẻ hướng vào kẻ địch gần hướng ngắm, client tự lướt), húc văng kẻ trên đường, phá thế đỡ / khiên giáp
  sp.capcharge = function (room, p, K, yaw, second) {
    const t = now(), fx = Math.sin(yaw), fz = Math.cos(yaw); let best = null, bd = K.len + 0.5;
    for (const o of foesNear(room, p, K.len + 0.5, t)) { const dx = o.x - p.x, dz = o.z - p.z, d = Math.hypot(dx, dz) || 1; if ((dx * fx + dz * fz) / d > 0.62 && d < bd) { bd = d; best = o; } }
    if (best) yaw = Math.atan2(best.x - p.x, best.z - p.z);
    setCd(p, second, K, t);
    const x0 = p.x, y0 = p.y, z0 = p.z, len = S.lineLen(mapOf(room), x0, z0, yaw, K.len), sx = Math.sin(yaw), sz = Math.cos(yaw), wk = wkOf(p, second ? '.r' : '');
    p.yaw = yaw; busy(p, t, K.time + 200); if (p.veh) dismount(room, p);
    if (p.bot) { p.x += sx * len; p.z += sz * len; }
    bcast(room, { ...spMsg(p, second, yaw), x: r2(x0), y: r2(y0), z: r2(z0), len: r2(len), d: K.time / 1000 });
    later(room, K.time * 0.6, () => {
      if (!p.alive) return;
      for (const o of beamHit(room, p, x0, y0, z0, yaw, len + 1, K.w, K.dmg, 0, wk) || []) {
        if (!o.alive) continue; const side = ((o.x - x0) * sz - (o.z - z0) * sx) >= 0 ? 1 : -1;
        o.shieldBroken = true; o.shield = 0; o.armor = 0; if (!o.mob) o.flags &= ~C.F_BLOCK;
        pullTo(room, o, o.x + (sx * 0.6 + sz * side * 0.8) * K.knock * 0.25, o.z + (sz * 0.6 - sx * side * 0.8) * K.knock * 0.25, 250); // húc văng sang hai bên
      }
    });
    return true;
  };
  // Đội trưởng Mỹ C: dựng khiên K.dur giây (preDamage chặn đòn phía trước, tích động lực), hết giờ đập khiên phản công hình nón cực mạnh: kẻ trúng mất thăng bằng (choáng K.stun ms)
  c.aegis = function (room, p, K, m) {
    const t = now(), yaw = yawOf(p, m), wk = wkOf(p, '.c');
    p.yaw = yaw; p.lastAtkAt = t;
    const A = p.aegis = { until: t + K.dur * 1000, stored: 0, K };
    bcast(room, { t: 'spc', id: p.id, k: 'haegisup', ...pos(p), yaw: r2(yaw), d: K.dur });
    later(room, K.dur * 1000, () => {
      if (p.aegis !== A) return; p.aegis = null; if (!p.alive) return;
      const dmg = K.dmg + Math.min(K.cap, A.stored * K.store), h = coneHit(room, p, p.x, p.z, p.yaw, K.len, K.carc, dmg, K.knock, wk, { eff: { stun: K.stun } }) || [];
      for (const o of h) stunMob(o, K.stun, now());
      bcast(room, { t: 'spc', id: p.id, k: 'haegis', ...pos(p), yaw: r2(p.yaw), r: K.len, arc: K.carc, pw: r2(Math.min(1, A.stored * K.store / K.cap)) });
    });
    return true;
  };
  // Đội trưởng Mỹ Z: hô "Avengers!", bật lên không trung (client tự bay), ném khiên Vibranium phát sáng xuống kẻ địch gần hướng ngắm
  // (không có thì xuống trước mặt K.fwd m): nổ năng lượng diện rộng K.rad m, choáng K.stun ms. Bất tử trong lúc trên không.
  z.capnova = function (room, p, K, m) {
    const t = now(), yaw = yawOf(p, m), fx = Math.sin(yaw), fz = Math.cos(yaw), wk = wkOf(p, '.z');
    let best = null, bd = K.range, tx, tz;
    for (const o of foesNear(room, p, K.range, t)) { const dx = o.x - p.x, dz = o.z - p.z, d = Math.hypot(dx, dz) || 1; if ((dx * fx + dz * fz) / d > 0.5 && d < bd) { bd = d; best = o; } }
    if (best) { tx = best.x; tz = best.z; } else { const l = S.lineLen(mapOf(room), p.x, p.z, yaw, K.fwd); tx = p.x + fx * l; tz = p.z + fz * l; }
    p.yaw = yaw; busy(p, t, K.hitAt + 200); if (p.veh) dismount(room, p);
    p.godUntil = Math.max(p.godUntil || 0, t + K.hitAt); p.ccImmUntil = Math.max(p.ccImmUntil || 0, t + K.hitAt); p.stunUntil = 0; p.freezeUntil = 0; p.rootUntil = 0;
    bcast(room, { t: 'zsk', id: p.id, k: 'capnova', ...pos(p), yaw: r2(yaw), tx: r2(tx), tz: r2(tz), ta: K.throwAt / 1000, d: K.hitAt / 1000, r: K.rad });
    later(room, K.hitAt, () => {
      if (!p.alive) return;
      const h = areaHit(room, p, tx, 0.8, tz, K.rad, K.dmg, K.knock, wk, { flat: 1, fx: { eff: { stun: K.stun } } }) || [];
      for (const o of h) stunMob(o, K.stun, now());
      bcast(room, { t: 'zsk', id: p.id, k: 'capnovaboom', x: r2(tx), y: 0, z: r2(tz), r: K.rad });
    });
    return true;
  };
  // Hulk C: túm kẻ địch gần nhất trước mặt (trong K.grab m), nhấc bổng rồi ném văng K.dist m về phía trước:
  // rơi xuống gây sát thương lớn + choáng, văng cả kẻ đứng quanh chỗ rơi. Boss / quái to: không nhấc nổi, chỉ đập xuống tại chỗ.
  c.hulkthrow = function (room, p, K, m) {
    const t = now(), yaw = yawOf(p, m), fx = Math.sin(yaw), fz = Math.cos(yaw), wk = wkOf(p, '.c');
    let tg = null, bd = K.grab;
    for (const o of foesNear(room, p, K.grab, t)) { const dx = o.x - p.x, dz = o.z - p.z, d = Math.hypot(dx, dz) || 1; if ((d < 1.4 || (dx * fx + dz * fz) / d > 0.4) && d < bd) { bd = d; tg = o; } }
    p.yaw = yaw; busy(p, t, K.throwAt + 250); if (p.veh) dismount(room, p);
    if (!tg) { p.cCd = t + K.missCd * 1000; bcast(room, { t: 'spc', id: p.id, k: 'hgrab', ...pos(p), yaw: r2(yaw), miss: 1 }); return true; }
    const heavy = tg.kind === 'boss' || (tg.rad || 0) > 1.5, hold = K.throwAt + K.fly + K.stun;
    const l = heavy ? 0 : S.lineLen(mapOf(room), p.x, p.z, yaw, K.dist), lx = heavy ? tg.x : p.x + fx * l, lz = heavy ? tg.z : p.z + fz * l;
    damage(room, p, tg, K.gdmg, 0, 0, 0, wk, { eff: { stun: hold } }); stunMob(tg, hold, t);
    if (!heavy) pullTo(room, tg, p.x + fx * 1.3, p.z + fz * 1.3, 150); // túm về sát trước mặt
    bcast(room, { t: 'spc', id: p.id, k: 'hgrab', ...pos(p), yaw: r2(yaw), tg: tg.id, ta: K.throwAt / 1000, fl: K.fly / 1000 });
    later(room, K.throwAt, () => { if (!p.alive || !tg.alive || heavy) return; knockUp(room, tg, K.fly, 9); pullTo(room, tg, lx, lz, K.fly); });
    later(room, K.throwAt + K.fly, () => {
      if (!p.alive) return; const x = heavy ? tg.x : lx, z = heavy ? tg.z : lz;
      if (tg.alive) damage(room, p, tg, K.dmg, fx, fz, 4, wk, { eff: { stun: K.stun } });
      areaHit(room, p, x, 0.8, z, K.rad, K.splash, K.knock, wk, { flat: 1, skip: new Set([tg.id]) });
      bcast(room, { t: 'spc', id: p.id, k: 'hthrown', x: r2(x), y: 0, z: r2(z), r: K.rad });
    });
    return true;
  };
  // Hulk Z: giải phóng toàn bộ cơn thịnh nộ – K.charge ms phát sáng xanh rực, mặt đất rung (miễn khống chế), rồi đấm tối thượng xuống đất:
  // sóng hủy diệt lan dần ra K.rad m (mỗi kẻ dính 1 lần, hất tung), sau đó cuồng nộ K.dur giây (tăng sát thương, tốc đánh, phòng thủ, tốc chạy)
  z.hulkquake = function (room, p, K) {
    const t = now(), wk = wkOf(p, '.z'), x = p.x, y = p.y, zz = p.z, once = new Set(), N = 6;
    busy(p, t, K.charge + 400);
    p.ccImmUntil = Math.max(p.ccImmUntil || 0, t + K.charge + K.dur * 1000); p.stunUntil = 0; p.freezeUntil = 0; p.rootUntil = 0; p.slowUntil = 0;
    bcast(room, { t: 'zsk', id: p.id, k: 'hquake', x: r2(x), y: r2(y), z: r2(zz), r: K.rad, c: K.charge / 1000, w: K.wave / 1000, d: K.dur });
    for (let i = 1; i <= N; i++) later(room, K.charge + (i - 1) * K.wave / N, () => {
      if (!p.alive) return;
      for (const o of areaHit(room, p, x, y + 0.6, zz, K.rad * i / N, K.dmg, K.knock, wk, { flat: 1, maxY: y + 5, skip: once }) || []) { once.add(o.id); knockUp(room, o, K.air, 14); }
    });
    later(room, K.charge, () => {
      if (!p.alive) return;
      p.buff = { atk: K.atk, def: K.def, spd: K.spd, dur: K.dur }; p.buffUntil = now() + K.dur * 1000; setHaste(room, p, { asp: K.asp, dur: K.dur });
    });
    return true;
  };
  // Người Nhện Q: bắn tơ tự ngắm kẻ địch gần hướng ngắm nhất (trong K.range m), trói chặt K.root ms, rồi lao tới tung cú đá (client tự lướt tới msg.zx/zz)
  sp.webkick = function (room, p, K, yaw, second) {
    const t = now(), wk = wkOf(p, second ? '.r' : ''), fx = Math.sin(yaw), fz = Math.cos(yaw), map = mapOf(room);
    let tg = null, bd = Infinity;
    for (const o of foesNear(room, p, K.range, t)) { const dx = o.x - p.x, dz = o.z - p.z, d = Math.hypot(dx, dz) || 1; if ((dx * fx + dz * fz) / d > 0.75 && d < bd && !S.lineBlocked(map, p.x, p.z, o.x, o.z)) { bd = d; tg = o; } }
    setCd(p, second, K, t); if (p.veh) dismount(room, p);
    if (!tg) { p.yaw = yaw; busy(p, t, 300); p[second ? 'rCd' : 'spCd'] = t + K.missCd * 1000; bcast(room, { ...spMsg(p, second, yaw), miss: 1 }); return true; }
    const d = Math.hypot(tg.x - p.x, tg.z - p.z) || 1, stop = Math.max(0, d - (tg.rad || 0.6) - 1.1);
    yaw = Math.atan2(tg.x - p.x, tg.z - p.z); p.yaw = yaw; busy(p, t, K.kickAt + 200);
    const msg = { ...spMsg(p, second, yaw), tg: tg.id, tx: r2(tg.x), tz: r2(tg.z), zip: 1, zat: K.zipAt / 1000, zx: r2(p.x + (tg.x - p.x) / d * stop), zz: r2(p.z + (tg.z - p.z) / d * stop) };
    damage(room, p, tg, K.dmg, 0, 0, 0, wk, { eff: { root: K.root } }); stunMob(tg, K.root, t);
    bcast(room, msg);
    if (p.bot) later(room, K.zipAt, () => { p.x = msg.zx; p.z = msg.zz; });
    later(room, K.kickAt, () => { // cú đá khi đã lao tới sát mục tiêu đang bị trói
      if (!p.alive || !tg.alive) return; const dx = tg.x - p.x, dz = tg.z - p.z, l = Math.hypot(dx, dz) || 1;
      if (l > (tg.rad || 0) + 4) return;
      damage(room, p, tg, K.kdmg, dx / l, dz / l, K.knock, wk);
      bcast(room, { t: 'spc', id: p.id, k: 'hkick', ...pos(p), yaw: r2(Math.atan2(dx, dz)), tx: r2(tg.x), ty: r2(tg.y || 0), tz: r2(tg.z) });
    });
    return true;
  };
  // Người Nhện E: phóng tơ bám lên cao phía trước rồi đu người bay tới K.len m theo hướng nhìn (client tự bay)
  sp.webswing = function (room, p, K, yaw, second) {
    const t = now(), len = S.lineLen(mapOf(room), p.x, p.z, yaw, K.len);
    setCd(p, second, K, t); p.yaw = yaw; p.lastAtkAt = t; if (p.veh) dismount(room, p);
    const msg = { ...spMsg(p, second, yaw), len: r2(len), d: K.time / 1000, zx: r2(p.x + Math.sin(yaw) * len), zz: r2(p.z + Math.cos(yaw) * len) };
    if (p.bot) { p.x = msg.zx; p.z = msg.zz; }
    bcast(room, msg);
    return true;
  };
  // Người Nhện C: giác quan nhện K.dur giây – tự né K.n đòn (preDamage), mỗi lần né lướt ngang thần tốc
  c.spidersense = function (room, p, K) {
    const t = now(); p.sense = { until: t + K.dur * 1000, n: K.n, K };
    bcast(room, { t: 'spc', id: p.id, k: 'hsenseon', ...pos(p), d: K.dur });
    return true;
  };
  // Người Nhện Z: phóng lên trời (client tự bay), bắn hàng trăm sợi tơ thành bão tơ K.rad m trói chặt mọi kẻ địch,
  // rồi lao xuống đấm cực mạnh – nổ tơ K.brad m: sát thương cực đại, trói + choáng K.stun ms. Bất tử trong lúc trên không.
  z.webstorm = function (room, p, K) {
    const t = now(), x = p.x, y = p.y, zz = p.z, wk = wkOf(p, '.z');
    busy(p, t, K.landAt + 300); if (p.veh) dismount(room, p);
    p.godUntil = Math.max(p.godUntil || 0, t + K.landAt); p.ccImmUntil = Math.max(p.ccImmUntil || 0, t + K.landAt); p.stunUntil = 0; p.freezeUntil = 0; p.rootUntil = 0;
    bcast(room, { t: 'zsk', id: p.id, k: 'webstorm', x: r2(x), y: r2(y), z: r2(zz), r: K.rad, st: K.stormAt / 1000, d: K.landAt / 1000 });
    later(room, K.stormAt, () => { if (!p.alive) return; const h = areaHit(room, p, x, y + 0.6, zz, K.rad, K.sdmg, 0, wk, { flat: 1, maxY: y + 8, fx: { eff: { root: K.root } } }) || []; for (const o of h) stunMob(o, K.root, now()); });
    later(room, K.landAt, () => {
      if (!p.alive) return;
      const h = areaHit(room, p, p.x, p.y + 0.6, p.z, K.brad, K.dmg, K.knock, wk, { flat: 1, maxY: p.y + 5, fx: { eff: { root: K.stun, stun: K.stun } } }) || [];
      for (const o of h) stunMob(o, K.stun, now());
      bcast(room, { t: 'zsk', id: p.id, k: 'webstormland', ...pos(p), r: K.brad });
    });
    return true;
  };

  return { sp, c, z, mapTick, onPlayerDeath, possess, preDamage };
};
