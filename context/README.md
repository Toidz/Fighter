# Ngữ cảnh dự án – Anime Brawl 3D

Thư mục này ghi lại ngữ cảnh làm việc để một phiên mới (người hoặc Claude) nắm nhanh dự án mà không phải đọc lại toàn bộ code.
Cập nhật lần cuối: 2026-12-11 (sau commit `bd2edb1`).

| File | Nội dung |
|------|----------|
| [architecture.md](architecture.md) | Cấu trúc code, luồng client ↔ server, các bảng dữ liệu chính |
| [adding-content.md](adding-content.md) | Công thức thêm nhân vật cosplay, boss, map, đệ tử (minion) |
| [workflow.md](workflow.md) | Cách sửa file, kiểm tra cú pháp, chạy thử, commit/push; thói quen của người dùng |
| [recent-work.md](recent-work.md) | Nhật ký các việc gần đây và điểm còn chưa kiểm được |
| [../rules/](../rules/README.md) | Quy tắc bắt buộc (code, gameplay, nội dung, git, giao tiếp) |

## Tóm tắt một dòng

Game đánh nhau 3D nhiều người chơi trên trình duyệt: client Three.js (`public/`), server Node.js thuần không thư viện (`server.js`, WebSocket tự viết). Server quyết định sát thương, quái, boss; client tự lái vị trí người chơi.

## Repo

- GitHub: `https://github.com/Toidz/Fighter.git`, nhánh `main` (làm thẳng trên main, không mở PR).
- Deploy: Render (`render.yaml`, `node server.js`).
- Chạy local: `node server.js` → <http://localhost:3000> (đổi cổng bằng biến `PORT`).
