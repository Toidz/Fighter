# ANIME BRAWL 3D – Đấu trường anime nhiều người chơi

Game 3D chạy trên trình duyệt (Three.js), server Node.js **không cần cài thêm thư viện nào**.

## Chạy game

```bash
cd anime-brawl
node server.js          # cần Node.js 16 trở lên
npm run dev             # chế độ lập trình (Node 22+): lưu file (Ctrl+S) là server tự khởi động lại và trình duyệt tự tải lại trang
```

Mở trình duyệt: <http://localhost:3000>

- **Chơi cùng bạn bè trong mạng LAN/WiFi:** server in ra địa chỉ dạng `http://192.168.x.x:3000`, mọi người mở địa chỉ đó.
- **Chơi qua Internet:** deploy thư mục này lên VPS/Render/Railway… (chạy `node server.js`, biến môi trường `PORT` để đổi cổng), hoặc dùng ngrok / cloudflared để mở cổng.
- Máy cần có Internet ở lần chạy đầu để tải Three.js từ CDN. **Chạy offline:** tải `https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js` và lưu thành `public/lib/three.module.js` – server sẽ tự dùng bản này.

## Cách chơi
2. **Không còn tab Kho vũ khí và không còn nhặt vũ khí trên bản đồ**: nhân vật anime vào trận đã cầm sẵn vũ khí đặc trưng; bản đồ không còn rương vàng (rương vũ khí), hộp đạn hay vũ khí rơi.
1. Tab **Nhân vật**: đặt tên, giới tính, **46 trang phục** (17 bộ thường, 4 nhân vật "Anh em" và 25 bộ cosplay có chiêu đặc biệt, chọn là đổi luôn tóc/màu cho hợp), **16 kiểu tóc**, màu tóc/mắt/da, màu đồ, phụ kiện (kính, băng đô, tai mèo, khẩu trang, nón lá). Bảng bên phải là **trạng thái nhân vật** + nút thử đòn/khiên/chạy. Kéo chuột để xoay nhân vật.
2. Tab **Kho vũ khí**: chỉ để xem **25 vũ khí** và **8 kỹ năng thần thoại** có thể nhận trong trận. **Không chọn trang bị trước trận** – ai cũng vào trận tay không.
3. Tab **Trận đấu**: chọn địa điểm (Bãi biển, Khu phố, Nghĩa trang, Công viên, Quán trà đá), **chế độ chơi** (Solo / 2 đội / 4 đội), số người tối đa (2–12), rồi **Tạo phòng** (người khác vào bằng danh sách phòng hoặc mã 4 số) hoặc **Vào trận ngay với bot** để chơi một mình.
4. Trong phòng chờ, chủ phòng đổi map, chế độ, số người, thêm/bớt bot rồi bấm **Bắt đầu**. Ở chế độ đội, bấm nút **Đội …** cạnh tên mình để đổi đội (chủ phòng đổi được đội cho bot).

**Mỗi người chỉ có 1 mạng** – hết máu là ra. **Muốn thắng phải hạ được boss VÀ là người (hoặc đội) sống sót cuối cùng.** Nếu tất cả người chơi đều gục khi boss còn sống, boss thắng. Chế độ đội: không đánh trúng đồng đội, đồng đội có tên màu đội và chấm xanh trên bản đồ nhỏ, cả đội xuất phát cạnh nhau. Người bị loại có thể xem tiếp (nhấp chuột để đổi người xem).

## Trong trận

- **Map 🧟 Vùng Đất Chết (Zombie Apocalypse)** – chiến dịch hợp tác, cả phòng một đội, chơi 1 mình cũng được (khuyên dùng "Vào trận ngay với bot"). 6 khu 60×60 m: Residential (nam) → Downtown (giữa) → Military Base (bắc) → Subway (tây) → Laboratory (đông) → Dead Zone (đông bắc). Mỗi khu: làm nhiệm vụ (cứu người, lấy linh kiện, tải dữ liệu, bật cầu dao, lấy mẫu, phá ổ lây nhiễm) + hạ đủ zombie → 2 đợt **Zombie Wave** → **Boss** → mở cổng khu kế. 8 loại zombie: Walker, Runner, Tank, Bloater (nổ, để lại vũng độc), Screamer (gọi thêm, làm lộ vị trí), Armored, Crawler (phục kích), Abomination. 6 boss: 🦍 The Brute, 👸 Screamer Queen, 🎖️ Colonel Mutant, 🕷️ Tunnel Stalker (độn thổ, tàng hình), ☣️ Biohazard Experiment (vũng độc, tái tạo, biến hình), 💀 The Apocalypse (3 giai đoạn, phá 3 điểm yếu). Có **nhà an toàn** (hồi máu, giảm nhiễm), **cục máu** và **rương chỉ số** rải khắp các khu (mạnh gấp 1,5), bảng KDA đếm số zombie đã diệt, **nhiễm virus** (đầy 100% thì tụt máu), **mạng chung** (hồi sinh sau 8 giây), **chế tạo** bằng linh kiện (phím **4** thuốc, **5** đạn, **6** bẫy nổ), **ngày / đêm** (đêm zombie mạnh hơn), tiếng súng kéo zombie tới.
- **Bản đồ lớn** (rộng ~140 m) có **6–10 ngôi nhà** (vào được qua cửa; khi bạn ở trong nhà, tường mờ và mái ẩn đi). Góc trái màn hình có **bản đồ nhỏ**.
- **Cục máu đỏ ❤️**: số cục = số người trong trận × 3 (kể cả bot), xuất hiện ở chỗ ngẫu nhiên; cứ 20 giây lại bổ sung cho đủ. Đi vào để hồi máu (đầy máu thì không nhặt). Riêng **map Hành tinh Titan (boss Thanos)**: số cục = số người × 7, bổ sung mỗi 10 giây, mỗi cục hồi 250 máu.
- **Rương kỹ năng (đỏ)**: đứng gần bấm **F** mới nhận kỹ năng.
- **Xem demo:** ở tab Nhân vật (trên điện thoại nằm cuối tab) có nút xem demo từng chiêu; bảng Thông tin boss có nút demo cho đánh thường và từng chiêu của boss (phòng riêng, bạn bất tử, boss đánh vào hình nhân).
- **7 súng mới** (chỉ có trong rương): Súng lục 🤠, Tiểu liên 💨, Súng trường 🪖, Súng bắn tỉa 🔭 (hiếm, ống ngắm x6, sát thương 100 = 5 lần súng thường, tầm 300 m), Súng tên lửa 🚀 (hiếm, nổ diện rộng), Súng phóng lựu 💣 (bắn vòng cung, nổ), Súng laser ⚡.
- **Chỉ số gốc** của mọi nhân vật: ❤️ Máu **500**, ⚔️ Tấn công **30**, 🛡️ Phòng thủ **30**. Sát thương = sát thương vũ khí/chiêu × 5 × (Tấn công / 30); sát thương nhận × 100 / (100 + Phòng thủ).
- **Rương chỉ số xanh tím 🟦** (16 rương/map, hồi sau 40 giây): tăng **ngẫu nhiên** 1 chỉ số thêm **10% chỉ số hiện tại** (cộng dồn: nhặt càng nhiều càng tăng mạnh) – ❤️ Máu, ⚔️ Tấn công, 🛡️ Phòng thủ, 👟 Di chuyển +10% (tối đa +50%) – **không giới hạn**. Ví dụ nhân vật anime 7000 máu: +700, rồi +770, +847… Bảng chỉ số ở góc trái màn hình.
- **Tầm bắn** vũ khí tầm xa: 50 m (súng săn) – 150 m (laser), súng bắn tỉa 300 m.
- **Rương thần thoại đỏ 🟥** (5 rương/map, hồi sau 90 giây): nhận 1 **kỹ năng**. Có **2 ô kỹ năng: F và G** (ô trống được điền trước, đủ 2 ô thì thay luân phiên), mỗi ô hồi chiêu 7 giây riêng: 🧟 Triệu hồi 7 xác sống (tự tìm kẻ địch gần nhất, kể cả boss, trong 16 giây), 🔥 Cầu lửa (nổ diện rộng), 💠 **Khiên bất bại** (miễn mọi đòn tấn công trong 5 giây), 🌊 **Chưởng Kamehameha** (gồng 0.7 giây rồi phóng luồng chưởng xuyên thấu 32 m), 👻 Tàng hình 5 giây (tấn công sẽ lộ diện), 🦘 Nhảy cao, ✨ Dịch chuyển tức thời 11 m, ⚡ Chạy nhanh 4 giây. Mở rương đỏ khác sẽ đổi sang kỹ năng khác.
- **Phương tiện** 🏍️🚗🐎🐕 (14 chỗ đỗ/map, loại xe ngẫu nhiên mỗi trận): bấm **E** để lên/xuống. Xe máy và ô tô chạy nhanh nhất và **tông** người gây sát thương; ô tô giảm 50% sát thương nhận nhưng không đánh được khi lái; ngựa và chó nhảy được (Space) và vẫn đánh được khi cưỡi.
- **Võ đài Thiên hạ đệ nhất:** mỗi người được bốc ngẫu nhiên 3 nhân vật nguyên tác có đủ chiêu Q, E, C (17000 máu) và bấm chọn 1; nút 🎲 đổi 3 nhân vật khác. Bot tự lấy nhân vật đầu tiên. Chọn xong bấm Sẵn sàng.
- **Thanh kỹ năng:** ô C nằm trước ô Z.
- **Di chuyển:** bấm Space lần nữa khi đang trên không để nhảy lần 2. Đi thẳng vào tường hoặc vật cao thì tự trèo lên; đứng và đi lại được trên nóc nhà, đỉnh vật cản.
- Không còn thông báo khi nhặt đồ – ô vũ khí / kỹ năng / chỉ số trên HUD sẽ nháy sáng thay vào đó.
- **Mỗi bản đồ có 1 boss riêng** canh giữa bản đồ: 🏖️ Bãi biển – 🐉 **Rồng Lửa** (phun lửa, bay lên bổ nhào, mưa cầu lửa; rơi Trượng Hỏa Long) · 🏙️ Khu phố – ⚡ **Chiến Thần Kim Quang** (chưởng năng lượng, dịch chuyển ra sau lưng đấm, loạt cầu năng lượng; rơi Găng Kim Quang) · 🌲 Công viên – 🧊 **Rồng Băng** (hơi thở băng, vòng băng giá, mưa băng nhọn – đều làm chậm; rơi Trượng Băng Long) · 🍵 Quán trà đá – 🐒 **Tôn Ngộ Không** (phân thân, Gậy Như Ý quét vòng, cân đẩu vân; rơi Gậy Như Ý) · ⚰️ Nghĩa trang – 👹 **Quỷ Vương**: **máu = tổng máu của mọi người chơi trong map × 3, tấn công = tổng tấn công × 1,5, phòng thủ = tổng phòng thủ × 1** (chỉnh ở `BOSS.hpMul`, `atkMul`, `defMul` trong `server.js`), to gấp đôi, cầm **Búa Quỷ Vương**, có 3 kỹ năng riêng – **Đập đất** (vòng đỏ dưới chân, nhảy lên để né), **Mưa thiên thạch** (vòng cam dưới chân người chơi), **Lao tới** (vệt đỏ phía trước). Dưới 40% máu boss **nổi giận** (nhanh hơn, ra chiêu dày hơn). Hạ boss rơi **Búa Quỷ Vương 👹** (vũ khí huyền thoại: 75 sát thương, mỗi nhát tạo sóng lửa diện rộng) + 1 vũ khí hiếm + 1 rương thần thoại.
- **Menu:** nút **Ẩn menu / Hiện menu** ở màn hình chính và phòng chờ (cả máy tính lẫn điện thoại); trên điện thoại vuốt để xoay nhân vật.
- **Chọn nhân vật:** ô **tìm kiếm** (gõ không dấu được; tìm theo tên, bộ truyện, tên chiêu). Bấm tiêu đề một bộ để **gấp / mở** nhóm đó, hoặc nút **Thu gọn tất cả**; trạng thái được nhớ cho lần sau.
- **🦸 Superman (nhóm DC):** Q bắn laze từ mắt liên tục 6 giây (tia đi theo hướng nhìn), E nhảy lên đấm xuống đất làm đất đá văng – sát thương lớn, hất tung và choáng 3 giây, Z **Thân thể bất bại** – miễn mọi sát thương trong 10 giây (hồi 40 giây), C bay lên 3 m và vẫn di chuyển được, khi bay tăng 30% tốc chạy. Nội tại gây thêm 40% sát thương (Iron Man cũng vậy; Iron Man Q bắn 20 phát, Z phóng 7 tên lửa) (bấm C lần nữa để đáp). Giảm 15% sát thương nhận vào.
- **Anh Đạt** (cởi trần 6 múi): **E – Thiết quyền** lao tới đấm gấp 10 lần, **R – Giáng long cước** nhảy tới đạp xuống gấp 5 lần đòn của vũ khí đang cầm (cộng chỉ số ⚔️ Tấn công), tầm 18 m. Đứng gần rương/vũ khí/xe thì R vẫn là tương tác; có thể bấm thẳng ô R trên màn hình cảm ứng.
- **Anh Tiền** (áo polo trắng, cầm bình rượu): **E – Bình rượu nổ** ném vòng cung, nổ lửa và hất văng mục tiêu; **R – Chan đê!** hét lớn làm choáng mọi kẻ địch trong 8 m (người chơi 2 giây, quái/boss cũng bị choáng).
- **Chiêu nhân vật – phím 3 và 4:** Anh em và cả 25 bộ cosplay anime đều có 2 chiêu. Các chiêu này mạnh hơn 30% so với trước; kỹ năng thần thoại nhặt trên map (C / V) cũng mạnh hơn: Cầu lửa 55, Kamehameha 75, xác sống đánh 14.
- **Map 🌀 Chú thuật hồi chiến – Boss Gojo Satoru** (trường cao chuyên lúc hoàng hôn: chùa mái cong, 4 cổng torii, đèn lồng đá, rừng tre, anh đào, cọc bùa chú): *Vô Hạ Hạn* (màn chắn 5 giây giảm 85% sát thương nhận, đẩy văng kẻ đứng sát), *Thương* (quả cầu xanh hút mọi người trong 7 m vào giữa rồi nổ), *Hách* (quả cầu đỏ nổ hất văng cực xa), *Hư Thức: Tử* (khối cầu tím quét thẳng 44 m xuyên vật cản); tuyệt kỹ *Vô Lượng Không Xứ* (vòm đen 15 m: mất 40% máu tối đa + choáng 3 giây, chạy ra khỏi vòng để né). **Bị hạ lần đầu Gojo hồi sinh với 50% máu** rồi khoá 1 người chơi bất kỳ và bắn Hư Thức: Tử – trúng mất 70% máu tối đa. Hạ hẳn được rơi *Găng Vô Hạ Hạn*.
- **Map 🟣 Hành tinh Titan – Boss Thanos** (bầu trời tím cam, trăng tím có vành đai, cột đá đen đổ nát, tinh thể tím phát sáng, đá tảng sắc nhọn): Thanos cao lớn cơ bắp, giáp xanh vàng, tay trái đeo **Găng tay Vô Cực** phát sáng 6 viên đá, tay phải cầm **đại đao hai lưỡi**. Chiêu: *Lướt chém* (lao tới hất văng rồi chém quét), *Giáng quyền huỷ diệt* (tích lực 2,4 giây rồi đấm đất: mọi mục tiêu trong **50 m** chịu sát thương lớn và **bị hất tung**), *Khiên bất bại* (20 giây/lần, miễn mọi sát thương 5 giây). Bị hạ lần đầu sẽ **hồi sinh với 50% máu** rồi **búng tay**: loé trắng toàn bản đồ, **mọi người còn sống mất 70% máu** (chỉ Khiên bất bại của rương đỏ cứu được). Hạ được sẽ rơi *Đại đao Thanos*.
- **Map 🌃 Phố Neon – Boss 🤖 Chủ Nhiệm AI** (thành phố tương lai về đêm dưới mưa: biển hiệu neon, tháp hologram, xe đỗ, máy bán hàng, 8 cửa hiệu). Cứ 30–45 giây **mất điện** 6 giây: màn hình tối om, chỉ còn quầng sáng quanh mình. Boss robot bắn laser, dịch chuyển lượng tử ra sau lưng, drone bắn loạt đạn, gọi pháo quỹ đạo; tuyệt kỹ *Quá Tải Hệ Thống* (laser xanh khổng lồ). Đòn đánh làm chậm.
- **Map 🛰️ Trạm Không Gian – Boss 👽 Dị Chủng X** (trạm vũ trụ: lò phản ứng giữa trạm, cửa kính nhìn ra Trái Đất, thùng hàng, bồn nhiên liệu). **Trọng lực thấp** (nhảy cao, bay xa khi bị hất). Định kỳ một vách bị **thủng**: báo động 2,5 giây rồi hút mọi người trong 30 m về phía lỗ thủng 4 giây, đứng sát lỗ còn mất máu. Boss phun axit, vồ bổ nhào, rít làm bất động, húc; tuyệt kỹ *Bão Axit*.
- **Map 🎧 Phòng Stream – Boss Tú Sena** (studio livestream về đêm: sân khấu LED nhấp nháy, đèn quét, dàn loa thùng, cột neon, bàn ghế gaming, 4 màn hình lớn, 6 phòng stream): Tú Sena mặc hoodie đen viền hồng, đeo tai nghe gaming, cầm **gậy bóng chày** gỗ quấn băng hồng. Chiêu: *Chan đê* (giơ xô nước dội xuống – làn sóng lớn quét 26 m, kẻ trúng bị **cuốn trôi** 12 m và làm chậm), *Đánh DJ* (bàn DJ trồi lên, hắn cởi trần khoác bộ cánh tiên Krixi, quẩy nhạc **suốt 5 giây**: mỗi giây mọi mục tiêu trong 20 m bị choáng và mất 4% máu tối đa – **đứng trong vòng cả 5 giây mất 20%**), *Donate cho tao* ("Thằng nào có tiền thì donate cho tao, ít thì 5 quả trứng, nhiều thì 1 quả tên lửa!" – **kéo mọi mục tiêu trong 30 m** vào tầm đánh, choáng, hút 10% máu tối đa của từng người để hồi cho hắn), *Một chày* (dịch chuyển tới sát mục tiêu, phang gậy bóng chày cực mạnh, hất văng + choáng), *Các em lên sân khấu!* (gọi 5 cô vũ công chân dài: vừa nhảy vừa rải tiền xung quanh, ở xa ném xấp tiền, lại gần thì tát – choáng nhẹ, mỗi người tối đa 1 lần / 2,5 giây; cô nào gục được gọi lại lần sau). Hạ được sẽ rơi *Gậy bóng chày Tú Sena*.
- **Rương chỉ số** (xanh tím) trên mọi map nhiều gấp 1,5 (16 → 24). **Tốc chạy từ chỉ số tối đa +50%** (tính cả rương lẫn biến hình Saiyan); đủ +50% thì rương chỉ số không ra tốc chạy nữa.
- **Biến hình – phím T (kỹ năng ẩn)**: gồng hét 1 giây rồi lên dạng mới, mỗi dạng **+10% máu tối đa, tấn công, phòng thủ và tốc chạy** (cộng dồn), có hào quang quanh người, tóc đổi theo nguyên tác:
  - 🥋 Goku: Siêu Saiyan 2 (tóc dựng, 1 lọn mái) → Siêu Saiyan 3 (bờm dài, không lông mày) → God (tóc đỏ) → Blue (tóc xanh).
  - 👑 Vegeta: Siêu Saiyan 2 (lửa vàng dựng cao) → God (đỏ) → Blue (xanh) → Bản ngã tối thượng (tím, vạm vỡ hơn).
  - 👒 Luffy: Gear 2 (bốc hơi nước hồng) → Gear 4 Boundman (to, cơ bắp, hơi nước cam) → Gear 5 Nika (tóc trắng bồng như mây).
  Bấm T ở dạng cuối để trở về thường; chết thì mất biến hình. Hồi 2,5 giây giữa 2 lần biến. Trên điện thoại có ô T.
