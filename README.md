# ANIME BRAWL 3D – Đấu trường anime nhiều người chơi

Game 3D chạy trên trình duyệt (Three.js), server Node.js **không cần cài thêm thư viện nào**.

## Chạy game

```bash
cd anime-brawl
node server.js          # cần Node.js 16 trở lên
```

Mở trình duyệt: <http://localhost:3000>

- **Chơi cùng bạn bè trong mạng LAN/WiFi:** server in ra địa chỉ dạng `http://192.168.x.x:3000`, mọi người mở địa chỉ đó.
- **Chơi qua Internet:** deploy thư mục này lên VPS/Render/Railway… (chạy `node server.js`, biến môi trường `PORT` để đổi cổng), hoặc dùng ngrok / cloudflared để mở cổng.
- Máy cần có Internet ở lần chạy đầu để tải Three.js từ CDN. **Chạy offline:** tải `https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js` và lưu thành `public/lib/three.module.js` – server sẽ tự dùng bản này.

## Cách chơi

1. Tab **Nhân vật**: đặt tên, giới tính, **46 trang phục** (17 bộ thường, 4 nhân vật "Anh em" và 25 bộ cosplay có chiêu đặc biệt, chọn là đổi luôn tóc/màu cho hợp), **16 kiểu tóc**, màu tóc/mắt/da, màu đồ, phụ kiện (kính, băng đô, tai mèo, khẩu trang, nón lá). Bảng bên phải là **trạng thái nhân vật** + nút thử đòn/khiên/chạy. Kéo chuột để xoay nhân vật.
2. Tab **Kho vũ khí**: chỉ để xem **25 vũ khí** và **8 kỹ năng thần thoại** có thể nhận trong trận. **Không chọn trang bị trước trận** – ai cũng vào trận tay không.
3. Tab **Trận đấu**: chọn địa điểm (Bãi biển, Khu phố, Nghĩa trang, Công viên, Quán trà đá), **chế độ chơi** (Solo / 2 đội / 4 đội), số người tối đa (2–12), rồi **Tạo phòng** (người khác vào bằng danh sách phòng hoặc mã 4 số) hoặc **Vào trận ngay với bot** để chơi một mình.
4. Trong phòng chờ, chủ phòng đổi map, chế độ, số người, thêm/bớt bot rồi bấm **Bắt đầu**. Ở chế độ đội, bấm nút **Đội …** cạnh tên mình để đổi đội (chủ phòng đổi được đội cho bot).

**Mỗi người chỉ có 1 mạng** – hết máu là ra. **Muốn thắng phải hạ được boss VÀ là người (hoặc đội) sống sót cuối cùng.** Nếu tất cả người chơi đều gục khi boss còn sống, boss thắng. Chế độ đội: không đánh trúng đồng đội, đồng đội có tên màu đội và chấm xanh trên bản đồ nhỏ, cả đội xuất phát cạnh nhau. Người bị loại có thể xem tiếp (nhấp chuột để đổi người xem).

## Trong trận

