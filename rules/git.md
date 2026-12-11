# Quy tắc git

1. **Chỉ commit hoặc push khi người dùng yêu cầu** ("commit", "push").
2. Làm thẳng trên nhánh `main`, không mở PR.
3. Lời commit viết bằng tiếng Anh, tóm tắt các thay đổi. Dòng cuối luôn là:
   `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`
4. Trước khi push:
   - Chạy `git fetch`.
   - Nếu remote đã có commit mới thì `git rebase origin/main`, rồi chạy lại kiểm tra cú pháp.
   - Có người khác cũng đẩy lên `main`.
5. Không commit `.claude/settings.local.json` (đã có trong `.gitignore`) hoặc file chứa bí mật.
6. Không dùng `--force`, `--no-verify`, `reset --hard` nếu người dùng không yêu cầu.