- **Nhân vật mới 👑 Hoàng tử Saiyan** (bộ bó xanh, giáp trắng quai vàng, tóc dựng như lửa): 3 – *Pháo Galick* (chưởng tím 38 m), 4 – *Final Flash* (gồng 1,3 giây, chưởng vàng khổng lồ 50 m).
- **Nâng cấp chiêu thức theo nguyên tác:** mọi chiêu nhân vật mạnh thêm (hệ số sát thương 1,3 → 1,5) và nhiều chiêu được chỉnh cho giống bản gốc (Gatling 8 đấm, Chidori choáng lâu hơn, Rasen shuriken nổ 6 m, Hắc hoả thiêu 9 giây, Luyện ngục 9 m…). Chưởng của nhóm 🐉 Võ sĩ khí công to, dài và hất văng mạnh hơn hẳn, có vòng xoắn, rãnh cháy và nổ lớn cuối luồng chưởng; Kamehameha ở rương đỏ cũng mạnh hơn (95 sát thương, 38 m).
- **Sửa lỗi:** chiêu nổ quanh người / gọi sét của các nhân vật có chiêu thứ hai (Khổng lồ cuồng nộ, Nữ khổng lồ pha lê, Hoa tiêu sấm sét, Nữ y nhẫn, …) trước đây không gây sát thương.
- **Phím F – Uống bia 🍺** (mọi nhân vật, hồi chiêu 20 giây): giải choáng, đóng băng, làm chậm, thiêu đốt / chảy máu và giảm tấn công; dùng được ngay cả khi đang bị choáng.
- **Cục máu** to gấp 1,5 lần cho dễ thấy, hồi 175 máu. Không còn thông báo chữ hiện giữa màn hình trong trận. Sức boss giảm (hệ số `power` 1,5).
- **Map 🏜️ Sa mạc – Boss 🛡️ K'Sante** (giống tướng trong Liên Minh Huyền Thoại): *Lướt khiên* (lướt tới, tạo giáp chặn 12% máu trong 4 giây), *Mở đường* (gồng 1 giây giảm 60% sát thương nhận rồi lao tới đẩy văng + choáng 1,5 giây), *Tất tay* (đổi dạng đấu sĩ → sát thủ 10 giây: sát thương gấp 3, chạy nhanh hơn, nhận thêm 20% sát thương). *Khô máu* (máu dưới 50%: đập 2 khiên Ntofo xuống đất tạo sóng chấn bán kính 7 hất văng người chơi, đá vỡ lộ ra 2 lưỡi đao vàng – gấp đôi sát thương tới cuối trận, hào quang đỏ máu). Hạ được rơi *Khiên Ntofo*.
- **Map 🏟️ Sân World Cup – Boss ⚽ Anh Bảy** (cầu thủ áo đỏ số 7, cao lớn, cười tươi): *Sút bóng lửa* bay thẳng xuyên cả bản đồ (xuyên tường); *Siuuuuu* – bật nhảy tới mục tiêu, tiếp đất hô to làm kẻ địch xung quanh choáng 5 giây; *Vô lê bóng vàng* – nhảy lên sút liền 3 quả; *Truy sát* – mắt rực đỏ, +100% tốc chạy 20 giây, đuổi theo mọi kẻ địch, mỗi cú sút cực mạnh và gây choáng. Hạ được rơi *Giày vàng*.
- **Thor – Thần sấm** (nhóm ⚡ Thần thoại, cầm sẵn búa Mjölnir): **Q** giữ phím xoay búa rồi thả để ném, xoay càng lâu (tối đa 1,5 giây) ném càng xa (8–36 m), trúng mục tiêu thì búa bay về và hồi chiêu ngay; **E** giơ búa gọi sấm sét giáng xuống mọi kẻ địch trong 10 m. Nội tại: 15% mỗi nhát búa gọi sét gây choáng.
- Vegeta không còn dạng Siêu Saiyan God (Thường → SSJ2 → Blue → Bản ngã tối thượng).
- **Map 🌺 Rừng hoa – Boss 🌸 Kẻ Hủy Diệt Giấc Mơ** (cao, kính râm mắt mèo, tóc nâu dài ánh đồng, áo hở rốn + váy đỏ, cầm trường kiếm): *Nhảy chém* (nhảy tới mục tiêu chém mạnh 2 nhát, hạ được mục tiêu thì hồi chiêu ngay), *Xoay kiếm* (xoay tròn chém xung quanh 5 giây, chạy nhanh hơn, có giáp ảo 10% máu), *Tàng hình* 5 giây, *Sát kiếm* (chém hình quạt, kẻ trúng mất 10% máu tối đa mỗi giây trong 4 giây, hồi chiêu 10 giây; uống bia để giải). Map rừng nhiều cây cổ thụ, cây hoa tím/đỏ/vàng, bụi hoa, cổng hoa và cánh hoa rơi. Hạ được rơi *Kiếm Hoa Anh Đào*.
- **Anh Hoàng** (đeo kính gọng bạc, mặc đồ thể thao Yonex, cầm vợt cầu lông): **E – Đập cầu sấm sét** nhảy lên đập quả cầu cực mạnh, nổ và choáng; **R – Ném vợt** ném vợt xoay xuyên qua nhiều kẻ địch, làm chậm.
- **Thông tin boss:** ở tab Trận đấu (và phòng chờ) bấm **Xem thông tin** để xem mô hình 3D, chỉ số theo số người, kỹ năng và phần thưởng của từng boss.
- **Máu đồng đội:** ở chế độ 2 đội / 4 đội, màn hình chơi có bảng máu của từng đồng đội.
- **Map 🏢 Công ty – Boss 👔 Anh Thuận** (không có xe): *Ánh Nhìn Chết Người* (tuyệt kỹ, mất 50% máu tối đa, né khỏi vùng đỏ trước mặt boss), *ném màn hình laptop* (3 chiếc, nổ lan), *hét lớn* (choáng 2,2 giây trong 11 m, đỡ khiên hoặc chạy ra xa), *dịch chuyển áp sát* (10 giây/lần hiện ra sau lưng người chơi), *gọi 4 cô thư ký* (20 giây/lần; ném bút, sách, bình nước; máu, sức đánh, tốc chạy, phòng thủ = 1/4 sếp; cô nào có mặt từ 20 giây được hồi 30% máu mỗi khi sếp ra chiêu), hồi 2,5% máu mỗi lần đánh trúng người chơi và **giảm 50% sát thương từ vũ khí tầm xa**. Boss và quái giờ biết tìm đường vòng qua tường / ra cửa thay vì kẹt trong nhà. Hạ được sẽ rơi *Laptop của Sếp*.
- **Boss tự săn mồi:** 25 giây đầu trận boss chỉ đánh kẻ lại gần (18 m) hoặc đã đánh nó; sau đó nó tự đi tìm **mục tiêu gần nhất** khắp bản đồ.
- **Tuyệt kỹ boss** (lần đầu sau 15 giây, hồi 24 giây; có chữ báo trên màn hình và vùng cảnh báo): trúng mất **70% máu tối đa**, bỏ qua khiên đỡ, phòng thủ và giáp xe (Khiên bất bại vẫn chặn được). 👹 Diệt Thế Chấn (nhảy để né) · 🐉 Thiên Hỏa Diệt Thế · 🧊 Kỷ Băng Hà (nhảy để né, đóng băng) · ⚡ Chưởng Tối Thượng · 🐒 Định Hải Thần Châm.
- **Hiệu ứng từ đòn boss** (đỡ bằng khiên thì không dính): 👹 chảy máu + boss hồi máu · 🐉 chảy máu + giảm tấn công · 🧊 làm chậm, hơi thở/vòng băng còn đóng băng · ⚡ giảm tấn công + giảm tốc chạy · 🐒 làm chậm + boss hồi máu. Chảy máu: 4 máu/giây. Giảm tấn công: còn 60% sát thương.

