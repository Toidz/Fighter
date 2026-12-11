# Quy tắc code

## Kiến trúc

1. **Server quyết định sát thương.** Mọi sát thương, hiệu ứng, máu, giáp đều tính ở `server.js` qua `damage()` và các hàm `areaHit`, `beamHit`, `meleeHit`. Client chỉ vẽ hiệu ứng.
2. Vị trí người chơi do client lái. Muốn dời người chơi từ server thì dùng `pullTo` (tin `yank`), không gán thẳng `x/z` cho người chơi.
3. Server không dùng thư viện ngoài (giữ `package.json` không có dependencies). Client chỉ dùng Three.js.
4. Số liệu chiêu (cd, dmg, tầm, thời gian) đặt trong `SPECIALS` ở `public/shared.js`, không viết cứng trong code xử lý.
5. Tái dùng `kind` và hàm có sẵn trước khi viết mới (vd Yone dùng lại `steel`, `yaStack`, `yaReady` của Yasuo).

## Sửa file

6. Thay chuỗi phải khớp **đúng một chỗ**. Giữ nguyên kiểu xuống dòng (CRLF/LF) của file.
7. Không đổi tên hay xóa khóa cũ đang được dùng (vd vũ khí `tuchay`) – người chơi khác có thể đang giữ dữ liệu đó.
8. Không đặt hai hàm cùng tên ở cấp trên cùng của `main.js` (sẽ làm cả game không chạy).

## Trước khi báo xong

9. Chạy kiểm tra cú pháp cho mọi file đã sửa:
   - `node --experimental-default-type=module --check public/<file>.js`
   - `node --check server.js public/shared.js`
10. Chạy kiểm tra trùng tên hàm:
   - `grep -oE "^function [a-zA-Z0-9_]+" public/main.js | sort | uniq -d` (phải rỗng).
11. Logic mới ở server: chạy thử bằng script WebSocket trên cổng phụ (3123), xem log server không có lỗi, rồi tắt server.
12. `meleeHit` trả **Set** → kiểm tra bằng `.size`; `beamHit` trả mảng → kiểm tra bằng `.length`.
