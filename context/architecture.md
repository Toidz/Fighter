# Kiến trúc

## Các file chính

| File | Dòng (≈) | Vai trò |
|------|---------|---------|
| `server.js` | 3700 | Server HTTP + WebSocket, phòng, trận đấu, sát thương, chiêu của người chơi, AI bot, quái, boss |
| `public/shared.js` | 1150 | Dữ liệu dùng chung client/server: vũ khí, nhân vật, chiêu đặc biệt, boss, map, sinh map (`genMap`) |
| `public/main.js` | 5150 | Client: vòng lặp game, input, mạng, HUD, mọi hiệu ứng (fx) |
| `public/character.js` | 1750 | Lớp `Fighter` (người 3D, khung xương, animation), `buildWeapon`, bảng mặt `FACE` |
| `public/costumes.js` | 2300 | Trang phục cosplay/boss: `COSTUMES[id] = { spec, dress(k) }` |
| `public/heads.js` | 360 | Kiểu tóc riêng của nhân vật (`HAIR_OF`) và chi tiết vẽ trên mặt |
| `public/gfx.js` | 145 | Tiện ích Three.js: `M` (mesh toon + viền), `G` (geometry có cache), `put`, `HEADS` |
| `public/maps.js` | 1270 | Dựng cảnh từng map: theme, đạo cụ, nhà |
| `public/bosses.js`, `vehicles.js`, `icons.js` | nhỏ | Mô hình rồng, xe, icon |
| `public/index.html` | 640 | Giao diện menu, HUD |

## Nhóm nhân vật mới (`heroes.js`, `public/heroes.js`)

- Quan Vũ, Ichigo, Saitama, Deku, Jotaro: Q/E dùng kind có sẵn (`nova`, `dash`, `cone`, `orb`, `rush`, `skyslam`, `airpunch`, `beam`, `buff`); Q/E kind mới `arckick`, `blackwhip` (Deku), `smashkick` (Deku), `orarush`, `starbreaker` (Jotaro) xử lý ở `H.sp[kind]` (useSpecial gọi thay phần chung, tự tính hồi chiêu); C/Z kind mới (`horse`, `dodge`, `flickwave`, `fiveslash`, `hollowmask`, `zbeam`, `timestop`) xử lý trong `heroes.js`. `useC` / `useZ` gọi `H.c[kind]` / `H.z[kind]` sau khi đã tính hồi chiêu. Stand Star Platinum của Jotaro là một `Fighter` riêng (`bossLook: 'starplat'`, trang phục trong costumes.js), dựng một lần cho mỗi Jotaro và điều khiển theo chế độ trong `public/heroes.js` (`standFx`).
- Hiệu ứng toàn màn hình (xám khi ngừng thời gian) hẹn giờ bằng thời gian thực (`rt` trong `public/heroes.js`), không dùng `later` của game.

## Map Zombie (chiến dịch hợp tác)

- `zombie.js` (server): nhiệm vụ, wave, AI 8 loại zombie và 6 boss, hồi sinh, nhiễm virus, chế tạo. `server.js` chỉ gọi `setup / start / tick / think / onDeath / checkEnd / noise / craft`.
- `public/zombie.js` (HUD, mục tiêu, cổng, ngày/đêm, hiệu ứng), `public/zombielooks.js` (ngoại hình).
- Dữ liệu: `ZM` trong `shared.js`. Cổng mở = biến thể map `zombie@n`; server lấy map bằng `mapOf(room)`, không dùng `S.genMap(room.map)`.
- Người chơi đội 0, zombie / boss đội 9. Vật cản có cờ `nc` thì không leo được.

## Hiệu năng vẽ (`public/batch.js`)

- Nhân vật, quái, xe và vật phẩm ghép từ hàng trăm khối rời. `batchTick(game)` (gọi cuối mỗi khung hình) gộp chúng thành vài `SkinnedMesh`, mỗi nhóm khớp là một xương. Khối gốc vẫn ở trong cảnh nhưng chuyển sang layer 1 nên không bị vẽ, có dấu `mesh._bt`.
- Code chiêu / trang phục cứ sửa khối gốc như bình thường (vật liệu, màu, vị trí, ẩn / hiện, gắn thêm): khối bị đổi tự tách ra vẽ riêng, vài giây sau được gộp lại.
- Không gộp: vật liệu trong suốt, có ảnh (`map`), shader riêng, `renderOrder` khác 0.
- So sánh khi nghi ngờ hình sai: gõ `__brawl.game.noBatch = true` trong console để tắt gộp.
- `gfx.js` đặt `forceSinglePass` cho `MeshBasicMaterial` có `depthWrite: false`: hiệu ứng hai mặt chỉ vẽ một lần. Hiệu ứng mới nên luôn có `depthWrite: false`.
- Vật liệu toon mới phải có `gradientMap`: Three.js 0.160 dùng lẫn shader giữa loại có và không có bảng bậc sáng.

## Hiệu năng HUD