## ❄️ Map Cầu Băng (ARAM) – 5 đấu 5

Chọn map **Cầu Băng (ARAM)** ở tab *Trận đấu*. Phòng tự chuyển sang chế độ 2 đội, tối đa 10 người; thiếu người thì bot vào cho đủ **5 đấu 5**. Mỗi người bấm **🎲 Random nhân vật** để nhận một nhân vật anime ngẫu nhiên, rồi bấm **Sẵn sàng**.

- **Bản đồ:** một cây cầu băng dài, hai đầu là **tế đàn** của mỗi đội. Map không có boss, không có rương vũ khí, rương chỉ số, rương kỹ năng hay vật phẩm hồi máu. Chỉ có **rương lõi** (khối bát diện tím).
- **Trụ:** mỗi đội có 3 trụ nằm trên đường giữa: trụ phụ ngoài và trụ phụ trong (**10 000 máu** mỗi trụ), trụ chính (**50 000 máu**).
  - Phải phá lần lượt: trụ phụ ngoài → trụ phụ trong → trụ chính. Trụ phía sau được bảo vệ 🛡️ khi trụ phía trước còn đứng.
  - Trụ ưu tiên bắn lính địch.
  - Trụ bắn người chơi trong tầm **10 m** khi không có lính, hoặc khi người đó đánh tướng đội chủ nhà đang đứng trong tầm trụ. Mỗi phát trừ **20% máu tối đa** của mục tiêu.
  - Trụ chính hồi **5% máu mỗi giây** nếu 1 giây liền không bị đánh.
  - **Phá trụ chính là thắng.**
- **Lính:** mỗi đội ra 3 lính sau mỗi 30 giây. Lính tự tiến lên, đánh lính, tướng và trụ địch.
- **Hồi sinh:** bị hạ thì sau **15 giây** hồi sinh ở tế đàn của đội.
- **Tế đàn:** đứng ở tế đàn nhà thì hồi máu liên tục. Đứng ở tế đàn đối phương thì bị đốt máu.
- **Rương lõi:** có 9 rương rải dọc cầu; rương bị nhặt sẽ xuất hiện lại sau 25 giây. Nhặt đủ **3 rương** thì được chọn **1 trong 3 lõi** ngẫu nhiên (bấm phím **1 / 2 / 3** hoặc nhấp chuột). Các loại lõi:
  - +10% tấn công
  - +10% máu
  - +10% tốc chạy
  - +10% phòng thủ
  - Khiên bất tử 10 giây
  - Một kỹ năng thần thoại vào ô **R / T**
- Tuỳ chỉnh mọi con số ở `ARAM` trong `public/shared.js` và `AMIN` (lính) trong `server.js`.

## 🐍 Toji – Sát thủ thiên dữ (nhóm 🌀 Chú thuật hồi chiến)

- Dáng cơ bắp, áo thun đen bó sát, quần dài ống rộng, chú linh "con sâu" quấn quanh người, sẹo khoé miệng. Kiểu tóc mới: **Tóc Toji** và **Bổ mái** (chọn được cho mọi nhân vật).
- Vào trận được **trang bị sẵn Đao xích Thiên Nghịch** (đao chú cụ, chuôi nối sợi xích dài): chém rộng, sát thương lớn, vệt chém tím 3 lớp kèm sóng tím quét đất.
- Phím **3 – Ám sát sau lưng** (hồi 10 giây): dịch chuyển ra ngay sau lưng mục tiêu trong 22 m, chém gấp 3 lần đòn vũ khí đang cầm (tối thiểu 60); mục tiêu bị **câm lặng + đứng im 5 giây** (không di chuyển, không dùng chiêu; boss 2,5 giây), Toji **miễn nhiễm mọi sát thương 3 giây**.
- Phím **4 – Thân thể bất phàm**: dịch chuyển tức thời 11 m theo hướng nhìn, dùng liên tiếp **5 lần** rồi mới hồi chiêu 12 giây (ô chiêu hiện số lượt còn lại).
- Phím **Z – Thiên Dữ Bạo Quân** (hồi 20 giây): 7 giây **+50% tốc độ di chuyển** và **40% né hoàn toàn** đòn đánh (hiện "💨 DƯ ẢNH"), người toả khí xanh lục, chạy để lại dư ảnh. Trong 7 giây đó bấm **Z lần nữa** (1 lần): Toji biến mất trong tích tắc, chỉ để lại vệt dư ảnh chuyển động, rồi hiện ra **ngay sau lưng** kẻ địch gần tâm ngắm nhất trong 26 m (không có ai thì không mất lượt).
- Băng hải tặc được nâng cấp; Kiếm sĩ tam đao: phím 3 *Sư tử ca ca* (lướt 17 m, mọi kẻ trên đường lướt nhận sát thương lớn), phím 4 *Cửu kiếm Ashura* (dịch chuyển tới chém 5 nhát).

## ♾️ Gojo Satoru – Kẻ mạnh nhất (nhóm 🌀 Chú thuật hồi chiến)

- Ngoại hình lúc đã **tháo bịt mắt**: tóc trắng bồng xù (kiểu tóc mới **Tóc Gojo**), mắt xanh băng **Lục Nhãn** phát sáng có mi trắng, nụ cười tự tin ngạo nghễ; **cởi trần 6 múi**, quần dài đen ống suông, thắt lưng khoá bạc.
- Vào trận với **Quyền Vô Hạ Hạn** (đánh tay không: đấm nhanh, hất văng rất xa).
- Phím **3 – Hư thức: Tử** (hồi 20 giây): gồng 1,1 giây, hai quả cầu xanh "Thương" và đỏ "Hách" hợp nhất. Sau đó bắn ra **khối cầu tím khổng lồ** (to gấp 1,3 lần, toé sét tím quanh mình) bay thẳng **xuyên toàn bản đồ**: xuyên tường, vật cản và mọi kẻ địch trên đường đi. Trúng là nhận sát thương cực lớn và bị hất văng. Đường bay được báo trước bằng vạch tím.
- Phím **4 – Vô lượng không xứ** (hồi 30 giây): bành trướng lãnh địa, vòm đen đầy sao trùm **10 m** quanh Gojo. **Mọi đối tượng** bên trong (người chơi, quái, cả boss) bị **đứng yên hoàn toàn 7 giây**. Chiêu tất trúng nên không đỡ được.
- Nội tại **Vô Hạ Hạn**: 20% mọi đòn đánh không chạm tới được Gojo (né hoàn toàn).

## ✨ Hiệu ứng đánh thường & giao diện

- Đòn đánh thường của mọi nhân vật anime có vệt năng lượng **màu riêng theo nhân vật** (3 lớp như Toji), kèm hiệu ứng theo nguyên tác: sét (Zenitsu, Sasuke, Kakashi, David), lửa (Rengoku, Sanji), nước xoáy (Tanjiro), bá khí đen đỏ (Luffy), hắc ảnh (Muzan), khí công (Goku, Vegeta…), vô hạn tím (Gojo, Beerus, Yuta). Đòn chém của Toji giữ nguyên.
- Lưỡi katana (Tanjiro, Zenitsu, Rengoku, Zoro, Yuta) cầm đúng chiều: mép sắc quay ra trước.
- **Chỉ số boss** = tổng chỉ số mọi người chơi trong trận (kể cả bot): máu × 1,5, tấn công × 1,3, phòng thủ × 1,5.
- **Bảng chỉ số boss** ở góc phải màn hình: máu, tấn công, phòng thủ, % giảm sát thương nhận, trạng thái Cuồng nộ / Khô máu.
- Bỏ dòng nhắc "E Xuống xe" khi đang lái xe.

## 🏆 Điện vinh danh (bảng xếp hạng diệt boss)

- Nút vàng **🏆 ĐIỆN VINH DANH · DIỆT BOSS** ở menu chính và phòng chờ (hoặc mở thẳng bằng link `/#vinhdanh`).
- Người ra **đòn kết liễu** boss được ghi 1 lần diệt (+100 điểm); ai cùng gây sát thương lên boss được ghi **hỗ trợ** (+25 điểm); cứ 500 sát thương lên boss +1 điểm. Nếu bot kết liễu, công được trao cho người chơi gây nhiều sát thương nhất. Bot không được ghi danh.
- 3 mục: **Bảng xếp hạng** (bục vinh quang top 3 + top 50, huy hiệu từng boss đã hạ), **Kỷ lục từng boss** (người hạ nhanh nhất, "khắc tinh" hạ nhiều nhất), **Chiến công gần đây**.
- Khi có người hạ boss, **mọi người đang online** đều thấy banner vinh danh (pháo giấy, kèn), kèm thời gian hạ, thứ hạng, kỷ lục mới / người đầu tiên hạ boss đó.
- Dữ liệu lưu ở `data/hall.json` (đổi bằng biến môi trường `HALL_FILE`). Lưu ý: gói Render miễn phí không có ổ đĩa lưu lâu dài, bảng sẽ trống lại sau mỗi lần deploy/khởi động lại – muốn giữ thì gắn Persistent Disk và trỏ `HALL_FILE` vào đó.

## Trang phục cosplay và chiêu đặc biệt

**🎒 Vũ khí đặc trưng:** mỗi nhân vật nguyên tác vào trận đã cầm sẵn vũ khí của mình ở ô 1. Họ **không nhặt được vũ khí, rương vũ khí bị ẩn**, khi đỡ đòn **không giơ khiên mà vào thế thủ hai tay che trước mặt** (vẫn giảm sát thương như khiên) (không thấy trên bản đồ lẫn bản đồ nhỏ), vũ khí đặc trưng không rơi ra khi chết; bù lại chỉ số gốc **máu 17000** (thường 500) và **tấn công 100** (thường 30, tức sát thương gấp ~3,3) (chỉnh ở `SIG_STATS` trong `public/shared.js`). Rương chỉ số / kỹ năng / hộp đạn vẫn dùng bình thường:

| Nhóm | Vũ khí |
|---|---|
| 🗼 Diệt khổng lồ | Eren, Levi: **Song kiếm cơ động** |
| 🐉 Bảy viên ngọc | Goku: **Quyền khí công** · Vegeta, Beerus: **Quyền Saiyan** |
| 🏴‍☠️ Hải tặc | Zoro: **Ma kiếm Enma** (lưỡi tím) · Luffy: **Nắm đấm Haki** · Sanji: **Hắc cước** |
| 🍥 Nhẫn giả | Naruto, Itachi, Kakashi: **Kunai nhẫn giả** · Sasuke: **Kiếm Kusanagi** |
| 🗡️ Diệt quỷ | Tanjiro: **Nhật luân đao đen** · Zenitsu: **Nhật luân đao lôi** · Rengoku: **Nhật luân đao viêm** · Tengen: **Song đao Âm trụ** (mỗi tay một thanh) · Muzan: **Vuốt quỷ** |
| 🌀 Chú thuật | Toji: **Đao xích Thiên Nghịch** · Gojo: **Quyền Vô Hạ Hạn** (tay không) · Yuta: **Katana chú lực** |
| 🌃 Cyberpunk: Edgerunners | David Martinez: **Nắm đấm Cyberware** (tay không) |

Võ sĩ tay không theo nguyên tác (Goku, Vegeta, Beerus, Luffy, Sanji) **không cầm gì trên tay**, chỉ đánh bằng nắm đấm (quyền) với chỉ số và hiệu ứng riêng.

Đòn đánh thường bằng vũ khí đặc trưng có hiệu ứng riêng theo màu vũ khí: kiếm/gậy chém ra 2 lớp vệt năng lượng (lõi trắng, viền màu) kèm tia lửa; nắm đấm tay không bắn ra vòng sóng xung kích; kunai/kiếm đâm ra vệt sáng dài.

**🌟 Sức mạnh nội tại** (hiệu ứng khi đánh chỉ kích hoạt bằng vũ khí đặc trưng; chữ hiện trên đầu khi kích hoạt; chỉnh ở bảng `PASSIVE` trong `public/shared.js`):

| Nhân vật | Nội tại |
|---|---|
| Tanjiro | Đòn chém thứ 3 liên tiếp (trong 2 giây) thành **Hinokami**, gây bỏng 3 giây; +30% sát thương lên quái/boss |
| Zenitsu | 20% mỗi đòn gây choáng 0,5 giây |
| Rengoku | Mọi nhát chém gây bỏng 3 giây |
| Tengen | 12% mỗi đòn chém gây choáng 0,4 giây |
| Zoro | Máu dưới 50% thì +20% sát thương |
| Sanji | Sanji: +10% tốc chạy, đòn gây bỏng 2,5 giây |
| Naruto | Cửu Vĩ: máu dưới 30% thì hồi 2% máu mỗi giây |
| Sasuke / Itachi / Kakashi | Sasuke: làm chậm 1,5 giây · Itachi: đánh dấu 4 giây, mục tiêu nhận thêm 15% sát thương từ mọi nguồn · Kakashi: 15% né hoàn toàn mọi đòn |
| Eren / Levi | Lướt hồi nhanh hơn 40%; Levi thêm 15% chí mạng (x1,8) |
| Beerus | Beerus: 10% đòn hủy diệt trừ thêm 10% máu hiện tại (boss 2%) |
| Toji | Nhận ít hơn 20% sát thương từ chiêu đặc biệt |
| Gojo | Vô Hạ Hạn: 20% né hoàn toàn mọi đòn |
| Muzan | Thủy tổ loài quỷ: hồi 1,5% máu mỗi giây |
| David Martinez | Mỗi đòn đánh trúng +5 điểm Cyberware (tối đa 100), đủ 100 thì chiêu kế tiếp mạnh thêm 50%; máu dưới 40% thì +10% tốc đánh |
| Yuta | Rika bảo hộ: giảm 10% mọi sát thương nhận |
| Goku / Vegeta / Luffy | Sức mạnh riêng là Kaioken (Vegeta: biến hình Saiyan) và 3 dạng Gear (xem phần biến hình) |

