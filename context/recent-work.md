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

- Q `empower`: 5 giây mọi đòn chí mạng (`p.critUntil`). E `nova` 3 m choáng 1,5 giây. C `spindash` 9 m. Z `undying`: 7 giây máu không xuống dưới 1 (`p.undyUntil`), chạy +70%.
- Vũ khí `daidao`, trang phục `COSTUMES.thachphong`.
- Chưa kiểm: hình ảnh trong trình duyệt, sàn máu 1 của Z khi nhận đòn chí tử.

## Akali (Liên Minh Huyền Thoại, nhóm `lol`)

- Q `cone` (cờ `fan`), E `smoke` (`lotusSmoke`), C `flipmark` (bấm 2 lần: `lotusFlip` / `lotusLeap`), Z `twindash` (bấm 2 lần: `twinDash`).
- Vũ khí `thietphien` (quạt thứ hai nằm trong trang phục).
- Chưa kiểm hình ảnh trong trình duyệt.

## Chưa kiểm được / có thể cần chỉnh

- Toàn bộ phần hình ảnh mới (vũ công, dáng thư ký, xe lăn, Yone) chưa ai xem trong trình duyệt.
- Z của Yone kéo boss: chưa thử trong trận thật (boss demo bất tử nên không kéo được).
- Chân Yone có thể lòi ra khỏi gấu váy hakama khi chạy.
- Chưa thử với người chơi thật bị Tú Sena kéo (tin `yank`), vì người xem demo bất tử.