- `updateHud()` chỉ đánh dấu cần vẽ; `drawHud()` chạy cuối `updateGame`, tối đa một lần mỗi khung hình, bình thường 15 lần mỗi giây.
- Ghi chữ bằng `setT(el, v)`, thanh máu / hồi chiêu bằng `barX` / `barY` (transform). Không gán thẳng `textContent`, `style.width`, `style.height` mỗi khung hình: gán lại đúng giá trị cũ vẫn làm trình duyệt tính lại bố cục.
- Hoạt ảnh CSS trong trận chỉ dùng `transform` / `translate` / `scale` / `opacity`. Cụm HUD hay đổi đặt `will-change` để nằm ở lớp vẽ riêng (cuối phần CSS của `index.html`).

## Mô hình mạng

- **Server có thẩm quyền** với: máu, sát thương (`damage()`), hiệu ứng (choáng, chậm…), quái/boss (`tickMobs`, `bossThink`), đạn (`room.projs`).
- **Client tự lái vị trí người chơi**, gửi `{t:'st', x, y, z, yaw, sp, f}`. Muốn server dời người chơi thì gửi `{t:'yank', x, z, d}` (hàm `pullTo`), client trượt tới bằng `moveYank`. Với bot/quái thì server gán thẳng `x/z`.
- Hẹn giờ phía server: `room.actions.push({ at, fn })`, `later(ms, fn)`, `times(n, start, every, fn)`.
- Hẹn giờ phía client: `later(sec, fn)`; hiệu ứng có thời hạn: `addFx(obj, life, fn(u))`.

## Tin nhắn hay dùng (server → client)

| `t` | Ý nghĩa | Xử lý ở client |
|-----|---------|----------------|
| `sp` / `spfx` | Chiêu Q (`r:0`) / E (`r:1`) | `onSpecial` / `onSpecialHit` |
| `spc` | Chiêu C | `onMixiCall` (rẽ nhánh theo `m.k` hoặc `K.kind`) |
| `zsk` | Chiêu Z | `onZ` |
| `bsk` / `bskx` | Boss/quái ra chiêu / chiêu nổ | `bossSkillFx` / dispatch trong `case 'bskx'` |
| `hit` | Một đòn trúng | hiển thị số, choáng… |
| `mob`, `mdead`, `mheal` | Quái xuất hiện / chết / hồi máu | `addMob` … |
| `yaq`, `yaup` | Nội tại lốc (Yasuo, Yone), hất tung | |
| `arm` | Giáp người chơi còn lại | |
| `wch` | Yasuo bật/tắt xe lăn | `onWheelchair` |
| `yone` | Hồn Yone về xác | `yoneBack` |

## Phím của người chơi

Q = chiêu chính (`SPECIALS[id]`), E = `SPECIALS[id].r`, C = `.kc`, Z = `.z`, X = uống bia (Yasuo: xe lăn; Alistar: chuông), F/G = kỹ năng thần thoại, chuột phải = khiên.

## Hàm sát thương phía server

- `damage(room, att, tg, dmg, dx, dz, knock, wk, fx)`: `fx.eff = { stun, slow, freeze, bleed, weak, … }` (ms); `fx.tr` hoặc `fx.pct` = sát thương chuẩn; `wk` là khóa vũ khí/chiêu, dạng `'sp_<outfit>'`, `'.r'`, `'.c'`, `'.z'`.
- `areaHit(...)` (tròn), `beamHit(...)` (đường thẳng, trả mảng mục tiêu), `meleeHit(room, att, yaw, {dmg,range,arc,knock}, wk, fx)` (trả **Set** id – dùng `.size`), `fireWeapon(...)` (đạn).
- `knockUp(room, tg, ms)` – hất tung (boss chỉ nửa thời gian). `pullTo(room, o, x, z, ms)` – kéo (bỏ qua mục tiêu đang bất tử/miễn khống chế).
- Giáp: `p.armor`, `p.armorUntil` (chặn sát thương trước khi trừ máu).

## Chỉ số

Người thường 500 máu / 30 tấn công / 30 phòng thủ; nhân vật cosplay có vũ khí đặc trưng: `SIG_STATS = { hp: 20000, atk: 300 }`. Sát thương chiêu theo **mức chung** ở khối `CÂN BẰNG CHUNG` cuối `public/shared.js` (`BAL`): đánh thường 400, Q 500%, E 700% (chỉ một trong hai gây sát thương: 1200%), C 400%, Z 2000% tấn công gốc, tính tổng khi trúng đủ; `dmg`, `fin`… trong `SPECIALS` chỉ còn là tỉ lệ giữa các đòn. Kind mới nhiều đòn phải thêm vào `HITS`. Hút máu: `S.healPart`. Boss, quái triệu hồi, kỹ năng thần thoại vẫn tính theo tấn công cũ (`S.atkLegacy`). Boss trong `BOSS_TYPES` (server) đã nhân thêm theo cài đặt chung.