Icon chiêu 3/4 đã đổi theo nguyên tác (vd Goku 🐢 Kamehameha / 🔴 Kaioken, Itachi 🌑 Amaterasu / 🌕 Tsukuyomi) – sửa ở bảng `SKILL_ICON` trong `public/shared.js`.

**🗼 Trinh sát diệt khổng lồ**

| Trang phục | Chiêu (3 / 4) | Tác dụng | Hồi |
|---|---|---|---|
| 🪽 Eren (Lính trinh sát) | Q: Bộ cơ động bay vút / E: Titan Tiến Công / C: Quyền Tiến Công / Z: Tiếng gầm Thủy Tổ | Q như Levi (bay vút 5 lần, độ cao tối đa 6 m kể cả khi đu liên tiếp, mỗi lần đu xa khoảng 7 m). E: sét vàng giáng xuống, hoá Titan khổng lồ 25 giây (+100% sát thương, giảm 50% sát thương nhận, hồi 30% máu, miễn khống chế). **C, Z chỉ dùng khi đang là Titan**: C đấm thẳng/móc hàm kèm tiếng gầm; Z gầm Thủy Tổ làm chấn động phía trước và triệu hồi 5 Titan tự tìm địch (mỗi con 20% chỉ số của Eren). | 12 / 20 / 7 / 40 s |
| 🌪️ Đội trưởng song kiếm | 3: Lốc kiếm cơ động / 4: Trảm gáy chớp nhoáng | Xoay như lốc lao 15 m, chém 4 lần liên tiếp. / Phóng tới mục tiêu trong 16 m và chém một nhát chí mạng: gấp 5 lần đòn vũ khí đang cầm. | 13s / 12s |

**🐉 Võ sĩ khí công**

| Trang phục | Chiêu (3 / 4) | Tác dụng | Hồi |
|---|---|---|---|
| 🥋 Võ sĩ cam | 3: Kamehameha / 4: Kaioken | Ka… me… ha… me… HA! Gồng khí rồi phóng luồng chưởng xanh khổng lồ dài 40 m, hất văng cực mạnh. / Đốt 10% máu tối đa, bùng hào quang đỏ 10 giây: +20% tấn công, +20% tốc chạy. | 14s / 15s |
| 🟢 Chiến binh da xanh | 3: Tia khoan xoắn ốc / 4: Lưới đạn địa ngục | Gồng lâu, tia khoan xoắn ốc cực xa 55 m, xuyên mọi kẻ địch, sát thương rất lớn. / Bắn loạt đạn khí vây quanh, nổ cùng lúc tại 8 điểm trong 20 m. | 15s / 16s |
| 🐈 Thần mèo huỷ diệt | 3: Cầu huỷ diệt / 4: Huỷ diệt | Ném quả cầu huỷ diệt khổng lồ bay chậm, nổ rộng 6,5 m. / Chỉ tay huỷ diệt: tia mảnh 24 m, làm đối thủ yếu đi 6 giây. | 18s / 18s |
| 🟠 Tiểu võ tăng | 3: Đĩa khí cắt / 4: Thái dương quyền | Đĩa khí sắc lẹm cỡ lớn xuyên qua mọi kẻ địch, gây chảy máu. / Loé sáng chói mắt: kẻ địch trong 11 m bị choáng 2 giây. | 10s / 16s |
| 👑 Hoàng tử Saiyan | Q: Final Explosion / E: Liên hoàn chưởng | Gồng hào quang vàng (bất tử khi gồng) rồi bùng nổ vòm năng lượng rộng 9 m quanh người, hất văng mọi kẻ địch. / Hai tay thay nhau bắn 10 phát chưởng khí vàng bám mục tiêu. | 18s / 24s |
| 📘 Võ sinh áo tím | 3: Chưởng hai tay bùng nổ / 4: Ma Xuyên Pháo | Gồng 1 giây, phóng luồng chưởng siêu rộng dài 36 m. / Hai tay đưa lên trán phóng luồng khí vàng Masenko dài 34 m. | 17s / 12s |

**🏴‍☠️ Băng hải tặc**

| Trang phục | Chiêu (3 / 4) | Tác dụng | Hồi |
|---|---|---|---|
| 👒 Hải tặc mũ rơm | 3: Đấm cao su liên hoàn / 4: Búa cao su khổng lồ | Gatling: cánh tay co giãn đấm liên tiếp. / Cánh tay phình to vươn lên trời rồi giáng thẳng xuống trước mặt (to hơn theo Gear), đập nát mặt đất, choáng 0,7 giây. | 11s / 13s |
| ⚔️ Kiếm sĩ tam đao | 3: Sư tử ca ca / 4: Cửu kiếm Ashura | Lướt 17 m, mọi kẻ trên đường nhận sát thương lớn và chảy máu. / Dịch chuyển tới mục tiêu trong 18 m và chém liền 5 nhát. | 10s / 14s |
| 🦌 Bác sĩ tuần lộc | 3: Quái thú hoá / 4: Thuốc Rumble | Biến thành quái thú 9 giây: trâu hơn, đánh mạnh +70%, hồi 300 máu. / Nuốt viên Rumble: hồi 275 máu và húc văng kẻ ở gần. | 22s / 18s |
| 🌩️ Hoa tiêu sấm sét | 3: Sấm sét giáng trời / 4: Lốc xoáy thời tiết | Gọi sét đánh tối đa 6 kẻ địch trong 22 m, làm choáng. / Gậy thời tiết tạo lốc xoáy quanh mình 8,5 m, làm chậm. | 14s / 15s |
| 🔥 Đầu bếp cước lửa | 3: Cước hoả diệm / 4: Cước xoáy quỷ lửa | Cú đá rực lửa lao 10 m, hất văng và gây bỏng. / Chân rực lửa xoáy 4 vòng quanh người, gây bỏng. | 11s / 14s |

**🍥 Làng nhẫn giả**

| Trang phục | Chiêu (3 / 4) | Tác dụng | Hồi |
|---|---|---|---|
| 🦊 Ninja áo cam | 3: Rasengan / 4: Phong độn: Rasen shuriken | Gồng quả cầu xoáy trên lòng bàn tay rồi lướt 11 m ấn vào đối thủ, nổ xoáy rộng 5 m. / Giơ tay gồng 1,1 giây tụ phi tiêu gió khổng lồ rồi ném, chạm đích bùng thành quả cầu gió rộng 8 m (chảy máu 4 giây). |
| ⚡ Nhẫn giả lôi kiếm (Sasuke) | Q: Chidori / E: Susanoo: Phong ấn lôi thủ / C: Hỏa độn | Tay phải toé sét ríu rít tiếng ngàn chim, lướt 15 m đâm xuyên, choáng 1,2 giây. / Cánh tay Susanoo tím khổng lồ giáng xuống quanh kẻ địch gần nhất (20 m): ấn phong ấn 4,5 m – đứng im + câm lặng 2,2 giây, xung điện xuyên phòng ngự (không đỡ được, phá khiên/giáp). / Thổi lửa 9 m liên tục 4 giây theo hướng nhìn, thiêu đốt. | 12s / 20s / 22s |
| 🐦 Nhẫn giả mây đỏ | 3: Hắc hoả / 4: Nguyệt độc | Ngọn lửa đen nổ lan, thiêu đốt 9 giây. / Ảo thuật mắt đỏ: kẻ nhìn trúng trong 9 m phía trước bị choáng 2,5 giây. | 14s / 18s |
| 🌸 Nữ y nhẫn | 3: Quyền phá địa / 4: Y thuật hồi sinh | Đấm vỡ mặt đất quanh mình 7 m và hồi 150 máu. / Chữa thương tức thì: hồi 400 máu. | 14s / 20s |
| 📕 Nhẫn giả tóc bạc | Q: Lôi thiết trảm / E: Triệu hồi: Gấu xám / C: Song Lôi Thiết | Lôi thiết: lướt cực xa 16 m, choáng ngắn và làm đối thủ giảm tấn công. / Nhẫn thuật triệu hồi gấu xám khổng lồ: giáng xuống làm văng kẻ địch trong 3,2 m rồi tự cắn xé kẻ địch gần nhất 12 giây (mạnh theo tấn công của Kakashi, gây chảy máu). / C: ảnh phân thân đứng đầu kia, hai Raikiri nối thành đường sét dài 26 m, Kakashi lao dọc đường sét xẻ đôi kẻ địch (boss chịu thêm 60%) và khống chế bất động 1,8 giây. | 12s / 18s / 24s |

**👺 Kiếm sĩ diệt quỷ**

| Trang phục | Chiêu (3 / 4) | Tác dụng | Hồi |
|---|---|---|---|
| 🌊 Kiếm sĩ thuỷ (Tanjiro) | Q: Thủy Diện Trảm / E: Thủy Xa: Toàn Trảm / C: Hinokami Kagura: Viêm Vũ / Z: Thức Tỉnh Mặt Trời | Lao 10 m chém mọi kẻ trên đường bằng đường kiếm nước, trúng tướng địch giảm 1 giây hồi chiêu. / Xoay người chém vòng tròn 3,6 m: 3 lần sát thương, nhát cuối làm chậm 40% trong 2 giây. / Chém vòng cung lửa 5,5 m, để lại vệt lửa cháy 3 giây. / Lần 1: Ấn Diệt Quỷ, kiếm đỏ thẫm, mặt trời đỏ sau lưng, +60% sát thương và +40% tốc đánh trong 7 giây; bấm Z lần nữa: lao xuyên đối thủ 14 m (bất tử khi lao) rồi rồng lửa khổng lồ lao xuyên chiến trường 26 m, hất văng. | 6s / 9s / 12s / 20s |
| 🌟 Kiếm sĩ lôi (Zenitsu) | Q: Điện Phích Xung / E: Lôi Cầu Giới / C: Thần Tốc: Lôi Cước / Z: Hỏa Lôi Thần | Lướt thẳng 22 m để lại vệt sét, choáng / giật tê. / Kiểu chiêu cuối Murad: vùng sét 9 m, hoá tia chớp chém qua lại 7 nhát giữa các kẻ địch rồi về chỗ cũ; sau đó +35% tốc chạy, +50% tốc đánh 4 giây. / 4 giây +80% tốc chạy, đòn đánh thường thành nhát chém sấm sét +50% sát thương, kết thúc bằng nhát chém sấm sét lớn; sau đó bị chậm 20% trong 2 giây. / Rồng sấm sét hiện sau lưng, lao xuyên chiến trường 36 m (bất khả xâm phạm), chém mọi kẻ trên đường – choáng 2 giây, rồi nổ điện dọc đường lao. | 12s / 14s / 16s / 20s |
| 🔆 Viêm trụ (Rengoku) | Q: Viêm Luân / E: Phượng Hoàng Lửa / C: Viêm Trảm Liên Hoàn / Z: Cửu Thức: Luyện Ngục | Vòng lửa bao vây kẻ địch gần tâm ngắm (14 m): giữ chân 1 giây, bỏng, vòng lửa cháy tiếp 3 giây. / Nhát chém hoá phượng hoàng lửa bay thẳng 26 m, xuyên và thiêu đốt. / 3 giây liên tục 12 nhát chém lửa hình quạt 4,6 m, vẫn di chuyển được. / Nhát kiếm rực cháy như mặt trời phóng xuyên khắp bản đồ (rộng 9 m, xuyên tường và giáp), hất văng và thiêu đốt. | 9s / 11s / 14s / 30s |
| 🥁 Âm trụ (Tengen) | Q: Nhất Trọng / E: Tứ Trọng / C: Ngũ Trọng: Minh Âm Bạo Kích | Lướt chém 8 m tạo sóng âm làm kẻ địch mất nhịp (không đánh thường được 1 giây), dùng liền 3 lần. / Chém dồn dập 5 nhịp quanh thân; mỗi nhịp trúng cộng 1 Nhịp Âm (+12% tốc đánh, tối đa 5), nhát cuối mạnh thêm 20% mỗi nhịp. / Ném song đao tạo lốc âm thanh 5,5 m rồi kích nổ ở trung tâm, choáng 1,6 giây. | 12s / 14s / 28s |

**🤝 Anh em**

| Nhân vật | Chiêu (3 / 4) | Tác dụng | Hồi |
|---|---|---|---|
| 🍻 Anh Huế | 3: Cạn ly / 4: Một trăm phần trăm! | Hồi đầy 100% máu, 10 giây mạnh hơn, trâu hơn, nhanh hơn / hắt bia phía trước làm chậm và yếu đi. | 20s / 14s |
| 🏋️ Anh Quốc | 3: Ném tạ / 4: Dậm tạ địa chấn | Quả tạ bay vòng cung, nổ rộng, hất văng, gây choáng / nện tạ nổ quanh mình 7,5 m, choáng. | 12s / 15s |
| 💪 Anh Đạt | 3: Thiết quyền / 4: Giáng long cước | Lao tới đấm gấp 12 lần / nhảy tới đạp xuống gấp 6 lần đòn vũ khí đang cầm. | 10s / 14s |
| 🍶 Anh Tiền | 3: Bình rượu nổ / 4: Chan đê! | Ném bình rượu nổ lửa rộng 5 m, hất văng / hét làm choáng mọi kẻ địch trong 9 m 2,5 giây (boss 1,25 giây). | 11s / 16s |
| 🏸 Anh Hoàng | 3: Đập cầu sấm sét / 4: Ném vợt | Nhảy lên đập cầu nổ rộng 3 m, choáng 0,8 giây / vợt xoay bay xuyên mục tiêu, làm chậm 2,5 giây. | 10s / 12s |

