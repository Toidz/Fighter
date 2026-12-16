# Việc gần đây (12/2026)

## Boss Tú Sena – map "Phòng Stream" (`stream`)

- Commit `78dbe1a`, `f116e96`, `4f6cb44`.
- Đánh thường: gậy bóng chày (vũ khí `tuchay`, vẫn giữ khóa cũ).
- Chiêu:
  - **Chan đê**: xô nước, sóng cuốn trôi và làm chậm.
  - **Đánh DJ**: bàn DJ + bộ cánh tiên, choáng và trừ máu trong 20 m, kéo dài 5 giây.
  - **Donate cho tao**: kéo mọi mục tiêu trong 30 m, choáng, hút 10% máu.
  - **Một chày**: dịch chuyển tới và phang.
  - **Các em lên sân khấu**: gọi 5 vũ công (`kind: 'dancer'`) – nhảy rải tiền, ném xấp tiền, tát (choáng tối đa 1 lần / 2,5 giây mỗi mục tiêu).
- Mặt dựng theo ảnh mẫu người dùng gửi.

## Thư ký và vũ công

Dáng chân dài, eo thon, vòng một và hông đầy đặn (hàm `curvy` trong `costumes.js`, `Fighter.bodyY`). Trang phục vẫn kín, không lố.

## Yasuo

Phím X = bật/tắt xe lăn (lăn nhanh +15%, không nhảy; đang dính hiệu ứng xấu thì X vẫn uống bia). Người vào trận giữa chừng không thấy xe lăn đã bật từ trước.

## Yone (commit `75e5263`, `bd2edb1`)

- **Q Chọc thẳng** (`kind: 'steel'`, dùng chung bộ đếm với Yasuo, cờ `q3`): trúng 2 lần → Q3 lướt chém 9 m, hất tung 1,5 giây (không phải lốc như Yasuo). Server: nhánh `storm && K.q3`; client: `yoneQ3Fx`.
- **E Xuất hồn** (`kind: 'soul'`):
  - Xác đứng lại, hồn lướt 5 m. Trong lúc xuất hồn, thân Yone thành hồn xanh trong suốt (`yoneGhostBody`, trả lại vật liệu gốc khi hồn về).
  - Sau 7 giây (hoặc bấm E lần nữa) hồn về xác.
  - Gây thêm 20% sát thương đã gây lên từng mục tiêu (sát thương chuẩn).
  - Server: `p.soul`, cộng dồn trong `damage()`, xử lý trong `useSoul`, `soulReturn`.
- **C Giáp hồn** (`kind: 'yonew'`): bóng hồn xanh (`yoneSpirit`) xuất ra cùng chém; trúng thì hồn địch bay về Yone (`yoneSoulDrain`) và nhận giáp 30% máu tối đa trong 4 giây.
- **Z Phong ấn số mệnh** (`kind: 'fatesealed'`): lướt 14 m, dồn mọi mục tiêu trúng đòn lại (kể cả boss) và hất tung 1,2 giây.
- Ngoại hình theo ảnh mẫu:
  - mặt nạ quỷ đỏ có sừng
  - da xám nhạt, quấn băng
  - hai lọn tóc dài trước ngực
  - váy hakama xanh đen viền đỏ
  - kiếm bạc tay phải, kiếm đỏ tay trái

## Zed

Bóng (E Phân thân bóng tối) có hình khác Zed: tím đen trong suốt, viền đỏ, mắt đỏ rực, vũng bóng tối dưới chân, khói (`zedShadowMsg`).

## Tryndamere (Liên Minh Huyền Thoại, nhóm `lol`)

- Q `empower` 5 giây mọi đòn chí mạng (`p.critUntil`), kiếm toả hắc khí (`empowerFx`). E `nova` cờ `roarUp`: anim `roarup` ngửa mặt gầm (`tryndRoarFx`), choáng 3,5 m. C `spindash` cờ `rounds: 3`: xoay 3 vòng, mỗi vòng một bộ `once` riêng (anim `spin3`). Z `undying`: 7 giây máu không dưới 1, khí đỏ.
- Vũ khí `daidao` (Kiếm Man Vương). Kéo lê kiếm: cờ `fighter.dragR` (đặt trong trang phục) – tay buông, `wobj.rotation.x` xoay mũi kiếm ra sau chạm đất, tia lửa ở main.js (`_dragV`).
- Chưa kiểm: hình ảnh trong trình duyệt (góc kéo kiếm có thể cắm xuống đất hoặc lơ lửng), sàn máu 1 của Z khi nhận đòn chí tử.

## Akali (Liên Minh Huyền Thoại, nhóm `lol`)

- Q `cone` (cờ `fan`), E `smoke` 4 giây (`lotusSmoke`), C `flipmark` (bấm 2 lần: `lotusFlip` / `lotusLeap`; dấu trên đầu: `akaliMarkIcon`), Z `twindash`: lần 1 client chọn mục tiêu (`rushTarget`, gửi `tg`), lộn nhào qua người nó, gây sát thương + choáng; lần 2 lướt `len2` với `fx.crit`. C lần 2 (`lotusLeap`) choáng `stun2`. Q vẽ chùm kunai cắm đất (`kunaiDrop`).
- Nội tại: chiêu (wk `sp_honglien*`) trúng → server gửi `{t:'hl'}` và sau 230 ms gây `PASSIVE.honglien.spin` với `fx.crit` (wk `sp_honglien.p`), mỗi mục tiêu tối đa 1 lần / 0,6 giây.
- Vũ khí `thietphien` giờ là liềm kama; kunai tay trái nằm trong trang phục; khăn bịt mặt vẽ trong `FACE_PAINT.honglien`.
- Chưa kiểm hình ảnh trong trình duyệt.

## Võ đài: chọn 1 trong 3 nhân vật

- Map `tenkaichi` có cờ `pick3`. Server `rollChar` bốc 3 id từ `S.ARENA_POOL` (nhân vật có `SIG_WEAPON` và đủ `SPECIALS` Q, `.r`, `.kc`) vào `p.offer`; tin `pick` chọn 1; `roll` đổi 3 nhân vật khác. Bot lấy `offer[0]`. ARAM vẫn random kiểu cũ (`ANIME_POOL`).
- Client: thẻ chọn trong `#lb-offer` (renderLobby).

## Thanh kỹ năng

- Ô C (`slw`, `slt`) đứng trước ô Z (`slz`, `slh`) trong `#slots` của index.html.

## Di chuyển: nhảy 2 lần, leo tường, nóc nhà

- Space trên không: nhảy lần 2 (`L.airJ`). Đi thẳng vào vật cản cao thì trèo (`L.vy = 6.5`), lên tới đỉnh thì `resolveCircles` bỏ qua vật đó.
- `groundAt` tính đỉnh mọi vật cản và `map.roofs` (mái bằng h + 0,35; mái chóp cao dần tới h + rh). `FLAT_ROOF` trong shared.js phải khớp `flat: true` trong `STY` của maps.js.
- `fadeHouses` nhận thêm độ cao người chơi / camera: đứng trên nóc thì không ẩn mái.

## Chưa kiểm được / có thể cần chỉnh

- Toàn bộ phần hình ảnh mới (vũ công, dáng thư ký, xe lăn, Yone) chưa ai xem trong trình duyệt.
- Z của Yone kéo boss: chưa thử trong trận thật (boss demo bất tử nên không kéo được).
- Chân Yone có thể lòi ra khỏi gấu váy hakama khi chạy.
- Chưa thử với người chơi thật bị Tú Sena kéo (tin `yank`), vì người xem demo bất tử.
