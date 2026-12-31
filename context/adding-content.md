# Thêm nội dung

## Nhân vật cosplay (ví dụ đã làm: Yasuo, Yone, Zed, Lee Sin)

Phải sửa đủ các chỗ sau (tìm theo tên một nhân vật có sẵn, ví dụ `yasuo`):

1. `public/shared.js`
   - Danh sách nhân vật: `{ id, series: 'lol', name, icon, preset: { hair, hairColor, accent, eye, skin, gender } }`.
   - Vũ khí riêng trong `WEAPONS` (có `noLoot: 1, sig: 1`) và ánh xạ trong `SIG_WEAPON`.
   - Nội tại trong `PASSIVE` (vd `{ crit: 0.3, txt }`).
   - Chiêu: `SPECIALS.<id>` (Q), `.r` (E), `.kc` (C), `.z` (Z). Mỗi chiêu có `kind` quyết định code xử lý.
2. `server.js`
   - Q/E: `useSpecial` (kind tái dùng: `dash`, `beam`, `nova`, `orb`, `steel`, `cone`…; kind đặc biệt thì thêm hàm và dòng `if (K.kind === …) return …` ở đầu hàm).
   - C: `useC`. Z: `useZ`.
3. `public/main.js`
   - Bấm phím: `trySpecial` (Q/E), `tryC`, `tryZ`. Chiêu lướt phải tự di chuyển người chơi ở client (`L.dashT`, `L.dvx`, `L.dvz`).
   - Hiệu ứng: `onSpecial`, `onMixiCall` (C), `onZ`.
4. `public/character.js`: bảng mặt `FACE` (`eye`, `brow`, `mouth`, `browColor`), kiếm katana trong `buildWeapon` (bảng màu `[cán, quấn, chắn, lưỡi, ánh, kiểu chắn, độ cong]`).
5. `public/heads.js`: hàm tóc riêng `<id>(head, c)`, `HAIR_OF.<id>`, chi tiết vẽ trên mặt `<id>(g)`.
6. `public/costumes.js`: `COSTUMES.<id> = { spec: () => base(top, pants, shoe, {...}), dress(k) { … } }`.
   - Bộ công cụ `k`: `k.box`, `k.sph`, `k.cone`, `k.cyl`, `k.tor`, `k.belt`, `k.wrist`, `k.sleeve`; khớp: `k.tp` (thân trên), `k.body` (hông), `k.hh` (tâm đầu), `k.L/k.R` (`sh`, `el`, `hand`), `k.LL/k.LR` (`hip`, `knee`).
   - Mặt trước là +Z. `G.tor(r, t, seg, arc)` – chú ý thứ tự tham số.
   - Tiện ích dáng nữ: `curvy(k, legK)` (eo thon, chân dài).
   - Tiện ích cơ bắp: `brawn(k, '<id>', mức)` (`public/brawn.js`), gọi ở **cuối** `dress(k)`; mức 1 = lực sĩ, 0,7 = săn chắc. Nặn cả thân lẫn chi tiết gắn trên người nên hoạ tiết và giáp vẫn bám sát.
7. `README.md`: thêm dòng mô tả nhân vật.

## Boss

1. `server.js`: `BOSS_TYPES.<bt> = { hp, rad, h, speed, melee, eff, skills: [{ k, first, cd, … }] }`, thêm `case '<k>'` trong `bossSkill` (trả `true` nếu đã dùng chiêu).
2. `public/shared.js`: `BOSSES.<bt>` (tên, icon, màu, đồ rơi), `BOSS_INFO.<bt>` (mô tả, mẹo, `skills: { k: [tên, mô tả] }`), `BOSS_BY_MAP`.
3. `public/main.js`: `<BT>_PROFILE` + `BOSS_PROFILES`, `decorateBoss`, nhánh trong `bossSkillFx` và dispatch `bskx`.
4. `public/costumes.js` (trang phục `bossLook`), `public/gfx.js` (`HEADS` nếu mặt riêng).

Boss hiện có (map → boss): office→thuan, desert→ksante, jujutsu→gojo, stadium→bay, titan→thanos, stream→tusena. Boss không còn map (firedragon, warrior, demon, icedragon, wukong, emiu, aiboss, xeno) vẫn còn mã trong `BOSS_TYPES` / `BOSSES`: muốn dùng lại thì thêm một dòng vào `BOSS_BY_MAP`.

Chiêu mới có cơ chế riêng nên đặt trong `heroes.js` (server: `c[kind]`, `z[kind]`) và `public/heroes.js` (client: `heroTryC`, `heroCFx`, `heroTryZ`, `heroZFx`, `heroSpecialFx`) thay vì nhồi thêm vào `server.js` / `main.js`.

## Đệ tử của boss (minion)

Mẫu: thư ký của Anh Thuận (`kind: 'sec'`) và vũ công của Tú Sena (`kind: 'dancer'`).
- Server: cấu hình (`SEC`, `DANCER`), `spawnX`, `xThink`, thêm vào `tickMobs`, cho chết theo boss trong `bossDefeated`.
- Client: `X_PROFILE(sw)` với `bossLook`, nhánh trong `addMob` (thẻ tên, hiệu ứng xuất hiện), màu khi chết.

## Map

`MAPS` + nhánh trong `genMap` (`shared.js`), `THEMES`, đạo cụ và dựng cảnh trong `public/maps.js`.