## Cập nhật chiêu thức

- **Đánh thường:** tay không / găng võ đánh liên hoàn đấm phải – đấm trái – đá – đá xoay. Đang nhảy mà đánh = đòn nhảy (+30% sát thương, hất mạnh); vừa lướt mà đánh = đòn lướt (+20% sát thương, xa hơn 1,2 m).
- **Goku / Vegeta:** mỗi dạng biến hình, chưởng (Kamehameha / Final Flash) to hơn 35%, dài thêm 5 m và đổi màu theo hào quang.
- **Luffy:** biến hình C qua Gear 2 → 3 → 4 → 5, mỗi Gear một ngoại hình; Gatling và Búa cao su khổng lồ to hơn theo Gear.
- **Zoro:** Q Sư tử ca ca hiệu ứng chém đậm hơn; E Tam kiếm phái (15 giây, +50% tấn công, ba kiếm, đòn đánh ra ba đường kiếm khí).
- **Zoro C – Quỷ Trảm (Oni Giri):** bật nhảy cao 2 m rồi lao tới kẻ địch gần nhất phía trước (tối đa 12 m), ba kiếm bổ thẳng xuống làm mặt đất nứt toác: sát thương lớn 4,5 m quanh điểm đáp, choáng 0,6 giây, chảy máu 3 giây. **Z – Cửu Kiếm Phái: Asura:** 10 giây ảo ảnh ba đầu sáu tay (chín kiếm), mỗi đòn đánh thường chém 3 lần, tầm rộng hơn, +35% tấn công, giảm 15% sát thương nhận, miễn khống chế.
- **Sanji:** Q đá lửa hất mục tiêu lên cao, choáng (sát thương đã giảm 20%); E cước xoáy, miễn khống chế 5 giây; **Z Ifrit Jambe** (hồi 20 giây): chân bùng lửa xanh trắng 8 giây – +50% sát thương kỹ năng, +40% tốc chạy và tốc đánh, giảm 30% sát thương nhận, mỗi đòn đánh thường kèm một cú đá lửa; hết giờ (hoặc bấm Z lần nữa) tung **Boeuf Burst**: hiện ra phía trên kẻ địch gần nhất (16 m) đá thẳng xuống, nổ lửa xanh trắng 4,8 m hất tung.
- **Sasuke:** Q Chidori lướt 3 lần rồi mới hồi chiêu; E Susanoo hoàn thể (14 giây, giảm 60% sát thương, miễn khống chế, chém kiếm khổng lồ).
- **Itachi:** Q Amaterasu – lửa đen bám theo mục tiêu 5 giây; E Phân thân quạ – 7 ảo ảnh vây quanh, tàng hình 5 giây, đánh không lộ diện; C Susanoo: Kiếm Totsuka – Susanoo đỏ giơ kiếm khổng lồ chém dọc xuống 16 m, choáng 0,9 giây, mặt đất nứt toác.

- **Beerus:** Q Chưởng huỷ diệt (luồng chưởng tím 40 m); E giữ phím tụ Cầu huỷ diệt, giữ tối đa 2,5 giây được 200% sát thương, cầu to và nổ rộng hơn.
- **Goku – Bản năng vô cực:** dạng cuối khi bấm C. Phím Z (chỉ có ở dạng này): 8 giây tự né mọi đòn, miễn khống chế, di chuyển lả lướt.
- **Thor E:** bật lên trời giáng búa, sét đánh khắp 15 m quanh chỗ đáp, choáng 1 giây. **C Giáp sấm sét:** sấm sét bọc người 3 giây, giảm 90% sát thương nhận. **Z Sức mạnh thần sấm:** mắt xanh rực 10 giây, +50% sát thương, sét liên tục đánh xuống trong 10 m quanh Thor (ưu tiên kẻ địch), nhảy lên đúng lúc để né.
- **Akaza** (nhóm Diệt quỷ, nhân vật mới): Q Không thức (7 luồng quyền áp), E Chung thức Thanh ngân loạn tàn quang, C *Phá hoại sát: Cước thức* (lướt 8 m tự bám kẻ địch gần hướng nhìn rồi đá văng mọi kẻ trên đường, dùng liên tiếp 3 lần rồi mới hồi 12 giây), Z La châm (+35% tấn công, +30% tốc chạy 12 giây). Nội tại hồi máu.
- **Cập nhật chiêu (12/2026):**
  - **Goku E Kaioken:** mỗi lần bấm cộng dồn 1 cấp (tối đa x5) – mỗi cấp đốt 10% máu tối đa, +20% tấn công, +10% tốc chạy; không giới hạn thời gian, mất khi bị hạ. Hào quang đỏ to dần theo cấp.
  - **Vegeta E Liên hoàn chưởng:** hai tay thay nhau bắn liên tục 10 phát chưởng khí vàng bám vào kẻ địch gần hướng nhìn nhất (32 m).
  - **Beerus C Trạng thái thần:** 12 giây, năng lượng tím bao bọc quanh người, +50% tấn công.
  - **Naruto Z Ảnh phân thân:** gọi 5 phân thân lao tới mục tiêu, lần lượt tung phi tiêu (chảy máu).
  - **Tengen Z Đạn mù:** ném 4 viên đạn mù, nổ thành khói tím xám – kẻ trúng bị mù 3 giây (người chơi tối màn hình; quái, boss, bot mất dấu mục tiêu; boss nửa thời gian).
  - **Akaza Q:** sát thương +30%.
  - **Gojo C Hách:** bật cao 3 m, lộn người rồi bắn quả cầu Hách đỏ khổng lồ vào mục tiêu, nổ rộng 6 m (thay cho Bành trướng lãnh địa).
  - **Sanji C Hoả cước – Sút cầu lửa:** đá sút quả cầu lửa bay xa tới mục tiêu trong 40 m, nổ lửa rộng 3,5 m, gây bỏng 3 giây.
  - **Đu dây (Q của Eren, Levi):** độ cao tối đa 6 m, mỗi lần đu xa khoảng 7 m.
  - **Bảng KDA:** góc phải màn hình hiện Hạ gục / Chết / Hỗ trợ của mình; bấm **L** (hoặc nhấp vào dòng đó) để mở bảng của mọi người trong trận. Hỗ trợ = gây sát thương lên nạn nhân trong 10 giây trước khi nó bị hạ.
  - **Gojo Z Vô hạn chú lực:** chú lực xanh bao quanh người 7 giây, +50% sát thương.
  - **Sylas:** Đồ vương chuyển từ phím R sang phím C, cướp chiêu chuyển từ phím T sang phím Z (R / T trở lại là kỹ năng rương đỏ).