- **Bản đồ lớn** (rộng ~140 m) có **6–10 ngôi nhà** (vào được qua cửa; khi bạn ở trong nhà, tường mờ và mái ẩn đi). Góc trái màn hình có **bản đồ nhỏ**.
- **Cục máu đỏ ❤️** (khoảng 13 cục/map): đi vào để hồi 35 máu (hồi sinh sau 25 giây; đầy máu thì không nhặt).
- **Đạn 🔸**: vũ khí tầm xa mới nhận từ rương có **5 lượt bắn**. Đi vào **hộp đạn cam** (20 hộp/map, hồi sau 20 giây) để nhận ngẫu nhiên 1–5 viên, tối đa 30 viên mỗi vũ khí. Hết đạn thì chỉ đập được bằng báng (sát thương như tay không). Vũ khí rơi xuống đất giữ nguyên số đạn.
- **Rương vàng 🎁** (30+ rương/map, hồi sau 30 giây): đứng gần và **bấm E** để mở, nhận **1 vũ khí ngẫu nhiên**. Mang tối đa 2 vũ khí: còn ô trống thì vào ô trống; đã đủ 2 thì **vũ khí đang cầm bị thay** và **rơi xuống đất** – đứng gần và bấm **E** để nhặt. Người chết cũng làm rơi vũ khí của mình.
- **7 súng mới** (chỉ có trong rương): Súng lục 🤠, Tiểu liên 💨, Súng trường 🪖, Súng bắn tỉa 🔭 (hiếm, ống ngắm x6, sát thương 100 = 5 lần súng thường, tầm 300 m), Súng tên lửa 🚀 (hiếm, nổ diện rộng), Súng phóng lựu 💣 (bắn vòng cung, nổ), Súng laser ⚡.
- **Chỉ số gốc** của mọi nhân vật: ❤️ Máu **500**, ⚔️ Tấn công **30**, 🛡️ Phòng thủ **30**. Sát thương = sát thương vũ khí/chiêu × 5 × (Tấn công / 30); sát thương nhận × 100 / (100 + Phòng thủ).
- **Rương chỉ số xanh tím 🟦** (16 rương/map, hồi sau 40 giây): tăng **ngẫu nhiên** 1 chỉ số thêm 10% chỉ số gốc – ❤️ Máu +50, ⚔️ Tấn công +3, 🛡️ Phòng thủ +3, 👟 Di chuyển +10% – **không giới hạn**. Bảng chỉ số ở góc trái màn hình.
- **Tầm bắn** vũ khí tầm xa: 50 m (súng săn) – 150 m (laser), súng bắn tỉa 300 m.
- **Rương thần thoại đỏ 🟥** (5 rương/map, hồi sau 90 giây): nhận 1 **kỹ năng**. Có **2 ô kỹ năng: F và G** (ô trống được điền trước, đủ 2 ô thì thay luân phiên), mỗi ô hồi chiêu 7 giây riêng: 🧟 Triệu hồi 7 xác sống (tự tìm kẻ địch gần nhất, kể cả boss, trong 16 giây), 🔥 Cầu lửa (nổ diện rộng), 💠 **Khiên bất bại** (miễn mọi đòn tấn công trong 5 giây), 🌊 **Chưởng Kamehameha** (gồng 0.7 giây rồi phóng luồng chưởng xuyên thấu 32 m), 👻 Tàng hình 5 giây (tấn công sẽ lộ diện), 🦘 Nhảy cao, ✨ Dịch chuyển tức thời 11 m, ⚡ Chạy nhanh 4 giây. Mở rương đỏ khác sẽ đổi sang kỹ năng khác.
- **Phương tiện** 🏍️🚗🐎🐕 (14 chỗ đỗ/map, loại xe ngẫu nhiên mỗi trận): bấm **E** để lên/xuống. Xe máy và ô tô chạy nhanh nhất và **tông** người gây sát thương; ô tô giảm 50% sát thương nhận nhưng không đánh được khi lái; ngựa và chó nhảy được (Space) và vẫn đánh được khi cưỡi.
- Không còn thông báo khi nhặt đồ – ô vũ khí / kỹ năng / chỉ số trên HUD sẽ nháy sáng thay vào đó.
- **Mỗi bản đồ có 1 boss riêng** canh giữa bản đồ: 🏖️ Bãi biển – 🐉 **Rồng Lửa** (phun lửa, bay lên bổ nhào, mưa cầu lửa; rơi Trượng Hỏa Long) · 🏙️ Khu phố – ⚡ **Chiến Thần Kim Quang** (chưởng năng lượng, dịch chuyển ra sau lưng đấm, loạt cầu năng lượng; rơi Găng Kim Quang) · 🌲 Công viên – 🧊 **Rồng Băng** (hơi thở băng, vòng băng giá, mưa băng nhọn – đều làm chậm; rơi Trượng Băng Long) · 🍵 Quán trà đá – 🐒 **Tôn Ngộ Không** (phân thân, Gậy Như Ý quét vòng, cân đẩu vân; rơi Gậy Như Ý) · ⚰️ Nghĩa trang – 👹 **Quỷ Vương**: máu = (600 + 320 × số người chơi) × 2, sát thương tăng 15% cho mỗi người chơi thêm (tối đa ×1.9) rồi × 2, chỉnh hệ số `power` trong bảng `BOSS` ở `server.js`, to gấp đôi, cầm **Búa Quỷ Vương**, có 3 kỹ năng riêng – **Đập đất** (vòng đỏ dưới chân, nhảy lên để né), **Mưa thiên thạch** (vòng cam dưới chân người chơi), **Lao tới** (vệt đỏ phía trước). Dưới 40% máu boss **nổi giận** (nhanh hơn, ra chiêu dày hơn). Hạ boss rơi **Búa Quỷ Vương 👹** (vũ khí huyền thoại: 75 sát thương, mỗi nhát tạo sóng lửa diện rộng) + 1 vũ khí hiếm + 1 rương thần thoại.
- **Điện thoại:** nút **Ẩn menu / Hiện menu** ở màn hình chính và phòng chờ; vuốt để xoay nhân vật.
- **Anh Đạt** (cởi trần 6 múi): **E – Thiết quyền** lao tới đấm gấp 10 lần, **R – Giáng long cước** nhảy tới đạp xuống gấp 5 lần đòn của vũ khí đang cầm (cộng chỉ số ⚔️ Tấn công), tầm 18 m. Đứng gần rương/vũ khí/xe thì R vẫn là tương tác; có thể bấm thẳng ô R trên màn hình cảm ứng.
- **Anh Tiền** (áo polo trắng, cầm bình rượu): **E – Bình rượu nổ** ném vòng cung, nổ lửa và hất văng mục tiêu; **R – Chan đê!** hét lớn làm choáng mọi kẻ địch trong 8 m (người chơi 2 giây, quái/boss cũng bị choáng).
- **Chiêu nhân vật – phím 3 và 4:** Anh em và cả 25 bộ cosplay anime đều có 2 chiêu (trang phục thường không có). Các chiêu này mạnh hơn 30% so với trước; kỹ năng thần thoại nhặt trên map (C / V) cũng mạnh hơn: Cầu lửa 55, Kamehameha 75, xác sống đánh 14.
- **Phím F – Uống bia 🍺** (mọi nhân vật, hồi chiêu 20 giây): giải choáng, đóng băng, làm chậm, thiêu đốt / chảy máu và giảm tấn công; dùng được ngay cả khi đang bị choáng.
- **Cục máu** to gấp 1,5 lần cho dễ thấy, hồi 175 máu. Không còn thông báo chữ hiện giữa màn hình trong trận. Sức boss giảm (hệ số `power` 1,5).
- **Map 🏜️ Sa mạc – Boss 🛡️ K'Sante** (giống tướng trong Liên Minh Huyền Thoại): *Lướt khiên* (lướt tới, tạo giáp chặn 12% máu trong 4 giây), *Mở đường* (gồng 1 giây giảm 60% sát thương nhận rồi lao tới đẩy văng + choáng 1,5 giây), *Tất tay* (đổi dạng đấu sĩ → sát thủ 10 giây: sát thương gấp 3, chạy nhanh hơn, nhận thêm 20% sát thương). Hạ được rơi *Khiên Ntofo*.
- **Map 🌺 Rừng hoa – Boss 🌸 Em Iu** (cao, kính râm mắt mèo, tóc nâu dài ánh đồng, áo hở rốn + váy đỏ, cầm trường kiếm): *Nhảy chém* (nhảy tới mục tiêu chém mạnh 2 nhát, hạ được mục tiêu thì hồi chiêu ngay), *Xoay kiếm* (xoay tròn chém xung quanh 5 giây, chạy nhanh hơn, có giáp ảo 10% máu), *Tàng hình* 5 giây, *Sát kiếm* (chém hình quạt, kẻ trúng mất 10% máu tối đa mỗi giây trong 4 giây, hồi chiêu 10 giây; uống bia để giải). Map rừng nhiều cây cổ thụ, cây hoa tím/đỏ/vàng, bụi hoa, cổng hoa và cánh hoa rơi. Hạ được rơi *Kiếm Hoa Anh Đào*.
- **Anh Hoàng** (đeo kính gọng bạc, mặc đồ thể thao Yonex, cầm vợt cầu lông): **E – Đập cầu sấm sét** nhảy lên đập quả cầu cực mạnh, nổ và choáng; **R – Ném vợt** ném vợt xoay xuyên qua nhiều kẻ địch, làm chậm.
- **Thông tin boss:** ở tab Trận đấu (và phòng chờ) bấm **Xem thông tin** để xem mô hình 3D, chỉ số theo số người, kỹ năng và phần thưởng của từng boss.
- **Máu đồng đội:** ở chế độ 2 đội / 4 đội, màn hình chơi có bảng máu của từng đồng đội.
- **Map 🏢 Công ty – Boss 👔 Anh Thuận** (không có xe): *Ánh Nhìn Chết Người* (tuyệt kỹ, mất 50% máu tối đa, né khỏi vùng đỏ trước mặt boss), *ném màn hình laptop* (3 chiếc, nổ lan), *hét lớn* (choáng 2,2 giây trong 11 m, đỡ khiên hoặc chạy ra xa), *dịch chuyển áp sát* (10 giây/lần hiện ra sau lưng người chơi), *gọi 4 cô thư ký* (20 giây/lần; ném bút, sách, bình nước; máu, sức đánh, tốc chạy, phòng thủ = 1/4 sếp; cô nào có mặt từ 20 giây được hồi 30% máu mỗi khi sếp ra chiêu), hồi 2,5% máu mỗi lần đánh trúng người chơi và **giảm 50% sát thương từ vũ khí tầm xa**. Boss và quái giờ biết tìm đường vòng qua tường / ra cửa thay vì kẹt trong nhà. Hạ được sẽ rơi *Laptop của Sếp*.
- **Boss tự săn mồi:** 25 giây đầu trận boss chỉ đánh kẻ lại gần (18 m) hoặc đã đánh nó; sau đó nó tự đi tìm **mục tiêu gần nhất** khắp bản đồ.
- **Tuyệt kỹ boss** (lần đầu sau 15 giây, hồi 24 giây; có chữ báo trên màn hình và vùng cảnh báo): trúng mất **70% máu tối đa**, bỏ qua khiên đỡ, phòng thủ và giáp xe (Khiên bất bại vẫn chặn được). 👹 Diệt Thế Chấn (nhảy để né) · 🐉 Thiên Hỏa Diệt Thế · 🧊 Kỷ Băng Hà (nhảy để né, đóng băng) · ⚡ Chưởng Tối Thượng · 🐒 Định Hải Thần Châm.
- **Hiệu ứng từ đòn boss** (đỡ bằng khiên thì không dính): 👹 chảy máu + boss hồi máu · 🐉 chảy máu + giảm tấn công · 🧊 làm chậm, hơi thở/vòng băng còn đóng băng · ⚡ giảm tấn công + giảm tốc chạy · 🐒 làm chậm + boss hồi máu. Chảy máu: 4 máu/giây. Giảm tấn công: còn 60% sát thương.

