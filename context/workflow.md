# Quy trình làm việc

## Người dùng

- Viết tiếng Việt; trả lời bằng tiếng Việt.
- Cho toàn quyền chạy lệnh, không muốn bị hỏi xác nhận. `.claude/settings.local.json` (đã gitignore) cho phép sẵn Bash, PowerShell, Edit, Write, Read.
- **Chỉ commit/push khi người dùng nói "commit" / "push"**. Commit thẳng lên `main`.
- Thường gửi ảnh mẫu để chỉnh ngoại hình (mặt, trang phục) – dựng theo phong cách toon của game, không cần giống ảnh chụp.

## Sửa code

- Máy Windows, không có Python. Sửa file bằng script Node trong thư mục scratchpad với một trình thay thế chuỗi:
  - Đọc file, đổi CRLF → LF, mỗi lần thay phải khớp **đúng 1** chỗ (không thì báo lỗi), ghi lại giữ nguyên kiểu xuống dòng.
  - Các file trộn CRLF/LF; git cảnh báo "LF will be replaced by CRLF" là bình thường, diff vẫn gọn.
- Trước khi commit, kiểm tra trùng tên hàm trong `main.js` (từng có lỗi trùng `breathFx` làm main.js không chạy):
  `grep -oE "^function [a-zA-Z0-9_]+" public/main.js | sort | uniq -d`

## Kiểm tra cú pháp

```bash
node --experimental-default-type=module --check public/main.js   # và character.js, costumes.js, heads.js, maps.js
node --check public/shared.js
node --check server.js
```

## Chạy thử không cần trình duyệt

- Bật server phụ: `PORT=3123 node server.js > "$TEMP/srv.log" 2>&1 &`
- Script WebSocket (`node --experimental-websocket test.js`) gửi:
  - `{t:'bdemo', bt:'<boss>', profile:{ outfit:'<nhân vật>' }}` – phòng demo boss: mình bất tử, có 2 hình nhân 5000 máu, **boss bất tử** (muốn đo sát thương thì nhắm vào hình nhân).
  - `{t:'bdcast', i}` – bắt boss tung chiêu thứ i.
  - `{t:'st', …}` để đứng sát mục tiêu, rồi `{t:'sp'}`, `{t:'sp', r:1}`, `{t:'spc'}`, `{t:'z'}` kèm `y` (hướng).
  - In ra các tin `sp`, `spc`, `zsk`, `hit`, `bsk`, `bskx`, `yank`… để kiểm.
- Tắt server: PowerShell `Get-NetTCPConnection -LocalPort 3123 -State Listen | % { Stop-Process -Id $_.OwningProcess -Force }`.
- Không có công cụ trình duyệt: phần hình ảnh luôn cần người dùng tự xem.

## Commit

```bash
git add -A && git commit -m "<mô tả tiếng Anh>

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
git fetch && git status -sb      # nếu remote đi trước: git rebase origin/main, kiểm tra lại cú pháp
git push origin main
```

Người khác cũng đẩy lên `main` (ví dụ thêm Alistar, Zed, Superman), nên luôn `fetch` trước khi push.