- **Sylas** (nhóm Liên Minh Huyền Thoại, xích gông thòng xuống đất): đánh thường bằng nắm đấm; nội tại – mỗi chiêu tích 1 lượt (tối đa 3), đòn đánh kế tiếp xoay người quật xích 4,5 m. Q Quất xích (đập 9 m rồi nổ, làm chậm); E lướt ngắn 3,5 m, bấm lại trong 3,5 giây để phóng xích 22 m đu tới và làm choáng; C Đồ vương (hồi máu theo máu đã mất); Z cướp chiêu E của người chơi khác. Riêng Sylas dùng Z / V cho 2 kỹ năng rương đỏ.
- **Quan Vũ** (nhóm 🏯 Huyền thoại Á Đông; mặt đỏ, râu dài, chiến bào xanh, giáp vàng, trang bị sẵn Thanh Long Yển Nguyệt Đao): nội tại Võ Thánh (+25% sát thương lên quái và boss, hất văng mạnh hơn). Q *Thanh Long hoành tảo* (quét đao một vòng 6,5 m), E *Xích Thố xung phong* (cưỡi ngựa lao 14 m, tông văng và choáng), C *Lên ngựa Xích Thố* (bấm C lên / xuống ngựa, cưỡi không giới hạn, +70% tốc chạy), Z *Ngũ quan trảm tướng* (dịch chuyển chém lần lượt 5 kẻ địch trong 18 m rồi về chỗ cũ, bất tử lúc chém).
- **Kurosaki Ichigo** (nhóm 🌙 Bleach; tóc cam dựng, tử thần phục đen, trang bị sẵn Zangetsu): nội tại máu dưới 35% thì +40% sát thương. Q *Getsuga Tenshō* (kiếm khí trăng khuyết xuyên thấu), E *Bankai* (12 giây +35% tấn công, +30% tốc chạy), C *Shunpo* (dịch chuyển ra sau lưng mục tiêu, 2 lần), Z *Hollow hoá* (15 giây đeo mặt nạ Hollow, toả khí đen; Getsuga thành màu đen viền đỏ, giảm 50% hồi chiêu).
- **Saitama** (nhóm 👊 One Punch Man; đầu trọc, bộ liền thân vàng, áo choàng trắng cổ trùm vai cài cúc đen, găng và ủng đỏ cao, mặt chán đời đổi sang mặt nghiêm túc khi dùng E / C / Z): nội tại 10% cú đấm trừ thêm 15% máu hiện tại. Q *Đấm thường* (lao tới đấm gấp 4,5 lần), E *Nhảy ngang nghiêm túc* (7 giây di chuyển siêu thanh để lại hàng loạt dư ảnh: +70% tốc chạy, 35% đòn đánh trúng dư ảnh), C *Né thảnh thơi* (bước né 7 m, miễn sát thương 0,6 giây), Z *Cú đấm chết người* (tụ lực 0,6 giây, cú đấm siêu to rồi sóng xung kích khổng lồ đi thẳng qua cả bản đồ: xuyên giáp, thổi bay kẻ địch và xe cộ; hồi 20 giây).
- **Midoriya Izuku – Deku** (nhóm ⚡ My Hero Academia; theo bản thiết kế: tóc xanh rêu xoăn bù xù, tàn nhang, đồ anh hùng xanh két mảng đen, mặt nạ thở bạc, khăn vàng có đuôi bay, giáp vai và găng kem to, bắp tay sọc đỏ, thắt lưng đỏ, gối và ống chân đen, giày đỏ đế trắng): nội tại 15% cú đấm gây choáng. Q *St. Louis Smash* (lao 10 m, chân bọc tia chớp, đá vòng cung hất ngang), E *Hắc Tiên – Blackwhip* (roi đen-lục 18 m: trúng địch thì trói 1,2 giây và kéo lại gần, boss thì kéo Deku tới; trúng tường thì đu tới), C *Delaware Smash: Air Force* (búng ngón tay bắn sóng xung kích thẳng 24 m), Z *Full Cowl 100%: Detroit Smash* (tia chớp phủ người, mắt sáng, cú đấm lốc khí 36 m, tốn 25% máu).
- **Kujo Jotaro** (nhóm ⭐ JoJo; theo bản thiết kế: mũ học sinh phù hiệu vàng, áo khoác đen dài mở vạt lót kem, cúc và xích vàng, áo thun olive, hai thắt lưng hoa văn tam giác): nội tại giảm 15% sát thương nhận. Stand **Star Platinum** là mô hình người đầy đủ (da tím, tóc tím than dài, băng đô vàng, khăn đỏ, giáp vai olive, găng đen, khố trắng), hiện ra khi dùng chiêu. Q *ORA ORA ORA!* (Stand lao lên trước, đấm liên hoàn 20 cú trong 1,7 giây vào hình nón 4,8 m, nắm đấm dư ảnh và tia va chạm, cú cuối hất văng), E *Star Platinum: Phóng lướt* (Stand đẩy Jotaro lướt 10 m siêu tốc, tự bẻ hướng vào kẻ địch gần tâm ngắm, lướt xuyên quái nhỏ; tới nơi đấm thẳng làm khựng 0,45 giây), C *Star Platinum hộ thân* (kéo vành mũ, Stand khoanh tay chắn trước mặt: giáp 30% máu tối đa trong 2,5 giây), Z *The World* (ngừng thời gian 4 giây: kẻ địch trong 40 m đứng im, boss nửa thời gian, màn hình chuyển xám).
- **Đội trưởng Mỹ** (nhóm 🦸 Marvel; bộ giáp tàng hình xanh than kiểu Age of Ultron: sao trắng giữa ngực, sọc đỏ, giáp bụng bạc, đai da nâu, mũ chữ A có cánh, ủng da nâu, khiên Vibranium): nội tại giảm 12% sát thương. Q *Ném khiên Vibranium* (khiên tự tìm kẻ địch gần hướng ngắm, nảy qua tất cả mục tiêu xung quanh – mỗi lần nảy trong 10 m, tối đa 10 kẻ – mỗi kẻ choáng 0,7 giây rồi bay về tay), E *Khiên xung kích* (giơ cao khiên lao 10 m, húc văng kẻ trên đường sang hai bên, phá thế đỡ và khiên giáp), C *Thủ thế & Phản công* (dựng khiên 2,5 giây chặn 85% sát thương phía trước, sát thương chặn được tích thành lực; hết giờ đập khiên hình nón 6 m, kẻ trúng mất thăng bằng – choáng 1,2 giây), Z *Avengers – Khiên Vibranium* (bật lên không trung ném khiên phát sáng xuống kẻ địch gần tâm ngắm: nổ năng lượng diện rộng 10 m, choáng 1 giây; bất tử khi đang trên không).
- **Hulk** (nhóm 🦸 Marvel; da xanh rêu kiểu MCU, cơ bắp khổng lồ, mặt cau có, quần đen rách gấu, chân trần): nội tại giảm 15% sát thương. Q *Cú đấm hủy diệt* (lao 9 m dừng ngay trước địch, đấm nổ chấn động 3 m, hất tung và đánh văng thật xa), E *Dậm đất xung kích* (sóng xung kích 6,5 m, đất nứt, kẻ địch xung quanh ngã nhào 1 giây), C *Túm & ném* (túm kẻ gần nhất trước mặt trong 3,5 m, nhấc bổng ném văng 10 m: rơi xuống choáng 1 giây, văng cả kẻ đứng quanh; boss bị đập tại chỗ; trượt chỉ hồi 2 giây), Z *Thịnh nộ tối thượng* (1,1 giây phát sáng xanh, đất rung, miễn khống chế; rồi đấm xuống đất tạo sóng hủy diệt lan 18 m hất tung mọi kẻ địch; sau đó cuồng nộ 6 giây: +40% sát thương, +30% tốc đánh, +25% phòng thủ).
- **Người Nhện** (nhóm 🦸 Marvel; kiểu Ultimate Spider-Man: đỏ vân lưới, sườn – tay – chân xanh, nhện đen to giữa ngực, nhện đỏ sau lưng, mặt nạ mắt trắng viền đen): nội tại 10% né đòn. Q *Tơ trói & cú đá* (bắn tơ tự ngắm trong 16 m: trói chặt đối thủ 3 giây trong kén tơ, rồi lao tới đá cực mạnh; trượt chỉ hồi 2 giây), E *Đu tơ* (bắn tơ lên cao phía trước, đu vút 15 m), C *Giác quan nhện* (3,5 giây: tự né thần tốc 3 đòn đánh tới, mỗi lần lướt ngang 3,5 m), Z *Bão tơ nhện* (phóng lên không trung bắn hàng trăm sợi tơ phủ vùng 14 m: trói mọi kẻ địch 2,5 giây; rồi lao xuống đấm nổ tơ 6 m: sát thương cực đại, trói + choáng 1,2 giây; bất tử trong lúc dùng).
- **Iron Man** (nhóm 🦸 Marvel): ngoại hình giáp Mark 85 – đỏ sẫm và vàng sâm panh, mặt nạ vàng ôm theo mũ với khe mắt trắng phát sáng, lò phản ứng tam giác giữa ngực, bụng vàng chia múi, bắp tay và đùi vàng, cẳng tay – găng – ủng đỏ; cánh phản lực chỉ xoè ra khi bay.
- **Viego** (nhóm Liên Minh; tóc bạch kim, vương miện gai, áo giáp đen hở ngực vân xanh ngọc, áo choàng rách, đại kiếm xanh ngọc): Q *Kiếm Vương đâm xuyên* (đâm thẳng 5,2 m, đánh dấu kẻ trúng 5 giây: đánh thường vào nó hồi 5% sát thương gây ra), E *Hắc Long Phá* (tụ lực, lướt 8 m rồi chém rồng khí đen trước mặt, choáng 3 giây), C *Màn sương Suy Vong* (dải sương thẳng hết bản đồ rộng 5 m trong 6 giây, đứng trong sương thì tàng hình), Z *Giáng thế phá địa* (nhảy vồ tới kẻ địch gần tâm ngắm trong 10 m, đâm kiếm xuống đất, nứt đất 3 m). Nội tại **cướp xác**: hạ gục một nhân vật thì xác để lại linh hồn 6 giây, đứng gần bấm F để hồi 10% máu và nhập vào nhân vật đó 10 giây (ngoại hình và Q / E / C đổi theo nó, Z của Viego hồi ngay), hết giờ hoặc bị hạ thì trở lại Viego.
- Icon chiêu của 5 nhân vật này và Viego được vẽ riêng bằng canvas (public/skillicons.js), các nhân vật khác vẫn dùng emoji.
- Cân bằng sát thương chiêu: bảng BALANCE cuối phần SPECIALS trong public/shared.js nhân hệ số vào sát thương các chiêu vượt quá 1,8 lần trung vị cùng phím (tính theo sát thương / giây hồi chiêu), hoặc Q yếu dưới 0,55 lần; một số chiêu Z (và C của Zenitsu) được đặt sát thương / hồi chiêu cố định theo yêu cầu.
- Cả 5 nhân vật có trong bốc thăm Võ đài Thiên hạ đệ nhất; Ichigo, Saitama, Deku, Jotaro có trong ARAM ngẫu nhiên.
- **Yasuo** (Liên Minh Huyền Thoại, kiếm khách gió, trang bị sẵn Kiếm Kẻ Bất Dung Thứ): nội tại 30% chí mạng. Q Đâm thép 6,5 m – đâm trúng 2 lần thì có nội tại lốc trong 6 giây (biểu tượng 🌪️ trên thanh máu): Q kế tiếp thành lốc xoáy hất tung 1,5 giây; E Quét kiếm lướt 8 m, dùng liên tiếp 5 lần (trúng cũng tính cho nội tại Q; khi đang có lốc thì hất tung mục tiêu 1,5 giây); bấm Q ngay trong lúc lướt E thành lướt kiếm xoay vòng quanh người (có lốc thì hất tung); C Tường gió: chém kiếm từ dưới lên dựng tường chặn mọi sát thương (kể cả boss) trong 4,5 giây; tay trái luôn cầm vỏ kiếm sát hông; Z Chung kết chỉ dùng được khi có kẻ địch đang bị hất tung: phóng lên không trung, giữ các mục tiêu lơ lửng và chém 4 nhát. Phím X: ngồi xe lăn / đứng dậy (lăn nhanh hơn 15%, không nhảy được); đang dính hiệu ứng xấu thì X vẫn là uống bia.
- **Lucius** (nhóm Thần Thoại; hiệp sĩ giáp bạc – lam, tóc bạc, trang bị sẵn Thương Băng Lam): nội tại 25% chí mạng. Q Thương xung kích: lao tới kẻ địch gần nhất (10 m) đâm choáng 1,8 giây. E Phi thương trấn địa: bật nhảy 4 m phi thương, thương hoá khổng lồ găm xuống chỗ mục tiêu, đất nứt nẻ, sát thương lớn trong 4 m. C Lướt chém thương: lướt 9 m chém xuyên kẻ địch rồi chạy nhanh hơn 70% trong 5 giây. Z Mưa thương: 7 thanh thương xoay quanh người 10 giây, tự lao vào kẻ địch gần nhất trong 16 m; trong thời gian này E phi 3 cây thương cùng lúc.
- **Zeus** (nhóm Thần Thoại; vị thần sấm cơ bắp, râu tóc bạc, váy trắng viền vàng): đánh thường là **quyền sấm chớp** (đấm nhanh, nội tại 20% chí mạng, 12% mỗi cú giật điện choáng 0,5 giây). Q Thiên lôi: ném tia sét xanh giật nhiều nhánh vào kẻ địch, choáng 2 giây. E Giáo sét xuyên thấu: GIỮ phím E để tụ lực (tối đa 3 giây), thả ra phi tia sét vàng kim xuyên thấu mọi kẻ địch trên đường 42 m – tụ càng lâu tia sét càng to, sát thương chuẩn càng lớn (70 → 340). C Khiên sấm chớp: chặn mọi sát thương 5 giây. Z Bão thần Olympus: mắt sáng rực, bão sấm chớp tím trắng (quá tải) giáng xuống trong 6 m suốt 6 giây.
- **Hades** (nhóm Thần Thoại; chúa tể địa ngục tóc bạc, áo choàng xanh, trang bị sẵn Ma kiếm Hắc Ám): nội tại 20% chí mạng. Q Huyết kiếm hắc ám: 5 giây hồi máu bằng 10% sát thương gây ra. E Xích ma thuật: xích từ lòng đất trói kẻ địch đầu tiên trên đường thẳng 3 giây, bỏ chạy sẽ bị kéo lại, hết giờ xích nổ. C Cổng địa ngục: triệu hồi 3 chiến binh linh hồn (12 giây) tự đánh kẻ gần nhất, ưu tiên mục tiêu Hades vừa dùng chiêu, hết giờ phát nổ diện rộng. Z Lãnh địa địa ngục: vùng 12 m trong 10 giây, kẻ địch bị chậm, mỗi giây linh hồn tấn công gây sát thương phép.
- **Dương Tiễn** (nhóm Tây Du; nhị lang thần giáp bạc, trang bị sẵn Tam tiêm lưỡng nhận thương): nội tại 20% chí mạng, mỗi đòn trúng tích Thần lực (tối đa 5 tầng, +4% sát thương mỗi tầng). Q Thương trảm: dùng liên tiếp 3 lần như Q của Aatrox: chém vòng cung, đâm xuyên 8 m (11 m nếu lần 1 trúng tướng địch), rồi giáng thương đập đất hất tung. E Thiên Nhãn: tia thần quang 26 m gây sát thương phép, làm chậm và đánh dấu 7 giây; đánh vào mục tiêu bị đánh dấu gây thêm sát thương chuẩn. C Thần khuyển đen: triệu hồi chó thần đen toả hắc khí 20 giây, chỉ số bằng 40% của Dương Tiễn, tự đuổi cắn kẻ địch gần nhất. Z Thần Long: rồng phương Đông trắng vàng trồi lên, bay vút lên trời rồi bổ xuống vùng chỉ định (28 m) với Dương Tiễn cưỡi trên cổ, quét hất tung, nổ thần lực 11 m rồi dư chấn nổ thêm lần hai.
- **Tần Thủy Hoàng** (nhóm Thần Thoại, đánh bằng đôi găng): dạng thường bịt mắt vải trắng có miếng vảy đỏ, áo đen cổ đứng hở vai, găng đen hở ngón, đai vảy đỏ, quần trắng, giáp gối vàng, ủng nâu buộc dây; tháo bịt mắt thì mắt sáng trắng, tay áo đen, móng rồng vàng trên vai, dải lụa đỏ hồng buông tới đất, giày xanh, tay cầm dải bịt mắt. Nội tại 20% chí mạng. **Q Đột Kích Đế Quyền**: lao tới theo hướng ngắm, bá thể khi lướt, tàn ảnh đen vàng, đấm thẳng tạo sóng chấn hình nón ở nắm tay, đẩy lùi nhẹ · **E Long Chưởng Tụ Lực**: giữ phím để tụ 3 mốc (Thường · Tụ nửa · Cực đại, tối đa 200% sát thương), vẫn đi chậm được, hạt sáng hút vào lòng bàn tay, thả phím bắn long chưởng nổ khi trúng; đang Z thì mạnh hơn 30% và nổ rộng hơn · **C Bá Thể Phản Chấn**: thế đỡ 0,5 giây, bị đánh trúng thì vô hiệu đòn và hiệu ứng khống chế, loé vàng, sóng chấn quanh thân và lập tức chưởng phản công kẻ ra đòn (choáng 0,8 giây); không ai đánh thì kết thúc · **Z Thiên Nhãn Đế Uy** (20 giây, hết hiệu lực mới hồi chiêu 10 giây): tháo bịt mắt, bất tử 0,35 giây, mắt sáng trắng, toàn thân toả sức mạnh trắng; đòn thường thành chưởng trắng bay nhanh, xa, đẩy lùi mục tiêu; hút máu 20% sát thương gây ra (một nửa với quái thường); hết giờ bịt mắt quấn lại.
- **Akali** (Liên Minh Huyền Thoại, nữ sát thủ tóc đuôi ngựa cao, khăn bịt mặt xanh, croptop xanh, dây thừng quấn hông, trang bị sẵn Liềm Kama, tay kia cầm kunai): nội tại 20% chí mạng; mỗi khi chiêu trúng mục tiêu, Akali xoay tròn liềm kama chém thêm một nhát chí mạng. Q Kunai liệt địa: ném chùm kunai cắm xuống đất hình quạt 6 m, đất nứt, làm chậm. E Màn sương sen: sương 4 m trong 4 giây, đứng trong thì tàng hình và chạy nhanh. C Én lộn sen rơi: lộn lùi, phóng phi tiêu đánh dấu (hiện dấu trên đầu mục tiêu), bấm C lần nữa lao tới chém và choáng 1,2 giây. Z Song liên đoạn hồn: chọn kẻ địch trong 12 m, lộn nhào qua người nó gây sát thương và choáng 1 giây; bấm Z lần nữa lướt 10 m gây sát thương chí mạng (càng mất máu càng đau).
- **Tryndamere** (Liên Minh Huyền Thoại; man vương cởi trần, mũ sắt hai sừng, giáp vai trái, váy giáp vảy đen, trang bị sẵn Kiếm Man Vương và luôn kéo lê kiếm khi đi): nội tại 20% chí mạng. Q Hắc kiếm cuồng nộ: kiếm toả hắc khí 5 giây, mọi đòn chí mạng. E Tiếng gầm man vương: ngửa mặt gầm lên, choáng 1,5 giây kẻ địch trong 3,5 m. C Xoáy kiếm: lướt 8 m xoay chém 3 vòng. Z Bất tử cuồng nộ: 7 giây máu không xuống dưới 1, người toả khí tức đỏ, chạy nhanh hơn 70%.
- **Yone** (Liên Minh Huyền Thoại, kiếm khách hai thanh kiếm, trang bị sẵn Song kiếm Azakana): nội tại 30% chí mạng. Q Chọc thẳng 7 m – chọc trúng 2 lần thì trong 6 giây Q kế tiếp thành lướt chém 9 m, hất tung mọi mục tiêu trên đường lướt 1,5 giây. E Xuất hồn: hồn lướt tới 5 m, xác đứng lại; sau 7 giây (hoặc bấm E lần nữa) hồn về xác và gây thêm 20% tổng sát thương đã gây lên từng mục tiêu. C Giáp hồn: hồn xanh xuất ra khỏi xác cùng chém rộng phía trước, trúng thì hồn kẻ địch bị rút về Yone thành giáp bằng 30% máu tối đa trong 4 giây. Z Phong ấn số mệnh: lướt 14 m chém xuyên, dồn mọi mục tiêu trúng đòn (kể cả boss) lại một chỗ trước mặt và hất tung 1,2 giây. Ngoại hình: mặt nạ quỷ đỏ có sừng, cởi trần quấn băng, hai lọn tóc dài trước ngực, váy hakama xanh đen viền đỏ, hai tay hai kiếm (bạc và đỏ).
- **Ekko** (Liên Minh Huyền Thoại, cậu bé bẻ cong thời gian, trang bị sẵn Kiếm thời gian Z-Drive): da nâu, tóc dreadlock bạc trắng bịt kim loại, vệt sơn trắng qua mắt phải, khăn đỏ, áo không tay kem – xanh rêu, quần ống rộng vá ô, ba lô Z-Drive sáng xanh ngọc. Luôn có **cái bóng thời gian** xanh trong suốt đi theo sau, lặp lại mọi chuyển động của Ekko trễ 3 giây. Nội tại 20% chí mạng. **Q** Thiết bị thời gian: phóng quả cầu năng lượng xanh nối dây về tay, bay 13 m rồi tự quay về, trúng cả lượt đi lẫn lượt về (làm chậm). **E** Vùng hội tụ: đánh dấu vùng bán kính 6 m chỉ Ekko thấy; sau 4 giây (giữ 3 giây) Ekko bước vào vùng thì nhận giáp ảo 30% máu tối đa, kẻ địch trong vùng choáng 3 giây. **C** Gõ thời không: lướt 8 m rồi gõ nổ, choáng 0,7 giây. **Z** Hồi quy thời gian: tua ngược về chỗ cái bóng, đất nổ tung 3 m quanh người, hồi 30% máu.
- **Tôn Ngộ Không** (Tây Du Ký, Tề Thiên Đại Thánh, trang bị sẵn Như Ý Kim Cô Bổng đỏ bịt vàng): tóc và râu quai nón lông khỉ vàng nâu, mũ vàng cắm hai lông trĩ đỏ, vòng kim cô, áo choàng đỏ, giáp vảy vàng, giáp vai đầu rồng, váy da hổ viền lông trắng, hồ lô vàng, giáp chân vàng. Nội tại: 20% đòn chí mạng. **Q Như Ý hoá lớn**: gậy khổng lồ (to gấp đôi) dài 30 m, rộng 4,4 m đập xuống phía trước, nứt đất, choáng 0,8 giây · **E Thân ngoại hoá thân**: tàng hình 4 giây, để lại 5 phân thân tự chạy tới mục tiêu gần nhất đánh gậy trong 9 giây · **C Cân đẩu vân**: đứng yên trên mây bay cao 3 m, lướt nhanh hơn 45% (bấm lại để xuống) · **Z Xoay gậy giáng thế**: xoay gậy rồi lướt 10 m, giáng gậy nổ 3,6 m ở điểm đáp.
- **Châu Tinh Trì** (Tuyệt Đỉnh Kung Fu, đánh tay không bằng Quyền Kung Fu): tóc đen xù mái lởm chởm, áo kung fu trắng cổ đứng cài khuy tết, tay áo xắn, đai vải đỏ thắt nút bên hông, quần đen ống rộng, xà cạp trắng, giày vải đen. Nội tại: 20% cú đấm chí mạng. **Q Tốc quyền**: lướt tới đúng mục tiêu (tối đa 8 m) đấm, choáng 2 giây · **E Thiếu Lâm cước**: lao tới đúng mục tiêu (tối đa 9 m) đá hất tung 1,2 giây · **C Phản đòn**: thế thủ 2,5 giây, đòn đầu tiên trúng người bị vô hiệu và Châu Tinh Trì lướt tới (trong 14 m) đánh trả, choáng 1,2 giây · **Z Như Lai thần chưởng** (hồi 15 giây, dùng được cả khi đang nhảy): bật cao 10 m, đạp vào con hạc đang bay bật thêm 10 m, rồi chúi đầu lao xuống giơ tay chưởng, bàn tay Phật khổng lồ giáng xuống quanh người, sát thương cực lớn, hất tung mọi kẻ địch trong 17 m suốt 2 giây, đất in dấu bàn tay.
- **Lee Sin** (Liên Minh Huyền Thoại, nhà sư mù, đánh tay không): nội tại 12% cú đấm gây choáng 0,6 giây. Q Sóng âm bay 21 m – trúng thì trong 3 giây bấm Q lần nữa để lao tới đá; E Địa chấn đấm xuống đất bán kính 5,5 m, làm chậm 3 giây; C Kim cang tạo giáp bằng 10% máu tối đa trong 4 giây; Z Vô ảnh cước lao tới kẻ địch phía trước, tung một cú đá cực mạnh: mục tiêu vừa bị hất tung gần 1 giây vừa văng xa 3 m.
- **Zed** (Liên Minh Huyền Thoại, ninja bóng tối, mũ giáp kín, hai lưỡi dao cẳng tay – mỗi đòn chém liền hai tay): nội tại đòn chém vào mục tiêu dưới 50% máu gây thêm 30%. Q Phi tiêu sắc lẹm bay thẳng 22 m, xuyên mọi kẻ trên đường. E Phân thân bóng tối: dư ảnh xuất hiện 8 m phía trước trong 5 giây, bấm E lần nữa để đổi chỗ; dư ảnh bắt chước Q và C. C Đường kiếm bóng tối: xoay chém quanh người 4 m, làm chậm. Z Dấu ấn tử thần: lao ra sau lưng kẻ địch phía trước (10 m), bất tử lúc lao, để lại dư ảnh ở chỗ cũ; sau 4 giây dấu ấn nổ gây thêm 70% tổng sát thương Zed đã gây lên mục tiêu trong lúc đánh dấu. Mỗi đòn chiêu trúng tướng địch (người chơi, boss) giảm 1 giây hồi chiêu E.
- **Alistar Bò Sữa** (Liên Minh Huyền Thoại, trang phục bò sữa: bò trắng đốm đen to lớn, mõm hồng đeo khoen vàng, sừng cong, chuông bò ở cổ, nắm đấm móng guốc): nội tại da bò dày – nhận ít hơn 10% sát thương. **Q Nghiền nát**: đập xuống đất, sát thương 4,5 m quanh người và hất tung kẻ địch 1 giây. **E Húc**: lao tới mục tiêu trong 14 m, húc gấp 3 đòn đánh (tối thiểu 60) và hất văng rất xa. **C Dậm chân**: sát thương mọi mục tiêu trong 1 m quanh Alistar. **Z Ý chí bất khuất**: gầm lên giải trừ mọi khống chế (dùng được cả khi đang bị choáng / câm lặng), miễn khống chế và giảm 50% sát thương nhận vào trong 7 giây. **X**: đứng gõ chuông bò (biểu cảm, thay cho uống bia).
- **Đánh từ trên cao**: khi đang bay, đang nhảy hoặc đu bộ cơ động, đòn cận chiến với xuống mục tiêu dưới đất tới 3,2 m, chưởng tia vẫn trúng, đạn/chiêu bắn tự chúc xuống mục tiêu bên dưới (Anh Hoàng đập cầu, Iron Man, Superman…).
- **Bấm liền chiêu**: phím chiêu bấm lúc chiêu trước còn đang thực hiện được nhớ lại 0,9 giây và tự chạy ngay khi xong, không bị khựng.
- **Okkotsu Yuta – Chú thuật sư đặc cấp** (nhóm 🌀 Jujutsu Kaisen; đồng phục trắng cổ đứng cao cúc vàng, đai thừng trắng, quần đen, giày cổ cao trắng, túi kiếm đen đeo chéo vai, tóc đen rối, mắt thâm quầng; trang bị sẵn Katana chú lực chuôi đỏ đô hào quang tím): nội tại *Rika bảo hộ* giảm 10% mọi sát thương nhận. **Rika** là mô hình riêng: thân trắng đốm đen, đầu vòm trắng thuôn dài như mũ trùm có sọc dọc (không mắt), cúi về trước với cái miệng khổng lồ há dọc đầy răng nhọn, tóc trắng dài như xúc tu, ngực gầy lộ xương sườn, hai cánh tay khổng lồ móng đen, đuôi khói đen cuộn chóp; cao khoảng 5,5 m (khoảng 7,5 m trong lãnh địa). **Q Katana: Chú Lực Trảm** (hồi 7 giây): lướt 7 m chém xuyên (vật lý + chú lực, né chiêu khi lướt), trúng tướng địch +15% tốc chạy 2 giây; trong 4 giây bấm lại để chém ngược. **E Rika: Giải Phóng** (16 giây): Rika hiện ra vươn tay đấm kẻ địch gần nhất phía trước (9 m), hất tung nhẹ, rồi cào mục tiêu mỗi 0,5 giây suốt 3 giây; mục tiêu dưới 30% máu thì Rika đập kết liễu. **C Phản Chuyển Thuật Thức** (20 giây): hồi 20% máu (Rika đang hiện diện thì thêm 15%), đồng minh trong 8 m hồi 10%, giải một hiệu ứng bất lợi nặng nhất; dùng được cả khi đang bị choáng / đóng băng / câm lặng. **Z Lãnh Địa Triển Khai: Chân Nhân Ái** (25 giây): vòm kín 13 m trong 12 giây, hàng ngàn katana cắm khắp đất, kẻ địch bên trong bị giam; mỗi 1,8 giây rút một thanh kiếm chứa thuật thức sao chép ngẫu nhiên trúng chắc chắn mọi kẻ địch trong vòm (Chú Ngôn "Đứng im!" choáng · Chú Ngôn "Nổ tung!" · Granite Blast · Hắc Thiểm chí mạng), Rika hiện nguyên hình cào kẻ gần nhất mỗi 1,1 giây; kết thúc bằng **Thanh Kiếm Định Mệnh** – katana khổng lồ phát sáng chém chéo cắt ngang lãnh địa, Rika đập xuống hất tung.
- **Sung Jin-Woo – Chúa tể Bóng tối** (nhóm 🗡️ Solo Leveling; áo khoác dài đen mở vạt cổ dựng viền xanh ngọc, áo thun xám, quần đen, thắt lưng có xích, tóc đen rối, mắt trái loé xanh; trang bị sẵn Song đao Kamish – mỗi tay một thanh, lưỡi rực đỏ): nội tại 15% chí mạng, +8% tốc chạy. Q *Ảnh Bộ* (hiện ra ngay sau lưng kẻ địch gần tâm ngắm trong 14 m, chém một nhát cực nhanh, choáng 0,5 giây; không có mục tiêu thì không mất lượt) · E *Truy Kích Bóng Tối* (8 lưỡi kiếm bóng tối trồi lên từ cái bóng, lần lượt truy đuổi kẻ địch phía trước trong 16 m, làm chậm) · C *Giáp Bóng Tối* (lá chắn 20% máu tối đa + giảm 25% sát thương nhận trong 5 giây) · Z *Đội Quân Bóng Tối* ("Hãy trỗi dậy!": 14 giây triệu hồi Bellion – kiếm roi quét rộng, Beru – Kiến Vương cực nhanh, đánh trúng hồi máu, Igris – kỵ sĩ giáp đen chùm lông đỏ, cùng 6 lính bóng tối tự bao vây kẻ địch; gai bóng tối liên tục đâm mọi kẻ địch trong 12 m quanh Jin-Woo; Jin-Woo gục thì đội quân tan biến).
- **Chainsaw Man – Người Cưa** (nhóm 🪚 Chainsaw Man; đầu máy cưa cam đỏ có hộp máy, tay cầm và bộ khởi động, lưỡi cưa lớn mọc từ trán, hàm răng nhọn cong; sơ mi trắng xắn tay bê bết máu, cà vạt đen buông lỏng, thắt lưng nâu, quần tây đen, giày thể thao trắng đỏ, dây giật khởi động giữa ngực; Lưỡi cưa tay mọc dọc mỗi cẳng tay, chĩa ra quá nắm tay): nội tại mỗi nhát cưa gây chảy máu 2 giây, hồi 1% máu mỗi giây. Q *Cưa Xé* (lao thẳng 9 m, 3 nhát cưa xé mọi kẻ địch trên đường, nhát cuối hất văng, chảy máu) · E *Cuồng Cưa* (xoay người 2,4 giây vẫn chạy được, bão cưa 3,8 m cắt liên tục) · C *Bản Năng Quỷ* (hồi 12% máu, thêm 2% mỗi giây và giảm 30% sát thương trong 5 giây, giải khống chế, dùng được cả khi bị choáng) · Z *Ác Quỷ Cưa Máy* (10 giây hoá quỷ to lớn, lưỡi cưa mọc khắp vai lưng: +35% sát thương, +25% tốc chạy, giảm 20% sát thương nhận, miễn khống chế, hút 12% sát thương thành máu; mỗi 1,1 giây tự lao vào kẻ địch gần nhất trong 9 m cưa nát xung quanh 3,4 m).
- **Baki Hanma – Quái Vật Võ Thuật** (nhóm 👹 Baki; cởi trần cơ bắp cuồn cuộn, quần đùi đỏ chữ trắng, băng trắng quấn cổ tay cổ chân, chân trần; đánh tay không – Quyền Hanma): nội tại 12% mỗi cú đấm làm choáng 0,5 giây, 8% né đòn. Q *Liên Hoàn Quyền* (9 cú đấm cực nhanh hình nón trước mặt, cú thứ 10 hất văng) · E *Đòn Đá Sấm Sét* (xoay người đá vòng cầu quét 240°, hất văng và hất tung) · C *Phản Xạ Tuyệt Đối* (2,5 giây giảm 60% sát thương, đòn cận chiến trúng người bị phản đòn ngay) · Z *Quỷ Diện Hanma* (cơ lưng hiện mặt quỷ, 8 giây +40% sát thương, +35% tốc chạy, +30% tốc đánh, miễn khống chế; tung 8 đòn quét 5 m rồi đấm nổ mặt đất).
- **Râu Trắng – Người Đàn Ông Mạnh Nhất Thế Giới** (nhóm 🏴‍☠️ One Piece; khổng lồ, ria trắng lưỡi liềm, khăn đen trùm đầu, ngực trần sẹo chữ thập, áo choàng thuyền trưởng trắng lót đỏ khoác vai cầu vai vàng, đai tím, quần ống túm, ủng đen; trang bị sẵn đại đao Murakumogiri): nội tại giảm 15% sát thương nhận, hất văng mạnh hơn 40%. Q *Chấn Động Quyền* (gồng rồi đấm ra sóng xung kích 12 m) · E *Địa Chấn* (cúi người giơ hai tay tích lực 3 giây, ánh sáng trắng trên tay lớn dần, rồi giáng xuống đất nứt 4 m, hất tung) · C *Rung Chấn Phòng Ngự* (3 giây giảm 50% sát thương, đẩy văng kẻ áp sát mỗi 0,5 giây) · Z *Thiên Băng Địa Liệt* (3 đợt sóng chấn động khổng lồ 14 m, hất tung).
- **Ryomen Sukuna – Vua Lời Nguyền** (nhóm 🌀 Jujutsu Kaisen; tóc hồng dựng, mắt thứ hai dưới mắt chính, vạch xăm mặt, cởi trần hình xăm đen ở ngực và cẳng tay, quần đen; đánh tay không): nội tại 20% chí mạng. Q *Giải* (nhát chém vô hình trúng gần như tức thì kẻ địch gần tâm ngắm trong 14 m) · E *Bát* (6 nhát chém hình quạt 100° trước mặt) · C *Chú Lực Phòng Ngự* (lá chắn 12% máu + giảm 35% sát thương trong 4 giây) · Z *Phục Ma Ngự Trù Tử* (lãnh địa 14 m trong 6 giây, điện thờ quỷ hiện sau lưng, mỗi 0,3 giây chém trúng chắc chắn mọi kẻ địch bên trong).
- **Fushiguro Megumi – Thập Chủng Ảnh Pháp Thuật** (nhóm 🌀 Jujutsu Kaisen; đồng phục xanh than cổ đứng cao, tóc đen dựng nhọn; đánh tay không): nội tại 10% né đòn, +8% tốc chạy. Q *Ngọc Khuyển* (hai thần khuyển trắng – đen trồi lên từ bóng cắn mục tiêu rồi truy đuổi 6 giây) · E *Nue – Lôi Điểu* (chim sét bay tới khu vực chỉ định phóng sét 4,5 m, choáng) · C *Thế Thân Bóng Tối* (miễn nhiễm 1 giây, tàng hình 1,5 giây, giảm 30% sát thương 3 giây) · Z *Ma Hư La* (triệu hồi thức thần khổng lồ to gấp đôi có bánh xe thích nghi 15 giây, truy đuổi chém kẻ địch; cứ 3 giây tung lần lượt 3 tuyệt kỹ: Trảm Diệt Tà – sóng kiếm thẳng 13 m, Giáng Thế Chấn Địa – nhảy giáng nứt đất 6,5 m hất tung, Pháp Luân Chuyển – sóng vàng 8 m gây choáng; mỗi đòn trúng thích nghi +8% sát thương, tối đa 6 nấc).
- **Geto Suguru – Chú Linh Thao Thuật** (nhóm 🌀 Jujutsu Kaisen; áo tu sĩ xanh than tay rộng, cà sa xanh lục khung vàng, hakama, dép zori, tóc đen dài búi nửa đầu, khuyên tai lớn; đánh tay không): nội tại giảm 10% sát thương nhận, hồi 0,8% máu mỗi giây. Q *Chú Linh Truy Kích* (chú linh quái vật lao tới truy đuổi kẻ địch gần tâm ngắm, ngoạm xé và làm chậm) · E *Rồng Chú Linh* (rồng chú linh thân đốt lao thẳng 15 m, 3 lần nghiền nát, lần cuối hất văng) · C *Chú Linh Phòng Hộ* (lá chắn 15% máu 4 giây, chú linh quấn quanh đẩy lùi kẻ áp sát) · Z *Tối Cực Chú Thuật: Uzumaki* (gom hàng nghìn chú linh thành quả cầu xoáy 1,5 giây rồi phóng luồng năng lượng 20 m).
- **Kibutsuji Muzan** (nhóm 👺 Kimetsu no Yaiba; vest trắng, gi-lê hoa văn paisley đỏ đô cúc vàng, sơ mi trắng cà vạt đen, áo choàng đen cổ dựng cao lót đỏ thẫm, quần trắng, móng tay tím oải hương; trang bị sẵn Vuốt quỷ): nội tại hồi 1,5% máu mỗi giây. Q *Huyết Tiên Loạn Vũ* (8 xúc tu máu đỏ đen mọc từ lưng và hai tay, quét quạt 150° dài 11 m 3 lần, trúng nhiều mục tiêu: mỗi đòn 120% sát thương vật lý, đòn cuối 200% và hất tung 1 giây), E *Huyết Hải Quỷ Vực* (đập tay xuống đất tạo biển máu bán kính 7 m trong 5 giây, gai xương và xúc tu liên tục trồi lên: kẻ địch bên trong chậm 35% và mỗi giây chịu 100% sát thương huyết thuật; Muzan đứng trong vùng +25% tốc chạy), C *Tái Tạo Tối Thượng* (6 giây: mỗi giây hồi 8% máu tối đa – dưới 20% máu thì 12%, giảm 40% sát thương nhận vào, thanh tẩy làm chậm và suy yếu), Z *Quỷ Vương Giáng Thế* (hoá **dạng quỷ** 15 giây: cởi trần, da tái hằn gân thịt đỏ, miệng đầy răng trên vai và cánh tay, tóc trắng bạc dài, xúc tu xương nhiều đốt mọc từ lưng; xúc tu máu trồi lên khắp 15 m: 8 đợt sát thương, trúng từ 2 đợt bị chậm 40%, đợt cuối nổ mạnh; trúng ít nhất một kẻ thì hồi 15% máu).
- **David Martinez** (nhóm 🌃 Cyberpunk: Edgerunners; mặt nghiêm, mắt mí nặng lờ đờ có quầng thâm, mày dày, đường nối cyberware ở thái dương, má và cằm; áo khoác vàng lửng mở phanh ngực, sọc trắng trên tay áo, đường ghép cyberware trên ngực, quần túi hộp xanh mòng két, hai bàn tay cyber đen, xương sống cấy ghép phát sáng xanh lá; đánh tay không bằng Nắm đấm Cyberware): nội tại Cyberware (xem bảng nội tại). Q *Sandevistan: Tốc Biến* (3 giây +150% tốc chạy, +60% tốc đánh, miễn làm chậm, để lại phân thân tốc độ nhiều màu; đòn đánh kế tiếp lao vút tới mục tiêu gần nhất 9 m), E *Gorilla Arms: Thiết Quyền* (cú đấm hất văng thật xa, mục tiêu va tường thì nhận thêm sát thương và choáng 0,6 giây), C *Quickhack: Quá Tải Hệ Thống* (khoá tối đa 3 mục tiêu trong 18 m: sát thương, chậm 50% 2 giây, câm lặng 1 giây), Z *Cyberskeleton: Hủy Diệt* (12 giây khoác bộ khung giáp khổng lồ màu thép sẫm – giáp vai và tấm cánh sau lưng to bản, ống dẫn phát sáng cam đỏ, súng gắn hai cẳng tay – trường trọng lực bao quanh: +100% sát thương, +50% phòng thủ, +40% tốc chạy, đòn thường tạo sóng xung kích; Q / E / C / Z đổi thành *Gravity Crush* – hút kẻ địch vào vùng 5 m rồi nghiền nát, *Titan Punch* – sóng xung kích thẳng 12 m hất tung, *Gravity Field* – trường trọng lực 7 m làm chậm 70%, *David's Last Stand* – nổ diện rộng 11 m rồi thoát Cyberskeleton; hết giờ tự nổ 9 m).
- **Tanjiro, Zenitsu, Rengoku** đổi bộ chiêu mới, thêm Z (xem bảng 👺 Kiếm sĩ diệt quỷ); ngoại hình Tanjiro (haori ca rô xanh lá – đen, hoa tai hanafuda, hòm gỗ sau lưng) và Zenitsu (haori vàng chuyển cam xuống gấu, hàng tam giác trắng) làm lại theo nguyên tác.
- **Deku Q St. Louis Smash:** Full Cowl bọc tia chớp, lao tới kẻ địch gần tâm ngắm nhất (12 m) để lại dư ảnh rồi đá Smash: hất lùi, choáng 1,2 giây.
- **Người Nhện E Đu tơ:** đu liên tiếp 6 lần (dùng được cả trên không), mỗi lần vút tới 14 m, càng đu càng lên cao nhưng không quá 10 m so với mặt đất; dùng hết 6 lượt mới hồi 8 giây.
- **Sửa lỗi nhảy:** phím Space không đưa nhân vật lên cao do dòng cập nhật độ cao bị lẫn vào chú thích – đã sửa.
- Bỏ nhân vật **Kafka – Quái vật số 8**.
- **Thanos – dịch chuyển đấm**, **Gojo C** Bành trướng lãnh địa (nay là Hách – xem phần cập nhật chiêu), **Thor C** Sức mạnh thần sấm (nay là Giáp sấm sét, Sức mạnh thần sấm chuyển sang Z), **Toji C** Thiên dữ ảnh bộ (dịch chuyển 4 lần liên tiếp, không chém: ra sau lưng kẻ địch phía trước, không có thì lướt 10 m), **Levi E** xoay 20 vòng.

## Điều khiển

| Phím | Tác dụng |
|---|---|
| W A S D | Di chuyển |
| Chuột | Xoay camera |
| Chuột trái (giữ) | Tấn công |
| Chuột phải (giữ) | Giơ khiên (đã bỏ chế độ ngắm) |
| O | Bật/tắt **góc nhìn thứ nhất** (bắn theo đúng tâm màn hình) |
| P | Đổi khoảng cách camera: **Gần / Xa / Xa hơn** (lưu lại cho lần sau) |
| Space | Nhảy (có thể nhảy lên thùng, ghế thấp) |
| Shift | Lướt nhanh |
| 1 / 2 / Tab / lăn chuột | Đổi vũ khí |
| Q / E | Chiêu thứ nhất / thứ hai của nhân vật |
| F | Mở rương kỹ năng (đỏ) / lên – xuống phương tiện |
| R / T | Dùng kỹ năng thần thoại ô 1 / ô 2 |
| C | Chiêu thứ ba của nhân vật nguyên tác (Goku, Vegeta, Luffy, Naruto: biến hình) |
| Z | Chiêu cuối của nhân vật nguyên tác (Goku: chỉ ở dạng Bản năng vô cực) |
| X | Uống bia: giải hiệu ứng khống chế, làm chậm, thiêu đốt (hồi chiêu 20 giây) |
| V | Khoá mục tiêu gần nhất phía trước; bấm lại để đổi sang mục tiêu kế tiếp (Sylas: V vẫn là kỹ năng rương đỏ) |
| B | Huỷ khoá mục tiêu |
| Esc | Tạm dừng |
| ⚙️ (góc trên bên phải) | Cài đặt đồ hoạ (lưu lại cho lần sau): chọn nhanh Cực thấp / Thấp / Trung bình / Cao, hoặc chỉnh riêng Độ phân giải, Bóng đổ, Hiệu ứng hạt, Tầm nhìn, Giới hạn FPS (30/60/không), Hiện FPS – để giảm lag trên máy yếu |

**Khiên:** đỡ được đòn từ phía trước, giảm 90% sát thương nhưng tốn năng lượng khiên (thanh xanh dưới thanh máu). Khiên vỡ → choáng 1.6 giây. Khiên tự hồi khi hạ xuống. Súng/cung/phi tiêu có hỗ trợ ngắm nhẹ vào kẻ địch gần tâm ngắm.

## Cấu trúc

```
server.js          Server HTTP + WebSocket (tự cài đặt), phòng chơi, sát thương, đạn, khiên, bot
public/index.html  Giao diện menu / phòng chờ / HUD
public/shared.js   Dữ liệu dùng chung: vũ khí, map, va chạm (server và client cùng dùng)
public/main.js     Client: menu, mạng, vòng lặp game, hiệu ứng
public/character.js  Nhân vật anime, trang phục, mô hình 26 vũ khí, khung xương + animation
public/vehicles.js   Mô hình phương tiện: xe máy, ô tô, ngựa, chó
public/maps.js     các bản đồ (gồm map ARAM Cầu Băng)
public/icons.js    Ảnh biểu tượng vũ khí chụp từ mô hình 3D
public/costumes.js Mô hình 25 trang phục cosplay + Anh Huế, Anh Quốc, Anh Đạt, Anh Tiền, Anh Hoàng, boss Anh Thuận, boss Kẻ Hủy Diệt Giấc Mơ
public/gfx.js      Vật liệu toon (cel-shading), viền đen
```

## Tuỳ chỉnh nhanh

- Cân bằng vũ khí: sửa bảng `WEAPONS` trong `public/shared.js` (sát thương, tầm, hồi chiêu, thời gian animation…).
- Thêm map: thêm mục vào `MAPS` + nhánh trong `genMap()` (shared.js) và `buildMap()` (maps.js).
- Server dùng mô hình "client báo vị trí, server quyết định sát thương/đạn/khiên" nên đủ cho chơi với bạn bè; chưa có chống gian lận vị trí.


**Đòn đánh thường theo combo:** kiếm chém 3 nhịp (chém ngang → chém ngược → bổ xuống), giáo/dao đâm – chém – đâm, búa đập – quét – đập; song kiếm (Tengen) tay phải → tay trái → hai tay chém chéo; tay không đấm luân phiên phải – trái rồi móc hàm, đá. Ngừng đánh quá 1,1 giây thì combo bắt đầu lại.

**Naruto – phím C biến hình:** Thường → Hiền nhân thuật (áo choàng đỏ, viền mắt cam) → Cửu Vĩ Kurama (thân sáng vàng, vân đen) → Chế độ Baryon (đỏ cam, khói tím) → trở về thường; mỗi dạng +10% chỉ số như các dạng Saiyan.
