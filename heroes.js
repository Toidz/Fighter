// Chiêu riêng của nhóm nhân vật mới (Quan Vũ, Ichigo, Saitama, Deku, Jotaro) và sự kiện của map Phố Neon / Trạm Không Gian.
// server.js gọi: sp[kind](room, p, K, yaw, second, m) trong useSpecial, c[kind](room, p, K, m) trong useC, z[kind](room, p, K, m) trong useZ (cả hai đã tính hồi chiêu trước khi gọi), mapTick(room, t) mỗi nhịp.
// Mọi sát thương đi qua damage / areaHit / beamHit của server.js.
module.exports = function createHeroes(A) {
  const { S, C, now, bcast, send, damage, areaHit, beamHit, coneHit, targets, friendly, invis, setHaste, pullTo, knockUp, mapOf, dismount, spawnMinion, maxHpOf, blindArea, setWeak } = A;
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
      later(room, 150 + K.dur, () => { if (p.alive) coneHit(room, p, p.x, p.z, p.yaw, K.len, K.arc + 10, K.fin, K.finKnock, wk); });
      return true;
    },
    // Deku Q (St. Louis Smash): lướt K.len m trong K.time ms (người chơi tự lướt ở client, tự bẻ hướng vào mục tiêu; bot do server dời).
    // Tới nơi: đá smash kẻ địch gần nhất trong K.hitR m phía trước – sát thương, hất văng, choáng K.stun ms
    smashkick(room, p, K, yaw, second) {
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
        bcast(room, { t: 'spc', id: p.id, k: 'hsmash', ...pos(p), yaw: r2(Math.atan2(dx, dz)), tx: r2(tg.x), ty: r2(tg.y || 0), tz: r2(tg.z) });
      });
      return true;
    },
  };
  // Jotaro E (Star Breaker): Star Platinum dồn lực K.charge ms rồi đấm, sóng xung kích hình sao đi K.len m trong K.time ms,
  // mỗi kẻ địch trong K.w m quanh đường đi trúng một lần khi sóng tới chỗ nó và bị hất văng theo hướng đấm
  sp.starbreaker = function (room, p, K, yaw, second) {
    const t = now(), wk = wkOf(p, second ? '.r' : ''), x0 = p.x, y0 = p.y, z0 = p.z, len = S.lineLen(mapOf(room), x0, z0, yaw, K.len), hit = new Set(), N = 12, sx = Math.sin(yaw), sz = Math.cos(yaw);
    setCd(p, second, K, t); busy(p, t, K.charge + 350); p.yaw = yaw; if (p.veh) dismount(room, p);
    bcast(room, { ...spMsg(p, second, yaw), len: r2(len), d: K.charge / 1000, fly: K.time / 1000 });
    for (let i = 1; i <= N; i++) later(room, K.charge + K.time * i / N, () => {
      if (!p.alive) return;
      const a = len * i / N, x = x0 + sx * a, z = z0 + sz * a;
      for (const o of targets(room)) {
        if (friendly(p, o) || hit.has(o.id) || Math.hypot(o.x - x, o.z - z) > K.w + (o.rad || C.PLAYER_R) || Math.abs((o.y || 0) - y0) > K.w + 1.2) continue;
        hit.add(o.id); damage(room, p, o, K.dmg, sx, sz, K.knock, wk);
      }
    });
    return true;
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
    // Levi: bay lên xoay K.time ms (người chơi tự lái bằng phím di chuyển, bot đuổi theo mục tiêu), +K.atk tấn công, K.n đợt chém mọi kẻ địch
    // trong K.rad m quanh chỗ đang bay, rồi lao xuyên mục tiêu chính (tin 'odmfin'; đã chết hoặc ở xa thì kẻ gần nhất)
    odmstorm(room, p, K, m) {
      const t = now(), foes = foesNear(room, p, K.rad, t);
      if (!foes.length) { p.zCd = 0; return false; } // không có ai: không tính hồi chiêu
      if (p.veh) dismount(room, p);
      const main = aimFoe(room, p, yawOf(p, m), K.rad, 0.5, t) || foes[0], y = p.y, wk = wkOf(p, '.z'), end = K.time + K.finAt;
      busy(p, t, end + 200); shield(p, t, end + 250);
      const spd = p.buffUntil > t && p.buff ? p.buff.spd || 0 : 0;
      p.buff = { atk: K.atk, def: 0, spd, dur: end / 1000 }; p.buffUntil = t + end + 150;
      bcast(room, { t: 'zsk', id: p.id, k: 'odmstorm', ...pos(p), yaw: r2(yawOf(p, m)) });
      const near1 = () => (main.alive && Math.hypot(main.x - p.x, main.z - p.z) < K.rad ? main : foesNear(room, p, K.rad, now())[0]);
      for (let i = 1; i <= K.n; i++) later(room, K.time * i / (K.n + 1), () => {
        if (!p.alive) return;
        if (p.bot) { const o = near1(), d = o ? Math.hypot(o.x - p.x, o.z - p.z) : 0; if (d > 3) { p.x += (o.x - p.x) / d * 1.2; p.z += (o.z - p.z) / d * 1.2; S.resolveCircles(mapOf(room), p, C.PLAYER_R); } }
        areaHit(room, p, p.x, y + 0.9, p.z, K.rad, K.dmg, 0, wk, { flat: 1 });
      });
      later(room, K.time, () => {
        if (!p.alive) return;
        const tg = near1(); bcast(room, { t: 'zsk', id: p.id, k: 'odmfin', ...pos(p), tg: tg ? tg.id : 0 });
        if (!tg) return;
        const x = p.x, z0 = p.z;
        later(room, K.finAt, () => {
          if (!p.alive || !tg.alive) return;
          const dx = tg.x - x, dz = tg.z - z0, d = Math.hypot(dx, dz) || 1;
          damage(room, p, tg, K.fin, dx / d, dz / d, K.knock, wk);
          if (p.bot) { p.x = tg.x + dx / d * 2; p.z = tg.z + dz / d * 2; S.resolveCircles(mapOf(room), p, C.PLAYER_R); }
        });
      });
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
    // Jotaro: ngừng thời gian, +K.atk tấn công trong lúc đó – kẻ địch trong K.rad đứng im K.dur ms (boss một nửa); bỏ qua ai đang bất tử / miễn khống chế
    timestop(room, p, K) {
      const t = now(), ids = [];
      busy(p, t, 300); p.buff = { atk: K.atk, def: 0, spd: 0, dur: K.dur / 1000 }; p.buffUntil = t + K.dur;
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
    tg.kdGuard = tg.kdScale = null;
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
  // fm: dạng biến hình dùng chung cơ chế nhập xác (demon: Muzan hoá quỷ · skel: David Cyberskeleton); zc: hồi chiêu Z thật còn lại (giây)
  function endPossess(room, p) {
    const P = p.poss; p.poss = null;
    const msg = { t: 'possend', id: p.id };
    if (P && P.fm) { msg.fm = P.fm; if (P.fm === 'skel') { msg.zc = Math.max(0, r2(((p.zCd || 0) - now()) / 1000)); p.powUntil = 0; p.buffUntil = 0; } if (P.fm === 'ape') apeEnd(p, msg); } if (P && P.fm === 'core') coreEnd(room, p, msg); if (P && P.fm === 'gun') gunEnd(room, p, msg);
    bcast(room, msg);
  }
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
      tg.sense.n--; const K = tg.sense.K; bcast(room, hitMsg(att, tg, wk, K.txt || '🕷️ NÉ ĐÒN'));
      if (K.counter) { tg.pow = K.counter; tg.powUntil = t + 2500; } // Aki: nhìn trước nên phản công mạnh hơn
      const ax = att.x - tg.x, az = att.z - tg.z, l = Math.hypot(ax, az) || 1, side = Math.random() < 0.5 ? 1 : -1;
      const dyaw = Math.atan2(az / l * side, -ax / l * side), len = S.lineLen(mapOf(room), tg.x, tg.z, dyaw, K.dash); // lướt ngang, vuông góc với hướng đòn tới
      tg.godUntil = Math.max(tg.godUntil || 0, t + 300);
      bcast(room, { t: 'spc', id: tg.id, k: 'hsdodge', ...pos(tg), yaw: r2(dyaw), len: r2(len), d: 0.16 });
      if (tg.bot) { tg.x += Math.sin(dyaw) * len; tg.z += Math.cos(dyaw) * len; }
      return false;
    }
    if (!pure && att && att !== tg && tg.moonDg && tg.moonDg.until > t) { moonDodge(room, att, tg, wk, fx, t); return false; } // Kokushibou C: nguyệt ảnh né đòn, chém trả
    if (!pure && att && att !== tg && tg.obGuard && tg.obGuard.until > t) { obBlock(room, att, tg, wk); return false; } // Obrakhan C: đại đao chặn hẳn đòn, phản công ngay
    if (!pure && att && att !== tg && tg.qinShield && tg.qinShield.until > t && att.alive) { // Tần Thủy Hoàng C: khí đế vương hấp thụ bớt sát thương, phản chấn kẻ đánh
      const Q = tg.qinShield, K = Q.K; dmg *= 1 - K.absorb;
      if (t - Q.last >= K.gap && Math.hypot(att.x - tg.x, att.z - tg.z) <= K.reach && !(fx && fx.refl)) { Q.last = t; qinReflect(room, tg, att, wk, K); }
    }
    if (!pure && att && att !== tg && tg.aegis && tg.aegis.until > t) { // Đội trưởng Mỹ: khiên chặn đòn từ phía trước, tích động lực
      const fx2 = Math.sin(tg.yaw), fz2 = Math.cos(tg.yaw), ax = att.x - tg.x, az = att.z - tg.z, l = Math.hypot(ax, az) || 1, A = tg.aegis;
      if ((ax * fx2 + az * fz2) / l >= Math.cos((A.K.arc / 2) * Math.PI / 180)) { const cut = dmg * A.K.block; A.stored += cut; dmg -= cut; }
    }
    if (!pure && att && att !== tg && tg.zGuard && tg.zGuard.until > t) dmg *= 1 - tg.zGuard.K.red; // Zoro C: Haki Bá Vương – giảm sát thương (chém trả ở postDamage)
    if (!pure && att && att !== tg && tg.sunM && tg.sunM.until > t) dmg *= 1 - tg.sunM.K.red; // Itachi C: Nhật Kính Hộ Thân – giảm mạnh sát thương (phản đòn ở postDamage)
    if (!pure && att && att !== tg && tg.wolfG && tg.wolfG.until > t) { // Kakashi C: Nguyệt Lang Giáp – đòn từ phía trước bị chặn hẳn, hướng khác giảm sát thương
      const G = tg.wolfG, ax = att.x - tg.x, az = att.z - tg.z, l = Math.hypot(ax, az) || 1;
      if ((ax * Math.sin(tg.yaw) + az * Math.cos(tg.yaw)) / l >= Math.cos((G.K.arc / 2) * Math.PI / 180)) {
        bcast(room, hitMsg(att, tg, wk, '🐺 CHẶN'));
        if (t - G.fx > 130) { G.fx = t; bcast(room, { t: 'spc', id: tg.id, k: 'wgblock', ...pos(tg), yaw: r2(Math.atan2(ax, az)) }); }
        return false;
      }
      dmg *= 1 - G.K.red;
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
  // Hulk Q Thunder Clap: đập hai tay, sóng xung kích hình nón K.len m
  sp.thunderclap = function (room, p, K, yaw, second) {
    const t = now(), wk = wkOf(p, second ? '.r' : ''), tg = aimFoe(room, p, yaw, K.len, 0.75, t);
    if (tg) yaw = Math.atan2(tg.x - p.x, tg.z - p.z);
    setCd(p, second, K, t); busy(p, t, K.delay + 250); p.yaw = yaw; if (p.veh) dismount(room, p);
    bcast(room, { ...spMsg(p, second, yaw), d: K.delay / 1000 });
    later(room, K.delay, () => { if (p.alive) coneHit(room, p, p.x, p.z, yaw, K.len, K.arc, K.dmg, K.knock, wk); });
    return true;
  };
  // Hulk E Gamma Smash: nhảy lên (client tự bay) rồi lao xuống điểm ngắm: K.rad m – K.dmg + hất tung
  sp.gammasmash = function (room, p, K, yaw, second) {
    const t = now(), wk = wkOf(p, second ? '.r' : ''), P = aimPoint(room, p, yaw, K, t);
    const len = S.lineLen(mapOf(room), p.x, p.z, P.yaw, Math.hypot(P.x - p.x, P.z - p.z)), x = p.x + Math.sin(P.yaw) * len, z = p.z + Math.cos(P.yaw) * len;
    setCd(p, second, K, t); busy(p, t, K.delay + 250); freeCc(p, t, K.delay); p.yaw = P.yaw; if (p.veh) dismount(room, p);
    bcast(room, { ...spMsg(p, second, P.yaw), tx: r2(x), tz: r2(z), d: K.delay / 1000, rad: K.rad });
    later(room, K.delay, () => {
      if (!p.alive) return;
      if (p.bot) { p.x = x; p.z = z; }
      const hs = areaHit(room, p, x, 0.9, z, K.rad, K.dmg, K.knock, wk, { flat: 1, maxY: 4 }).filter((o) => o.alive && o.kind !== 'boss' && o.kind !== 'tower');
      for (const o of hs) knockUp(room, o, K.up, 13);
      if (hs.length) bcast(room, { t: 'yaup', id: p.id, ids: hs.map((o) => o.id) });
      bcast(room, { t: 'spc', id: p.id, k: 'gsland', x: r2(x), y: 0, z: r2(z), r: K.rad });
    });
    return true;
  };
  // Hulk C Unstoppable Rage: K.dur giây giảm K.red sát thương nhận vào, miễn khống chế (xoá hiệu ứng đang dính)
  c.gammarage = function (room, p, K) {
    const t = now(), ms = K.dur * 1000;
    freeCc(p, t, ms); p.slowUntil = 0;
    p.dr = K.red; p.drUntil = t + ms; p.drTxt = '☢️ CUỒNG NỘ';
    bcast(room, { t: 'spc', id: p.id, k: 'grage', ...pos(p), d: K.dur });
    return true;
  };
  // Hulk Z World Breaker: gồng K.charge ms rồi đấm đất K.n lần (mỗi K.every ms), mỗi cú địa chấn K.rad m quanh Hulk; cú cuối K.fin + hất tung
  z.cataclysm = function (room, p, K) {
    const t = now(), wk = wkOf(p, '.z'), total = K.charge + (K.n - 1) * K.every + 300;
    busy(p, t, total); freeCc(p, t, total); p.slowUntil = 0; if (p.veh) dismount(room, p);
    if (!(p.drUntil > t + total)) { p.dr = K.red; p.drUntil = t + total; p.drTxt = '☢️ CUỒNG NỘ'; }
    bcast(room, { t: 'zsk', id: p.id, k: 'gcata', ...pos(p), c: K.charge / 1000, d: total / 1000 });
    for (let i = 0; i < K.n; i++) later(room, K.charge + i * K.every, () => {
      if (!p.alive) return;
      const last = i === K.n - 1;
      const hs = areaHit(room, p, p.x, p.y + 0.6, p.z, K.rad, last ? K.fin : K.dmg, last ? K.finKnock : K.knock, wk, { flat: 1, maxY: p.y + 5 }).filter((o) => o.alive && o.kind !== 'boss' && o.kind !== 'tower');
      if (last) { for (const o of hs) knockUp(room, o, K.up, 15); if (hs.length) bcast(room, { t: 'yaup', id: p.id, ids: hs.map((o) => o.id) }); }
      bcast(room, { t: 'zsk', id: p.id, k: 'gquake', i, last: last ? 1 : 0, ...pos(p), r: K.rad });
    });
    return true;
  };
  // Người Nhện Q Web Strike: bắn tơ vào kẻ địch gần hướng ngắm, kéo mình lao tới (client tự lướt tới msg.zx/zz) rồi đá trên không: K.dmg + choáng K.stun ms
  sp.webstrike = function (room, p, K, yaw, second) {
    const t = now(), wk = wkOf(p, second ? '.r' : ''), map = mapOf(room), aim = aimFoe(room, p, yaw, K.range, 0.72, t);
    const tg = aim && !S.lineBlocked(map, p.x, p.z, aim.x, aim.z) ? aim : null;
    setCd(p, second, K, t); if (p.veh) dismount(room, p);
    if (!tg) { p.yaw = yaw; busy(p, t, 300); p[second ? 'rCd' : 'spCd'] = t + K.missCd * 1000; bcast(room, { ...spMsg(p, second, yaw), miss: 1 }); return true; }
    const d = Math.hypot(tg.x - p.x, tg.z - p.z) || 1, stop = Math.max(0, d - (tg.rad || 0.6) - 1);
    yaw = Math.atan2(tg.x - p.x, tg.z - p.z); p.yaw = yaw; busy(p, t, K.hitAt + 200); freeCc(p, t, K.hitAt);
    const msg = { ...spMsg(p, second, yaw), tg: tg.id, tx: r2(tg.x), tz: r2(tg.z), zip: 1, zat: K.zipAt / 1000, zx: r2(p.x + (tg.x - p.x) / d * stop), zz: r2(p.z + (tg.z - p.z) / d * stop) };
    damage(room, p, tg, K.web, 0, 0, 0, wk, { eff: { root: K.hitAt + 100 } }); stunMob(tg, K.hitAt + 100, t); // tơ dính: không chạy kịp
    bcast(room, msg);
    if (p.bot) later(room, K.zipAt, () => { p.x = msg.zx; p.z = msg.zz; });
    later(room, K.hitAt, () => {
      if (!p.alive || !tg.alive) return; const dx = tg.x - p.x, dz = tg.z - p.z, l = Math.hypot(dx, dz) || 1;
      if (Math.hypot(tg.x - msg.zx, tg.z - msg.zz) > 6) return; // đo từ điểm đáp: mạng trễ vị trí cũng không làm hụt đòn
      damage(room, p, tg, K.dmg, dx / l, dz / l, K.knock, wk, { eff: { stun: K.stun } }); stunMob(tg, K.stun, now());
      bcast(room, { t: 'spc', id: p.id, k: 'hkick', ...pos(p), yaw: r2(Math.atan2(dx, dz)), tx: r2(tg.x), ty: r2(tg.y || 0), tz: r2(tg.z) });
    });
    return true;
  };
  // Người Nhện E: phóng tơ bám lên cao phía trước rồi đu người bay tới K.len m theo hướng nhìn (client tự bay)
  sp.webswing = function (room, p, K, yaw, second) {
    const t = now(), ck = second ? 'rCh' : 'spCh', len = S.lineLen(mapOf(room), p.x, p.z, yaw, K.len);
    if (t < (p.blinkGap || 0)) return false;
    if (!(p[ck] > 0)) p[ck] = K.charges || 1; // đã hồi chiêu xong: nạp lại đủ lượt
    p[ck]--; p.blinkGap = t + (K.gap || 0);
    if (p[ck] <= 0) setCd(p, second, K, t);
    p.yaw = yaw; p.lastAtkAt = t; if (p.veh) dismount(room, p);
    const msg = { ...spMsg(p, second, yaw), len: r2(len), d: K.time / 1000, zx: r2(p.x + Math.sin(yaw) * len), zz: r2(p.z + Math.cos(yaw) * len), n: p[ck] };
    if (p.bot) { p.x = msg.zx; p.z = msg.zz; }
    bcast(room, msg);
    return true;
  };
  // Akaza C: lấy đà K.wind ms (bị choáng / đóng băng lúc này thì hụt), rồi lướt tới K.len m (tự bám kẻ địch gần hướng nhìn, dừng ngay trước nó – client tự lướt) rồi tung cú đá đánh văng;
  // K.charges lượt liên tiếp (cách nhau K.gap ms), hết lượt mới hồi chiêu. msg.n: số lượt còn lại
  c.dashkick = function (room, p, K, m) {
    const t = now();
    if (t < (p.cGap || 0) - 100) return false;
    if (!(p.cCh > 0)) p.cCh = K.charges;
    p.cCh--; p.cGap = t + K.gap; p.invisUntil = 0; p.lastAtkAt = t;
    if (p.cCh <= 0) p.cCd = t + (room.demo ? 1200 : K.cd * 1000);
    p.yaw = yawOf(p, m); busy(p, t, K.wind + K.time + 150); if (p.veh) dismount(room, p);
    bcast(room, { t: 'spc', id: p.id, k: 'hdwind', ...pos(p), yaw: r2(p.yaw), d: K.wind / 1000, n: p.cCh });
    later(room, K.wind, () => {
      const t2 = now(); if (!p.alive || p.stunUntil > t2 || p.freezeUntil > t2 || p.rootUntil > t2) return;
      let yaw = p.yaw, best = null, bd = K.len + 1.5; const fx = Math.sin(yaw), fz = Math.cos(yaw), x0 = p.x, y0 = p.y, z0 = p.z, wk = wkOf(p, '.c');
      for (const o of foesNear(room, p, K.len + 1.5, t2)) { const dx = o.x - x0, dz = o.z - z0, d = Math.hypot(dx, dz) || 1; if ((dx * fx + dz * fz) / d > 0.62 && d < bd) { bd = d; best = o; } }
      if (best) yaw = Math.atan2(best.x - x0, best.z - z0);
      let len = S.lineLen(mapOf(room), x0, z0, yaw, K.len); if (best) len = Math.min(len, Math.max(0, bd - 1.1));
      p.yaw = yaw; if (p.bot) { p.x += Math.sin(yaw) * len; p.z += Math.cos(yaw) * len; }
      bcast(room, { t: 'spc', id: p.id, k: 'hdkick', x: r2(x0), y: r2(y0), z: r2(z0), yaw: r2(yaw), len: r2(len), d: K.time / 1000 });
      later(room, K.time, () => {
        if (!p.alive) return;
        for (const o of beamHit(room, p, x0, y0, z0, yaw, len + 1.6, K.w, K.dmg, K.knock, wk) || []) stunMob(o, K.stun || 0, now());
      });
    });
    return true;
  };
  // Người Nhện C: giác quan nhện K.dur giây – tự né K.n đòn (preDamage), mỗi lần né lướt ngang thần tốc
  c.spidersense = function (room, p, K) {
    const t = now(); p.sense = { until: t + K.dur * 1000, n: K.n, K };
    bcast(room, { t: 'spc', id: p.id, k: 'hsenseon', ...pos(p), d: K.dur });
    return true;
  };
  // Người Nhện Z Maximum Spider Assault: tơ kéo tối đa K.max kẻ địch trong K.rad m lại và hất bổng, đấm đá K.n đòn (bất tử),
  // rồi đập từ trên cao: nổ tơ K.brad m – K.fin + hất văng + choáng
  z.spiderassault = function (room, p, K, m) {
    const t = now(), wk = wkOf(p, '.z'), map = mapOf(room), list = foesNear(room, p, K.rad, t).slice(0, K.max);
    if (!list.length) { p.zCd = t + 1000; return false; }
    const first = list[0], cx = first.x, cz = first.z, rush = K.gather + K.n * K.every, total = rush + K.wind;
    if (p.veh) dismount(room, p);
    p.yaw = Math.atan2(cx - p.x, cz - p.z); busy(p, t, total + 300); freeCc(p, t, total + 100); p.godUntil = Math.max(p.godUntil || 0, t + total + 100);
    const alive = () => list.filter((o) => o.alive);
    for (const o of list) { damage(room, p, o, K.web, 0, 0, 0, wk, { eff: { stun: total } }); stunMob(o, total, t); }
    bcast(room, { t: 'zsk', id: p.id, k: 'sastart', ...pos(p), yaw: r2(p.yaw), ids: list.map((o) => o.id), tx: r2(cx), tz: r2(cz), d: K.gather / 1000, tot: total / 1000 });
    later(room, K.gather * 0.35, () => { // kéo cả đám lại một chỗ rồi hất lên
      alive().forEach((o, i) => { if (i) { const a = i * 2.4; pullTo(room, o, cx + Math.sin(a) * 1.3, cz + Math.cos(a) * 1.3, 180); } });
    });
    later(room, K.gather * 0.6, () => { const up = alive(); for (const o of up) knockUp(room, o, 900, 13); bcast(room, { t: 'yaup', id: p.id, ids: up.map((o) => o.id) }); });
    let a = p.yaw + Math.PI;
    for (let i = 0; i < K.n; i++) later(room, K.gather + i * K.every, () => {
      if (!p.alive) return;
      const up = alive(); if (!up.length) return;
      const tg = up[i % up.length]; a += 2.3;
      const at = { x: tg.x + Math.sin(a) * (1.2 + (tg.rad || 0)), z: tg.z + Math.cos(a) * (1.2 + (tg.rad || 0)), y: 0 }, from = pos(p);
      S.resolveCircles(map, at, C.PLAYER_R); p.yaw = Math.atan2(tg.x - at.x, tg.z - at.z); jirenMove(room, p, at.x, at.z);
      for (const o of up) { damage(room, p, o, K.dmg, 0, 0, 0, wk); knockUp(room, o, K.every + 200, 3.4); } // giữ lơ lửng
      bcast(room, { t: 'zsk', id: p.id, k: 'sahit', i, x: from.x, y: from.y, z: from.z, x2: r2(at.x), z2: r2(at.z), tx: r2(tg.x), ty: r2(tg.y || 0), tz: r2(tg.z), yaw: r2(p.yaw) });
    });
    const centre = () => { const up = alive(); return up.length ? { x: up.reduce((s, o) => s + o.x, 0) / up.length, z: up.reduce((s, o) => s + o.z, 0) / up.length, y: up[0].y || 0 } : { x: cx, z: cz, y: 0 }; };
    later(room, rush, () => { if (!p.alive) return; const c0 = centre(); p.yaw = Math.atan2(c0.x - p.x, c0.z - p.z); bcast(room, { t: 'zsk', id: p.id, k: 'sawind', ...pos(p), yaw: r2(p.yaw), tx: r2(c0.x), tz: r2(c0.z), d: K.wind / 1000 }); });
    later(room, total, () => {
      if (!p.alive) return;
      const c0 = centre(); jirenMove(room, p, c0.x - Math.sin(p.yaw) * 0.8, c0.z - Math.cos(p.yaw) * 0.8);
      for (const o of areaHit(room, p, c0.x, c0.y + 0.9, c0.z, K.brad, K.fin, K.knock, wk, { flat: 1, fx: { eff: { stun: K.stun } } })) stunMob(o, K.stun, now());
      bcast(room, { t: 'zsk', id: p.id, k: 'safin', x: r2(c0.x), y: 0, z: r2(c0.z), r: K.brad });
    });
    return true;
  };

  /* ------------------------------------------------------------ tiện ích chung cho nhóm nhân vật sau */
  const healBy = (room, p, amt) => { if (!p.alive || !(amt > 0) || p.hp >= p.maxHp) return 0; const h = Math.min(p.maxHp - p.hp, Math.round(amt)); p.hp += h; bcast(room, { t: 'rg', id: p.id, hp: Math.ceil(p.hp) }); return h; };
  // kẻ địch gần hướng ngắm nhất trong rad (cos góc lệch > aim)
  const aimFoe = (room, p, yaw, rad, aim, t) => { const fx = Math.sin(yaw), fz = Math.cos(yaw); let best = null, bd = Infinity; for (const o of foesNear(room, p, rad, t)) { const dx = o.x - p.x, dz = o.z - p.z, d = Math.hypot(dx, dz) || 1; if ((dx * fx + dz * fz) / d > aim && d < bd) { bd = d; best = o; } } return best; };
  // điểm rơi của chiêu ném / triệu hồi: kẻ địch gần tâm ngắm, không có thì trước mặt fwd m
  const aimPoint = (room, p, yaw, K, t) => { const tg = aimFoe(room, p, yaw, K.range, 0.5, t); if (tg) return { tg, x: tg.x, z: tg.z, yaw: Math.atan2(tg.x - p.x, tg.z - p.z) }; const l = S.lineLen(mapOf(room), p.x, p.z, yaw, K.fwd); return { tg: null, x: p.x + Math.sin(yaw) * l, z: p.z + Math.cos(yaw) * l, yaw }; };
  const foesAt = (room, p, x, z, rad) => targets(room).filter((o) => o !== p && !friendly(p, o) && o.alive && o.kind !== 'tower' && Math.hypot(o.x - x, o.z - z) < rad + (o.rad || 0));
  const slowFx = (K, extra) => ({ eff: { slow: K.slow, slowK: K.slowK, ...(extra || {}) } });
  const freeCc = (p, t, ms) => { p.ccImmUntil = Math.max(p.ccImmUntil || 0, t + ms); p.stunUntil = 0; p.freezeUntil = 0; p.rootUntil = 0; };
  // chiêu bay thẳng: đi hết len m trong ms mili giây, mỗi mục tiêu trúng 1 lần khi chiêu bay tới chỗ nó
  function travel(room, p, x0, y0, z0, yaw, len, w, ms, fn) {
    const sx = Math.sin(yaw), sz = Math.cos(yaw), once = new Set(), steps = Math.max(1, Math.ceil(ms / 60)), per = len / steps;
    for (let i = 0; i < steps; i++) later(room, i * 60, () => {
      if (!p.alive) return;
      const a0 = Math.max(0, i * per - 1.5), a1 = (i + 1) * per;
      for (const o of targets(room)) {
        if (friendly(p, o) || once.has(o.id) || !o.alive) continue;
        const dx = o.x - x0, dz = o.z - z0, a = dx * sx + dz * sz, r = o.rad || C.PLAYER_R;
        if (a < a0 - r || a > a1 + r || Math.abs(dx * sz - dz * sx) > w + r || o.y - y0 > 2.6 || o.y - y0 < -3.2) continue;
        once.add(o.id); fn(o, sx, sz);
      }
    });
  }

  /* ------------------------------------------------------------ Tanjiro (Nước hoá Mặt Trời) · Kakashi Q */
  // rồng bay thẳng K.len m trong K.ms ms sau khi gồng K.charge ms, tự hướng về kẻ địch gần tâm ngắm; hit(o, ax, az) chạy một lần trên mỗi kẻ nó đi qua
  const lineDragon = (room, p, K, yaw, second, hit) => {
    const t = now(), tg = aimFoe(room, p, yaw, K.len, 0.6, t);
    if (tg) yaw = Math.atan2(tg.x - p.x, tg.z - p.z);
    if (p.veh) dismount(room, p);
    const x0 = p.x, y0 = p.y, z0 = p.z, len = S.lineLen(mapOf(room), x0, z0, yaw, K.len);
    setCd(p, second, K, t); busy(p, t, K.charge + 250); p.yaw = yaw;
    bcast(room, { ...spMsg(p, second, yaw), d: K.charge / 1000, len: r2(len), ms: K.ms / 1000 });
    later(room, K.charge, () => { if (p.alive) travel(room, p, x0, y0, z0, yaw, len, K.w, K.ms, hit); });
    return true;
  };
  // Tanjiro Q: rồng nước hoá rồng lửa (đổi ở mét thứ K.turn, chỉ là hình ảnh)
  sp.suidragon = (room, p, K, yaw, second) => { const wk = wkOf(p, second ? '.r' : ''); return lineDragon(room, p, K, yaw, second, (o, ax, az) => damage(room, p, o, K.dmg, ax, az, K.knock, wk)); };
  // Kakashi Q: lôi long – choáng K.stun ms, điện giật thêm K.shocks lần cách nhau K.every ms
  sp.raidragon = (room, p, K, yaw, second) => {
    const wk = wkOf(p, second ? '.r' : '');
    return lineDragon(room, p, K, yaw, second, (o, ax, az) => {
      damage(room, p, o, K.dmg, ax, az, K.knock, wk, { eff: { stun: K.stun } }); if (!o.alive) return;
      stunMob(o, K.stun, now()); bcast(room, { t: 'spc', id: p.id, k: 'raishock', tg: o.id, d: K.shocks * K.every / 1000 });
      for (let i = 1; i <= K.shocks; i++) later(room, i * K.every, () => { if (o.alive) damage(room, p, o, K.sdmg, 0, 0, 0, wk); });
    });
  };
  // Tanjiro E: chạy vòng quanh mục tiêu chém K.n nhát nước (mỗi K.every ms, xoay thêm K.turn rad, K.rad m quanh mục tiêu), sau K.wind ms chém lửa nổ K.finR m. Không có mục tiêu: không mất lượt
  sp.suiwheel = function (room, p, K, yaw, second, m) {
    const t = now(), wk = wkOf(p, second ? '.r' : ''), map = mapOf(room), end = K.n * K.every + K.wind;
    let tg = m && m.tg ? targets(room).find((o) => o.id === +m.tg && o.alive && !friendly(p, o)) : null;
    if (!tg) tg = aimFoe(room, p, yaw, K.range, 0.4, t) || (p.bot ? foesNear(room, p, K.range, t)[0] : null);
    if (!tg || Math.hypot(tg.x - p.x, tg.z - p.z) > K.range + (tg.rad || 0) + 3) return false;
    if (p.veh) dismount(room, p);
    let cx = tg.x, cz = tg.z, cy = tg.y || 0, a = Math.atan2(p.x - tg.x, p.z - tg.z);
    const track = () => { if (tg.alive) { cx = tg.x; cz = tg.z; cy = tg.y || 0; } };
    const move = (dist, ms) => { const from = pos(p), at = { x: cx + Math.sin(a) * dist, z: cz + Math.cos(a) * dist, y: 0 }; S.resolveCircles(map, at, C.PLAYER_R); p.yaw = Math.atan2(cx - at.x, cz - at.z); jirenMove(room, p, at.x, at.z, ms); return { ...from, x2: r2(at.x), z2: r2(at.z), tx: r2(cx), ty: r2(cy), tz: r2(cz), yaw: r2(p.yaw) }; };
    setCd(p, second, K, t); busy(p, t, end + 200); freeCc(p, t, end + 100); p.yaw = a + Math.PI;
    bcast(room, { ...spMsg(p, second, p.yaw), tg: tg.id, d: end / 1000 });
    for (let i = 0; i < K.n; i++) later(room, i * K.every, () => {
      if (!p.alive) return;
      track(); if (i) a += K.turn;
      bcast(room, { t: 'spc', id: p.id, k: 'swhit', i, ...move(K.orbit + (tg.rad || C.PLAYER_R), K.every) });
      for (const o of areaHit(room, p, cx, cy + 0.9, cz, K.rad, K.dmg, 0, wk, { flat: 1, fx: { eff: { stun: K.every + 130, bleed: 0 } } })) stunMob(o, K.every + 130, now());
    });
    later(room, K.n * K.every, () => { if (!p.alive) return; track(); a += K.turn; bcast(room, { t: 'spc', id: p.id, k: 'swwind', d: K.wind / 1000, ...move(K.orbit + 0.4 + (tg.rad || C.PLAYER_R), K.wind * 0.6) }); for (const o of foesAt(room, p, cx, cz, K.rad)) stunMob(o, K.wind, now()); });
    later(room, end, () => {
      if (!p.alive) return;
      track();
      bcast(room, { t: 'spc', id: p.id, k: 'swfin', x: r2(cx), y: r2(cy), z: r2(cz), yaw: r2(p.yaw), r: K.finR });
      kdUp(room, p, areaHit(room, p, cx, cy + 0.9, cz, K.finR, K.fin, K.knock, wk, { flat: 1 }), K.up, 11);
    });
    return true;
  };
  // Tanjiro C: xoáy nước K.water ms rồi bùng lửa (nổ K.rad m) – cả K.dur giây giảm K.red sát thương, bị đánh thì chém trả (postDamage: K.cwater lúc còn nước, K.cfire lúc đã cháy)
  c.suiguard = function (room, p, K) {
    const t = now(), ms = K.dur * 1000, G = p.wsGuard = { until: t + ms, fireAt: t + K.water, K, last: new Map() };
    p.dr = K.red; p.drUntil = t + ms; p.drTxt = '🌊 HỘ THỂ';
    bcast(room, { t: 'spc', id: p.id, k: 'suiguard', ...pos(p), d: K.dur, w: K.water / 1000 });
    later(room, K.water, () => {
      if (!p.alive || p.wsGuard !== G) return;
      p.drTxt = '☀️ HỘ THỂ'; bcast(room, { t: 'spc', id: p.id, k: 'suiburst', ...pos(p), r: K.rad });
      areaHit(room, p, p.x, p.y + 0.9, p.z, K.rad, K.dmg, K.knock, wkOf(p, '.c'), { flat: 1, maxY: p.y + 4, fx: { refl: 1 } });
    });
    return true;
  };
  // Tanjiro Z: gồng K.charge ms rồi mỗi K.every ms một thức (K.forms: xoay quanh mục tiêu a rad, đứng cách d m) – K.dmg + làm chậm trong K.rad m quanh mục tiêu;
  // sau thức áp chót K.wind ms là thức cuối: K.fin trong K.finR m + hất tung. Bất tử suốt chiêu
  z.sunforms = function (room, p, K, m) {
    const t = now(), wk = wkOf(p, '.z'), map = mapOf(room), P = aimPoint(room, p, yawOf(p, m), K, t), F = K.forms, n = F.length - 1, total = K.charge + (n - 1) * K.every + K.wind;
    if (p.veh) dismount(room, p);
    p.yaw = P.yaw; busy(p, t, total + 300); freeCc(p, t, total + 150); p.godUntil = Math.max(p.godUntil || 0, t + total + 150);
    let tg = P.tg, cx = P.x, cz = P.z, cy = tg ? tg.y || 0 : p.y, a = P.yaw + Math.PI;
    const track = () => { if (tg && !tg.alive) tg = foesAt(room, p, cx, cz, K.rad)[0] || null; if (tg) { cx = tg.x; cz = tg.z; cy = tg.y || 0; } };
    const step = (i, ms) => {
      track(); a += F[i].a; const dist = F[i].d + (tg ? tg.rad || 0 : 0), from = pos(p), at = { x: cx + Math.sin(a) * dist, z: cz + Math.cos(a) * dist, y: 0 };
      S.resolveCircles(map, at, C.PLAYER_R); p.yaw = Math.atan2(cx - at.x, cz - at.z); jirenMove(room, p, at.x, at.z, ms);
      return { i, ...from, x2: r2(at.x), z2: r2(at.z), tx: r2(cx), ty: r2(cy), tz: r2(cz), yaw: r2(p.yaw) };
    };
    bcast(room, { t: 'zsk', id: p.id, k: 'sfstart', ...pos(p), yaw: r2(P.yaw), tx: r2(cx), ty: r2(cy), tz: r2(cz), d: K.charge / 1000, tot: total / 1000 });
    for (let i = 0; i < n; i++) later(room, K.charge + i * K.every, () => {
      if (!p.alive) return;
      bcast(room, { t: 'zsk', id: p.id, k: 'sfform', ...step(i, 130) });
      areaHit(room, p, cx, cy + 0.9, cz, K.rad, K.dmg, 0, wk, { flat: 1, fx: { eff: { slow: K.slow, slowK: K.slowK, bleed: 0 } } });
    });
    later(room, total - K.wind + 160, () => { if (p.alive) bcast(room, { t: 'zsk', id: p.id, k: 'sfwind', d: (K.wind - 160) / 1000, ...step(n, 160) }); });
    later(room, total, () => {
      if (!p.alive) return;
      track(); bcast(room, { t: 'zsk', id: p.id, k: 'sffin', x: r2(cx), y: r2(cy), z: r2(cz), yaw: r2(p.yaw), r: K.finR });
      kdUp(room, p, areaHit(room, p, cx, cy + 0.9, cz, K.finR, K.fin, K.knock, wk, { flat: 1 }), K.up, 12);
    });
    return true;
  };

  /* ------------------------------------------------------------ Zenitsu */
  // C: Thần tốc – +K.spd tốc chạy K.dur giây, đòn đánh thường thành nhát chém sấm (+K.atk sát thương);
  // hết giờ tự chém một nhát 180% rồi mệt: chậm (K.slowK) K.slowAfter giây
  c.thunderlegs = function (room, p, K) {
    const t = now(), wk = wkOf(p, '.c'), until = t + K.dur * 1000;
    p.zenUntil = until; p.zenAtk = K.atk;
    setHaste(room, p, { spd: K.spd, dur: K.dur });
    bcast(room, { t: 'spc', id: p.id, k: 'hzenon', ...pos(p), d: K.dur });
    later(room, K.dur * 1000, () => {
      if (p.zenUntil !== until) return;
      p.zenUntil = 0; if (!p.alive) return;
      coneHit(room, p, p.x, p.z, p.yaw, K.len, K.arc, K.dmg, K.knock, wk);
      if (!(p.slowImmUntil > now())) { p.slowUntil = now() + K.slowAfter * 1000; p.slowK = K.slowK; }
      bcast(room, { t: 'spc', id: p.id, k: 'hzenend', ...pos(p), yaw: r2(p.yaw), len: K.len, arc: K.arc, sl: K.slowAfter, sk: K.slowK });
    });
    return true;
  };
  // Z: Hỏa Lôi Thần – cúi người tụ lực K.charge ms (miễn khống chế, bất tử), lướt cực nhanh K.len m trong K.time ms:
  // kẻ trên đường choáng K.stun ms; K.boomAt ms sau nổ điện dọc đường lướt (rộng K.boomW m)
  z.flamethunder = function (room, p, K, m) {
    const t = now(), yaw = yawOf(p, m), wk = wkOf(p, '.z'), map = mapOf(room), safe = K.charge + K.time + 120;
    if (p.veh) dismount(room, p);
    p.yaw = yaw; busy(p, t, safe + 200); freeCc(p, t, safe); p.godUntil = Math.max(p.godUntil || 0, t + safe);
    bcast(room, { t: 'zsk', id: p.id, k: 'flamethunder', ...pos(p), yaw: r2(yaw), len: r2(S.lineLen(map, p.x, p.z, yaw, K.len)), d: K.charge / 1000, dt: K.time / 1000, w: K.w });
    later(room, K.charge, () => {
      if (!p.alive) return;
      const x0 = p.x, y0 = p.y, z0 = p.z, len = S.lineLen(map, x0, z0, yaw, K.len);
      if (p.bot) { p.x += Math.sin(yaw) * len; p.z += Math.cos(yaw) * len; }
      later(room, K.time * 0.6, () => { for (const o of beamHit(room, p, x0, y0, z0, yaw, len + 1, K.w, K.dmg, K.knock, wk, { eff: { stun: K.stun } }) || []) stunMob(o, K.stun, now()); });
      later(room, K.time + K.boomAt, () => {
        if (!p.alive) return;
        beamHit(room, p, x0, y0, z0, yaw, len + 1, K.boomW, K.bdmg, K.bknock, wk);
        bcast(room, { t: 'zsk', id: p.id, k: 'ftboom', x: r2(x0), y: r2(y0), z: r2(z0), yaw: r2(yaw), len: r2(len), w: K.boomW });
      });
    });
    return true;
  };

  /* ------------------------------------------------------------ Sasuke Z · Itachi C, Z · Kakashi C, Z */
  // mục tiêu đã khoá lúc tung chiêu còn trong tầm thì bám theo, không thì ngắm lại
  const relock = (room, p, tg, K, ext) => (tg && tg.alive && Math.hypot(tg.x - p.x, tg.z - p.z) < K.range + ext ? { tg, x: tg.x, z: tg.z, yaw: Math.atan2(tg.x - p.x, tg.z - p.z) } : aimPoint(room, p, p.yaw, K, now()));
  // Sasuke Z: gọi mây giông K.gather ms, rồng sét lao xuống trong K.dive ms → nổ K.rad m (hất tung, choáng) → sóng điện K.rad2 m
  z.stormdragon = function (room, p, K, m) {
    const t = now(), wk = wkOf(p, '.z'), P = aimPoint(room, p, yawOf(p, m), K, t);
    if (p.veh) dismount(room, p);
    p.yaw = P.yaw; busy(p, t, K.gather + 200); freeCc(p, t, K.gather);
    bcast(room, { t: 'zsk', id: p.id, k: 'sdgather', ...pos(p), yaw: r2(P.yaw), lx: r2(P.x), lz: r2(P.z), d: K.gather / 1000, r: K.rad });
    later(room, K.gather, () => {
      if (!p.alive) { bcast(room, { t: 'zsk', id: p.id, k: 'sdend' }); return; }
      const Q = P.tg ? relock(room, p, P.tg, K, 8) : P, x = Q.x, z0 = Q.z, y = Q.tg ? Q.tg.y || 0 : S.groundAt(mapOf(room), x, z0, p.y + 0.5);
      bcast(room, { t: 'zsk', id: p.id, k: 'sddive', x: r2(x), y: r2(y), z: r2(z0), d: K.dive / 1000, r: K.rad });
      later(room, K.dive, () => {
        const hs = areaHit(room, p, x, y + 0.9, z0, K.rad, K.dmg, K.knock, wk, { flat: 1, fx: { eff: { stun: K.stun } } }).filter((o) => o.alive);
        for (const o of hs) { stunMob(o, K.stun, now()); knockUp(room, o, K.up, 10); }
        if (hs.length) bcast(room, { t: 'yaup', id: p.id, ids: hs.map((o) => o.id) });
        bcast(room, { t: 'zsk', id: p.id, k: 'sdboom', x: r2(x), y: r2(y), z: r2(z0), r: K.rad, w: K.wave / 1000, r2: K.rad2 });
      });
      later(room, K.dive + K.wave, () => areaHit(room, p, x, y + 0.9, z0, K.rad2, K.dmg2, K.knock * 0.4, wk, { flat: 1 }));
    });
    return true;
  };
  // Itachi Z: Kim Ô hiện hình K.charge ms → lao tới mục tiêu trong K.time ms (client tự lao, bot do server dời) → đâm, nổ K.rad m và phong ấn (K.eff)
  z.crowpierce = function (room, p, K, m) {
    const t = now(), wk = wkOf(p, '.z'), safe = K.charge + K.time + K.stab + 200, P = aimPoint(room, p, yawOf(p, m), K, t);
    if (p.veh) dismount(room, p);
    p.yaw = P.yaw; busy(p, t, safe + 150); freeCc(p, t, safe); p.godUntil = Math.max(p.godUntil || 0, t + safe);
    bcast(room, { t: 'zsk', id: p.id, k: 'cpgather', ...pos(p), yaw: r2(P.yaw), d: K.charge / 1000 });
    later(room, K.charge, () => {
      if (!p.alive) return;
      const Q = relock(room, p, P.tg, K, 8), tg = Q.tg, stop = tg ? 1.6 + (tg.rad || C.PLAYER_R) : 0, D = Math.hypot(Q.x - p.x, Q.z - p.z);
      const go = S.lineLen(mapOf(room), p.x, p.z, Q.yaw, Math.max(0, D - stop)), sx = Math.sin(Q.yaw), sz = Math.cos(Q.yaw), x2 = p.x + sx * go, z2 = p.z + sz * go;
      p.yaw = Q.yaw;
      bcast(room, { t: 'zsk', id: p.id, k: 'cpdash', ...pos(p), x2: r2(x2), z2: r2(z2), yaw: r2(Q.yaw), d: K.time / 1000 });
      if (p.bot) { p.x = x2; p.z = z2; S.resolveCircles(mapOf(room), p, C.PLAYER_R); }
      later(room, K.time + K.stab, () => {
        if (!p.alive) return;
        const hit = tg && tg.alive && Math.hypot(tg.x - x2, tg.z - z2) < 7, x = hit ? tg.x : x2 + sx * 3, zz = hit ? tg.z : z2 + sz * 3, y = hit ? tg.y || 0 : S.groundAt(mapOf(room), x2, z2, p.y + 0.5);
        const hs = areaHit(room, p, x, y + 0.9, zz, K.rad, K.dmg, K.knock, wk, { flat: 1 }).filter((o) => o.alive && !(o.ccImmUntil > now()) && !(o.godUntil > now()));
        bcast(room, { t: 'zsk', id: p.id, k: 'cpboom', x: r2(x), y: r2(y), z: r2(zz), yaw: r2(Q.yaw), r: K.rad, ids: hs.map((o) => o.id), sd: K.eff.root / 1000 });
      });
    });
    return true;
  };
  // Itachi C: Kim Ô khép cánh bọc kín người K.dur giây, gương mặt trời phía trước – giảm K.red sát thương (preDamage), phản K.refl phần đòn về kẻ đánh (postDamage)
  c.sunmirror = function (room, p, K) {
    const t = now(); p.sunM = { until: t + K.dur * 1000, K, fx: 0 };
    bcast(room, { t: 'spc', id: p.id, k: 'sunmirror', ...pos(p), yaw: r2(p.yaw), d: K.dur });
    return true;
  };
  // Kakashi C: Nguyệt Lang bọc người K.dur giây – phần chặn đòn nằm ở preDamage
  c.wolfguard = function (room, p, K) {
    const t = now(); p.wolfG = { until: t + K.dur * 1000, K, fx: 0 };
    bcast(room, { t: 'spc', id: p.id, k: 'wolfguard', ...pos(p), yaw: r2(p.yaw), d: K.dur });
    return true;
  };
  // Naruto Z: K.n phân thân ập tới mục tiêu từ mọi phía, lần lượt đâm Rasengan (K.dmg + khựng trong K.rad m, từ K.dash ms, mỗi K.every ms); quả cuối K.fin + hất tung
  z.kagebunshin = function (room, p, K, m) {
    const t = now(), wk = wkOf(p, '.z'), P = aimPoint(room, p, yawOf(p, m), K, t), tg = P.tg;
    p.yaw = P.yaw; busy(p, t, 500);
    bcast(room, { t: 'zsk', id: p.id, k: 'nrclones', ...pos(p), tg: tg ? tg.id : 0, tx: r2(P.x), tz: r2(P.z), yaw: r2(P.yaw) });
    for (let i = 0; i < K.n; i++) later(room, K.dash + i * K.every, () => {
      if (!p.alive) return;
      if (tg && tg.alive) { P.x = tg.x; P.z = tg.z; P.y = tg.y || 0; }
      const y = P.y || 0, last = i === K.n - 1;
      bcast(room, { t: 'zsk', id: p.id, k: 'nrhit', x: r2(P.x), y: r2(y), z: r2(P.z), last: last ? 1 : 0 });
      const hs = areaHit(room, p, P.x, y + 0.9, P.z, K.rad * (last ? 1.4 : 1), last ? K.fin : K.dmg, last ? K.knock : 0, wk, { flat: 1, fx: { eff: last ? {} : { stun: K.stun } } });
      if (last) kdUp(room, p, hs, K.up, 11); else for (const o of hs) stunMob(o, K.stun, now());
    });
    return true;
  };
  // Kakashi E Kamui: xoáy không gian mở sau K.charge ms tại chỗ mục tiêu, hút mọi kẻ trong K.rad m vào tâm trong K.pull ms; kẻ lọt vào K.core m biến mất K.hold ms (client ẩn theo 'kmgone'),
  // bị nghiền K.ticks lần rồi ném trả về: nổ K.fin. Boss / kẻ miễn khống chế không bị hút nhưng vẫn ăn đủ sát thương nếu còn trong vùng
  sp.kamui = function (room, p, K, yaw, second) {
    const t = now(), wk = wkOf(p, second ? '.r' : ''), P = aimPoint(room, p, yaw, K, t), lock = K.pull + K.hold;
    if (p.veh) dismount(room, p);
    setCd(p, second, K, t); busy(p, t, K.charge + 250); p.yaw = P.yaw;
    bcast(room, { ...spMsg(p, second, P.yaw), d: K.charge / 1000, tx: r2(P.x), tz: r2(P.z) });
    later(room, K.charge, () => {
      if (!p.alive) return;
      const Q = P.tg ? relock(room, p, P.tg, K, 8) : P, x = Q.x, z0 = Q.z, y = Q.tg ? Q.tg.y || 0 : S.groundAt(mapOf(room), x, z0, p.y + 0.5);
      bcast(room, { t: 'spc', id: p.id, k: 'kmopen', x: r2(x), y: r2(y), z: r2(z0), yaw: r2(Q.yaw), r: K.rad, d: K.pull / 1000, h: K.hold / 1000 });
      const free = (o) => !(o.ccImmUntil > now()) && !(o.godUntil > now()) && o.kind !== 'boss' && o.kind !== 'tower';
      const hs = areaHit(room, p, x, y + 0.9, z0, K.rad, K.dmg, 0, wk, { flat: 1, fx: { eff: { stun: lock } } }).filter((o) => o.alive);
      hs.forEach((o, i) => { stunMob(o, lock, now()); const a = i * 2.4, q = i ? 0.8 : 0; if (free(o)) drag(room, o, x + Math.sin(a) * q, z0 + Math.cos(a) * q, K.pull * 0.8); });
      later(room, K.pull, () => {
        const ids = hs.filter((o) => o.alive && free(o) && Math.hypot(o.x - x, o.z - z0) < K.core).map((o) => o.id);
        if (ids.length) bcast(room, { t: 'spc', id: p.id, k: 'kmgone', x: r2(x), y: r2(y), z: r2(z0), ids, d: K.hold / 1000 });
      });
      for (let i = 1; i <= K.ticks; i++) later(room, K.pull + i * K.hold / (K.ticks + 1), () => areaHit(room, p, x, y + 0.9, z0, K.rad, K.tdmg, 0, wk, { flat: 1 }));
      later(room, lock, () => {
        bcast(room, { t: 'spc', id: p.id, k: 'kmback', x: r2(x), y: r2(y), z: r2(z0), yaw: r2(Q.yaw), r: K.rad });
        kdUp(room, p, areaHit(room, p, x, y + 0.9, z0, K.rad, K.fin, K.knock, wk, { flat: 1 }), K.up, 11);
      });
    });
    return true;
  };
  // Kakashi Z: bay lên K.diveAt ms → lao xuống mục tiêu, chạm đất lúc K.landAt: K.dmg và hút mọi kẻ trong K.rad m về tâm → K.crushAt ms sau nghiền nát K.dmg2
  z.wolfdive = function (room, p, K, m) {
    const t = now(), wk = wkOf(p, '.z'), P = aimPoint(room, p, yawOf(p, m), K, t);
    if (p.veh) dismount(room, p);
    p.yaw = P.yaw; busy(p, t, K.landAt + K.crushAt); freeCc(p, t, K.landAt + 200); p.godUntil = Math.max(p.godUntil || 0, t + K.landAt + 200);
    bcast(room, { t: 'zsk', id: p.id, k: 'wlrise', ...pos(p), yaw: r2(P.yaw), d: K.diveAt / 1000 });
    later(room, K.diveAt, () => {
      if (!p.alive) return;
      const Q = P.tg ? relock(room, p, P.tg, K, 8) : P, x = Q.x, z0 = Q.z, y = Q.tg && Q.tg.mob ? 0 : S.groundAt(mapOf(room), x, z0, (Q.tg ? Q.tg.y : 0) + 0.5), dv = K.landAt - K.diveAt;
      bcast(room, { t: 'zsk', id: p.id, k: 'wldive', x: r2(x), y: r2(y), z: r2(z0), d: dv / 1000, r: K.rad });
      later(room, dv, () => {
        if (!p.alive) return;
        if (p.bot) { p.x = x; p.z = z0; S.resolveCircles(mapOf(room), p, C.PLAYER_R); }
        const hs = areaHit(room, p, x, y + 0.9, z0, K.rad, K.dmg, 0, wk, { flat: 1, fx: { eff: { stun: K.hold } } }).filter((o) => o.alive);
        bcast(room, { t: 'zsk', id: p.id, k: 'wlvoid', x: r2(x), y: r2(y), z: r2(z0), r: K.rad, d: K.crushAt / 1000 });
        hs.forEach((o, i) => {
          stunMob(o, K.hold, now()); if (o.kind === 'boss' || o.kind === 'tower') return;
          const a = i * 2.4, ex = x + Math.sin(a) * 1.1, ez = z0 + Math.cos(a) * 1.1; // vây quanh tâm, không chồng lên nhau
          if (!o.mob && o.conn) { pullTo(room, o, ex, ez, K.pull); return; }
          for (let j = 1; j <= 6; j++) later(room, j * K.pull / 6, () => { if (o.alive) pullTo(room, o, o.x + (ex - o.x) * j / 6, o.z + (ez - o.z) * j / 6, 80); }); // quái, bot: trượt dần vào
        });
        later(room, K.crushAt, () => {
          const h2 = areaHit(room, p, x, y + 0.9, z0, K.rad, K.dmg2, K.knock, wk, { flat: 1 }).filter((o) => o.alive);
          for (const o of h2) knockUp(room, o, K.up, 10);
          if (h2.length) bcast(room, { t: 'yaup', id: p.id, ids: h2.map((o) => o.id) });
          bcast(room, { t: 'zsk', id: p.id, k: 'wlcrush', x: r2(x), y: r2(y), z: r2(z0), r: K.rad });
        });
      });
    });
    return true;
  };

  /* ------------------------------------------------------------ Kibutsuji Muzan */
  // Q: 8 xúc tu máu (lưng + hai tay) quét hình quạt phía trước K.n lần – mỗi đòn K.dmg, đòn cuối K.fin và hất tung K.up ms
  sp.bloodwhip = function (room, p, K, yaw, second) {
    const t = now(), wk = wkOf(p, second ? '.r' : '');
    setCd(p, second, K, t); busy(p, t, K.delay + K.n * K.every); p.yaw = yaw; if (p.veh) dismount(room, p);
    bcast(room, { ...spMsg(p, second, yaw), n: K.n, every: K.every / 1000, d: K.delay / 1000, len: K.len, arc: K.arc });
    for (let i = 0; i < K.n; i++) later(room, K.delay + i * K.every, () => {
      if (!p.alive) return;
      const last = i === K.n - 1, h = coneHit(room, p, p.x, p.z, p.yaw, K.len, K.arc, last ? K.fin : K.dmg, last ? K.finKnock : K.knock, wk) || [];
      if (last) { for (const o of h) if (o.alive) knockUp(room, o, K.up, 14); if (h.length) bcast(room, { t: 'yaup', id: p.id, ids: h.map((o) => o.id) }); }
    });
    return true;
  };
  // E: đập tay xuống đất – biển máu bán kính K.rad tại chỗ đứng trong K.dur giây: mỗi K.every ms kẻ địch bên trong chịu K.dmg và bị chậm
  // (slowK); Muzan đứng trong vùng được +K.spd tốc chạy (server: p.buff cho bot; client tự cộng khi đứng trong vùng)
  sp.bloodpool = function (room, p, K, yaw, second) {
    const t = now(), wk = wkOf(p, second ? '.r' : ''), cx = p.x, cy = p.y || 0, cz = p.z, ms = K.dur * 1000;
    setCd(p, second, K, t); busy(p, t, K.delay + 150); p.yaw = yaw; if (p.veh) dismount(room, p);
    bcast(room, { ...spMsg(p, second, yaw), x: r2(cx), y: r2(cy), z: r2(cz), rad: K.rad, dur: K.dur, d: K.delay / 1000 });
    for (let at = K.delay; at <= K.delay + ms + 1; at += K.every) later(room, at, () => {
      if (!p.alive) return;
      areaHit(room, p, cx, cy + 0.9, cz, K.rad, K.dmg, 0, wk, { flat: 1, maxY: cy + 3, fx: slowFx(K) });
    });
    for (let at = K.delay; at < K.delay + ms; at += 250) later(room, at, () => {
      if (!p.alive || Math.hypot(p.x - cx, p.z - cz) > K.rad || Math.abs((p.y || 0) - cy) > 3) return;
      if (!p.buff || p.buffUntil <= now() || p.buff.pool) { p.buff = { atk: 0, def: 0, spd: K.spd, dur: 0.4, pool: 1 }; p.buffUntil = now() + 400; }
    });
    return true;
  };
  // C: tái tạo tối thượng K.dur giây – giảm K.red sát thương nhận vào (p.dr), mỗi giây hồi K.heal máu tối đa (máu dưới K.low: K.lowHeal);
  // thanh tẩy làm chậm và suy yếu lúc kích hoạt và mỗi nhịp hồi máu
  c.muzanregen = function (room, p, K) {
    const t = now(), ms = K.dur * 1000, tok = {};
    p.dr = K.red; p.drUntil = t + ms; p.drTxt = '🫀 TÁI TẠO'; p.muzanRegen = tok;
    const cleanse = () => { const c = (p.slowUntil || 0) > now() || (p.weakUntil || 0) > now(); p.slowUntil = 0; p.slowK = 0; p.weakUntil = 0; return c; };
    const cl = cleanse();
    bcast(room, { t: 'spc', id: p.id, k: 'hregen', ...pos(p), d: K.dur, cl: cl ? 1 : 0 });
    for (let at = 1000; at <= ms; at += 1000) later(room, at, () => {
      if (!p.alive || p.muzanRegen !== tok) return;
      const low = p.hp < p.maxHp * K.low, h = healBy(room, p, p.maxHp * (low ? K.lowHeal : K.heal)), c = cleanse();
      bcast(room, { t: 'spc', id: p.id, k: 'hregent', ...pos(p), h: Math.round(h || 0), low: low ? 1 : 0, cl: c ? 1 : 0 });
    });
    return true;
  };
  // Z: hoá DẠNG QUỶ K.form giây (đổi ngoại hình qua cơ chế nhập dạng, giữ nguyên bộ chiêu) + K.n đợt xúc tu trồi lên khắp chiến trường:
  // mỗi kẻ địch trong K.rad m bị một xúc tu nhắm tới (báo trước K.warn ms); trúng từ đợt thứ 2 trở đi bị chậm; đợt cuối mạnh hơn;
  // trúng ít nhất một mục tiêu: hồi K.heal máu tối đa (một lần)
  z.demonking = function (room, p, K) {
    const t = now(), wk = wkOf(p, '.z'), cnt = new Map(), tok = {}, ms = K.form * 1000;
    if (p.veh) dismount(room, p);
    busy(p, t, 600); freeCc(p, t, 700);
    p.poss = { o: null, until: t + ms, tok, fm: 'demon' };
    bcast(room, { t: 'zsk', id: p.id, k: 'demonking', ...pos(p), r: K.rad, d: K.form });
    bcast(room, { t: 'poss', id: p.id, o: 'muzandemon', prof: { ...p.profile, outfit: 'muzandemon', hair: 'long', hairColor: '#eceaf2' }, tg: 0, d: K.form, fm: 'demon' });
    later(room, ms, () => { if (p.poss && p.poss.tok === tok) endPossess(room, p); });
    let healed = false;
    for (let i = 0; i < K.n; i++) later(room, K.first + i * K.every, () => {
      if (!p.alive) return;
      const fin = i === K.n - 1, r = fin ? K.finR : K.hitR, pts = foesNear(room, p, K.rad, now()).map((o) => [r2(o.x), r2(o.z)]);
      for (let j = 0, n = fin ? 6 : 3; j < n; j++) { const a = Math.random() * 6.28, d = 2 + Math.sqrt(Math.random()) * (K.rad - 2); pts.push([r2(p.x + Math.sin(a) * d), r2(p.z + Math.cos(a) * d)]); }
      bcast(room, { t: 'zsk', id: p.id, k: 'dkwave', pts, r, w: K.warn / 1000, fin: fin ? 1 : 0 });
      later(room, K.warn, () => {
        if (!p.alive) return;
        let any = false;
        for (const o of targets(room)) {
          if (friendly(p, o) || !o.alive || o.y > 4) continue;
          const pt = pts.find(([x, zz]) => Math.hypot(o.x - x, o.z - zz) < r + (o.rad || C.PLAYER_R)); if (!pt) continue;
          const c = (cnt.get(o.id) || 0) + 1, dx = o.x - pt[0], dz = o.z - pt[1], d = Math.hypot(dx, dz) || 1; cnt.set(o.id, c);
          damage(room, p, o, fin ? K.fin : K.dmg, dx / d, dz / d, fin ? K.finKnock : K.knock, wk, c >= 2 ? slowFx(K) : undefined);
          if (fin && o.alive) knockUp(room, o, 700, 12);
          any = true;
        }
        if (any && !healed) { healed = true; healBy(room, p, p.maxHp * K.heal); bcast(room, { t: 'zsk', id: p.id, k: 'dkheal', ...pos(p) }); }
      });
    });
    return true;
  };

  /* ------------------------------------------------------------ David Martinez */
  // nội tại: đủ 100 điểm Cyberware thì chiêu kế tiếp được cường hoá (×cyberMul sát thương trong 3 giây, xem dmgMul)
  function cyberCast(room, p) {
    if (!p.profile || p.profile.outfit !== 'david' || (p.cyber || 0) < 100) return;
    p.cyber = 0; p.cyberEmpUntil = now() + 3000;
    send(p, { t: 'cyber', n: 0 }); bcast(room, { t: 'spc', id: p.id, k: 'hcyber', ...pos(p) });
  }
  // Q: Sandevistan – +K.spd tốc chạy, ×K.asp tốc đánh, miễn làm chậm K.dur giây; đòn đánh thường kế tiếp lao tới mục tiêu (onMelee)
  sp.sandevistan = function (room, p, K, yaw, second) {
    const t = now(), ms = K.dur * 1000;
    cyberCast(room, p);
    setCd(p, second, K, t); p.yaw = yaw; p.lastAtkAt = t; p.invisUntil = 0;
    p.sandeUntil = t + ms; p.sandeDash = true; p.slowImmUntil = Math.max(p.slowImmUntil || 0, t + ms); p.slowUntil = 0;
    setHaste(room, p, { spd: K.spd, asp: K.asp, dur: K.dur });
    bcast(room, { ...spMsg(p, second, yaw), d: K.dur });
    return true;
  };
  // E: Pháo Tay – Sandevistan lướt ra sau lưng mục tiêu, K.delay ms sau bắn tia xuyên thẳng K.len m từ cánh tay phải (ngắm lại theo mục tiêu lúc bắn)
  sp.backcannon = function (room, p, K, yaw, second, m) {
    const t = now(), wk = wkOf(p, second ? '.r' : ''), B = goBehind(room, p, K, yaw, m, t); if (!B) return false; // không có mục tiêu: không mất lượt
    const { tg, ox, oy, oz, nx, nz } = B;
    cyberCast(room, p); setCd(p, second, K, t); busy(p, t, K.delay + 300);
    bcast(room, { ...spMsg(p, second, p.yaw), x: r2(ox), y: r2(oy), z: r2(oz), x2: r2(nx), z2: r2(nz), tg: tg.id, d: K.delay / 1000 });
    later(room, K.delay, () => {
      if (!p.alive) return;
      const lock = tg.alive && Math.hypot(tg.x - p.x, tg.z - p.z) < K.len; if (lock) p.yaw = Math.atan2(tg.x - p.x, tg.z - p.z);
      const sx = Math.sin(p.yaw), sz = Math.cos(p.yaw), len = S.lineLen(mapOf(room), p.x, p.z, p.yaw, K.len);
      bcast(room, { t: 'spc', id: p.id, k: 'hcannon', ...pos(p), yaw: r2(p.yaw), len: r2(len), ty: lock ? r2(tg.y || 0) : r2(p.y) });
      for (const o of targets(room)) {
        if (!o.alive || friendly(p, o)) continue;
        const dx = o.x - p.x, dz = o.z - p.z, al = dx * sx + dz * sz, rad = o.rad || C.PLAYER_R;
        if (!(lock && o === tg) && (al < 0 || al > len + rad || Math.abs(dx * sz - dz * sx) > K.w + rad || Math.abs((o.y || 0) - p.y) > 2.6)) continue; // mục tiêu chính luôn trúng, kể cả đang trên không
        damage(room, p, o, K.dmg, sx, sz, K.knock, wk, { eff: { stun: K.stun } }); stunMob(o, K.stun, now());
      }
    });
    return true;
  };
  // C: Quickhack – khoá tối đa K.n kẻ địch gần nhất trong K.range m, K.delay ms sau tải mã độc: sát thương + chậm + câm lặng
  c.quickhack = function (room, p, K) {
    const t = now(), wk = wkOf(p, '.c'), foes = foesNear(room, p, K.range, t).slice(0, K.n);
    if (!foes.length) { p.cCd = 0; return false; }
    cyberCast(room, p); busy(p, t, 300);
    bcast(room, { t: 'spc', id: p.id, k: 'hhack', ...pos(p), ids: foes.map((o) => o.id), d: K.delay / 1000 });
    later(room, K.delay, () => {
      if (!p.alive) return;
      for (const o of foes) if (o.alive) { damage(room, p, o, K.dmg, 0, 0, 0, wk, slowFx(K, { silence: K.silence })); if (o.mob) o.silenceUntil = Math.max(o.silenceUntil || 0, now() + K.silence); }
    });
    return true;
  };
  // Z: Cyberskeleton – K.dur giây đổi ngoại hình + bộ chiêu (p.poss.o = 'davidskel'), +K.atk sát thương, +K.def phòng thủ, +K.spd tốc chạy,
  // đòn thường tạo sóng xung kích (afterMelee), trường trọng lực hút nhẹ kẻ địch xung quanh; hết giờ tự tung đòn kết liễu diện rộng K.rad m
  z.cyberskel = function (room, p, K) {
    const t = now(), tok = {}, ms = K.dur * 1000;
    if (p.veh) dismount(room, p);
    busy(p, t, 700); freeCc(p, t, 800); p.slowUntil = 0;
    p.poss = { o: 'davidskel', until: t + ms, tok, fm: 'skel' };
    p.spCd = p.rCd = p.cCd = 0; p.spCh = p.rCh = 0; p.skelZ = 0;
    p.pow = K.atk; p.powUntil = t + ms;
    p.buff = { atk: 0, def: K.def, spd: K.spd, dur: K.dur }; p.buffUntil = t + ms;
    bcast(room, { t: 'zsk', id: p.id, k: 'cyberskel', ...pos(p), d: K.dur });
    bcast(room, { t: 'poss', id: p.id, o: 'davidskel', prof: { ...p.profile, outfit: 'davidskel' }, tg: 0, d: K.dur, fm: 'skel', spd: K.spd });
    for (let at = 700; at < ms; at += 700) later(room, at, () => { // trường trọng lực
      if (!p.alive || !p.poss || p.poss.tok !== tok) return;
      for (const o of foesNear(room, p, 6, now())) { if (o.kind === 'boss') continue; const dx = p.x - o.x, dz = p.z - o.z, d = Math.hypot(dx, dz); if (d > 1.8) pullTo(room, o, o.x + dx / d * 0.8, o.z + dz / d * 0.8, 300); }
    });
    later(room, ms - 80, () => { // hết giờ: đòn kết liễu (vẫn trong lúc sát thương ×2)
      if (!p.alive || !p.poss || p.poss.tok !== tok) return;
      areaHit(room, p, p.x, p.y + 0.8, p.z, K.rad, K.fin, K.finKnock, wkOf(p, '.z'), { flat: 1, maxY: p.y + 5 });
      bcast(room, { t: 'zsk', id: p.id, k: 'skelfin', ...pos(p), r: K.rad });
    });
    later(room, ms, () => { if (p.poss && p.poss.tok === tok) endPossess(room, p); });
    return true;
  };
  // Cyberskeleton Q: vùng trọng lực tại kẻ địch gần tâm ngắm – hút mọi kẻ địch quanh đó vào tâm rồi nghiền nát
  sp.gravcrush = function (room, p, K, yaw, second) {
    const t = now(), wk = wkOf(p, second ? '.r' : ''), P = aimPoint(room, p, yaw, K, t);
    setCd(p, second, K, t); busy(p, t, 400); p.yaw = P.yaw;
    bcast(room, { ...spMsg(p, second, P.yaw), tx: r2(P.x), tz: r2(P.z), d: K.delay / 1000, rad: K.rad });
    later(room, 120, () => { for (const o of foesAt(room, p, P.x, P.z, K.rad + 1.5)) if (o.kind !== 'boss') pullTo(room, o, P.x + (o.x - P.x) * 0.15, P.z + (o.z - P.z) * 0.15, K.pull); });
    later(room, K.delay, () => { if (p.alive) areaHit(room, p, P.x, 0.8, P.z, K.rad * 0.6 + 1, K.dmg, K.knock, wk, { flat: 1, maxY: 4 }); });
    return true;
  };
  // Cyberskeleton E: cú đấm khổng lồ tạo sóng xung kích thẳng K.len m, hất tung K.up ms
  sp.titanpunch2 = function (room, p, K, yaw, second) {
    const t = now(), wk = wkOf(p, second ? '.r' : '');
    setCd(p, second, K, t); busy(p, t, K.delay + 200); p.yaw = yaw; if (p.veh) dismount(room, p);
    bcast(room, { ...spMsg(p, second, yaw), d: K.delay / 1000, len: K.len, w: K.w });
    later(room, K.delay, () => {
      if (!p.alive) return;
      const h = beamHit(room, p, p.x, p.y, p.z, yaw, K.len, K.w, K.dmg, K.knock, wk) || [];
      for (const o of h) if (o.alive) knockUp(room, o, K.up, 14);
      if (h.length) bcast(room, { t: 'yaup', id: p.id, ids: h.map((o) => o.id) });
    });
    return true;
  };
  // Cyberskeleton C: trường trọng lực K.rad m bám theo David K.dur ms – kẻ địch bên trong bị chậm mạnh, chịu sát thương nhỏ liên tục
  c.gravfield = function (room, p, K) {
    const wk = wkOf(p, '.c');
    bcast(room, { t: 'spc', id: p.id, k: 'hgfield', ...pos(p), r: K.rad, d: K.dur / 1000 });
    for (let at = 200; at <= K.dur; at += K.every) later(room, at, () => { if (p.alive) areaHit(room, p, p.x, p.y + 0.8, p.z, K.rad, K.dmg, 0, wk, { flat: 1, maxY: p.y + 3, fx: slowFx(K) }); });
    return true;
  };
  // Cyberskeleton Z: David's Last Stand – tụ lực K.charge ms rồi nổ diện rộng K.rad m, kết thúc dạng Cyberskeleton
  function lastStand(room, p, K) {
    const t = now(), tok = p.poss.tok;
    if (p.veh) dismount(room, p);
    busy(p, t, K.charge + 300); freeCc(p, t, K.charge + 100); p.godUntil = Math.max(p.godUntil || 0, t + K.charge);
    p.poss.until = t + K.charge + 250;
    bcast(room, { t: 'zsk', id: p.id, k: 'laststand', ...pos(p), d: K.charge / 1000, r: K.rad });
    later(room, K.charge, () => {
      if (!p.alive) return;
      areaHit(room, p, p.x, p.y + 0.8, p.z, K.rad, K.dmg, K.knock, 'sp_davidskel.z', { flat: 1, maxY: p.y + 5 });
      bcast(room, { t: 'zsk', id: p.id, k: 'laststandboom', ...pos(p), r: K.rad });
      later(room, 150, () => { if (p.poss && p.poss.tok === tok) endPossess(room, p); });
    });
    return true;
  }

  /* ------------------------------------------------------------ Sanji: Ifrit Jambe */
  // Z: chân lửa xanh trắng K.dur giây (+K.sk sát thương chiêu, tốc chạy, tốc đánh, giảm K.red sát thương nhận, đòn thường kèm cú đá lửa);
  // hết giờ hoặc bấm Z lần nữa: Boeuf Burst
  z.ifrit = function (room, p, K) {
    const t = now(), tok = {}, ms = K.dur * 1000;
    p.ifrit = { until: t + ms, tok, K }; p.ifritUntil = t + ms;
    setHaste(room, p, { spd: K.spd, asp: K.asp, dur: K.dur });
    p.dr = K.red; p.drUntil = t + ms; p.drTxt = '💙 IFRIT';
    busy(p, t, 300);
    bcast(room, { t: 'zsk', id: p.id, k: 'ifrit', ...pos(p), d: K.dur });
    later(room, ms, () => { if (p.ifrit && p.ifrit.tok === tok) boeufBurst(room, p, K); });
    return true;
  };
  // Boeuf Burst: biến mất trong tích tắc, hiện ra phía trên kẻ địch gần nhất (K.range m) và đá thẳng xuống – nổ lửa xanh trắng K.rad m, hất tung
  function boeufBurst(room, p, K) {
    const t = now(); p.ifrit = null;
    if (!p.alive) { p.ifritUntil = 0; return; }
    const tg = foesNear(room, p, K.range, t)[0], tx = tg ? tg.x : p.x, tz = tg ? tg.z : p.z, wk = wkOf(p, '.z');
    if (p.veh) dismount(room, p);
    p.ifritUntil = t + 700; p.drUntil = Math.max(p.drUntil || 0, t + 700); // cú kết liễu vẫn được +50% sát thương
    busy(p, t, 700); freeCc(p, t, 600); p.godUntil = Math.max(p.godUntil || 0, t + 450);
    bcast(room, { t: 'zsk', id: p.id, k: 'boeuf', ...pos(p), tx: r2(tx), tz: r2(tz), tg: tg ? tg.id : 0, d: 0.42 });
    if (p.bot) later(room, 220, () => { p.x = tx; p.z = tz - 0.9; });
    later(room, 420, () => {
      if (!p.alive) return;
      const h = areaHit(room, p, tx, 0.8, tz, K.rad, K.dmg, K.knock, wk, { flat: 1, maxY: 6 }) || [];
      for (const o of h) if (o.alive) knockUp(room, o, K.up, 15);
      if (h.length) bcast(room, { t: 'yaup', id: p.id, ids: h.map((o) => o.id) });
      bcast(room, { t: 'zsk', id: p.id, k: 'boeufboom', x: r2(tx), y: 0, z: r2(tz), r: K.rad });
    });
  }

  /* ------------------------------------------------------------ Toji Z: Thiên Dữ Bạo Quân */
  // +K.spd tốc chạy và K.dodge tỉ lệ né đòn (buff.dodgeCh, xử lý trong damage) trong K.dur giây; được bấm lại 1 lần để dịch chuyển (tojiVanish)
  z.tojiphantom = function (room, p, K) {
    const t = now(), ms = K.dur * 1000;
    p.buff = { atk: 0, def: 0, spd: K.spd, dodgeCh: K.dodge, dur: K.dur }; p.buffUntil = t + ms;
    p.tojiZ = { at: t, until: t + ms, used: false };
    busy(p, t, 250);
    bcast(room, { t: 'zsk', id: p.id, k: 'tojiz', ...pos(p), d: K.dur });
    return true;
  };
  // bấm Z lần nữa: biến mất trong tích tắc rồi hiện ra sau lưng mục tiêu (người chơi tự dịch chuyển ở client và gửi x2/z2, bot do server dời)
  function tojiVanish(room, p, K, m) {
    const t = now(), map = mapOf(room), lim = map.half - 1, cl = (v) => Math.max(-lim, Math.min(lim, v));
    if (t - p.tojiZ.at < K.gap || p.stunUntil > t || p.freezeUntil > t || p.silenceUntil > t) return false;
    let tg = m && m.tg ? targets(room).find((o) => o.id === +m.tg && o.alive && !friendly(p, o)) : null;
    if (!tg && p.bot) tg = foesNear(room, p, K.range, t)[0];
    if (!tg || Math.hypot(tg.x - p.x, tg.z - p.z) > K.range + (tg.rad || 0) + 3) return false; // không có mục tiêu: không mất lượt
    if (p.veh) dismount(room, p);
    const ox = p.x, oz = p.z, oy = p.y; let nx, nz;
    if (p.bot) { const ty = tg.yaw || 0, d = 0.9 + (tg.rad || C.PLAYER_R); nx = cl(tg.x - Math.sin(ty) * d); nz = cl(tg.z - Math.cos(ty) * d); p.x = nx; p.z = nz; }
    else {
      nx = cl(+(m && m.x2)); nz = cl(+(m && m.z2));
      if (!Number.isFinite(nx) || !Number.isFinite(nz) || Math.hypot(nx - tg.x, nz - tg.z) > 4 + (tg.rad || 0)) { nx = p.x; nz = p.z; } // toạ độ lạ: giữ nguyên chỗ
    }
    p.tojiZ.used = true; p.invisUntil = 0; p.lastAtkAt = t;
    p.yaw = Math.atan2(tg.x - nx, tg.z - nz);
    p.godUntil = Math.max(p.godUntil || 0, t + K.god); // lúc biến mất không bị trúng đòn
    bcast(room, { t: 'zsk', id: p.id, k: 'tojiz2', x: r2(ox), y: r2(oy), z: r2(oz), x2: r2(nx), z2: r2(nz), tg: tg.id, yaw: r2(p.yaw) });
    return true;
  }

  function zPre(room, p, K, m) {
    const t = now();
    if (gunOn(p)) { // Aki dạng Quỷ Súng: bấm Z lần nữa → trở về dạng người
      if (t < (p.kdBusy || 0) || t < p.poss.from) return false;
      endPossess(room, p); return true;
    }
    if (coreOn(p)) { // Obrakhan dạng Lõi Sao: bấm Z lần nữa → trở về dạng thường (không cắt ngang chiêu đang tung)
      if (t < (p.kdBusy || 0) || t < p.poss.from) return false;
      endPossess(room, p); return true;
    }
    if (K && K.kind === 'tojiphantom' && p.tojiZ && !p.tojiZ.used && p.tojiZ.until > t) return tojiVanish(room, p, K, m); // Toji: bấm Z lần nữa
    if (p.poss && p.poss.fm === 'skel' && p.poss.until > t) { // David Cyberskeleton: Z là Last Stand (không tính hồi chiêu Z thật)
      if (p.silenceUntil > t || t < (p.skelZ || 0)) return false;
      p.skelZ = t + 60000;
      return lastStand(room, p, S.SPECIALS.davidskel.z);
    }
    if (K && K.kind === 'ifrit' && p.ifrit && p.ifrit.until > t) { if (t - (p.ifrit.until - K.dur * 1000) < 400) return false; boeufBurst(room, p, K); return true; } // Sanji: bấm Z lần nữa
    return null;
  }
  // executeAction gọi trước đòn cận chiến thường: trả spec đòn (có thể đã đổi), hoặc true = đã tự xử lý (bỏ đòn thường)
  function onMelee(room, att, a, sp) {
    const t = now();
    if (att.sandeDash && att.sandeUntil > t) { // David Sandevistan: đòn kế tiếp lao vút tới mục tiêu
      const K = S.SPECIALS.david, tg = aimFoe(room, att, a.yaw, K.range, 0.3, t) || foesNear(room, att, K.range, t)[0];
      if (tg) {
        att.sandeDash = false;
        const x0 = att.x, z0 = att.z, d = Math.hypot(tg.x - x0, tg.z - z0) || 1, stop = Math.max(0, d - (tg.rad || 0.6) - 1.0);
        const zx = x0 + (tg.x - x0) / d * stop, zz = z0 + (tg.z - z0) / d * stop;
        if (att.bot) { att.x = zx; att.z = zz; }
        damage(room, att, tg, K.dmg, (tg.x - x0) / d, (tg.z - z0) / d, K.knock, 'sp_david');
        bcast(room, { t: 'spc', id: att.id, k: 'hsande', x: r2(x0), y: r2(att.y), z: r2(z0), zx: r2(zx), zz: r2(zz), tx: r2(tg.x), ty: r2(tg.y || 0), tz: r2(tg.z) });
        return true;
      }
    }
    if (att.poss && att.poss.fm === 'moon' && att.poss.until > t) sp = { ...sp, range: sp.range + S.SPECIALS.moonblade.z.reach }; // Kokushibou Z: kiếm khổng lồ
    if (apeOn(att)) sp = { ...sp, range: sp.range * 2, arc: 130, knock: sp.knock * 1.5 }; // Goku SSJ4 dạng khỉ khổng lồ: tầm đấm xa
    if (att.zenUntil > t) sp = { ...sp, dmg: sp.dmg * (1 + (att.zenAtk || 0)), range: sp.range + 0.6 }; // Zenitsu: nhát chém sấm
    return sp;
  }
  // executeAction gọi sau đòn cận chiến thường (hit: Set id đã trúng)
  function afterMelee(room, att, a, sp, hit) {
    const t = now(), fx = Math.sin(a.yaw), fz = Math.cos(a.yaw);
    if (att.poss && att.poss.fm === 'skel' && att.poss.until > t) { // Cyberskeleton: đòn thường tạo sóng xung kích
      const K = S.SPECIALS.david.z, x = att.x + fx * 2.4, z = att.z + fz * 2.4;
      bcast(room, { t: 'boom', x: r2(x), y: 0, z: r2(z), r: 2.6, c: K.c, g: 1 });
      areaHit(room, att, x, (att.y || 0) + 0.8, z, 2.6, sp.dmg * K.wave, 6, a.wk, { maxY: (att.y || 0) + 2.5, skip: hit });
    }
    if (att.ifritUntil > t && att.ifrit) { // Sanji Ifrit Jambe: mỗi đòn thường kèm cú đá lửa xanh
      const K = att.ifrit.K;
      later(room, 90, () => { if (att.alive) { coneHit(room, att, att.x, att.z, a.yaw, sp.range + 0.8, 110, sp.dmg * K.kick, 4, 'sp_cook.z'); bcast(room, { t: 'zsk', id: att.id, k: 'ifkick', ...pos(att), yaw: r2(a.yaw) }); } });
    }
  }
  // damage() nhân thêm sát thương (chưa trừ phòng thủ): David cường hoá · Sanji Ifrit
  function dmgMul(att, tg, wk, ps) {
    if (typeof wk !== 'string' || !wk.startsWith('sp_')) return 1;
    const t = now(); let k = 1;
    if (att.cyberEmpUntil > t && wk.startsWith('sp_david')) { k *= S.PASSIVE.david.cyberMul; ps.push('⚡ CƯỜNG HOÁ'); }
    if (att.ifritUntil > t && wk.startsWith('sp_cook')) k *= 1 + S.SPECIALS.cook.z.sk;
    return k;
  }
  // damage() gọi sau khi trừ máu (final > 0)
  function postDamage(room, att, tg, final, wk, fx, wHit, absorbed) {
    if (!att || att === tg) return;
    const t = now();
    for (const M of [tg.sunM, tg.kdScale]) if (M && M.until > t && att.alive && !(fx && (fx.tr || fx.pct || fx.refl)) && (final > 0 || absorbed > 0)) { // Itachi C: gương phản đòn · Kaido dạng rồng C: vảy rồng (đòn phản không bị phản lại)
      const back = ((final || 0) + (absorbed || 0)) / Math.max(0.05, 1 - M.K.red) * M.K.refl;
      if (back > 0 && Math.hypot(att.x - tg.x, att.z - tg.z) < M.K.reach) {
        later(room, 0, () => { if (att.alive && tg.alive) damage(room, tg, att, back, 0, 0, 0, M.wk || wkOf(tg, '.c'), { tr: 1, noEff: 1, refl: 1 }); });
        if (t - M.fx > 120) { M.fx = t; bcast(room, { t: 'spc', id: tg.id, k: M.k || 'smrefl', ...pos(tg), x2: r2(att.x), y2: r2((att.y || 0) + 1.2), z2: r2(att.z) }); }
      }
    }
    if (tg.zGuard && tg.zGuard.until > t && att.alive && tg.alive && !(fx && (fx.tr || fx.pct || fx.refl)) && (final > 0 || absorbed > 0)) { // Zoro C: chém trả kiếm khí (đòn chém trả không bị phản lại)
      const G = tg.zGuard, K = G.K, l = Math.hypot(att.x - tg.x, att.z - tg.z);
      if (l < K.reach && t - (G.last.get(att.id) || 0) >= K.every) {
        G.last.set(att.id, t);
        bcast(room, { t: 'spc', id: tg.id, k: 'zcounter', ...pos(tg), x2: r2(att.x), y2: r2(att.y || 0), z2: r2(att.z) });
        later(room, 90, () => { if (att.alive && tg.alive) damage(room, tg, att, K.cdmg, (att.x - tg.x) / (l || 1), (att.z - tg.z) / (l || 1), K.knock, wkOf(tg, '.c'), { refl: 1 }); });
      }
    }
    if (tg.wsGuard && tg.wsGuard.until > t && att.alive && tg.alive && !(fx && (fx.tr || fx.pct || fx.refl)) && (final > 0 || absorbed > 0)) { // Tanjiro C: chém trả bằng nước, sau khi bùng cháy thì bằng lửa (đòn trả không bị phản lại)
      const G = tg.wsGuard, K = G.K, l = Math.hypot(att.x - tg.x, att.z - tg.z), f = t >= G.fireAt;
      if (l < K.reach && t - (G.last.get(att.id) || 0) >= K.every) {
        G.last.set(att.id, t);
        bcast(room, { t: 'spc', id: tg.id, k: 'suicounter', ...pos(tg), x2: r2(att.x), y2: r2(att.y || 0), z2: r2(att.z), f: f ? 1 : 0 });
        later(room, 90, () => { if (att.alive && tg.alive) damage(room, tg, att, f ? K.cfire : K.cwater, (att.x - tg.x) / (l || 1), (att.z - tg.z) / (l || 1), K.cknock, wkOf(tg, '.c'), { refl: 1, ...(f ? {} : { eff: { bleed: 0 } }) }); });
      }
    }
    if (tg.kdGuard && tg.kdGuard.until > t && t >= tg.kdGuard.next && tg.alive && !(fx && (fx.tr || fx.pct || fx.refl)) && (final > 0 || absorbed > 0)) { // Kaido C: sấm sét phản kích (đòn phản không bị phản lại)
      const G = tg.kdGuard; G.next = t + G.K.gap; later(room, 60, () => { if (tg.alive) kdBurst(room, tg, G.K, G.K.cdmg); });
    }
    if (!(final > 0)) return;
    if (wk === 'sp_gokublack.r' && !att.mob) healBy(room, att, final * S.SPECIALS.gokublack.r.steal); // Goku Black E: hồi máu theo sát thương gây ra
    if (att.csm && att.csm.until > t && !att.mob) healBy(room, att, final * att.csm.K.steal); // Chainsaw Man Z: hút máu
    if (wHit && !att.mob && att.profile && att.profile.outfit === 'david' && (att.cyber || 0) < 100) { att.cyber = Math.min(100, (att.cyber || 0) + S.PASSIVE.david.cyber); send(att, { t: 'cyber', n: att.cyber }); }
  }
  // David: máu dưới 40% thì đánh nhanh hơn 10%
  const aspMul = (p) => { const P = p.profile && S.PASSIVE[p.profile.outfit]; return P && P.aspLow && p.hp < p.maxHp * P.aspLow ? 1 + P.aspUp : 1; };

  /* ------------------------------------------------------------ Okkotsu Yuta (Chú thuật sư đặc cấp) */
  const rikaOn = (p, t) => (p.rikaUntil || 0) > t;
  // Q: lướt K.len m chém xuyên mọi kẻ địch trên đường – vật lý + chú lực (2 đòn), bất tử trong lúc lướt; trúng tướng địch +K.haste tốc chạy.
  // K.charges = 2: trong K.win ms có thể bấm lại để chém ngược; dùng hết hoặc hết cửa sổ thì mới bắt đầu hồi chiêu
  sp.yutadash = function (room, p, K, yaw, second) {
    const t = now(), ck = second ? 'rCh' : 'spCh', wk = wkOf(p, second ? '.r' : '');
    if (t < (p.blinkGap || 0) - 80) return false;
    const first = !(p[ck] > 0);
    if (first) p[ck] = K.charges;
    p[ck]--; p.blinkGap = t + K.gap;
    if (p[ck] <= 0) { setCd(p, second, K, t); p.yutaQ = null; }
    else { const tok = {}; p.yutaQ = tok; later(room, K.win, () => { if (p.yutaQ === tok && p[ck] > 0) { p[ck] = 0; p.yutaQ = null; setCd(p, second, K, now()); } }); }
    const x0 = p.x, y0 = p.y, z0 = p.z, len = S.lineLen(mapOf(room), x0, z0, yaw, K.len);
    p.yaw = yaw; p.lastAtkAt = t; p.invisUntil = 0; if (p.veh) dismount(room, p);
    p.godUntil = Math.max(p.godUntil || 0, t + K.time + 80);
    if (p.bot) { p.x += Math.sin(yaw) * len; p.z += Math.cos(yaw) * len; }
    bcast(room, { ...spMsg(p, second, yaw), x: r2(x0), y: r2(y0), z: r2(z0), len: r2(len), d: K.time / 1000, n: p[ck], rv: first ? 0 : 1, win: K.win / 1000 });
    later(room, K.time * 0.5, () => {
      const h = beamHit(room, p, x0, y0, z0, yaw, len + 0.6, K.w, K.dmg, K.knock, wk) || [];
      for (const o of h) if (o.alive) damage(room, p, o, K.cursed, 0, 0, 0, wk); // đòn chú lực đi kèm, không hất
      if (p.alive && h.some((o) => !o.mob && o.profile)) setHaste(room, p, { spd: K.haste, dur: K.hasteDur });
    });
    return true;
  };
  // E: Rika hiện sau lưng, vươn tay đấm kẻ địch phía trước gần nhất (K.range m, cung K.arc°): vật lý + chú lực, hất tung nhẹ;
  // sau đó cào mục tiêu mỗi K.every ms trong K.dur ms (mục tiêu còn trong K.leash m); mục tiêu dưới K.exec máu: đòn kết liễu K.execDmg.
  // Không có mục tiêu: cánh tay Rika quét hình nón trước mặt
  sp.rikapunch = function (room, p, K, yaw, second) {
    const t = now(), wk = wkOf(p, second ? '.r' : ''), fx = Math.sin(yaw), fz = Math.cos(yaw), cosA = Math.cos((K.arc / 2) * Math.PI / 180);
    setCd(p, second, K, t); busy(p, t, K.delay + 150); p.yaw = yaw; if (p.veh) dismount(room, p);
    const tg = foesNear(room, p, K.range, t).find((o) => { const dx = o.x - p.x, dz = o.z - p.z, d = Math.hypot(dx, dz) || 1; return d < 1.5 + (o.rad || 0) || (dx * fx + dz * fz) / d >= cosA; });
    p.rikaUntil = Math.max(p.rikaUntil || 0, t + K.delay + (tg ? K.dur : 0) + 500);
    bcast(room, { ...spMsg(p, second, yaw), tg: tg ? tg.id : 0, tx: tg ? r2(tg.x) : undefined, tz: tg ? r2(tg.z) : undefined, d: K.delay / 1000, dur: tg ? K.dur / 1000 : 0 });
    if (!tg) { later(room, K.delay, () => { if (p.alive) coneHit(room, p, p.x, p.z, p.yaw, 5.5, K.arc, K.dmg, K.knock, wk); }); return true; }
    later(room, K.delay, () => {
      if (!p.alive || !tg.alive) return;
      const dx = tg.x - p.x, dz = tg.z - p.z, d = Math.hypot(dx, dz) || 1;
      damage(room, p, tg, K.dmg, dx / d, dz / d, K.knock, wk);
      if (tg.alive) damage(room, p, tg, K.cursed, 0, 0, 0, wk);
      if (tg.alive) knockUp(room, tg, K.up, 9);
    });
    let done = false;
    for (let at = K.delay + K.every; at <= K.delay + K.dur; at += K.every) later(room, at, () => {
      if (done || !p.alive || !tg.alive || Math.hypot(tg.x - p.x, tg.z - p.z) > K.leash) return;
      const low = tg.hp < tg.maxHp * K.exec, dx = tg.x - p.x, dz = tg.z - p.z, d = Math.hypot(dx, dz) || 1;
      bcast(room, { t: 'spc', id: p.id, k: low ? 'yexec' : 'yclaw', tg: tg.id, tx: r2(tg.x), ty: r2(tg.y || 0), tz: r2(tg.z) });
      later(room, 150, () => { if (tg.alive && p.alive) damage(room, p, tg, low ? K.execDmg : K.tick, dx / d, dz / d, low ? K.execKnock : 1, wk); });
      if (low) { done = true; p.rikaUntil = Math.min(p.rikaUntil, now() + 700); }
    });
    return true;
  };
  // C: Phản chuyển thuật thức – hồi K.self máu tối đa (Rika đang hiện diện: thêm K.rika), đồng minh trong K.rad m hồi K.ally;
  // giải trừ một hiệu ứng bất lợi (nặng nhất trước)
  c.rct = function (room, p, K) {
    const t = now(), rk = rikaOn(p, t);
    healBy(room, p, p.maxHp * (K.self + (rk ? K.rika : 0)));
    const ids = [];
    for (const o of room.players.values()) { if (o === p || !o.alive || !friendly(p, o) || Math.hypot(o.x - p.x, o.z - p.z) > K.rad) continue; if (healBy(room, o, o.maxHp * K.ally) > 0) ids.push(o.id); }
    let cl = '';
    for (const [k, f] of [['stun', 'stunUntil'], ['freeze', 'freezeUntil'], ['root', 'rootUntil'], ['silence', 'silenceUntil'], ['slow', 'slowUntil'], ['bleed', 'bleedUntil'], ['weak', 'weakUntil']]) if ((p[f] || 0) > t) { p[f] = 0; cl = k; break; }
    if (cl === 'slow') p.slowK = 0;
    bcast(room, { t: 'spc', id: p.id, k: 'hrct', ...pos(p), ids, cl, rk: rk ? 1 : 0, r: K.rad });
    return true;
  };
  // Z: Lãnh địa Chân Nhân Ái – K.dur giây, vòm kín bán kính K.rad quanh chỗ Yuta đứng; kẻ địch bên trong lúc triển khai bị giam (bot / quái bị
  // kéo ngược vào, người chơi tự giữ trong vòm ở client). Mỗi K.every ms rút một thanh kiếm chứa thuật thức sao chép (ngẫu nhiên trong K.techs):
  // trúng chắc chắn mọi kẻ địch trong lãnh địa. Rika hiện nguyên hình, mỗi K.rikaEvery ms cào kẻ địch gần nhất (K.rikaR m).
  // Kết thúc: Thanh Kiếm Định Mệnh (K.fin) + Rika đánh úp từ phía sau (K.finRika, hất tung)
  z.yutadomain = function (room, p, K) {
    const t = now(), wk = wkOf(p, '.z'), ms = K.dur * 1000, cx = p.x, cz = p.z, R = K.rad, tok = {};
    if (p.veh) dismount(room, p);
    busy(p, t, 700); freeCc(p, t, 900);
    p.yutaDom = tok; p.rikaUntil = t + ms + 600;
    const trapped = foesNear(room, p, R, t).filter((o) => o.kind !== 'boss');
    bcast(room, { t: 'zsk', id: p.id, k: 'ydomain', x: r2(cx), y: 0, z: r2(cz), r: R, d: K.dur, ids: trapped.filter((o) => !o.mob).map((o) => o.id) });
    const live = () => p.yutaDom === tok && p.alive;
    const inDom = (o) => Math.hypot(o.x - cx, o.z - cz) < R + (o.rad || 0);
    const foesIn = () => targets(room).filter((o) => !friendly(p, o) && o.alive && o.kind !== 'tower' && inDom(o));
    const end = () => { if (p.yutaDom !== tok) return; p.yutaDom = null; p.rikaUntil = 0; bcast(room, { t: 'zsk', id: p.id, k: 'yend', x: r2(cx), z: r2(cz) }); };
    for (let at = 150; at < ms; at += 150) later(room, at, () => {
      if (p.yutaDom !== tok) return;
      if (!p.alive) return end();
      for (const o of trapped) {
        if (!o.alive || !(o.bot || o.mob)) continue;
        const dx = o.x - cx, dz = o.z - cz, d = Math.hypot(dx, dz);
        if (d > R - 0.6) { o.x = cx + dx / d * (R - 0.6); o.z = cz + dz / d * (R - 0.6); if (o.mob) { o.kx = o.kz = 0; o.path = null; } }
      }
    });
    const n = Math.floor((ms - K.first - 600) / K.every) + 1;
    for (let i = 0; i < n; i++) later(room, K.first + i * K.every, () => {
      if (!live()) return;
      const T = K.techs[Math.floor(Math.random() * K.techs.length)], foes = foesIn();
      bcast(room, { t: 'zsk', id: p.id, k: 'ytech', tech: T.id, ...pos(p), x0: r2(cx), z0: r2(cz), r: R, ids: foes.map((o) => o.id), d: (T.delay || 260) / 1000 });
      later(room, T.delay || 260, () => {
        if (!live()) return;
        const t2 = now();
        for (const o of foes) {
          if (!o.alive || !inDom(o)) continue;
          const dx = o.x - cx, dz = o.z - cz, d = Math.hypot(dx, dz) || 1;
          damage(room, p, o, T.dmg, dx / d, dz / d, T.knock || 0, wk, T.stun ? { eff: { stun: T.stun } } : T.crit ? { crit: 1 } : undefined);
          if (T.stun) stunMob(o, T.stun, t2);
        }
      });
    });
    for (let at = K.first + 400; at < ms - 400; at += K.rikaEvery) later(room, at, () => {
      if (!live()) return;
      const tg = foesNear(room, p, K.rikaR, now())[0]; if (!tg) return;
      bcast(room, { t: 'zsk', id: p.id, k: 'yrika', tg: tg.id, tx: r2(tg.x), ty: r2(tg.y || 0), tz: r2(tg.z) });
      later(room, 160, () => { if (!live() || !tg.alive) return; const dx = tg.x - p.x, dz = tg.z - p.z, d = Math.hypot(dx, dz) || 1; damage(room, p, tg, K.rikaDmg, dx / d, dz / d, K.rikaKnock, wk); });
    });
    later(room, ms - 600, () => { if (live()) bcast(room, { t: 'zsk', id: p.id, k: 'yfin', ...pos(p), x0: r2(cx), z0: r2(cz), r: R, d: 0.6 }); });
    later(room, ms, () => {
      if (!live()) return end();
      for (const o of foesIn()) { const dx = o.x - p.x, dz = o.z - p.z, d = Math.hypot(dx, dz) || 1; damage(room, p, o, K.fin, dx / d, dz / d, 0, wk); }
      later(room, 200, () => {
        if (p.alive) for (const o of foesIn()) { const dx = o.x - cx, dz = o.z - cz, d = Math.hypot(dx, dz) || 1; damage(room, p, o, K.finRika, dx / d, dz / d, K.finKnock, wk); if (o.alive) knockUp(room, o, 600, 13); }
        end();
      });
    });
    return true;
  };
  /* ------------------------------------------------------------ Vegeta */
  // Z Final Explosion: bay lên K.up m, gồng K.charge ms (miễn khống chế nhưng vẫn mất máu, bị hạ thì thôi) rồi tự nổ
  z.selfburst = function (room, p, K) {
    const t = now(), wk = wkOf(p, '.z'), hold = K.charge + 250;
    if (p.veh) dismount(room, p);
    freeCc(p, t, hold); busy(p, t, hold);
    p.hangUntil = t + hold; p.hangY = (p.y || 0) + K.up;
    if (!p.bot) send(p, { t: 'hang', y: r2(p.hangY), d: hold / 1000 });
    const c = p.form ? S.formsOf(p.profile.outfit)[p.form].aura : K.c;
    bcast(room, { t: 'zsk', id: p.id, k: 'selfburst', ...pos(p), d: K.charge / 1000, r: K.rad, c, up: K.up });
    later(room, K.charge, () => {
      if (!p.alive) return;
      const x = p.x, y = p.y || 0, z0 = p.z;
      p.hp = Math.max(1, p.hp * (1 - K.hp)); bcast(room, { t: 'rg', id: p.id, hp: Math.ceil(p.hp) });
      bcast(room, { t: 'zsk', id: p.id, k: 'selfboom', x: r2(x), y: r2(y), z: r2(z0), r: K.rad, c });
      areaHit(room, p, x, y + 0.9, z0, K.rad, K.dmg, K.knock, wk, { flat: 1 });
      blindArea(room, p, x, z0, K.rad, K.blind, 1);
    });
    return true;
  };

  /* ------------------------------------------------------------ Black Goku */
  // Q Lưỡi Dao Thần Khí: +K.atk sát thương K.dur giây (p.pow: riêng với dạng biến hình của Z nên cộng dồn được)
  sp.handblade = function (room, p, K, yaw, second) {
    const t = now(), ms = K.dur * 1000;
    setCd(p, second, K, t); busy(p, t, 300); p.yaw = yaw;
    p.pow = K.atk; p.powUntil = t + ms;
    bcast(room, { ...spMsg(p, second, yaw), d: K.dur });
    return true;
  };
  // E Phân Thân Thần Khí: K.n phân thân vây quanh mục tiêu (bám theo tới lúc đánh), mỗi K.every ms một nhát, cuối cùng nổ hất văng
  sp.blackclones = function (room, p, K, yaw, second) {
    const t = now(), wk = wkOf(p, second ? '.r' : ''), tg = aimFoe(room, p, yaw, K.range, 0.3, t), len = S.lineLen(mapOf(room), p.x, p.z, yaw, K.len);
    let c0 = tg ? { x: tg.x, y: tg.y || 0, z: tg.z } : { x: p.x + Math.sin(yaw) * len, y: p.y || 0, z: p.z + Math.cos(yaw) * len };
    if (tg) yaw = Math.atan2(tg.x - p.x, tg.z - p.z);
    setCd(p, second, K, t); busy(p, t, 500); p.yaw = yaw; if (p.veh) dismount(room, p);
    bcast(room, { ...spMsg(p, second, yaw), tg: tg ? tg.id : 0, tx: r2(c0.x), ty: r2(c0.y), tz: r2(c0.z), n: K.n, at: K.at / 1000, ev: K.every / 1000, ring: K.ring });
    const hit = (ms, dmg, knock) => later(room, ms, () => { if (!p.alive) return; if (tg && tg.alive) c0 = { x: tg.x, y: tg.y || 0, z: tg.z }; areaHit(room, p, c0.x, c0.y + 0.9, c0.z, K.rad, dmg, knock, wk, { flat: 1 }); });
    for (let i = 0; i < K.n; i++) hit(K.at + i * K.every, K.dmg, 0);
    hit(K.at + K.n * K.every + 120, K.fin, K.knock);
    return true;
  };
  // C Lưỡi Hái Xé Không Gian: chém quạt, mở K.n vết nứt quanh tâm (K.ahead m phía trước); mỗi K.every ms các vết nứt chém mọi kẻ địch trong K.rad m
  c.riftscythe = function (room, p, K, m) {
    const t = now(), yaw = yawOf(p, m), wk = wkOf(p, '.c'), x = p.x, y = p.y || 0, z0 = p.z, tok = p.gbRift = {};
    const ah = S.lineLen(mapOf(room), x, z0, yaw, K.ahead), cx = x + Math.sin(yaw) * ah, cz = z0 + Math.cos(yaw) * ah;
    if (p.veh) dismount(room, p);
    busy(p, t, K.at + 250); p.yaw = yaw;
    bcast(room, { t: 'spc', id: p.id, k: 'hgbrift', ...pos(p), yaw: r2(yaw), cx: r2(cx), cz: r2(cz), d: K.at / 1000, op: K.open / 1000, life: K.ticks * K.every / 1000 });
    later(room, K.at, () => { if (p.alive && p.gbRift === tok) coneHit(room, p, p.x, p.z, yaw, K.len, K.arc, K.dmg, K.knock, wk); });
    for (let i = 0; i < K.ticks; i++) later(room, K.open + i * K.every, () => {
      if (!p.alive || p.gbRift !== tok) return;
      const hits = areaHit(room, p, cx, y + 0.9, cz, K.rad, K.rdmg, 0, wk, { flat: 1, maxY: y + 6 });
      if (hits.length) bcast(room, { t: 'spc', id: p.id, k: 'hgbcut', ...pos(p), pts: hits.slice(0, 16).map((o) => [r2(o.x), r2(o.y || 0), r2(o.z)]) });
    });
    return true;
  };
  // Z Super Saiyan Blue Tóc Hồng: bật / tắt dạng (dùng chung p.form với Saiyan nên chết hoặc sang trận mới tự về dạng thường), không giới hạn thời gian
  z.redblue = function (room, p, K) {
    const t = now(), next = p.form ? 0 : 1;
    if (p.bot && !next) return false; // bot: giữ dạng mạnh
    if (p.veh) dismount(room, p);
    busy(p, t, K.charge); if (next) freeCc(p, t, K.charge);
    bcast(room, { t: 'tfs', id: p.id, f: next, ...pos(p), d: K.charge / 1000 });
    later(room, K.charge, () => {
      if (!p.alive) return;
      const old = p.maxHp; p.form = next; p.maxHp = maxHpOf(p);
      p.hp = p.maxHp > old ? p.hp + (p.maxHp - old) : Math.min(p.hp, p.maxHp);
      bcast(room, { t: 'tf', id: p.id, f: next, mh: p.maxHp, hp: Math.ceil(p.hp), ...pos(p) });
    });
    return true;
  };

  /* ------------------------------------------------------------ Geto Suguru */
  // chú linh bay có dẫn đường: mỗi 60 ms tiến 1 bước, bẻ lái tối đa turn rad về phía o.tg, gửi vị trí đầu cho client (tin zsk, o.k; e: 0 bay · 2 kết thúc)
  // step(h) trả true thì dừng (step tự lo phần sau); đi hết len hoặc Geto gục thì gọi end(h)
  let curseSeq = 0;
  const curseMsg = (room, p, h, e, extra) => bcast(room, { t: 'zsk', id: p.id, k: h.k, q: h.q, x: r2(h.x), y: r2(h.y), z: r2(h.z), e, ...(extra || {}) });
  function curseGuide(room, p, h, step, end) {
    const per = h.speed * 0.06, tick = () => {
      if (!p.alive) return end(h);
      const T = h.tg && h.tg.alive ? h.tg : null;
      if (T) { let d = Math.atan2(T.x - h.x, T.z - h.z) - h.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); h.yaw += Math.max(-h.turn, Math.min(h.turn, d)); h.y += ((T.y || 0) - h.y) * 0.3; }
      const go = Math.min(per, h.len, T ? Math.max(0.05, Math.hypot(T.x - h.x, T.z - h.z)) : per); // không vọt quá mục tiêu
      h.x += Math.sin(h.yaw) * go; h.z += Math.cos(h.yaw) * go; h.len -= per;
      curseMsg(room, p, h, 0);
      if (step(h)) return;
      if (h.len <= 0) end(h); else later(room, 60, tick);
    };
    later(room, h.delay || 60, tick);
  }
  // E Cầu Chú Linh: gom chú linh K.charge ms thành quả cầu, ném thẳng K.len m (chạm kẻ địch, vật cản hoặc hết tầm thì nổ K.rad m)
  sp.curseorb = function (room, p, K, yaw, second) {
    const t = now(), wk = wkOf(p, second ? '.r' : ''), tg = aimFoe(room, p, yaw, K.range, 0.5, t);
    setCd(p, second, K, t); busy(p, t, K.charge + 200); if (p.veh) dismount(room, p); p.yaw = tg ? Math.atan2(tg.x - p.x, tg.z - p.z) : yaw;
    const h = { k: 'gto', q: ++curseSeq, x: p.x, y: p.y, z: p.z, yaw: p.yaw, speed: K.speed, turn: 0, delay: 10 };
    bcast(room, { ...spMsg(p, second, p.yaw), q: h.q, d: K.charge / 1000 });
    const boom = () => { curseMsg(room, p, h, 2, { r: K.rad }); if (p.alive) for (const o of areaHit(room, p, h.x, h.y + 0.9, h.z, K.rad, K.dmg, K.knock, wk, { flat: 1 })) if (o.alive) knockUp(room, o, K.up, 8); };
    later(room, K.charge, () => {
      if (!p.alive) return curseMsg(room, p, h, 2);
      if (tg && tg.alive) h.yaw = Math.atan2(tg.x - p.x, tg.z - p.z);
      h.x = p.x; h.y = p.y; h.z = p.z; h.len = S.lineLen(mapOf(room), p.x, p.z, h.yaw, K.len);
      curseGuide(room, p, h, () => { if (!foesAt(room, p, h.x, h.z, K.w).some((o) => Math.abs((o.y || 0) - h.y) < 3)) return false; boom(); return true; }, boom);
    });
    return true;
  };
  // Q Bạch Long Chú Linh: rồng trắng lao tới kẻ địch gần tâm ngắm (bẻ lái theo), đi đủ K.len m; ai trong K.w m bị cuốn theo đầu rồng (boss không bị kéo),
  // nghiền K.n lần mỗi K.every ms, cuối đường quật xuống K.fin + hất tung K.up ms
  sp.cursedragon = function (room, p, K, yaw, second) {
    const t = now(), wk = wkOf(p, second ? '.r' : ''), tg = aimFoe(room, p, yaw, K.range, 0.5, t), got = new Map();
    setCd(p, second, K, t); busy(p, t, 500); if (p.veh) dismount(room, p);
    p.yaw = tg ? Math.atan2(tg.x - p.x, tg.z - p.z) : yaw;
    const h = { k: 'gte', q: ++curseSeq, x: p.x, y: p.y, z: p.z, yaw: p.yaw, speed: K.speed, turn: 0.16, len: tg ? K.len : S.lineLen(mapOf(room), p.x, p.z, p.yaw, K.len), tg, delay: 300 };
    bcast(room, { ...spMsg(p, second, p.yaw), q: h.q });
    curseGuide(room, p, h, () => {
      const T = now();
      for (const o of foesAt(room, p, h.x, h.z, K.w)) if (!got.has(o) && Math.abs((o.y || 0) - h.y) < 3.2) { got.set(o, { n: 0, at: 0 }); if (o === h.tg) h.tg = null; } // đã ngoạm mục tiêu thì lao thẳng tiếp
      for (const [o, G] of got) {
        if (!o.alive) continue;
        if (o.kind !== 'boss' && o.kind !== 'tower') pullTo(room, o, h.x + Math.sin(h.yaw) * 0.8, h.z + Math.cos(h.yaw) * 0.8, 90);
        if (G.n < K.n && T >= G.at) { G.n++; G.at = T + K.every; damage(room, p, o, K.dmg, 0, 0, 0, wk, { eff: { stun: K.hold } }); }
      }
      return false;
    }, () => {
      curseMsg(room, p, h, 2, { r: K.w });
      if (!p.alive) return;
      for (const o of foesAt(room, p, h.x, h.z, K.w)) if (!got.has(o)) got.set(o, { n: K.n });
      for (const o of got.keys()) if (o.alive) { damage(room, p, o, K.fin, Math.sin(h.yaw), Math.cos(h.yaw), K.knock, wk); if (o.alive) knockUp(room, o, K.up, 8); }
    });
    return true;
  };
  // C Chú Linh Phòng Hộ: lá chắn K.pct máu K.dur giây, mỗi K.every ms đẩy lùi kẻ địch trong K.rad m
  c.curseward = function (room, p, K) {
    const t = now(), ms = K.dur * 1000, wk = wkOf(p, '.c'), tok = p.getoWard = {};
    p.armor = Math.round(p.maxHp * K.pct); p.armorUntil = t + ms;
    bcast(room, { t: 'spc', id: p.id, k: 'hgward', ...pos(p), a: p.armor, d: K.dur, r: K.rad });
    for (let at = K.every; at <= ms; at += K.every) later(room, at, () => { if (p.alive && p.getoWard === tok) areaHit(room, p, p.x, p.y + 0.9, p.z, K.rad, K.dmg, K.knock, wk, { flat: 1 }); });
    return true;
  };
  // Z Uzumaki: hấp thụ K.n chú linh trong K.charge ms (miễn khống chế), bắn luồng năng lượng đen thẳng K.len m rộng K.w m
  z.uzumaki = function (room, p, K) {
    const t = now(), wk = wkOf(p, '.z'), x = p.x, y = p.y, z0 = p.z, yaw = p.yaw, len = S.lineLen(mapOf(room), x, z0, yaw, K.len);
    if (p.veh) dismount(room, p);
    freeCc(p, t, K.charge + 400); busy(p, t, K.charge + 400);
    bcast(room, { t: 'zsk', id: p.id, k: 'uzumaki', ...pos(p), yaw: r2(yaw), d: K.charge / 1000, len: r2(len), w: K.w, n: K.n });
    later(room, K.charge, () => { if (p.alive) beamHit(room, p, x, y + 0.9, z0, yaw, len, K.w, K.dmg, K.knock, wk); });
    return true;
  };

  /* ------------------------------------------------------------ Ryomen Sukuna */
  // Q Giải: nhát chém vô hình trúng gần như tức thì kẻ địch gần tâm ngắm; không có thì cắt thẳng K.len m
  sp.dismantle = function (room, p, K, yaw, second) {
    const t = now(), wk = wkOf(p, second ? '.r' : ''), tg = aimFoe(room, p, yaw, K.range, 0.55, t);
    setCd(p, second, K, t); busy(p, t, 250); p.yaw = tg ? Math.atan2(tg.x - p.x, tg.z - p.z) : yaw;
    const x = p.x, y = p.y, z = p.z, len = S.lineLen(mapOf(room), x, z, p.yaw, K.len);
    bcast(room, { ...spMsg(p, second, p.yaw), tg: tg ? tg.id : 0, tx: tg ? r2(tg.x) : undefined, tz: tg ? r2(tg.z) : undefined, len: r2(len), d: K.at / 1000 });
    later(room, K.at, () => {
      if (!p.alive) return;
      if (tg) { if (tg.alive) { const dx = tg.x - p.x, dz = tg.z - p.z, d = Math.hypot(dx, dz) || 1; damage(room, p, tg, K.dmg, dx / d, dz / d, K.knock, wk); } }
      else beamHit(room, p, x, y + 0.9, z, p.yaw, len, 1.0, K.dmg, K.knock, wk);
    });
    return true;
  };
  // E Bát: K.n nhát chém hình quạt K.arc° trước mặt
  sp.cleave = function (room, p, K, yaw, second) {
    const t = now(), wk = wkOf(p, second ? '.r' : '');
    setCd(p, second, K, t); busy(p, t, K.delay + K.n * K.every + 150); p.yaw = yaw; if (p.veh) dismount(room, p);
    bcast(room, { ...spMsg(p, second, yaw), n: K.n, ev: K.every / 1000, d: K.delay / 1000, len: K.len, arc: K.arc });
    for (let i = 0; i < K.n; i++) later(room, K.delay + i * K.every, () => { if (p.alive) coneHit(room, p, p.x, p.z, p.yaw, K.len, K.arc, K.dmg, K.knock, wk); });
    return true;
  };
  // C Chú Lực Phòng Ngự: lá chắn + giảm sát thương
  c.cursedguard = function (room, p, K) {
    const t = now(), ms = K.dur * 1000;
    p.armor = Math.round(p.maxHp * K.pct); p.armorUntil = t + ms; p.dr = K.red; p.drUntil = t + ms; p.drTxt = '🛡️ CHÚ LỰC';
    bcast(room, { t: 'spc', id: p.id, k: 'hsguard', ...pos(p), a: p.armor, d: K.dur });
    return true;
  };
  // Z Phục Ma Ngự Trù Tử: lãnh địa K.rad m quanh chỗ đứng K.dur giây, mỗi K.every ms chém trúng chắc chắn mọi kẻ địch bên trong
  z.malevolent = function (room, p, K) {
    const t = now(), ms = K.dur * 1000, wk = wkOf(p, '.z'), cx = p.x, cz = p.z, tok = p.sukDom = {};
    if (p.veh) dismount(room, p);
    busy(p, t, 600); freeCc(p, t, 800);
    bcast(room, { t: 'zsk', id: p.id, k: 'sukdom', x: r2(cx), y: r2(p.y), z: r2(cz), yaw: r2(p.yaw), r: K.rad, d: K.dur });
    for (let at = K.first; at <= ms; at += K.every) later(room, at, () => {
      if (p.sukDom !== tok || !p.alive) return;
      const foes = foesAt(room, p, cx, cz, K.rad); if (!foes.length) return;
      bcast(room, { t: 'zsk', id: p.id, k: 'sukslash', ids: foes.map((o) => o.id) });
      for (const o of foes) { const dx = o.x - cx, dz = o.z - cz, d = Math.hypot(dx, dz) || 1; damage(room, p, o, K.dmg, dx / d, dz / d, 0, wk); }
    });
    later(room, ms, () => { if (p.sukDom === tok) { p.sukDom = null; bcast(room, { t: 'zsk', id: p.id, k: 'sukend', x: r2(cx), z: r2(cz) }); } });
    return true;
  };

  /* ------------------------------------------------------------ Kokushibou (kiếm quỷ trăng) */
  // Q Nguyệt Ảnh Bộ: hoá bóng trăng lướt xuyên kẻ địch gần tâm ngắm (người chơi tự lướt theo 'yank', bot do server dời) trong K.time ms, quay lại
  // phóng K.n lưỡi nguyệt nha, mỗi K.every ms một lưỡi quét hình quạt K.arc° dài K.len m, gây chảy máu
  sp.moonstep = function (room, p, K, yaw, second) {
    const t = now(), wk = wkOf(p, second ? '.r' : ''), tg = aimFoe(room, p, yaw, K.range, 0.5, t), map = mapOf(room), total = K.time + 60 + K.n * K.every;
    if (tg) yaw = Math.atan2(tg.x - p.x, tg.z - p.z);
    if (p.veh) dismount(room, p);
    const x0 = p.x, y0 = p.y, z0 = p.z, len = S.lineLen(map, x0, z0, yaw, tg ? Math.hypot(tg.x - x0, tg.z - z0) + K.back + (tg.rad || 0) : K.fwd), x2 = x0 + Math.sin(yaw) * len, z2 = z0 + Math.cos(yaw) * len;
    setCd(p, second, K, t); busy(p, t, total); p.yaw = yaw; p.godUntil = Math.max(p.godUntil || 0, t + K.time + 120);
    bcast(room, { ...spMsg(p, second, yaw), x: r2(x0), y: r2(y0), z: r2(z0), x2: r2(x2), z2: r2(z2), d: K.time / 1000, tg: tg ? tg.id : 0 });
    jirenMove(room, p, x2, z2, K.time);
    const eff = { eff: { bleed: K.bleed } }, face = () => (tg && tg.alive ? Math.atan2(tg.x - p.x, tg.z - p.z) : p.yaw);
    later(room, K.time, () => { if (p.alive) { p.yaw = face(); beamHit(room, p, x0, y0, z0, yaw, len, K.w, K.dmg, 1, wk, eff); } });
    for (let i = 0; i < K.n; i++) later(room, K.time + 60 + i * K.every, () => { if (p.alive) { p.yaw = face(); coneHit(room, p, p.x, p.z, p.yaw, K.len, K.arc, K.bdmg, i === K.n - 1 ? K.knock : 0, wk, eff); } });
    return true;
  };
  // E: rồng nguyệt nha bay thẳng K.len m trong K.time ms, xuyên mọi mục tiêu: trúng K.dmg khi đầu rồng tới nơi, thân rồng cứa thêm K.cuts nhát K.cdmg
  sp.moondragon = function (room, p, K, yaw, second) {
    const t = now(), wk = wkOf(p, second ? '.r' : ''), x0 = p.x, y0 = p.y, z0 = p.z, len = S.lineLen(mapOf(room), x0, z0, yaw, K.len), hit = new Set(), N = 14;
    setCd(p, second, K, t); busy(p, t, K.delay + 250); p.yaw = yaw; if (p.veh) dismount(room, p);
    bcast(room, { ...spMsg(p, second, yaw), x: r2(x0), y: r2(y0), z: r2(z0), len: r2(len), d: K.delay / 1000, fly: K.time / 1000 });
    for (let i = 1; i <= N; i++) later(room, K.delay + K.time * i / N, () => {
      if (!p.alive) return;
      const a = len * i / N;
      for (const o of areaHit(room, p, x0 + Math.sin(yaw) * a, y0 + 0.9, z0 + Math.cos(yaw) * a, K.w, K.dmg, K.knock, wk, { flat: 1, skip: hit })) {
        hit.add(o.id);
        for (let j = 1; j <= K.cuts; j++) later(room, j * 130, () => { if (p.alive && o.alive) damage(room, p, o, K.cdmg, 0, 0, 0, wk); });
      }
    });
    return true;
  };
  // C Nguyệt Ảnh Phân Thân (K.charges lượt, cách nhau K.gap ms): K.n phân thân chém kẻ địch gần nhất trong K.rad m; trong K.dur giây né mọi đòn (moonDodge, gọi từ preDamage)
  c.moonclones = function (room, p, K) {
    const t = now(), wk = wkOf(p, '.c');
    if (t < (p.cGap || 0) - 100 || p.stunUntil > t || p.freezeUntil > t) return false;
    if (!(p.cCh > 0)) p.cCh = K.charges;
    p.cCh--; p.cGap = t + K.gap; p.invisUntil = 0; p.lastAtkAt = t; if (p.veh) dismount(room, p);
    if (p.cCh <= 0) p.cCd = t + (room.demo ? 1200 : K.cd * 1000);
    p.moonDg = { until: t + K.dur * 1000, K, last: new Map() };
    bcast(room, { t: 'spc', id: p.id, k: 'moonclones', ...pos(p), d: K.dur, n: p.cCh });
    for (let i = 0; i < K.n; i++) later(room, K.at + i * K.every, () => {
      if (!p.alive) return;
      const T = foesAt(room, p, p.x, p.z, K.rad).filter((o) => !invis(o, now())).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z)); if (!T.length) return;
      moonCut(room, p, T[i % Math.min(T.length, K.n)], K.dmg, K.knock, wk, i);
    });
    return true;
  };
  // một phân thân hiện ra cạnh / sau lưng mục tiêu rồi chém (i: vị trí quanh mục tiêu; 0: sau lưng)
  const moonCut = (room, p, o, dmg, knock, wk, i, cnt) => {
    const a = Math.atan2(o.x - p.x, o.z - p.z) + (i % 3) * 2.1, r = 1.7 + (o.rad || 0.4);
    bcast(room, { t: 'spc', id: p.id, k: 'mooncut', x: r2(o.x + Math.sin(a) * r), y: r2(o.y || 0), z: r2(o.z + Math.cos(a) * r), yaw: r2(a + Math.PI), x2: r2(o.x), z2: r2(o.z), ...(cnt ? { cnt: 1 } : {}) });
    later(room, 90, () => { if (p.alive && o.alive) damage(room, p, o, dmg, -Math.sin(a), -Math.cos(a), knock, wk, { refl: 1 }); });
  };
  const moonDodge = (room, att, tg, wk, fx, t) => {
    const G = tg.moonDg, K = G.K; bcast(room, hitMsg(att, tg, wk, '🌙 NGUYỆT ẢNH'));
    if ((fx && (fx.refl || fx.noEff)) || !att.alive || att.kind === 'tower' || Math.hypot(att.x - tg.x, att.z - tg.z) > K.reach || t - (G.last.get(att.id) || 0) < K.cgap) return; // đòn phản không bị phản lại
    G.last.set(att.id, t); later(room, 60, () => { if (tg.alive && att.alive) moonCut(room, tg, att, K.cdmg, K.cknock, wkOf(tg, '.c'), 0, true); });
  };
  // Z: dạng quỷ K.form giây (đổi ngoại hình qua cơ chế nhập dạng) + bão trăng đi theo người: mỗi K.every ms chém mọi kẻ địch trong K.rad m (kẻ trúng chỉ còn K.weakK tấn công trong K.weak ms), đợt cuối nổ mạnh
  z.moonstorm = function (room, p, K) {
    const t = now(), wk = wkOf(p, '.z'), tok = {}, ms = K.form * 1000;
    if (p.veh) dismount(room, p);
    busy(p, t, 600); freeCc(p, t, 700);
    p.poss = { o: null, until: t + ms, tok, fm: 'moon' };
    bcast(room, { t: 'zsk', id: p.id, k: 'moonstorm', ...pos(p), r: K.rad, d: K.form });
    bcast(room, { t: 'poss', id: p.id, o: 'moonbladex', prof: { ...p.profile, outfit: 'moonbladex' }, tg: 0, d: K.form, fm: 'moon' });
    const on = () => p.alive && p.poss && p.poss.tok === tok;
    for (let at = K.every; at <= ms; at += K.every) later(room, at - 50, () => {
      if (!on()) return;
      const fin = at + K.every > ms;
      const hs = areaHit(room, p, p.x, p.y + 0.9, p.z, K.rad, fin ? K.fin : K.dmg, fin ? K.finKnock : K.knock, wk, { flat: 1, fx: { eff: { weak: K.weak, weakK: K.weakK } } });
      for (const o of hs) if (o.mob && !(o.godUntil > now())) setWeak(o, now(), K.weak, K.weakK); // quái, boss: damage() không áp hiệu ứng
      bcast(room, { t: 'zsk', id: p.id, k: 'moonwave', ...pos(p), r: K.rad, fin: fin ? 1 : 0 });
    });
    later(room, ms, () => { if (p.poss && p.poss.tok === tok) endPossess(room, p); });
    return true;
  };

  /* ------------------------------------------------------------ Chainsaw Man (Denji) */
  // Q Cưa Xé: lao K.len m (người chơi tự lướt ở client, bot do server dời), K.n nhát cưa dọc đường lao (nhát đầu lúc K.from quãng lao), nhát cuối hất văng.
  // Lúc thức tỉnh là Chainsaw Blitz (sawblitz): xa và nhanh hơn, mỗi nhát khựng K.stun ms, nhát cuối K.fin
  sp.sawdash = function (room, p, K, yaw, second) {
    const t = now(), wk = wkOf(p, second ? '.r' : ''), x0 = p.x, y0 = p.y, z0 = p.z, len = S.lineLen(mapOf(room), x0, z0, yaw, K.len);
    setCd(p, second, K, t); busy(p, t, K.time + 250); p.yaw = yaw; if (p.veh) dismount(room, p);
    if (p.bot) { p.x += Math.sin(yaw) * len; p.z += Math.cos(yaw) * len; }
    bcast(room, { ...spMsg(p, second, yaw), x: r2(x0), y: r2(y0), z: r2(z0), len: r2(len), d: K.time / 1000, n: K.n, ev: K.every / 1000 });
    for (let i = 0; i < K.n; i++) later(room, K.time * (K.from || 0.5) + i * K.every, () => {
      if (!p.alive) return; const last = i === K.n - 1, st = last ? 0 : K.stun || 0;
      const hs = beamHit(room, p, x0, y0, z0, yaw, len + 1, K.w, last && K.fin || K.dmg, last ? K.knock : K.push ?? 1, wk, { eff: { bleed: K.bleed, ...(st ? { stun: st } : {}) } });
      if (st) for (const o of hs || []) stunMob(o, st, now());
    });
    return true;
  };
  sp.sawblitz = sp.sawdash;
  // E lúc thức tỉnh – Devil's Devour: lướt tới mục tiêu trong K.dash ms (server dời, dừng cách K.reach m), hàm cưa ngoạm giữ chặt (kéo về trước mặt, choáng suốt),
  // cú ngoạm K.dmg, sau K.grab ms nghiền K.n nhịp mỗi K.every ms (K.dmg), chờ K.wind ms rồi cắn xé K.fin (cả kẻ địch trong K.rad m quanh mục tiêu) + hất văng
  sp.devildevour = function (room, p, K, yaw, second, m) {
    const t = now(), wk = wkOf(p, second ? '.r' : '');
    let tg = m && m.tg ? targets(room).find((o) => o.id === +m.tg && o.alive && !friendly(p, o)) : null;
    if (!tg) tg = aimFoe(room, p, yaw, K.range, 0.4, t) || (p.bot ? foesNear(room, p, K.range, t)[0] : null);
    if (!tg || Math.hypot(tg.x - p.x, tg.z - p.z) > K.range + (tg.rad || 0) + 3) return false; // không có mục tiêu: không mất lượt
    if (p.veh) dismount(room, p);
    const from = pos(p), a = Math.atan2(tg.x - p.x, tg.z - p.z), sx = Math.sin(a), sz = Math.cos(a), gap = K.reach + (tg.rad || C.PLAYER_R), go = S.lineLen(mapOf(room), p.x, p.z, a, Math.max(0, Math.hypot(tg.x - p.x, tg.z - p.z) - gap));
    const x2 = p.x + sx * go, z2 = p.z + sz * go, at = K.dash + K.grab, end = at + (K.n - 1) * K.every + K.wind;
    setCd(p, second, K, t); busy(p, t, end + 250); freeCc(p, t, end + 100); p.yaw = a;
    jirenMove(room, p, x2, z2, K.dash);
    bcast(room, { ...spMsg(p, second, a), ...from, x2: r2(x2), z2: r2(z2), tg: tg.id });
    let held = false; const on = () => p.alive && held && tg.alive;
    later(room, K.dash, () => { // ngoạm: kéo sát về trước mặt rồi giữ
      if (!p.alive || !tg.alive || Math.hypot(tg.x - x2, tg.z - z2) > gap + 4.5) return; held = true;
      const hold = end - K.dash + 80; damage(room, p, tg, K.dmg, sx, sz, 0, wk, { eff: { stun: hold } }); stunMob(tg, hold, now());
      if (tg.kind !== 'boss') pullTo(room, tg, x2 + sx * gap, z2 + sz * gap, 80);
    });
    for (let i = 0; i < K.n; i++) later(room, at + i * K.every, () => { if (on()) damage(room, p, tg, K.dmg, sx, sz, 0, wk, { eff: { bleed: K.bleed } }); });
    later(room, end, () => { if (!p.alive || !held) return; for (const o of foesAt(room, p, x2 + sx * gap, z2 + sz * gap, K.rad)) if (Math.abs((o.y || 0) - p.y) < 3.5) damage(room, p, o, K.fin, sx, sz, K.knock, wk, { eff: { bleed: K.bleed } }); });
    return true;
  };
  // E Cuồng Cưa: xoay người K.dur giây, mỗi K.every ms cưa trúng mọi kẻ địch trong K.rad m quanh người (đi theo người)
  sp.sawspin = function (room, p, K, yaw, second) {
    const t = now(), wk = wkOf(p, second ? '.r' : ''), ms = K.dur * 1000, tok = p.sawSpin = {};
    setCd(p, second, K, t); busy(p, t, 200); p.nextAtk = Math.max(p.nextAtk || 0, t + ms);
    if (!(p.csm && p.csm.until > t)) { p.buff = { atk: 0, def: 0, spd: K.spd, dur: K.dur }; p.buffUntil = t + ms; } // đang thức tỉnh (Z): giữ nguyên buff của Z
    bcast(room, { ...spMsg(p, second, yaw), d: K.dur, r: second ? 1 : 0 });
    for (let at = K.every; at <= ms; at += K.every) later(room, at, () => { if (p.alive && p.sawSpin === tok) areaHit(room, p, p.x, p.y + 0.9, p.z, K.rad, K.dmg, K.knock, wk, { flat: 1, fx: { eff: { bleed: K.bleed } } }); });
    later(room, ms, () => { if (p.sawSpin === tok) p.sawSpin = null; });
    return true;
  };
  // C Bản Năng Quỷ: hồi K.heal máu, hồi thêm K.regen mỗi giây + giảm K.red sát thương trong K.dur giây, giải khống chế
  c.devilregen = function (room, p, K) {
    const t = now(), ms = K.dur * 1000, tok = p.devilRegen = {};
    freeCc(p, t, 300); p.slowUntil = 0;
    healBy(room, p, p.maxHp * K.heal);
    p.dr = K.red; p.drUntil = t + ms; p.drTxt = '🩸 BẢN NĂNG QUỶ';
    bcast(room, { t: 'spc', id: p.id, k: 'hdevil', ...pos(p), d: K.dur });
    for (let s = 1; s <= K.dur; s++) later(room, s * 1000, () => { if (p.devilRegen === tok && p.alive) healBy(room, p, p.maxHp * K.regen); });
    return true;
  };
  // Z Ác Quỷ Cưa Máy: biến hình K.dur giây, buff + hút máu (postDamage), Q / E đổi thành Chainsaw Blitz / Devil's Devour
  z.csmdevil = function (room, p, K) {
    const t = now(), ms = K.dur * 1000, tok = p.csm = { until: t + ms, K };
    if (p.veh) dismount(room, p);
    p.buff = { atk: K.atk, def: K.def, spd: K.spd, dur: K.dur }; p.buffUntil = t + ms;
    freeCc(p, t, ms); busy(p, t, 500); p.spCd = p.rCd = 0; // Q / E đổi sang bộ chiêu chainsawdevil (asPossessed ở server.js)
    bcast(room, { t: 'zsk', id: p.id, k: 'csm', ...pos(p), d: K.dur });
    later(room, ms, () => { if (p.csm === tok) { p.csm = null; p.spCd = p.rCd = 0; bcast(room, { t: 'zsk', id: p.id, k: 'csmend', ...pos(p) }); } });
    return true;
  };

  /* ------------------------------------------------------------ Kurosaki Ichigo (E dùng sp.shadowstep) */
  // Q Getsuga Tensho: dồn linh lực K.charge ms rồi phóng kiếm khí bay K.len m trong K.travel ms, xuyên qua mọi kẻ địch
  sp.getsuga = function (room, p, K, yaw, second) {
    const t = now(), wk = wkOf(p, second ? '.r' : '');
    setCd(p, second, K, t); busy(p, t, K.charge + 250); p.yaw = yaw; if (p.veh) dismount(room, p);
    bcast(room, { ...spMsg(p, second, yaw), d: K.charge / 1000, len: K.len, w: K.w, tr: K.travel / 1000, x4: p.bankai ? 1 : 0 });
    later(room, K.charge, () => { if (p.alive) travel(room, p, p.x, p.y, p.z, yaw, K.len, K.w, K.travel, (o, sx, sz) => damage(room, p, o, K.dmg, sx, sz, K.knock, wk)); });
    return true;
  };
  // C Linh Áp Phòng Ngự: giảm K.red sát thương nhận trong K.dur giây, mỗi K.every ms đẩy lùi kẻ địch trong K.rad m
  c.reiatsu = function (room, p, K) {
    const t = now(), ms = K.dur * 1000, wk = wkOf(p, '.c'), tok = p.reiatsu = {};
    p.dr = K.red; p.drUntil = t + ms; p.drTxt = '🛡️ LINH ÁP';
    bcast(room, { t: 'spc', id: p.id, k: 'hreiatsu', ...pos(p), d: K.dur, r: K.rad, ev: K.every / 1000 });
    for (let at = 0; at < ms; at += K.every) later(room, at, () => { if (p.alive && p.reiatsu === tok) areaHit(room, p, p.x, p.y + 0.9, p.z, K.rad, K.dmg, K.knock, wk, { flat: 1 }); });
    return true;
  };
  // Z Getsuga Jujisho: Bankai + mặt nạ Hollow K.dur giây (chỉ buff; Q đổi hình chữ thập nhờ p.bankai)
  z.bankai = function (room, p, K) {
    const t = now(), ms = K.dur * 1000, tok = p.bankai = {};
    if (p.veh) dismount(room, p);
    p.buff = { atk: K.atk, def: K.def, spd: K.spd, dur: K.dur }; p.buffUntil = t + ms; busy(p, t, 400);
    bcast(room, { t: 'zsk', id: p.id, k: 'bankai', ...pos(p), d: K.dur });
    later(room, ms, () => { if (p.bankai === tok) p.bankai = null; });
    return true;
  };

  /* ------------------------------------------------------------ Sung Jin-Woo (Chúa tể Bóng tối) */
  // Q Ảnh Bộ: hiện ra sau lưng mục tiêu (người chơi tự dịch chuyển ở client và gửi tg/x2/z2, bot do server dời) rồi chém một nhát cực nhanh
  // đưa p ra sau lưng mục tiêu (client gửi sẵn mục tiêu + điểm đáp; bot tự tính). K.back: đứng xa thêm mấy mét. Không có mục tiêu: null
  function goBehind(room, p, K, yaw, m, t) {
    const lim = mapOf(room).half - 1, cl = (v) => Math.max(-lim, Math.min(lim, v));
    let tg = m && m.tg ? targets(room).find((o) => o.id === +m.tg && o.alive && !friendly(p, o)) : null;
    if (!tg) tg = aimFoe(room, p, yaw, K.range, 0.4, t) || (p.bot ? foesNear(room, p, K.range, t)[0] : null);
    if (!tg || Math.hypot(tg.x - p.x, tg.z - p.z) > K.range + (tg.rad || 0) + 3) return null;
    if (p.veh) dismount(room, p);
    const ox = p.x, oy = p.y, oz = p.z, ty = tg.yaw || 0, bd = 0.9 + (K.back || 0) + (tg.rad || C.PLAYER_R);
    let nx = +(m && m.x2), nz = +(m && m.z2);
    if (p.bot || !Number.isFinite(nx) || !Number.isFinite(nz) || Math.hypot(nx - tg.x, nz - tg.z) > 4 + (tg.rad || 0)) { nx = tg.x - Math.sin(ty) * bd; nz = tg.z - Math.cos(ty) * bd; }
    p.x = nx = cl(nx); p.z = nz = cl(nz); p.yaw = Math.atan2(tg.x - nx, tg.z - nz);
    p.godUntil = Math.max(p.godUntil || 0, t + K.god);
    return { tg, ox, oy, oz, nx, nz };
  }
  sp.shadowstep = function (room, p, K, yaw, second, m) {
    const t = now(), wk = wkOf(p, second ? '.r' : ''), B = goBehind(room, p, K, yaw, m, t); if (!B) return false; // không có mục tiêu: không mất lượt
    const { tg, ox, oy, oz, nx, nz } = B;
    setCd(p, second, K, t); busy(p, t, 260);
    bcast(room, { ...spMsg(p, second, p.yaw), x: r2(ox), y: r2(oy), z: r2(oz), x2: r2(nx), z2: r2(nz), tg: tg.id, d: K.at / 1000 });
    const cut = (dmg, knock, stun) => {
      const dx = tg.x - p.x, dz = tg.z - p.z, d = Math.hypot(dx, dz) || 1;
      if (!p.alive || !tg.alive || d > 6 + (tg.rad || 0)) return;
      damage(room, p, tg, dmg, dx / d, dz / d, knock, wk, stun ? { eff: { stun } } : undefined);
      if (stun) stunMob(tg, stun, now());
    };
    { // Ichigo Shunpo Trảm: K.n nhát liên tiếp (nhát đầu làm choáng) rồi cú chém kết liễu
      busy(p, t, K.finAt + 150); freeCc(p, t, K.finAt);
      for (let i = 0; i < K.n; i++) later(room, K.at + i * K.every, () => cut(K.dmg, 0, i ? 0 : K.stun));
      later(room, K.finAt, () => cut(K.fin, K.knock, 0));
    }
    return true;
  };
  // Goku E Meteor Combination: hiện ra sau lưng mục tiêu, K.n đòn đấm đá liên tiếp (đòn đầu choáng K.stun ms), tới K.finAt ms cú đá năng lượng:
  // mục tiêu chịu K.fin + văng K.knock, kẻ khác trong K.rad m quanh nó chịu K.fin2 + văng nhẹ hơn
  sp.meteor = function (room, p, K, yaw, second, m) {
    const t = now(), wk = wkOf(p, second ? '.r' : ''), B = goBehind(room, p, K, yaw, m, t); if (!B) return false; // không có mục tiêu: không mất lượt
    const { tg, ox, oy, oz, nx, nz } = B;
    setCd(p, second, K, t); busy(p, t, K.finAt + 200); freeCc(p, t, K.finAt + 100);
    bcast(room, { ...spMsg(p, second, p.yaw), x: r2(ox), y: r2(oy), z: r2(oz), x2: r2(nx), z2: r2(nz), tg: tg.id });
    const hit = (dmg, knock, stun) => {
      const dx = tg.x - p.x, dz = tg.z - p.z, d = Math.hypot(dx, dz) || 1;
      if (!p.alive || !tg.alive || d > 6 + (tg.rad || 0)) return null;
      damage(room, p, tg, dmg, dx / d, dz / d, knock, wk, stun ? { eff: { stun } } : undefined);
      if (stun) stunMob(tg, stun, now());
      return { x: dx / d, z: dz / d };
    };
    for (let i = 0; i < K.n; i++) later(room, K.at + i * K.every, () => hit(K.dmg, 0, i ? 0 : K.stun));
    later(room, K.finAt, () => {
      const cx = tg.x, cz = tg.z, near = foesAt(room, p, cx, cz, K.rad).filter((o) => o !== tg), dir = hit(K.fin, K.knock, 0);
      if (dir) for (const o of near) damage(room, p, o, K.fin2, dir.x, dir.z, K.knock * 0.6, wk);
    });
    return true;
  };
  // Jin-Woo Q Tứ Ảnh Trảm: áp sát kẻ địch gần tâm ngắm (tối đa K.dash m trong K.time ms) rồi K.n nhát quạt K.arc° dài K.len m, luôn quay theo mục tiêu;
  // câm lặng theo K.eff, nhát cuối K.fin + đẩy lùi
  sp.shadowslash = function (room, p, K, yaw, second) {
    const t = now(), wk = wkOf(p, second ? '.r' : ''), tg = aimFoe(room, p, yaw, K.dash + 3, 0.5, t);
    if (tg) yaw = Math.atan2(tg.x - p.x, tg.z - p.z);
    if (p.veh) dismount(room, p);
    const x0 = p.x, z0 = p.z, sx = Math.sin(yaw), sz = Math.cos(yaw), len = tg ? S.lineLen(mapOf(room), x0, z0, yaw, Math.max(0, Math.min(K.dash, Math.hypot(tg.x - x0, tg.z - z0) - 1.5 - (tg.rad || C.PLAYER_R)))) : 0, go = len > 0.3 ? K.time : 0;
    setCd(p, second, K, t); busy(p, t, go + K.n * K.every + 120); p.yaw = yaw;
    bcast(room, { ...spMsg(p, second, yaw), x2: r2(x0 + sx * len), z2: r2(z0 + sz * len), d: go / 1000, tg: tg ? tg.id : 0 });
    if (go) jirenMove(room, p, x0 + sx * len, z0 + sz * len, go);
    for (let i = 0; i < K.n; i++) later(room, go + 60 + i * K.every, () => {
      if (!p.alive) return;
      if (tg && tg.alive && Math.hypot(tg.x - p.x, tg.z - p.z) < K.len + 3) p.yaw = Math.atan2(tg.x - p.x, tg.z - p.z);
      const last = i === K.n - 1; coneHit(room, p, p.x, p.z, p.yaw, K.len, K.arc, last ? K.fin : K.dmg, last ? K.finKnock : K.knock, wk);
    });
    return true;
  };
  // Jin-Woo E Ảnh Lược: hoá bóng tối lướt xuyên kẻ địch gần tâm ngắm rồi hiện ra sau nó K.back m (không có ai: lướt thẳng K.fwd m), chém mọi kẻ trên đường khi tới nơi.
  // Trúng thì trong K.window ms được lướt tiếp (cách nhau K.gap ms), tối đa K.chain lần; trượt, hết lượt hoặc hết cửa sổ mới tính hồi chiêu
  sp.shadowdash = function (room, p, K, yaw, second) {
    const t = now(), wk = wkOf(p, second ? '.r' : ''), tg = aimFoe(room, p, yaw, K.range, 0.5, t), map = mapOf(room), D = p.shDash && p.shDash.until > t ? p.shDash : null, i = D ? D.n : 0;
    if (tg) yaw = Math.atan2(tg.x - p.x, tg.z - p.z);
    if (p.veh) dismount(room, p);
    const x0 = p.x, y0 = p.y, z0 = p.z, len = S.lineLen(map, x0, z0, yaw, tg ? Math.hypot(tg.x - x0, tg.z - z0) + K.back + (tg.rad || 0) : K.fwd), x2 = x0 + Math.sin(yaw) * len, z2 = z0 + Math.cos(yaw) * len;
    p.shDash = null; setCd(p, second, K, t); busy(p, t, K.time + 150); p.yaw = yaw; p.godUntil = Math.max(p.godUntil || 0, t + K.time + 120);
    bcast(room, { ...spMsg(p, second, yaw), x: r2(x0), y: r2(y0), z: r2(z0), x2: r2(x2), z2: r2(z2), d: K.time / 1000, n: i, tg: tg ? tg.id : 0 });
    jirenMove(room, p, x2, z2, K.time);
    later(room, K.time, () => {
      if (!p.alive) return;
      if (tg && tg.alive) p.yaw = Math.atan2(tg.x - x2, tg.z - z2);
      const hits = (beamHit(room, p, x0, y0, z0, yaw, len, K.w, K.dmg, K.knock, wk, { eff: { stun: K.stun } }) || []).filter((o) => o.kind !== 'tower');
      for (const o of hits) stunMob(o, K.stun, now());
      if (!hits.length || i + 1 >= K.chain) return;
      const tok = p.shDash = { n: i + 1, until: now() + K.window }; p[second ? 'rCd' : 'spCd'] = t + K.gap;
      bcast(room, { t: 'spc', id: p.id, k: 'shagain', left: K.chain - i - 1, d: K.window / 1000 });
      later(room, K.window, () => { if (p.shDash !== tok) return; p.shDash = null; setCd(p, second, K, now()); if (p.alive) bcast(room, { t: 'spc', id: p.id, k: 'shagain', left: 0 }); });
    });
    return true;
  };
  // C Giáp Bóng Tối: lá chắn K.pct máu tối đa + giảm K.red sát thương nhận trong K.dur giây
  c.shadowarmor = function (room, p, K) {
    const t = now(), ms = K.dur * 1000;
    p.armor = Math.round(p.maxHp * K.pct); p.armorUntil = t + ms;
    p.dr = K.red; p.drUntil = t + ms; p.drTxt = '🛡️ GIÁP BÓNG TỐI';
    bcast(room, { t: 'spc', id: p.id, k: 'hsarmor', ...pos(p), a: p.armor, d: K.dur });
    return true;
  };
  // Z Ngai Vương Bóng Tối: Igris · Beru + 5 lính bóng tối (K.list) tự bao vây kẻ địch trong K.dur giây (gọi lại thì thay đội cũ); Igris và Beru xoay vòng 2 tuyệt kỹ (shadowSkill);
  // mỗi K.every ms gai bóng tối đâm lên trúng mọi kẻ địch trong K.rad m quanh Jin-Woo
  z.shadowarmy = function (room, p, K) {
    const t = now(), ms = K.dur * 1000, wk = wkOf(p, '.z'), tok = {};
    for (const o of room.mobs.values()) if (o.alive && o.kind === 'shadow' && o.owner === p.id) { o.alive = false; o.deadAt = t; bcast(room, { t: 'mdead', id: o.id, by: 0, exp: 1 }); }
    if (p.veh) dismount(room, p);
    busy(p, t, 700); p.shArmy = tok;
    bcast(room, { t: 'zsk', id: p.id, k: 'sharmy', ...pos(p), yaw: r2(p.yaw), r: K.rad, d: K.dur, rise: K.rise / 1000 });
    K.list.forEach((sw, i) => later(room, K.rise + i * 90, () => {
      if (p.shArmy !== tok || !p.alive) return;
      const U = K.units[sw], n = K.list.length - 2, a = p.yaw + (i < 2 ? (i ? -0.55 : 0.55) : Math.PI + ((i - 2) / Math.max(1, n - 1) - 0.5) * 3.4), r = i < 2 ? 3.4 : 3.6, hp = Math.max(1, Math.round(p.hp)), tn = now(); // máu lính = máu hiện tại của Jin-Woo
      const mob = spawnMinion(room, p, 'shadow', p.x + Math.sin(a) * r, p.z + Math.cos(a) * r, p.yaw, sw, {
        until: t + ms, hp, maxHp: hp, rad: U.rad, h: U.h, dmgMul: (S.baseAtk(p) / C.ATK) * K.mul, nextAtk: tn + 500, leash: K.leash,
        cfg: { rad: U.rad, h: U.h, speed: U.speed, stop: U.stop, melee: { dmg: U.dmg, range: U.range, arc: U.arc, knock: U.knock } }, atkMs: U.every, hitMs: U.hit, w: U.w, healPct: U.heal || 0 });
      if (!K.sk[sw]) return;
      let s = 0;
      const tick = () => {
        if (!mob.alive || !p.alive || p.shArmy !== tok) return;
        const t2 = now(), map = mapOf(room), dist = (o) => Math.hypot(o.x - mob.x, o.z - mob.z);
        const tg = mob.stunUntil > t2 || mob.freezeUntil > t2 ? null : foesAt(room, p, mob.x, mob.z, K.skRange).filter((o) => o !== mob && !invis(o, t2) && !S.lineBlocked(map, mob.x, mob.z, o.x, o.z)).sort((a, b) => dist(a) - dist(b))[0];
        if (!tg) { later(room, 300, tick); return; }
        shadowSkill(room, p, mob, K.sk[sw][s++ % 2], tg, wk); later(room, K.skEvery, tick);
      };
      later(room, 700 + i * 700, tick);
    }));
    for (let at = K.rise + 400; at <= ms; at += K.every) later(room, at, () => {
      if (p.shArmy !== tok || !p.alive) return;
      const foes = foesNear(room, p, K.rad, now()); if (!foes.length) return;
      bcast(room, { t: 'zsk', id: p.id, k: 'shspike', ids: foes.map((o) => o.id) });
      later(room, 180, () => { for (const o of foes) if (o.alive && p.alive) damage(room, p, o, K.tdmg, 0, 0, 0, wk); });
    });
    later(room, ms, () => { if (p.shArmy === tok) p.shArmy = null; });
    return true;
  };
  // tuyệt kỹ của Igris và Beru (tin zsk 'shsk': bắt đầu · 'shbq': mỗi lần Beru dịch chuyển · 'shbe': Beru lao xuống)
  const shadowSkill = (room, p, mob, Q, tg, wk) => {
    const t = now(), map = mapOf(room), ok = () => mob.alive && p.alive, yaw = mob.yaw = Math.atan2(tg.x - mob.x, tg.z - mob.z), msg = (k, o) => bcast(room, { t: 'zsk', id: p.id, k, mid: mob.id, ...o });
    const hold = (ms) => { mob.castUntil = t + ms; mob.sp = 0; mob.nextAtk = Math.max(mob.nextAtk || 0, t + ms + 150); };
    const base = { q: Q.kind, x: r2(mob.x), z: r2(mob.z), yaw: r2(yaw), d: Q.wind / 1000 };
    if (Q.kind === 'dashcut') { // lao Q.dash m rồi chém kiếm khí đỏ sẫm bay thêm Q.wave m
      const x0 = mob.x, z0 = mob.z, L = S.lineLen(map, x0, z0, yaw, Q.dash), all = S.lineLen(map, x0, z0, yaw, Q.dash + Q.wave), n = 5;
      hold(Q.wind + Q.time + 250); msg('shsk', { ...base, dt: Q.time / 1000, len: r2(L), all: r2(all) });
      for (let i = 1; i <= n; i++) later(room, Q.wind + Q.time * i / n, () => { if (!ok()) return; mob.x = x0 + Math.sin(yaw) * L * i / n; mob.z = z0 + Math.cos(yaw) * L * i / n; if (i === n) beamHit(room, p, x0, 0, z0, yaw, all, Q.w, Q.dmg, Q.knock, wk); });
    } else if (Q.kind === 'xwave') { // hai nhát chữ X, kiếm khí bay Q.len m
      const x0 = mob.x, z0 = mob.z, len = S.lineLen(map, x0, z0, yaw, Q.len);
      hold(Q.wind + 350); msg('shsk', { ...base, len: r2(len) });
      later(room, Q.wind + 120, () => { if (ok()) beamHit(room, p, x0, 0, z0, yaw, len, Q.w, Q.dmg, Q.knock, wk); });
    } else if (Q.kind === 'shadowrush') { // dịch chuyển quanh mục tiêu Q.n lần, nhát cuối mạnh và hất văng
      hold(Q.wind + Q.n * Q.every + 200); msg('shsk', { ...base, n: Q.n });
      let a = yaw + Math.PI;
      for (let i = 0; i < Q.n; i++) later(room, Q.wind + i * Q.every, () => {
        if (!ok() || !tg.alive) return;
        const last = i === Q.n - 1; a += 2.1 + Math.random() * 0.8;
        const d = (tg.rad || C.PLAYER_R) + 1.7, b = { x: tg.x + Math.sin(a) * d, z: tg.z + Math.cos(a) * d }; S.resolveCircles(map, b, mob.rad);
        mob.x = b.x; mob.z = b.z; mob.yaw = Math.atan2(tg.x - b.x, tg.z - b.z);
        msg('shbq', { x: r2(b.x), z: r2(b.z), yaw: r2(mob.yaw), tx: r2(tg.x), ty: r2(tg.y || 0), tz: r2(tg.z), i, e: last ? 1 : 0 });
        areaHit(room, p, tg.x, (tg.y || 0) + 0.9, tg.z, Q.rad, last ? Q.fin : Q.dmg, last ? Q.knock : 0, wk, { flat: 1 });
      });
    } else { // divebomb: bay lên Q.wind ms rồi lao xuống chỗ mục tiêu trong Q.dive ms, nổ Q.rad m
      hold(Q.wind + Q.dive + 350); msg('shsk', base);
      later(room, Q.wind, () => {
        if (!ok()) return;
        const b = { x: tg.x, z: tg.z }; S.resolveCircles(map, b, mob.rad); mob.yaw = Math.atan2(b.x - mob.x, b.z - mob.z);
        msg('shbe', { x: r2(b.x), z: r2(b.z), yaw: r2(mob.yaw), d: Q.dive / 1000, r: Q.rad });
        later(room, Q.dive, () => { if (!ok()) return; mob.x = b.x; mob.z = b.z; for (const o of areaHit(room, p, b.x, 0.9, b.z, Q.rad, Q.dmg, Q.knock, wk, { flat: 1, maxY: 6 })) if (o.alive) knockUp(room, o, Q.up, 10); });
      });
    }
  };
  /* ------------------------------------------------------------ Gojo */
  // C: Thuật thức thuận chuyển: Lam – quả cầu Lam hiện ra ở kẻ địch gần tâm ngắm (K.range m; không có thì trước mặt K.fwd m), lơ lửng K.dur ms:
  // mỗi K.pullEvery ms hút mọi kẻ địch trong K.rad m về tâm (K.pullSpd m/giây; boss đứng yên), mỗi K.every ms gây K.dmg + làm chậm;
  // hết giờ cầu co sập: nổ K.boomR m gây K.fin và làm chậm K.slow ms
  c.lapseblue = function (room, p, K, m) {
    const t = now(), wk = wkOf(p, '.c'), P = aimPoint(room, p, yawOf(p, m), K, t), map = mapOf(room);
    const x = P.x, z = P.z, y = (P.tg ? P.tg.y || 0 : S.groundAt(map, x, z, p.y + 0.5)) + K.up, step = K.pullSpd * K.pullEvery / 1000;
    p.yaw = P.yaw; busy(p, t, K.delay + 150); if (p.veh) dismount(room, p);
    bcast(room, { t: 'spc', id: p.id, k: 'lapseblue', ...pos(p), yaw: r2(P.yaw), x2: r2(x), y2: r2(y), z2: r2(z), d: K.delay / 1000, dur: K.dur / 1000, rad: K.rad });
    const inside = () => foesAt(room, p, x, z, K.rad).filter((o) => Math.abs((o.y || 0) + 0.9 - y) < K.rad);
    for (let at = K.pullEvery; at <= K.dur; at += K.pullEvery) later(room, K.delay + at, () => {
      if (!p.alive) return;
      for (const o of inside()) {
        if (o.kind === 'boss') continue;
        const dx = x - o.x, dz = z - o.z, d = Math.hypot(dx, dz), k = Math.min(step, d - 0.7) / (d || 1);
        if (k > 0.01) pullTo(room, o, o.x + dx * k, o.z + dz * k, K.pullEvery);
      }
    });
    for (let at = K.every; at <= K.dur; at += K.every) later(room, K.delay + at, () => {
      if (p.alive) areaHit(room, p, x, y, z, K.rad, K.dmg, 0, wk, { flat: 1, fx: { eff: { slow: K.every + 200, slowK: 0.5 } } });
    });
    later(room, K.delay + K.dur + 80, () => {
      if (!p.alive) return;
      areaHit(room, p, x, y, z, K.boomR, K.fin, K.knock, wk, { flat: 1, fx: slowFx(K) });
      bcast(room, { t: 'spc', id: p.id, k: 'lapseboom', x: r2(x), y: r2(y), z: r2(z), r: K.boomR });
    });
    return true;
  };
  /* ------------------------------------------------------------ Eren */
  // Z The Rumbling: gầm K.delay ms, 10 Titan Đại Hình trồi lên (K.rise ms) thành hai hàng so le (K.lanes: lệch ngang, K.deep: lệch dọc so với hướng nhìn), cách Eren K.back m phía trước,
  // rồi tiến thẳng K.len m trong K.march ms. Cả hàng giẫm trúng ai thì người đó chịu K.dmg + hất tung (mỗi người một lần);
  // mỗi K.step ms bước chân gây chấn động K.qr m quanh chân từng Titan (K.qdmg + khựng, mỗi nhịp mỗi người một lần)
  z.rumbling = function (room, p, K, m) {
    const t = now(), wk = wkOf(p, '.z'), yaw = yawOf(p, m), sx = Math.sin(yaw), sz = Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw);
    if (p.veh) dismount(room, p);
    p.yaw = yaw; busy(p, t, K.delay + 200);
    const x0 = p.x + sx * K.back, z0 = p.z + sz * K.back, y0 = p.y;
    bcast(room, { t: 'zsk', id: p.id, k: 'rumble', x: r2(x0), y: r2(y0), z: r2(z0), yaw: r2(yaw), d: K.delay / 1000, rise: K.rise / 1000, march: K.march / 1000, len: K.len, lanes: K.lanes, deep: K.deep, H: K.H });
    later(room, K.delay + K.rise, () => {
      if (!p.alive) return;
      const half = Math.max(...K.lanes.map(Math.abs)) + K.w; // cả hàng Titan là một bức tường: mỗi kẻ địch bị giẫm đúng một lần
      travel(room, p, x0, y0, z0, yaw, K.len + Math.max(0, ...(K.deep || [0])), half, K.march, (o, ax, az) => {
        damage(room, p, o, K.dmg, ax, az, K.knock, wk);
        if (o.alive && o.kind !== 'boss' && o.kind !== 'tower' && knockUp(room, o, K.up, 8)) bcast(room, { t: 'yaup', id: p.id, ids: [o.id] });
      });
      for (let at = 0; at <= K.march; at += K.step) later(room, at, () => {
        if (!p.alive) return;
        const d = (K.len * at) / K.march, skip = new Set();
        K.lanes.forEach((off, i) => { const dd = d + ((K.deep && K.deep[i]) || 0); for (const h of areaHit(room, p, x0 + sx * dd + rx * off, y0 + 0.9, z0 + sz * dd + rz * off, K.qr, K.qdmg, 0, wk, { flat: 1, skip, fx: { eff: { stun: 250 } } })) skip.add(h.id); });
      });
    });
    return true;
  };
  /* ------------------------------------------------------------ Broly */
  // Q Gigantic Rampage: lao tới kẻ địch gần tâm ngắm (người chơi tự lướt, bot do server dời) trong K.time ms, đấm K.n nhát (mỗi K.every ms, làm khựng),
  // rồi gồng K.wind ms giáng cú đấm xuống đất: nổ K.boomR m (K.fin) + hất tung
  sp.rampage = function (room, p, K, yaw, second) {
    const t = now(), wk = wkOf(p, second ? '.r' : ''), map = mapOf(room), tg = aimFoe(room, p, yaw, K.len + 2, 0.7, t);
    if (tg) yaw = Math.atan2(tg.x - p.x, tg.z - p.z);
    const x0 = p.x, y0 = p.y, z0 = p.z, sx = Math.sin(yaw), sz = Math.cos(yaw);
    const len = S.lineLen(map, x0, z0, yaw, tg ? Math.max(0, Math.min(K.len, Math.hypot(tg.x - x0, tg.z - z0) - 1.4 - (tg.rad || C.PLAYER_R))) : K.len);
    const combo = K.time + K.n * K.every, total = combo + K.wind;
    setCd(p, second, K, t); busy(p, t, total + 200); freeCc(p, t, total); p.yaw = yaw; if (p.veh) dismount(room, p);
    if (p.bot) { p.x = x0 + sx * len; p.z = z0 + sz * len; S.resolveCircles(map, p, C.PLAYER_R); }
    bcast(room, { ...spMsg(p, second, yaw), x: r2(x0), y: r2(y0), z: r2(z0), len: r2(len), d: K.time / 1000, n: K.n, ev: K.every / 1000, wind: K.wind / 1000 });
    const cx = x0 + sx * (len + K.reach), cz = z0 + sz * (len + K.reach);
    for (let i = 0; i < K.n; i++) later(room, K.time + i * K.every, () => { if (p.alive) areaHit(room, p, cx, y0 + 0.9, cz, K.rad, K.dmg, 0, wk, { flat: 1, fx: { eff: { stun: K.every + 160 } } }); });
    later(room, total, () => {
      if (!p.alive) return;
      const hits = areaHit(room, p, cx, y0 + 0.9, cz, K.boomR, K.fin, K.knock, wk, { flat: 1 }).filter((o) => o.alive && o.kind !== 'boss' && o.kind !== 'tower');
      for (const o of hits) knockUp(room, o, K.up, 10);
      if (hits.length) bcast(room, { t: 'yaup', id: p.id, ids: hits.map((o) => o.id) });
    });
    return true;
  };
  // E Eraser Nova: giơ tay tụ quả cầu khổng lồ K.charge ms (miễn khống chế), ném xuống chỗ kẻ địch gần tâm ngắm (không có thì trước mặt K.fwd m);
  // cầu bay K.fly ms rồi nổ K.rad m: K.dmg + đẩy lùi + hất tung
  sp.eranova = function (room, p, K, yaw, second) {
    const t = now(), wk = wkOf(p, second ? '.r' : ''), P = aimPoint(room, p, yaw, K, t);
    setCd(p, second, K, t); busy(p, t, K.charge + 400); freeCc(p, t, K.charge); p.yaw = P.yaw; if (p.veh) dismount(room, p);
    bcast(room, { ...spMsg(p, second, P.yaw), d: K.charge / 1000 });
    later(room, K.charge, () => {
      if (!p.alive) return;
      const tx = P.tg && P.tg.alive ? P.tg.x : P.x, tz = P.tg && P.tg.alive ? P.tg.z : P.z, ty = S.groundAt(mapOf(room), tx, tz, p.y + 0.5);
      bcast(room, { t: 'spc', id: p.id, k: 'brthrow', ...pos(p), yaw: r2(p.yaw), tx: r2(tx), ty: r2(ty), tz: r2(tz), d: K.fly / 1000, r: K.rad });
      later(room, K.fly, () => {
        if (!p.alive) return;
        const hits = areaHit(room, p, tx, ty + 0.9, tz, K.rad, K.dmg, K.knock, wk, { flat: 1 }).filter((o) => o.alive && o.kind !== 'boss' && o.kind !== 'tower');
        for (const o of hits) knockUp(room, o, K.up, 10);
        if (hits.length) bcast(room, { t: 'yaup', id: p.id, ids: hits.map((o) => o.id) });
      });
    });
    return true;
  };
  // C Legendary Defense: gầm lên – sóng khí đẩy lùi mọi kẻ địch trong K.rad m (K.dmg), rồi K.dur giây giảm K.red sát thương nhận vào và miễn khống chế
  c.legenddef = function (room, p, K) {
    const t = now(), ms = K.dur * 1000, wk = wkOf(p, '.c');
    if (p.veh) dismount(room, p);
    busy(p, t, 450); freeCc(p, t, ms);
    p.dr = K.red; p.drUntil = t + ms; p.drTxt = '🛡️ HUYỀN THOẠI';
    bcast(room, { t: 'spc', id: p.id, k: 'hbroar', ...pos(p), d: K.dur, r: K.rad });
    later(room, 140, () => { if (p.alive) areaHit(room, p, p.x, p.y + 0.9, p.z, K.rad, K.dmg, K.knock, wk, { flat: 1, maxY: p.y + 4 }); });
    return true;
  };
  // Z Gigantic Roar: bật / tắt dạng Legendary Super Saiyan (cùng cơ chế dạng biến hình của Black Goku: p.form, không giới hạn thời gian)
  z.lssj = function (room, p, K) { return z.redblue(room, p, K); };
  /* ------------------------------------------------------------ Jiren */
  // Q Power Impact: sau K.at ms, luồng khí từ cú đấm quét hình nón K.len m: K.dmg, đánh bay (knock + hất tung K.up ms)
  sp.powerimpact = function (room, p, K, yaw, second) {
    const t = now(), wk = wkOf(p, second ? '.r' : ''), tg = aimFoe(room, p, yaw, K.len, 0.8, t);
    if (tg) yaw = Math.atan2(tg.x - p.x, tg.z - p.z);
    setCd(p, second, K, t); busy(p, t, K.at + 250); p.yaw = yaw; if (p.veh) dismount(room, p);
    bcast(room, { ...spMsg(p, second, yaw), d: K.at / 1000, len: K.len });
    later(room, K.at, () => {
      if (!p.alive) return;
      const fx = Math.sin(yaw), fz = Math.cos(yaw), cos = Math.cos((K.arc / 2 + 8) * Math.PI / 180);
      for (const o of foesNear(room, p, K.len, now())) { // phá thủ trước khi đánh: khiên, giáp, giảm sát thương, thế đỡ đều mất
        const dx = o.x - p.x, dz = o.z - p.z, d = Math.hypot(dx, dz) || 1;
        if (d > 1.5 && (dx * fx + dz * fz) / d < cos) continue;
        o.shield = 0; o.armor = 0; o.drUntil = 0; o.shieldBroken = true; if (!o.mob) o.flags &= ~C.F_BLOCK;
      }
      const hits = (coneHit(room, p, p.x, p.z, yaw, K.len, K.arc, K.dmg, K.knock, wk) || []).filter((o) => o.alive && o.kind !== 'boss' && o.kind !== 'tower');
      for (const o of hits) knockUp(room, o, K.up, 7);
      if (hits.length) bcast(room, { t: 'yaup', id: p.id, ids: hits.map((o) => o.id) });
    });
    return true;
  };
  // E Omegaheat Magnetron: giữ phím tích tối đa 5 tầng (p.chgAt, tin 'chg'; bot tích 2–3 tầng) – sát thương ×K.tier[tầng], chùm và vụ nổ to dần; thả ra sau K.charge ms bắn chùm xuyên mọi kẻ địch (K.dmg), rồi nổ K.boomR m (K.dmg2)
  // ở ngay sau kẻ địch xa nhất bị trúng (không trúng ai thì ở cuối chùm)
  sp.omega = function (room, p, K, yaw, second) {
    const t = now(), wk = wkOf(p, second ? '.r' : ''), tg = aimFoe(room, p, yaw, K.len, 0.85, t), top = K.tier.length - 1;
    const lv = p.bot ? 1 + Math.floor(Math.random() * 2) : p.chgAt && t - p.chgAt < 60000 ? Math.min(top, Math.floor((t - p.chgAt + 60) / (K.hold * 1000 / top))) : 0; p.chgAt = 0;
    K = { ...K, dmg: K.dmg * K.tier[lv], dmg2: K.dmg2 * K.tier[lv], w: K.w * (1 + K.tierW * lv), boomR: K.boomR + K.tierR * lv };
    if (tg) yaw = Math.atan2(tg.x - p.x, tg.z - p.z);
    setCd(p, second, K, t); busy(p, t, K.charge + 400); freeCc(p, t, K.charge); p.yaw = yaw; if (p.veh) dismount(room, p);
    bcast(room, { ...spMsg(p, second, yaw), d: K.charge / 1000, lv });
    later(room, K.charge, () => {
      if (!p.alive) return;
      const x = p.x, y = p.y, z = p.z, sx = Math.sin(yaw), sz = Math.cos(yaw), len = S.lineLen(mapOf(room), x, z, yaw, K.len);
      const hits = beamHit(room, p, x, y, z, yaw, len, K.w, K.dmg, K.knock, wk) || [];
      const end = hits.length ? Math.min(len, Math.max(...hits.map((o) => (o.x - x) * sx + (o.z - z) * sz)) + 0.5) : len, ex = x + sx * end, ez = z + sz * end;
      bcast(room, { t: 'kamex', id: p.id, x: r2(x), y: r2(y), z: r2(z), yaw: r2(yaw), len: r2(len), c: K.c, w: r2(K.w), ki: 1 });
      bcast(room, { t: 'spc', id: p.id, k: 'jromega', lv, x: r2(x), y: r2(y), z: r2(z), yaw: r2(yaw), ex: r2(ex), ez: r2(ez) });
      later(room, 260, () => {
        if (!p.alive) return;
        areaHit(room, p, ex, y + 0.9, ez, K.boomR, K.dmg2, K.knock, wk, { flat: 1 });
        bcast(room, { t: 'spc', id: p.id, k: 'jrboom', x: r2(ex), y: r2(y), z: r2(ez), r: K.boomR });
      });
    });
    return true;
  };
  // C Ki Khí Tuyệt Đối: đẩy văng mọi kẻ địch trong K.rad m ra ngoài K.push m, rồi K.dur giây giảm K.red sát thương nhận vào và miễn khống chế
  c.absoluteki = function (room, p, K) {
    const t = now(), ms = K.dur * 1000, wk = wkOf(p, '.c');
    if (p.veh) dismount(room, p);
    busy(p, t, 400); freeCc(p, t, ms);
    p.dr = K.red; p.drUntil = t + ms; p.drTxt = '🛡️ KHÍ TỐI THƯỢNG';
    p.armor = Math.round(p.maxHp * K.pct); p.armorUntil = t + ms; // lớp giáp năng lượng
    bcast(room, { t: 'spc', id: p.id, k: 'jrki', ...pos(p), d: K.dur, r: K.rad, a: p.armor });
    later(room, 120, () => {
      if (!p.alive) return;
      for (const o of areaHit(room, p, p.x, p.y + 0.9, p.z, K.rad, K.dmg, 0, wk, { flat: 1, maxY: p.y + 4 })) {
        if (!o.alive || o.kind === 'boss' || o.kind === 'tower') continue;
        const dx = o.x - p.x, dz = o.z - p.z, d = Math.hypot(dx, dz) || 1;
        pullTo(room, o, o.x + (dx / d) * K.push, o.z + (dz / d) * K.push, 220);
      }
    });
    return true;
  };
  // Jiren tự dịch chuyển: pullTo từ chối người đang bất tử / miễn khống chế nên tạm bỏ hai cờ đó quanh lệnh gọi
  function jirenMove(room, p, x, z, ms = 60) { // Jin-Woo, khỉ khổng lồ… cũng dùng để lướt (ms dài hơn)
    const cc = p.ccImmUntil, god = p.godUntil; p.ccImmUntil = 0; p.godUntil = 0;
    pullTo(room, p, x, z, ms);
    p.ccImmUntil = cc; p.godUntil = god;
  }
  // Z Power Rush: K.n lần dịch chuyển quanh mục tiêu (mỗi K.every ms một đòn K.dmg), rồi gồng K.wind ms và tung cú đấm năng lượng nổ K.boomR m.
  // Không có mục tiêu: đánh vào điểm cách K.fwd m phía trước. Mục tiêu gục giữa chừng thì chuyển sang kẻ gần nhất, không còn thì đánh chỗ cũ
  z.powerrush = function (room, p, K, m) {
    const t = now(), wk = wkOf(p, '.z'), map = mapOf(room), P = aimPoint(room, p, yawOf(p, m), K, t);
    const total = K.n * K.every + K.wind;
    if (p.veh) dismount(room, p);
    p.yaw = P.yaw; busy(p, t, total + 300); freeCc(p, t, total + 100); p.godUntil = Math.max(p.godUntil || 0, t + total + 100);
    let tg = P.tg, cx = P.x, cz = P.z, cy = tg ? tg.y || 0 : p.y, a = P.yaw + Math.PI;
    const track = () => {
      if (tg && !tg.alive) tg = foesAt(room, p, cx, cz, 8)[0] || null;
      if (tg) { cx = tg.x; cz = tg.z; cy = tg.y || 0; }
    };
    const stand = (dist) => {
      const at = { x: cx + Math.sin(a) * dist, z: cz + Math.cos(a) * dist, y: 0 }; S.resolveCircles(map, at, C.PLAYER_R);
      p.yaw = Math.atan2(cx - at.x, cz - at.z); jirenMove(room, p, at.x, at.z); return at;
    };
    bcast(room, { t: 'zsk', id: p.id, k: 'jrstart', ...pos(p), yaw: r2(P.yaw), d: total / 1000 });
    for (let i = 0; i < K.n; i++) later(room, i * K.every, () => {
      if (!p.alive) return;
      track(); a += 2.4; // nhảy sang phía khác của mục tiêu
      const from = pos(p), at = stand(1.4 + (tg ? tg.rad || 0 : 0));
      areaHit(room, p, cx, cy + 0.9, cz, K.rad, K.dmg, 0, wk, { flat: 1, fx: { eff: { stun: K.every + 120 } } });
      bcast(room, { t: 'zsk', id: p.id, k: 'jrhit', i, x: from.x, y: from.y, z: from.z, x2: r2(at.x), z2: r2(at.z), tx: r2(cx), ty: r2(cy), tz: r2(cz), yaw: r2(p.yaw) });
    });
    later(room, K.n * K.every, () => {
      if (!p.alive) return;
      track(); a += 2.4;
      const from = pos(p), at = stand(2.2 + (tg ? tg.rad || 0 : 0));
      bcast(room, { t: 'zsk', id: p.id, k: 'jrwind', x: from.x, y: from.y, z: from.z, x2: r2(at.x), z2: r2(at.z), tx: r2(cx), ty: r2(cy), tz: r2(cz), yaw: r2(p.yaw), d: K.wind / 1000 });
    });
    later(room, total, () => {
      if (!p.alive) return;
      track();
      const hits = areaHit(room, p, cx, cy + 0.9, cz, K.boomR, K.fin, K.knock, wk, { flat: 1 }).filter((o) => o.alive && o.kind !== 'boss' && o.kind !== 'tower');
      for (const o of hits) knockUp(room, o, K.up, 10);
      if (hits.length) bcast(room, { t: 'yaup', id: p.id, ids: hits.map((o) => o.id) });
      bcast(room, { t: 'zsk', id: p.id, k: 'jrfin', x: r2(cx), y: r2(cy), z: r2(cz), yaw: r2(p.yaw), r: K.boomR });
    });
    return true;
  };
  /* ------------------------------------------------------------ Goku SSJ4 */
  // Q Dragon Fist: lao tới (người chơi tự lướt, bot do server dời) tối đa K.dash m; sau K.time ms rồng năng lượng xuyên thẳng K.len m, rộng K.w m
  sp.dragonfist = function (room, p, K, yaw, second) {
    const t = now(), wk = wkOf(p, second ? '.r' : ''), map = mapOf(room), tg = aimFoe(room, p, yaw, K.dash + 3, 0.6, t);
    if (tg) yaw = Math.atan2(tg.x - p.x, tg.z - p.z);
    const x0 = p.x, y0 = p.y, z0 = p.z, sx = Math.sin(yaw), sz = Math.cos(yaw);
    const len = S.lineLen(map, x0, z0, yaw, tg ? Math.max(0, Math.min(K.dash, Math.hypot(tg.x - x0, tg.z - z0) - 1.3)) : K.dash);
    setCd(p, second, K, t); busy(p, t, K.time + 300); freeCc(p, t, K.time + 100); p.yaw = yaw; if (p.veh) dismount(room, p);
    if (p.bot) { p.x = x0 + sx * len; p.z = z0 + sz * len; S.resolveCircles(map, p, C.PLAYER_R); }
    bcast(room, { ...spMsg(p, second, yaw), x: r2(x0), y: r2(y0), z: r2(z0), len: r2(len), reach: K.len, d: K.time / 1000 });
    later(room, K.time, () => { if (p.alive) beamHit(room, p, x0, y0, z0, yaw, K.len, K.w, K.dmg, K.knock, wk); });
    return true;
  };
  // C Saiyan Instinct: K.dur giây né K.dodge đòn, giảm K.red sát thương, miễn khống chế
  c.saiyaninstinct = function (room, p, K) {
    const t = now(), ms = K.dur * 1000;
    freeCc(p, t, ms);
    p.dr = K.red; p.drUntil = t + ms; p.drTxt = '🔥 BẢN NĂNG';
    p.buff = { atk: 0, def: 0, spd: 0, dodgeCh: K.dodge, dur: K.dur }; p.buffUntil = t + ms;
    bcast(room, { t: 'spc', id: p.id, k: 'g4instinct', ...pos(p), d: K.dur });
    return true;
  };
  // Z Khỉ Đột Khổng Lồ: K.dur giây đổi mô hình và bộ chiêu (p.poss.o = 'gokuape'), +K.hp máu tối đa (hpMul → maxHpOf ở server.js), +K.atk tấn công, thân to hơn (K.hitR, K.hitH);
  // sau K.charge ms sóng chấn động K.rad m. Hết giờ mà đang tung dở chiêu thì đợi xong mới trở lại (p.kdBusy); máu hiện tại giữ nguyên tỉ lệ
  const apeOn = (p) => !!(p.poss && p.poss.fm === 'ape' && p.poss.until > now());
  const hpMul = (p) => (p.poss && p.poss.fm === 'ape' ? 1 + S.SPECIALS.gokussj4.z.hp : 1);
  function apeEnd(p, msg) { // p.poss đã xoá
    const old = p.maxHp; p.maxHp = maxHpOf(p); if (p.alive) p.hp = Math.max(1, Math.round(p.hp * p.maxHp / old));
    p.buffUntil = 0; p.powUntil = 0; p.cCd = 0; msg.mh = p.maxHp; msg.hp = Math.ceil(p.hp);
  }
  z.apeform = function (room, p, K) {
    if (apeOn(p)) return false;
    const t = now(), wk = wkOf(p, '.z'), tok = {}, ms = K.dur * 1000;
    if (p.veh) dismount(room, p);
    busy(p, t, K.charge); freeCc(p, t, K.charge + 100); p.slowUntil = 0; p.godUntil = Math.max(p.godUntil || 0, t + K.charge + 100);
    p.poss = { o: 'gokuape', until: t + ms + 3000, tok, fm: 'ape' }; p.kdBusy = 0;
    p.spCd = p.rCd = p.cCd = 0; p.chgAt = 0; p.rad = K.hitR; p.h = K.hitH;
    p.buff = { atk: K.atk, def: 0, spd: 0, dur: K.dur }; p.buffUntil = t + ms;
    const old = p.maxHp; p.maxHp = maxHpOf(p); p.hp += p.maxHp - old;
    bcast(room, { t: 'poss', id: p.id, o: 'gokuape', prof: { ...p.profile, outfit: 'gokuape' }, tg: 0, d: K.dur, fm: 'ape', hp: Math.ceil(p.hp), mh: p.maxHp, atk: K.atk });
    bcast(room, { t: 'zsk', id: p.id, k: 'apeform', ...pos(p), d: K.charge / 1000, r: K.rad });
    later(room, K.charge, () => { if (p.alive) kdUp(room, p, areaHit(room, p, p.x, p.y + 0.9, p.z, K.rad, K.dmg, K.knock, wk, { flat: 1 }), K.up, 9); });
    const end = () => { if (!p.poss || p.poss.tok !== tok) return; const w = (p.kdBusy || 0) - now(); if (w > 0) { later(room, w + 30, end); return; } endPossess(room, p); };
    later(room, ms, end);
    return true;
  };
  // Khỉ Q: há miệng tụ K.charge ms rồi phun chưởng dài K.len m theo hướng đang nhìn, K.n đợt mỗi K.every ms, đợt cuối K.fin + hất văng
  sp.apebeam = function (room, p, K, yaw, second) {
    const t = now(), wk = wkOf(p, second ? '.r' : ''), total = K.charge + K.n * K.every;
    setCd(p, second, K, t); busy(p, t, total + 150); freeCc(p, t, total); p.kdBusy = t + total + 100; p.yaw = yaw;
    bcast(room, { ...spMsg(p, second, yaw), c: K.charge / 1000, dur: K.n * K.every / 1000 });
    for (let i = 0; i < K.n; i++) later(room, K.charge + i * K.every, () => {
      if (!p.alive || !apeOn(p)) return;
      const last = i === K.n - 1; beamHit(room, p, p.x, p.y, p.z, p.yaw, S.lineLen(mapOf(room), p.x, p.z, p.yaw, K.len), K.w, last ? K.fin : K.dmg, last ? K.finKnock : K.knock, wk);
    });
    return true;
  };
  // Khỉ E: nhảy vút tới kẻ địch gần tâm ngắm trong K.time ms (đáp cách nó 1,5 m) rồi đấm sập đất K.rad m: choáng + hất tung
  sp.apeslam = function (room, p, K, yaw, second) {
    const t = now(), wk = wkOf(p, second ? '.r' : ''), P = aimPoint(room, p, yaw, K, t), d0 = Math.hypot(P.x - p.x, P.z - p.z), len = S.lineLen(mapOf(room), p.x, p.z, P.yaw, Math.max(0, d0 - (P.tg ? 1.5 + (P.tg.rad || 0) : 0)));
    const x2 = p.x + Math.sin(P.yaw) * len, z2 = p.z + Math.cos(P.yaw) * len;
    setCd(p, second, K, t); busy(p, t, K.time + 450); freeCc(p, t, K.time + 300); p.kdBusy = t + K.time + 450; p.yaw = P.yaw;
    bcast(room, { ...spMsg(p, second, P.yaw), x2: r2(x2), z2: r2(z2), d: K.time / 1000, rad: K.rad });
    jirenMove(room, p, x2, z2, K.time);
    later(room, K.time, () => {
      if (!p.alive) return;
      const hits = areaHit(room, p, x2 + Math.sin(P.yaw) * 1.5, p.y + 0.9, z2 + Math.cos(P.yaw) * 1.5, K.rad, K.dmg, K.knock, wk, { flat: 1, fx: { eff: { stun: K.stun } } });
      for (const o of hits) stunMob(o, K.stun, now());
      kdUp(room, p, hits, K.up, 11);
    });
    return true;
  };
  // Khỉ C: gầm – K.dur giây +K.atk tấn công, giảm K.red sát thương nhận, miễn khống chế
  c.aperoar = function (room, p, K) {
    const t = now(), ms = K.dur * 1000;
    freeCc(p, t, ms); p.slowUntil = 0; p.pow = K.atk; p.powUntil = t + ms; p.dr = K.red; p.drUntil = t + ms; p.drTxt = '🦍 CUỒNG NỘ';
    bcast(room, { t: 'spc', id: p.id, k: 'aperoar', ...pos(p), d: K.dur, r: K.rad });
    return true;
  };
  /* ------------------------------------------------------------ Obrakhan – Chúa Tể Thiên Thạch (nhân vật nguyên bản) */
  const coreOn = (p) => !!(p.poss && p.poss.fm === 'core' && p.poss.until > now());
  // Q Thiên Thạch Trảm: gồng K.charge ms rồi chém ngang, sóng kiếm rộng 2×K.w m bay K.len m trong K.ms ms, xuyên + hất văng
  sp.obwave = function (room, p, K, yaw, second) {
    const t = now(), wk = wkOf(p, second ? '.r' : ''), tg = aimFoe(room, p, yaw, K.len, 0.85, t);
    if (tg) yaw = Math.atan2(tg.x - p.x, tg.z - p.z);
    const x0 = p.x, y0 = p.y, z0 = p.z, len = S.lineLen(mapOf(room), x0, z0, yaw, K.len);
    setCd(p, second, K, t); busy(p, t, K.charge + 300); p.yaw = yaw; if (p.veh) dismount(room, p);
    bcast(room, { ...spMsg(p, second, yaw), d: K.charge / 1000, len: r2(len), ms: K.ms / 1000 });
    later(room, K.charge, () => { if (p.alive) travel(room, p, x0, y0, z0, yaw, len, K.w, K.ms, (o, ax, az) => damage(room, p, o, K.dmg, ax, az, K.knock, wk)); });
    return true;
  };
  // E Hành Quyết: lao tới mục tiêu (người chơi tự lướt, bot do server dời) trong K.time ms, K.n nhát chém mỗi K.every ms (giữ khựng), gồng K.wind ms rồi bổ đao K.finRad m
  sp.obexec = function (room, p, K, yaw, second) {
    const t = now(), wk = wkOf(p, second ? '.r' : ''), map = mapOf(room), tg = aimFoe(room, p, yaw, K.len + 2, 0.7, t);
    if (tg) yaw = Math.atan2(tg.x - p.x, tg.z - p.z);
    const x0 = p.x, y0 = p.y, z0 = p.z, sx = Math.sin(yaw), sz = Math.cos(yaw);
    const len = S.lineLen(map, x0, z0, yaw, tg ? Math.max(0, Math.min(K.len, Math.hypot(tg.x - x0, tg.z - z0) - 1.5 - (tg.rad || C.PLAYER_R))) : K.len);
    const ex = x0 + sx * len, ez = z0 + sz * len, cx = ex + sx * K.reach, cz = ez + sz * K.reach, chop = K.time + K.n * K.every + K.wind;
    setCd(p, second, K, t); busy(p, t, chop + 250); freeCc(p, t, chop + 100); p.yaw = yaw; if (p.veh) dismount(room, p);
    if (p.bot) { p.x = ex; p.z = ez; S.resolveCircles(map, p, C.PLAYER_R); }
    bcast(room, { ...spMsg(p, second, yaw), x: r2(x0), y: r2(y0), z: r2(z0), len: r2(len), d: K.time / 1000 });
    for (let i = 0; i < K.n; i++) later(room, K.time + i * K.every, () => {
      if (!p.alive) return;
      const hold = (i === K.n - 1 ? K.wind : K.every) + 130;
      for (const o of areaHit(room, p, cx, y0 + 0.9, cz, K.rad, K.dmg, 0, wk, { flat: 1, fx: { eff: { stun: hold } } })) stunMob(o, hold, now());
    });
    later(room, chop, () => {
      if (!p.alive) return;
      const hits = areaHit(room, p, cx, y0 + 0.9, cz, K.finRad, K.fin, K.knock, wk, { flat: 1, fx: { eff: { stun: K.stun } } });
      for (const o of hits) stunMob(o, K.stun, now());
      kdUp(room, p, hits, K.up, 9);
    });
    return true;
  };
  // C Thế Thủ Titan: K.win ms chặn hẳn mọi đòn (preDamage → obBlock). Đỡ được đòn đầu tiên hoặc hết giờ thì chém phản công hình quạt K.len m
  c.obguard = function (room, p, K, m) {
    const t = now(), G = p.obGuard = { until: t + K.win, K, wk: wkOf(p, '.c') };
    p.yaw = yawOf(p, m); if (p.veh) dismount(room, p);
    busy(p, t, K.win + K.wind + 200); freeCc(p, t, K.win + K.wind);
    bcast(room, { t: 'spc', id: p.id, k: 'obguard', ...pos(p), yaw: r2(p.yaw), d: K.win / 1000 });
    later(room, K.win, () => { if (p.alive && p.obGuard === G && !G.hit) obCounter(room, p, G, null); });
    return true;
  };
  function obBlock(room, att, p, wk) {
    const G = p.obGuard; bcast(room, hitMsg(att, p, wk, '🛡️ ĐỠ'));
    if (G.hit) return;
    G.hit = 1; G.until = now() + G.K.wind; // giữ thế đỡ tới lúc chém trả
    obCounter(room, p, G, att);
  }
  function obCounter(room, p, G, att) {
    const K = G.K, t = now(); if (att && Math.hypot(att.x - p.x, att.z - p.z) > 0.3) p.yaw = Math.atan2(att.x - p.x, att.z - p.z);
    const yaw = p.yaw; p.nextAtk = t + K.wind + 200;
    bcast(room, { t: 'spc', id: p.id, k: 'obcounter', ...pos(p), yaw: r2(yaw), d: K.wind / 1000, hit: att ? 1 : 0 });
    later(room, K.wind, () => {
      if (p.obGuard === G) p.obGuard = null;
      if (p.alive) kdUp(room, p, coneHit(room, p, p.x, p.z, yaw, K.len, K.arc, att ? K.fin : K.dmg, K.knock, G.wk), K.up, 10);
    });
  }
  // Z Thức Tỉnh Lõi Sao: K.throwAt ms ném đại đao bay K.len m, K.charge ms thì hoá dạng Lõi Sao (p.poss.o = 'obrakhancore'): +K.atk tấn công, +K.def phòng thủ, đổi bộ chiêu.
  // Không giới hạn thời gian (K.dur chỉ là mức trần kỹ thuật); bấm Z lần nữa (zPre) hoặc bị hạ thì trở lại, lúc đó Z mới tính hồi chiêu
  z.obcore = function (room, p, K, m) {
    if (coreOn(p)) return false;
    const t = now(), wk = wkOf(p, '.z'), yaw = yawOf(p, m), x0 = p.x, y0 = p.y, z0 = p.z, len = S.lineLen(mapOf(room), x0, z0, yaw, K.len);
    if (p.veh) dismount(room, p);
    p.obGuard = null; p.yaw = yaw; busy(p, t, K.charge + 150); freeCc(p, t, K.charge + 100); p.slowUntil = 0; p.godUntil = Math.max(p.godUntil || 0, t + K.charge + 100);
    bcast(room, { t: 'zsk', id: p.id, k: 'obthrow', ...pos(p), yaw: r2(yaw), len: r2(len), at: K.throwAt / 1000, ms: K.ms / 1000, d: K.charge / 1000 });
    later(room, K.throwAt, () => { if (p.alive) travel(room, p, x0, y0, z0, yaw, len, K.w, K.ms, (o, ax, az) => damage(room, p, o, K.tdmg, ax, az, K.knock, wk)); });
    later(room, K.charge, () => {
      if (!p.alive || p.poss) return;
      const T = now(), ms = K.dur * 1000;
      p.poss = { o: 'obrakhancore', until: T + ms, tok: {}, fm: 'core', from: T + 500 }; p.kdBusy = 0; p.spCd = p.rCd = p.cCd = 0;
      p.buff = { atk: K.atk, def: K.def, spd: 0, dur: K.dur }; p.buffUntil = T + ms;
      bcast(room, { t: 'poss', id: p.id, o: 'obrakhancore', prof: { ...p.profile, outfit: 'obrakhancore' }, tg: 0, d: K.dur, fm: 'core', atk: K.atk });
      bcast(room, { t: 'zsk', id: p.id, k: 'obawake', ...pos(p), r: K.rad });
      kdUp(room, p, areaHit(room, p, p.x, p.y + 0.9, p.z, K.rad, K.dmg, K.knock, wk, { flat: 1 }), K.up, 9);
    });
    return true;
  };
  function coreEnd(room, p, msg) { // p.poss đã xoá
    p.buffUntil = 0; p.spCd = p.rCd = p.cCd = 0; msg.zc = room.demo ? 1.2 : S.SPECIALS.obrakhan.z.cd; p.zCd = now() + msg.zc * 1000;
  }
  // Lõi Sao Q: gồng K.charge ms rồi đấm xuống đất, nổ K.rad m quanh người
  sp.obquake = function (room, p, K, yaw, second) {
    const t = now(), wk = wkOf(p, second ? '.r' : '');
    setCd(p, second, K, t); busy(p, t, K.charge + 350); freeCc(p, t, K.charge + 200); p.kdBusy = t + K.charge + 200; p.yaw = yaw; if (p.veh) dismount(room, p);
    bcast(room, { ...spMsg(p, second, yaw), d: K.charge / 1000, rad: K.rad });
    later(room, K.charge, () => {
      if (!p.alive || !coreOn(p)) return;
      const hits = areaHit(room, p, p.x, p.y + 0.9, p.z, K.rad, K.dmg, K.knock, wk, { flat: 1, fx: { eff: { stun: K.stun } } });
      for (const o of hits) stunMob(o, K.stun, now());
      kdUp(room, p, hits, K.up, 11);
    });
    return true;
  };
  // Lõi Sao E: mở cổng không gian tại kẻ địch gần tâm ngắm; K.n nhịp hút mọi kẻ địch trong K.rad m về tâm (K.tick + khựng), sau K.delay ms nghiền ép K.finRad m
  sp.obrift = function (room, p, K, yaw, second) {
    const t = now(), wk = wkOf(p, second ? '.r' : ''), P = aimPoint(room, p, yaw, K, t);
    setCd(p, second, K, t); busy(p, t, 600); p.kdBusy = t + 600; p.yaw = P.yaw; if (p.veh) dismount(room, p);
    bcast(room, { ...spMsg(p, second, P.yaw), tx: r2(P.x), tz: r2(P.z), d: K.delay / 1000, rad: K.rad });
    for (let i = 0; i < K.n; i++) later(room, 200 + i * K.every, () => {
      if (!p.alive) return;
      for (const o of foesAt(room, p, P.x, P.z, K.rad)) {
        damage(room, p, o, K.tick, 0, 0, 0, wk, { eff: { slow: K.every + 250, slowK: 0.35 } });
        if (o.alive && o.kind !== 'boss' && Math.hypot(o.x - P.x, o.z - P.z) > 1) drag(room, o, P.x + (o.x - P.x) * (i ? 0.08 : 0.3), P.z + (o.z - P.z) * (i ? 0.08 : 0.3), K.every - 20);
      }
    });
    later(room, K.delay, () => { if (p.alive) kdUp(room, p, areaHit(room, p, P.x, p.y + 0.9, P.z, K.finRad, K.fin, K.knock, wk, { flat: 1, maxY: 6 }), K.up, 9); });
    return true;
  };
  // Lõi Sao C: gồng K.charge ms (không thể bị ngắt), sóng hủy diệt lan từ người ra K.rad m trong K.ms ms: quét tới đâu trúng tới đó, mỗi kẻ địch một lần
  c.obdoom = function (room, p, K, m) {
    const t = now(), wk = wkOf(p, '.c'), steps = Math.ceil(K.ms / 60), once = new Set();
    p.yaw = yawOf(p, m); if (p.veh) dismount(room, p);
    busy(p, t, K.charge + 300); freeCc(p, t, K.charge + 200); p.kdBusy = t + K.charge + 200;
    bcast(room, { t: 'spc', id: p.id, k: 'obdoom', ...pos(p), yaw: r2(p.yaw), d: K.charge / 1000, r: K.rad, ms: K.ms / 1000 });
    later(room, K.charge, () => {
      if (!p.alive || !coreOn(p)) return;
      const x0 = p.x, z0 = p.z;
      for (let i = 1; i <= steps; i++) later(room, i * 60, () => {
        const hits = foesAt(room, p, x0, z0, K.rad * i / steps).filter((o) => !once.has(o.id));
        for (const o of hits) { once.add(o.id); const dx = o.x - x0, dz = o.z - z0, d = Math.hypot(dx, dz) || 1; damage(room, p, o, K.dmg, dx / d, dz / d, K.knock, wk); }
        kdUp(room, p, hits, K.up, 10);
      });
    });
    return true;
  };
  /* ------------------------------------------------------------ Tần Thủy Hoàng: E Đế Vương Chi Nộ · C Hoàng Đế Chi Thuẫn */
  // C: K.dur giây khí phòng ngự bao quanh thân; preDamage hấp thụ K.absorb sát thương và phản chấn kẻ đánh
  c.qinshield = function (room, p, K) {
    const t = now(); p.qinShield = { until: t + K.dur * 1000, K, last: 0 };
    bcast(room, { t: 'spc', id: p.id, k: 'qinshield', ...pos(p), yaw: r2(p.yaw), d: K.dur });
    return true;
  };
  // phản chấn: sóng 'parry' cho client, chưởng phản công kẻ đánh sau 90 ms
  function qinReflect(room, p, att, wk, K) {
    const t = now(), yaw = Math.atan2(att.x - p.x, att.z - p.z), d = Math.hypot(att.x - p.x, att.z - p.z);
    bcast(room, hitMsg(att, p, wk, '🛡️ PHẢN CHẤN'));
    bcast(room, { t: 'qin', k: 'parry', id: p.id, x: r2(p.x), y: r2(p.y), z: r2(p.z), tx: r2(att.x), ty: r2(att.y || 0), tz: r2(att.z), yaw: r2(yaw), far: d > K.rad ? 1 : 0 });
    later(room, 90, () => { if (p.alive && att.alive) damage(room, p, att, K.ctr, Math.sin(yaw), Math.cos(yaw), K.knock, wk, { refl: 1, eff: K.eff }); });
  }

  /* ------------------------------------------------------------ Aki Hayakawa – Thợ Săn Quỷ · Quỷ Súng */
  const gunOn = (p) => !!(p.poss && p.poss.fm === 'gun' && p.poss.until > now());
  // Z Gun Fiend: gồng K.charge ms rồi bị Quỷ Súng chiếm lấy (p.poss.o = 'akigun'): +K.atk tấn công, +K.def phòng thủ, đổi bộ chiêu, thân to hơn (K.hitR, K.hitH); nổ K.rad m lúc biến hình.
  // Không giới hạn thời gian (K.dur chỉ là mức trần kỹ thuật); bấm Z lần nữa (zPre) thì trở về, lúc đó Z mới tính hồi chiêu
  z.akigun = function (room, p, K, m) {
    if (gunOn(p)) return false;
    const t = now(), wk = wkOf(p, '.z');
    if (p.veh) dismount(room, p);
    busy(p, t, K.charge + 150); freeCc(p, t, K.charge + 100); p.slowUntil = 0; p.godUntil = Math.max(p.godUntil || 0, t + K.charge + 100);
    later(room, K.charge, () => {
      if (!p.alive || p.poss) return;
      const T = now(), ms = K.dur * 1000;
      p.poss = { o: 'akigun', until: T + ms, tok: {}, fm: 'gun', from: T + 500 }; p.kdBusy = 0; p.spCd = p.rCd = p.cCd = 0; p.rad = K.hitR; p.h = K.hitH;
      p.buff = { atk: K.atk, def: K.def, spd: 0, dur: K.dur }; p.buffUntil = T + ms;
      bcast(room, { t: 'poss', id: p.id, o: 'akigun', prof: { ...p.profile, outfit: 'akigun' }, tg: 0, d: K.dur, fm: 'gun', atk: K.atk });
      kdUp(room, p, areaHit(room, p, p.x, p.y + 0.9, p.z, K.rad, K.dmg, K.knock, wk, { flat: 1 }), K.up, 9);
    });
    return true;
  };
  function gunEnd(room, p, msg) { // p.poss đã xoá
    p.buffUntil = 0; p.spCd = p.rCd = p.cCd = 0; msg.zc = room.demo ? 1.2 : S.SPECIALS.aki.z.cd; p.zCd = now() + msg.zc * 1000;
  }
  // Aki E Curse Nail: tra kiếm lướt tới mục tiêu trong K.dash ms (server dời cả người chơi lẫn bot, dừng cách K.reach m, không xuyên tường), rút kiếm K.draw ms
  // rồi đâm K.n nhát mỗi K.every ms (K.dmg + khựng K.stun ms, trúng cả kẻ địch trong K.rad m quanh mục tiêu); nhát cuối K.fin + đẩy lùi + chảy máu
  sp.akirush = function (room, p, K, yaw, second, m) {
    const t = now(), wk = wkOf(p, second ? '.r' : '');
    let tg = m && m.tg ? targets(room).find((o) => o.id === +m.tg && o.alive && !friendly(p, o)) : null;
    if (!tg) tg = aimFoe(room, p, yaw, K.range, 0.4, t) || (p.bot ? foesNear(room, p, K.range, t)[0] : null);
    if (!tg || Math.hypot(tg.x - p.x, tg.z - p.z) > K.range + (tg.rad || 0) + 3) return false; // không có mục tiêu: không mất lượt
    if (p.veh) dismount(room, p);
    const from = pos(p), a = Math.atan2(tg.x - p.x, tg.z - p.z), far = Math.max(0, Math.hypot(tg.x - p.x, tg.z - p.z) - K.reach - (tg.rad || C.PLAYER_R)), go = S.lineLen(mapOf(room), p.x, p.z, a, far);
    const x2 = p.x + Math.sin(a) * go, z2 = p.z + Math.cos(a) * go, at = K.dash + K.draw, end = at + (K.n - 1) * K.every;
    setCd(p, second, K, t); busy(p, t, end + 250); freeCc(p, t, end + 100); p.yaw = a;
    jirenMove(room, p, x2, z2, K.dash);
    bcast(room, { ...spMsg(p, second, a), ...from, x2: r2(x2), z2: r2(z2), tg: tg.id });
    for (let i = 0; i < K.n; i++) later(room, at + i * K.every, () => {
      if (!p.alive) return;
      const last = i === K.n - 1, close = tg.alive && Math.hypot(tg.x - p.x, tg.z - p.z) < K.reach + 2.5 + (tg.rad || 0); if (close) p.yaw = Math.atan2(tg.x - p.x, tg.z - p.z);
      const sx = Math.sin(p.yaw), sz = Math.cos(p.yaw), cx = close ? tg.x : p.x + sx * K.reach, cz = close ? tg.z : p.z + sz * K.reach;
      for (const o of foesAt(room, p, cx, cz, K.rad)) {
        if (Math.abs((o.y || 0) - p.y) > 3.5) continue;
        damage(room, p, o, last ? K.fin : K.dmg, sx, sz, last ? K.knock : 0, wk, { eff: last ? K.eff : { stun: K.stun } });
        if (!last) stunMob(o, K.stun, now());
      }
    });
    return true;
  };
  // Quỷ Súng E: gọi tên lửa trên vai, tích tụ hoả lực K.charge ms (đứng yên, miễn khống chế) rồi phóng vào kẻ địch gần tâm ngắm (không có thì cách K.fwd m phía trước).
  // Tên lửa bay vòng cầu theo mục tiêu, hết K.lock quãng bay thì chốt chỗ rơi (tin 'gmlock', né được); nổ K.rad m, hất tung
  sp.gunmissile = function (room, p, K, yaw, second) {
    const t = now(), wk = wkOf(p, second ? '.r' : ''), P = aimPoint(room, p, yaw, K, t);
    if (p.veh) dismount(room, p);
    setCd(p, second, K, t); busy(p, t, K.charge + 250); freeCc(p, t, K.charge + 200); p.kdBusy = t + K.charge + 100; p.yaw = P.yaw;
    bcast(room, { ...spMsg(p, second, P.yaw), tg: P.tg ? P.tg.id : 0, tx: r2(P.x), tz: r2(P.z) });
    later(room, K.charge, () => {
      if (!p.alive || !gunOn(p)) { bcast(room, { t: 'spc', id: p.id, k: 'gmoff' }); return; }
      let x = P.x, z = P.z, y = 0; const track = () => { if (P.tg && P.tg.alive) { x = P.tg.x; z = P.tg.z; y = P.tg.y || 0; } else y = S.groundAt(mapOf(room), x, z, p.y + 2); };
      track();
      const fly = Math.max(K.flyMin, Math.min(K.flyMax, Math.hypot(x - p.x, z - p.z) / K.speed * 1000));
      bcast(room, { t: 'spc', id: p.id, k: 'gmfire', tg: P.tg ? P.tg.id : 0, tx: r2(x), ty: r2(y), tz: r2(z), d: r2(fly / 1000) });
      later(room, fly * K.lock, () => { track(); bcast(room, { t: 'spc', id: p.id, k: 'gmlock', tx: r2(x), ty: r2(y), tz: r2(z) }); });
      later(room, fly, () => {
        bcast(room, { t: 'spc', id: p.id, k: 'gmboom', tx: r2(x), ty: r2(y), tz: r2(z) });
        kdUp(room, p, areaHit(room, p, x, y + 0.9, z, K.rad, K.dmg, K.knock, wk, { flat: 1, fx: { eff: K.eff } }), K.up, 10);
      });
    });
    return true;
  };
  // Quỷ Súng C Gunfire Barrage: sau K.delay ms xoay người xả đạn K.dur giây, mỗi K.every ms trúng mọi kẻ địch trong K.rad m quanh mình (vùng đạn đi theo người, miễn khống chế, vẫn di chuyển được)
  c.gunbarrage = function (room, p, K) {
    const t = now(), wk = wkOf(p, '.c'), total = K.delay + K.dur * 1000, n = Math.round(K.dur * 1000 / K.every), tok = p.poss;
    busy(p, t, total + 100); freeCc(p, t, total); p.kdBusy = t + total + 100;
    bcast(room, { t: 'spc', id: p.id, k: 'gunbarrage', ...pos(p), w: K.delay / 1000, d: K.dur });
    for (let i = 0; i < n; i++) later(room, K.delay + i * K.every, () => { if (p.alive && p.poss === tok) areaHit(room, p, p.x, p.y + 0.9, p.z, K.rad, K.dmg, K.knock, wk, { flat: 1, exact: 1 }); });
    return true;
  };
  /* ------------------------------------------------------------ Sanji (bộ chiêu mới) */
  // Q Collier Strike: biến mất, hiện ra ngay trước mặt kẻ địch (người chơi tự dịch chuyển ở client và gửi x2/z2, bot do server dời); sau K.at ms đá phát đầu,
  // rồi K.n phát liên hoàn (phát đầu cách K.gap ms, sau đó mỗi K.every ms; K.dmg2 + khựng), phát cuối K.fin + đá văng xa + hất tung. Trúng cả kẻ địch trong K.rad m quanh mục tiêu
  sp.collier = function (room, p, K, yaw, second, m) {
    const t = now(), wk = wkOf(p, second ? '.r' : ''), lim = mapOf(room).half - 1, cl = (v) => Math.max(-lim, Math.min(lim, v));
    let tg = m && m.tg ? targets(room).find((o) => o.id === +m.tg && o.alive && !friendly(p, o)) : null;
    if (!tg) tg = aimFoe(room, p, yaw, K.range, 0.4, t) || (p.bot ? foesNear(room, p, K.range, t)[0] : null);
    if (!tg || Math.hypot(tg.x - p.x, tg.z - p.z) > K.range + (tg.rad || 0) + 3) return false; // không có mục tiêu: không mất lượt
    if (p.veh) dismount(room, p);
    const ox = p.x, oy = p.y, oz = p.z, d0 = Math.hypot(tg.x - ox, tg.z - oz) || 1, fd = 1.2 + (tg.rad || C.PLAYER_R);
    let nx = +(m && m.x2), nz = +(m && m.z2);
    if (p.bot || !Number.isFinite(nx) || !Number.isFinite(nz) || Math.hypot(nx - tg.x, nz - tg.z) > 4 + (tg.rad || 0)) { nx = tg.x - (tg.x - ox) / d0 * fd; nz = tg.z - (tg.z - oz) / d0 * fd; }
    p.x = nx = cl(nx); p.z = nz = cl(nz); p.yaw = Math.atan2(tg.x - nx, tg.z - nz);
    p.godUntil = Math.max(p.godUntil || 0, t + K.god);
    const fin = K.at + K.gap + (K.n - 1) * K.every;
    setCd(p, second, K, t); busy(p, t, fin + 200); freeCc(p, t, fin + 100);
    bcast(room, { ...spMsg(p, second, p.yaw), x: r2(ox), y: r2(oy), z: r2(oz), x2: r2(nx), z2: r2(nz), tg: tg.id });
    const hit = (dmg, last) => {
      if (!p.alive) return;
      const near = Math.hypot(tg.x - p.x, tg.z - p.z) < 5 + (tg.rad || 0); if (near) p.yaw = Math.atan2(tg.x - p.x, tg.z - p.z);
      const sx = Math.sin(p.yaw), sz = Math.cos(p.yaw), cx = near ? tg.x : p.x + sx * 1.2, cz = near ? tg.z : p.z + sz * 1.2, ids = [];
      for (const o of foesAt(room, p, cx, cz, K.rad)) {
        if (Math.abs((o.y || 0) - p.y) > 3.5) continue;
        damage(room, p, o, dmg, sx, sz, last ? K.knock : 0, wk, { eff: last ? K.eff : { stun: K.stun } });
        if (!last) stunMob(o, K.stun, now());
        else if (o.alive && o.kind !== 'boss' && knockUp(room, o, K.up, 9)) ids.push(o.id);
      }
      if (ids.length) bcast(room, { t: 'yaup', id: p.id, ids });
    };
    later(room, K.at, () => hit(K.dmg));
    for (let i = 0; i < K.n; i++) later(room, K.at + K.gap + i * K.every, () => hit(i === K.n - 1 ? K.fin : K.dmg2, i === K.n - 1));
    return true;
  };
  // E Party Table Kick Course: chống tay lộn ngược K.charge ms rồi xoay đá K.n vòng (mỗi K.every ms, K.dmg + làm chậm, K.rad m quanh người, miễn khống chế);
  // cú đá cuối K.fin + hất văng + hất tung
  sp.partytable = function (room, p, K, yaw, second) {
    const t = now(), wk = wkOf(p, second ? '.r' : ''), total = K.charge + K.n * K.every;
    setCd(p, second, K, t); busy(p, t, total + 250); freeCc(p, t, total + 100); p.yaw = yaw; if (p.veh) dismount(room, p);
    bcast(room, { ...spMsg(p, second, yaw), d: K.charge / 1000, n: K.n, ev: K.every / 1000 });
    for (let i = 0; i < K.n; i++) later(room, K.charge + i * K.every, () => { if (p.alive) areaHit(room, p, p.x, p.y + 0.9, p.z, K.rad, K.dmg, 0, wk, { flat: 1, maxY: p.y + 4, fx: slowFx(K) }); });
    later(room, total, () => {
      if (!p.alive) return;
      const hs = areaHit(room, p, p.x, p.y + 0.9, p.z, K.rad, K.fin, K.knock, wk, { flat: 1, maxY: p.y + 4, fx: { eff: K.eff } }).filter((o) => o.alive && o.kind !== 'boss' && o.kind !== 'tower');
      for (const o of hs) knockUp(room, o, K.up, 12);
      if (hs.length) bcast(room, { t: 'yaup', id: p.id, ids: hs.map((o) => o.id) });
    });
    return true;
  };
  // C Sky Walk: đạp không khí bay lên (client tự bật), K.charges lượt liên tiếp (cách nhau K.gap ms) rồi mới hồi chiêu; mỗi lượt làm mới K.dur giây lửa xanh:
  // né K.dodge (buff.dodgeCh), giảm K.red sát thương, +K.spd tốc chạy
  c.skywalk = function (room, p, K) {
    const t = now(), ms = K.dur * 1000;
    if (t < (p.cGap || 0) - 100 || p.stunUntil > t || p.freezeUntil > t || p.rootUntil > t) return false;
    if (!(p.cCh > 0)) p.cCh = K.charges;
    p.cCh--; p.cGap = t + K.gap; p.invisUntil = 0; if (p.veh) dismount(room, p);
    if (p.cCh <= 0) p.cCd = t + (room.demo ? 1200 : K.cd * 1000);
    setHaste(room, p, { spd: K.spd, dur: K.dur }); // đặt p.buff (tốc chạy) – thêm tỉ lệ né vào cùng buff đó
    p.buff.dodgeCh = K.dodge;
    p.dr = K.red; p.drUntil = t + ms; p.drTxt = '👣 NGUYỆT BỘ';
    bcast(room, { t: 'spc', id: p.id, k: 'skywalk', ...pos(p), d: K.dur, n: p.cCh });
    return true;
  };
  // Z Hell Memories: gồng K.charge ms, rồi K.n cú đá (mỗi K.every ms dịch chuyển sang phía khác mục tiêu, K.dmg + khựng), gồng K.wind ms vọt lên,
  // cú đá khổng lồ nổ K.boomR m (K.fin, hất tung) và biển lửa K.fieldR m trong K.field ms (mỗi K.fieldEvery ms K.fieldDmg + bỏng)
  z.hellmemories = function (room, p, K, m) {
    const t = now(), wk = wkOf(p, '.z'), map = mapOf(room), P = aimPoint(room, p, yawOf(p, m), K, t);
    const rush = K.charge + K.n * K.every, total = rush + K.wind;
    if (p.veh) dismount(room, p);
    p.yaw = P.yaw; busy(p, t, total + 300); freeCc(p, t, total + 100); p.godUntil = Math.max(p.godUntil || 0, t + total + 100);
    let tg = P.tg, cx = P.x, cz = P.z, cy = tg ? tg.y || 0 : p.y, a = P.yaw + Math.PI;
    const track = () => { if (tg && !tg.alive) tg = foesAt(room, p, cx, cz, 8)[0] || null; if (tg) { cx = tg.x; cz = tg.z; cy = tg.y || 0; } };
    const stand = (dist) => { const at = { x: cx + Math.sin(a) * dist, z: cz + Math.cos(a) * dist, y: 0 }; S.resolveCircles(map, at, C.PLAYER_R); p.yaw = Math.atan2(cx - at.x, cz - at.z); jirenMove(room, p, at.x, at.z); return at; };
    bcast(room, { t: 'zsk', id: p.id, k: 'sjstart', ...pos(p), yaw: r2(P.yaw), d: K.charge / 1000, tot: total / 1000 });
    for (let i = 0; i < K.n; i++) later(room, K.charge + i * K.every, () => {
      if (!p.alive) return;
      track(); a += 2.3;
      const from = pos(p), at = stand(1.3 + (tg ? tg.rad || 0 : 0));
      areaHit(room, p, cx, cy + 0.9, cz, K.rad, K.dmg, 0, wk, { flat: 1, fx: { eff: { stun: K.every + 120 } } });
      bcast(room, { t: 'zsk', id: p.id, k: 'sjhit', i, x: from.x, y: from.y, z: from.z, x2: r2(at.x), z2: r2(at.z), tx: r2(cx), ty: r2(cy), tz: r2(cz), yaw: r2(p.yaw) });
    });
    later(room, rush, () => { if (!p.alive) return; track(); bcast(room, { t: 'zsk', id: p.id, k: 'sjwind', ...pos(p), tx: r2(cx), ty: r2(cy), tz: r2(cz), yaw: r2(p.yaw), d: K.wind / 1000 }); });
    later(room, total, () => {
      if (!p.alive) return;
      track(); const fx0 = cx, fz0 = cz;
      const hs = areaHit(room, p, fx0, cy + 0.9, fz0, K.boomR, K.fin, K.knock, wk, { flat: 1, fx: { eff: { bleed: 3000 } } }).filter((o) => o.alive && o.kind !== 'boss' && o.kind !== 'tower');
      for (const o of hs) knockUp(room, o, K.up, 12);
      if (hs.length) bcast(room, { t: 'yaup', id: p.id, ids: hs.map((o) => o.id) });
      bcast(room, { t: 'zsk', id: p.id, k: 'sjfin', x: r2(fx0), y: r2(cy), z: r2(fz0), yaw: r2(p.yaw), r: K.boomR, fr: K.fieldR, fd: K.field / 1000 });
      for (let at = K.fieldEvery; at <= K.field; at += K.fieldEvery) later(room, at, () => { areaHit(room, p, fx0, cy + 0.9, fz0, K.fieldR, K.fieldDmg, 0, wk, { flat: 1, maxY: cy + 3, fx: { eff: { bleed: 1500 } } }); });
    });
    return true;
  };
  /* ------------------------------------------------------------ Luffy */
  // Q Dawn Rocket: kéo tay ra sau K.charge ms (đứng yên), phóng nắm đấm khổng lồ thẳng K.len m (rộng 2×K.w m, bay K.ms ms): K.dmg + đẩy lùi mạnh
  sp.dawnrocket = function (room, p, K, yaw, second) {
    const t = now(), wk = wkOf(p, second ? '.r' : ''), tg = aimFoe(room, p, yaw, K.len, 0.85, t);
    if (tg) yaw = Math.atan2(tg.x - p.x, tg.z - p.z);
    const x0 = p.x, y0 = p.y, z0 = p.z, len = S.lineLen(mapOf(room), x0, z0, yaw, K.len);
    setCd(p, second, K, t); busy(p, t, K.charge + K.ms + 150); p.yaw = yaw; if (p.veh) dismount(room, p);
    bcast(room, { ...spMsg(p, second, yaw), d: K.charge / 1000, len: r2(len), ms: K.ms / 1000 });
    later(room, K.charge, () => { if (p.alive) travel(room, p, x0, y0, z0, yaw, len, K.w, K.ms, (o, ax, az) => damage(room, p, o, K.dmg, ax, az, K.knock, wk)); });
    return true;
  };
  // E Bajrang Gun: thổi phồng nắm đấm Haki trên trời K.charge ms (miễn khống chế), rơi K.fall ms xuống chỗ kẻ địch gần tâm ngắm (không có thì trước mặt K.fwd m):
  // K.rad m – K.dmg + hất tung; sau K.wave ms sóng chấn động K.rad2 m (K.dmg2 + làm chậm)
  sp.bajrang = function (room, p, K, yaw, second) {
    const t = now(), wk = wkOf(p, second ? '.r' : ''), P = aimPoint(room, p, yaw, K, t), y0 = p.y, hit = K.charge + K.fall;
    setCd(p, second, K, t); busy(p, t, hit + 200); freeCc(p, t, hit); p.yaw = P.yaw; if (p.veh) dismount(room, p);
    bcast(room, { ...spMsg(p, second, P.yaw), d: K.charge / 1000, fall: K.fall / 1000, tx: r2(P.x), tz: r2(P.z), rad: K.rad, rad2: K.rad2, wave: K.wave / 1000 });
    later(room, hit, () => {
      if (!p.alive) return;
      const hs = areaHit(room, p, P.x, y0 + 0.9, P.z, K.rad, K.dmg, K.knock, wk, { flat: 1 }).filter((o) => o.alive && o.kind !== 'boss' && o.kind !== 'tower');
      for (const o of hs) knockUp(room, o, K.up, 10);
      if (hs.length) bcast(room, { t: 'yaup', id: p.id, ids: hs.map((o) => o.id) });
      later(room, K.wave, () => { if (p.alive) areaHit(room, p, P.x, y0 + 0.9, P.z, K.rad2, K.dmg2, K.knock2, wk, { flat: 1, fx: { eff: { slow: 1500 } } }); });
    });
    return true;
  };
  // Z White Star Gun: xoay người K.charge ms (miễn khống chế), nắm đấm Gear 5 phủ Haki bay K.len m (dừng ở kẻ địch gần tâm ngắm) trong K.ms ms – xuyên phòng thủ (pen);
  // tới nơi nổ K.rad m: K.fin + hất văng + hất tung
  z.whitestar = function (room, p, K, m) {
    const t = now(), wk = wkOf(p, '.z'), map = mapOf(room), yaw0 = yawOf(p, m), tg = aimFoe(room, p, yaw0, K.len, 0.8, t);
    const yaw = tg ? Math.atan2(tg.x - p.x, tg.z - p.z) : yaw0, sx = Math.sin(yaw), sz = Math.cos(yaw);
    if (p.veh) dismount(room, p);
    const x0 = p.x, y0 = p.y, z0 = p.z, len = S.lineLen(map, x0, z0, yaw, tg ? Math.min(K.len, Math.hypot(tg.x - x0, tg.z - z0)) : K.len), ex = x0 + sx * len, ez = z0 + sz * len;
    p.yaw = yaw; busy(p, t, K.charge + K.ms + 300); freeCc(p, t, K.charge + 200);
    bcast(room, { t: 'zsk', id: p.id, k: 'lfstar', x: r2(x0), y: r2(y0), z: r2(z0), yaw: r2(yaw), len: r2(len), d: K.charge / 1000, ms: K.ms / 1000, r: K.rad });
    later(room, K.charge, () => { if (p.alive) travel(room, p, x0, y0, z0, yaw, len, K.w, K.ms, (o, ax, az) => damage(room, p, o, K.dmg, ax, az, K.knock, wk, { pen: 1 })); });
    later(room, K.charge + K.ms, () => {
      if (!p.alive) return;
      const hs = areaHit(room, p, ex, y0 + 0.9, ez, K.rad, K.fin, K.finKnock, wk, { flat: 1, fx: { pen: 1 } }).filter((o) => o.alive && o.kind !== 'boss' && o.kind !== 'tower');
      for (const o of hs) knockUp(room, o, K.up, 11);
      if (hs.length) bcast(room, { t: 'yaup', id: p.id, ids: hs.map((o) => o.id) });
    });
    return true;
  };
  /* ------------------------------------------------------------ Kaido */
  const kdUp = (room, p, hits, ms, v) => { const hs = hits.filter((o) => o.alive && o.kind !== 'boss' && o.kind !== 'tower'); for (const o of hs) knockUp(room, o, ms, v); if (hs.length) bcast(room, { t: 'yaup', id: p.id, ids: hs.map((o) => o.id) }); };
  // Q Raimei Hakke: phủ Haki lên chùy K.charge ms, lao tối đa K.len m trong K.time ms (người chơi tự lướt, bot do server dời) tới kẻ địch gần tâm ngắm rồi đập sấm K.rad m
  sp.raimei = function (room, p, K, yaw, second) {
    const t = now(), wk = wkOf(p, second ? '.r' : ''), map = mapOf(room), tg = aimFoe(room, p, yaw, K.len + 2, 0.7, t);
    if (tg) yaw = Math.atan2(tg.x - p.x, tg.z - p.z);
    const x0 = p.x, y0 = p.y, z0 = p.z, sx = Math.sin(yaw), sz = Math.cos(yaw), hitAt = K.charge + K.time;
    const len = S.lineLen(map, x0, z0, yaw, tg ? Math.max(0, Math.min(K.len, Math.hypot(tg.x - x0, tg.z - z0) - K.reach - (tg.rad || 0))) : K.len);
    setCd(p, second, K, t); busy(p, t, hitAt + 250); freeCc(p, t, hitAt + 100); p.yaw = yaw; if (p.veh) dismount(room, p);
    bcast(room, { ...spMsg(p, second, yaw), len: r2(len), c: K.charge / 1000, d: K.time / 1000 });
    if (p.bot) later(room, K.charge, () => { if (p.alive) { p.x = x0 + sx * len; p.z = z0 + sz * len; S.resolveCircles(map, p, C.PLAYER_R); } });
    later(room, hitAt, () => { if (p.alive) kdUp(room, p, areaHit(room, p, x0 + sx * (len + K.reach), y0 + 0.9, z0 + sz * (len + K.reach), K.rad, K.dmg, K.knock, wk, { flat: 1 }), K.up, 11); });
    return true;
  };
  // dời mục tiêu tới (x, z) trong ms: người chơi trượt ở client, bot và quái được server dời dần
  const drag = (room, o, x, z, ms) => {
    if (!o.mob && o.conn) { pullTo(room, o, x, z, ms); return; }
    const n = Math.max(1, Math.round(ms / 60)), dx = (x - o.x) / n, dz = (z - o.z) / n;
    for (let j = 0; j < n; j++) later(room, j * 60, () => { if (o.alive) pullTo(room, o, o.x + dx, o.z + dz, 60); });
  };
  // E Toàn Phong Chùy: xoay chùy K.charge ms (trúng K.spinR m quanh người), phóng lốc rộng K.rad m bay K.len m trong K.travel ms:
  // mỗi K.every ms gây K.dmg và cuốn kẻ địch theo (boss không bị cuốn), tới nơi nổ K.boom m: K.fin + hất tung
  sp.kdwhirl = function (room, p, K, yaw, second) {
    const t = now(), wk = wkOf(p, second ? '.r' : ''), map = mapOf(room), tg = aimFoe(room, p, yaw, K.len, 0.6, t);
    if (tg) yaw = Math.atan2(tg.x - p.x, tg.z - p.z);
    const x0 = p.x, y0 = p.y, z0 = p.z, len = S.lineLen(map, x0, z0, yaw, K.len), n = Math.round(K.travel / K.every);
    const at = (k) => [x0 + Math.sin(yaw) * len * k, z0 + Math.cos(yaw) * len * k];
    setCd(p, second, K, t); busy(p, t, K.charge + 250); freeCc(p, t, K.charge); p.yaw = yaw; if (p.veh) dismount(room, p);
    bcast(room, { ...spMsg(p, second, yaw), c: K.charge / 1000, len: r2(len), tr: K.travel / 1000 });
    later(room, K.charge * 0.5, () => { if (p.alive) areaHit(room, p, p.x, p.y + 0.9, p.z, K.spinR, K.spin, 3, wk, { flat: 1 }); });
    for (let i = 0; i < n; i++) later(room, K.charge + i * K.every, () => {
      if (!p.alive) return;
      const [x, z0i] = at(i / n), [nx, nz] = at((i + 1) / n);
      for (const o of areaHit(room, p, x, y0 + 0.9, z0i, K.rad, K.dmg, 0, wk, { flat: 1, maxY: y0 + 6 })) if (o.alive && o.kind !== 'boss' && o.kind !== 'tower') drag(room, o, nx + (o.x - x) * 0.5, nz + (o.z - z0i) * 0.5, K.every);
    });
    later(room, K.charge + K.travel, () => { if (!p.alive) return; const [x, z1] = at(1); kdUp(room, p, areaHit(room, p, x, y0 + 0.9, z1, K.boom, K.fin, K.knock, wk, { flat: 1 }), K.up, 12); });
    return true;
  };
  // C Thunder Bagua Guard: K.dur giây giảm K.red sát thương, miễn khống chế; bị đánh thì luồng sấm sét K.rad m phản kích (postDamage, cách nhau K.gap ms), hết giờ nổ thêm một lần K.fin
  const kdBurst = (room, p, K, dmg, last) => {
    bcast(room, { t: 'spc', id: p.id, k: 'kdburst', ...pos(p), r: K.rad, last: last ? 1 : 0 });
    areaHit(room, p, p.x, p.y + 0.9, p.z, K.rad, dmg, K.knock, wkOf(p, '.c'), { flat: 1, maxY: p.y + 4, fx: { refl: 1 } });
  };
  c.baguaguard = function (room, p, K) {
    const t = now(), ms = K.dur * 1000, G = p.kdGuard = { until: t + ms, next: 0, K };
    if (p.veh) dismount(room, p);
    busy(p, t, ms); freeCc(p, t, ms);
    p.dr = K.red; p.drUntil = t + ms; p.drTxt = '🛡️ HAKI BÁ VƯƠNG';
    bcast(room, { t: 'spc', id: p.id, k: 'kdguard', ...pos(p), d: K.dur });
    later(room, ms, () => { if (p.alive && p.kdGuard === G) { p.kdGuard = null; kdBurst(room, p, K, K.fin, true); } });
    return true;
  };
  // Z: hoá rồng xanh K.dur giây (p.poss.o = 'kaidodragon' nên Q / E / C là chiêu của rồng, đòn thường là 'kdbreath' – xem doAttack ở server.js), +K.def phòng thủ, +K.spd tốc chạy, thân to hơn (K.hitR, K.hitH);
  // sau K.charge ms sóng chấn động K.rad m. Hết giờ mà đang tung dở chiêu của rồng thì đợi xong mới trở lại hình người (p.kdBusy)
  const dragonOn = (p) => !!(p.poss && p.poss.fm === 'kdragon' && p.poss.until > now());
  z.kdform = function (room, p, K) {
    if (dragonOn(p)) return false;
    const t = now(), wk = wkOf(p, '.z'), tok = {}, ms = K.dur * 1000;
    if (p.veh) dismount(room, p);
    busy(p, t, K.charge); freeCc(p, t, K.charge + 100); p.slowUntil = 0; p.godUntil = Math.max(p.godUntil || 0, t + K.charge + 100);
    p.poss = { o: 'kaidodragon', until: t + ms + 4000, tok, fm: 'kdragon' }; p.kdBusy = 0; p.kdGuard = null;
    p.spCd = p.rCd = p.cCd = 0; p.rad = K.hitR; p.h = K.hitH;
    p.buff = { atk: 0, def: K.def, spd: K.spd, dur: K.dur }; p.buffUntil = t + ms;
    bcast(room, { t: 'zsk', id: p.id, k: 'kdform', ...pos(p), d: K.charge / 1000, r: K.rad });
    bcast(room, { t: 'poss', id: p.id, o: 'kaidodragon', prof: { ...p.profile, outfit: 'kaidodragon' }, tg: 0, d: K.dur, fm: 'kdragon', spd: K.spd });
    later(room, K.charge, () => { if (p.alive) kdUp(room, p, areaHit(room, p, p.x, p.y + 0.9, p.z, K.rad, K.dmg, K.knock, wk, { flat: 1 }), K.up, 11); });
    const end = () => { if (!p.poss || p.poss.tok !== tok) return; const w = (p.kdBusy || 0) - now(); if (w > 0) { later(room, w + 30, end); return; } p.kdScale = null; endPossess(room, p); };
    later(room, ms, end);
    return true;
  };
  // Rồng Q Tatsumaki: xoay thân thành lốc K.rad m đi theo rồng trong K.dur ms; mỗi K.every ms gây K.dmg và hút kẻ địch xoáy vào tâm (còn cách tâm K.core m; boss, trụ
  // và kẻ miễn khống chế không bị hút), hết giờ hất tung + K.fin
  sp.kdtornado = function (room, p, K, yaw, second) {
    const t = now(), wk = wkOf(p, second ? '.r' : ''), total = K.charge + K.dur, n = Math.round(K.dur / K.every), all = { flat: 1, maxY: p.y + 9 };
    setCd(p, second, K, t); busy(p, t, total); p.kdBusy = t + total + 100; p.yaw = yaw;
    bcast(room, { ...spMsg(p, second, yaw), c: K.charge / 1000, d: K.dur / 1000 });
    for (let i = 0; i < n; i++) later(room, K.charge + i * K.every, () => {
      if (!p.alive || !dragonOn(p)) return;
      for (const o of areaHit(room, p, p.x, p.y + 0.9, p.z, K.rad, K.dmg, 0, wk, all)) {
        if (!o.alive || o.kind === 'boss' || o.kind === 'tower') continue;
        const dx = o.x - p.x, dz = o.z - p.z, l = Math.hypot(dx, dz) || 1, r = Math.max(Math.min(l, K.core), l * (1 - K.pull)), a = Math.atan2(dx, dz) + 0.55;
        drag(room, o, p.x + Math.sin(a) * r, p.z + Math.cos(a) * r, K.every);
      }
    });
    later(room, total, () => { if (p.alive && dragonOn(p)) kdUp(room, p, areaHit(room, p, p.x, p.y + 0.9, p.z, K.rad, K.fin, K.knock, wk, all), K.up, 12); });
    return true;
  };
  // Rồng E Hakai: tụ K.charge ms, phóng luồng năng lượng xuyên mọi kẻ địch tới điểm chạm đất (sau mục tiêu gần tâm ngắm K.over m, tối đa K.len m), K.travel ms sau nổ K.rad m
  sp.kdhakai = function (room, p, K, yaw, second) {
    const t = now(), wk = wkOf(p, second ? '.r' : ''), tg = aimFoe(room, p, yaw, K.len, 0.6, t);
    setCd(p, second, K, t); busy(p, t, K.charge + 500); freeCc(p, t, K.charge); p.kdBusy = t + K.charge + 700;
    if (tg) yaw = Math.atan2(tg.x - p.x, tg.z - p.z); p.yaw = yaw;
    bcast(room, { ...spMsg(p, second, yaw), d: K.charge / 1000 });
    later(room, K.charge, () => {
      if (!p.alive || !dragonOn(p)) return;
      const T = tg && tg.alive && Math.hypot(tg.x - p.x, tg.z - p.z) < K.len ? tg : null, yw = T ? Math.atan2(T.x - p.x, T.z - p.z) : yaw, x0 = p.x, y0 = p.y, z0 = p.z;
      const want = T ? Math.min(K.len, Math.max(K.min, Math.hypot(T.x - x0, T.z - z0) + K.over)) : K.len * 0.75, len = S.lineLen(mapOf(room), x0, z0, yw, want), x = x0 + Math.sin(yw) * len, z1 = z0 + Math.cos(yw) * len, y = S.groundAt(mapOf(room), x, z1, y0 + 0.5);
      p.yaw = yw;
      bcast(room, { t: 'spc', id: p.id, k: 'kdhakai', x: r2(x), y: r2(y), z: r2(z1), yaw: r2(yw), tr: K.travel / 1000, r: K.rad, w: K.w });
      beamHit(room, p, x0, y0, z0, yw, len, K.w, K.dmg, K.knock, wk);
      later(room, K.travel, () => { if (p.alive) kdUp(room, p, areaHit(room, p, x, y + 0.9, z1, K.rad, K.fin, K.finKnock, wk, { flat: 1, fx: { eff: { bleed: 3000 } } }), K.up, 12); });
    });
    return true;
  };
  // Rồng C Dragon Scales: K.dur giây giảm K.red sát thương, phản K.refl phần đòn về kẻ đánh (postDamage)
  c.kdscales = function (room, p, K) {
    const t = now(), ms = K.dur * 1000;
    p.invisUntil = 0; p.dr = K.red; p.drUntil = t + ms; p.drTxt = '🐉 VẢY RỒNG';
    p.kdScale = { K, until: t + ms, fx: 0, wk: wkOf(p, '.c'), k: 'kdrefl' };
    bcast(room, { t: 'spc', id: p.id, k: 'kdscales', ...pos(p), d: K.dur });
    return true;
  };
  /* ------------------------------------------------------------ Zoro */
  // Q Hổ Săn Mồi: lao tới kẻ địch gần tâm ngắm (người chơi tự lướt, bot do server dời) trong K.time ms, chém 2 nhát trước mặt (mỗi K.gap ms, khựng),
  // nhát 3 phóng sóng kiếm khí hình đầu hổ dài K.wave m (rộng 2×K.waveW m, bay K.waveMs ms) xuyên mọi kẻ địch: K.dmg2 + đẩy lùi + chảy máu
  sp.tigerhunt = function (room, p, K, yaw, second) {
    const t = now(), wk = wkOf(p, second ? '.r' : ''), map = mapOf(room), tg = aimFoe(room, p, yaw, K.len + 2, 0.7, t);
    if (tg) yaw = Math.atan2(tg.x - p.x, tg.z - p.z);
    const x0 = p.x, y0 = p.y, z0 = p.z, sx = Math.sin(yaw), sz = Math.cos(yaw);
    const len = S.lineLen(map, x0, z0, yaw, tg ? Math.max(0, Math.min(K.len, Math.hypot(tg.x - x0, tg.z - z0) - 1.2 - (tg.rad || C.PLAYER_R))) : K.len);
    const total = K.time + 2 * K.gap, ex = x0 + sx * len, ez = z0 + sz * len, cx = ex + sx * K.reach, cz = ez + sz * K.reach, wl = S.lineLen(map, ex, ez, yaw, K.wave);
    setCd(p, second, K, t); busy(p, t, total + 250); freeCc(p, t, total); p.yaw = yaw; if (p.veh) dismount(room, p);
    if (p.bot) { p.x = ex; p.z = ez; S.resolveCircles(map, p, C.PLAYER_R); }
    bcast(room, { ...spMsg(p, second, yaw), x: r2(x0), y: r2(y0), z: r2(z0), len: r2(len), d: K.time / 1000, gap: K.gap / 1000, wl: r2(wl), wms: K.waveMs / 1000 });
    for (let i = 0; i < 2; i++) later(room, K.time + i * K.gap, () => { if (p.alive) areaHit(room, p, cx, y0 + 0.9, cz, K.rad, K.dmg, 2, wk, { flat: 1, fx: { eff: { stun: K.gap + 120 } } }); });
    later(room, total, () => { if (p.alive) travel(room, p, ex, y0, ez, yaw, wl, K.waveW, K.waveMs, (o, ax, az) => damage(room, p, o, K.dmg2, ax, az, K.knock, wk, { eff: K.eff })); });
    return true;
  };
  // E Nhất Kiếm Vô Song: thế bạt kiếm dồn Haki K.charge ms (đứng yên, miễn khống chế), rồi chém ngang phóng lưỡi kiếm khí khổng lồ
  // (rộng 2×K.w m, dài K.len m, bay K.ms ms): K.dmg + hất văng + hất tung
  sp.enmaslash = function (room, p, K, yaw, second) {
    const t = now(), wk = wkOf(p, second ? '.r' : ''), map = mapOf(room), tg = aimFoe(room, p, yaw, K.len, 0.85, t);
    if (tg) yaw = Math.atan2(tg.x - p.x, tg.z - p.z);
    const x0 = p.x, y0 = p.y, z0 = p.z, len = S.lineLen(map, x0, z0, yaw, K.len);
    setCd(p, second, K, t); busy(p, t, K.charge + 350); freeCc(p, t, K.charge + 100); p.yaw = yaw; if (p.veh) dismount(room, p);
    bcast(room, { ...spMsg(p, second, yaw), d: K.charge / 1000, len: r2(len), w: K.w, ms: K.ms / 1000 });
    later(room, K.charge, () => {
      if (!p.alive) return;
      travel(room, p, x0, y0, z0, yaw, len, K.w, K.ms, (o, ax, az) => {
        damage(room, p, o, K.dmg, ax, az, K.knock, wk);
        if (o.alive && o.kind !== 'boss' && o.kind !== 'tower' && knockUp(room, o, K.up, 8)) bcast(room, { t: 'yaup', id: p.id, ids: [o.id] });
      });
    });
    return true;
  };
  // C Hắc Kiếm Phòng Ngự: Haki bao người K.dur giây – giảm K.red sát thương (preDamage), bị đánh thì chém trả kiếm khí vào kẻ đánh (postDamage)
  c.hakiguard = function (room, p, K) {
    const t = now(); p.zGuard = { until: t + K.dur * 1000, K, last: new Map() };
    bcast(room, { t: 'spc', id: p.id, k: 'zhaki', ...pos(p), d: K.dur });
    return true;
  };
  // Z Diêm Vương Tam Kiếm: gồng K.charge ms (Haki phủ ba kiếm, miễn khống chế), lao K.len m trong K.time ms (bất khả xâm phạm, người chơi tự lướt) chém mọi kẻ trên đường;
  // rồi cả đường lao bùng bão kiếm khí: K.n đợt (mỗi K.every ms, K.sdmg + khựng, rộng 2×K.sw m), đợt cuối chém chữ thập K.fin + hất văng, hất tung, chảy máu
  z.enmastorm = function (room, p, K, m) {
    const t = now(), wk = wkOf(p, '.z'), map = mapOf(room), yaw0 = yawOf(p, m), tg = aimFoe(room, p, yaw0, K.len, 0.75, t);
    const yaw = tg ? Math.atan2(tg.x - p.x, tg.z - p.z) : yaw0, sx = Math.sin(yaw), sz = Math.cos(yaw);
    if (p.veh) dismount(room, p);
    const x0 = p.x, y0 = p.y, z0 = p.z, len = S.lineLen(map, x0, z0, yaw, K.len), dashEnd = K.charge + K.time, total = dashEnd + K.n * K.every;
    p.yaw = yaw; busy(p, t, dashEnd + 300); freeCc(p, t, dashEnd + 100); p.godUntil = Math.max(p.godUntil || 0, t + dashEnd + 100);
    bcast(room, { t: 'zsk', id: p.id, k: 'zenma', x: r2(x0), y: r2(y0), z: r2(z0), yaw: r2(yaw), len: r2(len), d: K.charge / 1000, dt: K.time / 1000, n: K.n, ev: K.every / 1000, w: K.sw });
    later(room, K.charge, () => {
      if (!p.alive) return;
      if (p.bot) { p.x = x0 + sx * len; p.z = z0 + sz * len; S.resolveCircles(map, p, C.PLAYER_R); }
      travel(room, p, x0, y0, z0, yaw, len, K.w, K.time, (o, ax, az) => damage(room, p, o, K.dmg, ax, az, K.knock, wk, { eff: { stun: 400 } }));
    });
    for (let i = 0; i < K.n; i++) later(room, dashEnd + i * K.every, () => { if (p.alive) beamHit(room, p, x0, y0, z0, yaw, len, K.sw, K.sdmg, 0, wk, { eff: { stun: K.every + 150 } }); });
    later(room, total, () => {
      if (!p.alive) return;
      const hits = (beamHit(room, p, x0, y0, z0, yaw, len, K.sw + 0.6, K.fin, K.finKnock, wk, { eff: { bleed: 3000 } }) || []).filter((o) => o.alive && o.kind !== 'boss' && o.kind !== 'tower');
      for (const o of hits) knockUp(room, o, K.up, 10);
      if (hits.length) bcast(room, { t: 'yaup', id: p.id, ids: hits.map((o) => o.id) });
    });
    return true;
  };
  return { sp, c, z, dragonOn, apeOn, coreOn, gunOn, hpMul, mapTick, onPlayerDeath, possess, preDamage, zPre, onMelee, afterMelee, dmgMul, postDamage, aspMul };
};