## Trang phục cosplay và chiêu đặc biệt

**🗼 Trinh sát diệt khổng lồ**

| Trang phục | Chiêu (E) | Tác dụng | Hồi |
|---|---|---|---|
| 🪽 Lính trinh sát | Hoá khổng lồ | Biến lớn 9 giây: +80% sát thương, giảm 40% sát thương nhận, hồi 30 máu. | 24s |
| 🧣 Nữ binh khăn đỏ | Trảm xoáy khăn đỏ | Lướt 12 m chém xuyên, gây chảy máu. | 11s |
| 🌪️ Đội trưởng song kiếm | Lốc kiếm cơ động | Xoay như lốc lao 15 m, chém 3 lần liên tiếp. | 13s |
| 👊 Khổng lồ cuồng nộ | Gầm thét địa chấn | Giậm đất nổ tung bán kính 7 m, hất văng và làm chậm. | 14s |
| 💎 Nữ khổng lồ pha lê | Kết tinh phản kích | Bọc tinh thể miễn sát thương 2.5 giây và nổ mảnh pha lê. | 18s |

**🐉 Võ sĩ khí công**

| Trang phục | Chiêu (E) | Tác dụng | Hồi |
|---|---|---|---|
| 🥋 Võ sĩ cam | Sóng khí công | Gồng khí rồi phóng luồng sóng xanh dài 30 m. | 14s |
| 🟢 Chiến binh da xanh | Tia khoan xoắn ốc | Gồng lâu, tia mảnh cực xa 42 m, sát thương rất lớn. | 15s |
| 🐈 Thần mèo huỷ diệt | Cầu huỷ diệt | Ném quả cầu khổng lồ bay chậm, nổ rộng 5 m. | 18s |
| 🟠 Tiểu võ tăng | Đĩa khí cắt | Đĩa năng lượng xuyên qua mọi kẻ địch, gây chảy máu. | 10s |
| 📘 Võ sinh áo tím | Chưởng hai tay bùng nổ | Gồng 1 giây, phóng luồng chưởng siêu rộng. | 17s |

