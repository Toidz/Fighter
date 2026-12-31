# Quy tắc thiết kế gameplay

## Nhân vật cosplay

1. Mỗi nhân vật có đủ 4 chiêu: Q (`SPECIALS.<id>`), E (`.r`), C (`.kc`), Z (`.z`, chiêu cuối, hồi lâu nhất).
2. Nhân vật cosplay có vũ khí đặc trưng (`sig: 1, noLoot: 1`) và dùng `SIG_STATS` (20000 máu, 300 tấn công). Sát thương chiêu theo mức chung `BAL` cuối `public/shared.js`, không chỉnh lẻ từng chiêu.
3. Chiêu có điều kiện (cộng dồn, hồn về xác…) phải có tín hiệu trên HUD hoặc hiệu ứng để người chơi biết.

## Khống chế (CC)

4. Không được tạo vòng choáng vô hạn. Đòn choáng lặp lại phải có thời gian miễn trên từng mục tiêu (vd tát của vũ công: 1 lần / 2,5 giây).
5. Tôn trọng `god` và `ccImm`: không kéo, không hất mục tiêu đang miễn khống chế.
6. Hất tung lên boss chỉ còn một nửa thời gian (`knockUp` đã tự xử lý).

## Boss

7. Mỗi chiêu boss có `first` (lần đầu dùng) và `cd`. Chiêu mạnh phải có báo trước (vòng đỏ, câu thoại) để người chơi né được.
8. Quái do boss gọi ra phải có giới hạn số lượng và chết theo boss (`bossDefeated`).
9. Thêm boss thì phải điền đủ `BOSS_INFO` (mô tả, mẹo, danh sách chiêu) để hiện trong menu.