**🏴‍☠️ Băng hải tặc**

| Trang phục | Chiêu (E) | Tác dụng | Hồi |
|---|---|---|---|
| 👒 Hải tặc mũ rơm | Đấm cao su liên hoàn | Cánh tay co giãn đấm 5 phát liên tiếp, tầm 8 m. | 11s |
| ⚔️ Kiếm sĩ tam đao | Tam kiếm cuồng phong | Phóng 3 luồng kiếm khí xuyên qua kẻ địch. | 12s |
| 🦌 Bác sĩ tuần lộc | Quái thú hoá | Biến thành quái thú 9 giây: trâu hơn, đánh mạnh, hồi 45 máu. | 22s |
| 🌩️ Hoa tiêu sấm sét | Sấm sét giáng trời | Gọi sét đánh tối đa 4 kẻ địch trong 22 m, làm choáng. | 14s |
| 🔥 Đầu bếp cước lửa | Cước hoả diệm | Cú đá rực lửa lao 10 m, hất văng và gây bỏng. | 11s |

**🍥 Làng nhẫn giả**

| Trang phục | Chiêu (E) | Tác dụng | Hồi |
|---|---|---|---|
| 🦊 Ninja áo cam | Cầu xoáy lốc | Lao tới ấn cầu xoáy, nổ ở điểm đến và hất văng. | 13s |
| ⚡ Nhẫn giả lôi kiếm | Lôi kiếm xuyên tâm | Lướt 13 m mang điện, làm choáng kẻ trúng đòn. | 13s |
| 🐦 Nhẫn giả mây đỏ | Hắc hoả | Ngọn lửa đen nổ lan, thiêu đốt 7 giây. | 14s |
| 🌸 Nữ y nhẫn | Quyền phá địa | Đấm vỡ mặt đất quanh mình và hồi 30 máu. | 14s |
| 📕 Nhẫn giả tóc bạc | Lôi thiết trảm | Lướt cực xa 16 m, làm đối thủ giảm tấn công. | 12s |

**👺 Kiếm sĩ diệt quỷ**

| Trang phục | Chiêu (E) | Tác dụng | Hồi |
|---|---|---|---|
| 🌊 Kiếm sĩ thuỷ | Thuỷ kiếm xoay vòng | Vòng nước chém quét rộng, làm chậm. | 11s |
| 🐗 Kiếm sĩ đầu heo | Nanh thú loạn trảm | Song kiếm chém loạn 4 nhịp quanh người, gây chảy máu. | 12s |
| 🌟 Kiếm sĩ lôi | Nhất thiểm lôi quang | Thủ thế rồi chớp 19 m, chém một đường chí mạng. | 14s |
| 🔆 Viêm trụ | Viêm hổ bộc phá | Lao tới như hổ lửa, quét rộng và thiêu đốt. | 15s |
| 🎋 Thiếu nữ quỷ | Huyết viêm bùng nổ | Lửa máu bùng nổ quanh mình, thiêu đốt và hồi 35 máu. | 15s |

**🤝 Anh em**

| Nhân vật | Chiêu (3 / 4) | Tác dụng | Hồi |
|---|---|---|---|
| 🍻 Anh Huế | 3: Cạn ly / 4: Một trăm phần trăm! | Hồi đầy 100% máu, 8 giây mạnh hơn, trâu hơn, nhanh hơn / hắt bia phía trước làm chậm và yếu đi. | 20s / 14s |
| 🏋️ Anh Quốc | 3: Ném tạ / 4: Dậm tạ địa chấn | Quả tạ bay vòng cung, nổ rộng, hất văng, gây choáng / nện tạ nổ quanh mình 6,5 m, choáng. | 12s / 15s |
| 💪 Anh Đạt | 3: Thiết quyền / 4: Giáng long cước | Lao tới đấm gấp 10 lần / nhảy tới đạp xuống gấp 5 lần đòn vũ khí đang cầm. | 10s / 14s |
| 🍶 Anh Tiền | 3: Bình rượu nổ / 4: Chan đê! | Ném bình rượu nổ lửa rộng 4,2 m, hất văng / hét làm choáng mọi kẻ địch trong 8 m 2 giây (boss 1 giây). | 11s / 16s |
| 🏸 Anh Hoàng | 3: Đập cầu sấm sét / 4: Ném vợt | Nhảy lên đập cầu nổ rộng 2,4 m, choáng 0,8 giây / vợt xoay bay xuyên mục tiêu, làm chậm 2 giây. | 10s / 12s |

## Điều khiển

| Phím | Tác dụng |
|---|---|
| W A S D | Di chuyển |
| Chuột | Xoay camera / ngắm |
| Chuột trái (giữ) | Tấn công |
| Chuột phải (giữ) | **Ngắm** khi cầm vũ khí tầm xa (zoom, bắn chính xác theo tâm, súng bắn tỉa có ống ngắm) |
| Q (giữ) | Giơ khiên |
| O | Bật/tắt **góc nhìn thứ nhất** (bắn theo đúng tâm màn hình) |
| Space | Nhảy (có thể nhảy lên thùng, ghế thấp) |
| Shift | Lướt nhanh |
| 1 / 2 / Tab / lăn chuột | Đổi vũ khí |
| 3 / 4 | Chiêu thứ nhất / thứ hai của nhân vật |
| E | Mở rương vũ khí / nhặt vũ khí dưới đất / lên – xuống phương tiện |
| C / V | Dùng kỹ năng thần thoại ô 1 / ô 2 |
| F | Uống bia: giải hiệu ứng khống chế, làm chậm, thiêu đốt (hồi chiêu 20 giây) |
| Esc | Tạm dừng |

**Khiên:** đỡ được đòn từ phía trước, giảm 90% sát thương nhưng tốn năng lượng khiên (thanh xanh dưới thanh máu). Khiên vỡ → choáng 1.6 giây. Khiên tự hồi khi hạ xuống. Súng/cung/phi tiêu có hỗ trợ ngắm nhẹ vào kẻ địch gần tâm ngắm.

## Cấu trúc

```
server.js          Server HTTP + WebSocket (tự cài đặt), phòng chơi, sát thương, đạn, khiên, bot
public/index.html  Giao diện menu / phòng chờ / HUD
public/shared.js   Dữ liệu dùng chung: vũ khí, map, va chạm (server và client cùng dùng)
public/main.js     Client: menu, mạng, vòng lặp game, hiệu ứng
public/character.js  Nhân vật anime, trang phục, mô hình 26 vũ khí, khung xương + animation
public/vehicles.js   Mô hình phương tiện: xe máy, ô tô, ngựa, chó
public/maps.js     8 bản đồ
public/icons.js    Ảnh biểu tượng vũ khí chụp từ mô hình 3D
public/costumes.js Mô hình 25 trang phục cosplay + Anh Huế, Anh Quốc, Anh Đạt, Anh Tiền, Anh Hoàng, boss Anh Thuận, boss Em Iu
public/gfx.js      Vật liệu toon (cel-shading), viền đen
```

## Tuỳ chỉnh nhanh

- Cân bằng vũ khí: sửa bảng `WEAPONS` trong `public/shared.js` (sát thương, tầm, hồi chiêu, thời gian animation…).
- Thêm map: thêm mục vào `MAPS` + nhánh trong `genMap()` (shared.js) và `buildMap()` (maps.js).
- Server dùng mô hình "client báo vị trí, server quyết định sát thương/đạn/khiên" nên đủ cho chơi với bạn bè; chưa có chống gian lận vị trí.
