/* Dữ liệu dùng chung cho server (Node) và client (trình duyệt):
   vũ khí, bản đồ, tuỳ chọn nhân vật, va chạm. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SHARED = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  const C = {
    HP: 500,             // máu gốc
    ATK: 30,             // tấn công gốc: sát thương × (tấn công / 30)
    DEF: 30,             // phòng thủ gốc: sát thương nhận × 100 / (100 + phòng thủ)
    DMGX: 5,             // hệ số sát thương (máu ×5 so với bản cũ nên sát thương cũng ×5)
    BEER_CD: 20,         // giây hồi chiêu "Uống bia" (phím F)
    SHIELD: 60,
    BLOCK_ARC: 150,      // độ: khiên che được cung phía trước
    BLOCK_REDUCE: 0.9,   // giảm 90% sát thương khi đỡ
    PLAYER_R: 0.45,
    PLAYER_H: 1.85,
    SPEED: 6.4,
    F_BLOCK: 1, F_GROUND: 2, F_DASH: 4, F_INVIS: 8, F_GOD: 16,
    SKILL_CD: 7,         // giây hồi chiêu kỹ năng thần thoại (phím F)
    AMMO_START: 5,       // đạn khi mới nhận vũ khí tầm xa
    AMMO_PICK: 5,        // hộp đạn cho ngẫu nhiên 1..AMMO_PICK viên
    AMMO_MAX: 30,        // số đạn tối đa mỗi vũ khí
  };

  // Chỉ số nhân vật: gốc Máu 500 · Tấn công 30 · Phòng thủ 30. Rương chỉ số (xanh tím) cộng 10% tấn công và 10% máu
  // (theo chỉ số hiện tại), không giới hạn số lần nhặt. Phòng thủ, tốc chạy (tối đa +50%) chỉ tăng bằng lõi ARAM
  const STATS = {
    hp:  { name: 'Máu',       icon: '❤️', step: 50,  fmt: (v) => (500 + v) + '' },
    atk: { name: 'Tấn công',  icon: '⚔️', step: 3,   fmt: (v) => (30 + v) + '' },
    spd: { name: 'Di chuyển', icon: '👟', step: 0.1, max: 0.5, fmt: (v) => '+' + Math.round(v * 100) + '%' + (v >= 0.5 - 1e-6 ? ' (tối đa)' : '') }, // tối đa +50%
    def: { name: 'Phòng thủ', icon: '🛡️', step: 3,   fmt: (v) => (30 + v) + '' },
  };

  // Phương tiện: lên/xuống bằng phím E
  const VEHICLES = {
    moto:  { name: 'Xe máy', icon: '🏍️', speed: 2.0,  r: 0.85, seat: 0.84, sz: -0.22, ram: 16, canAtk: true,  jump: false },
    car:   { name: 'Ô tô',   icon: '🚗', speed: 2.3,  r: 1.5,  seat: 1.02, sz: -0.3, ram: 28, canAtk: false, jump: false, armor: 0.5 },
    horse: { name: 'Ngựa',   icon: '🐎', speed: 1.85, r: 0.9,  seat: 1.52, sz: -0.05, ram: 0,  canAtk: true,  jump: true },
    dog:   { name: 'Chó',    icon: '🐕', speed: 1.55, r: 0.7,  seat: 1.12, sz: -0.05, ram: 0,  canAtk: true,  jump: true },
  };

  // Boss: mỗi map 1 boss riêng (kỹ năng ở server.js → BOSS_TYPES)
  const BOSSES = {
    zbrute:      { name: 'The Brute',            icon: '🦍', color: '#a8c84a', drop: 'mace' },
    zqueen:      { name: 'Screamer Queen',       icon: '👸', color: '#ff6ac8', drop: 'sniper' },
    zcolonel:    { name: 'Colonel Mutant',       icon: '🎖️', color: '#8ac86a', drop: 'rocket' },
    zstalker:    { name: 'Tunnel Stalker',       icon: '🕷️', color: '#8a8aff', drop: 'dao' },
    zexperiment: { name: 'Biohazard Experiment', icon: '☣️', color: '#b8ff3a', drop: 'rifle' },
    zapoc:       { name: 'The Apocalypse',       icon: '💀', color: '#ff2a3a', drop: 'thanosblade' },
    demon:      { name: 'Quỷ Vương',            icon: '👹', color: '#ff4a3a', drop: 'demonhammer' },
    firedragon: { name: 'Rồng Lửa',             icon: '🐉', color: '#ff6a1a', drop: 'firestaff' },
    icedragon:  { name: 'Rồng Băng',            icon: '🧊', color: '#7ad8ff', drop: 'icestaff' },
    warrior:    { name: 'Chiến Thần Kim Quang', icon: '⚡', color: '#ffd700', drop: 'goldgauntlet' },
    wukong:     { name: 'Tôn Ngộ Không',        icon: '🐒', color: '#ffb030', drop: 'ruyi' },
    thuan:      { name: 'Anh Thuận',            icon: '👔', color: '#ff3a4a', drop: 'bosslaptop' },
    ksante:     { name: "K'Sante",              icon: '🛡️', color: '#3ae0c0', drop: 'ntofo' },
    emiu:       { name: 'Kẻ Hủy Diệt Giấc Mơ',  icon: '🌸', color: '#ff5a9a', drop: 'emsword' },
    gojo:       { name: 'Gojo Satoru',          icon: '🌀', color: '#7ab8ff', drop: 'infinityfist' },
    bay:        { name: 'Anh Bảy',              icon: '⚽', color: '#e0203a', drop: 'goldboot' },
    thanos:     { name: 'Thanos',               icon: '🟣', color: '#a06ad8', drop: 'thanosblade' },
    tusena:     { name: 'Tú Sena',              icon: '🎧', color: '#ff3ac8', drop: 'tuchay' },
    aiboss:     { name: 'Chủ Nhiệm AI',         icon: '🤖', color: '#3ae8ff', drop: 'laser' },
    xeno:       { name: 'Dị Chủng X',           icon: '👽', color: '#9aff3a', drop: 'scythe' },
  };
  // mô tả cho bảng "Thông tin boss" (khoá kỹ năng = id hoặc loại kỹ năng trong BOSS_TYPES)
  const BOSS_INFO = {
    aiboss: { desc: 'Robot chiến đấu điều hành cả Phố Neon: thân giáp trắng bạc, mặt là màn hình xanh, lưng gắn 4 drone. Bắn laser, dịch chuyển lượng tử và gọi pháo quỹ đạo dội xuống.', tip: 'Thấy vệt sáng dài trước mặt nó thì né ngang. Vòng xanh dưới chân là pháo quỹ đạo – chạy ra ngay. Khi mất điện, nhìn vòng sáng của boss để biết nó ở đâu.', melee: 'Đấm thép',
      skills: { ult: ['', 'Quá tải hệ thống: tia laser xanh khổng lồ quét thẳng rất dài.'], beam: ['Tia laser', 'Bắn tia laser hồng thẳng 34 m.'], blink: ['Dịch chuyển lượng tử', 'Biến mất rồi hiện ra sau lưng mục tiêu và đấm.'], kiblast: ['Đàn drone', 'Drone trên lưng bắn loạt 6 viên đạn năng lượng.'], meteor: ['Pháo quỹ đạo', 'Gọi pháo từ vệ tinh dội xuống các vòng cảnh báo.'] } },
    xeno: { desc: 'Sinh vật ngoài hành tinh lọt vào trạm: da đen bóng, đầu dài, đuôi gai, miệng nhỏ axit xanh. Rất nhanh, vồ xa và rít lên làm người ta đứng hình.', tip: 'Đứng sau lưng khi nó cúi đầu phun axit. Thấy vòng xanh dưới chân là nó sắp vồ tới. Nghe tiếng rít thì chạy xa 11 m hoặc giơ khiên.', melee: 'Cào cắn',
      skills: { ult: ['', 'Bão axit: axit phun tung toé khắp vùng rất rộng quanh nó.'], breath: ['Phun axit', 'Phun axit hình nón phía trước, gây bỏng rát.'], dive: ['Vồ bổ nhào', 'Bật nhảy thật cao rồi vồ xuống chỗ mục tiêu.'], scream: ['Tiếng rít', 'Rít chói tai: ai trong 11 m bị bất động.'], charge: ['Húc', 'Cúi đầu lao thẳng tới mục tiêu.'] } },
    tusena: { desc: 'Tuyển thủ Liên Minh chuyển nghề streamer: áo hoodie đen, tai nghe gaming, tay cầm gậy bóng chày gỗ. Lúc lên nhạc thì cởi trần, khoác bộ cánh tiên Krixi, đứng sau bàn DJ mà quẩy.', tip: 'Thấy vệt xanh dài phía trước là sắp bị dội xô nước – né ngang ngay kẻo bị cuốn trôi. Khi bàn DJ hiện ra, chạy thật xa khỏi vòng hồng 20 m – nhạc kéo dài 5 giây, ở trong vòng càng lâu càng mất máu; giữa hai nhịp choáng hãy chạy ra. Nghe xin donate thì đứng ngoài 30 m; bị kéo vào thì uống bia (X) giải choáng rồi chạy. Vòng cam dưới chân là hắn sắp dịch chuyển tới phang gậy.', melee: 'Phang gậy bóng chày',
      skills: { dancers: ['Các em lên sân khấu!', 'Gọi 5 cô vũ công lên quẩy cùng: các cô vừa nhảy vừa rải tiền ra xung quanh, ở xa thì ném xấp tiền, lại gần thì tát một cái đứng hình. Cô nào gục sẽ được gọi lại ở lần sau.'], chande: ['Chan đê', 'Cầm xô nước dội xuống mục tiêu: một làn sóng lớn quét thẳng 26 m phía trước, kẻ trúng bị cuốn trôi theo dòng nước và bị làm chậm.'], djset: ['Đánh DJ', 'Triệu hồi bàn DJ, cởi trần khoác trang phục tiên Krixi rồi quẩy nhạc suốt 5 giây: mỗi giây, mọi mục tiêu trong 20 m bị choáng và mất 4% máu tối đa (đứng trong vòng cả 5 giây mất 20%).'], donate: ['Donate cho tao', '"Thằng nào có tiền thì donate cho tao, ít thì 5 quả trứng, nhiều thì 1 quả tên lửa!" – kéo mọi mục tiêu trong 30 m vào tầm đánh, gây choáng và hút 10% máu tối đa của từng người để hồi máu cho hắn.'], motchay: ['Một chày', 'Dịch chuyển tới sát mục tiêu rồi phang một gậy bóng chày cực mạnh: sát thương rất lớn, hất văng và choáng ngắn.'] } },
    bay: { desc: 'Siêu sao sân cỏ áo đỏ số 7: cao lớn, cơ bắp, lúc nào cũng cười tươi. Sút bóng cực mạnh, bật nhảy cao, hô "Siuuu" làm đối thủ đứng hình.', tip: 'Thấy vệt đỏ kéo dài thì né sang bên – bóng lửa bay xuyên cả bản đồ. Khi mắt Anh Bảy rực đỏ, hãy chạy, uống bia (X) nếu bị choáng.', melee: 'Sút bóng',
      skills: { firekick: ['Sút bóng lửa', 'Sút quả bóng lửa bay thẳng xuyên cả bản đồ (xuyên tường) vào mục tiêu.'], siu: ['Siuuuuuu!', 'Bật nhảy tới chỗ mục tiêu, tiếp đất hô "Siuuuuuuu" – mọi kẻ địch quanh đó bị choáng 5 giây.'], volley: ['Vô lê bóng vàng', 'Nhảy lên vô lê liền 3 quả bóng vàng vào mục tiêu, nổ khi chạm.'], rage: ['Truy sát', 'Mắt rực đỏ, tăng 100% tốc chạy trong 20 giây, đuổi theo mọi kẻ địch; mỗi cú sút cực mạnh và gây choáng.'] } },
    thanos: { desc: 'Titan điên cuồng: cao lớn, cơ bắp cuồn cuộn, da tím xanh, cằm xẻ rãnh, áo giáp xanh than với yếm cổ và giáp gối vàng. Tay trái đeo Găng tay Vô Cực phát sáng sáu viên đá sức mạnh, tay phải cầm đại đao hai lưỡi. Khi bị hạ lần đầu sẽ đứng dậy với 50% máu rồi búng tay – mọi người trên bản đồ mất 70% máu HIỆN TẠI – sau đó ném đại đao đi, chỉ dùng găng tay: lướt đấm, bắn chưởng từ xa và hồi 10% máu mỗi 10 giây.', tip: 'Thấy vòng vàng lan rộng 50 m là Thanos sắp đấm đất: chạy xa không kịp – hãy NHẢY LÊN đúng lúc nắm đấm giáng xuống để né hoàn toàn. Lúc có khiên vàng quanh người thì đừng phí đòn, hãy lùi ra xa. Khi hắn hồi sinh và giơ tay lên, bật Khiên bất bại (rương đỏ) để sống sót cú búng tay.', melee: 'Chém đại đao',
      skills: { tslash: ['Lướt chém', 'Lao thẳng về phía mục tiêu, kẻ trúng bị hất văng, kết thúc bằng một nhát chém quét rộng.'], groundpunch: ['Giáng quyền huỷ diệt', 'Tích lực rồi đấm xuống đất: mọi mục tiêu đang đứng trên mặt đất trong 50 m chịu sát thương lớn và bị hất tung lên không. Nhảy lên đúng lúc để né.'], tblink: ['Dịch chuyển – Đấm', 'Dùng Đá Không gian mở cổng, hiện ra ngay sau lưng mục tiêu rồi giáng một cú đấm cực mạnh (cả hai pha).'], stoneshield: ['Khiên bất bại', 'Khiên đá sức mạnh bao quanh người 5 giây, miễn nhiễm mọi sát thương (hồi chiêu 20 giây).'] } },
    gojo: { desc: 'Chú thuật sư mạnh nhất: tóc trắng dựng, bịt mắt đen, đồng phục cao chuyên. Đánh tay không, sở hữu Vô Hạ Hạn và Lục Nhãn. Khi bị hạ lần đầu sẽ dùng Thuật thức đảo chuyển hồi sinh (50% máu) rồi bắn Hư Thức: Tử vào một người bất kỳ – mất 70% máu.', tip: 'Lúc có màn chắn Vô Hạ Hạn đừng đánh cận chiến. Thấy quả cầu xanh thì chạy ra xa ngay kẻo bị hút vào. Lãnh địa (vòm đen) phải chạy ra khỏi vòng trước khi khép lại. Khi Gojo hồi sinh, ai bị khoá mục tiêu hãy bật Khiên bất bại hoặc chuẩn bị bình máu.', melee: 'Liên hoàn quyền',
      skills: { ult: ['', 'Bành trướng lãnh địa: Vô Lượng Không Xứ – vòm đen trùm vùng rất rộng, ai bên trong bị choáng 3 giây và mất 40% máu tối đa.'], infinity: ['Vô Hạ Hạn', 'Màn chắn vô cực 5 giây: giảm 85% sát thương nhận và liên tục đẩy văng kẻ đứng sát.'], blue: ['Thuật thức thuận chuyển: Thương', 'Quả cầu xanh xuất hiện chỗ mục tiêu, hút mọi người trong 7 m vào giữa rồi nổ.'], red: ['Thuật thức đảo chuyển: Hách', 'Bắn quả cầu đỏ nổ rộng 4,5 m, hất văng cực xa.'], purple: ['Hư Thức: Tử', 'Hợp nhất Thương và Hách thành khối cầu tím khổng lồ quét thẳng 44 m, xuyên mọi vật cản.'] } },
    emiu: { desc: 'Nữ kiếm sĩ cao ráo, quyến rũ nhất khu rừng hoa: kính mát đen, môi đỏ, áo croptop hở eo, váy xoè. Cầm trường kiếm Hoa Anh Đào, ra đòn nhanh và biết tàng hình.', tip: 'Thấy vòng hồng dưới chân là cô ấy sắp nhảy tới – chạy ra khỏi vòng. Trúng Sát kiếm thì uống bia (F) ngay để giải. Khi cô ấy biến mất, đứng sát đồng đội và giơ khiên.', melee: 'Chém trường kiếm',
      skills: { leapslash: ['Phi kiếm trảm', 'Nhảy tới mục tiêu rồi chém mạnh 2 nhát. Nếu hạ gục được mục tiêu, chiêu này hồi lại ngay.'], bladespin: ['Kiếm vũ xoay tròn', 'Xoay tròn chém liên tục quanh người trong 5 giây: chạy nhanh hơn và có giáp ảo chặn sát thương (10% máu).'], vanish: ['Ảo ảnh hoa đào', 'Tàng hình hoàn toàn trong 5 giây.'], deathmark: ['Sát kiếm', 'Chém phía trước: kẻ trúng bị ấn sát kiếm, mất 10% máu tối đa mỗi giây trong 4 giây (uống bia để giải).'] } },
    ksante: { desc: "Chiến binh Nazumah khổng lồ cầm đôi khiên đá Ntofo. Rất trâu, hay tạo giáp; khi Tất tay thì hoá sát thủ gây sát thương gấp 3.", tip: 'Khi K\'Sante gồng (khiên phát sáng) hãy né sang bên; lúc Tất tay hãy chạy xa hoặc giơ khiên, đó cũng là lúc nó mất giáp, đánh dễ hơn.', melee: 'Nện khiên Ntofo',
      skills: { shielddash: ['Lướt khiên', 'Lướt tới mục tiêu và tạo lớp giáp chặn sát thương (12% máu) trong 4 giây.'], pathmaker: ['Mở đường', 'Gồng 1 giây (giảm 60% sát thương nhận) rồi lao tới đẩy văng mục tiêu và làm choáng 1,5 giây.'], allout: ['Tất tay', 'Đổi dạng từ đấu sĩ sang sát thủ trong 10 giây: gây sát thương gấp 3, chạy nhanh hơn nhưng nhận thêm 20% sát thương.'] } },
    demon: { desc: 'Quỷ khổng lồ cầm búa. Đòn đánh gây chảy máu và hút máu.', tip: 'Nhảy hoặc chạy ra khỏi vòng đỏ khi nó giơ búa.', melee: 'Đập búa quỷ',
      skills: { ult: ['', 'Chấn động quanh người trong vùng rất rộng.'], slam: ['Địa chấn', 'Đập đất, hất văng người ở gần.'], meteor: ['Mưa thiên thạch', 'Thiên thạch rơi xuống các vòng cảnh báo.'], charge: ['Húc thẳng', 'Lao tới mục tiêu ở xa.'] } },
    firedragon: { desc: 'Rồng khổng lồ biết bay, phun lửa. Đòn đánh gây bỏng và giảm tấn công.', tip: 'Đứng sau lưng khi rồng phun lửa.', melee: 'Cắn',
      skills: { ult: ['', 'Mưa cầu lửa phủ khắp khu vực.'], breath: ['Phun lửa', 'Thổi lửa hình nón phía trước.'], dive: ['Bổ nhào', 'Bay lên rồi lao xuống chỗ mục tiêu.'], meteor: ['Cầu lửa', 'Gọi cầu lửa rơi quanh người chơi.'] } },
    icedragon: { desc: 'Rồng băng giá. Mọi đòn đều làm chậm, một số đòn đóng băng.', tip: 'Đừng đứng gần: vòng băng giá phải nhảy mới né được.', melee: 'Cắn băng',
      skills: { ult: ['', 'Đóng băng vùng rất rộng quanh rồng.'], breath: ['Hơi thở băng', 'Thổi băng hình nón, đóng băng người trúng.'], slam: ['Vòng băng giá', 'Sóng băng quanh thân.'], meteor: ['Mưa băng nhọn', 'Băng nhọn rơi từ trên trời.'] } },
    warrior: { desc: 'Chiến binh tóc vàng cực nhanh. Đòn đánh giảm tấn công và tốc chạy.', tip: 'Khi nó biến mất, quay lại phía sau và giơ khiên.', melee: 'Liên hoàn quyền',
      skills: { ult: ['', 'Chùm chưởng khổng lồ bắn thẳng, rất dài.'], beam: ['Chưởng năng lượng', 'Bắn một tia thẳng.'], blink: ['Dịch chuyển', 'Hiện ra sau lưng rồi đấm.'], kiblast: ['Loạt khí đạn', 'Bắn liên tiếp nhiều quả cầu.'] } },
    wukong: { desc: 'Mỹ Hầu Vương với gậy như ý quét rộng. Làm chậm và tự hồi máu.', tip: 'Dọn phân thân trước, tránh bị vây.', melee: 'Gậy như ý',
      skills: { ult: ['', 'Gậy khổng lồ giáng xuống nhiều điểm.'], clones: ['Phân thân', 'Gọi các bản sao đi đánh người chơi.'], slam: ['Quét vòng', 'Quét gậy quanh người.'], charge: ['Cân đẩu vân', 'Cưỡi mây lao tới.'] } },
    thuan: { desc: 'Sếp cao ráo mặc vest. Đánh trúng ai là hồi máu. Giảm 50% sát thương từ vũ khí tầm xa.', tip: 'Thấy vùng đỏ thì chạy sang bên; khi sếp hét hãy đỡ khiên hoặc ra xa. Hạ thư ký sớm kẻo được sếp hồi máu.', melee: 'Quật laptop',
      skills: { ult: ['', 'Nhìn thẳng một vùng hình nón, khiên không đỡ được.'], blink: ['Dịch chuyển áp sát', 'Cứ 10 giây lại hiện ra ngay sau lưng người chơi rồi quật laptop.'], secretaries: ['Gọi thư ký', 'Gọi 4 cô thư ký (bút, sách, bình nước): máu, sức đánh, tốc chạy, phòng thủ bằng 1/4 sếp. Thư ký có mặt từ 20 giây trở lên được hồi máu mỗi khi sếp ra chiêu.'], laptop: ['Ném màn hình laptop', 'Ném laptop bay vòng cung, nổ lan.'], scream: ['Hét lớn', 'Làm bất động mọi người ở gần.'] } },
  };
  const BOSS_BY_MAP = { beach: 'firedragon', street: 'warrior', cemetery: 'demon', park: 'icedragon', tea: 'wukong', office: 'thuan', desert: 'ksante', forest: 'emiu', jujutsu: 'gojo', stadium: 'bay', titan: 'thanos', stream: 'tusena', neon: 'aiboss', space: 'xeno' };

  // Chế độ chơi + đội
  const MODES = {
    solo:  { name: 'Solo (mỗi người 1 phe)', teams: 0 },
    team2: { name: '2 đội', teams: 2 },
    team4: { name: '4 đội', teams: 4 },
  };
  const TEAMS = [
    { name: 'Đỏ', color: '#ff4a5a' }, { name: 'Xanh', color: '#4aa8ff' },
    { name: 'Lục', color: '#4adf7a' }, { name: 'Vàng', color: '#ffd24a' },
  ];

  // type: melee | ranged. anim: tên kiểu animation. hit: thời điểm (0..1) gây sát thương trong animation.
  const WEAPONS = {
    sword:  { name: 'Kiếm',     icon: '🗡️', type: 'melee',  anim: 'slash',  dmg: 18, range: 2.7, arc: 110, cd: 0.50, dur: 0.50, hit: 0.48, knock: 4,  wt: 1.00, color: '#9fdcff', desc: 'Cân bằng, chém nhanh theo đường chéo.' },
    dao:    { name: 'Đao',      icon: '⚔️', type: 'melee',  anim: 'sweep',  dmg: 26, range: 3.0, arc: 160, cd: 0.85, dur: 0.80, hit: 0.52, knock: 6,  wt: 0.95, color: '#ffd27a', desc: 'Lưỡi bản rộng, quét ngang một vòng cung lớn.' },
    mace:   { name: 'Chùy',     icon: '🔨', type: 'melee',  anim: 'smash',  dmg: 38, range: 2.6, arc: 130, cd: 1.25, dur: 1.10, hit: 0.60, knock: 12, wt: 0.85, color: '#ff9a62', desc: 'Nặng, đập xuống đất tạo sóng xung kích.' },
    spear:  { name: 'Thương',   icon: '🔱', type: 'melee',  anim: 'thrust', dmg: 22, range: 4.3, arc: 36,  cd: 0.75, dur: 0.65, hit: 0.47, knock: 5,  wt: 0.97, color: '#c9ffe0', desc: 'Tầm đâm xa nhất, hẹp nhưng chuẩn.' },
    axe:    { name: 'Rìu',      icon: '🪓', type: 'melee',  anim: 'chop',   dmg: 30, range: 2.6, arc: 120, cd: 1.00, dur: 0.90, hit: 0.55, knock: 8,  wt: 0.90, color: '#ffb0b0', desc: 'Bổ từ trên xuống, sát thương lớn.' },
    gun:    { name: 'Súng',     icon: '🔫', type: 'ranged', anim: 'shoot',  dmg: 13, cd: 0.30, dur: 0.30, hit: 0.10, knock: 1.5, wt: 1.00, color: '#ffe9a0', desc: 'Bắn nhanh, đạn bay thẳng và rất nhanh.',
            proj: { k: 'bullet', speed: 62, life: 1.94, grav: 0, r: 0.25, count: 1, spread: 0 } },
    bow:    { name: 'Cung tên', icon: '🏹', type: 'ranged', anim: 'bow',    dmg: 24, cd: 0.90, dur: 0.85, hit: 0.65, knock: 3,  wt: 1.00, hand: 'L', color: '#d4f7a0', desc: 'Tên bay theo đường cong, sát thương cao.',
            proj: { k: 'arrow', speed: 40, life: 2.75, grav: 5, r: 0.3, count: 1, spread: 0 } },
    shuriken:{ name: 'Phi tiêu', icon: '✴️', type: 'ranged', anim: 'throw',  dmg: 8,  cd: 0.65, dur: 0.45, hit: 0.40, knock: 1,  wt: 1.05, color: '#d0d0ff', desc: 'Ném chùm 3 phi tiêu toả quạt.',
            proj: { k: 'shuriken', speed: 34, life: 2.06, grav: 0, r: 0.3, count: 3, spread: 0.16 } },

    dualdao:    { name: 'Song đao',   icon: '🔪', type: 'melee',  anim: 'slash',  dmg: 11, range: 2.3, arc: 120, cd: 0.33, dur: 0.34, hit: 0.45, knock: 2,  wt: 1.08, color: '#c9f0ff', desc: 'Hai lưỡi dao ngắn, chém liên hồi cực nhanh.' },
    greatsword: { name: 'Đại kiếm',   icon: '🐉', type: 'melee',  anim: 'chop',   dmg: 40, range: 3.2, arc: 130, cd: 1.30, dur: 1.00, hit: 0.56, knock: 11, wt: 0.80, color: '#ffd0a0', desc: 'Lưỡi kiếm khổng lồ, một nhát bổ định đoạt trận đấu.' },
    scythe:     { name: 'Lưỡi hái',   icon: '🌙', type: 'melee',  anim: 'sweep',  dmg: 28, range: 3.4, arc: 220, cd: 1.05, dur: 0.90, hit: 0.52, knock: 7,  wt: 0.90, color: '#c9a0ff', desc: 'Quét vòng cung cực rộng, gần như quét 360°.' },
    whip:       { name: 'Roi da',     icon: '🪢', type: 'melee',  anim: 'sweep',  dmg: 16, range: 5.4, arc: 44,  cd: 0.55, dur: 0.55, hit: 0.50, knock: 3,  wt: 1.00, color: '#ffb0d0', desc: 'Tầm quất xa nhất trong cận chiến, sát thương vừa.' },
    nunchaku:   { name: 'Côn nhị khúc', icon: '🥢', type: 'melee', anim: 'slash', dmg: 9,  range: 2.5, arc: 110, cd: 0.28, dur: 0.30, hit: 0.50, knock: 1.5, wt: 1.05, color: '#ffe08a', desc: 'Đòn đánh nhanh như chớp kiểu võ thuật.' },
    warhammer:  { name: 'Búa chiến',  icon: '⚒️', type: 'melee',  anim: 'smash',  dmg: 46, range: 2.7, arc: 150, cd: 1.50, dur: 1.20, hit: 0.60, knock: 15, wt: 0.78, color: '#ff8a5a', desc: 'Nặng nhất game: đập nát khiên, hất văng đối thủ.' },
    crossbow:   { name: 'Nỏ liên châu', icon: '🎯', type: 'ranged', anim: 'shoot', dmg: 32, cd: 1.15, dur: 0.40, hit: 0.12, knock: 4, wt: 0.95, color: '#d4f7a0', desc: 'Mũi tên nỏ bay thẳng, xuyên tầm xa, sát thương lớn.',
                proj: { k: 'arrow', speed: 75, life: 1.87, grav: 1.5, r: 0.3, count: 1, spread: 0 } },
    shotgun:    { name: 'Súng săn',   icon: '💥', type: 'ranged', anim: 'shoot',  dmg: 8,  cd: 0.95, dur: 0.35, hit: 0.10, knock: 2, wt: 0.95, color: '#ffcf8a', desc: 'Bắn chùm 5 viên, cực mạnh khi áp sát.',
                proj: { k: 'bullet', speed: 52, life: 0.96, grav: 0, r: 0.25, count: 5, spread: 0.1 } },
    staff:      { name: 'Trượng phép', icon: '🪄', type: 'ranged', anim: 'shoot', dmg: 21, cd: 0.80, dur: 0.50, hit: 0.20, knock: 4, wt: 1.00, color: '#9ae8ff', desc: 'Bắn cầu năng lượng lớn, dễ trúng mục tiêu.',
                proj: { k: 'orb', speed: 30, life: 3.0, grav: 0, r: 0.55, count: 1, spread: 0 } },
    kunai:      { name: 'Kunai',      icon: '📍', type: 'ranged', anim: 'throw',  dmg: 10, cd: 0.42, dur: 0.35, hit: 0.40, knock: 1, wt: 1.05, color: '#e0e0ff', desc: 'Phóng 2 con dao găm nhanh và chính xác.',
                proj: { k: 'kunai', speed: 44, life: 1.82, grav: 0, r: 0.28, count: 2, spread: 0.08 } },

    // ---- 7 khẩu súng mới (chỉ có trong rương) ----
    pistol:  { name: 'Súng lục',       icon: '🤠', type: 'ranged', anim: 'shoot', dmg: 22, cd: 0.50, dur: 0.30, hit: 0.10, knock: 3,  wt: 1.03, color: '#ffd58a', desc: 'Ổ xoay 6 viên: chậm hơn súng thường nhưng mỗi phát rất đau.',
               proj: { k: 'bullet', speed: 72, life: 1.67, grav: 0, r: 0.25, count: 1, spread: 0 } },
    smg:     { name: 'Tiểu liên',      icon: '💨', type: 'ranged', anim: 'shoot', dmg: 6,  cd: 0.09, dur: 0.12, hit: 0.10, knock: 0.6, wt: 1.00, color: '#fff0a0', desc: 'Xả đạn cực nhanh ở tầm gần, hơi giật.',
               proj: { k: 'bullet', speed: 60, life: 1.5, grav: 0, r: 0.22, count: 1, spread: 0, jit: 0.07 } },
    rifle:   { name: 'Súng trường',    icon: '🪖', type: 'ranged', anim: 'shoot', dmg: 11, cd: 0.15, dur: 0.15, hit: 0.10, knock: 1,  wt: 0.97, color: '#ffe080', desc: 'Liên thanh tầm trung, đạn bay nhanh và chuẩn.',
               proj: { k: 'bullet', speed: 85, life: 1.65, grav: 0, r: 0.24, count: 1, spread: 0, jit: 0.025 } },
    sniper:  { name: 'Súng bắn tỉa',   icon: '🔭', type: 'ranged', anim: 'shoot', dmg: 65, scope: 6, cd: 1.90, dur: 0.50, hit: 0.10, knock: 6,  wt: 0.90, color: '#a0f0ff', rare: 1, desc: 'Ống ngắm x6 (giữ chuột phải), sát thương gấp 5 lần súng thường, tầm 300 m.',
               proj: { k: 'slug', speed: 150, life: 2.0, grav: 0, r: 0.22, count: 1, spread: 0 } },
    rocket:  { name: 'Súng tên lửa',   icon: '🚀', type: 'ranged', anim: 'shoot', dmg: 42, cd: 2.00, dur: 0.50, hit: 0.15, knock: 12, wt: 0.85, color: '#ff8a3a', rare: 1, desc: 'Tên lửa nổ tung, gây sát thương diện rộng.',
               proj: { k: 'rocket', speed: 28, life: 4.3, grav: 0, r: 0.35, count: 1, spread: 0, aoe: 3.6 } },
    grenade: { name: 'Súng phóng lựu', icon: '💣', type: 'ranged', anim: 'shoot', dmg: 32, cd: 1.40, dur: 0.45, hit: 0.20, knock: 9,  wt: 0.92, color: '#b0e070', desc: 'Bắn lựu đạn theo đường vòng cung, nổ khi chạm.',
               proj: { k: 'grenade', speed: 22, life: 3.0, grav: 16, r: 0.3, count: 1, spread: 0, aoe: 3.2, lob: 7 } },
    laser:   { name: 'Súng laser',     icon: '⚡', type: 'ranged', anim: 'shoot', dmg: 15, cd: 0.32, dur: 0.25, hit: 0.10, knock: 1.5, wt: 1.00, color: '#ff5af0', desc: 'Tia năng lượng tốc độ ánh sáng, gần như không thể né.',
               proj: { k: 'laser', speed: 120, life: 1.25, grav: 0, r: 0.3, count: 1, spread: 0 } },

    // tay không: vũ khí mặc định khi ô trống
    // vũ khí của boss – chỉ rơi ra khi hạ Quỷ Vương
    // ---- vũ khí đặc trưng của nhân vật cosplay: trang bị sẵn ở ô 1 khi vào trận (không có trong rương) – xem SIG_WEAPON
    moonblade:   { name: 'Kiếm Quỷ Trăng',     icon: '🌙', type: 'melee', anim: 'slash',  dmg: 24, range: 3.9, arc: 140, cd: 0.36, dur: 0.34, hit: 0.44, knock: 5,  wt: 1.04, color: '#e0142c', noLoot: 1, sig: 1, desc: 'Lưỡi kiếm bằng thịt hồng tím mọc đầy mắt vàng, sống đen, ba nhánh cong: tầm chém xa, vung rất nhanh.' },
    enma:        { name: 'Ma kiếm Enma',       icon: '🟣', type: 'melee', anim: 'slash',  dmg: 27, range: 3.2, arc: 130, cd: 0.5,  dur: 0.46, hit: 0.46, knock: 6,  wt: 1.0,  color: '#b04aff', noLoot: 1, sig: 1, desc: 'Ma kiếm tím hút khí lực người cầm: chém rộng, sát thương lớn.' },
    kusanagi:    { name: 'Kiếm Kusanagi',      icon: '⚡', type: 'melee', anim: 'thrust', dmg: 23, range: 3.1, arc: 70,  cd: 0.42, dur: 0.4,  hit: 0.46, knock: 5,  wt: 1.05, color: '#8ab8ff', noLoot: 1, sig: 1, desc: 'Thanh kiếm thẳng tẩm lôi độn: đâm nhanh và xa.' },
    nichirin:    { name: 'Nhật luân đao đen',  icon: '🌊', type: 'melee', anim: 'slash',  dmg: 23, range: 3.0, arc: 125, cd: 0.46, dur: 0.44, hit: 0.46, knock: 5,  wt: 1.0,  color: '#4ab8ff', noLoot: 1, sig: 1, desc: 'Nhật luân đao lưỡi đen, chắn kiếm ô vuông.' },
    thunderblade:{ name: 'Nhật luân đao lôi',  icon: '🌩️', type: 'melee', anim: 'slash',  dmg: 22, range: 3.0, arc: 110, cd: 0.4,  dur: 0.38, hit: 0.45, knock: 5,  wt: 1.06, color: '#ffe84a', noLoot: 1, sig: 1, desc: 'Lưỡi đao vằn tia chớp vàng: chém cực nhanh.' },
    soundcleaver: { name: 'Song đao Âm trụ', icon: '🥁', type: 'melee', anim: 'dualslash', dmg: 15, range: 2.7, arc: 150, cd: 0.4, dur: 0.38, hit: 0.45, knock: 3, wt: 1.0, color: '#ffd27a', noLoot: 1, sig: 1, dual: 1, desc: 'Hai thanh đao lưỡi rộng có khấc nối với nhau bằng xích – vũ khí của Âm trụ, mỗi tay một thanh.' },
    odmblades:   { name: 'Song kiếm cơ động',  icon: '🗡️', type: 'melee', anim: 'slash',  dmg: 15, range: 2.8, arc: 140, cd: 0.32, dur: 0.32, hit: 0.45, knock: 3,  wt: 1.08, color: '#cfe4ff', noLoot: 1, sig: 1, desc: 'Lưỡi kiếm mảnh của thiết bị cơ động lập thể: chém liên hồi.' },
    ninjakunai:  { name: 'Kunai nhẫn giả',     icon: '🍥', type: 'melee', anim: 'thrust', dmg: 17, range: 2.3, arc: 80,  cd: 0.3,  dur: 0.3,  hit: 0.45, knock: 3,  wt: 1.1,  color: '#e0e0ff', noLoot: 1, sig: 1, desc: 'Kunai cầm tay: đâm cực nhanh, nhẹ người chạy nhanh hơn.' },
    climatact:   { name: 'Gậy thời tiết',      icon: '🌩️', type: 'melee', anim: 'sweep',  dmg: 20, range: 3.6, arc: 170, cd: 0.6,  dur: 0.55, hit: 0.5,  knock: 6,  wt: 1.04, color: '#5ac8ff', noLoot: 1, sig: 1, desc: 'Gậy ba khúc xanh trắng của hoa tiêu: quét rộng, tầm xa.' },
    kigauntlet:  { name: 'Quyền khí công',     icon: '🥋', type: 'melee', anim: 'thrust', dmg: 20, range: 2.4, arc: 80,  cd: 0.36, dur: 0.34, hit: 0.46, knock: 7,  wt: 1.07, color: '#5ad8ff', noLoot: 1, sig: 1, glove: 1, desc: 'Nắm đấm tay không tụ khí: đấm nhanh, hất văng.' },
    jetfist: { name: 'Găng Iron Man',    icon: '🦾', type: 'melee', anim: 'thrust', dmg: 22, range: 2.4, arc: 80,  cd: 0.4,  dur: 0.36, hit: 0.46, knock: 9,  wt: 1.04, color: '#9ae8ff', noLoot: 1, sig: 1, glove: 1, desc: 'Cú đấm bọc giáp hợp kim, lòng bàn tay có súng xung kích.' },
    muzanclaw: { name: 'Vuốt quỷ', icon: '🩸', type: 'melee', anim: 'slash', dmg: 32, range: 3.0, arc: 130, cd: 0.42, dur: 0.38, hit: 0.44, knock: 6, wt: 1.05, color: '#d81e3a', noLoot: 1, sig: 1, glove: 1, desc: 'Móng vuốt quỷ của Thủy tổ loài quỷ: cào xé mọi thứ trong tầm với.' },
    cyberfist: { name: 'Nắm đấm Cyberware', icon: '🦾', type: 'melee', anim: 'thrust', dmg: 26, range: 2.6, arc: 95, cd: 0.34, dur: 0.32, hit: 0.44, knock: 7, wt: 1.08, color: '#5affb0', noLoot: 1, sig: 1, glove: 1, desc: 'Cú đấm của bàn tay cơ khí cấy ghép: nhanh và nặng.' },
    yutakatana:  { name: 'Katana chú lực',     icon: '🗡️', type: 'melee', anim: 'slash',  dmg: 27, range: 3.2, arc: 130, cd: 0.46, dur: 0.44, hit: 0.46, knock: 5,  wt: 1.0,  color: '#b04aff', noLoot: 1, sig: 1, desc: 'Katana chuôi quấn đỏ đô, chắn vàng, lưỡi toả chú lực tím.' },
    capshield: { name: 'Khiên Vibranium', icon: '🛡️', type: 'melee', anim: 'punchL', hand: 'L', dmg: 34, range: 2.7, arc: 110, cd: 0.42, dur: 0.38, hit: 0.44, knock: 9, wt: 1.0, color: '#d8202a', noLoot: 1, sig: 1, desc: 'Khiên tròn Vibranium đỏ – trắng – xanh, ngôi sao trắng giữa khiên: đập khiên vào kẻ địch. Được trang bị sẵn khi vào trận.' },
    gammafist: { name: 'Nắm đấm Gamma', icon: '👊', type: 'melee', anim: 'thrust', dmg: 40, range: 2.9, arc: 110, cd: 0.5, dur: 0.44, hit: 0.46, knock: 12, wt: 1.0, color: '#6adc4a', noLoot: 1, sig: 1, glove: 1, desc: 'Nắm đấm xanh khổng lồ của Hulk. Được trang bị sẵn khi vào trận.' },
    webfist: { name: 'Đòn đánh Người Nhện', icon: '🕸️', type: 'melee', anim: 'thrust', dmg: 30, range: 2.6, arc: 100, cd: 0.34, dur: 0.32, hit: 0.44, knock: 7, wt: 1.1, color: '#e8202a', noLoot: 1, sig: 1, glove: 1, desc: 'Đấm đá nhanh nhẹn của Người Nhện. Được trang bị sẵn khi vào trận.' },
    saiyanglove: { name: 'Quyền Saiyan',       icon: '👊', type: 'melee', anim: 'thrust', dmg: 22, range: 2.4, arc: 80,  cd: 0.38, dur: 0.36, hit: 0.46, knock: 8,  wt: 1.06, color: '#ffe96a', noLoot: 1, sig: 1, glove: 1, desc: 'Nắm đấm của chiến binh Saiyan: đấm nặng tay.' },
    hakifist:    { name: 'Nắm đấm Haki',       icon: '👊', type: 'melee', anim: 'thrust', dmg: 21, range: 2.6, arc: 80,  cd: 0.36, dur: 0.34, hit: 0.46, knock: 9,  wt: 1.06, color: '#ff5a4a', noLoot: 1, sig: 1, glove: 1, desc: 'Nắm đấm phủ Haki vũ trang đen bóng, tay cao su vươn xa hơn.' },
    blackleg:    { name: 'Hắc cước',           icon: '🦵', type: 'melee', anim: 'thrust', dmg: 22, range: 2.5, arc: 90,  cd: 0.38, dur: 0.36, hit: 0.46, knock: 8,  wt: 1.06, color: '#ff7a1a', noLoot: 1, sig: 1, glove: 1, desc: 'Cước pháp của đầu bếp: đòn nhanh, rực lửa.' },
    kdbreath:    { name: 'Hơi thở rồng',       icon: '🐲', type: 'melee', anim: 'shoot',  dmg: 36, range: 26, arc: 60, cd: 0.62, dur: 0.4,  hit: 0.4, knock: 7, wt: 0.98, color: '#ff7a2a', noLoot: 1, sig: 1, desc: 'Kaido dạng rồng khạc cầu lửa từ miệng, nổ khi chạm đích.',
                   proj: { k: 'sp', speed: 36, life: 1.6, grav: 0, r: 0.9, count: 1, spread: 0, aoe: 2.8, c: '#ff6a1a', c2: '#ffd23a', size: 1.25, mf: 4.4, my: 4.5 } }, // mf, my: miệng rồng ở trước mặt mf m, cao my m
    titanfist:   { name: 'Quyền khổng lồ',     icon: '🤜', type: 'melee', anim: 'smash',  dmg: 32, range: 2.7, arc: 120, cd: 0.85, dur: 0.8,  hit: 0.58, knock: 12, wt: 0.95, color: '#ffb060', noLoot: 1, sig: 1, glove: 1, desc: 'Nắm đấm của Titan: chậm nhưng cực nặng.' },
    crystalfist: { name: 'Quyền pha lê',       icon: '💎', type: 'melee', anim: 'thrust', dmg: 23, range: 2.5, arc: 80,  cd: 0.42, dur: 0.4,  hit: 0.46, knock: 9,  wt: 1.03, color: '#a8f0ff', noLoot: 1, sig: 1, glove: 1, desc: 'Nắm đấm bọc pha lê cứng: đấm chắc, hất văng.' },
    medicglove:  { name: 'Quyền phá địa',      icon: '🌸', type: 'melee', anim: 'thrust', dmg: 22, range: 2.4, arc: 80,  cd: 0.4,  dur: 0.38, hit: 0.46, knock: 10, wt: 1.05, color: '#ff8aa8', noLoot: 1, sig: 1, glove: 1, desc: 'Nắm đấm tụ chakra: một cú đấm đủ vỡ đá.' },
    hoofglove:   { name: 'Móng guốc',          icon: '🦌', type: 'melee', anim: 'thrust', dmg: 20, range: 2.3, arc: 80,  cd: 0.36, dur: 0.34, hit: 0.46, knock: 8,  wt: 1.06, color: '#ee8aa0', noLoot: 1, sig: 1, glove: 1, desc: 'Móng guốc cứng của tuần lộc: đấm nhanh.' },
    cowhoof:     { name: 'Móng bò thép',       icon: '🐮', type: 'melee', anim: 'thrust', dmg: 26, range: 2.5, arc: 100, cd: 0.4,  dur: 0.36, hit: 0.46, knock: 10, wt: 1.0,  color: '#f4f4f8', noLoot: 1, sig: 1, glove: 1, desc: 'Nắm đấm móng guốc to bè của Alistar Bò Sữa: đấm nặng, hất xa. Được trang bị sẵn khi vào trận.' },
    // vũ khí của Toji: dao găm trang bị sẵn khi vào trận (không có trong rương) + 3 vũ khí hiếm trong rương vàng
    tojidagger: { name: 'Đao xích Thiên Nghịch', icon: '⛓️', type: 'melee', anim: 'slash', dmg: 34, range: 3.1, arc: 130, cd: 0.42, dur: 0.4, hit: 0.46, knock: 6, wt: 1.1, color: '#a040ff', noLoot: 1, sig: 1, heavy: 1,
                  desc: 'Đao chú cụ của Toji, chuôi nối sợi xích dài: chém rộng, sát thương lớn, vệt chém tím cực mạnh. Toji được trang bị sẵn khi vào trận.' },
    yasuosword: { name: 'Kiếm Kẻ Bất Dung Thứ', icon: '🗡️', type: 'melee', anim: 'slash', dmg: 30, range: 3.0, arc: 110, cd: 0.36, dur: 0.34, hit: 0.44, knock: 4, wt: 1.05, color: '#7ad0ff', noLoot: 1, sig: 1,
                  desc: 'Thanh kiếm gió của Yasuo, chém nhanh và sắc. Được trang bị sẵn khi vào trận.' },
    thietphien: { name: 'Liềm Kama', icon: '🗡️', type: 'melee', anim: 'slash', dmg: 30, range: 2.7, arc: 120, cd: 0.32, dur: 0.3, hit: 0.44, knock: 3, wt: 1.1, color: '#ff6a9a', noLoot: 1, sig: 1,
      desc: 'Liềm kama lưỡi cong sắc lẹm của Akali; tay kia cầm kunai.' },
    daidao:     { name: 'Kiếm Man Vương', icon: '🗡️', type: 'melee', anim: 'slash', dmg: 36, range: 3.4, arc: 130, cd: 0.46, dur: 0.42, hit: 0.46, knock: 6, wt: 1.0, color: '#5ae8ff', noLoot: 1, sig: 1,
      desc: 'Đại kiếm cong bản rộng của Tryndamere, mép lưỡi phát sáng lam; lúc đi hắn kéo lê mũi kiếm trên mặt đất.' },
    yonesword:  { name: 'Song kiếm Azakana', icon: '👹', type: 'melee', anim: 'slash', dmg: 32, range: 3.1, arc: 115, cd: 0.38, dur: 0.36, hit: 0.44, knock: 4, wt: 1.04, color: '#ff3a4a', noLoot: 1, sig: 1,
                  desc: 'Kiếm thép bạc trên tay phải, tay trái cầm quỷ kiếm Azakana đỏ rực. Được trang bị sẵn khi vào trận.' },
    yjspear:    { name: 'Tam tiêm lưỡng nhận thương', icon: '🔱', type: 'melee', anim: 'thrust', dmg: 36, range: 4.9, arc: 36, cd: 0.62, dur: 0.55, hit: 0.46, knock: 5, wt: 0.97, color: '#dfe8f6', noLoot: 1, sig: 1,
                desc: 'Cây trường thương bạc mũi nhọn nhiều ngạnh, đâm rất xa. Được trang bị sẵn khi vào trận.' },
    qingloves:  { name: 'Găng Thủy Hoàng', icon: '🥊', type: 'melee', anim: 'thrust', dmg: 30, range: 2.6, arc: 90, cd: 0.34, dur: 0.34, hit: 0.44, knock: 8, wt: 1.08, color: '#ffcc55', noLoot: 1, sig: 1, glove: 1,
                  desc: 'Đôi găng đen viền vàng của vị hoàng đế. Được trang bị sẵn khi vào trận.' },
    guandao:    { name: 'Thanh Long Yển Nguyệt Đao', icon: '🐉', type: 'melee', anim: 'sweep', dmg: 38, range: 4.4, arc: 170, cd: 0.62, dur: 0.58, hit: 0.5, knock: 9, wt: 0.97, color: '#3ae0a0', noLoot: 1, sig: 1,
                  desc: 'Đại đao cán dài, lưỡi cong hình trăng khuyết chạm rồng xanh của Quan Vũ: quét vòng rộng, hất văng mạnh. Được trang bị sẵn khi vào trận.' },
    zangetsu:   { name: 'Zangetsu', icon: '🗡️', type: 'melee', anim: 'slash', dmg: 38, range: 3.5, arc: 130, cd: 0.48, dur: 0.44, hit: 0.46, knock: 7, wt: 1.0, color: '#5ad0ff', noLoot: 1, sig: 1,
                  desc: 'Thanh trảm phách đao bản to như dao phay, không có chắn kiếm, chuôi quấn vải trắng. Được trang bị sẵn khi vào trận.' },
    viegoblade: { name: 'Lưỡi gươm Vua Vô Danh', icon: '🗡️', type: 'melee', anim: 'slash', dmg: 40, range: 3.7, arc: 140, cd: 0.52, dur: 0.46, hit: 0.46, knock: 7, wt: 1.0, color: '#3affc8', noLoot: 1, sig: 1,
                  desc: 'Thanh đại kiếm đen lưỡi phát sáng xanh ngọc, chắn kiếm gai nhọn. Được trang bị sẵn khi vào trận.' },
    okfist:     { name: 'Găng tay đỏ', icon: '🥊', type: 'melee', anim: 'thrust', dmg: 34, range: 2.6, arc: 90, cd: 0.34, dur: 0.32, hit: 0.44, knock: 10, wt: 1.08, color: '#ffe27a', noLoot: 1, sig: 1, glove: 1,
                  desc: 'Đôi găng cao su đỏ của anh hùng "làm cho vui": đấm nhẹ tay cũng văng xa. Được trang bị sẵn khi vào trận.' },
    ofafist:    { name: 'Nắm đấm One For All', icon: '⚡', type: 'melee', anim: 'thrust', dmg: 32, range: 2.6, arc: 90, cd: 0.32, dur: 0.3, hit: 0.44, knock: 9, wt: 1.1, color: '#7aff6a', noLoot: 1, sig: 1, glove: 1,
                  desc: 'Nắm đấm chạy dọc tia sét xanh lá của One For All. Được trang bị sẵn khi vào trận.' },
    orafist:    { name: 'Nắm đấm Star Platinum', icon: '⭐', type: 'melee', anim: 'thrust', dmg: 33, range: 2.7, arc: 90, cd: 0.32, dur: 0.3, hit: 0.44, knock: 8, wt: 1.08, color: '#b48aff', noLoot: 1, sig: 1, glove: 1,
                  desc: 'Jotaro đánh cùng Stand Star Platinum: cú đấm nhanh, chính xác như máy. Được trang bị sẵn khi vào trận.' },
    lucspear:   { name: 'Thương Băng Lam', icon: '🔱', type: 'melee', anim: 'thrust', dmg: 34, range: 4.8, arc: 34, cd: 0.62, dur: 0.55, hit: 0.46, knock: 5, wt: 0.97, color: '#7ad8ff', noLoot: 1, sig: 1,
                  desc: 'Cây thương dài thép lam, mũi nhọn sắc lẹm, đâm rất xa. Được trang bị sẵn khi vào trận.' },
    ekkoblade:  { name: 'Kiếm thời gian Z-Drive', icon: '⏳', type: 'melee', anim: 'slash', dmg: 34, range: 3.2, arc: 110, cd: 0.4, dur: 0.36, hit: 0.44, knock: 5, wt: 1.04, color: '#3ee8c8', noLoot: 1, sig: 1,
                  desc: 'Thanh kiếm bản to màu xanh ngọc, chuôi quấn vải, vòng ngọc ở đuôi chuôi, khung kim loại kẹp lưỡi. Ekko được trang bị sẵn khi vào trận.' },
    cursedhand: { name: 'Thủ ấn Vua Lời Nguyền', icon: '🤞', type: 'melee', anim: 'punchR', dmg: 30, range: 2.8, arc: 130, cd: 0.36, dur: 0.32, hit: 0.42, knock: 5, wt: 1.1, color: '#ff3a4a', noLoot: 1, sig: 1, glove: 1,
                  desc: 'Bàn tay trần xăm hình của Sukuna – mỗi cú đánh xen lẫn nhát chém vô hình.' },
    ssj4fist: { name: 'Long Quyền', icon: '🐲', type: 'melee', anim: 'punchR', dmg: 31, range: 2.7, arc: 120, cd: 0.34, dur: 0.3, hit: 0.4, knock: 6, wt: 1.1, color: '#ffb020', noLoot: 1, sig: 1, glove: 1,
                  desc: 'Goku SSJ4 chiến đấu tay không, nắm đấm mang sức mạnh của Đại Viên.' },
    jirenfist: { name: 'Quyền Tối Thượng', icon: '🔴', type: 'melee', anim: 'punchR', dmg: 32, range: 2.7, arc: 120, cd: 0.35, dur: 0.3, hit: 0.4, knock: 7, wt: 1.12, color: '#ff3a3a', noLoot: 1, sig: 1, glove: 1,
                  desc: 'Jiren chiến đấu tay không, mỗi cú đấm nặng như cả một hành tinh.' },
    brolyfist: { name: 'Quyền Huyền Thoại', icon: '💚', type: 'melee', anim: 'punchR', dmg: 32, range: 2.7, arc: 120, cd: 0.36, dur: 0.3, hit: 0.4, knock: 7, wt: 1.1, color: '#5aff3a', noLoot: 1, sig: 1, glove: 1,
                  desc: 'Broly chiến đấu tay không, nắm đấm khổng lồ toả khí xanh lục.' },
    blackfist: { name: 'Hắc Quyền', icon: '🖤', type: 'melee', anim: 'punchR', dmg: 30, range: 2.6, arc: 120, cd: 0.34, dur: 0.3, hit: 0.4, knock: 5, wt: 1.1, color: '#ff4aa8', noLoot: 1, sig: 1, glove: 1,
                  desc: 'Black Goku chiến đấu tay không, nắm đấm phủ thần khí đen.' },
    getohand: { name: 'Thủ ấn Chú Linh', icon: '🐉', type: 'melee', anim: 'punchR', dmg: 28, range: 2.6, arc: 120, cd: 0.36, dur: 0.32, hit: 0.42, knock: 4, wt: 1.05, color: '#9a6aff', noLoot: 1, sig: 1, glove: 1,
                  desc: 'Geto chiến đấu tay không, nắm trong tay hàng nghìn chú linh đã thu phục.' },
    chainsawarm:{ name: 'Lưỡi cưa tay', icon: '🪚', type: 'melee', anim: 'dualslash', dmg: 19, range: 3.0, arc: 150, cd: 0.38, dur: 0.34, hit: 0.44, knock: 3, wt: 1.05, color: '#ff6a2a', noLoot: 1, sig: 1, dual: 1,
                  desc: 'Lưỡi cưa máy mọc ra từ hai cẳng tay của Chainsaw Man, xích cưa gầm rú cắt xé mọi thứ. Được trang bị sẵn khi vào trận.' },
    kamish:     { name: 'Song đao Kamish', icon: '🗡️', type: 'melee', anim: 'dualslash', dmg: 18, range: 2.8, arc: 140, cd: 0.34, dur: 0.32, hit: 0.44, knock: 3, wt: 1.1, color: '#ff3a2a', noLoot: 1, sig: 1, dual: 1, dual2: 'kamish2',
                  desc: 'Song đao rèn từ nanh rồng Kamish: mỗi tay một thanh, lưỡi cong răng cưa rực ánh đỏ. Sung Jin-Woo được trang bị sẵn khi vào trận.' },
    igrisblade: { name: 'Hắc kiếm Igris', icon: '⚔️', type: 'melee', anim: 'slash', dmg: 30, range: 3.2, arc: 140, cd: 0.9, dur: 0.6, hit: 0.46, knock: 6, wt: 1, color: '#5ab0ff', noLoot: 1 },
    bellionwhip:{ name: 'Kiếm roi Bellion', icon: '🪢', type: 'melee', anim: 'sweep', dmg: 34, range: 5.5, arc: 240, cd: 1.3, dur: 0.8, hit: 0.5, knock: 8, wt: 1, color: '#b08aff', noLoot: 1 },
    beruclaw:   { name: 'Vuốt kiến Beru', icon: '🐜', type: 'melee', anim: 'slash', dmg: 18, range: 2.6, arc: 130, cd: 0.5, dur: 0.36, hit: 0.44, knock: 3, wt: 1, color: '#5ab8ff', noLoot: 1, glove: 1 },
    shadowblade:{ name: 'Kiếm bóng tối', icon: '🗡️', type: 'melee', anim: 'slash', dmg: 12, range: 2.4, arc: 120, cd: 1, dur: 0.5, hit: 0.45, knock: 2, wt: 1, color: '#6a8aff', noLoot: 1 },
    shadowspear:{ name: 'Thương bóng tối', icon: '🔱', type: 'melee', anim: 'thrust', dmg: 14, range: 3.8, arc: 50, cd: 1.1, dur: 0.55, hit: 0.47, knock: 3, wt: 1, color: '#7ad8ff', noLoot: 1 },
    shadowaxe:  { name: 'Rìu bóng tối', icon: '🪓', type: 'melee', anim: 'chop', dmg: 20, range: 3.2, arc: 150, cd: 1.5, dur: 0.75, hit: 0.5, knock: 7, wt: 1, color: '#7ad8ff', noLoot: 1 },
    zedblade:   { name: 'Song nhận Bóng tối', icon: '🗡️', type: 'melee', anim: 'dualslash', dmg: 17, range: 2.7, arc: 140, cd: 0.36, dur: 0.34, hit: 0.44, knock: 3, wt: 1.08, color: '#ff3a3a', noLoot: 1, sig: 1, dual: 1,
                  desc: 'Hai lưỡi dao gắn trên cẳng tay của Zed: mỗi đòn chém liền hai tay. Được trang bị sẵn khi vào trận.' },
    invspear:   { name: 'Thiên Nghịch Mâu', icon: '🔱', type: 'melee', anim: 'thrust', dmg: 27, range: 3.4, arc: 60, cd: 0.5, dur: 0.45, hit: 0.47, knock: 6, wt: 1.05, color: '#b8a0ff', rare: 1,
                  desc: 'Đoản mâu vô hiệu hoá chú thuật: đâm XUYÊN mọi khiên bất bại, giáp và màn chắn của boss.' },
    playcloud:  { name: 'Du Vân', icon: '🪭', type: 'melee', anim: 'sweep', dmg: 36, range: 4.0, arc: 210, cd: 0.95, dur: 0.85, hit: 0.52, knock: 15, wt: 0.98, color: '#ff5a4a', rare: 1,
                  desc: 'Tam tiết côn đỏ: quét vòng rộng 210°, lực đánh thuần tuý cực mạnh, hất văng xa.' },
    splitsoul:  { name: 'Thích Hồn Đao', icon: '🗡️', type: 'melee', anim: 'slash', dmg: 25, range: 3.2, arc: 120, cd: 0.45, dur: 0.42, hit: 0.46, knock: 5, wt: 1.06, color: '#7affc8', rare: 1,
                  desc: 'Thanh đao chém thẳng vào linh hồn: BỎ QUA phòng thủ và khiên đỡ của đối thủ.' },
    demonhammer: { name: 'Búa Quỷ Vương', icon: '👹', type: 'melee', anim: 'smash', dmg: 50, range: 3.5, arc: 170, cd: 1.15, dur: 1.0, hit: 0.56, knock: 16, wt: 0.95, color: '#ff4a2a', noLoot: 1, legend: 1, quake: 3.4,
                   desc: 'Vũ khí huyền thoại của boss: mỗi nhát đập tạo sóng lửa diện rộng.' },
    // vũ khí huyền thoại của các boss khác (chỉ rơi khi hạ boss)
    bosslaptop:   { name: 'Laptop của Sếp',  icon: '💻', type: 'melee', anim: 'smash', dmg: 36, range: 3.0, arc: 130, cd: 0.8, dur: 0.7, hit: 0.56, knock: 12, wt: 1.02, color: '#7ad8ff', noLoot: 1, legend: 1,
                    desc: 'Vũ khí của Anh Thuận: đập laptop cực nhanh, hất văng mạnh.' },
    ruyi:         { name: 'Gậy Như Ý',       icon: '🐒', type: 'melee', anim: 'sweep', dmg: 30, range: 5.0, arc: 220, cd: 1.0, dur: 0.85, hit: 0.52, knock: 12, wt: 1.0, color: '#ffcc33', noLoot: 1, legend: 1,
                    desc: 'Gậy thần của Tôn Ngộ Không: tầm quét 5 m gần như vòng tròn.' },
    starcleaver:  { name: 'Đại Đao Titan', icon: '🗡️', type: 'melee', anim: 'slash', dmg: 44, range: 4.2, arc: 150, cd: 0.76, dur: 0.62, hit: 0.5, knock: 11, wt: 0.96, color: '#38f0d6', noLoot: 1, sig: 1,
                    desc: 'Đại đao hai lưỡi của Thanos: mỗi nhát lướt áp sát kẻ địch rồi chém rộng, hất rất mạnh. Được trang bị sẵn khi vào trận.' },
    akisword:     { name: 'Kiếm Quỷ Săn', icon: '🗡️', type: 'melee', anim: 'slash', dmg: 40, range: 3.6, arc: 140, cd: 0.55, dur: 0.45, hit: 0.45, knock: 9, wt: 1.0, color: '#c8d0e0', noLoot: 1, sig: 1,
                    desc: 'Thanh katana chuôi đen của Aki, dùng để chém quỷ. Được trang bị sẵn khi vào trận.' },
    gunfiend:     { name: 'Súng Quỷ', icon: '🔫', type: 'ranged', inf: 1, anim: 'gunshot', dmg: 26, cd: 0.22, dur: 0.2, hit: 0.1, knock: 2, wt: 1.0, color: '#ff9a4a', range: 28, noLoot: 1, sig: 1, // inf: không tốn đạn
                    proj: { k: 'gunslug', speed: 80, life: 1.6, grav: 0, r: 0.4, count: 1, spread: 0, my: 6.4, mf: 4.4, side: 1.6, cone: 0.2 }, // my / mf / side: họng súng cao, ra trước, lệch sang tay (hai tay luân phiên)
                    desc: 'Súng trên hai tay Quỷ Súng: giữ chuột trái để hai tay luân phiên xả đạn, không bao giờ hết đạn trong lúc biến hình.' },
    corefist:     { name: 'Găng Tay Vô Cực', icon: '🧤', type: 'melee', anim: 'punchR', dmg: 40, range: 3.4, arc: 130, cd: 0.52, dur: 0.42, hit: 0.44, knock: 9, wt: 1.0, color: '#ffa62a', noLoot: 1, sig: 1, glove: 1,
                    desc: 'Cú đấm mang sức mạnh sáu Viên Đá Vô Cực (chiêu Z).' },
    hassaikai:    { name: 'Chùy Hassaikai', icon: '👹', type: 'melee', anim: 'sweep', dmg: 40, range: 4.2, arc: 170, cd: 0.72, dur: 0.64, hit: 0.48, knock: 12, wt: 0.98, color: '#9a5aff', noLoot: 1, sig: 1,
                    desc: 'Chùy sắt đen khổng lồ đầy gai của Bách Thú Kaido: quét vòng rộng, mỗi cú hất văng rất mạnh. Được trang bị sẵn khi vào trận.' },
    ruyistaff:    { name: 'Như Ý Kim Cô Bổng', icon: '🐒', type: 'melee', anim: 'sweep', dmg: 32, range: 4.2, arc: 200, cd: 0.7, dur: 0.6, hit: 0.4, knock: 8, wt: 1.04, color: '#ffcc33', noLoot: 1, sig: 1,
                    desc: 'Gậy đỏ hai đầu bịt vàng của Tề Thiên Đại Thánh: quét rộng gần nửa vòng tròn.' },
    goldgauntlet: { name: 'Găng Kim Quang',  icon: '✊', type: 'melee', anim: 'thrust', dmg: 26, range: 2.6, arc: 80, cd: 0.42, dur: 0.38, hit: 0.47, knock: 9, wt: 1.08, color: '#ffd700', noLoot: 1, legend: 1,
                    desc: 'Găng năng lượng của Chiến Thần: đấm cực nhanh và cực đau.' },
    firestaff:    { name: 'Trượng Hỏa Long', icon: '🐉', type: 'ranged', anim: 'shoot', dmg: 26, cd: 0.9, dur: 0.5, hit: 0.2, knock: 7, wt: 1.0, color: '#ff6a2a', noLoot: 1, legend: 1,
                    desc: 'Bắn cầu lửa rồng nổ diện rộng.', proj: { k: 'fireball', speed: 32, life: 3.0, grav: 0, r: 0.55, count: 1, spread: 0, aoe: 3.0 } },
    icestaff:     { name: 'Trượng Băng Long', icon: '❄️', type: 'ranged', anim: 'shoot', dmg: 20, cd: 0.7, dur: 0.45, hit: 0.2, knock: 4, wt: 1.0, color: '#8ae8ff', noLoot: 1, legend: 1,
                    desc: 'Bắn cầu băng nổ diện rộng, làm chậm kẻ địch 1.5 giây.', proj: { k: 'iceball', speed: 36, life: 2.5, grav: 0, r: 0.5, count: 1, spread: 0, aoe: 2.4 } },
    ntofo:        { name: 'Khiên Ntofo',     icon: '🛡️', type: 'melee', anim: 'thrust', dmg: 34, range: 2.9, arc: 120, cd: 0.6, dur: 0.5, hit: 0.5, knock: 14, wt: 1.0, color: '#3ae0c0', noLoot: 1, legend: 1,
                    desc: "Khiên đá của K'Sante: nện cực mạnh, hất văng xa." },
    infinityhand: { name: 'Quyền Vô Hạ Hạn',   icon: '♾️', type: 'melee', anim: 'thrust', dmg: 30, range: 3.0, arc: 100, cd: 0.4, dur: 0.36, hit: 0.47, knock: 18, wt: 1.1, color: '#7ab8ff', noLoot: 1, sig: 1, glove: 1,
                    desc: 'Nắm đấm trần bọc Vô Hạ Hạn của Gojo: đấm cực nhanh, hất văng rất xa. Gojo được trang bị sẵn khi vào trận.' },
    infinityfist: { name: 'Găng Vô Hạ Hạn',  icon: '🌀', type: 'melee', anim: 'thrust', dmg: 30, range: 3.0, arc: 100, cd: 0.4, dur: 0.36, hit: 0.47, knock: 18, wt: 1.1, color: '#7ab8ff', noLoot: 1, legend: 1,
                    desc: 'Găng chứa sức mạnh Vô Hạ Hạn của Gojo: đấm cực nhanh, hất văng rất xa, nhẹ tay nên chạy nhanh hơn.' },
    thanosblade:  { name: 'Đại đao Thanos', icon: '🗡️', type: 'melee', anim: 'slash', dmg: 40, range: 4.0, arc: 160, cd: 0.7, dur: 0.6, hit: 0.5, knock: 16, wt: 0.9, color: '#a06ad8', noLoot: 1, legend: 1,
                    desc: 'Đại đao hai lưỡi của Titan điên: tầm chém dài, quét rộng, hất văng mạnh.' },
    tuchay:       { name: 'Gậy bóng chày Tú Sena', icon: '⚾', type: 'melee', anim: 'smash', dmg: 44, range: 3.6, arc: 140, cd: 0.9, dur: 0.75, hit: 0.58, knock: 20, wt: 0.92, color: '#ff3ac8', noLoot: 1, legend: 1,
                    desc: 'Gậy bóng chày gỗ của Tú Sena, cán quấn băng hồng: phang cực nặng, hất văng rất xa.' },
    emsword:      { name: 'Kiếm Hoa Anh Đào', icon: '🌸', type: 'melee', anim: 'slash', dmg: 30, range: 3.6, arc: 150, cd: 0.5, dur: 0.42, hit: 0.45, knock: 8, wt: 1.08, color: '#ff7ab0', noLoot: 1, legend: 1,
                    desc: 'Trường kiếm của Kẻ Hủy Diệt Giấc Mơ: lưỡi dài, chém rộng và rất nhanh, nhẹ tay nên chạy nhanh hơn.' },
    shackles:     { name: 'Nắm đấm gông xiềng', icon: '⛓️', type: 'melee', anim: 'thrust', dmg: 24, range: 2.6, arc: 100, cd: 0.46, dur: 0.42, hit: 0.46, knock: 7, wt: 1.04, color: '#6ad8ff', noLoot: 1, sig: 1, glove: 1,
                    desc: 'Đấm bằng đôi gông tay; sau mỗi chiêu được quật xích một vòng.' },
    steelfist:    { name: 'Nắm đấm thép',    icon: '👊', type: 'melee', anim: 'thrust', dmg: 25, range: 2.5, arc: 85, cd: 0.42, dur: 0.38, hit: 0.46, knock: 12, wt: 1.06, color: '#ffd23a', noLoot: 1, sig: 1, glove: 1,
                    desc: 'Nắm đấm của người đàn ông thép: hất văng mạnh.' },
    kungfufist:   { name: 'Quyền Kung Fu',   icon: '👊', type: 'melee', anim: 'thrust', dmg: 25, range: 2.5, arc: 90, cd: 0.32, dur: 0.32, hit: 0.44, knock: 7, wt: 1.12, color: '#ffe6a0', noLoot: 1, sig: 1, glove: 1,
                    desc: 'Tay không của cao thủ Kung Fu: đấm liên hoàn cực nhanh.' },
    monkwrap:     { name: 'Quyền thiền sư',  icon: '🥋', type: 'melee', anim: 'thrust', dmg: 24, range: 2.5, arc: 90, cd: 0.34, dur: 0.33, hit: 0.46, knock: 8, wt: 1.1, color: '#ffb040', noLoot: 1, sig: 1, glove: 1,
                    desc: 'Đôi tay quấn vải của nhà sư mù: đấm nhanh, dứt khoát.' },
    demonfist:    { name: 'Quyền quỷ',       icon: '👊', type: 'melee', anim: 'thrust', dmg: 24, range: 2.5, arc: 90, cd: 0.34, dur: 0.33, hit: 0.46, knock: 7, wt: 1.1, color: '#7ac8ff', noLoot: 1, sig: 1, glove: 1,
                    desc: 'Nắm đấm của Thượng huyền: liên hoàn cực nhanh.' },
    // Anh Bảy: giày vàng – đá bóng (cận chiến bằng chân); Thor: búa Mjölnir
    goldboot:     { name: 'Giày vàng',       icon: '👟', type: 'melee', anim: 'kick', dmg: 38, range: 2.9, arc: 110, cd: 0.6, dur: 0.55, hit: 0.5, knock: 18, wt: 1.06, color: '#ffd23a', noLoot: 1, legend: 1, glove: 1,
                    desc: 'Giày của Anh Bảy: những cú sút như trời giáng, hất văng cực xa.' },
    mjolnir:      { name: 'Búa Mjölnir',     icon: '🔨', type: 'melee', anim: 'smash', dmg: 30, range: 3.0, arc: 130, cd: 0.7, dur: 0.62, hit: 0.55, knock: 15, wt: 1.0, color: '#9ad8ff', noLoot: 1, sig: 1,
                    desc: 'Búa thần của Thor: nện mạnh, hất văng, đôi khi gọi sét.' },
    fist:    { name: 'Tay không', icon: '👊', type: 'melee', anim: 'thrust', dmg: 7, range: 1.9, arc: 70, cd: 0.40, dur: 0.38, hit: 0.47, knock: 2, wt: 1.05, color: '#ffffff', noLoot: 1, desc: 'Ô trống – hãy mở rương để có vũ khí.' },
  };
  for (const k in WEAPONS) {
    const w = WEAPONS[k];
    w.key = k;
    w.range = w.range || (w.proj ? w.proj.speed * w.proj.life : 0);
    w.hand = w.hand || 'R';
  }
  // Tăng sát thương vũ khí: mọi vũ khí ×1.5, tên lửa & phóng lựu ×2, súng bắn tỉa luôn = 5 lần súng thường
  const DMG_MUL = 1.5, DMG_MUL_EXPLOSIVE = 2;
  for (const k in WEAPONS) WEAPONS[k].dmg = Math.round(WEAPONS[k].dmg * (k === 'rocket' || k === 'grenade' ? DMG_MUL_EXPLOSIVE : DMG_MUL));
  WEAPONS.sniper.dmg = WEAPONS.gun.dmg * 5;

  // Kỹ năng thần thoại (rương đỏ) – dùng bằng phím F, hồi chiêu C.SKILL_CD giây
  const SKILLS = {
    zombie:   { name: 'Triệu hồi xác sống', icon: '🧟', color: '#7fdc6a', desc: 'Gọi 7 xác sống đi săn kẻ địch trong 16 giây.' },
    fireball: { name: 'Cầu lửa',            icon: '🔥', color: '#ff7a2a', desc: 'Phóng quả cầu lửa nổ diện rộng.' },
    invis:    { name: 'Tàng hình',          icon: '👻', color: '#b08aff', desc: 'Biến mất 5 giây (tấn công sẽ lộ diện).' },
    jump:     { name: 'Nhảy cao',           icon: '🦘', color: '#9ad0ff', desc: 'Bật nhảy cao gấp 4 lần bình thường.' },
    blink:    { name: 'Dịch chuyển',        icon: '✨', color: '#d08aff', desc: 'Dịch chuyển tức thời 11 m theo hướng nhìn.' },
    speed:    { name: 'Chạy nhanh',         icon: '⚡', color: '#ffe14d', desc: 'Tăng 80% tốc độ chạy trong 4 giây.' },
    god:      { name: 'Khiên bất bại',      icon: '💠', color: '#ffe07a', desc: 'Miễn nhiễm mọi đòn tấn công trong 5 giây.' },
    kame:     { name: 'Chưởng Kamehameha',  icon: '🌊', color: '#5ad8ff', desc: 'Gồng 0.7 giây rồi phóng luồng chưởng xuyên thấu khổng lồ dài 38 m, hất văng cực mạnh.' },
  };

  const OUTFITS_ALL = [ // gồm cả trang phục thường (chỉ còn dùng làm ngoại hình NPC / boss / hình nhân, người chơi không chọn được)
    { id: 'anhhue', series: 'friends', name: 'Anh Huế', icon: '🍻', preset: { name: 'Anh Huế', gender: 'm', hair: 'short', hairColor: '#17141a', accent: '#c81f33', eye: '#35201a', acc: 'none' } },
    { id: 'anhdat', series: 'friends', name: 'Anh Đạt', icon: '💪', preset: { name: 'Anh Đạt', gender: 'm', hair: 'short', hairColor: '#0f0e13', accent: '#ff7a2a', eye: '#2a1812', acc: 'none' } },
    { id: 'anhtien', series: 'friends', name: 'Anh Tiền', icon: '🍶', preset: { name: 'Anh Tiền', gender: 'm', hair: 'short', hairColor: '#121014', accent: '#9aa0aa', eye: '#24160f', acc: 'none' } },
    { id: 'anhquoc', series: 'friends', name: 'Anh Quốc', icon: '🏋️', preset: { name: 'Anh Quốc', gender: 'm', hair: 'short', hairColor: '#17141a', accent: '#2c3a78', eye: '#2a1c18', acc: 'none' } },
    { id: 'anhhoang', series: 'friends', name: 'Anh Hoàng', icon: '🏸', preset: { name: 'Anh Hoàng', gender: 'm', hair: 'short', hairColor: '#141217', accent: '#c8e632', eye: '#24160f', acc: 'none' } },
    { id: 'domixi', series: 'friends', name: 'Anh Độ Mixi', icon: '🎮', preset: { name: 'Độ Mixi', gender: 'm', hair: 'short', hairColor: '#121014', accent: '#e0202a', eye: '#2a1812', acc: 'none' } },
    { id: 'office',  name: 'Công sở',   icon: '👔' },
    { id: 'sailor',  name: 'Lính thủy', icon: '⚓' },
    { id: 'school',  name: 'Học sinh',  icon: '🎒' },
    { id: 'ninja',   name: 'Ninja',     icon: '🥷' },
    { id: 'samurai', name: 'Samurai',   icon: '🎌' },
    { id: 'aodai',   name: 'Áo dài',    icon: '🌸' },
    { id: 'street',  name: 'Đường phố', icon: '🧥' },
    { id: 'maid',    name: 'Hầu gái',   icon: '🎀' },
    { id: 'knight',  name: 'Hiệp sĩ',   icon: '🏰' },
    { id: 'mage',    name: 'Pháp sư',   icon: '🧙' },
    { id: 'pirate',  name: 'Hải tặc',   icon: '🏴‍☠️' },
    { id: 'cyber',   name: 'Cyberpunk', icon: '🤖' },
    { id: 'kimono',  name: 'Kimono',    icon: '👘' },
    { id: 'chef',    name: 'Đầu bếp',   icon: '🍳' },
    { id: 'doctor',  name: 'Bác sĩ',    icon: '🩺' },
    { id: 'racer',   name: 'Tay đua',   icon: '🏎️' },
    { id: 'idol',    name: 'Thần tượng', icon: '🎤' },
    // trang phục cosplay (theo nhóm): preset = kiểu tóc/màu gợi ý khi chọn. Mỗi bộ có 1 chiêu đặc biệt (phím E)
    { id: 'scout', series: 'aot', name: 'Eren Yeager', icon: '🪽', preset: { hair: 'short', hairColor: '#4a3426', accent: '#2f6a4a', eye: '#7cb4bc', gender: 'm' } },
    { id: 'bladecaptain', series: 'aot', name: 'Levi Ackerman', icon: '🌪️', preset: { hair: 'undercut', hairColor: '#1d1b22', accent: '#2f5a40', eye: '#4a4a5a', gender: 'm' } },
    { id: 'gokublack', series: 'dragon', name: 'Black Goku', icon: '🖤', preset: { hair: 'spiky', hairColor: '#141418', accent: '#ff4aa8', eye: '#2a2a32', gender: 'm' } },
    { id: 'gokussj4', series: 'dragon', name: 'Goku SSJ4', icon: '🐲', preset: { hair: 'spiky', hairColor: '#141218', accent: '#c4184e', eye: '#e0a820', skin: '#f2c8a0', gender: 'm' } },
    { id: 'jiren', series: 'dragon', name: 'Jiren', icon: '🔴', preset: { hair: 'short', hairColor: '#d8d2dc', accent: '#e01c28', eye: '#8a8a94', skin: '#dcd6e0', gender: 'm' } },
    { id: 'broly', series: 'dragon', name: 'Broly', icon: '💚', preset: { hair: 'long', hairColor: '#121216', accent: '#3aa84a', eye: '#1e1a1a', skin: '#e2b088', gender: 'm' } },
    { id: 'orangegi', series: 'dragon', name: 'Son Goku', icon: '🥋', preset: { hair: 'spiky', hairColor: '#1d1b22', accent: '#2a4ab8', eye: '#2a2a2a', gender: 'm' } },
    { id: 'prince', series: 'dragon', name: 'Vegeta', icon: '👑', preset: { hair: 'flame', hairColor: '#1c1626', accent: '#1f3070', eye: '#1a1a1a', gender: 'm' } },
    { id: 'strawhat', series: 'pirate', name: 'Monkey D. Luffy', icon: '👒', preset: { hair: 'short', hairColor: '#1d1b22', accent: '#d8302a', eye: '#2a2a2a', skin: '#f8cfa8', gender: 'm' } },
    { id: 'threeblade', series: 'pirate', name: 'Roronoa Zoro', icon: '⚔️', preset: { hair: 'short', hairColor: '#3f8a58', accent: '#2f7a4a', eye: '#2a2a2a', gender: 'm' } },
    { id: 'cook', series: 'pirate', name: 'Sanji', icon: '🔥', preset: { hair: 'wolf', hairColor: '#f2dc7a', accent: '#2c2c3a', eye: '#3aa0ff', gender: 'm' } },
    { id: 'kaido', series: 'pirate', name: 'Kaido', icon: '🐲', preset: { hair: 'long', hairColor: '#2a2028', accent: '#5f3d80', eye: '#8a8694', skin: '#dda37e', gender: 'm' } },
    { id: 'foxninja', series: 'ninja', name: 'Uzumaki Naruto', icon: '🦊', preset: { hair: 'spiky', hairColor: '#f5d04c', accent: '#2a4a9a', eye: '#3aa0ff', gender: 'm' } },
    { id: 'avenger', series: 'ninja', name: 'Uchiha Sasuke', icon: '⚡', preset: { hair: 'wolf', hairColor: '#22243a', accent: '#7a4ac0', eye: '#c8202a', gender: 'm' } },
    { id: 'crowcloak', series: 'ninja', name: 'Uchiha Itachi', icon: '🐦', preset: { hair: 'pony', hairColor: '#1d1b22', accent: '#c81e28', eye: '#c8202a', gender: 'm' } },
    { id: 'copyninja', series: 'ninja', name: 'Hatake Kakashi', icon: '📕', preset: { hair: 'spiky', hairColor: '#b3b8c8', accent: '#2a3a6a', eye: '#4a4a5a', gender: 'm' } },
    { id: 'waterblade', series: 'slayer', name: 'Kamado Tanjiro', icon: '🌊', preset: { hair: 'wolf', hairColor: '#5a1f22', accent: '#2a8a62', eye: '#a8303a', gender: 'm' } },
    { id: 'thunder', series: 'slayer', name: 'Agatsuma Zenitsu', icon: '🌟', preset: { hair: 'bob', hairColor: '#f5c02a', accent: '#f5b82a', eye: '#d8a02a', gender: 'm' } },
    { id: 'soundpillar', series: 'slayer', name: 'Uzui Tengen', icon: '🥁', preset: { hair: 'long', hairColor: '#f2f2f6', accent: '#7a2a8a', eye: '#d8304a', gender: 'm' } },
    { id: 'toji', series: 'jujutsu', name: 'Fushiguro Toji', icon: '🐍', preset: { hair: 'toji', hairColor: '#191b24', accent: '#16151c', eye: '#3f6e58', skin: '#e9bf9e', gender: 'm' } },
    { id: 'satoru', series: 'jujutsu', name: 'Gojo Satoru', icon: '♾️', preset: { hair: 'gojo', hairColor: '#f4f6fb', accent: '#7ab8ff', eye: '#6fe6ff', skin: '#f6dccb', gender: 'm' } },
    { id: 'phigiap', series: 'marvel', name: 'Iron Man', icon: '🦾', preset: { hair: 'short', hairColor: '#2a1c14', accent: '#b81820', eye: '#9ae8ff', gender: 'm' } },
    { id: 'thor', series: 'marvel', name: 'Thor', icon: '🔨', preset: { hair: 'long', hairColor: '#b8955a', accent: '#c81e28', eye: '#5a94c8', skin: '#f0c4a0', gender: 'm' } },
    { id: 'captain', series: 'marvel', name: 'Đội trưởng Mỹ', icon: '🛡️', preset: { hair: 'short', hairColor: '#c8a050', accent: '#2a5aa8', eye: '#3a6ab8', skin: '#eac2a0', gender: 'm' } },
    { id: 'hulk', series: 'marvel', name: 'Hulk', icon: '💚', preset: { hair: 'short', hairColor: '#141416', accent: '#6adc4a', eye: '#3a8a2a', skin: '#6f9150', gender: 'm' } },
    { id: 'spiderman', series: 'marvel', name: 'Người Nhện', icon: '🕷️', preset: { hair: 'short', hairColor: '#2a1c14', accent: '#d8202a', eye: '#3a2a20', skin: '#e8c0a0', gender: 'm' } },
    { id: 'superman', series: 'dc', name: 'Superman', icon: '🦸', preset: { hair: 'short', hairColor: '#131318', accent: '#c8141e', eye: '#2a6ad8', skin: '#efc2a0', gender: 'm' } },
    { id: 'muzan', series: 'slayer', name: 'Kibutsuji Muzan', icon: '🩸', preset: { hair: 'curly', hairColor: '#141218', accent: '#c81e3a', eye: '#d8102a', skin: '#f3e6e0', gender: 'm' } },
    { id: 'akaza', series: 'slayer', name: 'Akaza', icon: '❄️', preset: { hair: 'short', hairColor: '#d64468', accent: '#8a2a6a', eye: '#ffd21a', skin: '#dbd7e4', gender: 'm' } },
    { id: 'moonblade', series: 'slayer', name: 'Kokushibou', icon: '🌙', preset: { hair: 'long', hairColor: '#17101a', accent: '#d42a48', eye: '#ffc83a', skin: '#e8d0c6', gender: 'm' } },
    { id: 'sylas', series: 'lol', name: 'Sylas', icon: '⛓️', preset: { hair: 'wolf', hairColor: '#2c1e18', accent: '#4ac8ff', eye: '#6ad8ff', skin: '#e0ac8c', gender: 'm' } },
    { id: 'leesin', series: 'lol', name: 'Lee Sin', icon: '🐉', preset: { hair: 'short', hairColor: '#1a1612', accent: '#c8202a', eye: '#3a2a20', skin: '#e0a882', gender: 'm' } },
    { id: 'zed', series: 'lol', name: 'Zed', icon: '🥷', preset: { hair: 'short', hairColor: '#1a1a1e', accent: '#c81e28', eye: '#ff2a2a', skin: '#d8b49a', gender: 'm' } },
    { id: 'alistar', series: 'lol', name: 'Alistar Bò Sữa', icon: '🐮', preset: { hair: 'short', hairColor: '#17161d', accent: '#f0c8d8', eye: '#3a2a20', skin: '#f4f2ee', gender: 'm' } },
    { id: 'viego', series: 'lol', name: 'Viego', icon: '👑', preset: { hair: 'long', hairColor: '#e6ecee', accent: '#3affc8', eye: '#3affc8', skin: '#eadad4', gender: 'm' } },
    { id: 'ekko', series: 'lol', name: 'Ekko', icon: '⏳', preset: { hair: 'short', hairColor: '#e8dcc0', accent: '#3ee8c8', eye: '#5a8a7a', skin: '#6b4228', gender: 'm' } },
    { id: 'qinshi', series: 'myth', name: 'Tần Thủy Hoàng', icon: '👑', preset: { hair: 'short', hairColor: '#dcdfe9', accent: '#c8303a', eye: '#c8901e', skin: '#e6bc96', gender: 'm' } },
    { id: 'thachphong', series: 'lol', name: 'Tryndamere', icon: '😡', preset: { hair: 'short', hairColor: '#2a1a10', accent: '#5ae8ff', eye: '#3a2a20', skin: '#c98a5e', gender: 'm' } },
    { id: 'honglien', series: 'lol', name: 'Akali', icon: '🥷', preset: { hair: 'pony', hairColor: '#121016', accent: '#3f6b3a', eye: '#3a2418', skin: '#e2b894', gender: 'f' } },
    { id: 'lucius', series: 'myth', name: 'Lucius', icon: '🔱', preset: { hair: 'short', hairColor: '#d6dce8', accent: '#3a8fd0', eye: '#8c90b4', skin: '#f0d6c4', gender: 'm' } },
    { id: 'yone', series: 'lol', name: 'Yone', icon: '👹', preset: { hair: 'pony', hairColor: '#121016', accent: '#ff3a4a', eye: '#3a2a20', skin: '#d6cec8', gender: 'm' } },
    { id: 'yasuo', series: 'lol', name: 'Yasuo', icon: '🌪️', preset: { hair: 'pony', hairColor: '#14111a', accent: '#6ab8e8', eye: '#3a2a20', skin: '#d9a47a', gender: 'm' } },
    { id: 'yangjian', series: 'taydu', name: 'Dương Tiễn', icon: '👁️', preset: { hair: 'short', hairColor: '#17141c', accent: '#8a929e', eye: '#2a2430', skin: '#ecc8a8', gender: 'm' } },
    { id: 'monkeyking', series: 'taydu', name: 'Tôn Ngộ Không', icon: '🐒', preset: { hair: 'short', hairColor: '#c49448', accent: '#ffcc22', eye: '#ffc61a', skin: '#dcae84', gender: 'm' } },
    { id: 'chaukungfu', series: 'kungfu', name: 'Châu Tinh Trì', icon: '🥋', preset: { hair: 'short', hairColor: '#141216', accent: '#c8302a', eye: '#2a1a12', skin: '#e6bc96', gender: 'm' } },
    { id: 'quanvu', series: 'legend', name: 'Quan Vũ', icon: '🐉', preset: { hair: 'topknot', hairColor: '#141014', accent: '#2f8a5a', eye: '#3a2418', skin: '#b8503a', gender: 'm' } },
    { id: 'ichigo', series: 'bleach', name: 'Kurosaki Ichigo', icon: '🌙', preset: { hair: 'spiky', hairColor: '#ff8a2a', accent: '#17161d', eye: '#7a4a24', skin: '#efc6a4', gender: 'm' } },
    { id: 'saitama', series: 'opm', name: 'Saitama', icon: '👊', preset: { hair: 'short', hairColor: '#f0c8a0', accent: '#ffd23a', eye: '#2a2a2a', skin: '#f0c8a0', gender: 'm' } },
    { id: 'deku', series: 'mha', name: 'Midoriya Izuku', icon: '⚡', preset: { hair: 'curly', hairColor: '#17382c', accent: '#3a8a6a', eye: '#2a8a4a', skin: '#efc6a4', gender: 'm' } },
    { id: 'david', series: 'edgerun', name: 'David Martinez', icon: '⏱️', preset: { hair: 'short', hairColor: '#7a4a34', accent: '#f5d21e', eye: '#6a4a2a', skin: '#d6a07c', gender: 'm' } },
    { id: 'sukuna', series: 'jujutsu', name: 'Ryomen Sukuna', icon: '👺', preset: { hair: 'spiky', hairColor: '#e8a2a8', accent: '#c81e2a', eye: '#d01828', skin: '#f0d0b8', gender: 'm' } },
    { id: 'chainsaw', series: 'csm', name: 'Chainsaw Man', icon: '🪚', preset: { hair: 'short', hairColor: '#d8a04a', accent: '#ff6a1a', eye: '#3a2a20', skin: '#efcfb4', gender: 'm' } },
    { id: 'jinwoo', series: 'solo', name: 'Sung Jin-Woo', icon: '👑', preset: { hair: 'spiky', hairColor: '#121218', accent: '#4a6aff', eye: '#5ab8ff', skin: '#efd2bc', gender: 'm' } },
    { id: 'geto', series: 'jujutsu', name: 'Geto Suguru', icon: '🐉', preset: { hair: 'long', hairColor: '#171d24', accent: '#5a3a8a', eye: '#2a2020', skin: '#f0d6c0', gender: 'm' } },
    { id: 'yuta', series: 'jujutsu', name: 'Okkotsu Yuta', icon: '💍', preset: { hair: 'short', hairColor: '#1a1f28', accent: '#b04aff', eye: '#3a3a46', skin: '#f3dcc8', gender: 'm' } },
    { id: 'jotaro', series: 'jojo', name: 'Kujo Jotaro', icon: '⭐', preset: { hair: 'short', hairColor: '#141218', accent: '#1e2a4a', eye: '#3a7ab8', skin: '#e2b894', gender: 'm' } },
    { id: 'obrakhan', series: 'marvel', name: 'Thanos', icon: '☄️', preset: { hair: 'short', hairColor: '#120a1a', accent: '#a06ad8', eye: '#3a2a50', skin: '#8182b8', gender: 'm' } },
    { id: 'aki', series: 'csm', name: 'Aki Hayakawa', icon: '🔫', preset: { hair: 'short', hairColor: '#1d2540', accent: '#8a1a1a', eye: '#2a2a32', skin: '#f0d6c0', gender: 'm' } },
  ];
  // trang phục thường (không có chiêu Q/E): đã bỏ khỏi danh sách chọn nhân vật
  const NPC_LOOKS = new Set(['office', 'sailor', 'school', 'ninja', 'samurai', 'aodai', 'street', 'maid', 'knight', 'mage', 'pirate', 'cyber', 'kimono', 'chef', 'doctor', 'racer', 'idol']);
  const OUTFITS = OUTFITS_ALL.filter((o) => !NPC_LOOKS.has(o.id));
// nhóm trang phục trong menu
  const SERIES = {
    friends: '🤝 Anh em',
    aot:    '🗼 Attack on Titan',
    dragon: '🐉 Dragon Ball',
    pirate: '🏴‍☠️ One Piece',
    ninja:  '🍥 Naruto',
    slayer: '👺 Kimetsu no Yaiba',
    jujutsu: '🌀 Jujutsu Kaisen',
    marvel: '🦸 Marvel',
    dc:     '🦇 DC',
    lol:    '🏰 Liên Minh Huyền Thoại',
    taydu:  '🐒 Tây Du Ký',
    kungfu: '🥋 Tuyệt Đỉnh Kung Fu',
    myth:   '🔱 Thần Thoại',
    legend: '🏯 Huyền thoại Á Đông',
    bleach: '🌙 Bleach',
    opm:    '👊 One Punch Man',
    mha:    '⚡ My Hero Academia',
    jojo:   '⭐ JoJo',
    edgerun: '🌃 Cyberpunk: Edgerunners',
    solo:   '🗡️ Solo Leveling',
    csm:    '🪚 Chainsaw Man',
  };
  // Chiêu đặc biệt của trang phục cosplay (phím E). cd: giây. eff (ms): slow, freeze, stun, weak, bleed
  // kind: beam (gồng rồi phóng luồng) · dash (lướt chém) · nova (nổ quanh người) · cone (quét phía trước)
  //       orb (phóng đạn đặc biệt) · strikes (sét đánh các địch gần) · buff (biến hình)
  const SPECIALS = {
    // rush: lao / nhảy vào một mục tiêu; sát thương = mult × sát thương vũ khí đang cầm (đã tính chỉ số ⚔️ Tấn công). r: chiêu thứ hai (phím R)
    anhdat:       { name: 'Thiết quyền',           icon: '🥊', kind: 'rush', cd: 10, c: '#ff7a2a', range: 18, time: 300, mult: 10, knock: 26, desc: 'Lao thẳng tới mục tiêu và tung một cú đấm cực đau: sát thương gấp 10 lần đòn đánh hiện tại.',
                    r: { name: 'Giáng long cước',  icon: '🦶', kind: 'rush', cd: 14, c: '#ffd23a', range: 18, time: 650, mult: 5, knock: 18, leap: 5, r: 2.8, desc: 'Nhảy vọt tới mục tiêu và đạp mạnh xuống: sát thương gấp 5 lần đòn đánh hiện tại, kẻ đứng gần cũng bị trúng lan.' } },
    anhhue:       { name: 'Cạn ly',                icon: '🍺', kind: 'buff', cd: 20, c: '#ffc63a', dur: 8, atk: 0.5, def: 0.2, spd: 0.1, scale: 1, healPct: 1, pose: ['drink', 1.3], label: '🍺 Hăng bia', desc: 'Uống cạn ly bia: hồi đầy 100% máu; 8 giây +50% sát thương, giảm 20% sát thương nhận, chạy nhanh hơn 10%.' },
    anhtien:      { name: 'Bình rượu nổ',          icon: '🍶', kind: 'orb',  cd: 11, c: '#ff7a1a', speed: 19, life: 2.3, grav: 14, lob: 5, size: 1.1, shape: 'bottle', aoe: 4.2, dmg: 45, knock: 28, desc: 'Ném bình rượu bay vòng cung, vỡ ra nổ lửa rộng 4,2 m, hất văng mục tiêu ra xa.',
      r: { name: 'Chan đê!', icon: '📢', kind: 'nova', cd: 16, c: '#ff4a3a', delay: 320, r: 8, dmg: 10, knock: 5, eff: { stun: 2000 }, mobStun: 1, pose: ['scream', 1.15], shout: 'CHAN ĐÊ!!!', desc: 'Hét "Chan đê!" vang dội: mọi kẻ địch trong 8 m bị choáng 2 giây (boss choáng 1 giây).' } },
    anhquoc:      { name: 'Ném tạ',                icon: '🏋️', kind: 'orb',  cd: 12, c: '#ffa23a', speed: 18, life: 2.4, grav: 14, lob: 5, size: 1.25, shape: 'dumbbell', aoe: 3.8, dmg: 48, knock: 19, eff: { stun: 900 }, desc: 'Ném quả tạ nặng bay vòng cung, nổ rộng 3,8 m, hất văng và gây choáng.' },
    // jump: bật nhảy lên trước khi ra đòn (vận tốc), at: ms từ lúc bấm tới lúc phóng đạn
    anhhoang:     { name: 'Đập cầu sấm sét',       icon: '🏸', kind: 'orb',  cd: 10, c: '#c8e632', speed: 46, life: 0.75, size: 1, shape: 'shuttle', aoe: 2.4, dmg: 50, knock: 22, eff: { stun: 800 }, jump: 9, at: 330, pose: ['smashjump', 0.75], desc: 'Bật nhảy thật cao rồi đập quả cầu lông cắm thẳng vào mục tiêu: nổ rộng 2,4 m, hất văng và gây choáng.',
      r: { name: 'Ném vợt', icon: '🎾', kind: 'orb', cd: 12, c: '#7ad8ff', speed: 25, life: 1.2, size: 1, shape: 'racket', pierce: 1, dmg: 40, knock: 10, eff: { slow: 2000 }, pose: ['throw', 0.5], desc: 'Ném cây vợt Yonex xoay tít bay thẳng 30 m, xuyên qua mọi kẻ địch và làm chậm 2 giây.' } },
    scout:        { name: 'Bộ cơ động bay vút',    icon: '🪝', kind: 'odmfly', cd: 12, c: '#0b0a0f', ui: '#c9c6d6', charges: 5, up: 15.5, fwd: 14, dash: 0.5, cap: 6, desc: 'Phóng móc bộ cơ động lập thể bay vút lên và lao theo hướng nhìn (mỗi lần đu xa khoảng 7 m; độ cao tối đa 6 m, đu liên tiếp cũng không vượt quá 6 m). Dùng được 5 lần (kể cả khi đang trên không) rồi mới hồi chiêu.' },
    bladecaptain: { name: 'Bộ cơ động bay vút',    icon: '🪝', kind: 'odmfly', cd: 12, c: '#0b0a0f', ui: '#c9c6d6', charges: 5, up: 15.5, fwd: 14, dash: 0.5, cap: 6, desc: 'Phóng móc bộ cơ động lập thể bay vút lên và lao theo hướng nhìn (mỗi lần đu xa khoảng 7 m; độ cao tối đa 6 m, đu liên tiếp cũng không vượt quá 6 m). Dùng được 5 lần (kể cả khi đang trên không) rồi mới hồi chiêu.' },
    orangegi:     { name: 'Sóng khí công',         icon: '🔵', kind: 'beam', cd: 14, c: '#5ad8ff', charge: 700, len: 30, w: 1.3, dmg: 48, knock: 14, desc: 'Gồng khí rồi phóng luồng sóng xanh dài 30 m.' },
    prince:       { name: 'Pháo Galick',           icon: '🟣', kind: 'beam', cd: 13, c: '#b45aff', charge: 650, len: 38, w: 1.9, dmg: 72, knock: 26, ki: 1, desc: 'Gồng khí tím rồi bắn Pháo Galick: luồng chưởng dài 38 m, hất văng cực mạnh.' },
    strawhat:     { name: 'Đấm cao su liên hoàn',  icon: '👊', kind: 'cone', cd: 11, c: '#ff9a7a', delay: 150, len: 8, arc: 50, dmg: 12, knock: 4, hits: 5, every: 120, desc: 'Cánh tay co giãn đấm 5 phát liên tiếp, tầm 8 m.' },
    threeblade:   { name: 'Tam kiếm cuồng phong',  icon: '🌿', kind: 'orb',  cd: 12, c: '#7affb0', speed: 26, life: 0.9, size: 1, shape: 'slash', pierce: 1, count: 3, spread: 0.24, dmg: 24, knock: 9, desc: 'Phóng 3 luồng kiếm khí xuyên qua kẻ địch.' },
    cook:         { name: 'Cước hoả diệm',         icon: '🦵', kind: 'dash', cd: 11, c: '#ff7a1a', len: 10, w: 1.6, dmg: 38, knock: 16, eff: { bleed: 3000 }, desc: 'Cú đá rực lửa lao 10 m, hất văng và gây bỏng.' },
    foxninja:     { name: 'Cầu xoáy lốc',          icon: '🔵', kind: 'dash', cd: 13, c: '#7ac8ff', len: 9, w: 1.2, dmg: 16, knock: 4, endR: 3.6, endDmg: 34, endKnock: 20, desc: 'Lao tới ấn cầu xoáy, nổ ở điểm đến và hất văng.' },
    avenger:      { name: 'Lôi kiếm xuyên tâm',    icon: '⚡', kind: 'dash', cd: 13, c: '#9a8aff', len: 13, w: 1.1, dmg: 40, knock: 6, eff: { stun: 900 }, desc: 'Lướt 13 m mang điện, làm choáng kẻ trúng đòn.' },
    crowcloak:    { name: 'Hắc hoả',               icon: '🖤', kind: 'orb',  cd: 14, c: '#4a1060', speed: 26, life: 1.8, size: 1.1, aoe: 3.4, dmg: 28, knock: 6, eff: { bleed: 7000 }, desc: 'Ngọn lửa đen nổ lan, thiêu đốt 7 giây.' },
    thunder:      { name: 'Điện Phích Xung', icon: '⚡', kind: 'dash', trail: 1, cd: 12, c: '#ffe84a', charge: 220, len: 22, w: 1.3, dmg: 58, knock: 6, eff: { stun: 1000, slow: 2000 }, desc: 'Thủ thế rồi lướt thẳng cực nhanh 22 m xuyên qua mục tiêu, để lại VỆT SÉT gây sát thương lớn và làm choáng / giật tê kẻ trúng đòn.' },
    soundpillar:  { name: 'Nhất Trọng: Tốc Hành Chấn Âm', icon: '🥁', kind: 'dash', recast: 2, gap: 650, cd: 12, c: '#c24aff', len: 8, w: 1.7, dmg: 28, knock: 5, stagger: 1000, eff: { stun: 250 }, desc: 'Lướt chém 8 m bằng song đao nối xích, tạo SÓNG ÂM đẩy lùi nhẹ và làm mất nhịp đòn đánh của kẻ trúng đòn (không đánh thường được 1 giây). Dùng liền 2 lần rồi mới hồi chiêu.' },
    // blink: dịch chuyển ra sau lưng mục tiêu (không lao) · min: sát thương tối thiểu (tay không vẫn đau) · eff.silence: câm lặng (không dùng được chiêu)
    toji:         { name: 'Ám sát sau lưng',        icon: '🗡️', kind: 'rush', blink: 1, cd: 10, c: '#7affc8', range: 22, time: 170, mult: 3, min: 60, knock: 2, god: 3000, eff: { silence: 5000, root: 5000 }, desc: 'Dịch chuyển ra ngay sau lưng mục tiêu trong 22 m và chém một nhát gấp 3 lần đòn vũ khí đang cầm (tối thiểu 60). Mục tiêu bị CÂM LẶNG và ĐỨNG IM 5 giây: không di chuyển, không dùng được chiêu nhân vật, kỹ năng thần thoại hay biến hình (boss 2,5 giây). Toji miễn nhiễm mọi sát thương trong 3 giây.' },
    // ghost: xuyên tường, vật cản, bay hết bản đồ · hitR: bán kính trúng đòn · at: ms gồng trước khi bắn
    satoru:       { name: 'Hư thức: Tử',           icon: '🟣', kind: 'orb', cd: 6, c: '#a04aff', at: 1100, speed: 30, life: 5.6, size: 13, hitR: 6.8, shape: 'hollow', pierce: 1, ghost: 1, dmg: 234, knock: 30, pose: ['kame', 1.5],
                    desc: 'Hợp nhất cầu xanh "Lam" và cầu đỏ "Hách" thành khối cầu tím khổng lồ, bắn thẳng XUYÊN TOÀN BẢN ĐỒ (xuyên tường, vật cản, mọi kẻ địch): ai bị quét trúng nhận sát thương cực lớn và bị hất văng.' },
  };
  // Chiêu thứ hai (phím R) cho Anh em và các bộ cosplay anime (trang phục thường không có)
  const SECOND = {
    anhhue:       { name: 'Một trăm phần trăm!',   icon: '🍻', kind: 'cone', cd: 14, c: '#ffd84a', delay: 250, len: 7, arc: 90, dmg: 30, knock: 12, eff: { slow: 2500, weak: 3000 }, desc: 'Hắt cả cốc bia về phía trước 7 m: kẻ trúng say khướt, chậm chạp và yếu đi.' },
    anhquoc:      { name: 'Dậm tạ địa chấn',       icon: '🏋️', kind: 'nova', cd: 15, c: '#ffa23a', delay: 450, r: 6.5, dmg: 36, knock: 16, eff: { stun: 1000 }, desc: 'Nện quả tạ xuống đất: nổ rộng 6,5 m quanh mình, hất văng và gây choáng.' },
    bladecaptain: { name: 'Lốc xoáy Ackerman',     icon: '🌪️', kind: 'dash', cd: 5, c: '#0b0a0f', ui: '#c9c6d6', len: 30, w: 2.4, rad: 3.8, dmg: 18.9, knock: 1, hits: 20, spin: 20, time: 2000, pose: ['odmspin', 2.05], desc: 'Xoay song kiếm 20 vòng (gấp đôi trước), vừa chém vừa di chuyển theo hướng bạn điều khiển (WASD), chém 20 nhát quanh người trong 2 giây gây sát thương cực mạnh.' },
    orangegi:     { name: 'Quả cầu nguyên khí',    icon: '🌕', kind: 'orb', cd: 22, c: '#9ae8ff', speed: 14, life: 2.6, grav: 6, lob: 6, size: 2.2, aoe: 6.5, dmg: 70, knock: 20, desc: 'Gom năng lượng thành quả cầu khổng lồ, nổ cực rộng 6,5 m.' },
    prince:       { name: 'Final Flash',           icon: '💛', kind: 'beam', cd: 24, c: '#fff27a', charge: 1300, len: 50, w: 3.4, dmg: 115, knock: 34, ki: 2, desc: 'Dang hai tay gồng 1,3 giây rồi phóng luồng chưởng vàng khổng lồ dài 50 m, rộng gần 7 m – chiêu mạnh nhất của Hoàng tử.' },
    strawhat:     { name: 'Búa cao su khổng lồ',   icon: '🔨', kind: 'cone', fx: 'giantfist', pose: ['smash', 0.9], cd: 13, c: '#ff9a7a', delay: 520, len: 7, arc: 60, dmg: 50, knock: 10, eff: { stun: 700 }, desc: 'Vươn cánh tay phình to khổng lồ lên trời rồi giáng thẳng xuống trước mặt, đập nát mặt đất và làm choáng.' },
    threeblade:   { name: 'Tam thiên thế giới',    icon: '🌀', kind: 'dash', cd: 15, c: '#7affb0', charge: 300, len: 14, w: 1.6, dmg: 50, knock: 10, eff: { bleed: 3000 }, desc: 'Xoay ba thanh kiếm rồi lướt 14 m, chém chảy máu.' },
    cook:         { name: 'Cước xoáy quỷ lửa',     icon: '🔥', kind: 'nova', cd: 14, c: '#ff7a1a', delay: 200, r: 4.5, dmg: 15, knock: 6, hits: 3, every: 160, eff: { bleed: 3000 }, desc: 'Chân rực lửa xoáy 3 vòng quanh người, gây bỏng.' },
    foxninja:     { name: 'Phong độn: Rasen shuriken', icon: '🌪️', kind: 'orb', cd: 16, c: '#bfe8ff', speed: 24, life: 1.6, size: 1.4, shape: 'disc', aoe: 4.5, dmg: 46, knock: 14, desc: 'Ném phi tiêu gió xoắn ốc, nổ lốc rộng 4,5 m.' },
    avenger:      { name: 'Hoả cầu hào hoả',       icon: '🔥', kind: 'orb', cd: 13, c: '#ff6a1a', speed: 24, life: 1.5, size: 1.6, aoe: 4, dmg: 40, knock: 10, eff: { bleed: 4000 }, desc: 'Phun quả cầu lửa lớn, nổ rộng 4 m và gây bỏng.' },
    crowcloak:    { name: 'Nguyệt độc',            icon: '👁️', kind: 'cone', cd: 18, c: '#c81e28', delay: 400, len: 9, arc: 40, dmg: 20, knock: 2, eff: { stun: 2000 }, mobStun: 1, desc: 'Ảo thuật mắt đỏ: kẻ nhìn trúng trong 9 m phía trước bị choáng 2 giây.' },
    thunder:      { name: 'Lôi Cầu Giới', icon: '🌩️', kind: 'murad', cd: 14, c: '#ffe84a', rad: 9, n: 7, every: 140, dmg: 24, knock: 2, eff: { stun: 300 }, haste: { spd: 0.35, asp: 1.5, dur: 4 }, desc: 'Vẽ vùng sét bán kính 9 m rồi hoá tia chớp (không thể bị chọn làm mục tiêu): chớp chém qua lại 7 nhát giữa các kẻ địch trong vùng, cuối cùng trở về đúng chỗ cũ. Sau đó +35% tốc chạy, +50% tốc đánh trong 4 giây.' },
    soundpillar:  { name: 'Tứ Trọng: Hưởng Trảm Liên Hoàn', icon: '🎶', kind: 'nova', fx: 'beat', pose: ['slash', 0.25], cd: 14, c: '#ff4aa8', delay: 150, r: 5, rad: 5, dmg: 9, knock: 0.6, hits: 25, every: 70, beat: 1, desc: 'Vung song đao chém dồn dập 25 NHÁT quanh thân (5 m) trong 1,8 giây. Chém trúng địch tăng dần tốc độ đánh (tối đa 60%, 6 giây) và làm nhát kết thúc mạnh hơn, tối đa gấp đôi.' },
    // frenzy: lướt tới rồi chém liên hoàn N nhát quanh điểm đến (bán kính frR, cách nhau every ms)
    toji:         { name: 'Cuồng loạn',            icon: '⚔️', kind: 'dash', cd: 12, c: '#b07aff', len: 12, w: 1.4, dmg: 22, knock: 2, frenzy: 10, frR: 3.4, every: 100, pose: ['thrust', 0.3],
                    desc: 'Lao vút 12 m tới kẻ địch rồi chém điên cuồng liên hoàn 10 nhát quanh điểm đến (rộng 3,4 m): mỗi nhát gây sát thương lớn, kẻ trúng bị dồn ép không kịp thoát.' },
    // sure: tất trúng – không đỡ được · full: boss cũng bị khoá đủ thời gian
    satoru:       { name: 'Vô lượng không xứ',     icon: '🌌', kind: 'nova', cd: 30, c: '#bfe8ff', delay: 600, r: 10, dmg: 20, knock: 0, eff: { stun: 7000 }, mobStun: 1, sure: 1, full: 1, pose: ['kame', 1.1],
                    desc: 'Bành trướng lãnh địa: vòm vô tận trùm 10 m quanh Gojo. MỌI đối tượng bên trong (người chơi, quái, cả boss) bị nhồi thông tin vô hạn – ĐỨNG YÊN hoàn toàn 7 giây, không né, không đỡ được.' },
  };
  // bán kính chiêu lưu ở K.rad (K.r của chiêu phím 3 là chiêu thứ hai – phím 4)
  const radOf = (K) => { if (K && typeof K.r === 'number') K.rad = K.r; };
  for (const k in SPECIALS) { radOf(SPECIALS[k]); radOf(SPECIALS[k].r); }
  for (const k in SECOND) { radOf(SECOND[k]); SPECIALS[k].r = SECOND[k]; }
  // Nâng cấp chiêu thức theo nguyên tác: [chiêu phím 3, chiêu phím 4] – ghi đè thông số (và mô tả)
  const UPGRADE = {
    anhdat:       [{ mult: 12, knock: 30, desc: 'Lao thẳng tới mục tiêu và tung một cú đấm cực đau: sát thương gấp 12 lần đòn đánh hiện tại.' },
                   { mult: 6, rad: 3.5, desc: 'Nhảy vọt tới mục tiêu và đạp mạnh xuống: sát thương gấp 6 lần đòn đánh hiện tại, kẻ đứng trong 3,5 m cũng bị trúng lan.' }],
    anhhue:       [{ dur: 10, atk: 0.6, desc: 'Uống cạn ly bia: hồi đầy 100% máu; 10 giây +60% sát thương, giảm 20% sát thương nhận, chạy nhanh hơn 10%.' },
                   { len: 8.5, arc: 100, dmg: 38, desc: 'Hắt cả cốc bia về phía trước 8,5 m: kẻ trúng say khướt, chậm chạp và yếu đi.' }],
    anhtien:      [{ aoe: 5, dmg: 55, desc: 'Ném bình rượu bay vòng cung, vỡ ra nổ lửa rộng 5 m, hất văng mục tiêu ra xa.' },
                   { rad: 9, eff: { stun: 2500 }, desc: 'Hét "Chan đê!" vang dội: mọi kẻ địch trong 9 m bị choáng 2,5 giây (boss choáng 1,25 giây).' }],
    anhquoc:      [{ aoe: 4.5, dmg: 58, eff: { stun: 1200 }, desc: 'Ném quả tạ nặng bay vòng cung, nổ rộng 4,5 m, hất văng và gây choáng 1,2 giây.' },
                   { rad: 7.5, dmg: 44, eff: { stun: 1300 }, desc: 'Nện quả tạ xuống đất: nổ rộng 7,5 m quanh mình, hất văng và gây choáng 1,3 giây.' }],
    anhhoang:     [{ aoe: 3, dmg: 62, desc: 'Bật nhảy thật cao rồi đập quả cầu lông cắm thẳng vào mục tiêu: nổ rộng 3 m, hất văng và gây choáng.' },
                   { dmg: 50, eff: { slow: 2500 }, desc: 'Ném cây vợt Yonex xoay tít bay thẳng 30 m, xuyên qua mọi kẻ địch và làm chậm 2,5 giây.' }],
    // ---- Võ sĩ khí công: chưởng to, dài, lực hất cực mạnh (ki: luồng chưởng hoành tráng hơn)
    orangegi:     [{ name: 'Kamehameha', charge: 150, hold: 3, len: 40, w: 2.0, wMax: 3.2, dmg: 50, dmgMax: 180, knock: 28, knockMax: 38, ki: 1, pose: ['kamefire', 0.9], // giữ phím tụ lực (tối đa hold giây): sát thương, độ to, lực hất tăng từ dmg/w/knock tới dmgMax/wMax/knockMax
                     desc: 'GIỮ phím để đứng tấn, thu hai tay bên hông phải tụ khí (tối đa 3 giây), THẢ ra để đẩy hai tay phóng Kamehameha dài 40 m. Tụ càng lâu chưởng càng to, sát thương càng lớn (tới 2,4 lần) và hất càng mạnh.' },
                   { size: 3, aoe: 9, dmg: 110, knock: 32, desc: 'Gom năng lượng vạn vật thành quả cầu nguyên khí khổng lồ, nổ cực rộng 9 m.' }],
    // ---- Hải tặc
    strawhat:     [{ hits: 9, every: 85, dmg: 20, len: 10, desc: 'Gatling: cánh tay co giãn đấm 9 phát liên tiếp, tầm 10 m.' },
                   { dmg: 88, knock: 14, len: 8.5, arc: 65, desc: 'Búa cao su khổng lồ: cánh tay phình to giáng thẳng từ trên xuống tầm 8,5 m, đập nát mặt đất và làm choáng 0,7 giây.' }],
    // Kiếm sĩ tam đao: lướt chém trúng mọi kẻ trên đường lướt · dịch chuyển tới chém 5 nhát
    threeblade:   [{ name: 'Sư tử ca ca', icon: '🦁', kind: 'dash', charge: 250, len: 17, w: 1.9, dmg: 92, knock: 12, eff: { bleed: 3000 }, cd: 10,
                     desc: 'Tra kiếm thủ thế rồi lướt 17 m: MỌI kẻ địch trên đường lướt nhận sát thương cực lớn và chảy máu.' },
                   { name: 'Cửu kiếm Ashura', icon: '👹', kind: 'rush', blink: 1, cd: 14, range: 18, time: 150, hits: 5, every: 150, mult: 2.4, min: 26, knock: 3, eff: null,
                     desc: 'Dịch chuyển tới sát mục tiêu trong 18 m rồi chém liền 5 nhát (mỗi nhát gấp 2,4 lần đòn vũ khí đang cầm, tối thiểu 26).' }],
    cook:         [{ dmg: 66, knock: 24, len: 13, desc: 'Cú đá rực lửa lao 13 m, hất văng và gây bỏng.' }, { hits: 5, dmg: 22, rad: 5, desc: 'Chân rực lửa xoáy 5 vòng quanh người 5 m, gây bỏng.' }],
    // ---- Nhẫn giả
    foxninja:     [{ endR: 4.4, endDmg: 46, endKnock: 24 }, { aoe: 6, dmg: 58, size: 1.8, desc: 'Ném phi tiêu gió xoắn ốc, nổ lốc rộng 6 m.' }],
    avenger:      [{ dmg: 50, eff: { stun: 1200 }, desc: 'Chidori: lướt 13 m mang điện, làm choáng 1,2 giây.' }, { dmg: 50, aoe: 4.8, size: 2, desc: 'Phun quả cầu lửa lớn, nổ rộng 4,8 m và gây bỏng.' }],
    crowcloak:    [{ dmg: 34, eff: { bleed: 9000 }, desc: 'Ngọn lửa đen nổ lan, thiêu đốt 9 giây.' }, { eff: { stun: 2500 }, desc: 'Ảo thuật mắt đỏ: kẻ nhìn trúng trong 9 m phía trước bị choáng 2,5 giây.' }],
    // ---- Diệt quỷ
  };
  for (const k in UPGRADE) UPGRADE[k].forEach((u, i) => { const K = i ? SPECIALS[k].r : SPECIALS[k]; if (K && u) Object.assign(K, u); });
  // ---- Diệt quỷ (phím C)
  SPECIALS.thunder.kc = { name: 'Thần Tốc: Lôi Cước', icon: '⚡', kind: 'thunderlegs', cd: 16, c: '#ffe84a', c2: '#ffffff', ui: '#ffe84a', dur: 4, spd: 0.8, atk: 0.95 /* (1 + 50%) × 1,3 */, len: 5.5, arc: 130, dmg: 72, knock: 12, slowAfter: 2, slowK: 0.8,
    desc: 'Dồn toàn bộ sức mạnh vào đôi chân: tăng 80% tốc độ di chuyển trong 4 giây, đòn đánh thường hoá thành nhát chém sấm sét +95% sát thương. Kết thúc bằng một nhát chém sấm sét 234% công kích; sau đó bị chậm 20% trong 2 giây.' };
  SPECIALS.thunder.z = { name: 'Hỏa Lôi Thần', icon: '🐉', kind: 'flamethunder', cd: 20, c: '#ffc21a', c2: '#ff6a1a', ui: '#ffc21a', charge: 900, len: 36, time: 220, w: 2.0, dmg: 160, knock: 10, stun: 2000, boomW: 3.6, bdmg: 110, bknock: 12, boomAt: 450, say: 'Thất thức: Hỏa Lôi Thần!',
    desc: 'Chiêu cuối: Zenitsu cúi thấp người, ánh sáng vàng bao phủ thanh kiếm, một con RỒNG SẤM SÉT hiện ra phía sau. Lao cực nhanh xuyên chiến trường 36 m (bất khả xâm phạm), chém mọi kẻ địch trên đường – choáng 2 giây; ngay sau đó VỤ NỔ ĐIỆN dọc đường lao gây thêm sát thương trong phạm vi.' };
  SPECIALS.soundpillar.kc = { name: 'Ẩn Thân', icon: '👤', kind: 'stealth', cd: 16, c: '#b48ae0', ui: '#c8a0f0', dur: 5,
    desc: 'Nhẫn giả Âm trụ tan vào làn khói, ẨN THÂN trong 5 giây: kẻ địch, quái và boss không nhìn thấy. Ra đòn hoặc dùng chiêu sẽ lộ diện.' };
  // ---- Eren (Titan Lôi Đình): C và Z chỉ dùng được khi đã hoá Titan (phím E)
  SPECIALS.scout.r = { name: 'Titan Lôi Đình', icon: '🗿', kind: 'buff', titan: 1, cd: 30, c: '#ffd23a', ui: '#ffd23a', dur: 15, atk: 1.0, def: 0.5, spd: 0.3, scale: 4.6, healPct: 0.3, cc: 1, morph: 'erentitan', bolt: 1, burst: { r: 10, dmg: 70, knock: 26 }, hitR: 2.4, hitH: 8, label: '🗿 Titan Lôi Đình', pose: ['raise', 1.0],
    desc: 'Tia sét vàng giáng xuống khi Eren giải phóng năng lượng và hoá thành Titan Lôi Đình 15 giây (khổng lồ cơ bắp trần lộ thớ, tóc đen rối, mắt xanh lục rực sáng, nhe trọn hai hàm răng): +100% sát thương, giảm 50% sát thương nhận, hồi 30% máu, miễn nhiễm khống chế, nổ choáng xung quanh. Mở khoá chiêu C và Z (không dùng được bộ cơ động khi là Titan). Bấm E lần nữa khi đang là Titan: Eren chui ra khỏi gáy Titan.' };
  SPECIALS.scout.kc = { name: 'Quyền Tiến Công', icon: '👊', kind: 'titanpunch', needTitan: 1, cd: 7, c: '#ffb060', ui: '#ffb060', delay: 700, len: 14, arc: 70, dmg: 130, knock: 30, eff: { stun: 1200 }, mobStun: 1, roar: 'UOOOOOOOH!',
    desc: 'CHỈ dùng khi đang là Titan. Dồn toàn bộ trọng lượng cơ thể vào một cú đấm thẳng (hoặc móc hàm) cực mạnh kèm tiếng gầm sấm của Titan Lôi Đình: sát thương khổng lồ, hất văng và làm choáng 1,2 giây.' };
  // 4 khổng lồ cổ đại do Z của Eren gọi ra (thiết kế riêng của game). hp / dmg: hệ số nhân thêm trên K.mini
  const GIANTS = {
    stone: { name: 'Thạch Vệ', icon: '🪨', look: 'giantstone', c: '#4ae0d0', scale: 3.6, hp: 1.4, dmg: 0.9, atkMs: 1700, hitMs: 520, cfg: { speed: 6.2, stop: 3.0, melee: { dmg: 32, range: 4.4, arc: 150, knock: 16 } } },
    tree: { name: 'Mộc Lão', icon: '🌳', look: 'gianttree', c: '#ffc04a', scale: 3.9, hp: 1.0, dmg: 1.0, atkMs: 1500, hitMs: 520, cfg: { speed: 7.2, stop: 3.4, melee: { dmg: 32, range: 5.0, arc: 160, knock: 12 } } },
    magma: { name: 'Dung Chúa', icon: '🌋', look: 'giantmagma', c: '#ff7a1a', scale: 4.7, hp: 1.1, dmg: 1.4, atkMs: 2000, hitMs: 620, cfg: { speed: 5.4, stop: 3.8, melee: { dmg: 32, range: 5.6, arc: 140, knock: 20 } } },
    ice: { name: 'Băng Nha', icon: '❄️', look: 'giantice', c: '#8ae0ff', scale: 2.8, hp: 0.5, dmg: 0.7, atkMs: 950, hitMs: 340, cfg: { speed: 10.5, stop: 2.4, melee: { dmg: 32, range: 3.8, arc: 130, knock: 8 } } },
  };
  // Eren phím Z: The Rumbling – 10 Titan Đại Hình trồi lên thành hàng ngang rồi sải bước tiến thẳng về phía trước (heroes.js z.rumbling)
  SPECIALS.scout.z = { name: 'The Rumbling', icon: '👣', kind: 'rumbling', cd: 20, c: '#ff7a3a', c2: '#f2d0b8', delay: 700, rise: 700, march: 4500, len: 44, back: 3,
    lanes: [-20.25, -15.75, -11.25, -6.75, -2.25, 2.25, 6.75, 11.25, 15.75, 20.25], deep: [6, 0, 6, 0, 6, 0, 6, 0, 6, 0], w: 3, dmg: 150, knock: 30, up: 900, step: 500, qr: 5, qdmg: 10, H: 13, roar: 'AAAAAAAAH!',
    desc: 'Eren triệu hồi ĐỘI QUÂN 10 TITAN ĐẠI HÌNH cao 13 m: chúng trồi lên giữa cột khói hơi nước thành hai hàng so le rộng gần 47 m rồi sải bước tiến thẳng về phía trước 44 m, giẫm nát mọi kẻ địch trên đường (sát thương cực lớn, hất tung). Mỗi bước chân tạo chấn động làm khựng kẻ địch xung quanh. Dùng được cả lúc là người lẫn lúc là Titan.' };
  // icon chiêu thức theo nguyên tác: [phím 3, phím 4]
  const SKILL_ICON = {
    scout: ['🪝', '🗿'],
    orangegi: ['🔵', '☄️'], prince: ['💛', '🌟'], 
    strawhat: ['👊', '🔨'], threeblade: ['🦁', '👹'], cook: ['🦵', '🔥'],
    foxninja: ['🌀', '🌪️'], avenger: ['⚡', '🤜'], crowcloak: ['🌑', '🌕'],
    thunder: ['⚡', '🌩️'], soundpillar: ['🥁', '🎶'], toji: ['🗡️', '⚔️'], satoru: ['🟣', '♾️'],
  };
  // Goku phím E: Meteor Combination – dịch chuyển ra sau lưng mục tiêu, K.n đòn đấm đá (từ K.at ms, mỗi K.every ms, K.dmg; đòn đầu choáng K.stun ms),
  // tới K.finAt ms: cú đá năng lượng K.fin + hất văng K.knock, sóng năng lượng K.rad m quanh mục tiêu trúng kẻ đứng gần K.fin2. Bất tử K.god ms lúc dịch chuyển, miễn khống chế cả chuỗi
  SPECIALS.orangegi.r = { name: 'Meteor Combination', icon: '☄️', kind: 'meteor', cd: 10, c: '#5ad8ff', c2: '#ffffff', ui: '#7ae0ff', range: 18, back: -0.15, at: 160, n: 10, every: 150, dmg: 9, finAt: 1860, fin: 70, fin2: 40, rad: 3.2, knock: 28, god: 400, stun: 1950, pose: ['dashpunch', 0.2],
    desc: 'DỊCH CHUYỂN TỨC THỜI ra ngay sau lưng kẻ địch gần hướng nhìn trong 18 m, tung chuỗi 10 cú ĐẤM ĐÁ ĐAN XEN tốc độ cực cao (choáng, Goku miễn khống chế trong lúc đánh) rồi kết thúc bằng CÚ ĐÁ NĂNG LƯỢNG hất văng mục tiêu, sóng năng lượng trúng cả kẻ đứng gần 3,2 m. Màu năng lượng theo dạng biến hình. Không có mục tiêu thì không mất lượt.' };
  // Goku phím G: Kaioken – mỗi lần bấm cộng dồn 1 cấp (tối đa x5), mỗi cấp đốt 10% máu tối đa, +20% tấn công, +16% tốc chạy (x5: +80%);
  // không giới hạn thời gian: giữ tới khi bị hạ (server: p.kaio, client: L.kaio / p.kaio)
  SPECIALS.orangegi.g = { name: 'Kaioken', icon: '🔴', kind: 'kaioken', cd: 6, c: '#ff2a2a', max: 5, atk: 0.2, spd: 0.16, hpCost: 0.1, aura: '#ff2a2a',
    desc: 'Bùng hào quang đỏ, mỗi lần bấm cộng dồn thêm 1 cấp Kaioken (tối đa x5): mỗi cấp đốt 10% máu tối đa, +20% tấn công, +16% tốc chạy (đủ 5 cấp: +80% tốc chạy). Không giới hạn thời gian – giữ tới khi bị hạ.' };
  // Vegeta phím Q: Final Flash – dang tay gồng rồi chưởng cực to (màu, độ to, tầm theo dạng biến hình: xem 'beam' ở server.js)
  SPECIALS.prince = { r: SPECIALS.prince.r, name: 'Final Flash', icon: '💛', kind: 'beam', cd: 16, c: '#ffe04a', ui: '#ffe27a', charge: 1500, len: 50, w: 3.4, dmg: 130, knock: 34, ki: 2, pose: ['finalflash', 1.95],
    desc: 'Dang rộng hai tay gồng khí 1,5 giây rồi chắp tay phóng luồng chưởng FINAL FLASH cực to: dài 50 m, rộng gần 7 m, hất văng mọi kẻ địch. Mỗi dạng biến hình (C): chưởng to hơn 35%, dài thêm 5 m và đổi màu theo hào quang.' };
  // Vegeta phím Z: Final Explosion – bay lên gồng hét K.charge ms, tự nổ: mất K.hp máu hiện tại, sát thương K.rad m, mọi kẻ địch loá mắt K.blind ms
  SPECIALS.prince.z = { name: 'Final Explosion', icon: '💥', kind: 'selfburst', cd: 45, c: '#ffd23a', c2: '#ffffff', ui: '#ffe27a', charge: 3000, up: 6, hp: 0.5, rad: 80, dmg: 247, knock: 26, blind: 3000, say: 'HAAAAAAAAA!!!',
    desc: 'Bay lên không trung gồng hét, ánh sáng chói loà toả ra từ cơ thể (miễn khống chế khi gồng). Sau 3 giây Vegeta TỰ PHÁT NỔ: mất 50% máu hiện tại, gây sát thương cực lớn lên mọi kẻ địch trong 80 m và làm chúng LOÁ MẮT 3 giây. Bị hạ khi đang gồng thì không nổ.' };
  // Vegeta phím E: Liên hoàn chưởng – hai tay thay nhau bắn K.n phát chưởng khí bám theo mục tiêu (dùng chung kind 'airpunch' với Akaza, K.aim: khoá mục tiêu)
  SPECIALS.prince.r = { formC: 1, name: 'Liên hoàn chưởng', icon: '🌟', kind: 'airpunch', aim: 1, range: 32, n: 15, every: 100, speed: 34, life: 1.1, shape: 'ki', size: 0.9, aoe: 1.6, dmg: 13, knock: 3, cd: 14, c: '#ffe27a', pose: ['kame', 1.7],
    desc: 'Dang hai tay thay nhau bắn liên tục 15 phát chưởng khí vàng vào kẻ địch gần hướng nhìn nhất trong 32 m (tự bám mục tiêu), mỗi phát nổ nhỏ 1,6 m. Chưởng đổi màu theo dạng biến hình (C).' };
  // ---- Naruto: phím 3 Rasengan – gồng quả cầu xoáy trên tay rồi lướt tới ấn vào đối thủ · phím 4 Phong độn: Rasen shuriken – gồng rồi ném phi tiêu gió khổng lồ
  SPECIALS.foxninja = { name: 'Rasengan', icon: '🌀', kind: 'dash', cd: 12, c: '#5ab8ff', charge: 550, len: 11, stopAt: 1, lock: 18, w: 1.4, dmg: 22, knock: 5, endR: 5, endDmg: 64, endKnock: 30, endFx: 'rasengan', pose: ['rasengan', 0.95],
    desc: 'Gồng quả cầu xoáy Rasengan trên lòng bàn tay rồi LAO THẲNG TỚI KẺ ĐỊCH gần tâm ngắm (tối đa 18 m, bám theo mục tiêu tới lúc lao) và ấn quả cầu vào người nó: nổ xoáy rộng 5 m, hất văng cực mạnh. Không có mục tiêu thì lướt 11 m về phía trước.',
    r: { name: 'Phong độn: Rasen shuriken', icon: '💠', kind: 'orb', cd: 20, c: '#bfeaff', at: 1100, speed: 21, life: 1.9, size: 3.4, hitR: 1.6, shape: 'rasenshuriken', aoe: 8, dmg: 105, knock: 24, eff: { bleed: 4000 }, pose: ['raise', 1.25],
      desc: 'Giơ cao tay gồng 1,1 giây tụ phi tiêu gió khổng lồ rít lên chói tai rồi ném đi: chạm đích bùng thành quả cầu gió rộng 8 m, hàng ngàn lưỡi gió cắt nát mọi thứ (chảy máu 4 giây).' } };
  // ---- Sasuke: phím 3 Chidori – tia sét ríu rít trên tay, lướt đâm xuyên · phím 4 Kirin – rồng sét từ mây giông giáng xuống
  SPECIALS.avenger = { name: 'Chidori', icon: '⚡', kind: 'dash', cd: 12, c: '#8ad8ff', charge: 650, len: 15, w: 1.2, dmg: 60, knock: 9, eff: { stun: 1200 }, chidori: 1, pose: ['chidori', 1.05],
    desc: 'Dồn chakra lôi vào tay phải – tiếng ngàn chim ríu rít – rồi lướt 15 m đâm xuyên mọi kẻ trên đường: sát thương lớn, choáng 1,2 giây.',
    r: { name: 'Susanoo: Phong ấn lôi thủ', icon: '🤜', kind: 'strikes', cd: 20, c: '#a64aff', n: 1, range: 20, r: 4.5, rad: 4.5, delay: 900, dmg: 80, knock: 4, sure: 1, sbreak: 1, eff: { root: 2200, silence: 2200, stun: 400 }, mobStun: 1, susa: 1, pose: ['raise', 1.1],
      desc: 'Triệu hồi cánh tay Susanoo khổng lồ phủ điện tím giáng xuống quanh kẻ địch gần nhất trong 20 m: tạo ẤN PHONG ẤN 4,5 m – kẻ trong ấn bị đứng im và câm lặng 2,2 giây; xung điện XUYÊN PHÒNG NGỰ (không đỡ được, phá khiên và giáp).' } };
  // Thor: phím Q giữ để xoay búa (xoay càng lâu ném càng xa), trúng thì búa bay về và hồi chiêu ngay · E, C, Z: xem bên dưới
  SPECIALS.thor = { name: 'Ném búa Mjölnir', icon: '🔨', kind: 'hammer', cd: 8, c: '#9ad8ff', min: 8, max: 36, speed: 32, w: 1.3, hold: 1.5, dmg: 60, knock: 16, pose: ['throw', 0.6],
    desc: 'Giữ phím xoay búa rồi thả để ném: xoay càng lâu (tối đa 1,5 giây) ném càng xa, từ 8 tới 36 m. Trúng mục tiêu thì búa bay về tay và hồi chiêu ngay.',
    r: { name: 'Thần sấm giáng thế', icon: '🌩️', kind: 'nova', cd: 16, c: '#9ad8ff', delay: 700, rad: 10, dmg: 55, knock: 8, eff: { stun: 800 }, thunder: 1, pose: ['smash', 1.1],
      desc: 'Giơ cao búa triệu hồi sấm sét giáng xuống mọi kẻ địch trong 10 m quanh mình, làm choáng 0,8 giây.' } };
  for (const k in SKILL_ICON) { if (SPECIALS[k]) SPECIALS[k].icon = SKILL_ICON[k][0]; if (SPECIALS[k] && SPECIALS[k].r) SPECIALS[k].r.icon = SKILL_ICON[k][1]; }
  // ---- Zoro phím E: Tam kiếm phái – cởi áo, quấn khăn, ba thanh kiếm (một ngậm miệng), +50% tấn công, đòn đánh thành 3 đường kiếm khí
  // ---- Sanji: Q đá lửa hất mục tiêu lên trời · E cước xoáy, miễn khống chế 5 giây
  SPECIALS.cook = { name: 'Hoả cước thiên không', icon: '🦵', kind: 'rush', cd: 11, c: '#ff7a1a', range: 15, time: 300, mult: 3.6, min: 48, knock: 4, launch: 11, anim: 'risekick', fire: 1, mobStun: 1, eff: { stun: 1700, bleed: 3000 },
    desc: 'Lướt tới trong 15 m, tung cú đá rực lửa hất mục tiêu bay lên cao và choáng 1,7 giây.',
    r: { name: 'Cước xoáy liên hoàn', icon: '🌪️', kind: 'nova', cd: 16, c: '#ff9a2a', delay: 150, rad: 5.4, dmg: 20, knock: 24, hits: 4, every: 170, ccImm: 5000, fire: 1, eff: { bleed: 3000 }, pose: ['spinkick', 0.95],
      desc: 'Xoay vòng đá lửa quanh người, đá văng mọi kẻ trong 5,4 m; Sanji miễn mọi khống chế (choáng, đóng băng, làm chậm, hất văng) trong 5 giây.' } };
  // ---- Sasuke: Q Chidori lướt được 3 lần · E Susanoo hoàn thể
  Object.assign(SPECIALS.avenger, { recast: 3, dmg: 44, desc: 'Chidori: lướt 15 m đâm xuyên, choáng 1,2 giây. Dùng được 3 lần liên tiếp (mỗi lần cách nhau gần 1 giây) rồi mới hồi chiêu.' });
  SPECIALS.avenger.r = { name: 'Susanoo: Hoàn thể', icon: '👺', kind: 'buff', cd: 32, c: '#9a5aff', dur: 14, atk: 0.6, def: 0.6, spd: 0, susanoo: 1, giant: 1, cc: 1, burst: { r: 7, dmg: 40, knock: 22 }, label: '👺 Susanoo', pose: ['scream', 1.1],
    desc: 'Giáp chakra khổng lồ bao bọc trong 14 giây: giảm 60% sát thương nhận, miễn khống chế, +60% tấn công; mỗi đòn đánh là một nhát kiếm Susanoo khổng lồ.' };
  // ---- Itachi: Q Amaterasu · E Phân thân quạ
  SPECIALS.crowcloak = { name: 'Amaterasu', icon: '🖤', kind: 'amaterasu', cd: 15, c: '#14041c', range: 28, ticks: 12, every: 420, rad: 3, dmg: 10, knock: 1, eff: { bleed: 4000 }, mobStun: 0, pose: ['shoot', 0.7],
    desc: 'Mắt đỏ rực: lửa đen bùng lên trên mục tiêu trong 28 m và cháy dữ dội suốt 5 giây, bám theo mục tiêu, thiêu cả kẻ đứng gần.',
    r: { name: 'Phân thân quạ', icon: '🐦', kind: 'crow', cd: 20, c: '#2a2030', dur: 5000, n: 10, pose: ['throw', 0.6],
      desc: 'Tan thành bầy quạ đen: tạo 10 ảo ảnh giống hệt vây quanh đánh lạc hướng kẻ địch, bản thân tàng hình 5 giây – ra đòn vẫn không lộ diện.' } };
  // ---- Thor E: bật lên trời giáng búa, sét đánh khắp 15 m quanh chỗ đáp
  SPECIALS.thor.r = { name: 'Búa sấm giáng thế', icon: '🌩️', kind: 'skyslam', cd: 18, c: '#9ad8ff', time: 850, jump: 8, range: 11, rad: 15, dmg: 78, knock: 20, eff: { stun: 1000 }, mobStun: 1, pose: ['jumpslash', 1.45],
    desc: 'Bật vút lên trời rồi giáng búa xuống phía trước: đòn cực mạnh kèm sét đánh khắp 15 m quanh chỗ đáp, làm choáng 1 giây.' };
  // ---- Akaza: Phá hoại sát
  SPECIALS.akaza = { name: 'Phá hoại sát: Không thức', icon: '💨', kind: 'airpunch', cd: 10, c: '#7ac8ff', n: 15, every: 90, speed: 38, life: 0.8, dmg: 18.2, knock: 6,
    desc: 'Đấm vào khoảng không: 15 luồng quyền áp liên tiếp bay xa 30 m.',
    r: { name: 'Chung thức: Thanh ngân loạn tàn quang', icon: '🎆', kind: 'nova', cd: 24, c: '#8ab8ff', delay: 600, rad: 11, dmg: 15, knock: 5, hits: 9, every: 130, flurry: 1, pose: ['scream', 1.9],
      desc: 'Tuyệt kỹ: trăm cú đấm bùng nổ thành pháo hoa xanh khắp 11 m quanh mình, đánh 9 đợt liên tiếp.' },
    z: { name: 'Thuật thức triển khai: La châm', icon: '❄️', kind: 'buff', cd: 26, c: '#9ae0ff', dur: 12, atk: 1, def: 1 / 3 /* +50% phòng ngự */, spd: 0.3, compass: 1, label: '❄️ La châm',
      desc: 'Trải la bàn tuyết dưới chân trong 12 giây: +100% sát thương, +50% phòng ngự (chỉ nhận 2/3 sát thương), +30% tốc chạy.' } };
  SPECIALS.akaza.kc = { name: 'Phá hoại sát: Cước thức', icon: '🦶', kind: 'dashkick', cd: 12, charges: 3, gap: 800, c: '#7ac8ff', c2: '#ffffff', ui: '#7ac8ff', wind: 300, len: 12, time: 240, w: 1.8, dmg: 100, knock: 36, stun: 300,
    desc: 'Hạ thấp người LẤY ĐÀ 0,3 giây rồi lướt vút tới 12 m (tự bám kẻ địch gần hướng nhìn, dừng ngay trước nó), tung cú đá cực mạnh ĐÁ VĂNG mục tiêu và mọi kẻ trên đường, gây sát thương lớn. Dùng liên tiếp 3 lần rồi mới hồi chiêu 12 giây.' };
  // ---- Goku: phím Z chỉ mở khi đang ở dạng Bản năng vô cực
  SPECIALS.orangegi.z = { name: 'Bản năng vô cực', icon: '🌌', kind: 'buff', cd: 28, c: '#e4f0ff', dur: 8, atk: 0.2, def: 0, spd: 0.35, dodgeAll: 1, cc: 1, needForm: 'Bản năng vô cực', label: '🌌 Bản năng vô cực',
    desc: 'Chỉ dùng được ở dạng Bản năng vô cực (bấm C tới dạng cuối). 8 giây cơ thể tự né mọi đòn, miễn khống chế, di chuyển để lại dư ảnh phía sau.' };
  // ---- Sylas: Q quất xích · E lướt rồi bấm lại để phóng xích đu tới · C Đồ vương · Z cướp chiêu E của đối thủ
  SPECIALS.sylas = { name: 'Quất xích', icon: '⛓️', kind: 'chainslam', cd: 8, c: '#6ad8ff', delay: 300, len: 9, wide: 1.3, dmg: 34, endR: 3.8, endDmg: 46, knock: 6, eff: { slow: 2000 }, pose: ['smash', 0.8],
    desc: 'Giơ hai xích đập xuống phía trước 9 m rồi nổ năng lượng ở đầu xích, làm chậm 2 giây.',
    r: { name: 'Đào tẩu / Bắt cóc', icon: '🪝', kind: 'chaindash', cd: 11, c: '#8ae4ff', dash: 3.5, window: 3.5, len: 22, w: 1.3, speed: 46, dmg: 40, knock: 2, eff: { stun: 900 }, mobStun: 1, pose: ['dashslash', 0.35],
      desc: 'Lướt một đoạn ngắn 3,5 m; trong 3,5 giây bấm lại để phóng xích xa 22 m, trúng ai thì đu thẳng tới người đó và làm choáng 0,9 giây.' },
    w: { name: 'Đồ vương', icon: '👑', cd: 10, c: '#4ac8ff', range: 10, time: 300, dmg: 90, healMissing: 0.35, healBase: 0.04,
      desc: 'Lao vào mục tiêu trong 10 m giáng một đòn; hồi 4% máu tối đa cộng 35% lượng máu đã mất.' },
    t: { name: 'Cướp chiêu', icon: '🫳', cd: 20, c: '#c88aff', range: 22,
      desc: 'Giật chiêu E của người chơi đối diện trong 22 m, bấm Z lần nữa để tung chiêu đó (dùng 1 lần rồi hồi chiêu).' } };
  // ---- Anh Độ Mixi: Q chày giáng · E ném khô gà / bã mía · C gọi điện làm choáng · Z gọi 5 anh em
  SPECIALS.bladecaptain.kc = { name: 'Dòng máu Ackerman', icon: '🩸', kind: 'ackerman', cd: 24, c: '#0b0a0f', ui: '#ff4040', dur: 10, atk: 1, spd: 0.2,
    desc: 'Thức tỉnh dòng máu Ackerman 10 giây: +100% tấn công, +20% tốc độ di chuyển, chạy để lại dư ảnh, tia sét đen quấn quanh người, đôi mắt đỏ rực.' };
  // Levi Z: bay lên cao xoay tít K.time ms thành bão kiếm (tự lái được, +K.atk tấn công) – K.n đợt chém mọi kẻ địch trong K.rad m quanh người, kết bằng cú lao xuống chém xuyên mục tiêu chính
  SPECIALS.bladecaptain.z = { name: 'Thiên Nhận Trảm: Bão Kiếm', icon: '🌀', kind: 'odmstorm', cd: 20, c: '#0b0a0f', c2: '#e8f0ff', ui: '#c9c6d6', rad: 20, atk: 1, time: 6000, height: 5.5, n: 30, dmg: 4, fin: 96, finAt: 280, past: 5, knock: 16, say: 'Đừng chớp mắt.',
    desc: 'Phóng móc bộ cơ động 3D bay lên không trung rồi xoay người cực nhanh suốt 6 giây (không thể bị đánh trúng, +100% tấn công), VỪA XOAY VỪA DI CHUYỂN được: cơn bão kiếm bám theo người, chém liên tục TẤT CẢ kẻ địch trong 20 m. Kết thúc bằng cú lao xuống chém XUYÊN QUA mục tiêu chính (kẻ gần tâm ngắm nhất) gây sát thương cực lớn. Không có kẻ địch thì không mất lượt.' };
  // ---- Ekko: Q thiết bị thời gian (đi rồi về) · E vùng hội tụ (chỉ Ekko thấy) · C lướt lên gõ · Z quay về chỗ cái bóng thời gian
  SPECIALS.ekko = { name: 'Dây năng lượng thời gian', icon: '⏳', kind: 'timewinder', cd: 7, c: '#3ee8c8', ui: '#7affe8', len: 13, w: 1.3, speed: 24, hold: 250, dmg: 48, knock: 3, eff: { slow: 1200 }, pose: ['throw', 0.5],
    desc: 'Phóng quả cầu năng lượng xanh nối dây về tay Ekko, bay thẳng 13 m rồi tự quay về: gây sát thương và làm chậm mọi kẻ trên đường – cả lượt đi lẫn lượt về.',
    r: { name: 'Vùng hội tụ', icon: '🌀', kind: 'ekkozone', cd: 16, c: '#7affe8', ui: '#7affe8', dist: 7, rad: 6, arm: 4000, win: 3000, pct: 0.3, shield: 4, dmg: 30, knock: 0, eff: { stun: 3000 }, mobStun: 1, pose: ['raise', 0.5],
      desc: 'Đánh dấu một vùng tròn bán kính 6 m phía trước – chỉ Ekko nhìn thấy. Sau 4 giây vùng kích hoạt (giữ 3 giây): Ekko bước vào vùng thì nhận giáp ảo bằng 30% máu tối đa (4 giây), mọi kẻ địch đứng trong vùng bị choáng 3 giây (boss nửa thời gian).' },
    kc: { name: 'Gõ thời không', icon: '🏏', kind: 'ekkodash', cd: 9, c: '#3ee8c8', ui: '#7affe8', charge: 120, len: 8, time: 220, rad: 2.6, dmg: 70, knock: 10, eff: { stun: 700 }, mobStun: 1,
      desc: 'Lướt vụt 8 m về phía trước rồi vung kiếm gõ mạnh xuống: nổ năng lượng thời gian 2,6 m, choáng 0,7 giây.' },
    z: { name: 'Hồi quy thời gian', icon: '⏪', kind: 'chronobreak', cd: 40, c: '#3ee8c8', ui: '#7affe8', lag: 3, maxD: 45, delay: 250, rad: 3, dmg: 110, knock: 16, hpPct: 0.3,
      desc: 'Cái bóng thời gian luôn đi theo sau, lặp lại mọi chuyển động của Ekko trễ 3 giây. Bấm Z: Ekko tua ngược thời gian về đúng chỗ cái bóng, đất nổ tung 3 m quanh người và hồi 30% máu tối đa.' } };
  // ---- Tôn Ngộ Không: Q gậy như ý hoá lớn đập nứt đất · E xoay gậy lướt tới đập xuống · C cân đẩu vân · Z hoá khổng lồ quét gậy địa chấn
  SPECIALS.monkeyking = { name: 'Như Ý hoá lớn', icon: '🏮', kind: 'ruyislam', cd: 9, c: '#ffcc33', ui: '#ffd75a', delay: 650, len: 30, w: 4.4, thick: 2, dmg: 110.5, knock: 12, eff: { stun: 800 }, mobStun: 1,
    desc: 'Giơ cao Gậy Như Ý, gậy hoá khổng lồ (to gấp đôi) dài 30 m, rộng 4,4 m rồi đập mạnh xuống phía trước: mặt đất nứt toác, kẻ địch dọc đường gậy chịu sát thương lớn và bị choáng 0,8 giây.',
    r: { name: 'Thân ngoại hoá thân', icon: '🐒', kind: 'monkeyclone', cd: 18, c: '#ffcc33', ui: '#ffd75a', invis: 4000, life: 9000, mul: 1, n: 5,
      desc: 'Nhổ lông hoá 5 phân thân vây quanh: các phân thân tự chạy tới kẻ địch gần nhất và vung gậy đánh trong 9 giây, còn Ngộ Không tàng hình 4 giây (tấn công sẽ lộ diện).' },
    kc: { name: 'Cân đẩu vân', icon: '☁️', kind: 'hover', cd: 1, spd: 0.45, c: '#fff4c0', ui: '#ffd75a', h: 3,
      desc: 'Gọi mây Cân Đẩu bay tới dưới chân, đứng trên mây bay cao 3 m, lướt nhanh hơn 45%, vẫn đánh được. Bấm C lần nữa để nhảy xuống.' },
    z: { name: 'Pháp Thiên Tượng Địa', icon: '🗿', kind: 'ruyigiant', cd: 25, c: '#ffcc33', ui: '#ffd75a', label: '🗿 Khổng lồ', scale: 4.2, spd: -0.25, staff: 1.35, staff2: 1.9,
      charge: 900, n: 6, every: 620, rad: 10, dmg: 28, knock: 4, eff: { slow: 900 }, slamAt: 1200, rest: 700, endR: 18, endDmg: 210, endKnock: 18, up: 1200,
      desc: 'Ngộ Không biến thành NGƯỜI KHỔNG LỒ cao hơn 7 m, Kim Cô Bổng hoá khổng lồ theo (miễn khống chế, vẫn đi được). Hắn liên tục quét gậy 6 lần, mỗi lần tạo một cơn ĐỊA CHẤN 10 m quanh người gây sát thương và làm chậm, rồi kết thúc bằng cú NỆN TRỜI GIÁNG 18 m: sát thương cực lớn, hất tung mọi kẻ địch. Trong lúc khổng lồ không dùng được đòn đánh thường và Q / E / C.' },
  };
  // ---- Châu Tinh Trì: Q lướt đấm choáng · E cước Thiếu Lâm hất văng · C thế phản đòn · Z Như Lai thần chưởng
  SPECIALS.chaukungfu = { name: 'Tốc quyền', icon: '👊', kind: 'dash', cd: 9, c: '#ffe6a0', ui: '#ffd75a', len: 8, stopAt: 1, w: 1.4, dmg: 55, knock: 2, eff: { stun: 2000 }, mobStun: 1, pose: ['superpunch', 0.45],
    desc: 'Lướt tới kẻ địch gần hướng nhìn nhất (tối đa 8 m), dừng ngay trước mặt và tung cú đấm: mục tiêu bị choáng 2 giây.',
    r: { name: 'Thiếu Lâm cước', icon: '🦶', kind: 'dash', cd: 11, c: '#ff8a3a', ui: '#ffb060', len: 9, stopAt: 1, w: 1.6, dmg: 70, knock: 6, up: 1200, pose: ['highkick', 0.5],
      desc: 'Lao tới kẻ địch gần hướng nhìn nhất (tối đa 9 m), dừng trước mặt tung cú đá Thiếu Lâm hất tung mục tiêu lên không 1,2 giây.' },
    kc: { name: 'Phản đòn', icon: '🔄', kind: 'counter', cd: 14, c: '#ffd24a', ui: '#ffd75a', dur: 2500, reach: 14, rad: 2.2, dmg: 140, knock: 20, eff: { stun: 1200 }, mobStun: 1,
      desc: 'Vào thế thủ 2,5 giây: đòn đầu tiên trúng Châu Tinh Trì bị vô hiệu, ông lập tức lướt tới (trong 14 m) đánh trả kẻ ra đòn, gây sát thương lớn và choáng 1,2 giây.' },
    z: { name: 'Như Lai thần chưởng', icon: '🖐️', kind: 'buddhapalm', cd: 15, c: '#ffcc33', ui: '#ffd75a', jump: 10, kickAt: 900, bounce: 10, diveAt: 2200, diveV: 45, delay: 2600, rad: 17, dmg: 200, knock: 10, air: 2000, launch: 24,
      desc: 'Bật cao 10 m (đang nhảy cũng dùng được), đạp vào con hạc đang bay ngang bật lên thêm 10 m, lơ lửng giữa trời – Phật Tổ Như Lai hiện ra – rồi chúi đầu lao xuống giơ tay chưởng (cả chiêu 2,6 giây): bàn tay Phật khổng lồ giáng xuống quanh Châu Tinh Trì – sát thương cực lớn, HẤT TUNG mọi kẻ địch trong 17 m lên không 2 giây, mặt đất in hằn dấu bàn tay.' },
  };
  // ---- Gojo phím C: bật cao 3 m, lộn người giữa không trung rồi bắn chưởng Hách vào mục tiêu
  // ---- Sanji phím C: Hoả cước – sút quả cầu lửa bay xa vào mục tiêu (dùng chung hàm bắn trễ với Gojo C)
  SPECIALS.cook.kc = { name: 'Hoả cước: Sút cầu lửa', icon: '☄️', kind: 'fireshot', cd: 10, c: '#ff6a1a', ui: '#ffa040', delay: 280, range: 40, speed: 30, life: 1.5, size: 1.5, hitR: 1, shape: 'fireball', aoe: 3.5, dmg: 70, knock: 18, eff: { bleed: 3000 },
    desc: 'Chân bốc lửa, tung cú đá sút quả cầu lửa bay xa tới kẻ địch gần hướng nhìn nhất trong 40 m: nổ lửa rộng 3,5 m, hất văng và gây bỏng 3 giây.' };
  // ---- Gojo phím C: Thuật thức thuận chuyển: Lam – quả cầu Lam hút kẻ địch vào tâm rồi co sập (heroes.js c.lapseblue)
  SPECIALS.satoru.kc = { name: 'Thuật thức thuận chuyển: Lam', icon: '🔵', kind: 'lapseblue', cd: 8, c: '#3a8cff', c2: '#bfe8ff', ui: '#6ab8ff', range: 16, fwd: 8, up: 1.3, delay: 300, dur: 1500, every: 250, pullEvery: 125, pullSpd: 9, rad: 7, dmg: 10, boomR: 3.2, fin: 72, knock: 0, slow: 1200, slowK: 0.6,
    desc: 'Tụ chú lực thuận chuyển thành quả cầu LAM xanh rực ở kẻ địch gần tâm ngắm (trong 16 m; không có thì trước mặt 8 m). Cầu lơ lửng 1,5 giây HÚT mọi kẻ địch trong 7 m sát vào tâm, liên tục gây sát thương và làm chậm, rồi co sập nghiền nát – sát thương lớn.' };
  // ---- Gojo phím Z: Vô hạn chú lực – chú lực xanh bao quanh người, +100% sát thương 14 giây (buff chung của phím Z, hào quang theo K.aura)
  SPECIALS.satoru.z = { name: 'Vô hạn chú lực', icon: '♾️', kind: 'buff', cd: 20, c: '#4ab8ff', ui: '#8ad8ff', dur: 14, atk: 1, def: 0, spd: 0, aura: '#3a9cff', auraHi: '#e0f6ff', label: '♾️ Vô hạn chú lực',
    desc: 'Giải phóng chú lực vô hạn: chú lực xanh cuộn trào bao quanh người trong 14 giây, +100% sát thương (gấp đôi).' };
  // ---- Tengen phím Z: ném K.n viên đạn khói đen – mục tiêu bị mù 5 giây (boss nửa thời gian), Tengen miễn nhiễm khói
  SPECIALS.soundpillar.z = { name: 'Đạn Khói Đen', icon: '💣', kind: 'blindbomb', cd: 30, c: '#9a7ab8', c2: '#1a1620', n: 10, range: 22, ahead: 10, fly: 550, gap: 60, spread: 2.8, rad: 3.4, dmg: 30, knock: 3, blind: 5000, smoke: 5,
    desc: 'Ném liền 10 viên đạn khói trùm quanh kẻ địch gần hướng nhìn nhất trong 22 m: mỗi viên nổ thành đám KHÓI ĐEN rộng 3,4 m – kẻ trúng bị MÙ 5 giây (người chơi tối sầm màn hình, quái và boss mất dấu mục tiêu; boss chỉ nửa thời gian). Tengen không bị ảnh hưởng bởi bom khói.' };
  // ---- Thor Z: Sức mạnh thần sấm (trước là phím C) · C: Giáp sấm sét
  SPECIALS.thor.z = { name: 'Sức mạnh thần sấm', icon: '⚡', kind: 'thunder', cd: 32, c: '#6ad0ff', ui: '#6ad0ff', dur: 10, atk: 0.5, rad: 10, boltR: 3.6, every: 650, n: 3, delay: 380, dmg: 58, knock: 12,
    desc: 'Mắt chuyển xanh rực sáng 10 giây: +50% sát thương, liên tục gọi sét đánh xuống trong bán kính 10 m quanh Thor (ưu tiên kẻ địch), mỗi tia làm vỡ nát mặt đất và gây sát thương cực mạnh. Nhảy lên đúng lúc để né sét.' };
  SPECIALS.thor.kc = { name: 'Giáp sấm sét', icon: '🛡️', kind: 'thorarmor', cd: 16, c: '#7ad8ff', ui: '#6ad0ff', dur: 3, red: 0.9,
    desc: 'Sấm sét bao bọc toàn thân Thor trong 3 giây: giảm 90% mọi sát thương nhận vào.' };
  SPECIALS.toji.kc = { name: 'Thiên dữ ảnh bộ', icon: '👣', kind: 'tojiblink', charges: 4, gap: 250, cd: 16, c: '#ff4a5a', ui: '#ff4a5a', range: 26, dist: 10,
    desc: 'Dịch chuyển tức thời (KHÔNG chém): có kẻ địch phía trước trong 26 m thì hiện ra ngay sau lưng nó, không có thì lướt tới 10 m theo hướng nhìn. Dùng liên tiếp 4 lần rồi mới hồi chiêu.' };
  // ---- Toji Z: Thiên Dữ Bạo Quân – tăng tốc + né đòn K.dur giây; bấm Z lần nữa (1 lần) biến mất, để lại dư ảnh, hiện ra sau lưng mục tiêu
  SPECIALS.toji.z = { name: 'Thiên Dữ Bạo Quân', icon: '👤', kind: 'tojiphantom', cd: 20, c: '#7affc8', c2: '#16151c', ui: '#7affc8', dur: 7, spd: 0.5, dodge: 0.4, range: 26, gap: 400, god: 200,
    say: 'Ta là kẻ bị nguyền rủa bởi thiên dữ…',
    desc: 'Thân thể Thiên Dữ Chú Phược bộc phát toàn lực trong 7 giây: +50% tốc độ di chuyển và 40% NÉ hoàn toàn đòn đánh (để lại dư ảnh). Trong thời gian đó bấm Z LẦN NỮA (1 lần): Toji biến mất trong tích tắc, chỉ để lại dư ảnh chuyển động, rồi hiện ra ngay SAU LƯNG kẻ địch gần tâm ngắm nhất trong 26 m.' };
  // ---- Yasuo: Q Đâm thép (2 lần trúng → Q lốc hất tung) · E Quét kiếm (5 lượt) · C Tường gió · Z Chung kết (cần mục tiêu đang bị hất tung)
  SPECIALS.yasuo = { name: 'Đâm thép', icon: '🗡️', kind: 'steel', cd: 1.1, c: '#7ad0ff', ui: '#7ad0ff', delay: 150, len: 6.5, wide: 0.9, dmg: 34, knock: 2, tlen: 15, tspeed: 26, tr: 1.9, tdmg: 52, tknock: 3, air: 1500, stackMs: 6000, eqWin: 900, eqR: 3.4, pose: ['thrust', 0.35],
    desc: 'Đâm kiếm thẳng 6,5 m. Khi ĐÂM TRÚNG 2 LẦN sẽ có nội tại LỐC trong 6 giây (biểu tượng 🌪️ trên thanh máu): Q kế tiếp thành LỐC XOÁY cuốn bay 15 m, hất tung mục tiêu lên không 1,5 giây.' };
  SPECIALS.yasuo.r = { name: 'Quét kiếm', icon: '💨', kind: 'dash', cd: 9, c: '#7ad0ff', len: 8, w: 1.5, dmg: 28, knock: 2, recast: 5, gap: 450, stackQ: 1, pose: ['dashslash', 0.35],
    desc: 'Lướt thẳng 8 m chém mọi kẻ địch trên đường. Bấm Q ngay trong lúc lướt để LƯỚT KIẾM XOAY VÒNG quanh người (có lốc → hất tung). Dùng liên tiếp được 5 lần rồi mới hồi chiêu. Lướt trúng cũng tính 1 lần cho nội tại Q lốc. Khi đang có LỐC, mọi mục tiêu bị lướt trúng bị HẤT TUNG 1,5 giây.' };
  SPECIALS.yasuo.kc = { name: 'Tường gió', icon: '🌬️', kind: 'windwall', cd: 22, c: '#bfe8ff', ui: '#bfe8ff', dur: 4.5, width: 15, dist: 2.8, rise: 260,
    desc: 'Chém một đường kiếm từ dưới lên, dựng bức tường gió rộng 15 m phía trước trong 4,5 giây: CHẶN MỌI sát thương bay qua (kể cả đòn của boss) cho Yasuo và đồng đội phía sau.' };
  SPECIALS.yasuo.z = { name: 'Chung kết', icon: '⚔️', kind: 'lastbreath', cd: 40, c: '#9fe6ff', range: 30, blink: 1, time: 150, hits: 4, every: 170, dmg: 52, knock: 2, eff: { stun: 900 }, mobStun: 1,
    desc: 'CHỈ dùng được khi có kẻ địch đang bị hất tung. Yasuo phóng lên không trung tới mục tiêu bị hất tung gần nhất, GIỮ mọi kẻ địch đang lơ lửng quanh đó trên không và chém 4 nhát liên hoàn, bất tử trong lúc chém.' };
  // ---- Dương Tiễn: Q chém cung → đòn kế đâm xuyên nếu trúng tướng, tích Thần lực · E Thiên Nhãn thần quang làm chậm + đánh dấu · C Hao Thiên Khuyển · Z Thần Long
  SPECIALS.yangjian = { name: 'Thương trảm', icon: '🔱', kind: 'yjslash', cd: 5, c: '#cfe8ff', ui: '#cfe8ff', delay: 260, range: 4.6, arc: 150, dmg: 62, knock: 6, empWin: 3500, len2: 11, w2: 1.2, mult2: 1.7, recast: 3, gap: 450, thr: { len: 8, w: 1.5, mult: 1.2 }, slam: { rad: 5, fwd: 3, mult: 1.6, up: 1000 }, pose: ['slash', 0.5],
    desc: 'Dùng liên tiếp 3 lần (như Q của Aatrox): LẦN 1 chém vòng cung phía trước; LẦN 2 đâm thẳng xuyên 8 m; LẦN 3 giáng thương đập đất vùng 5 m gây sát thương lớn và HẤT TUNG. Mỗi đòn trúng tích 1 lớp THẦN LỰC (tối đa 5, mỗi lớp +4% sát thương trong 8 giây). Nếu lần 1 chém trúng tướng địch, lần 2 được cường hoá: đâm xuyên 11 m, sát thương cao hơn.',
    r: { name: 'Thiên Nhãn', icon: '👁️', kind: 'yjeye', cd: 12, c: '#ffe27a', ui: '#ffe27a', delay: 450, len: 26, w: 1.2, dmg: 95, knock: 4, eff: { slow: 2500 }, mark: 7000, bonus: 45, pose: ['raise', 0.6],
      desc: 'Mở Thiên Nhãn trên trán, bắn luồng thần quang xuyên thẳng 26 m: gây sát thương phép, LÀM CHẬM 2,5 giây và ĐÁNH DẤU kẻ địch trúng chiêu 7 giây. Khi Dương Tiễn (và Hao Thiên Khuyển) tấn công mục tiêu bị đánh dấu sẽ gây thêm sát thương chuẩn.' },
    kc: { name: 'Thần khuyển đen', icon: '🐕‍⬛', kind: 'yjdog', cd: 20, c: '#8a5aff', ui: '#b08aff', life: 20000, stat: 0.4, pose: ['throw', 0.5],
      desc: 'Triệu hồi THẦN KHUYỂN ĐEN toả hắc khí bên cạnh trong 20 giây. Chỉ số bằng 40% của Dương Tiễn (40% máu, 40% sát thương). Thần khuyển tự đuổi và cắn kẻ địch gần nhất; mục tiêu bị Thiên Nhãn đánh dấu sẽ chịu thêm sát thương chuẩn khi bị nó cắn.' },
    z: { name: 'Thần Long giáng thế', icon: '🐉', kind: 'yangdragon', cd: 40, c: '#e8f0ff', ui: '#ffe27a', range: 28, delay: 1700, jump: 6, w: 4.6, dmg: 260, knock: 8, rad: 20, boom: 340, knock2: 18, air: 1600, wave2: 0.6, wave2Ms: 600, pose: ['jumpslash', 1.6],
      desc: 'Triệu hồi Thần Long khổng lồ bay vút lên trời rồi cưỡi rồng lao tới vị trí chỉ định (tối đa 28 m). Thần Long quét qua đường bay (rộng 4,6 m) gây sát thương cực lớn và HẤT TUNG kẻ địch; khi đáp xuống tạo VỤ NỔ THẦN LỰC diện rộng 20 m, rồi dư chấn nổ thêm lần hai. Kẻ địch đang bị Thiên Nhãn đánh dấu chịu thêm sát thương chuẩn.' } };
  // ---- Tần Thủy Hoàng: Q Đột Kích Đế Quyền (lướt đấm, bá thể) · E Long Chưởng Tụ Lực (giữ phím, 3 mốc) · C Bá Thể Phản Chấn (đỡ đòn 0,5 giây) · Z Thiên Nhãn Đế Uy (tháo bịt mắt 20 giây)
  SPECIALS.qinshi = { name: 'Đột Kích Đế Quyền', icon: '👊', kind: 'dash', cd: 8, c: '#ffcc55', ui: '#ffd870', charge: 80, len: 9, stopAt: 1, w: 1.4, dmg: 36, knock: 3, ccImm: 480,
    endR: 2.6, endFwd: 1.3, endDmg: 22, endKnock: 9, endFx: 'qinpunch', endHits: 5, endEvery: 110, vuln: 10000, vulnMul: 1.3, pose: ['superpunch', 0.5],
    desc: 'Hạ trọng tâm thu quyền rồi lướt vút tới kẻ địch gần hướng nhìn nhất (tối đa 9 m) với GIÁP BÁ THỂ (miễn khống chế khi lướt), dừng ngay trước mục tiêu rồi tung LIÊN HOÀN 6 QUYỀN đánh vào các huyệt khí của đối thủ: mỗi quyền bung sóng xung kích hình nón 2,6 m, gây sát thương lớn. Mọi kẻ trúng quyền nhận thêm 30% sát thương trong 10 giây.',
    r: { name: 'Long Chưởng Tụ Lực', icon: '🐉', kind: 'chargeorb', qin: 1, stages: 1, cd: 11, c: '#ffcc55', ui: '#ffd870', hold: 1.5, at: 120, dmg: 60, knock: 14, zMul: 1.3,
      shape: 'qpalm', speed: 26, life: 1.1, size0: 1.0, sizeK: 1.6, aoe0: 2.5, aoeK: 3.5, pose: ['palmpush', 0.45],
      desc: 'GIỮ phím E để dồn khí vào lòng bàn tay (vừa tụ vừa đi chậm được), THẢ phím để đẩy chưởng: luồng long chưởng vàng bay thẳng, nổ sóng năng lượng khi chạm đích. 3 mốc tụ lực – Thường (100%, nổ 2,5 m) · Tụ nửa sau 0,75 giây (150%, nổ 4,25 m) · Cực đại sau 1,5 giây (200%, nổ 6 m). Khi Thiên Nhãn (Z) đang mở: chưởng thêm 30% sát thương, to và nổ rộng hơn.' },
    kc: { name: 'Hoàng Đế Chi Thuẫn', icon: '🛡️', kind: 'qinshield', cd: 9, c: '#ffd870', ui: '#ffd870', dur: 5, absorb: 0.7, gap: 500, rad: 4.5, ctr: 120, reach: 12, knock: 16, eff: { stun: 800 },
      desc: 'Tạo lớp KHÍ PHÒNG NGỰ vàng – đen bao quanh cơ thể trong 5 giây: hấp thụ 70% sát thương mọi đòn đánh trúng. Mỗi lần bị đánh (tối đa 2 lần mỗi giây) khí phản chấn sóng 4,5 m và tung chưởng phản công kẻ ra đòn trong 12 m, choáng 0,8 giây.' },
    z: { name: 'Thiên Nhãn Đế Uy', icon: '👁️', kind: 'qinaura', cd: 10, cdAfter: 1, c: '#eef6ff', ui: '#ffffff', dur: 12, ifr: 350, ls: 0.1, mult: 1.15, knock: 10, atk: 0.5, def: 0.2, eff: { bleed: 5000 },
      proj: { k: 'sp', speed: 34, life: 0.65, grav: 0, r: 0.75, count: 1, spread: 0, aoe: 0, c: '#eef6ff', shape: 'qpalm', size: 0.5, pierce: 0 }, pose: ['unblind', 0.9],
      desc: 'Tháo dải bịt mắt, cởi áo choàng – mắt SÁNG TRẮNG, toàn thân toả sức mạnh trắng (bất tử và miễn khống chế 0,35 giây lúc tháo). Trong 12 giây: +50% TẤN CÔNG, +20% PHÒNG THỦ, HÚT MÁU 10% sát thương gây ra (quái thường chỉ hút một nửa); đòn đánh thường biến thành CHƯỞNG TRẮNG bay xa 22 m, đẩy lùi mục tiêu và gây CHẢY MÁU 5 giây. Hết 12 giây mới bắt đầu hồi chiêu 10 giây.' } };
  // ---- Lucius: Q lao tới đâm choáng · E nhảy 4 m phi thương hoá khổng lồ găm xuống · C lướt chém thương (+70% tốc chạy 5 giây) · Z cường hoá thương (x2 sát thương 8 giây)
  SPECIALS.lucius = { name: 'Thương xung kích', icon: '🔱', kind: 'dash', cd: 9, c: '#7ad8ff', ui: '#7ad8ff', len: 10, stopAt: 1, w: 1.4, dmg: 60, knock: 3, eff: { stun: 1800 }, mobStun: 1, pose: ['thrust', 0.45],
    desc: 'Lao tới kẻ địch gần hướng nhìn nhất (tối đa 10 m), dừng ngay trước mặt và đâm một nhát thương: mục tiêu bị choáng 1,8 giây.',
    r: { name: 'Phi thương trấn địa', icon: '🗡️', kind: 'spearthrow', e3: 0.8, cd: 13, c: '#5ab8ff', ui: '#7ad8ff', jump: 13.9, range: 22, delay: 420, fly: 650, rad: 4, dmg: 120, knock: 14, pose: ['throw', 0.6],
      desc: 'Bật nhảy 4 m rồi phi cây thương vào mục tiêu (xa tối đa 22 m). Cây thương hoá khổng lồ, lao tới và găm xuống đúng chỗ mục tiêu đang đứng: mặt đất nứt nẻ, sát thương lớn trong 4 m.' },
    kc: { name: 'Lướt chém thương', icon: '💨', kind: 'lancedash', cd: 12, c: '#9ae8ff', ui: '#9ae8ff', charge: 80, len: 9, time: 240, w: 1.8, dmg: 80, knock: 6, spd: 0.7, dur: 5,
      desc: 'Lướt thẳng 9 m, chém một đường thương quét qua mọi kẻ địch trên đường đi. Sau đó chạy nhanh hơn 70% trong 5 giây.' },
    z: { name: 'Mưa thương', icon: '✨', kind: 'spearboost', cd: 30, c: '#bfeaff', ui: '#bfeaff', dur: 10, n: 7, range: 16, every: 550, fly: 230, dmg: 70, knock: 5,
      desc: 'Triệu hồi 7 thanh thương xoay quanh người trong 10 giây; thương tự lao tới kẻ địch gần nhất trong 16 m (mỗi thanh gây sát thương và đẩy lùi). Trong thời gian này chiêu E được cường hoá: phi 3 cây thương cùng lúc.' } };
  // ---- Yone: Q Chọc thẳng (trúng 2 lần → Q lốc hất tung) · E Xuất hồn (7 giây, hồn về gây thêm 20% sát thương đã gây) · C Giáp hồn (chém trúng → giáp 30% máu) · Z Phong ấn số mệnh (lướt, dồn mục tiêu lại, hất tung)
  SPECIALS.yone = { name: 'Chọc thẳng', icon: '🗡️', kind: 'steel', cd: 1.3, c: '#ff4a5a', ui: '#ff4a5a', delay: 150, len: 7, wide: 1.0, dmg: 40, knock: 3, tlen: 15, tspeed: 26, tr: 1.9, tdmg: 56, tknock: 3, air: 1500, stackMs: 6000, pose: ['thrust', 0.35],
    q3: 1, dlen: 9, dtime: 260, dw: 1.7,
    desc: 'Chọc kiếm thẳng về phía trước 7 m. Khi CHỌC TRÚNG 2 LẦN (🌀 trên thanh máu, giữ 6 giây): Q kế tiếp thành LƯỚT CHÉM 9 m, mọi mục tiêu trên đường lướt bị HẤT TUNG 1,5 giây.' };
  SPECIALS.yone.r = { name: 'Xuất hồn', icon: '👻', kind: 'soul', cd: 16, c: '#4ab8ff', ui: '#4ab8ff', dist: 5, dur: 7000, pct: 0.2,
    desc: 'Hồn Yone rời khỏi xác, lướt tới 5 m; xác đứng lại chỗ cũ. Sau 7 giây (hoặc bấm E lần nữa) hồn tự thu về xác và gây thêm 20% TỔNG sát thương Yone đã gây lên từng mục tiêu trong thời gian đó.' };
  SPECIALS.yone.kc = { name: 'Giáp hồn', icon: '🛡️', kind: 'yonew', cd: 14, c: '#ff4a5a', ui: '#ff4a5a', delay: 180, range: 4.2, arc: 140, dmg: 46, knock: 4, pct: 0.3, dur: 4,
    desc: 'Hồn Yone xuất ra khỏi xác, cùng chém một đường kiếm hồn rộng phía trước 4,2 m. Nếu CHÉM TRÚNG, hồn kẻ địch bị rút về Yone thành LỚP GIÁP bằng 30% máu tối đa trong 4 giây.' };
  SPECIALS.yone.z = { name: 'Phong ấn số mệnh', icon: '⚔️', kind: 'fatesealed', cd: 35, c: '#ff3a5a', len: 14, w: 1.8, time: 220, dmg: 90, air: 1200,
    desc: 'Lướt thẳng 14 m chém xuyên qua mọi kẻ địch trên đường: các mục tiêu trúng đòn (kể cả boss) bị DỒN LẠI một chỗ ngay trước mặt Yone và HẤT TUNG 1,2 giây.' };
  // ---- Lee Sin: Q Sóng âm (trúng → bấm lại để lao tới đá) · E Địa chấn (làm chậm) · C Kim cang (giáp 10% máu) · Z Vô ảnh cước (hất tung 1 giây)
  SPECIALS.leesin = { name: 'Sóng âm', icon: '🔔', kind: 'sonic', cd: 8, c: '#ffb040', ui: '#ffb040', speed: 42, life: 0.5, size: 1, hitR: 1.0, dmg: 42, knock: 2, win: 3000, rtime: 260, rdmg: 64, rknock: 10, pose: ['thrust', 0.4],
    desc: 'Tung sóng âm bay xa 21 m. Nếu TRÚNG, trong 3 giây bấm Q lần nữa để LAO TỚI mục tiêu và tung cú đá cực mạnh (Vang âm).' };
  SPECIALS.leesin.r = { name: 'Địa chấn', icon: '💥', kind: 'nova', cd: 9, c: '#ffb040', rad: 5.5, delay: 240, dmg: 40, knock: 3, eff: { slow: 3000 }, slam: 1, pose: ['smash', 0.6],
    desc: 'Đấm mạnh xuống đất làm nứt toác mặt đất bán kính 5,5 m: gây sát thương và LÀM CHẬM kẻ địch 3 giây.' };
  SPECIALS.leesin.kc = { name: 'Kim cang', icon: '🛡️', kind: 'lsshield', cd: 18, c: '#ffd86a', ui: '#ffd86a', pct: 0.1, dur: 4,
    desc: 'Vận nội công tạo LỚP GIÁP bằng 10% máu tối đa trong 4 giây, chặn sát thương nhận vào.' };
  SPECIALS.leesin.z = { name: 'Vô ảnh cước', icon: '🐉', kind: 'dragonkick', cd: 35, c: '#ff8a2a', range: 6, kicks: 1, every: 85, dmg: 14, fdmg: 120, fknock: 6, fly: 3, air: 900, launch: 8.5,
    desc: 'Vô ảnh cước: lao tới kẻ địch gần nhất phía trước (6 m) tung MỘT cú đá cực mạnh, hất mục tiêu bay lên khoảng 1,5 m, văng ra xa 3 m và hất tung gần 1 giây.' };
  // ---- Zed: Q Phi tiêu sắc lẹm · E Phân thân bóng tối (bấm lại để đổi chỗ) · C Đường kiếm bóng tối · Z Dấu ấn tử thần
  //      Dư ảnh còn sống thì cùng tung Q và C với Zed. Mỗi đòn chiêu trúng tướng địch: hồi chiêu E giảm 1 giây.
  SPECIALS.zed = { name: 'Phi tiêu sắc lẹm', icon: '✴️', kind: 'orb', cd: 6, c: '#ff3a3a', ui: '#ff3a3a', speed: 44, life: 0.5, size: 1.2, hitR: 0.6, shape: 'zedstar', pierce: 1, dmg: 44, knock: 2, at: 120, zshadow: 1, pose: ['throw', 0.35],
    desc: 'Phóng phi tiêu lớn bay thẳng 22 m về phía mục tiêu, XUYÊN qua mọi kẻ địch trên đường. Nếu có dư ảnh, dư ảnh cũng phóng một phi tiêu về cùng mục tiêu.' };
  SPECIALS.zed.r = { name: 'Phân thân bóng tối', icon: '👥', kind: 'zedshadow', cd: 14, c: '#c81e28', ui: '#c81e28', dist: 8, dur: 5000,
    desc: 'Phóng dư ảnh bóng tối tới 8 m phía trước, tồn tại 5 giây. Bấm E LẦN NỮA (khi dư ảnh còn) để ĐỔI CHỖ với dư ảnh. Dư ảnh bắt chước Q và C của Zed. Mỗi đòn chiêu của Zed trúng tướng địch (người chơi, boss) giảm 1 giây hồi chiêu E.' };
  // Phi Giáp: Q đạn quang (20 phát), E đại pháo lõi, Z tên lửa tự dẫn, C bay
  SPECIALS.phigiap = { name: 'Đạn quang', icon: '✋', kind: 'orb', cd: 7, c: '#9ae8ff', speed: 52, life: 0.65, size: 0.9, dmg: 18, knock: 4, recast: 20, gap: 280, at: 80, pose: ['shoot', 0.3],
    desc: 'Giơ tay bắn đạn năng lượng từ lòng bàn tay. Bắn được 20 phát rồi hồi chiêu.' };
  SPECIALS.phigiap.r = { name: 'Đại pháo lõi', icon: '💥', kind: 'beam', cd: 15, c: '#8fe4ff', charge: 800, len: 42, w: 3.2, dmg: 80, knock: 28, ki: 2, pose: ['corebeam', 1.7],
    desc: 'Dồn năng lượng lò phản ứng ngực rồi bắn tia laser cực lớn dài 42 m.' };
  SPECIALS.phigiap.z = { name: 'Tên lửa tự dẫn', icon: '🚀', kind: 'missiles', cd: 12, c: '#ff8a2a', n: 7, range: 45, rad: 2.2, dmg: 45, knock: 7,
    desc: 'Bộ phóng trên vai bắn 7 tên lửa tự đuổi theo kẻ địch gần nhất.' };
  SPECIALS.phigiap.kc = { name: 'Phản lực bay', icon: '🛫', kind: 'hover', cd: 1, spd: 0.3, c: '#ffb43a', ui: '#ffb43a', h: 3,
    desc: 'Bay lơ lửng cao 3 m (nghiêng người lao đi khi di chuyển), vẫn di chuyển và tấn công được. Khi bay tăng 30% tốc chạy. Bấm C lần nữa để hạ xuống.' };
  SPECIALS.domixi = { name: 'Chày trừng phạt', icon: '🏏', kind: 'club', cd: 10, c: '#d89a4a', range: 14, ahead: 6, delay: 800, rad: 4.5, dmg: 60, knock: 14, shout: 0, say: 'Hãy nhận một chày từ ta', pose: ['smash', 0.9],
    desc: 'Triệu hồi cây chày khổng lồ giáng xuống mục tiêu (14 m), gây sát thương rộng 4,5 m. "Hãy nhận một chày từ ta!"',
    r: { name: 'Khô gà bã mía', icon: '🍗', kind: 'snacks', cd: 9, c: '#ffb040', n: 5, min: 2.5, max: 8, delay: 650, rad: 2.6, dmg: 30, knock: 9, pose: ['throw', 0.6],
      desc: 'Ném ngẫu nhiên 5 hộp khô gà, bã mía ra xung quanh, mỗi hộp nổ gây sát thương.' },
    kc: { name: 'Alo Vũ à Vũ', icon: '📞', cd: 20, c: '#6ae0ff', rad: 10, delay: 700, dmg: 1, knock: 0, sure: 1, mobStun: 1, eff: { stun: 5000 }, say: 'Alo Vũ à Vũ',
      desc: 'Gọi điện thoại: mọi kẻ địch trong 10 m bị choáng 5 giây (boss choáng 2,5 giây).' },
    z: { name: 'Gọi anh em', icon: '🤝', kind: 'summon', cd: 30, c: '#e0202a', names: ['ranbo', 'Nhím', 'Ben', 'Lê Khôi', 'Khó Tránh'],
      desc: 'Triệu hồi 5 anh em (ranbo, Nhím, Ben, Lê Khôi, Khó Tránh) chạy cực nhanh đi tìm và đánh kẻ địch trong 20 giây.' } };
  // ---- Superman: Q laser từ mắt · E nhảy đấm xuống đất · C bay cách đất 3 m
  SPECIALS.superman = { name: 'Nhãn quang nhiệt', icon: '👁️', kind: 'eyebeam', cd: 10, c: '#ff2a1a', delay: 180, len: 28, wide: 0.55, ticks: 46, every: 130, dmg: 6, knock: 1, eff: { bleed: 3000 }, pose: ['glare', 6.2],
    desc: 'Mắt rực đỏ bắn hai tia laser nhiệt xa 28 m liên tục trong 6 giây, quét theo hướng nhìn và thiêu đốt.',
    r: { name: 'Cú đấm địa chấn', icon: '💥', kind: 'skyslam', cd: 15, c: '#ffb060', time: 800, jump: 7, range: 10, rad: 7.5, dmg: 110, knock: 10, up: 1000, eff: { stun: 3000 }, mobStun: 1, rocks: 1, pose: ['dashpunch', 1.1],
      desc: 'Nhảy vút lên rồi đấm thẳng xuống đất phía trước: mặt đất vỡ tung, đất đá văng, mọi kẻ trong 7,5 m chịu sát thương lớn, bị HẤT TUNG và CHOÁNG 3 giây.' } };
  SPECIALS.superman.z = { name: 'Thân thể bất bại', icon: '🛡️', kind: 'buff', cd: 40, c: '#ffd23a', ui: '#ffd23a', dur: 10, atk: 0, def: 0, spd: 0, invul: 1,
    desc: 'Thân thể thép bất bại: MIỄN MỌI SÁT THƯƠNG trong 10 giây.' };
  SPECIALS.superman.kc = { name: 'Bay', icon: '🕊️', kind: 'hover', cd: 1, spd: 0.3, c: '#7ac8ff', ui: '#7ac8ff', h: 3,
    desc: 'Bay lơ lửng cao 3 m (nghiêng người lao đi khi di chuyển), vẫn di chuyển và tấn công được. Khi bay tăng 30% tốc chạy. Bấm C lần nữa để hạ xuống.' };
  // ---- Alistar Bò Sữa: Q nghiền đất hất tung · E húc văng · C dậm quanh người · Z gầm giải khống chế · X gõ chuông bò
  SPECIALS.alistar = { name: 'Nghiền nát', icon: '💢', kind: 'nova', cd: 10, c: '#f0c8d8', ui: '#f0c8d8', rad: 4.5, delay: 250, dmg: 44, knock: 2, up: 1000, slam: 1, pose: ['smash', 0.6],
    desc: 'Đập mạnh hai nắm đấm xuống đất: sát thương quanh người 4,5 m và HẤT TUNG kẻ địch lên không 1 giây.',
    r: { name: 'Húc', icon: '🐂', kind: 'rush', cd: 12, c: '#ffffff', range: 14, time: 280, mult: 3, min: 60, knock: 38, pose: ['dashpunch', 0.4],
      desc: 'Lao tới mục tiêu trong 14 m, húc bằng sừng: sát thương gấp 3 đòn đánh (tối thiểu 60) và HẤT VĂNG kẻ địch đi rất xa.' } };
  SPECIALS.alistar.kc = { name: 'Dậm chân', icon: '🦶', kind: 'stomp', cd: 7, c: '#f0c8d8', ui: '#f0c8d8', rad: 1, dmg: 90, knock: 8,
    desc: 'Dậm móng guốc xuống đất: gây sát thương lên mọi mục tiêu trong 1 m quanh Alistar.' };
  SPECIALS.alistar.z = { name: 'Ý chí bất khuất', icon: '🐮', kind: 'buff', cd: 30, c: '#ffd86a', ui: '#ffd86a', dur: 7, atk: 0, def: 0.5, spd: 0, cc: 1, cleanse: 1, bells: 6,
    desc: 'Gầm lên: GIẢI TRỪ mọi hiệu ứng khống chế đang chịu (dùng được cả khi bị choáng, câm lặng), miễn khống chế và giảm 50% sát thương nhận vào trong 7 giây.' };
  // Tryndamere (Liên Minh Huyền Thoại): Q cường hoá kiếm hắc ám · E ngửa mặt gầm lên choáng · C xoáy kiếm 3 vòng · Z bất tử 7 giây
  SPECIALS.thachphong = { name: 'Hắc kiếm cuồng nộ', icon: '🗡️', kind: 'empower', cd: 14, c: '#8a3aff', ui: '#b08aff', dur: 5, pose: ['smash', 0.4],
    desc: 'Truyền sức mạnh đen tối vào thanh kiếm trong 5 giây: lưỡi kiếm toả hắc khí, mọi đòn đều CHÍ MẠNG (x1,8 sát thương).' };
  SPECIALS.thachphong.r = { name: 'Tiếng gầm man vương', icon: '🗣️', kind: 'nova', cd: 12, c: '#ffd070', ui: '#ffd070', rad: 3.5, delay: 260, dmg: 24, knock: 1, eff: { stun: 1500 }, roarUp: 1, pose: ['roarup', 0.9],
    desc: 'Ngửa mặt lên trời gầm vang: mọi kẻ địch trong 3,5 m quanh người bị CHOÁNG 1,5 giây.' };
  SPECIALS.thachphong.kc = { name: 'Xoáy kiếm', icon: '🌪️', kind: 'spindash', cd: 9, c: '#5ae8ff', ui: '#5ae8ff', len: 8, time: 640, rad: 2.6, dmg: 30, knock: 4, rounds: 3,
    desc: 'Lướt tới 8 m, xoay chém 3 VÒNG: mỗi vòng chém trúng mọi mục tiêu xung quanh một lần.' };
  SPECIALS.thachphong.z = { name: 'Bất tử cuồng nộ', icon: '😡', kind: 'undying', cd: 45, c: '#ff2a2a', ui: '#ff4a4a', dur: 7, spd: 0.7,
    desc: 'Trong 7 giây KHÔNG THỂ BỊ HẠ GỤC (máu không xuống dưới 1), người toả khí tức đỏ rực và chạy nhanh hơn 70%.' };
  // Akali: nữ sát thủ quạt sắt (Liên Minh Huyền Thoại)
  SPECIALS.honglien = { name: 'Kunai liệt địa', icon: '🗡️', kind: 'cone', cd: 3, c: '#ff6a9a', ui: '#ff6a9a', delay: 120, len: 6, arc: 70, dmg: 34, knock: 1, eff: { slow: 900 }, fan: 1, pose: ['throw', 0.35],
    desc: 'Ném chùm kunai cắm phập xuống đất hình quạt 6 m phía trước: đất nứt toác, kẻ trúng bị sát thương và làm chậm 0,9 giây.' };
  SPECIALS.honglien.r = { name: 'Màn sương sen', icon: '🌫️', kind: 'smoke', cd: 16, c: '#c9a0d8', ui: '#c9a0d8', rad: 4, dur: 4, spd: 0.3, pose: ['smash', 0.4],
    desc: 'Thả màn sương bán kính 4 m trong 4 giây. Đứng trong sương thì TÀNG HÌNH (ra đòn sẽ lộ diện một lúc); chạy nhanh hơn 30%.' };
  SPECIALS.honglien.kc = { name: 'Én lộn sen rơi', icon: '🤸', kind: 'flipmark', cd: 11, c: '#ff4a8a', ui: '#ff4a8a', back: 5, len: 14, w: 1.2, dmg: 34, dmg2: 56, mark: 3000, stun2: 1200,
    desc: 'Lộn ngược ra sau 5 m và phóng một phi tiêu sen 14 m. Trúng thì đánh dấu 3 giây (hiện dấu trên đầu mục tiêu): bấm C LẦN NỮA để lao tới mục tiêu, chém và làm CHOÁNG 1,2 giây.' };
  SPECIALS.honglien.z = { name: 'Song liên đoạn hồn', icon: '⚔️', kind: 'twindash', cd: 40, c: '#ff2a6a', ui: '#ff2a6a', range: 12, over: 3.5, time: 320, stun: 1000, len2: 10, time2: 240, w: 1.8, dmg: 60, dmg2: 55, exec: 2, gap: 1000, window: 10000,
    desc: 'Chọn kẻ địch gần hướng nhìn nhất (trong 12 m), LỘN NHÀO QUA người nó: gây sát thương và CHOÁNG 1 giây. Sau 1 giây, trong 10 giây bấm Z LẦN NỮA: lướt 10 m gây sát thương CHÍ MẠNG (mục tiêu càng mất máu càng đau).' };
  const SP_DMG = 1.5; // mọi chiêu nhân vật mạnh hơn (trước đây ×1.3)
  for (const k in SPECIALS) for (const K of [SPECIALS[k], SPECIALS[k].r]) {
    if (!K) continue;
    if (K.dmg) K.dmg = Math.round(K.dmg * SP_DMG);
    if (K.endDmg) K.endDmg = Math.round(K.endDmg * SP_DMG);
    K.desc = K.desc.replace(/hồi (\d+) máu/g, (s, n) => 'hồi ' + n * C.DMGX + ' máu');
  }
  // quãng đường lướt / độ dài luồng: dừng trước tường và vật cản cao
  function lineLen(map, x, z, yaw, max) {
    const sx = Math.sin(yaw), sz = Math.cos(yaw);
    for (let d = 0.8; d < max; d += 0.5) {
      const px = x + sx * d, pz = z + sz * d;
      if (Math.abs(px) > map.half - 0.8 || Math.abs(pz) > map.half - 0.8) return Math.max(0, d - 0.5);
      for (const c of map.cols) if (c.h > 1.6 && Math.hypot(px - c.x, pz - c.z) < c.r + 0.35) return Math.max(0, d - 0.5);
    }
    return max;
  }

  // Biến hình Saiyan (phím T, ẩn): mỗi lần bấm lên 1 dạng, mỗi dạng +10% máu tối đa, tấn công, phòng thủ, tốc chạy
  // (cộng dồn: dạng cuối +40%). Bấm thêm lần nữa ở dạng cuối để trở về thường.
  // vũ khí đặc trưng: mỗi nhân vật cosplay vào trận đã cầm sẵn ở ô 1
  // ---- Quan Vũ: Q Thanh Long hoành tảo · E Xích Thố xung phong · C Lên ngựa Xích Thố (bật / tắt) · Z Ngũ quan trảm tướng
  SPECIALS.quanvu = { name: 'Thanh Long hoành tảo', icon: '🐉', kind: 'nova', cd: 9, c: '#3ae0a0', ui: '#5af0b0', delay: 280, rad: 6.5, dmg: 58, knock: 16, pose: ['smash', 0.7],
    desc: 'Vung Thanh Long Đao quét một vòng quanh người: rồng xanh cuộn theo lưỡi đao, mọi kẻ trong 6,5 m chịu sát thương lớn và bị hất văng.',
    r: { name: 'Xích Thố xung phong', icon: '🐎', kind: 'dash', cd: 12, c: '#ff4a2a', ui: '#ff7a4a', charge: 150, len: 14, w: 2.2, dmg: 62, knock: 20, eff: { stun: 700 }, mobStun: 1, pose: ['dashslash', 0.5],
      desc: 'Thúc ngựa Xích Thố lao thẳng 14 m, đao chĩa về trước: mọi kẻ trên đường bị tông văng và choáng 0,7 giây.' },
    kc: { name: 'Lên ngựa Xích Thố', icon: '🏇', kind: 'horse', cd: 1, c: '#ff5a3a', ui: '#ff7a4a', spd: 0.7,
      desc: 'Bấm C để lên ngựa Xích Thố: tốc chạy tăng 70%, cưỡi bao lâu cũng được. Bấm C lần nữa để xuống ngựa.' },
    z: { name: 'Ngũ quan trảm tướng', icon: '⚔️', kind: 'fiveslash', cd: 38, c: '#3ae0a0', ui: '#5af0b0', rad: 18, n: 5, every: 260, dmg: 120, knock: 8, eff: { stun: 400 }, say: 'Qua năm ải, chém sáu tướng!',
      desc: 'Lần lượt dịch chuyển tới 5 kẻ địch gần nhất trong 18 m (ít người thì chém lặp lại), mỗi nhát đao gây sát thương cực lớn và choáng ngắn, xong thì về chỗ cũ. Bất tử trong lúc chém.' } };
  // ---- Kurosaki Ichigo: Q Getsuga Tenshō · E Shunpo Trảm · C Linh Áp Phòng Ngự · Z Getsuga Jūjishō (Bankai + mặt nạ Hollow)
  SPECIALS.ichigo = { name: 'Getsuga Tensho', icon: '🌙', kind: 'getsuga', cd: 8, c: '#ff1a2e', c2: '#08040a', ui: '#ff4a5a', charge: 450, len: 32, w: 2.3, travel: 700, dmg: 130, knock: 14, pose: ['raise', 0.5],
    desc: 'Tập trung linh lực vào Zangetsu rồi vung kiếm phóng ra luồng kiếm khí ĐEN PHA ĐỎ lao thẳng 32 m, xuyên qua mọi kẻ địch trên đường, gây sát thương lớn.',
    r: { name: 'Shunpo Trảm', icon: '⚔️', kind: 'shadowstep', cd: 10, c: '#ff1a2e', c2: '#08040a', ui: '#ff6a7a', range: 16, at: 120, n: 7, every: 80, dmg: 11, finAt: 820, fin: 80, god: 500, knock: 16, stun: 850, pose: ['dashslash', 0.25],
      desc: 'Shunpo cực nhanh ra SAU LƯNG kẻ địch gần tâm ngắm nhất (16 m), chém liên tiếp 7 nhát rồi kết thúc bằng một cú chém cực mạnh hất văng, gây sát thương lớn. Không có mục tiêu thì không mất lượt.' },
    kc: { name: 'Linh Áp Phòng Ngự', icon: '🛡️', kind: 'reiatsu', cd: 10, c: '#5ad0ff', c2: '#eaf8ff', ui: '#7ad8ff', red: 0.6, dur: 4, every: 500, rad: 3.6, dmg: 4, knock: 15,
      desc: 'Giải phóng linh áp bao quanh cơ thể thành lớp giáp năng lượng trong 4 giây: giảm 60% sát thương nhận, mỗi 0,5 giây đẩy lùi mọi kẻ địch trong 3,6 m.' },
    z: { name: 'Getsuga Jujisho', icon: '👹', kind: 'bankai', cd: 20, c: '#ff1a2e', c2: '#08040a', ui: '#ff4a5a', dur: 20, atk: 1, def: 0, spd: 0.5, say: 'Bankai! Tensa Zangetsu!',
      desc: 'Giải phóng Bankai và đeo mặt nạ Hollow trong 20 giây: +100% tấn công, +50% tốc chạy, di chuyển để lại dư ảnh đen đỏ. Getsuga (Q) hoá thành hai luồng kiếm khí chéo hình CHỮ THẬP.' } };
  // ---- Saitama: Q Đấm thường · E Nhảy ngang nghiêm túc · C Né thảnh thơi · Z Cú đấm chết người
  SPECIALS.saitama = { name: 'Đấm thường liên tiếp', icon: '👊', kind: 'rush', cd: 9, c: '#ffe27a', ui: '#ffe27a', range: 18, time: 280, mult: 4.5, knock: 32,
    desc: 'Lao thẳng tới mục tiêu và tung một "cú đấm thường": sát thương gấp 4,5 lần đòn đánh hiện tại, hất văng rất xa.',
    r: { name: 'Nhảy ngang nghiêm túc', icon: '💨', kind: 'buff', cd: 18, c: '#fff4c0', ui: '#ffe27a', dur: 7, atk: 0, def: 0, spd: 0.7, dodgeCh: 0.35, label: '💨 Nhảy ngang nghiêm túc', pose: ['spin3', 0.3],
      desc: 'Di chuyển qua lại với tốc độ siêu thanh trong 7 giây, tạo ra hàng loạt dư ảnh ảo giác: +70% tốc chạy, 35% đòn đánh trúng dư ảnh thay vì trúng người.' },
    kc: { name: 'Né thảnh thơi', icon: '💨', kind: 'dodge', cd: 8, c: '#ffffff', ui: '#ffffff', dist: 7, time: 220, god: 600,
      desc: 'Bước né nhẹ nhàng 7 m theo hướng nhìn: miễn mọi sát thương trong 0,6 giây.' },
    z: { name: 'Cú đấm chết người', icon: '😠', kind: 'zbeam', cd: 20, c: '#fff6dc', c2: '#ffe27a', ui: '#ffe27a', charge: 600, len: 55, cross: 1, travel: 2000, w: 5, dmg: 320, knock: 70, pen: 1, blow: 1, shape: 'fist', say: 'Cú đấm... chết người!',
      desc: 'Tụ lực 0,6 giây (mặt nghiêm lại) rồi tung một cú đấm siêu to xé toạc không khí: luồng sóng xung kích khổng lồ đi thẳng qua cả bản đồ, rộng 10 m, sát thương cực lớn, xuyên giáp (bỏ qua phòng thủ và khiên đỡ), thổi bay mọi kẻ địch và xe cộ chắn đường.' } };
  // ---- Midoriya Izuku (Deku): Q St. Louis Smash · E Hắc Tiên (Blackwhip) · C Delaware Smash: Air Force · Z Full Cowl 100%: Detroit Smash
  SPECIALS.deku = { name: 'St. Louis Smash', icon: '🦵', kind: 'smashkick', cd: 8, c: '#7aff6a', c2: '#eaffd8', ui: '#9aff8a', len: 12, time: 240, hitR: 2.8, dmg: 90, knock: 14, stun: 1200, pose: ['dashslash', 0.4],
    desc: 'Full Cowl bọc tia chớp xanh, lao vút tới kẻ địch gần tâm ngắm nhất (12 m) để lại DƯ ẢNH phía sau, rồi tung cú đá Smash cực mạnh: sát thương lớn, hất lùi và làm choáng 1,2 giây.',
    r: { name: 'Hắc Tiên (Blackwhip)', icon: '🖤', kind: 'blackwhip', cd: 9, c: '#0e1a10', c2: '#5aff7a', ui: '#7aff8a', range: 18, w: 1.0, root: 1200, dmg: 30, missCd: 3, pose: ['shoot', 0.45],
      desc: 'Phóng các sợi năng lượng đen-lục từ cánh tay, xa 18 m. Trúng địch: trói chân 1,2 giây và kéo nó về sát trước mặt (boss thì kéo Deku bay tới nó để nối combo). Trúng tường / vật cản: Deku đu bám, lướt nhanh tới đó để né chiêu hoặc đổi góc tấn công. Trượt: hồi chiêu chỉ 3 giây.' },
    kc: { name: 'Delaware Smash: Air Force', icon: '👆', kind: 'flickwave', cd: 7, c: '#9aff8a', c2: '#ffffff', ui: '#9aff8a', delay: 150, len: 24, w: 1.4, dmg: 55, knock: 18,
      desc: 'Búng ngón tay (có găng hỗ trợ) bắn ra luồng sóng xung kích áp suất cao thẳng phía trước 24 m, xuyên qua mọi kẻ trên đường và hất văng.' },
    z: { name: 'Full Cowl 100%: Detroit Smash', icon: '⚡', kind: 'zbeam', cd: 40, c: '#7aff6a', c2: '#eaffd8', ui: '#9aff8a', charge: 900, len: 36, w: 4.2, dmg: 320, knock: 34, hpCost: 0.25, shape: 'wind', say: 'Detroit... SMASH!',
      desc: 'Kích hoạt Full Cowl ở mức tối đa: tia chớp xanh-trắng phủ kín người, mắt phát sáng; gồng 0,9 giây rồi dồn toàn lực vào một cú đấm thẳng cực đại: cơn lốc khí dài 36 m, rộng 8 m, sát thương cực lớn. Cơ thể quá tải: mất 25% máu tối đa.' } };
  // ---- Kujo Jotaro: Q ORA ORA Rush · E Star Breaker (sóng xung kích hình sao) · C Star Platinum hộ thân · Z The World (ngừng thời gian)
  SPECIALS.jotaro = { name: 'ORA ORA ORA!', icon: '⭐', kind: 'orarush', cd: 10, c: '#b48aff', c2: '#ffd24a', ui: '#c8a0ff', lunge: 1.6, len: 4, arc: 80, dur: 1700, every: 85, dmg: 16.4, knock: 0.8, fin: 78, finKnock: 34, pose: ['thrust', 0.3],
    desc: 'Star Platinum lao lên trước Jotaro 1,6 m, tung 20 cú đấm liên hoàn trong 1,7 giây vào hình nón phía trước (4 m). Cú đấm cuối cùng cực mạnh hất văng kẻ địch ra xa.',
    r: { name: 'Star Breaker (Phá Không Quyền)', icon: '🌟', kind: 'starbreaker', cd: 10, c: '#b48aff', c2: '#ffd24a', ui: '#c8a0ff', charge: 450, len: 20, w: 2.6, time: 320, dmg: 220, knock: 40, pose: ['superpunch', 1],
      desc: 'Star Platinum tập trung TOÀN BỘ sức mạnh vào nắm đấm (0,45 giây) rồi tung cú đấm xuyên phá không khí: SÓNG XUNG KÍCH HÌNH NGÔI SAO lao thẳng 20 m, rộng hơn 5 m, gây sát thương cực lớn và hất văng TẤT CẢ kẻ địch trên đường đánh.' },
    kc: { name: 'Star Platinum hộ thân', icon: '🛡️', kind: 'lsshield', cd: 16, c: '#b48aff', ui: '#c8a0ff', pct: 0.3, dur: 2.5,
      desc: 'Jotaro kéo vành mũ xuống, Star Platinum hiện ra khoanh tay chắn trước mặt 2,5 giây: hấp thụ sát thương bằng 30% máu tối đa.' },
    z: { name: 'Star Platinum: The World', icon: '⏸️', kind: 'timestop', cd: 48, c: '#7a5aff', ui: '#a08aff', dur: 4000, rad: 40, atk: 1, say: 'Star Platinum: The World!',
      desc: 'NGỪNG THỜI GIAN 4 giây: mọi kẻ địch trong 40 m đứng im (người chơi bị đóng băng, quái và boss bị choáng; boss chỉ nửa thời gian). Chỉ Jotaro còn cử động và được +100% tấn công trong 4 giây đó.' } };
  // ---- Viego: Q đâm kiếm · E Hắc Long Phá (choáng 3 giây) · C Màn sương Suy Vong (tàng hình trong sương) · Z Giáng thế phá địa; nội tại cướp xác (heroes.js)
  SPECIALS.viego = { name: 'Kiếm Vương đâm xuyên', icon: '🗡️', kind: 'cone', cd: 6, c: '#3affc8', ui: '#6affd8', delay: 140, len: 5.2, arc: 28, dmg: 64, knock: 6, pose: ['thrust', 0.4],
    desc: 'Đâm thẳng thanh đại kiếm về phía trước 5,2 m, xuyên mọi kẻ trên đường. Kẻ trúng bị ĐÁNH DẤU 5 giây: đánh thường vào nó hồi máu bằng 5% sát thương gây ra.',
    r: { name: 'Hắc Long Phá', icon: '🐉', kind: 'viegodash', cd: 14, c: '#0e1a16', c2: '#3affc8', ui: '#6affd8', charge: 650, len: 8, time: 220, stopAt: 1, strike: 5, arc: 130, dmg: 100, knock: 10, stun: 3000, pose: ['kame', 0.85],
      desc: 'Tụ lực 0,65 giây, lướt vút tới 8 m (tự bẻ hướng vào kẻ địch gần tâm ngắm), rồi tung đòn chém rồng khí đen trước mặt (5 m, cung 130°) gây CHOÁNG 3 giây (boss một nửa).' },
    kc: { name: 'Màn sương Suy Vong', icon: '🌫️', kind: 'mistline', cd: 18, c: '#1a2a24', c2: '#3affc8', ui: '#6affd8', w: 5, dur: 6,
      desc: 'Phóng làn sương đen trải thẳng hết bản đồ theo hướng nhìn, rộng 5 m, kéo dài 6 giây. Viego đứng trong sương thì kẻ địch không nhìn thấy (ra đòn sẽ lộ diện một lúc).' },
    z: { name: 'Giáng thế phá địa', icon: '💥', kind: 'viegoslam', cd: 20, c: '#3affc8', ui: '#6affd8', delay: 650, rad: 3, range: 10, fwd: 6, dmg: 156, knock: 14, say: 'Quỳ xuống!',
      desc: 'Nhảy vồ tới kẻ địch gần tâm ngắm nhất (trong 10 m; không có ai thì nhảy tới trước 6 m), đâm mạnh kiếm xuống đất: mặt đất nứt toác, gây sát thương lớn mọi kẻ địch trong 3 m quanh Viego.' } };
  // ---- Đội trưởng Mỹ: Q Ném khiên Vibranium · E Khiên xung kích · C Thủ thế & Phản công · Z Avengers – Khiên Vibranium
  SPECIALS.captain = { name: 'Ném khiên Vibranium', icon: '🛡️', kind: 'shieldbounce', cd: 8, c: '#d8202a', c2: '#f4f4f8', ui: '#ff5a5a', range: 16, aim: 0.6, bounces: 10, bounceR: 10, dmg: 72, knock: 6, stun: 700, pose: ['throw', 0.45],
    desc: 'Ném khiên Vibranium với độ chính xác cao: khiên tự tìm kẻ địch gần hướng ngắm (không có ai trước mặt thì lao tới kẻ gần nhất trong 16 m), rồi nảy qua TẤT CẢ mục tiêu xung quanh (mỗi lần nảy tới kẻ trong 10 m, tối đa 10 kẻ), mỗi kẻ bị choáng 0,7 giây, rồi khiên tự bay về tay.',
    r: { name: 'Khiên xung kích', icon: '💨', kind: 'capcharge', cd: 8, c: '#3a7aff', c2: '#ffffff', ui: '#6a9aff', len: 10, time: 300, w: 1.8, dmg: 80, knock: 18,
      desc: 'Giơ cao khiên lao thẳng 10 m (tự bẻ hướng vào kẻ địch gần tâm ngắm), húc văng mọi kẻ trên đường sang hai bên và phá vỡ thế đỡ đòn, khiên giáp của chúng.' },
    kc: { name: 'Thủ thế & Phản công', icon: '🔰', kind: 'aegis', cd: 12, c: '#3a7aff', c2: '#ffffff', ui: '#6a9aff', dur: 2.5, arc: 140, block: 0.85, len: 6, carc: 120, dmg: 70, store: 0.8, cap: 160, knock: 16, stun: 1200,
      desc: 'Dựng khiên đỡ đòn 2,5 giây: chặn 85% sát thương đánh tới từ phía trước (cung 140°), sát thương bị chặn tích thành lực phản công. Hết giờ, Đội trưởng tung cú đập khiên hình nón 6 m cực mạnh (càng chặn nhiều càng đau), kẻ trúng mất thăng bằng – choáng 1,2 giây.' },
    z: { name: 'Avengers – Khiên Vibranium', icon: '⭐', kind: 'capnova', cd: 30, c: '#7ab8ff', c2: '#ffffff', ui: '#ffd75a', jump: 7, range: 16, fwd: 10, throwAt: 700, hitAt: 980, rad: 10, dmg: 240, knock: 16, stun: 1000, say: 'Avengers... tập hợp!',
      desc: 'Triệu hồi tinh thần chiến đấu của Avengers: Đội trưởng bật lên không trung rồi ném chiếc khiên Vibranium phát sáng xuống kẻ địch gần tâm ngắm (trong 16 m; không có ai thì xuống trước mặt 10 m). Khiên tạo vụ nổ năng lượng diện rộng 10 m, sát thương cực lớn, đánh bật và choáng 1 giây. Bất tử khi đang trên không.' } };
  // ---- Hulk: Q Thunder Clap · E Gamma Smash · C Unstoppable Rage · Z World Breaker: Cataclysm
  SPECIALS.hulk = { name: 'Thunder Clap', icon: '👏', kind: 'thunderclap', cd: 8, c: '#6adc4a', ui: '#8aff6a', delay: 280, len: 12, arc: 100, dmg: 116, knock: 30, pose: ['clap', 0.6],
    desc: 'Đập mạnh hai tay vào nhau: sóng xung kích hình nón 12 m (góc 100°) phía trước, sát thương lớn và hất văng kẻ địch.',
    r: { name: 'Gamma Smash', icon: '💥', kind: 'gammasmash', cd: 10, c: '#6adc4a', ui: '#8aff6a', range: 18, fwd: 12, delay: 700, dive: 430, vy: 13, diveV: 30, rad: 7, dmg: 122, knock: 8, up: 1100, pose: ['raise', 0.6],
      desc: 'Nhảy vút lên rồi lao xuống chỗ đang ngắm (tự bám kẻ địch trong 18 m): tạo hố va chạm 7 m, sát thương diện rộng và hất tung kẻ địch.' },
    kc: { name: 'Unstoppable Rage', icon: '😡', kind: 'gammarage', anyCc: 1, cd: 10, c: '#6adc4a', ui: '#8aff6a', dur: 5, red: 0.5,
      desc: 'Gầm thét giải phóng năng lượng Gamma trong 5 giây: giảm 50% sát thương nhận vào và miễn nhiễm mọi hiệu ứng khống chế (dùng được cả khi đang bị choáng, gỡ sạch hiệu ứng đang dính).' },
    z: { name: 'World Breaker: Cataclysm', icon: '☢️', kind: 'cataclysm', cd: 20, c: '#7aff4a', ui: '#8aff6a', charge: 700, n: 7, every: 380, rad: 15, dmg: 24, fin: 56, knock: 4, finKnock: 20, up: 1200, red: 0.5, say: 'HULK ĐẬP!',
      desc: 'Toàn thân phát sáng Gamma xanh lục, đấm xuống đất liên tiếp 7 lần: mỗi cú tạo địa chấn 15 m quanh Hulk, cú cuối mạnh gấp đôi, hất tung và đánh văng. Suốt chiêu miễn khống chế, giảm 50% sát thương nhận (vẫn đi lại được).' } };
  // ---- Người Nhện: Q Web Strike · E Đu tơ (7 lượt) · C Giác quan nhện · Z Maximum Spider Assault
  SPECIALS.spiderman = { name: 'Web Strike', icon: '🕸️', kind: 'webstrike', cd: 8, c: '#e8e8ee', c2: '#ffffff', ui: '#ff5a5a', range: 18, web: 6, dmg: 110, stun: 1200, knock: 8, zipAt: 120, hitAt: 420, missCd: 1, pose: ['shoot', 0.3],
    desc: 'Bắn tơ vào kẻ địch gần hướng ngắm nhất (trong 18 m), kéo bản thân lao vút tới và tung cú đá trên không: sát thương lớn, choáng 1,2 giây. Không có mục tiêu: hồi chiêu chỉ 1 giây.',
    r: { name: 'Đu tơ', icon: '🕷️', kind: 'webswing', cd: 8, charges: 7, gap: 300, cap: 10, c: '#e8e8ee', ui: '#ff5a5a', len: 14, time: 550, vy: 11,
      desc: 'Phóng tơ bám lên cao phía trước rồi đu người bay vút tới 14 m theo hướng nhìn (dùng được cả khi đang trên không). Đu liên tiếp được 7 lần, càng đu càng lên cao nhưng không quá 10 m so với mặt đất; dùng hết 7 lượt mới hồi chiêu 8 giây.' },
    kc: { name: 'Giác quan nhện', icon: '⚡', kind: 'spidersense', cd: 12, c: '#ff3a3a', ui: '#ff5a5a', dur: 3.5, n: 3, dash: 3.5,
      desc: 'Cảm nhận nguy hiểm trong 3,5 giây: tự động NÉ 3 đòn đánh tới (kể cả chiêu thức), mỗi lần né lướt ngang thần tốc 3,5 m ra khỏi đường đòn.' },
    z: { name: 'Maximum Spider Assault', icon: '🕷️', kind: 'spiderassault', cd: 20, c: '#f4f4f8', c2: '#ff3a3a', ui: '#ff5a5a', rad: 14, max: 6, web: 4, gather: 700, n: 12, every: 130, dmg: 8, wind: 450, brad: 8, fin: 92, knock: 16, stun: 1200, say: 'Maximum Spider!',
      desc: 'Phóng tơ lên mọi kẻ địch trong 14 m (tối đa 6), kéo chúng lại và hất bổng lên không trung, rồi tung chuỗi 12 đòn đấm đá tốc độ cao (bất tử suốt chiêu). Kết thúc bằng cú đập từ trên cao tạo vụ nổ tơ nhện 8 m: sát thương cực lớn, hất văng và choáng.' } };
  // ---- Kibutsuji Muzan: Q Huyết Tiên Loạn Vũ · E Huyết Hải Quỷ Vực · C Tái Tạo Tối Thượng · Z Quỷ Vương Giáng Thế (hoá dạng quỷ)
  SPECIALS.muzan = { name: 'Huyết Tiên Loạn Vũ', icon: '🩸', kind: 'bloodwhip', cd: 8, c: '#d81e3a', c2: '#1a0004', ui: '#ff4a5a', delay: 280, n: 3, every: 340, len: 11, arc: 150, dmg: 38.4, fin: 64, knock: 2, finKnock: 5, up: 1000, pose: ['raise', 0.5],
    desc: 'Biến hai cánh tay và lưng thành 8 XÚC TU MÁU đỏ đen, quét liên tục về phía trước 3 lần (11 m, hình quạt 150°, trúng nhiều mục tiêu): mỗi đòn 120% sát thương vật lý; đòn cuối 200% sát thương và hất tung kẻ địch 1 giây.',
    r: { name: 'Huyết Hải Quỷ Vực', icon: '🌊', kind: 'bloodpool', pose: ['smash', 0.5], cd: 12, c: '#d81e3a', c2: '#3a0008', ui: '#ff4a5a', delay: 300, rad: 7, dur: 5, every: 1000, dmg: 32, slow: 1200, slowK: 0.65, spd: 0.25,
      desc: 'Đập tay xuống đất giải phóng máu quỷ: tạo BIỂN MÁU bán kính 7 m trong 5 giây, gai và xúc tu liên tục trồi lên. Kẻ địch bên trong bị giảm 35% tốc độ di chuyển và mỗi giây chịu 100% sát thương huyết thuật. Muzan được tăng 25% tốc độ di chuyển khi đứng trong vùng máu.' },
    kc: { name: 'Tái Tạo Tối Thượng', icon: '🫀', kind: 'muzanregen', cd: 22, c: '#d81e3a', c2: '#ffd0d6', ui: '#ff4a5a', dur: 6, heal: 0.08, lowHeal: 0.12, low: 0.2, red: 0.4,
      desc: 'Kích hoạt khả năng tái tạo tối thượng trong 6 giây: mỗi giây hồi 8% máu tối đa (khi máu dưới 20%: 12%), giảm 40% sát thương nhận vào và thanh tẩy các hiệu ứng làm chậm, suy yếu.' },
    z: { name: 'Quỷ Vương Giáng Thế', icon: '👹', kind: 'demonking', cd: 30, c: '#d81e3a', c2: '#f0e6d0', ui: '#ff4a5a', form: 15, rad: 15, n: 8, first: 700, every: 330, warn: 280, hitR: 2.4, dmg: 32, fin: 112, finR: 3.6, knock: 3, finKnock: 14, slow: 2000, slowK: 0.6, heal: 0.15, say: 'Quỳ xuống trước Thủy tổ!',
      desc: 'Giải phóng toàn bộ sức mạnh quỷ: hoá DẠNG QUỶ (tóc trắng, thân thịt đỏ, xúc tu xương) trong 15 giây và triệu hồi hàng loạt xúc tu máu trồi lên khắp chiến trường (15 m quanh mình): 8 đợt sát thương, mỗi đợt 100% công kích; kẻ địch trúng từ 2 đợt trở lên bị giảm 40% tốc độ di chuyển; đợt cuối gây thêm 250% sát thương. Hồi 15% máu tối đa nếu trúng ít nhất một mục tiêu.' } };
  SPECIALS.muzandemon = { ...SPECIALS.muzan }; // dạng quỷ (sau Z): giữ nguyên Q / E / C
  // ---- David Martinez (Cyberpunk: Edgerunners): Q Sandevistan · E Pháo Tay (lướt ra sau lưng rồi bắn) · C Quickhack · Z Cyberskeleton (đổi bộ chiêu: SPECIALS.davidskel)
  SPECIALS.david = { name: 'Sandevistan: Tốc Biến', icon: '⏱️', kind: 'sandevistan', pose: ['glare', 0.5], cd: 12, c: '#5affb0', c2: '#ff4ad8', ui: '#5affb0', dur: 5, spd: 1.5, asp: 1.6, range: 9, dmg: 65, knock: 8,
    desc: 'Kích hoạt Sandevistan 5 giây: tăng 150% tốc độ di chuyển, 60% tốc độ đánh, miễn nhiễm làm chậm, để lại các PHÂN THÂN TỐC ĐỘ nhiều màu. Đòn đánh thường kế tiếp lao vút tới mục tiêu gần nhất (9 m) gây 250% công kích.',
    r: { name: 'Sandevistan: Pháo Tay', icon: '🔫', kind: 'backcannon', cd: 9, c: '#5affb0', c2: '#ff4ad8', ui: '#5affb0', range: 16, back: 1.1, god: 300, delay: 380, len: 16, w: 0.9, dmg: 130, knock: 26, stun: 500, pose: ['armcannon', 0.93],
      desc: 'Sandevistan tự động lướt vòng ra SAU LƯNG kẻ địch gần tâm ngắm nhất (trong 16 m, bất khả xâm phạm lúc lướt), cánh tay phải bung nòng pháo và bắn một phát cực mạnh: 500% công kích, xuyên mọi kẻ địch trên đường bắn 16 m, hất văng và choáng 0,5 giây. Không có mục tiêu thì không mất lượt.' },
    kc: { name: 'Quickhack: Quá Tải Hệ Thống', icon: '💻', kind: 'quickhack', cd: 15, c: '#4ad8ff', c2: '#ff3a6a', ui: '#4ad8ff', range: 18, n: 3, delay: 650, dmg: 47, slow: 2000, slowK: 0.5, silence: 1000,
      desc: 'Khoá tối đa 3 mục tiêu trong 18 m bằng hệ thống điện tử rồi tải mã độc: mỗi mục tiêu nhận 180% công kích, bị chậm 50% trong 2 giây và không thể dùng kỹ năng trong 1 giây.' },
    z: { name: 'Cyberskeleton: Hủy Diệt', icon: '🦿', kind: 'cyberskel', cd: 25, c: '#ff5a1a', c2: '#ffb02a', ui: '#ff7a2a', dur: 12, atk: 1.0, def: 0.5, spd: 0.4, rad: 9, fin: 104, finKnock: 22, wave: 0.5, say: 'Cyberskeleton… KÍCH HOẠT!',
      desc: 'Kích hoạt Cyberskeleton 12 giây: thay đổi hoàn toàn ngoại hình (bộ khung xương quân dụng khổng lồ), trường trọng lực bao quanh; +100% sát thương, +50% phòng thủ, +40% tốc độ di chuyển, đòn đánh thường tạo SÓNG XUNG KÍCH; Q / E / C / Z đổi thành chiêu Cyberskeleton. Hết giờ: đòn kết thúc nổ 800% công kích trong phạm vi lớn (9 m).' } };
  // Cyberskeleton (David sau khi biến hình): bộ chiêu thay thế, dùng qua cơ chế nhập dạng (p.poss) như Viego cướp xác. Đang biến hình: mọi sát thương ×2
  SPECIALS.davidskel = { name: 'Gravity Crush', icon: '🌀', kind: 'gravcrush', pose: ['raise', 0.6], cd: 7, c: '#ff5a1a', c2: '#b04aff', ui: '#ff7a2a', range: 14, fwd: 7, rad: 5, pull: 550, delay: 700, dmg: 45.5, knock: 4,
    desc: 'Tạo vùng trọng lực (5 m) tại kẻ địch gần tâm ngắm (trong 14 m): hút mọi kẻ địch vào trung tâm rồi nghiền nát, gây 350% công kích.',
    r: { name: 'Titan Punch', icon: '👊', kind: 'titanpunch2', cd: 6, c: '#ff5a1a', c2: '#ffe0a0', ui: '#ff7a2a', delay: 320, len: 12, w: 2.6, dmg: 58.5, knock: 10, up: 1000, pose: ['superpunch', 0.55],
      desc: 'Tung cú đấm khổng lồ tạo SÓNG XUNG KÍCH thẳng phía trước 12 m: 450% công kích và hất tung kẻ địch 1 giây.' },
    kc: { name: 'Gravity Field', icon: '🧲', kind: 'gravfield', cd: 10, c: '#b04aff', c2: '#ff5a1a', ui: '#c07aff', rad: 7, dur: 4000, every: 400, dmg: 4, slow: 700, slowK: 0.3,
      desc: 'Tạo trường trọng lực 7 m quanh chỗ đứng trong 4 giây: kẻ địch bên trong bị chậm 70% và chịu sát thương nhỏ liên tục.' },
    z: { name: "David's Last Stand", icon: '💥', kind: 'laststand', cd: 1, c: '#ff3a1a', c2: '#ffe27a', ui: '#ff5a2a', charge: 900, rad: 11, dmg: 156, knock: 34, say: 'Đây là… ĐÒN CUỐI CÙNG!',
      desc: 'Dồn toàn bộ năng lượng Cyberskeleton vào một đòn tấn công diện rộng (11 m) gây 1200% công kích, rồi kết thúc trạng thái Cyberskeleton.' } };
  // ---- Sanji Z: Ifrit Jambe – chân lửa xanh trắng; hết giờ (hoặc bấm Z lần nữa) tung Boeuf Burst kết liễu
  SPECIALS.cook.z = { name: 'Ifrit Jambe', icon: '💙', kind: 'ifrit', cd: 20, c: '#7ad8ff', c2: '#ffffff', ui: '#8ae0ff', dur: 8, sk: 0.5, spd: 0.4, asp: 1.4, kick: 0.4, red: 0.3, range: 16, rad: 4.8, dmg: 100, knock: 14, up: 1100, say: 'Ifrit Jambe!',
    desc: 'Chân Sanji bùng LỬA XANH TRẮNG trong 8 giây: +50% sát thương kỹ năng, +40% tốc độ di chuyển và tốc độ đánh, giảm 30% sát thương nhận vào, mỗi đòn đánh thường kèm thêm một cú đá lửa. Hết giờ (hoặc bấm Z lần nữa): BOEUF BURST – biến mất trong tích tắc, hiện ra phía trên kẻ địch gần nhất (16 m) và đá thẳng xuống, nổ lửa xanh trắng 4,8 m hất tung kẻ địch.' };
  // ---- Okkotsu Yuta (Chú thuật hồi chiến – Chú thuật sư đặc cấp): Q Chú Lực Trảm (chém ngược lần 2) · E Rika: Giải Phóng · C Phản Chuyển Thuật Thức · Z Lãnh Địa Chân Nhân Ái
  SPECIALS.yuta = { name: 'Katana: Chú Lực Trảm', icon: '🗡️', kind: 'yutadash', pose: ['dashslash', 0.3], cd: 7, c: '#b04aff', c2: '#5ac8ff', ui: '#c88aff', charges: 2, gap: 300, win: 4000, len: 7, time: 190, w: 1.8, dmg: 34, cursed: 10, knock: 4, haste: 0.15, hasteDur: 2,
    desc: 'Lướt tới 7 m, chém xuyên qua mọi kẻ địch trên đường: sát thương vật lý + chú lực (né được chiêu trong lúc lướt); lưỡi kiếm sáng xanh, để lại vệt chú lực. Trúng tướng địch: +15% tốc độ di chuyển 2 giây. Trong 4 giây có thể bấm lại để CHÉM NGƯỢC thêm một lần (hết 4 giây hoặc chém xong mới bắt đầu hồi chiêu).',
    r: { name: 'Rika: Giải Phóng', icon: '👹', kind: 'rikapunch', cd: 16, c: '#f0ecf4', c2: '#b04aff', ui: '#d8b0ff', range: 9, arc: 80, delay: 420, dmg: 52, cursed: 16, up: 650, knock: 6, dur: 3000, every: 500, tick: 8, exec: 0.3, execDmg: 60, execKnock: 14, leash: 14, pose: ['raise', 0.5],
      desc: 'Triệu hồi RIKA sau lưng: cánh tay khổng lồ vươn ra đấm cực mạnh vào kẻ địch phía trước gần nhất (9 m): sát thương vật lý + chú lực, hất tung nhẹ. Rika tiếp tục cào xé mục tiêu trong 3 giây; mục tiêu dưới 30% máu thì Rika tung ĐÒN KẾT LIỄU.' },
    kc: { name: 'Phản Chuyển Thuật Thức', icon: '💠', kind: 'rct', cd: 20, c: '#bfe8ff', c2: '#ffffff', ui: '#cfefff', self: 0.2, ally: 0.1, rad: 8, rika: 0.15, anyCc: 1,
      desc: 'Đảo chú lực âm thành dương: hồi 20% máu tối đa, hồi 10% máu tối đa cho đồng minh trong 8 m và giải trừ một hiệu ứng bất lợi (choáng, đóng băng, trói, câm lặng, làm chậm, chảy máu, suy yếu) – dùng được cả khi đang bị choáng / đóng băng / câm lặng. Nếu RIKA đang hiện diện (sau E hoặc trong Z), Yuta hồi thêm 15% máu.' },
    z: { name: 'Lãnh Địa Triển Khai: Chân Nhân Ái', icon: '💍', kind: 'yutadomain', cd: 25, c: '#b04aff', c2: '#f0ecf4', ui: '#d8a0ff', dur: 12, rad: 13, first: 1000, every: 1800, rikaEvery: 1100, rikaR: 7, rikaDmg: 9, rikaKnock: 2, fin: 70, finRika: 35, finKnock: 18,
      techs: [{ id: 'stop', name: 'Chú Ngôn: Đứng Im!', dmg: 14, stun: 1100, delay: 220 }, { id: 'blast', name: 'Chú Ngôn: Nổ Tung!', dmg: 24, knock: 8, delay: 320 }, { id: 'granite', name: 'Granite Blast', dmg: 28, knock: 10, delay: 420 }, { id: 'flash', name: 'Hắc Thiểm', dmg: 18, crit: 1, delay: 200 }],
      say: 'Lãnh địa triển khai… Chân Nhân Ái!',
      desc: 'Bành trướng LÃNH ĐỊA KÍN bán kính 13 m trong 12 giây: kẻ địch đang ở trong bị giam lại, không thể thoát ra; hàng ngàn thanh katana cắm khắp mặt đất. Mỗi 1,8 giây Yuta rút một thanh kiếm chứa THUẬT THỨC SAO CHÉP ngẫu nhiên (Chú Ngôn "Đứng im!" làm choáng · Chú Ngôn "Nổ tung!" · Granite Blast · Hắc Thiểm chí mạng) – TRÚNG CHẮC CHẮN mọi kẻ địch trong lãnh địa. RIKA hiện nguyên hình bên cạnh, liên tục cào kẻ địch gần nhất. Kết thúc: "THANH KIẾM ĐỊNH MỆNH" – nhát chém khổng lồ, Rika đánh úp từ phía sau thành đòn hợp kích cực mạnh.' } };
  const SIG_WEAPON = {
    scout: 'odmblades', bladecaptain: 'odmblades',
    orangegi: 'kigauntlet', gokuape: 'ssj4fist', prince: 'saiyanglove', 
    strawhat: 'hakifist', threeblade: 'enma', cook: 'blackleg',
    foxninja: 'ninjakunai', avenger: 'kusanagi', crowcloak: 'ninjakunai', copyninja: 'ninjakunai',
    waterblade: 'nichirin', thunder: 'thunderblade', soundpillar: 'soundcleaver',
    obrakhan: 'starcleaver', obrakhancore: 'corefist', aki: 'akisword', akigun: 'gunfiend',
    toji: 'tojidagger', satoru: 'infinityhand', muzan: 'muzanclaw', muzandemon: 'muzanclaw', moonblade: 'moonblade', moonbladex: 'moonblade', david: 'cyberfist', davidskel: 'cyberfist', yuta: 'yutakatana', jinwoo: 'kamish', chainsaw: 'chainsawarm', chainsawdevil: 'chainsawarm', kaido: 'hassaikai', sukuna: 'cursedhand', geto: 'getohand', gokublack: 'blackfist', broly: 'brolyfist', jiren: 'jirenfist', gokussj4: 'ssj4fist', thor: 'mjolnir', phigiap: 'jetfist', superman: 'steelfist', akaza: 'demonfist', sylas: 'shackles', yasuo: 'yasuosword', yone: 'yonesword', lucius: 'lucspear', yangjian: 'yjspear', qinshi: 'qingloves', quanvu: 'guandao', ichigo: 'zangetsu', viego: 'viegoblade', captain: 'capshield', hulk: 'gammafist', spiderman: 'webfist', saitama: 'okfist', deku: 'ofafist', jotaro: 'orafist', ekko: 'ekkoblade', monkeyking: 'ruyistaff', chaukungfu: 'kungfufist', leesin: 'monkwrap', zed: 'zedblade', alistar: 'cowhoof', thachphong: 'daidao', honglien: 'thietphien',
  };
  // ---- Kaido (Bách Thú): Q Raimei Hakke · E Toàn Phong Chùy · C Thunder Bagua Guard · Z hoá rồng xanh (đổi bộ chiêu: SPECIALS.kaidodragon)
  SPECIALS.kaido = { name: 'Raimei Hakke (Bát Quái Lôi Minh)', icon: '⚡', kind: 'raimei', cd: 8, c: '#8a4aff', c2: '#ff2a4a', ui: '#b48aff', charge: 350, time: 170, len: 14, reach: 1.7, rad: 4.2, dmg: 145, knock: 26, up: 1000, pose: ['smash', 0.86],
    desc: 'Bao phủ chùy Hassaikai bằng HAKI BÁ VƯƠNG, lao tới với tốc độ cực nhanh (tối đa 14 m) rồi giáng một cú ĐẬP SẤM SÉT xuống kẻ địch: nổ rộng hơn 4 m, sát thương cực lớn, hất tung và đánh văng. Miễn khống chế khi ra chiêu.',
    r: { name: 'Toàn Phong Chùy', icon: '🌪️', kind: 'kdwhirl', cd: 10, c: '#8a6ae8', c2: '#e6dcff', ui: '#b7a0ff', charge: 500, spin: 22, spinR: 4.6, len: 15, travel: 1080, every: 180, rad: 4.2, dmg: 9, boom: 8, fin: 95, knock: 18, up: 900, pose: ['chainspin', 0.75],
      desc: 'Xoay người vung chùy tạo ra LUỒNG GIÓ XOÁY KHỔNG LỒ lao thẳng 15 m, cuốn mọi kẻ địch trên đường đi về phía trước, rồi PHÁT NỔ thành sóng xung kích 8 m: sát thương diện rộng, hất tung và đánh văng.' },
    kc: { name: 'Thunder Bagua Guard (Lôi Minh Phòng Ngự)', icon: '🛡️', kind: 'baguaguard', cd: 10, c: '#8a4aff', c2: '#ff2a4a', ui: '#b48aff', dur: 3, red: 0.7, gap: 800, rad: 6, cdmg: 24, fin: 60, knock: 18,
      desc: 'Bao phủ cơ thể bằng HAKI BÁ VƯƠNG, dựng chùy chắn trước mặt 3 giây: giảm 70% sát thương nhận vào, miễn khống chế. Bị đánh trúng thì PHẢN KÍCH bằng luồng sấm sét 6 m đẩy lùi kẻ địch (0,8 giây một lần); hết giờ sấm sét bùng nổ thêm một lần cực mạnh.' },
    z: { name: 'Thanh Long Hoá Thân', icon: '🐉', kind: 'kdform', cd: 30, c: '#3d8fe0', c2: '#bfe4ff', ui: '#7ac0ff', dur: 17, charge: 900, rad: 10, dmg: 60, knock: 16, up: 800, def: 0.25, spd: 0.2, hitR: 1.5, hitH: 4.6, say: 'Hãy nhìn đây… sức mạnh của RỒNG!',
      desc: 'Hoá thành RỒNG XANH KHỔNG LỒ trong 17 giây (sóng chấn động 10 m lúc biến hình): +25% phòng thủ, +20% tốc chạy. Đòn đánh thường thành KHẠC CẦU LỬA nổ từ xa và Q / E / C đổi thành chiêu của rồng: Q Tatsumaki – xoay thân thành lốc khổng lồ hút kẻ địch vào tâm · E Hakai – luồng năng lượng hủy diệt xuyên thấu rồi phát nổ · C Dragon Scales – vảy rồng giảm sát thương và phản đòn.' } };
  // Kaido dạng rồng (Z): bộ chiêu thay thế, dùng qua cơ chế nhập dạng (p.poss) như Cyberskeleton
  SPECIALS.kaidodragon = { name: 'Tatsumaki (Long Quyển Phong)', icon: '🌪️', kind: 'kdtornado', cd: 8, c: '#5aa8e8', c2: '#cfeaff', ui: '#7ac0ff', charge: 350, dur: 3000, every: 200, rad: 11, pull: 0.3, core: 2, dmg: 13, fin: 75, knock: 16, up: 900,
    desc: 'Xoay chuyển thân rồng thành CƠN LỐC KHỔNG LỒ bán kính 11 m trong 3 giây (vẫn bay đi được, lốc đi theo): HÚT kẻ địch vào tâm và gây sát thương liên tục, cuối cùng hất tung tất cả. Boss không bị hút.',
    r: { name: 'Hakai (Phá Hoại)', icon: '☄️', kind: 'kdhakai', cd: 8, c: '#ff5a1a', c2: '#ffc23a', ui: '#ff8a4a', charge: 900, len: 28, min: 10, over: 5, w: 2, travel: 180, dmg: 100, knock: 8, rad: 9, fin: 120, finKnock: 22, up: 900, pose: ['roarup', 0.9],
      desc: 'Tích tụ năng lượng trong miệng 0,9 giây rồi phóng LUỒNG NĂNG LƯỢNG HỦY DIỆT cực lớn (tối đa 28 m), xuyên qua mọi kẻ địch và PHÁT NỔ 9 m khi chạm đất, hất tung tất cả.' },
    kc: { name: 'Dragon Scales (Long Lân Thiết Giáp)', icon: '🐲', kind: 'kdscales', cd: 10, c: '#3d8fe0', c2: '#bfe4ff', ui: '#7ac0ff', dur: 5, red: 0.55, refl: 0.4, reach: 40,
      desc: 'Lớp vảy rồng PHÁT SÁNG trong 5 giây: giảm 55% sát thương nhận vào và PHẢN LẠI 40% sát thương gốc cho kẻ tấn công.' } };
  // ---- Ryomen Sukuna (Vua Lời Nguyền): Q Giải · E Bát · C Chú Lực Phòng Ngự · Z Phục Ma Ngự Trù Tử
  SPECIALS.sukuna = { name: 'Giải (Dismantle)', icon: '✂️', kind: 'dismantle', cd: 7, c: '#ff2a3a', c2: '#ffffff', ui: '#ff5a6a', range: 14, at: 90, len: 12, dmg: 88, knock: 6, pose: ['shoot', 0.35],
    desc: 'Phẩy tay phóng một nhát chém VÔ HÌNH cực nhanh vào kẻ địch gần tâm ngắm nhất (14 m) – trúng gần như tức thì, sát thương lớn. Không có mục tiêu: nhát chém cắt thẳng 12 m về phía trước.',
    r: { name: 'Bát (Cleave)', icon: '🔪', kind: 'cleave', cd: 11, c: '#ff2a3a', c2: '#2a0008', ui: '#ff5a6a', n: 6, every: 90, delay: 150, len: 9, arc: 100, dmg: 14, knock: 2, pose: ['slash', 0.6],
      desc: 'Tung 6 nhát chém liên tiếp theo hình quạt 100° (9 m) trước mặt, cắt xuyên mọi kẻ địch bên trong.' },
    kc: { name: 'Chú Lực Phòng Ngự', icon: '🛡️', kind: 'cursedguard', cd: 16, c: '#c81e2a', c2: '#2a0008', ui: '#ff5a6a', pct: 0.12, red: 0.35, dur: 4,
      desc: 'Chú lực đỏ thẫm bao phủ cơ thể trong 4 giây: lá chắn bằng 12% máu tối đa và giảm 35% sát thương nhận vào.' },
    z: { name: 'Lãnh Địa Triển Khai: Phục Ma Ngự Trù Tử', icon: '⛩️', kind: 'malevolent', cd: 30, c: '#d01828', c2: '#1a0004', ui: '#ff4a5a', dur: 6, rad: 14, every: 300, first: 600, dmg: 8, say: 'Lãnh địa triển khai… Phục Ma Ngự Trù Tử!',
      desc: 'Triển khai lãnh địa KHÔNG CẦN VÁCH NGĂN bán kính 14 m quanh chỗ đứng trong 6 giây: điện thờ quỷ dữ hiện lên sau lưng, cứ 0,3 giây vô số nhát Giải và Bát chém trúng chắc chắn MỌI kẻ địch bên trong.' } };
  // ---- Black Goku (Hắc Không): Q Hắc Quyền · E Lưỡi Hái Hắc Ám · C Thần Khí Hắc Ám · Z Super Saiyan Rosé
  SPECIALS.gokublack = { name: 'Lưỡi Dao Thần Khí', icon: '🗡️', kind: 'handblade', cd: 18, c: '#ff4aa8', c2: '#ffd0f0', ui: '#ff7ac0', dur: 10, atk: 1, pose: ['raise', 0.5],
    desc: 'Dồn thần khí vào bàn tay phải, hoá thành LƯỠI DAO NĂNG LƯỢNG MÀU HỒNG: tăng 100% sát thương mọi đòn đánh và chiêu thức trong 10 giây, đòn thường chuyển thành chém.',
    r: { name: 'Phân Thân Thần Khí', icon: '👥', kind: 'blackclones', cd: 10, c: '#ff4aa8', c2: '#ffd0f0', ui: '#ff7ac0', range: 16, len: 7, n: 8, at: 550, every: 60, ring: 5, rad: 2.6, dmg: 13, fin: 46, knock: 12, steal: 0.5, pose: ['scream', 0.6],
      desc: 'Tạo ra 8 PHÂN THÂN NĂNG LƯỢNG MÀU HỒNG vây quanh kẻ địch gần tâm ngắm nhất (16 m), đồng loạt lao vào chém từ mọi hướng rồi nổ tung hất văng, gây sát thương lớn. Goku Black HỒI MÁU bằng 50% sát thương gây ra. Không có mục tiêu: phân thân tấn công điểm cách 7 m phía trước.' },
    kc: { name: 'Lưỡi Hái Xé Không Gian', icon: '🌙', kind: 'riftscythe', cd: 15, c: '#ff4aa8', c2: '#1a0a1a', ui: '#ff7ac0', at: 450, len: 9, arc: 170, dmg: 70, knock: 6, n: 40, ahead: 6, rad: 40, open: 900, every: 500, ticks: 8, rdmg: 20,
      desc: 'Tạo LƯỠI HÁI NĂNG LƯỢNG HỒNG khổng lồ chém rách không gian (170°, 9 m), để lại 40 VẾT NỨT KHÔNG GIAN rải khắp vùng 40 m. Trong 4 giây, các vết nứt liên tục phóng nhát chém vào mọi kẻ địch trong vùng 40 m (mỗi 0,5 giây), gây sát thương cực lớn.' },
    z: { name: 'Super Saiyan Blue Tóc Hồng', icon: '🔥', kind: 'redblue', cd: 3, c: '#2aa8ff', c2: '#ff4aa8', ui: '#ff5a6a', charge: 700, say: 'Đây mới là sức mạnh của thần!',
      desc: 'Biến hình SUPER SAIYAN BLUE với mái tóc HỒNG và hào quang xanh: +100% sát thương, +50% phòng thủ, +20% máu và tốc chạy. KHÔNG giới hạn thời gian – bấm Z lần nữa để trở về dạng thường.' } };
  // ---- Broly (Saiyan Huyền Thoại): Q Cuồng Nộ Bạo Kích · E Eraser Cannon · C Legendary Defense · Z Gigantic Roar (Legendary Super Saiyan)
  SPECIALS.broly = { name: 'Gigantic Rampage', icon: '👊', kind: 'rampage', cd: 8, c: '#5aff3a', c2: '#d8ffb0', ui: '#8aff6a', len: 10, time: 280, n: 6, every: 130, reach: 1.6, rad: 2.4, dmg: 8, wind: 320, boomR: 5, fin: 76, knock: 26, up: 700, pose: ['scream', 0.3],
    desc: 'Broly bùng nổ khí tức xanh lục, lao đến kẻ địch (10 m) tung CHUỖI 6 ĐẤM liên hoàn, kết thúc bằng cú đấm NGHIỀN NÁT MẶT ĐẤT: nổ rộng 5 m, hất tung, sát thương cực lớn. Miễn khống chế khi ra chiêu.',
    r: { name: 'Eraser Nova', icon: '🟢', kind: 'eranova', cd: 10, c: '#5aff3a', c2: '#e8ffd0', ui: '#8aff6a', charge: 1000, fly: 550, range: 26, fwd: 12, rad: 8, dmg: 140, knock: 24, up: 800, endFx: 1, pose: ['quakecharge', 1.2],
      desc: 'Tạo QUẢ CẦU NĂNG LƯỢNG XANH khổng lồ trên tay rồi NÉM xuống chiến trường, vào chỗ kẻ địch gần tâm ngắm (26 m; không có thì trước mặt 12 m): VỤ NỔ HUỶ DIỆT rộng 8 m, hất tung, sát thương cực lớn.' },
    kc: { name: 'Legendary Defense', icon: '🛡️', kind: 'legenddef', cd: 10, c: '#5aff3a', c2: '#d8ffb0', ui: '#8aff6a', dur: 4, red: 0.4, rad: 5.5, dmg: 12, knock: 24,
      desc: 'Broly GẦM LÊN giải phóng khí tức cuồng nộ: sóng khí xanh đẩy lùi mọi kẻ địch trong 5,5 m; trong 4 giây giảm 40% sát thương nhận vào và miễn mọi hiệu ứng khống chế.' },
    z: { name: 'Gigantic Roar', icon: '💥', kind: 'lssj', cd: 3, c: '#5aff3a', c2: '#d8ffb0', ui: '#8aff6a', charge: 900,
      desc: 'Gầm lên hoá LEGENDARY SUPER SAIYAN toàn diện: tóc xanh lục dựng ngược, mắt trắng dã, cơ bắp phình to xé toạc giáp ngực. +100% sát thương, +50% phòng ngự, +30% máu. Biến hình KHÔNG có thời gian hết hiệu lực – bấm Z lần nữa để trở về dạng thường.' } };
  // ---- Jiren (Vũ trụ 11): Q Power Impact · E Omegaheat Magnetron · C Ki Khí Tuyệt Đối · Z Power Rush
  SPECIALS.jiren = { name: 'Power Impact', icon: '👊', kind: 'powerimpact', cd: 8, c: '#ff3a3a', c2: '#ffd8d0', ui: '#ff6a5a', at: 450, len: 20, arc: 70, dmg: 151, knock: 40, up: 600, pose: ['superpunch', 1.0],
    desc: 'Jiren dồn toàn bộ sức mạnh vào nắm đấm rồi tung cú đấm tạo SÓNG XUNG KÍCH khổng lồ (20 m): PHÁ VỠ phòng thủ (khiên, giáp, thế đỡ, giảm sát thương), đánh bay và hất tung kẻ địch, sát thương cực lớn.',
    r: { name: 'Omegaheat Magnetron', icon: '🔴', kind: 'omega', cd: 10, c: '#ff2a2a', c2: '#ffd8d0', ui: '#ff6a5a', charge: 250, hold: 2, tier: [1, 1.5, 2, 2.5, 3], tierW: 0.2, tierR: 1.25, len: 30, w: 2.4, dmg: 90, dmg2: 46, boomR: 7, knock: 20, endFx: 1, pose: ['omegahold', 1.2],
      desc: 'GIỮ phím giơ hai tay tích năng lượng đỏ qua 5 TẦNG (mỗi tầng 0,5 giây), THẢ ra để phóng CHÙM KHÍ CÔNG xuyên mọi kẻ địch trên đường 30 m rồi PHÁT NỔ ở cuối đường. Sát thương nhân 1 · 1,5 · 2 · 2,5 · 3 lần theo tầng; quả cầu, chùm và vụ nổ to dần (nổ 7 m tới 12 m).' },
    kc: { name: 'Ki Khí Tuyệt Đối', icon: '🛡️', kind: 'absoluteki', cd: 10, c: '#ff3a3a', c2: '#ffd8d0', ui: '#ff6a5a', dur: 5, red: 0.6, pct: 0.12, rad: 6, dmg: 14, push: 5,
      desc: 'Giải phóng khí tức FULL POWER bao phủ toàn thân: đẩy lùi mọi kẻ địch trong 6 m; trong 5 giây có lớp giáp năng lượng (12% máu tối đa), giảm 60% sát thương nhận vào và miễn mọi hiệu ứng khống chế.' },
    z: { name: 'Power Rush: Limit Breaker', icon: '💥', kind: 'powerrush', cd: 20, c: '#ff2a2a', c2: '#ffd8d0', ui: '#ff6a5a', range: 18, fwd: 5, n: 15, every: 130, rad: 2.4, dmg: 7.8, wind: 500, boomR: 9, fin: 169, knock: 40, up: 900,
      desc: 'Jiren vượt giới hạn: lao đi cực nhanh áp sát mục tiêu (18 m), liên tục tung 15 cú ĐẤM, ĐÁ đan xen từ mọi phía rồi kết thúc bằng CÚ ĐẤM NĂNG LƯỢNG KHỔNG LỒ, vụ nổ đỏ 9 m bao trùm chiến trường: sát thương cực lớn. Không thể bị đánh trúng trong lúc ra chiêu.' } };
  // ---- Thanos (id obrakhan) – Dạng 1: Q sóng chém · E áp sát chém liên hoàn + bổ đao · C dựng đao đỡ rồi phản công · Z ném đao, đeo Găng Tay Vô Cực (đổi bộ chiêu: SPECIALS.obrakhancore)
  SPECIALS.obrakhan = { name: 'Titan Cleave', icon: '🌙', kind: 'obwave', cd: 7, c: '#b06aff', c2: '#e8d4ff', ui: '#c08aff', charge: 380, len: 30, w: 3.4, ms: 620, dmg: 140, knock: 20,
    desc: 'Vung đại đao chém ngang cực mạnh, phóng một SÓNG CHÉM NĂNG LƯỢNG rộng gần 7 m bay thẳng 30 m về phía trước, xuyên và hất văng mọi kẻ địch trên đường.',
    r: { name: 'Blade Execution', icon: '⚔️', kind: 'obexec', cd: 10, c: '#b06aff', c2: '#e8d4ff', ui: '#c08aff', len: 14, time: 260, reach: 1.9, rad: 4, n: 5, every: 140, dmg: 26, wind: 320, fin: 120, finRad: 5, knock: 20, up: 650, stun: 500,
      desc: 'Lao tới áp sát mục tiêu (tối đa 14 m), tung 5 nhát chém liên hoàn khiến kẻ địch khựng lại, rồi nâng đao BỔ XUỐNG cực mạnh: nứt đất 5 m, choáng và hất tung.' },
    kc: { name: "Titan's Defense", icon: '🛡️', kind: 'obguard', cd: 11, c: '#b06aff', c2: '#e8d4ff', ui: '#c08aff', win: 1200, wind: 220, len: 6.5, arc: 160, dmg: 90, fin: 150, knock: 32, up: 700,
      desc: 'Dựng đại đao trước người trong 1,2 giây: chặn hoàn toàn mọi đòn đánh. Ngay khi đỡ được đòn (hoặc hết thế thủ), PHẢN CÔNG bằng một nhát chém rộng 6,5 m hất văng kẻ địch; đỡ trúng đòn thì nhát phản công mạnh hơn.' },
    z: { name: 'Infinity Gauntlet Awakening', icon: '🟣', kind: 'obcore', cd: 40, c: '#ffa62a', c2: '#fff0b8', ui: '#ffbe5a', charge: 1300, throwAt: 260, len: 26, w: 1.6, ms: 520, tdmg: 80, knock: 22, dur: 3600, atk: 1, def: 0.3, rad: 7, dmg: 40, up: 500, say: 'Găng Tay Vô Cực… đến đây!',
      desc: 'Ném đại đao xuyên thẳng 26 m về phía trước rồi triệu hồi GĂNG TAY VÔ CỰC đeo vào tay, chuyển sang Dạng 2: +100% tấn công, +30% phòng thủ, không giới hạn thời gian. Q / E / C đổi hoàn toàn: Q Power Stone · E Space Stone · C Infinity Snap. Bấm Z lần nữa để trở về dạng thường (lúc đó Z mới hồi chiêu).' } };
  // Thanos dạng Găng Tay Vô Cực: bộ chiêu sau khi bấm Z
  SPECIALS.obrakhancore = { name: 'Power Stone: Cosmic Impact', icon: '👊', kind: 'obquake', cd: 8, c: '#a22cff', c2: '#e6c0ff', ui: '#b85aff', charge: 600, rad: 12, dmg: 120, knock: 22, up: 750, stun: 500,
    desc: 'Dồn sức mạnh Đá Sức Mạnh vào nắm đấm (0,6 giây) rồi ĐẤM XUỐNG MẶT ĐẤT: vụ nổ phạm vi 12 m quanh người, choáng 0,5 giây và hất tung mọi kẻ địch.',
    r: { name: 'Space Stone: Dimensional Collapse', icon: '🌀', kind: 'obrift', cd: 14, c: '#2a7aff', c2: '#a8d8ff', ui: '#5a9aff', range: 20, fwd: 11, rad: 15, delay: 1500, n: 4, every: 300, tick: 8, fin: 150, finRad: 5.5, knock: 14, up: 600,
      desc: 'Dùng Đá Không Gian mở CỔNG KHÔNG GIAN tại chỗ kẻ địch gần tâm ngắm: hút TẤT CẢ kẻ địch trong 15 m vào một điểm suốt 1,5 giây rồi nghiền ép, gây sát thương cực lớn.' },
    kc: { name: 'Infinity Snap', icon: '💥', kind: 'obdoom', cd: 20, c: '#ffa62a', c2: '#fff0b8', ui: '#ffbe5a', charge: 1100, rad: 70, ms: 1300, dmg: 260, knock: 30, up: 700, say: 'Ta là… tất yếu.',
      desc: 'Giơ Găng Tay đủ 6 Viên Đá rồi BÚNG TAY (1,1 giây, không thể bị ngắt), giải phóng LÀN SÓNG HỦY DIỆT lan khắp chiến trường 70 m: mọi kẻ địch bị quét trúng chịu sát thương cực lớn và bị thổi bay.' },
    z: { name: 'Trở Về Dạng Thường', icon: '🗿', kind: 'obrevert', cd: 1, c: '#b06aff', c2: '#e8d4ff', ui: '#c08aff', desc: 'Cất Găng Tay Vô Cực, cầm đại đao và trở về dạng thường.' } };
  // ---- Aki Hayakawa (id aki) – Dạng 1 Thợ Săn Quỷ: Q Kon (Quỷ Cáo khổng lồ cắn) · E Curse Nail (lướt tới, rút kiếm đâm 6 nhát) · C Future Sight · Z Gun Fiend (đổi bộ chiêu: SPECIALS.akigun)
  SPECIALS.aki = { name: 'Kon (Quỷ Cáo)', icon: '🦊', kind: 'cone', cd: 9, c: '#ff5a3a', c2: '#ffe0c8', ui: '#ff7a5a', delay: 420, len: 14, arc: 90, dmg: 130, knock: 24, eff: { stun: 700 },
    desc: 'KON! Đầu Quỷ Cáo khổng lồ (dài hơn 15 m) lao tới há miệng đớp sập hai hàm răng lên mọi kẻ địch phía trước 14 m: sát thương lớn, choáng 0,7 giây và hất văng.',
    r: { name: 'Curse Nail (Đinh Nguyền Rủa)', icon: '🗡️', kind: 'akirush', cd: 10, c: '#ff3a4a', c2: '#ffe0e4', ui: '#ff6a7a', range: 14, dash: 220, draw: 200, n: 6, every: 130, reach: 1.5, rad: 1.8, dmg: 24, fin: 64, stun: 320, knock: 12, eff: { bleed: 5000 },
      desc: 'Tra kiếm vào vỏ, lướt tới kẻ địch gần tâm ngắm trong 14 m, rút kiếm rồi đâm liên tiếp 6 nhát làm khựng mục tiêu: nhát thứ 6 đóng lời nguyền, sát thương lớn, đẩy lùi và gây chảy máu 5 giây.' },
    kc: { name: 'Future Sight (Tầm Nhìn Tương Lai)', icon: '👁️', kind: 'spidersense', cd: 14, c: '#7aa8ff', ui: '#9ac0ff', dur: 5, n: 99, dash: 3.5, counter: 0.5, txt: '👁️ NHÌN THẤY TRƯỚC', say: '👁️ Tầm Nhìn Tương Lai: né mọi đòn, né xong +50% sát thương',
      desc: 'Dùng Quỷ Tương Lai nhìn trước chuyển động đối thủ: trong 5 giây né mọi đòn đánh (mỗi lần né lướt ngang 3,5 m); né được đòn thì phản công mạnh hơn: +50% sát thương trong 2,5 giây.' },
    z: { name: 'Gun Fiend Transformation', icon: '🔫', kind: 'akigun', cd: 40, c: '#ff4a4a', c2: '#ffd0c0', ui: '#ff7a6a', charge: 900, dur: 3600, atk: 1, def: 0.2, rad: 6, dmg: 30, knock: 14, up: 400, hitR: 2.6, hitH: 9.6,
      say: 'Quỷ Súng… ta chiếm lấy!',
      desc: 'Bị Quỷ Súng chiếm lấy cơ thể, Aki biến thành Quỷ Súng khổng lồ cao 10 m mọc đầy súng (dễ bị bắn trúng hơn), đánh thường chuyển thành bắn súng không hết đạn: +100% tấn công, +20% phòng thủ, không giới hạn thời gian. Q / E / C đổi hoàn toàn sang chiêu súng. Bấm Z lần nữa để trở về (lúc đó Z mới hồi chiêu 40 giây).' } };
  // Aki dạng Quỷ Súng: bộ chiêu sau khi bấm Z (đánh thường bắn súng, không hết đạn)
  SPECIALS.akigun = { name: 'Bullet Storm (Bão Đạn)', icon: '💥', kind: 'cone', cd: 9, c: '#ffb040', c2: '#fff0c8', ui: '#ffc070', delay: 0, len: 20, arc: 110, dmg: 14, knock: 2, hits: 12, every: 90, pose: ['gunfire', 1.25],
    desc: 'Mọi nòng súng trên hai tay khai hỏa liên tục 12 loạt, trút đạn xuống toàn bộ vùng 20 m trước mặt.',
    r: { name: 'Doomsday Missile (Tên Lửa Tận Thế)', icon: '🚀', kind: 'gunmissile', cd: 10, c: '#ff8a3a', c2: '#fff0c8', ui: '#ffa860', charge: 1000, range: 40, fwd: 22, speed: 36, flyMin: 450, flyMax: 1100, lock: 0.6, rad: 6, dmg: 198, knock: 24, up: 700, eff: { stun: 500, bleed: 3000 }, endFx: 'none', pose: ['raise', 1.25],
      desc: 'Triệu hồi tên lửa khổng lồ trên vai, tích tụ hỏa lực 1 giây (không bị ngắt) rồi phóng vào kẻ địch gần tâm ngắm trong 40 m: tên lửa bám theo mục tiêu, vòng ngắm đỏ báo chỗ rơi và chốt vị trí ở cuối đường bay, nổ 6 m gây sát thương cực lớn, choáng 0,5 giây, hất tung và thiêu cháy.' },
    kc: { name: 'Gunfire Barrage (Mưa Đạn)', icon: '🌪️', kind: 'gunbarrage', cd: 16, c: '#ff8a3a', c2: '#fff0c8', ui: '#ffa860', delay: 300, dur: 7, every: 250, rad: 25, dmg: 13.2, knock: 1,
      desc: 'Dang hai tay xoay tít người, mọi nòng súng khai hỏa liên tục xung quanh suốt 7 giây: vùng đạn bao phủ bán kính 25 m, mọi kẻ địch bên trong trúng đạn 4 lần mỗi giây. Không bị ngắt, vẫn di chuyển được trong lúc bắn.' },
    z: { name: 'Trở Về Dạng Người', icon: '🧍', kind: 'akirevert', cd: 1, c: '#ff4a4a', c2: '#ffd0c0', ui: '#ff7a6a', desc: 'Thoát khỏi Quỷ Súng, cầm lại kiếm và trở về dạng người.' } };
  // ---- Goku SSJ4: Q Dragon Fist · E 10x Kamehameha · C Saiyan Instinct · Z hoá Khỉ Đột Khổng Lồ (đổi bộ chiêu: SPECIALS.gokuape)
  SPECIALS.gokussj4 = { name: 'Dragon Fist', icon: '🐲', kind: 'dragonfist', cd: 8, c: '#ffc020', c2: '#fff0a0', ui: '#ffd85a', dash: 7, len: 15, time: 300, w: 1.6, dmg: 90, knock: 24, pose: ['dashpunch', 0.6],
    desc: 'Goku lao tới (tối đa 7 m) tung CÚ ĐẤM RỒNG: con rồng năng lượng vàng xuyên thẳng qua mọi kẻ địch trên đường dài 15 m, gây sát thương lớn và đánh văng.',
    r: { name: '10x Kamehameha', icon: '🔴', kind: 'beam', cd: 10, c: '#ff3020', ui: '#ff6a4a', charge: 150, hold: 3, len: 34, w: 2.3, wMax: 3.4, dmg: 94, dmgMax: 195, knock: 20, knockMax: 34, ki: 1, pose: ['kamefire', 0.9],
      desc: 'GIỮ phím để đứng tấn, tụ năng lượng đỏ bên hông phải (tối đa 3 giây), THẢ ra để đẩy hai tay phóng luồng 10x KAMEHAMEHA dài 34 m. Tụ càng lâu chưởng càng to, sát thương càng lớn (tới hơn 2 lần) và hất càng mạnh.' },
    kc: { name: 'Saiyan Instinct', icon: '🔥', kind: 'saiyaninstinct', cd: 10, c: '#ff2a3a', c2: '#ffb0a0', ui: '#ff6a5a', dur: 4, red: 0.3, dodge: 0.35,
      desc: 'Tập trung bản năng chiến đấu, hào quang đỏ bao phủ cơ thể trong 4 giây: né 35% đòn đánh, giảm 30% sát thương nhận vào và miễn khống chế.' },
    z: { name: 'Khỉ Đột Khổng Lồ', icon: '🦍', kind: 'apeform', cd: 35, c: '#ffc020', c2: '#fff08a', ui: '#ffd24a', dur: 15, hp: 0.3, atk: 1.4, charge: 900, rad: 7, dmg: 20, knock: 18, up: 500, hitR: 1.4, hitH: 5,
      desc: 'Gầm lên hoá KHỈ ĐỘT KHỔNG LỒ lông vàng trong 15 giây: +30% máu, +140% tấn công, đấm xa hơn. Q / E / C đổi thành chiêu mới: Q phóng chưởng từ miệng · E nhảy tới đấm sập mặt đất · C Cuồng Nộ Nguyên Thủy.' } };
  // Khỉ Đột Khổng Lồ: bộ chiêu trong lúc Goku SSJ4 biến hình (Z)
  SPECIALS.gokuape = { name: 'Chưởng Khẩu Đại Viên', icon: '🟡', kind: 'apebeam', cd: 5, c: '#ffc020', c2: '#fff08a', ui: '#ffd24a', charge: 600, len: 36, w: 2.6, n: 6, every: 140, dmg: 30, knock: 3, fin: 40, finKnock: 24, pose: ['scream', 1.5],
    desc: 'Há miệng tụ năng lượng rồi phun LUỒNG CHƯỞNG VÀNG khổng lồ dài 36 m theo hướng nhìn trong 0,8 giây: xuyên mọi kẻ địch, đợt cuối hất văng.',
    r: { name: 'Đại Viên Giáng Quyền', icon: '👊', kind: 'apeslam', cd: 6, c: '#ffb020', c2: '#fff08a', ui: '#ffd24a', range: 22, fwd: 12, time: 650, rad: 9, dmg: 130, knock: 18, up: 800, stun: 500, pose: ['jumpslash', 1.1],
      desc: 'Nhảy vút tới kẻ địch gần tâm ngắm nhất (22 m; không có thì phía trước 12 m) rồi ĐẤM SẬP MẶT ĐẤT: nứt vỡ 9 m, sát thương lớn, choáng 0,5 giây và hất tung.' },
    kc: { name: 'Cuồng Nộ Nguyên Thủy', icon: '🦍', kind: 'aperoar', cd: 35, c: '#ffc020', c2: '#fff08a', ui: '#ffd24a', dur: 3, atk: 0.3, red: 0.3, rad: 8,
      desc: 'Gầm lên giải phóng cơn thịnh nộ nguyên thủy: +30% tấn công, +30% phòng thủ (giảm 30% sát thương nhận vào) và miễn nhiễm khống chế trong 3 giây, cơ thể phát hào quang vàng.' } };
  // ---- Geto Suguru (Chú Linh Thao Thuật): Q Bạch Long Chú Linh · E Cầu Chú Linh · C Chú Linh Phòng Hộ · Z Tối Cực Chú Thuật: Uzumaki
  SPECIALS.geto = { name: 'Bạch Long Chú Linh', icon: '🐉', kind: 'cursedragon', cd: 8, c: '#f0f4ff', c2: '#a9c2f0', ui: '#dfeaff', range: 20, len: 22, speed: 19, w: 2.3, n: 4, every: 150, hold: 220, dmg: 20, fin: 38, knock: 10, up: 500, pose: ['shoot', 0.6],
    desc: 'Triệu hồi con RỒNG TRẮNG khổng lồ chui ra từ cổng chú lực, lao tới mục tiêu gần tâm ngắm nhất (20 m; không có thì lao thẳng) trên quãng đường 22 m: CUỐN THEO mọi kẻ địch trên đường, nghiền nát 4 lần rồi quật xuống đất hất tung. Boss không bị cuốn nhưng vẫn chịu đủ sát thương.',
    r: { name: 'Cầu Chú Linh', icon: '🟣', kind: 'curseorb', cd: 10, c: '#7a34e0', c2: '#0c0416', ui: '#b46aff', charge: 700, range: 24, len: 24, speed: 24, w: 1.2, size: 1.15, rad: 5, dmg: 115, knock: 14, up: 450, pose: ['raise', 0.75],
      desc: 'Tập hợp nhiều chú linh thành một QUẢ CẦU NĂNG LƯỢNG tím đen trong 0,7 giây rồi phóng thẳng 24 m về phía trước: PHÁT NỔ khi va chạm kẻ địch hoặc vật cản, gây sát thương lớn và hất tung mọi kẻ địch trong 5 m.' },
    kc: { name: 'Chú Linh Phòng Hộ', icon: '🛡️', kind: 'curseward', cd: 10, c: '#9a6aff', c2: '#2a1a3a', ui: '#b89aff', pct: 0.15, dur: 4, every: 500, rad: 3.2, dmg: 4, knock: 14,
      desc: 'Triệu hồi một CHÚ LINH ĐẶC CẤP bao quanh cơ thể trong 4 giây: lá chắn hấp thụ sát thương bằng 15% máu tối đa, cứ 0,5 giây đẩy lùi mọi kẻ địch áp sát trong 3,2 m.' },
    z: { name: 'Tối Cực Chú Thuật: Uzumaki', icon: '🌀', kind: 'uzumaki', cd: 20, c: '#9a6aff', c2: '#140a20', ui: '#b89aff', n: 20, charge: 1700, len: 28, w: 3, dmg: 210, knock: 20, say: 'Tối cực chú thuật… Uzumaki!',
      desc: 'Hấp thụ 20 CHÚ LINH trong 1,7 giây (miễn khống chế), hợp nhất thành một LUỒNG NĂNG LƯỢNG ĐEN khổng lồ có HẮC LONG dẫn đầu, bắn thẳng 28 m, rộng 6 m về phía trước: quét sạch kẻ địch trên đường đi, sát thương cực lớn, hất văng.' } };
  // ---- Kokushibou (kiếm quỷ trăng): Q Nguyệt Ảnh Bộ · E Nguyệt Long Luân Vĩ · C Nguyệt Ảnh Phân Thân · Z Vô Khuyết Nguyệt Luân
  SPECIALS.moonblade = { name: 'Nguyệt Ảnh Bộ', icon: '🌙', kind: 'moonstep', cd: 8, c: '#e0142c', c2: '#14060a', ui: '#ff4a5c', range: 13, fwd: 10, back: 2.6, time: 190, w: 1.8, dmg: 38, n: 10, every: 60, len: 10, arc: 110, bdmg: 11, knock: 5, bleed: 3000, pose: ['dashslash', 0.3],
    desc: 'Hoá thành BÓNG TRĂNG lướt xuyên qua kẻ địch gần tâm ngắm (13 m, không thể bị đánh trúng khi lướt), hiện ra sau lưng rồi tung nhát chém tạo ra 10 LƯỠI NGUYỆT NHA quét hình quạt 110° xa 10 m: trúng liên tiếp, gây chảy máu 3 giây, lưỡi cuối đẩy lùi.',
    r: { name: 'Hơi Thở Mặt Trăng: Nguyệt Long Luân Vĩ', icon: '🐉', kind: 'moondragon', cd: 10, c: '#ff4a5c', c2: '#ffc4bc', ui: '#ff7a84', len: 30, w: 3.6, delay: 380, time: 850, dmg: 135, cuts: 2, cdmg: 18, knock: 14,
      desc: 'Vung kiếm tạo ra một con RỒNG NGUYỆT NHA KHỔNG LỒ lao thẳng 30 m, rộng hơn 7 m, chém xuyên qua mọi mục tiêu: sát thương cực lớn, thân rồng cứa thêm 2 nhát vào mỗi kẻ trúng đòn.' },
    kc: { name: 'Nguyệt Ảnh Phân Thân', icon: '👥', kind: 'moonclones', charges: 3, gap: 600, cd: 12, c: '#e0142c', c2: '#ffc4bc', ui: '#ff4a5c', dur: 1.6, n: 3, rad: 9, at: 160, every: 110, dmg: 24, knock: 2, reach: 26, cgap: 450, cdmg: 46, cknock: 5,
      desc: 'Tạo 3 PHÂN THÂN bằng nguyệt ảnh lao ra chém kẻ địch trong 9 m. Trong 1,6 giây NÉ mọi đòn đánh; kẻ vừa ra đòn bị một phân thân hiện ra sau lưng CHÉM TRẢ bất ngờ. Dùng được 3 LẦN rồi mới hồi chiêu.' },
    z: { name: 'Vô Khuyết Nguyệt Luân', icon: '🌕', kind: 'moonstorm', cd: 20, c: '#e0142c', c2: '#ffc4bc', ui: '#ff4a5c', form: 15, rad: 14, every: 1000, dmg: 13, fin: 45, knock: 2, finKnock: 16, weak: 2000, weakK: 0.5, reach: 1.6, say: 'Trăng không bao giờ khuyết.',
      desc: 'Giải phóng sức mạnh quỷ trong 15 giây: cởi áo, cơ thể mọc thêm mắt, kiếm biến dạng khổng lồ (tầm chém +1,6 m) và cơn bão trăng khuyết bán kính 14 m đi theo người, mỗi giây chém mọi kẻ địch bên trong và khiến chúng bị GIẢM 50% TẤN CÔNG (còn kéo dài 2 giây sau nhát chém cuối cùng trúng phải); đợt cuối nổ tung cực mạnh.' } };
  SPECIALS.moonbladex = { ...SPECIALS.moonblade }; // dạng quỷ (sau Z): giữ nguyên Q / E / C

  // ---- Chainsaw Man (Denji): Q Cưa Xé · E Cuồng Cưa · C Bản Năng Quỷ · Z Ác Quỷ Cưa Máy
  SPECIALS.chainsaw = { name: 'Cưa Xé', icon: '🪚', kind: 'sawdash', cd: 8, c: '#ff6a1a', c2: '#d01020', ui: '#ff8a3a', len: 9, time: 260, w: 1.8, n: 3, every: 110, dmg: 30, knock: 7, bleed: 2500, pose: ['dashslash', 0.5],
    desc: 'Rồ máy lưỡi cưa rồi lao thẳng 9 m về phía trước, xé nát mọi kẻ địch trên đường: 3 nhát cưa liên tiếp, nhát cuối hất văng, gây chảy máu 2,5 giây.',
    r: { name: 'Cuồng Cưa', icon: '🌀', kind: 'sawspin', cd: 12, c: '#ff6a1a', c2: '#ffd27a', ui: '#ffa04a', dur: 2.4, every: 300, rad: 3.8, dmg: 9, knock: 2, bleed: 1500, spd: 0.2,
      desc: 'Dang hai tay xoay người liên tục trong 2,4 giây (vẫn chạy được, +20% tốc chạy): hai lưỡi cưa tạo thành CƠN BÃO CƯA bán kính 3,8 m, mỗi 0,3 giây cắt trúng mọi kẻ địch xung quanh và gây chảy máu.' },
    kc: { name: 'Bản Năng Quỷ', icon: '🩸', kind: 'devilregen', cd: 18, c: '#d01020', c2: '#ff8a3a', ui: '#ff5a5a', heal: 0.12, regen: 0.02, red: 0.3, dur: 5, anyCc: 1,
      desc: 'Kéo dây khởi động trái tim quỷ: hồi ngay 12% máu tối đa, sau đó hồi thêm 2% máu mỗi giây và giảm 30% sát thương nhận vào trong 5 giây; giải trừ choáng / đóng băng / trói (dùng được cả khi đang bị khống chế).' },
    z: { name: 'Ác Quỷ Cưa Máy: Thức Tỉnh', icon: '😈', kind: 'csmdevil', cd: 30, c: '#ff3a1a', c2: '#ffb03a', ui: '#ff6a3a', dur: 20, atk: 1, def: 1 / 3 /* +50% phòng ngự: chỉ nhận 2/3 sát thương */, spd: 0.25, steal: 0.12, say: 'CHAINSAW MAN!',
      desc: 'THỨC TỈNH hình dạng cuối cùng trong 20 giây: hoá ác quỷ nguyên thủy đen tuyền cao lớn, đầu máy cưa, BỐN cánh tay mọc lưỡi cưa. +100% sát thương, +50% phòng ngự (chỉ nhận 2/3 sát thương), +25% tốc chạy, miễn khống chế, mọi đòn đánh hút 12% sát thương thành máu. SÉT ĐỎ cuộn quanh người và giật theo từng nhát cưa. Q và E đổi thành CHAINSAW BLITZ (Ảnh Cưa Cuồng Bạo) và DEVIL\'S DEVOUR (Nuốt Chửng Ác Quỷ), hồi lại ngay khi biến hình.' } };
  // Bộ chiêu lúc thức tỉnh (Z): server.js asPossessed đổi sang khi p.csm còn hạn, client đổi theo mô hình chainsawdevil. C giữ nguyên
  SPECIALS.chainsawdevil = { name: 'Chainsaw Blitz (Ảnh Cưa Cuồng Bạo)', icon: '🪚', kind: 'sawblitz', cd: 7, c: '#ff2a1a', c2: '#ffb03a', ui: '#ff5a3a', len: 18, time: 300, w: 2.6, n: 8, every: 75, from: 0.25, dmg: 22, fin: 46, push: 0, knock: 9, stun: 220, bleed: 3000, pose: ['sawblitz', 0.85],
    desc: 'Lao đi với TỐC ĐỘ CỰC CAO tối đa 18 m, hai cánh tay đầy lưỡi cưa chém CHÉO LIÊN TIẾP 8 nhát lên mọi kẻ địch trên đường đi (rộng 2,6 m): mỗi nhát làm khựng lại, nhát cuối xé toạc cả đường lao và hất văng, gây chảy máu 3 giây.',
    r: { name: 'Devil\'s Devour (Nuốt Chửng Ác Quỷ)', icon: '👹', kind: 'devildevour', cd: 11, c: '#d01020', c2: '#ff6a1a', ui: '#ff4a4a', range: 15, dash: 260, reach: 1.7, grab: 170, n: 5, every: 170, wind: 330, dmg: 22, fin: 140, rad: 2.2, knock: 13, bleed: 5000, pose: ['dashslash', 0.32],
      desc: 'Lướt tới kẻ địch gần tâm ngắm (tối đa 15 m), triệu hồi HÀM CƯA KHỔNG LỒ ngoạm chặt lấy mục tiêu: xích cưa NGHIỀN NÁT 5 nhịp (mục tiêu bị giữ chặt, choáng suốt lúc bị nhai), rồi CẮN XÉ một cú kết liễu gây sát thương cực lớn, hất văng và chảy máu 5 giây. Không có mục tiêu thì không mất lượt.' },
    kc: SPECIALS.chainsaw.kc };
  // ---- Sung Jin-Woo (Solo Leveling – Chúa tể Bóng tối): Q Tứ Ảnh Trảm · E Ảnh Lược · C Giáp Bóng Tối · Z Đội Quân Bóng Tối
  SPECIALS.jinwoo = { name: 'Tứ Ảnh Trảm', icon: '🗡️', kind: 'shadowslash', cd: 8, c: '#4a6aff', c2: '#0c0820', ui: '#7a9aff', dash: 8, time: 130, n: 4, every: 150, len: 5, arc: 150, dmg: 28, knock: 1, fin: 40, finKnock: 8, eff: { silence: 1800 }, pose: ['dualslash', 0.2],
    desc: 'Áp sát kẻ địch gần tâm ngắm (tối đa 8 m) rồi vung song đao chém 4 NHÁT liên tiếp phủ hắc lôi (quạt 150°, 5 m): kẻ trúng đòn bị CÂM LẶNG 1,8 giây, không dùng được chiêu (boss nửa thời gian).',
    r: { name: 'Ảnh Lược', icon: '👤', kind: 'shadowdash', cd: 12, c: '#3a5aff', c2: '#0c0820', ui: '#7a8aff', range: 14, fwd: 9, back: 2.2, time: 170, w: 1.7, chain: 3, gap: 330, window: 3000, dmg: 82, knock: 3, stun: 350, pose: ['dashslash', 0.35],
      desc: 'Jin-Woo hoá thành BÓNG TỐI, lướt cực nhanh XUYÊN QUA kẻ địch gần tâm ngắm (14 m) và hiện ra sau lưng, tung nhát chém song đao kèm hắc lôi: sát thương lớn, choáng 0,35 giây. Không thể bị đánh trúng khi lướt. TRÚNG mục tiêu thì được lướt tiếp trong 3 giây, tối đa 3 lần liên tiếp; lướt trượt thì vào hồi chiêu.' },
    kc: { name: 'Giáp Bóng Tối', icon: '🛡️', kind: 'shadowarmor', cd: 16, c: '#2a2a7a', c2: '#6a8aff', ui: '#8a9aff', pct: 0.2, red: 0.25, dur: 5,
      desc: 'Bóng tối bao phủ toàn thân thành bộ giáp đen: lá chắn hấp thụ sát thương bằng 20% máu tối đa và giảm 25% mọi sát thương nhận vào trong 5 giây.' },
    z: { name: 'Ngai Vương Bóng Tối', icon: '👑', kind: 'shadowarmy', cd: 20, c: '#5a5aff', c2: '#0a0618', ui: '#9a8aff', dur: 20, rad: 15, rise: 700, every: 1000, tdmg: 6, mul: 0.15, leash: 25, skEvery: 2600, skRange: 16,
      list: ['igris', 'beru', 'soldier', 'shspear', 'shtank', 'shspear', 'soldier'],
      units: {
        igris:   { dmg: 34, range: 4.6, arc: 150, knock: 8, every: 1000, hit: 420, speed: 9.5, rad: 0.8, h: 3.7, stop: 2.4, w: 'igrisblade' },
        beru:    { dmg: 20, range: 3.8, arc: 140, knock: 4, every: 540, hit: 230, speed: 12.5, rad: 0.85, h: 4.1, stop: 2.1, w: 'beruclaw', heal: 0.04 },
        soldier: { dmg: 13, range: 2.6, arc: 120, knock: 2, every: 1000, hit: 300, speed: 8.5, rad: 0.45, h: 2.1, w: 'shadowblade' },
        shspear: { dmg: 14, range: 3.8, arc: 50, knock: 3, every: 1100, hit: 320, speed: 8.5, rad: 0.45, h: 2.3, stop: 2.4, w: 'shadowspear' },
        shtank:  { dmg: 20, range: 3.2, arc: 150, knock: 7, every: 1500, hit: 420, speed: 7.5, rad: 0.7, h: 2.9, stop: 1.8, w: 'shadowaxe' },
      },
      // tuyệt kỹ riêng (Q rồi E xoay vòng, mỗi skEvery ms khi có kẻ địch trong skRange m)
      sk: {
        igris: [
          { name: 'Huyết Kiếm Trảm', icon: '🩸', kind: 'dashcut', wind: 300, dash: 8, time: 220, wave: 8, w: 1.8, dmg: 48, knock: 12 },
          { name: 'Thập Tự Kiếm', icon: '❌', kind: 'xwave', wind: 750, len: 17, w: 3.2, dmg: 62, knock: 14 },
        ],
        beru: [
          { name: 'Trùng Ảnh Truy Sát', icon: '👊', kind: 'shadowrush', wind: 250, n: 8, every: 120, rad: 1.8, dmg: 9, fin: 26, knock: 8 },
          { name: 'Hắc Dực Long Kích', icon: '🦇', kind: 'divebomb', wind: 750, dive: 240, rad: 5.5, dmg: 62, knock: 10, up: 900 },
        ],
      },
      say: 'Hãy trỗi dậy!',
      desc: 'Giải phóng toàn bộ sức mạnh CHÚA TỂ BÓNG TỐI, triệu hồi đội quân trong 20 giây: IGRIS (Huyết Kiếm Trảm – lao tới chém kiếm khí đỏ sẫm · Thập Tự Kiếm – kiếm khí chữ X khổng lồ), BERU (Trùng Ảnh Truy Sát – dịch chuyển đấm liên hoàn quanh mục tiêu · Hắc Dực Long Kích – bay lên rồi lao xuống phát nổ) cùng 5 lính bóng tối tấn công dồn dập. Mỗi lính có MÁU BẰNG LƯỢNG MÁU HIỆN TẠI của Jin-Woo. Gai bóng tối liên tục đâm mọi kẻ địch trong 15 m quanh Jin-Woo.' } };
  // nhân vật nguyên tác không nhặt được vũ khí: bù lại chỉ số gốc cao hơn (nhân vật thường: máu 500, tấn công 30)
  const SIG_STATS = { hp: 20000, atk: 300, old: 100 }; // atk phải bằng BAL.atk (khối CÂN BẰNG CHUNG cuối file); old: mức cũ, boss và quái triệu hồi vẫn tính theo
  const isSig = (o) => !!(o && o.profile ? SIG_WEAPON[o.profile.outfit] : o && SIG_WEAPON[o.outfit]);
  const baseHp = (o) => (isSig(o) ? SIG_STATS.hp : C.HP);   // o: người chơi (có profile) hoặc profile
  const baseAtk = (o) => (isSig(o) || hasKit(o) ? SIG_STATS.atk : C.ATK);
  // sức mạnh nội tại của nhân vật nguyên tác. Hiệu ứng "khi đánh" chỉ kích hoạt bằng đòn của vũ khí đặc trưng.
  //  burn/bleed: gây bỏng/chảy máu (ms) · slow: làm chậm (ms) · stunCh+stun: tỉ lệ choáng · combo: đòn thứ n liên tiếp gây bỏng comboBurn
  //  boss: +% sát thương lên quái/boss · crit: tỉ lệ chí mạng x1.8 · low+lowAtk: máu dưới low thì +lowAtk sát thương
  //  regen: hồi % máu tối đa mỗi giây (regenLow: chỉ khi máu dưới mức đó) · steal: mỗi đòn trúng hồi % máu tối đa
  //  dodge: tỉ lệ né hoàn toàn · dr: giảm % mọi sát thương nhận · spDr: giảm % sát thương từ chiêu đặc biệt
  //  knockMul: hệ số hất văng · pierce: đòn xuyên khiên · hakaiCh+hakai: tỉ lệ trừ thêm % máu hiện tại · mark: đánh dấu (ms, +15% sát thương nhận)
  //  spd: +% tốc chạy · dashCd: hệ số hồi lướt
  // Sasuke C: Hỏa độn – thổi lửa liên tục 4 giây theo hướng nhìn
  SPECIALS.avenger.kc = { name: 'Hỏa độn: Hào hỏa diệt thất', icon: '🔥', kind: 'breath', cd: 22, c: '#ff6a1a', dur: 4000, every: 250, len: 9, arc: 50, dmg: 7, knock: 1, eff: { bleed: 2000 },
    desc: 'Kết ấn rồi thổi luồng lửa dài 9 m liên tục 4 giây theo hướng nhìn (xoay người để quét lửa): mỗi 0,25 giây gây sát thương và thiêu đốt kẻ trong luồng lửa.' };
  // ---- Sasuke Z: Lôi Long Giáng Thế – gọi giông, rồng sét khổng lồ (mô hình Thần Long của Dương Tiễn, dragon.js) lao từ mây xuống
  SPECIALS.avenger.z = { name: 'Lôi Long Giáng Thế', icon: '🐉', kind: 'stormdragon', cd: 20, c: '#6ad0ff', c2: '#b48aff', ui: '#8ad8ff', range: 30, fwd: 16, gather: 900, dive: 600, rad: 30, dmg: 575, knock: 16, up: 900, stun: 1200, wave: 300, rad2: 30, dmg2: 150, say: 'Lôi long, giáng thế!',
    desc: 'Giơ tay điều khiển sấm sét tự nhiên: mây giông kéo kín trời, một con RỒNG SÉT khổng lồ cuộn mình trong mây rồi lao thẳng xuống kẻ địch gần hướng nhìn nhất trong 30 m (bám theo tới lúc lao). Nổ điện bao trùm 30 M: sát thương cực lớn, hất tung, choáng 1,2 giây; ngay sau đó sóng điện quét thêm một lượt khắp vùng.' };
  // ---- Itachi: hộ thần Kim Ô – quạ đen khổng lồ mắt Sharingan (mô hình tự thiết kế, spirits.js)
  // C: Kim Ô khép cánh bọc người, gương mặt trời phản đòn · Z: Kim Ô dang trọn cánh, lao tới đâm đại vũ kiếm, nổ lửa đỏ và phong ấn
  SPECIALS.crowcloak.kc = { name: 'Kim Ô: Nhật Kính Hộ Thân', icon: '🪞', kind: 'sunmirror', cd: 10, c: '#ff7a1c', c2: '#ffd27a', ui: '#ffb03a', dur: 4, red: 0.65, refl: 0.6, reach: 40,
    desc: 'Kim Ô – con QUẠ ĐEN khổng lồ mắt Sharingan – khép cánh bọc kín toàn thân Itachi trong 4 giây, NHẬT KÍNH (gương mặt trời) xoay trước ngực: giảm 65% mọi sát thương nhận vào và PHẢN LẠI 60% đòn đánh (tính trước khi giảm) thành sát thương chuẩn lên kẻ tấn công trong 40 m. Vẫn di chuyển và ra đòn bình thường.' };
  SPECIALS.crowcloak.z = { name: 'Kim Ô: Vũ Kiếm Phong Ấn', icon: '🪶', kind: 'crowpierce', cd: 20, c: '#e0302a', c2: '#ff8a1e', ui: '#ff6a4a', range: 28, fwd: 14, charge: 800, time: 240, stab: 110, rad: 14, dmg: 210, knock: 3, eff: { root: 2500, silence: 2500 }, say: 'Kim Ô, phong ấn!',
    desc: 'Giải phóng Kim Ô hoàn chỉnh, lao tới kẻ địch gần hướng nhìn nhất (28 m) với tốc độ cực nhanh rồi đâm ĐẠI VŨ KIẾM – thanh kiếm hình lông quạ dài 8 m: nổ chakra lửa đỏ bao trùm 14 m, sát thương cực lớn và PHONG ẤN mọi kẻ trúng chiêu 2,5 giây (đứng im + câm lặng, boss một nửa). Bất tử trong lúc lao.' };
  // ---- Naruto Z: K.n phân thân hiện ra ở khắp nơi (K.from: s chạy bộ trên đất · g chui từ dưới đất · k từ trên trời; kèm góc quanh mục tiêu), lần lượt đâm Rasengan. Số thật (sau SP_DMG)
  SPECIALS.foxninja.z = { name: 'Đa Trọng Ảnh Phân Thân: Rasengan', icon: '🍥', kind: 'kagebunshin', cd: 30, c: '#5ab8ff', c2: '#ffb040', ui: '#ffb040', n: 7, from: [['s', 0.5], ['g', 2.6], ['k', 4.4], ['s', -1.7], ['g', -0.6], ['s', 3.1], ['k', 0]], range: 28, fwd: 12, dash: 700, every: 170, rad: 3.2, dmg: 51, fin: 75, stun: 260, knock: 24, up: 900,
    desc: 'Kết ấn gọi 7 ảnh phân thân lao tới kẻ địch gần hướng nhìn nhất (28 m) TỪ MỌI PHÍA: chui lên từ dưới đất, bổ nhào từ trên trời, ập tới từ bốn bên – lần lượt đâm RASENGAN vào mục tiêu (mỗi quả nổ 3,2 m, làm khựng). Phân thân cuối giáng quả cầu lớn từ trên cao, hất tung và hất văng.' };
  // ---- Kakashi Q: rồng sét lao thẳng · E: Kamui hút vào chiều không gian khác (heroes.js). Số thật
  Object.assign(SPECIALS, { copyninja: {
    name: 'Lôi Độn: Lôi Long Xuyên Phá', icon: '🐉', kind: 'raidragon', cd: 12, c: '#6ad0ff', c2: '#ffffff', ui: '#8ad8ff', charge: 600, len: 30, w: 2.8, ms: 650, dmg: 150, knock: 5, stun: 900, shocks: 3, every: 280, sdmg: 12, pose: ['chidori', 0.85],
    desc: 'Tập trung chakra Lôi độn vào cánh tay (0,6 giây) rồi phóng ra một CON LÔI LONG khổng lồ lao xuyên chiến trường 30 m về phía kẻ địch gần tâm ngắm: mọi kẻ địch trên đường chịu sát thương cực lớn, bị CHOÁNG 0,9 giây và ĐIỆN GIẬT thêm 3 lần.',
    r: { name: 'Kamui (Thần Uy)', icon: '🌀', kind: 'kamui', cd: 16, c: '#7a6aff', c2: '#dfe4ff', ui: '#a89aff', charge: 450, range: 24, fwd: 10, rad: 5, pull: 600, core: 2.6, hold: 900, ticks: 3, dmg: 25, tdmg: 15, fin: 165, knock: 16, up: 800, pose: ['glare', 0.9],
      desc: 'Mở MANGEKYOU SHARINGAN tạo xoáy không gian ngay chỗ kẻ địch gần tâm ngắm (24 m): hút mọi kẻ địch trong 5 m vào tâm, kẻ lọt vào tâm BIẾN MẤT sang chiều không gian khác 0,9 giây (không làm gì được, bị nghiền liên tục) rồi bị ném trả về trong vụ nổ không gian: sát thương cực lớn, hất tung. Boss không bị hút nhưng vẫn chịu toàn bộ sát thương.' },
  } });
  // ---- Kakashi: hộ thần Nguyệt Lang – sói trăng (mô hình tự thiết kế, spirits.js)
  // C: bọc kín người, chặn đòn phía trước · Z: bay lên trời, lao xuống cắm nanh sét, nguyệt thực hút và nghiền nát
  SPECIALS.copyninja.kc = { name: 'Nguyệt Lang Giáp', icon: '🐺', kind: 'wolfguard', cd: 10, c: '#8ab4ff', c2: '#ffffff', ui: '#a8c8ff', dur: 4, red: 0.5, arc: 160,
    desc: 'Nguyệt Lang – sói trăng khổng lồ – bọc kín toàn thân trong 4 giây: CHẶN HOÀN TOÀN mọi đòn đánh từ phía trước (góc 160°), đòn từ hướng khác giảm 50% sát thương. Vẫn di chuyển và ra đòn bình thường.' };
  SPECIALS.copyninja.z = { name: 'Nguyệt Thực Lôi Nha', icon: '🌘', kind: 'wolfdive', cd: 20, c: '#5a9cff', c2: '#e2ecff', ui: '#a8c8ff', range: 28, fwd: 12, jump: 9, diveAt: 1000, landAt: 1250, rad: 14, dmg: 60, pull: 450, crushAt: 650, dmg2: 190, knock: 14, up: 900, hold: 900, say: 'Nguyệt Lang, nuốt trăng!',
    desc: 'Nguyệt Lang cõng Kakashi bay vút lên không trung rồi lao xuống kẻ địch gần hướng nhìn nhất (28 m), cắm chiếc NANH SÉT khổng lồ: không gian vỡ thành nguyệt thực, HÚT mọi kẻ địch trong 14 m vào tâm (không kéo được boss) rồi NGHIỀN NÁT bằng vụ nổ cực lớn, hất tung. Bất tử trong lúc bay.' };
  // ---- Tanjiro (bộ chiêu mới: hơi thở Nước hoá hơi thở Mặt Trời): Q Long Thủy Hỏa Vũ · E Nhật Thủy Luân Vũ · C Thủy Nhật Luân Hộ Thể · Z Thập Tam Hình (heroes.js). Khai báo sau SP_DMG nên số là số thật
  // z.forms: tên từng thức, a: xoay thêm quanh mục tiêu (rad), d: đứng cách mục tiêu (m)
  SPECIALS.waterblade = {
    name: 'Long Thủy Hỏa Vũ', icon: '🐲', kind: 'suidragon', cd: 8, c: '#3aa8f0', c2: '#ff7a1c', ui: '#6ac8ff', charge: 450, len: 28, turn: 8, w: 2.6, ms: 700, dmg: 120, knock: 16, eff: { bleed: 3000 }, pose: ['spin3', 0.6],
    desc: 'Xoay kiếm cuộn nước thành RỒNG NƯỚC (0,45 giây) rồi phóng thẳng về phía kẻ địch gần tâm ngắm; bay được 8 m thì rồng nước bùng cháy hoá thành RỒNG LỬA MẶT TRỜI, lao xuyên mọi kẻ địch trên đường 28 m: sát thương lớn, đẩy lùi và gây bỏng 3 giây.',
    r: { name: 'Nhật Thủy Luân Vũ', icon: '🌊', kind: 'suiwheel', cd: 10, c: '#3aa8f0', c2: '#ff7a1c', ui: '#6ac8ff', range: 14, n: 7, every: 120, turn: 1.15, orbit: 1.9, rad: 2.6, dmg: 11, wind: 260, finR: 4.5, fin: 95, knock: 26, up: 800, eff: { bleed: 3000 },
      desc: 'Lướt tới kẻ địch gần tâm ngắm (14 m) rồi chạy VÒNG QUANH mục tiêu với 7 nhát chém nước liên tiếp (làm khựng, Tanjiro miễn khống chế), kết thúc bằng NHÁT KIẾM LỬA MẶT TRỜI nổ 4,5 m: sát thương cực lớn, hất tung, gây bỏng. Không có mục tiêu thì không mất lượt.' },
    kc: { name: 'Thủy Nhật Luân Hộ Thể', icon: '🛡️', kind: 'suiguard', cd: 10, c: '#3aa8f0', c2: '#ff7a1c', ui: '#6ac8ff', dur: 4.5, water: 1500, red: 0.65, rad: 5, dmg: 60, knock: 16, reach: 10, every: 450, cwater: 18, cfire: 32, cknock: 8, eff: { bleed: 3000 },
      desc: 'XOÁY NƯỚC cuộn quanh người 1,5 giây rồi BÙNG CHÁY thành lớp LỬA MẶT TRỜI thêm 3 giây (lúc bùng cháy nổ 5 m, đẩy lùi và gây bỏng). Suốt 4,5 giây giảm 65% sát thương nhận vào; ai đánh trúng (trong 10 m) bị PHẢN CÔNG ngay bằng một nhát chém nước – hoặc chém lửa mạnh hơn khi đã bùng cháy. Vẫn di chuyển và ra đòn bình thường.' },
    z: { name: 'Thập Tam Hình: Thủy Hỏa Luân Hồi', icon: '☀️', kind: 'sunforms', cd: 20, c: '#ff5a1c', c2: '#3aa8f0', ui: '#ff8a3a', charge: 600, range: 24, fwd: 8, every: 240, rad: 10, dmg: 15, slow: 600, slowK: 0.35, wind: 450, finR: 14, fin: 125, knock: 26, up: 1100, eff: { bleed: 3000 }, say: 'Thập Tam Hình... Thủy Hỏa Luân Hồi!',
      forms: [
        { n: 'Viên Vũ', a: 0, d: 2 }, { n: 'Bích La Thiên', a: 1.2, d: 2 }, { n: 'Liệt Nhật Hồng Kính', a: 2, d: 2.2 }, { n: 'Ảnh Nhật Hồng', a: 2.4, d: 2 },
        { n: 'Hỏa Xa', a: 3.14, d: 1.6 }, { n: 'Nhật Vận Chi Long Đầu Vũ', a: 1.6, d: 3.4 }, { n: 'Nhật Huy', a: 2, d: 2 }, { n: 'Phi Luân Dương Viêm', a: 3.14, d: 5 },
        { n: 'Tà Dương Chuyển Thân', a: 3.14, d: 1.8 }, { n: 'Hỏa Hồng Cầu', a: 1.4, d: 2.2 }, { n: 'Nhật Viêm Vũ', a: 2.2, d: 1.8 }, { n: 'Viên Vũ', a: 0, d: 2 }],
      desc: 'Tuyệt kỹ (gồng 0,6 giây, bất khả xâm phạm tới hết chiêu): lao tới kẻ địch gần tâm ngắm (24 m) và đan xen đủ 12 THỨC HƠI THỞ MẶT TRỜI bằng bước chân uyển chuyển của Hơi Thở Nước. Mỗi thức là một đường kiếm khổng lồ khác nhau (tên thức hiện trên màn hình) quét mọi kẻ địch trong 10 m và làm chậm 65%; thức 12 khép vòng luân hồi, rồng nước và rồng lửa cùng nổ tung 14 m: sát thương cực lớn, hất tung, gây bỏng.' },
  };
  // ---- Sanji (bộ chiêu mới): Q Collier Strike · E Party Table Kick Course · C Sky Walk · Z Hell Memories (heroes.js). Khai báo sau SP_DMG nên số là số thật
  SPECIALS.cook = {
    name: 'Collier Strike', icon: '🦵', kind: 'collier', cd: 8, c: '#4ab0ff', c2: '#e8f6ff', ui: '#6ac0ff', range: 14, at: 170, god: 300, dmg: 44, n: 4, gap: 190, every: 140, dmg2: 18, fin: 62, pose: ['highkick', 0.36], rad: 2.2, stun: 320, knock: 34, up: 650, eff: { bleed: 2500 },
    desc: 'Biến mất trong chớp mắt, xuất hiện NGAY TRƯỚC MẶT kẻ địch gần tâm ngắm (tối đa 14 m) và tung cú đá lửa xanh, rồi ĐÁ LIÊN HOÀN 4 PHÁT: mục tiêu bị khựng, phát cuối đá VĂNG XA, gây sát thương lớn và bỏng (kẻ địch đứng sát mục tiêu cũng dính đòn). Không có mục tiêu thì không mất lượt.',
    r: { name: 'Party Table Kick Course', icon: '🌀', kind: 'partytable', pose: ['tablekick', 1.9], cd: 10, c: '#4ab0ff', c2: '#e8f6ff', ui: '#6ac0ff', charge: 250, n: 8, every: 170, rad: 5, dmg: 12, slow: 600, slowK: 0.6, fin: 64, knock: 16, up: 1000, eff: { bleed: 3000 },
      desc: 'Chống HAI TAY XUỐNG ĐẤT, lộn ngược người xoay liên tục tung 8 cú đá bằng cả hai chân vào mọi kẻ địch trong 5 m, tạo thành CƠN LỐC LỬA XANH (miễn khống chế, làm chậm kẻ địch, VẪN DI CHUYỂN ĐƯỢC trong lúc xoay), kết thúc bằng cú đá cuối nổ lửa HẤT TUNG tất cả: sát thương lớn và gây bỏng.' },
    kc: { name: 'Sky Walk: Blue Flame', icon: '👣', kind: 'skywalk', cd: 10, charges: 5, gap: 300, c: '#4ab0ff', c2: '#e8f6ff', ui: '#6ac0ff', dur: 4, spd: 0.5, dodge: 0.4, red: 0.35, jump: 11,
      desc: 'Dùng NGUYỆT BỘ đạp không khí bay vút lên không trung, LỬA XANH bao phủ cơ thể trong 4 giây: +50% tốc chạy, 40% NÉ hoàn toàn đòn đánh và giảm 35% sát thương nhận vào. Dùng được 5 LẦN liên tiếp (đạp tiếp giữa trời để lên cao hơn, mỗi lần làm mới thời gian lửa xanh) rồi mới hồi chiêu.' },
    z: { name: 'Ifrit Jambe: Hell Memories', icon: '💙', kind: 'hellmemories', cd: 20, c: '#7ad8ff', c2: '#ffffff', ui: '#8ae0ff', charge: 600, range: 16, fwd: 8, n: 12, every: 110, rad: 2.6, dmg: 6, wind: 380, boomR: 8, fin: 95, knock: 30, up: 1000,
      field: 3000, fieldR: 7, fieldDmg: 5, fieldEvery: 600, say: 'Ifrit Jambe... Hell Memories!',
      desc: 'Tuyệt kỹ: giải phóng toàn bộ IFRIT JAMBE, hai chân bùng LỬA XANH TRẮNG (gồng 0,6 giây, miễn khống chế, bất khả xâm phạm tới hết chuỗi đá), lao tới kẻ địch gần tâm ngắm (16 m) và liên tục tung 12 CÚ ĐÁ tốc độ cực cao từ mọi hướng, rồi vọt lên giáng CÚ ĐÁ KHỔNG LỒ: nổ lửa 8 m – sát thương cực lớn, hất tung – để lại BIỂN LỬA 7 m thiêu đốt chiến trường trong 3 giây.' },
  };
  // ---- Luffy (bộ chiêu mới; Gear vẫn ở phím C): Q Dawn Rocket · E Bajrang Gun · Z White Star Gun (heroes.js). Khai báo sau SP_DMG nên số là số thật
  SPECIALS.strawhat = {
    name: 'Gomu Gomu no Dawn Rocket', icon: '🚀', kind: 'dawnrocket', cd: 8, c: '#ff5a3a', c2: '#ffffff', ui: '#ff7a5a', charge: 450, len: 18, w: 1.6, ms: 300, dmg: 112, knock: 34, endFx: 1, pose: ['rocketcharge', 0.5],
    desc: 'Kéo dài cánh tay cao su ra tít phía sau lưng (0,45 giây), rồi phóng vụt NẮM ĐẤM KHỔNG LỒ thẳng về phía trước 18 m: mọi kẻ địch trên đường chịu sát thương lớn và bị ĐẨY LÙI rất xa. Nắm đấm đổi màu, to hơn theo Gear.',
    r: { name: 'Gomu Gomu no Bajrang Gun', icon: '👊', kind: 'bajrang', cd: 10, c: '#ff2a3a', c2: '#1a0a14', ui: '#ff5a5a', charge: 900, fall: 250, range: 16, fwd: 9, rad: 8, dmg: 110, knock: 20, up: 700, wave: 150, rad2: 14, dmg2: 25, knock2: 14, endFx: 1, pose: ['raise', 1.0],
      desc: 'Vươn cánh tay lên trời, thổi phồng nắm đấm tới KÍCH THƯỚC KHỔNG LỒ và bao phủ HAKI BÁ VƯƠNG đen có sét đỏ (0,9 giây; vòng cảnh báo hiện ở chỗ rơi), rồi GIÁNG thẳng xuống chỗ kẻ địch gần tâm ngắm (tối đa 16 m): sát thương cực lớn và hất tung trong 8 m, sóng chấn động lan tiếp tới 14 m làm chậm kẻ địch.' },
    z: { name: 'Gomu Gomu no White Star Gun', icon: '⭐', kind: 'whitestar', cd: 20, c: '#ffffff', c2: '#ff2a3a', ui: '#ffffff', charge: 1000, len: 22, w: 2.4, ms: 350, dmg: 50, knock: 10, rad: 9, fin: 110, finKnock: 26, up: 900, say: 'Gomu Gomu no... WHITE STAR GUN!',
      desc: 'Tuyệt kỹ Gear 5: Luffy hoá trắng, XOAY NGƯỜI tích tụ sức mạnh trong 1 giây (miễn khống chế, gió xoáy và mây trắng cuộn quanh), rồi tung cú đấm Gear 5 phủ HAKI BÁ VƯƠNG: nắm đấm trắng khổng lồ bay 22 m XUYÊN PHÒNG THỦ (bỏ qua giáp, khiên và thế đỡ), tới kẻ địch gần tâm ngắm thì NỔ CHẤN ĐỘNG KHỔNG LỒ 9 m – sát thương cực lớn, hất văng, hất tung.' },
  };
  // ---- Zoro (bộ chiêu mới): Q Hổ Săn Mồi · E Nhất Kiếm Vô Song · C Hắc Kiếm Phòng Ngự · Z Diêm Vương Tam Kiếm (heroes.js). Khai báo sau SP_DMG nên số là số thật
  SPECIALS.threeblade = {
    name: 'Tam Đao Lưu: Hổ Săn Mồi', icon: '🐯', kind: 'tigerhunt', cd: 8, c: '#3affa0', c2: '#eafff2', ui: '#3affa0',
    len: 9, time: 200, gap: 150, reach: 1.8, rad: 2.6, dmg: 22, wave: 16, waveW: 1.8, waveMs: 420, dmg2: 72, knock: 16, eff: { bleed: 3000 },
    desc: 'Rút đủ ba thanh kiếm, LAO về phía trước tới kẻ địch gần tâm ngắm (tối đa 9 m) và tung BA NHÁT CHÉM liên tiếp: hai nhát đầu chém trước mặt (khựng), nhát cuối phóng SÓNG KIẾM KHÍ HÌNH ĐẦU HỔ dài 16 m xuyên qua mọi kẻ địch trên đường, đẩy lùi và gây chảy máu 3 giây.',
    r: { name: 'Cửu Sơn Bát Hải: Nhất Kiếm Vô Song', icon: '🗡️', kind: 'enmaslash', cd: 10, c: '#a02aff', c2: '#ff2a3a', ui: '#c070ff', charge: 800, len: 24, w: 4.2, ms: 450, dmg: 128, knock: 32, up: 600, endFx: 1, pose: ['iaicharge', 0.85],
      desc: 'Tra Enma vào thế bạt kiếm, dồn HAKI BÁ VƯƠNG vào lưỡi kiếm trong 0,8 giây (đứng yên, miễn khống chế; sét đen đỏ cuộn quanh người), rồi tung NHÁT CHÉM NGANG phóng ra một LƯỠI KIẾM KHÍ KHỔNG LỒ đen tím rộng hơn 8 m bay 24 m: sát thương cực lớn, hất văng và hất tung mọi kẻ địch trên đường.' },
    kc: { name: 'Haki Bá Vương: Hắc Kiếm Phòng Ngự', icon: '🛡️', kind: 'hakiguard', cd: 10, c: '#a02aff', c2: '#ff2a3a', ui: '#c070ff', dur: 4, red: 0.5, reach: 10, cdmg: 30, every: 450, knock: 8,
      desc: 'Bao phủ toàn thân bằng HAKI BÁ VƯƠNG đen tuyền có sét đỏ trong 4 giây: giảm 50% sát thương nhận vào; mỗi khi bị tấn công (kẻ đánh trong 10 m), Zoro lập tức CHÉM TRẢ một luồng kiếm khí vào kẻ đó (mỗi kẻ tối đa một lần mỗi 0,45 giây). Vẫn di chuyển và ra đòn bình thường.' },
    z: { name: 'Tam Đao Lưu: Diêm Vương Tam Kiếm', icon: '👹', kind: 'enmastorm', cd: 20, c: '#a02aff', c2: '#ff2a3a', ui: '#c070ff', charge: 700, len: 20, time: 320, w: 2.4, dmg: 40, knock: 6,
      n: 8, every: 130, sw: 3.4, sdmg: 12, fin: 54, finKnock: 22, up: 800, say: 'Diêm Vương... Tam Đao Lưu!',
      desc: 'Tuyệt kỹ: giải phóng toàn bộ sức mạnh Enma, ba thanh kiếm phủ HAKI BÁ VƯƠNG đen tím (gồng 0,7 giây, miễn khống chế), rồi LAO XUYÊN CHIẾN TRƯỜNG 20 m (bất khả xâm phạm), chém mọi kẻ địch trên đường. Ngay sau lưng Zoro, cả đường lao bùng lên BÃO KIẾM KHÍ: 8 đợt chém liên hoàn (khựng), đợt cuối nổ thành nhát chém chữ thập khổng lồ – sát thương cực lớn, hất văng, hất tung và chảy máu.' },
  };
  SPECIALS.zed.kc = { name: 'Đường kiếm bóng tối', icon: '🌀', kind: 'zedspin', cd: 6, c: '#ff3a3a', ui: '#ff3a3a', delay: 120, rad: 4, dmg: 66, knock: 4, eff: { slow: 1500 },
    desc: 'Xoay người chém một vòng quanh mình bán kính 4 m, làm chậm kẻ trúng 1,5 giây. Dư ảnh (nếu có) cũng xoay chém cùng lúc tại chỗ của nó.' };
  SPECIALS.zed.z = { name: 'Dấu ấn tử thần', icon: '💀', kind: 'zedmark', cd: 40, c: '#ff1a2a', range: 10, dmg: 60, knock: 2, delay: 4000, pct: 0.7, shDur: 6000, god: 450,
    desc: 'Lao vào kẻ địch gần nhất phía trước (10 m), không thể bị chọn làm mục tiêu trong lúc lao, chém và để lại DẤU ẤN TỬ THẦN; chỗ Zed đứng trước khi lao để lại một dư ảnh (bấm E để đổi chỗ về). Sau 4 giây dấu ấn nổ, gây thêm 70% tổng sát thương Zed đã gây lên mục tiêu kể từ lúc đánh dấu (sát thương chuẩn).' };
  // icon chiêu C / Z cho đúng nguyên tác (đặt sau khi mọi chiêu đã được khai báo)
  const fixIcon = (k, key, ic) => { const K = SPECIALS[k] && SPECIALS[k][key]; if (K) K.icon = ic; };
  fixIcon('thunder', 'kc', '⚡'); fixIcon('scout', 'z', '🗣️'); fixIcon('orangegi', 'z', '✨');
  // Cân bằng sát thương chiêu (đo bằng giả lập server lên bot đứng yên, tính theo sát thương / giây hồi chiêu):
  // chiêu vượt 1,8 lần trung vị cùng loại phím bị hạ về mức đó, chiêu Q yếu dưới 0,55 lần trung vị được nâng lên.
  // Hệ số nhân vào mọi trường sát thương của chiêu (kind 'rush' tính theo mult / min).
  const BALANCE = { // số: hệ số sát thương · [hệ số, hồi chiêu giây]: đặt luôn hồi chiêu
    foxninja: { Q: 2 }, crowcloak: { Q: 1.3 }, soundpillar: { Q: 1.68 }, satoru: { Q: 0.47 }, superman: { Q: 0.58 },
    alistar: { Q: 1.23 }, honglien: { Q: 0.61, Z: [0.9, 20] }, quanvu: { Q: 1.13, Z: [0.26, 20] }, saitama: { Q: 0.76, Z: [0.469, 20] }, jotaro: { Q: 1.44, Z: [1, 20] },
    bladecaptain: { E: 0.356 }, thunder: { Q: 1.3, E: 0.949, C: 1.3, Z: 1.3 }, cook: { Q: 1.2, E: 1.2, Z: 1.2 }, thor: { Z: 0.49 }, yangjian: { Z: [0.194, 20] }, phigiap: { Z: [0.266, 15] },
    lucius: { Z: [0.357, 20] }, deku: { Z: [0.487, 22] }, leesin: { Z: [1, 20] }, yone: { Z: [1, 20] },
  };
  const DMG_KEYS = ['dmg', 'fin', 'dmg2', 'endDmg', 'tdmg', 'dmgMin', 'dmgMax', 'rdmg', 'fdmg', 'cdmg', 'zoneDmg', 'pulseDmg', 'boom', 'bdmg', 'fieldDmg'];
  for (const [id, o] of Object.entries(BALANCE)) for (const [slot, v] of Object.entries(o)) {
    const [f, cd] = Array.isArray(v) ? v : [v];
    const B = SPECIALS[id], K = B && { Q: B, E: B.r, C: B.kc, Z: B.z }[slot]; if (!K) continue;
    if (f !== 1) for (const k of K.kind === 'rush' ? ['mult', 'min'] : DMG_KEYS) if (typeof K[k] === 'number') K[k] = Math.round(K[k] * f * 100) / 100;
    if (cd) K.cd = cd;
  }
  const PASSIVE = {
    aki:          { boss: 0.25, txt: 'Thợ săn quỷ: +25% sát thương lên quỷ (quái, boss)' },
    obrakhan:     { dr: 0.1, lunge: 5, pierce: 1, txt: 'Titan Strength: đòn đao xuyên qua thế đỡ (phá phòng thủ); mỗi đòn đánh thường LƯỚT tới kẻ địch trong 5 m trước mặt rồi chém cực mạnh; thân thể titan giảm 10% sát thương nhận vào' },
    waterblade:   { combo: 3, comboBurn: 3000, boss: 0.3, txt: 'Đòn chém thứ 3 liên tiếp thành Hinokami, gây bỏng 3 giây; +30% sát thương lên quỷ (quái, boss)' },
    thunder:      { stunCh: 0.2, stun: 500, txt: '20% mỗi đòn chém gây choáng 0,5 giây' },
    soundpillar:  { stunCh: 0.12, stun: 400, txt: 'Chấn âm: 12% mỗi đòn chém làm choáng 0,4 giây' },
    threeblade:   { low: 0.5, lowAtk: 0.2, txt: 'Enma hút khí: máu dưới 50% thì +20% sát thương' },
    cook:         { spd: 0.12, dr: 0.12, burn: 2500, burnCh: 0.35, txt: 'Huyết Thống Germa: cơ thể cường hoá – +12% tốc chạy, nhận ít hơn 12% sát thương; 35% đòn đánh thường gây bỏng 2,5 giây' },
    foxninja:     { regen: 0.02, regenLow: 0.3, txt: 'Cửu Vĩ: máu dưới 30% thì hồi 2% máu mỗi giây' },
    avenger:      { slow: 1500, txt: 'Kusanagi tẩm lôi: đòn đâm làm chậm 1,5 giây' },
    crowcloak:    { mark: 4000, txt: 'Kunai đánh dấu mục tiêu 4 giây: nhận thêm 15% sát thương từ mọi nguồn' },
    copyninja:    { dodge: 0.15, txt: 'Sharingan: 15% né hoàn toàn mọi đòn' },
    scout:        { dashCd: 0.6, regen: 0.01, txt: 'Thiết bị cơ động: lướt hồi nhanh hơn 40%; Tái sinh Titan: hồi 1% máu mỗi giây' },
    bladecaptain: { dashCd: 0.6, crit: 0.15, txt: 'Lướt hồi nhanh hơn 40%, 15% chí mạng (x1,8 sát thương)' },
    muzan:        { regen: 0.015, txt: 'Thủy tổ loài quỷ: tái sinh cực nhanh, hồi 1,5% máu mỗi giây' },
    moonblade:    { bleed: 2500, txt: 'Huyết Quỷ Kiếm: kiếm quỷ nhiều mắt – tầm chém xa hơn, vung nhanh hơn, mỗi nhát gây chảy máu 2,5 giây. Phím R: cởi / mặc lại áo' },
    moonbladex:   { bleed: 2500, txt: 'Huyết Quỷ Kiếm: kiếm quỷ nhiều mắt – tầm chém xa hơn, vung nhanh hơn, mỗi nhát gây chảy máu 2,5 giây' },
    david:        { cyber: 5, cyberMax: 100, cyberMul: 1.5, aspLow: 0.4, aspUp: 0.1, txt: 'Cơ thể cường hoá: mỗi đòn đánh trúng +5 điểm Cyberware (tối đa 100) – đủ 100 thì kỹ năng kế tiếp được cường hoá (+50% sát thương); máu dưới 40% tăng 10% tốc độ đánh; đang Sandevistan thì miễn nhiễm làm chậm' },
    yuta:         { dr: 0.1, txt: 'Rika bảo hộ: lời nguyền Rika luôn che chở, giảm 10% mọi sát thương nhận' },
    akaza:        { regen: 0.015, txt: 'Quỷ tái sinh: hồi 1,5% máu mỗi giây' },
    sylas:        { steal: 0.02, txt: 'Bùng nổ Petricite: mỗi chiêu tích 1 lượt (tối đa 3), đòn đánh thường kế tiếp xoay người quật xích 4,5 m; đòn trúng hồi 2% máu' },
    viego:        { txt: 'Cướp xác: hạ gục một nhân vật thì xác để lại linh hồn 6 giây; đứng gần bấm F để hồi 10% máu và nhập vào nhân vật đó 10 giây (Q / E / C đổi thành chiêu của nó, Z của Viego hồi ngay). Đánh thường vào kẻ bị Q đánh dấu hồi 5% sát thương gây ra.' },
    captain:      { dr: 0.12, txt: 'Huyết thanh siêu chiến binh: giảm 12% mọi sát thương nhận' },
    hulk:         { dr: 0.15, txt: 'Da Gamma: giảm 15% mọi sát thương nhận; đánh trúng hoặc bị đánh tích điểm Nộ cho chiêu E' },
    spiderman:    { dodge: 0.1, txt: 'Phản xạ nhện: 10% né mọi đòn đánh' },
    leesin:       { stunCh: 0.12, stun: 600, txt: 'Loạn đả: 12% mỗi cú đấm làm choáng 0,6 giây' },
    yangjian:     { crit: 0.2, txt: 'Nhị Lang Hiển Thánh: 20% mỗi nhát thương chí mạng (x1,8 sát thương). Mỗi lần trúng đòn tích Thần lực (tối đa 5 lớp): +4% sát thương mỗi lớp trong 8 giây' },
    qinshi:       { crit: 0.2, txt: 'Khí phách hoàng đế: 20% mỗi cú đấm chí mạng (x1,8 sát thương)' },
    quanvu:       { boss: 0.25, knockMul: 1.3, txt: 'Võ Thánh: đòn đao +25% sát thương lên quái và boss, hất văng mạnh hơn 30%' },
    ichigo:       { low: 0.35, lowAtk: 0.4, txt: 'Hollow trỗi dậy: máu dưới 35% thì +40% sát thương' },
    saitama:      { hakaiCh: 0.1, hakai: 0.15, txt: 'Một đấm: 10% mỗi cú đấm trừ thêm 15% máu hiện tại của mục tiêu (boss chỉ 2%)' },
    deku:         { stunCh: 0.15, stun: 600, txt: 'One For All: 15% mỗi cú đấm làm choáng 0,6 giây' },
    jotaro:       { dr: 0.15, txt: 'Star Platinum hộ thể: giảm 15% mọi sát thương nhận' },
    kaido:        { dr: 0.12, low: 0.4, lowAtk: 0.25, txt: 'Bách Thú: giảm 12% mọi sát thương nhận vào; máu dưới 40% thì +25% sát thương' },
    sukuna:       { crit: 0.2, txt: 'Vua Lời Nguyền: 20% mỗi đòn chí mạng (x1,8 sát thương)' },
    gokublack:    { crit: 0.15, spd: 0.06, txt: 'Thân xác Saiyan đánh cắp: 15% mỗi cú đấm chí mạng (x1,8 sát thương), +6% tốc chạy' },
    gokussj4:     { dr: 0.08, crit: 0.1, spd: 0.04, txt: 'Sức mạnh Đại Viên: giảm 8% sát thương nhận vào, 10% đấm chí mạng, +4% tốc chạy' },
    jiren:        { dr: 0.12, spd: 0.04, txt: 'Chiến binh mạnh nhất Vũ trụ 11: giảm 12% mọi sát thương nhận vào, +4% tốc chạy' },
    broly:        { dr: 0.08, aspLow: 0.5, aspUp: 0.3, txt: 'Saiyan Huyền Thoại: giảm 8% mọi sát thương nhận vào; dưới 50% máu cơn cuồng nộ bùng lên: +30% tốc đánh' },
    geto:         { dr: 0.1, regen: 0.008, txt: 'Chú Linh Thao Thuật: chú linh hộ thân giảm 10% mọi sát thương nhận, hồi 0,8% máu mỗi giây' },
    chainsaw:     { bleed: 2000, regen: 0.01, txt: 'Trái tim Quỷ Cưa: mỗi nhát cưa gây chảy máu 2 giây; hồi 1% máu mỗi giây' },
    jinwoo:       { crit: 0.15, spd: 0.08, txt: 'Chúa tể Bóng tối: 15% mỗi nhát đao chí mạng (x1,8 sát thương), +8% tốc chạy' },
    lucius:       { crit: 0.25, txt: 'Mũi thương sắc lẹm: 25% mỗi nhát đâm chí mạng (x1,8 sát thương)' },
    honglien:     { crit: 0.2, spin: 24, txt: 'Dấu ấn sát thủ: 20% mỗi nhát chém chí mạng (x1,8). Mỗi khi chiêu trúng mục tiêu, Akali xoay tròn liềm kama chém thêm một nhát CHÍ MẠNG' },
    thachphong:   { crit: 0.2, txt: 'Cuồng nộ: 20% mỗi nhát chém chí mạng (x1,8 sát thương)' },
    yone:         { crit: 0.3, txt: 'Thợ săn quỷ: 30% mỗi nhát kiếm chí mạng (x1,8 sát thương)' },
    ekko:         { crit: 0.2, txt: 'Cộng hưởng Z-Drive: 20% mỗi nhát kiếm chí mạng (x1,8 sát thương)' },
    chaukungfu:   { crit: 0.2, txt: 'Kỳ tài võ học: 20% mỗi cú đấm chí mạng (x1,8 sát thương)' },
    monkeyking:   { crit: 0.2, txt: 'Hoả nhãn kim tinh: 20% mỗi nhát gậy chí mạng (x1,8 sát thương)' },
    yasuo:        { crit: 0.3, txt: 'Kiếm khách gió: 30% mỗi nhát kiếm chí mạng (x1,8 sát thương)' },
    superman:     { dr: 0.15, dmgUp: 0.4, txt: 'Thân thép: nhận ít hơn 15% sát thương, gây thêm 40% sát thương' },
    phigiap:      { dmgUp: 0.4, txt: 'Giáp Mark: gây thêm 40% sát thương' },
    zed:          { lowHit: 0.3, txt: 'Khinh thường kẻ yếu: đòn chém vào mục tiêu dưới 50% máu gây thêm 30% sát thương' },
    alistar:      { dr: 0.1, txt: 'Da bò dày: nhận ít hơn 10% sát thương' },
    thor:         { stunCh: 0.15, stun: 500, zap: 1, txt: 'Thần sấm: 15% mỗi nhát búa gọi sét gây choáng 0,5 giây' },
    satoru:       { spMul: 0.7, dodge: 0.2, dodgeTxt: '♾️ VÔ HẠ HẠN', txt: 'Vô Hạ Hạn: 20% mọi đòn đánh không thể chạm tới Gojo (né hoàn toàn)' },
    toji:         { spMul: 0.7, spDr: 0.2, txt: 'Thiên dữ chú phược: nhận ít hơn 20% sát thương từ chiêu đặc biệt' },
  };
  const SAIYAN = {
    outfits: { orangegi: 1, prince: 1, strawhat: 1, foxninja: 1 }, // phím T: Goku, Vegeta (Saiyan) và Luffy (Gear)
    charge: 1000,  // ms gồng hét trước khi biến hình
    cd: 2.5,       // giây giữa 2 lần biến hình
    per: 0.1,      // +10% mỗi dạng
    forms: [
      { name: 'Thường' },
      // Goku (theo ảnh): tóc vàng dựng ngược → bờm dài không lông mày → dáng tóc thường màu đỏ, người mảnh → dựng ngược màu xanh, mỉm cười
      { name: 'Siêu Saiyan 2',    short: 'SSJ2',  hair: '#ffe14d', aura: '#ffe14d', spark: '#bfe8ff', eye: '#2ad0c0', style: 'ssj2' },
      { name: 'Siêu Saiyan 3',    short: 'SSJ3',  hair: '#ffd23a', aura: '#ffd23a', spark: '#bfe8ff', eye: '#2ad0c0', style: 'ss3', brows: 0 },
      { name: 'Siêu Saiyan God',  short: 'God',   hair: '#e0203a', aura: '#ff4a3a', eye: '#d81a40', slim: 1, style: 'god' },
      { name: 'Siêu Saiyan Blue', short: 'Blue',  hair: '#36c8ff', aura: '#2aa8ff', spark: '#e8faff', eye: '#2a9aff', style: 'ssj', mood: 'smile' },
      { name: 'Bản năng vô cực',  short: 'UI',    hair: '#e4eaf4', aura: '#cfe4ff', spark: '#ffffff', eye: '#d8e4ff', style: 'base', verb: 'BẢN NĂNG VÔ CỰC' },
    ],
    byOutfit: {
      // Broly Z: Legendary Super Saiyan – to lớn hơn (scale, bulk), không tăng tốc chạy (spd: 0); mood 'rage': mắt trắng dã, miệng gầm
      broly: [{ name: 'Thường' }, { name: 'Legendary Super Saiyan', short: 'LSSJ', hair: '#9cf03a', aura: '#5aff3a', spark: '#d8ffb0', eye: '#ffffff', style: 'lssj', mood: 'rage', per: 0.3, atk: 1, def: 0.5, spd: 0, scale: 1.14, bulk: 1.1, verb: 'LEGENDARY SUPER SAIYAN' }],
      gokublack: [{ name: 'Thường' }, { name: 'Super Saiyan Blue Tóc Hồng', short: 'Blue', hair: '#ff6ab8', aura: '#2aa8ff', spark: '#e8faff', eye: '#2a9aff', style: 'ssj', per: 0.2, atk: 1, def: 0.5, verb: 'SUPER SAIYAN BLUE' }], // atk / def: mức riêng cho sát thương và phòng thủ (máu, tốc chạy theo per)
      // Naruto (phím C): Hiền nhân thuật (áo choàng đỏ, viền mắt cam) → Cửu Vĩ Kurama (thân sáng vàng, vân đen) → Baryon (đỏ cam, khói tím)
      foxninja: [
        { name: 'Thường' },
        { name: 'Hiền nhân thuật', short: 'Tiên', aura: '#ff9a2a', eye: '#ffb020', style: 'base', verb: 'TIÊN NHÂN THUẬT' },
        { name: 'Cửu Vĩ – Kurama', short: 'Cửu Vĩ', hair: '#ffd23a', aura: '#ffc42a', spark: '#fff0a0', eye: '#ff7a10', style: 'base', verb: 'CỬU VĨ HÓA' },
        { name: 'Chế độ Baryon', short: 'Baryon', hair: '#ffb02a', aura: '#ff5a2a', spark: '#d8a0ff', eye: '#c8a0ff', style: 'base', scale: 1.05, verb: 'CHẾ ĐỘ BARYON' },
      ],
      // Vegeta: luôn giữ chỏm tóc lửa chữ M, chỉ đổi màu; SSJ2 dựng cao hơn
      prince: [
        { name: 'Thường' },
        { name: 'Siêu Saiyan 2',    short: 'SSJ2', hair: '#ffe14d', aura: '#ffe14d', spark: '#bfe8ff', eye: '#2ad0c0', style: 'flame2' },
        { name: 'Siêu Saiyan Blue', short: 'Blue', hair: '#36c8ff', aura: '#2aa8ff', spark: '#e8faff', eye: '#2a9aff', style: 'flame' },
        { name: 'Bản ngã tối thượng', short: 'Ego', hair: '#8a3ad8', aura: '#a040ff', spark: '#ff7ad8', eye: '#d040c8', style: 'flame2', bulk: 1.12 },
      ],
      // Luffy: Gear 2 (hơi nước hồng) → Gear 4 Boundman (to, cơ bắp, hơi nước cam) → Gear 5 Nika (tóc trắng bồng như mây)
      strawhat: [
        { name: 'Thường' },
        { name: 'Gear 2', short: 'G2', aura: '#ff8aa8', steam: '#ffc0d0', style: 'base', verb: 'GEAR SECOND' },
        { name: 'Gear 3', short: 'G3', aura: '#ffb060', style: 'base', verb: 'GEAR THIRD' },
        { name: 'Gear 4 – Boundman', short: 'G4', aura: '#ff6a2a', steam: '#ffb08a', style: 'base', bulk: 1.3, scale: 1.12, verb: 'GEAR FOURTH' },
        { name: 'Gear 5 – Nika', short: 'G5', hair: '#f4f4f0', aura: '#ffffff', spark: '#ffffff', eye: '#d82a2a', style: 'nika', scale: 1.05, verb: 'GEAR FIFTH' },
      ],
    },
  };
  // Luffy: chiêu phím Q / E đổi theo gear (chỉ số trong bảng: Thường, G2, G3, G4, G5)
  const GEAR = [null,
    { hits: 4, every: 0.6, c: '#ff8aa8', fist: 1.1 },                         // G2: đấm nhanh như súng máy, bốc hơi
    { dmg: 1.5, len: 3.5, arc: 1.5, knock: 1.35, c: '#ffc9a0', fist: 3.2 },    // G3: nắm đấm khổng lồ
    { dmg: 1.75, len: 1.5, arc: 1.2, knock: 1.6, c: '#2a1418', fist: 2.2 },    // G4: tay haki đen
    { dmg: 2.0, len: 6, arc: 2.0, knock: 1.7, c: '#ffffff', fist: 3.0, hits: 3 }, // G5: cao su vô hạn
  ];
  const formsOf = (outfit) => SAIYAN.byOutfit[outfit] || SAIYAN.forms;
  // phần chỉ số cộng thêm của dạng hiện tại: F.per nếu dạng có mức riêng, không thì +10% mỗi dạng
  const formAdd = (o) => { if (!o || !o.form) return 0; const F = o.profile && formsOf(o.profile.outfit)[o.form]; return (F && F.per) || o.form * SAIYAN.per; };
  const formMul = (o) => 1 + formAdd(o);
  const formStat = (o, k) => { if (!o || !o.form) return 0; const F = o.profile && formsOf(o.profile.outfit)[o.form]; return F && F[k] !== undefined ? F[k] : formAdd(o); };
  const formAtkMul = (o) => 1 + formStat(o, 'atk'), formDefMul = (o) => 1 + formStat(o, 'def');
  // hệ số tốc chạy từ chỉ số (rương + biến hình): tối đa +50%
  const spdMul = (o) => (1 + Math.min(STATS.spd.max, ((o && o.st && o.st.spd) || 0) + formStat(o, 'spd'))) * (1 + (((o && o.profile && PASSIVE[o.profile.outfit]) || {}).spd || 0));

  const HAIRS = [
    { id: 'short', name: 'Ngắn' }, { id: 'spiky', name: 'Dựng nhọn' }, { id: 'long', name: 'Dài' },
    { id: 'twin', name: 'Hai bím' }, { id: 'pony', name: 'Đuôi ngựa' }, { id: 'bob', name: 'Bob' },
    { id: 'buns', name: 'Hai búi' }, { id: 'braid', name: 'Tết dài' }, { id: 'topknot', name: 'Búi samurai' }, { id: 'wolf', name: 'Wolf cut' },
    { id: 'curly', name: 'Xoăn' }, { id: 'mohawk', name: 'Mohican' }, { id: 'hime', name: 'Công chúa' }, { id: 'sidepony', name: 'Đuôi lệch' },
    { id: 'afro', name: 'Afro' }, { id: 'undercut', name: 'Undercut' }, { id: 'flame', name: 'Lửa dựng' }, { id: 'ssj', name: 'Dựng cao' },
    { id: 'curtain', name: 'Bổ mái' }, { id: 'toji', name: 'Tóc Toji' }, { id: 'gojo', name: 'Tóc Gojo' },
  ];
  const ACCS = [
    { id: 'none', name: 'Không' }, { id: 'glasses', name: 'Kính' }, { id: 'headband', name: 'Băng đô' },
    { id: 'cat', name: 'Tai mèo' }, { id: 'mask', name: 'Khẩu trang' }, { id: 'nonla', name: 'Nón lá' },
  ];

  const MAPS = {
    zombie:   { name: 'Vùng Đất Chết', icon: '🧟', desc: 'Chiến dịch hợp tác sống sót: 6 khu liên kết (dân cư, trung tâm, quân sự, tàu điện ngầm, phòng thí nghiệm, vùng đất chết), 8 loại zombie, 6 boss, nhiệm vụ, wave, nhiễm virus, chế tạo, ngày/đêm. Chơi 1 mình hoặc cùng bạn bè.', half: 90, seed: 2026, noBoss: 1, zm: 1 },
    beach:    { name: 'Bãi biển',    icon: '🏖️', desc: 'Bãi cát rộng, dừa, thuyền mắc cạn, 6 nhà gỗ. Boss: 🐉 Rồng Lửa.', half: 75, seed: 11 },
    street:   { name: 'Khu phố',     icon: '🏙️', desc: 'Ngã tư đêm, xe đỗ, 10 cửa hàng. Boss: ⚡ Chiến Thần Kim Quang.', half: 72, seed: 22 },
    cemetery: { name: 'Nghĩa trang', icon: '⚰️', desc: 'Sương mù, bia mộ, nhà nguyện và hầm mộ cổ. Boss: 👹 Quỷ Vương.', half: 70, seed: 33 },
    park:     { name: 'Công viên',   icon: '⛲', desc: 'Đài phun nước, quán cà phê, 7 nhà nghỉ chân. Boss: 🧊 Rồng Băng.', half: 75, seed: 44 },
    tea:      { name: 'Quán trà đá', icon: '🍵', desc: 'Vỉa hè Sài Gòn, ghế nhựa, 8 căn nhà phố. Boss: 🐒 Tôn Ngộ Không.', half: 64, seed: 55 },
    desert:   { name: 'Sa mạc',      icon: '🏜️', desc: "Cồn cát nóng bỏng, xương rồng, tàn tích đá cổ, 6 nhà đất. Boss: 🛡️ K'Sante.", half: 70, seed: 77 },
    forest:   { name: 'Rừng hoa',    icon: '🌺', desc: 'Khu rừng rậm rạp, cây cổ thụ, anh đào, phượng tím và thảm hoa rực rỡ, 6 nhà gỗ. Boss: 🌸 Kẻ Hủy Diệt Giấc Mơ.', half: 70, seed: 88 },
    stadium:  { name: 'Sân World Cup', icon: '🏟️', desc: 'Sân vận động World Cup: mặt cỏ kẻ sọc, khung thành, bảng quảng cáo, khán đài kín người. Boss: ⚽ Anh Bảy.', half: 70, seed: 99 },
    titan:    { name: 'Hành tinh Titan', icon: '🟣', desc: 'Hành tinh Titan hoang tàn dưới bầu trời tím cam: tàn tích đá đen, tinh thể phát sáng, đá tảng sắc nhọn và mặt trăng khổng lồ. Boss: 🟣 Thanos.', half: 70, seed: 111 },
    stream:   { name: 'Phòng Stream', icon: '🎧', desc: 'Studio livestream về đêm: sàn LED nhấp nháy, dàn loa thùng, cột đèn neon, bàn ghế gaming, màn hình lớn chiếu trận Liên Minh, 6 phòng stream. Boss: 🎧 Tú Sena.', half: 66, seed: 135 },
    jujutsu:  { name: 'Chú thuật hồi chiến', icon: '🌀', desc: 'Trường cao chuyên chú thuật lúc hoàng hôn: đền chùa mái cong, cổng torii, đèn đá, rừng tre và anh đào, 6 dãy nhà gỗ. Boss: 🌀 Gojo Satoru.', half: 70, seed: 99 },
    italy:    { name: 'Phố Ý (Italy)', icon: '🇮🇹', desc: 'Thị trấn Ý kiểu cs_italy (Half-Life): quảng trường lát đá, tháp chuông, cổng vòm, chợ rau quả, hầm rượu vang, 9 căn nhà. Không có boss – người sống sót cuối cùng thắng.', half: 66, seed: 123, noBoss: 1 },
    tenkaichi: { name: 'Võ đài Thiên hạ đệ nhất', icon: '🐉', desc: 'Võ đài Dragon Ball: mỗi người được bốc ngẫu nhiên 3 nhân vật nguyên tác (có đủ chiêu Q, E, C, 7000 máu), chọn 1 rồi bấm Sẵn sàng, đủ người sẵn sàng là đấu. Không có boss.', half: 44, seed: 7, noBoss: 1, randomAnime: 1, pick3: 1 },
    aram:     { name: 'Cầu Băng (ARAM)', icon: '❄️', desc: 'ARAM 5 đấu 5 trên một cây cầu băng hẹp, RANDOM nhân vật anime (thiếu người thì bot vào thay). Mỗi đội 3 trụ (2 trụ phụ 10.000 máu, 1 trụ chính 50.000 máu), phá trụ chính đối phương là thắng. Gục thì 15 giây sau hồi sinh ở tế đàn. Không có cục máu hay rương vũ khí – chỉ có rương lõi: nhặt đủ 3 rương được chọn 1 trong 3 lõi.', half: 64, halfX: 11, seed: 5, noBoss: 1, randomAnime: 1, aram: 1 },
    neon:     { name: 'Phố Neon', icon: '🌃', desc: 'Thành phố tương lai về đêm dưới mưa: biển hiệu neon, xe bay đỗ ven đường, máy bán hàng, tháp hologram, 8 cửa hiệu. Thỉnh thoảng cả khu MẤT ĐIỆN tối om vài giây. Boss: 🤖 Chủ Nhiệm AI.', half: 68, seed: 147, blackout: 1 },
    space:    { name: 'Trạm Không Gian', icon: '🛰️', desc: 'Trạm vũ trụ quỹ đạo: TRỌNG LỰC THẤP (nhảy cao, bị hất văng xa), lò phản ứng giữa trạm, khoang thuỷ canh, cửa sổ nhìn ra Trái Đất. Định kỳ một vách bị thủng, HÚT người về phía lỗ thủng. Boss: 👽 Dị Chủng X.', half: 64, seed: 159, grav: 0.5, breach: 1 },
    office:   { name: 'Công ty',    icon: '🏢', desc: 'Văn phòng rộng: dãy bàn làm việc, phòng họp, phòng máy chủ. Boss: 👔 Anh Thuận.', half: 56, seed: 66 },
  };

  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const mapCache = {};
  const FLAT_ROOF = new Set(['streamroom', 'titanruin', 'adobe', 'meeting', 'shop', 'neonshop', 'spacepod']); // kiểu nhà mái bằng (khớp maps.js)
  function houseCols(o) {
    const cols = [], c = Math.cos(o.ry), sn = Math.sin(o.ry);
    const add = (lx, lz) => cols.push({ x: o.x + lx * c + lz * sn, z: o.z - lx * sn + lz * c, r: 0.62, h: o.h });
    for (let x = -o.w / 2; x <= o.w / 2 + 0.01; x += 0.9) { add(x, -o.d / 2); if (Math.abs(x) > 1.5) add(x, o.d / 2); }
    for (let z = -o.d / 2 + 0.9; z < o.d / 2 - 0.5; z += 0.9) { add(-o.w / 2, z); add(o.w / 2, z); }
    return cols;
  }
  /* ---------------- Zombie Apocalypse (chiến dịch hợp tác) ---------------- */
  // +Z = Bắc; góc nhìn về +Z thì bên phải là -X nên Đông = -X. Lưới 3×3 ô 60 m.
  const ZM = {
    // thứ tự mở khoá; gate i mở khi hạ boss của khu i
    zones: [
      { id: 'res',   name: 'Residential Zone',      vn: 'Khu dân cư',       diff: 'Dễ',        x: 0,   z: -60, safe: [0, -80],   arena: [0, -48],  boss: 'zbrute',  color: '#7a8a5a', dark: 0,
        obj: { text: 'Giải cứu người sống sót', verb: 'Đang giải cứu', icon: '🙋', k: 'npc', pts: [[-19, -62], [20, -50], [-13, -38]] } },
      { id: 'city',  name: 'Downtown City',         vn: 'Trung tâm TP',     diff: 'Trung bình', x: 0,  z: 0,   safe: [19, -19],  arena: [0, 3],    boss: 'zqueen',  color: '#5a5f6a', dark: 0,
        obj: { text: 'Tìm linh kiện mở cổng quân sự', verb: 'Đang lấy linh kiện', icon: '⚙️', k: 'part', pts: [[-21, 15], [21, 19], [-19, -18]] } },
      { id: 'mil',   name: 'Military Base',         vn: 'Căn cứ quân sự',   diff: 'Khó',       x: 0,   z: 60,  safe: [-19, 40],  arena: [0, 66],   boss: 'zcolonel', color: '#5a6a48', dark: 0,
        obj: { text: 'Thu thập dữ liệu nguồn gốc virus', verb: 'Đang tải dữ liệu', icon: '💾', k: 'data', pts: [[-20, 76], [21, 72], [19, 44]] } },
      { id: 'sub',   name: 'Underground Subway',    vn: 'Tàu điện ngầm',    diff: 'Rất khó',   x: 60,  z: 0,   safe: [39, 18],   arena: [64, 0],   boss: 'zstalker', color: '#33333c', dark: 1,
        obj: { text: 'Bật cầu dao tìm đường tới phòng thí nghiệm', verb: 'Đang bật cầu dao', icon: '⚡', k: 'switch', pts: [[78, 20], [74, -21], [44, -19]] } },
      { id: 'lab',   name: 'Biohazard Laboratory',  vn: 'Phòng thí nghiệm', diff: 'Cực khó',   x: -60, z: 0,   safe: [-40, -18], arena: [-64, 0],  boss: 'zexperiment', color: '#8a98a0', dark: 0,
        obj: { text: 'Lấy mẫu virus trong phòng thí nghiệm', verb: 'Đang lấy mẫu', icon: '🧪', k: 'sample', pts: [[-78, 19], [-76, -20], [-45, 16]] } },
      { id: 'dead',  name: 'Dead Zone',             vn: 'Vùng Đất Chết',    diff: 'Cuối cùng', x: -60, z: 60,  safe: [-40, 39],  arena: [-66, 66], boss: 'zapoc',   color: '#4a2a2a', dark: 0.5,
        obj: { text: 'Phá huỷ ổ lây nhiễm', verb: '', icon: '🦠', k: 'node', pts: [[-80, 46], [-48, 78], [-78, 78]] } },
    ],
    // cổng i nối khu i → khu i+1: tâm, hướng (axis 'x' = cổng chạy dọc trục x)
    gates: [{ x: 0, z: -30, axis: 'x' }, { x: 0, z: 30, axis: 'x' }, { x: 30, z: 0, axis: 'z' }, { x: -30, z: 0, axis: 'z' }, { x: -60, z: 30, axis: 'x' }],
    gateW: 10,
    // [x1, z1, x2, z2]: tường ngăn giữa các khu (cổng chừa ở giữa)
    walls: [
      [-30, -30, -5, -30], [5, -30, 30, -30], [-30, 30, -5, 30], [5, 30, 30, 30], [30, -30, 30, -5], [30, 5, 30, 30], [-30, -30, -30, -5], [-30, 5, -30, 30],
      [-90, 30, -65, 30], [-55, 30, -30, 30],
      [-30, 30, -30, 90], [30, 30, 30, 90], [30, -90, 30, -30], [-30, -90, -30, -30], [30, 30, 90, 30], [30, -30, 90, -30], [-90, -30, -30, -30],
    ],
    // boss hp: [đội 4 người thường, đội 4 nhân vật anime]
    // pct: sát thương mỗi đòn theo % máu tối đa của người bị đánh
    types: {
      walker:  { name: 'Walker',      icon: '🧟', hp: 600,  speed: 2.4, pct: 0.05,  range: 1.6, cd: 1300, rad: 0.42, h: 1.8, scale: 1,    skin: '#8fbf7a', accent: '#4a5a3a' },
      runner:  { name: 'Runner',      icon: '🏃', hp: 1000,  speed: 5.0, pct: 0.05, range: 1.5, cd: 900,  rad: 0.4,  h: 1.7, scale: 0.94, skin: '#c9b27a', accent: '#8a2a2a' },
      tank:    { name: 'Tank',        icon: '🦍', hp: 3000, speed: 1.9, pct: 0.05,  range: 2.4, cd: 2000, rad: 0.8,  h: 2.8, scale: 1.55, skin: '#7a9a6a', accent: '#5a3a2a' },
      bloater: { name: 'Bloater',     icon: '🤢', hp: 2000,  speed: 2.2, pct: 0.05,  range: 1.8, cd: 1600, rad: 0.65, h: 2.0, scale: 1.1,  skin: '#a8c84a', accent: '#6a7a1a' },
      screamer:{ name: 'Screamer',    icon: '😱', hp: 1020,  speed: 3.0, pct: 0.1,  range: 1.6, cd: 1400, rad: 0.42, h: 1.85, scale: 1.02, skin: '#d8b0c8', accent: '#8a1a5a' },
      armored: { name: 'Armored',     icon: '🪖', hp: 2000,  speed: 2.8, pct: 0.08,  range: 1.8, cd: 1300, rad: 0.5,  h: 2.0, scale: 1.1,  skin: '#8aa88a', accent: '#3a4a2a', def: 300 },
      crawler: { name: 'Crawler',     icon: '🕷️', hp: 1000,  speed: 4.4, pct: 0.07,  range: 1.6, cd: 1100, rad: 0.45, h: 0.9, scale: 1,    skin: '#6a7a6a', accent: '#1a1a1a' },
      abom:    { name: 'Abomination', icon: '👾', hp: 2500, speed: 3.2, pct: 0.13,  range: 3.0, cd: 1600, rad: 1.1,  h: 3.4, scale: 1.9,  skin: '#a86a7a', accent: '#4a0a1a' },
    },
    // loại zombie theo khu: [loại, trọng số]
    spawnTable: [
      [['walker', 8], ['runner', 2], ['bloater', 1]],
      [['walker', 5], ['runner', 4], ['screamer', 1], ['bloater', 1], ['tank', 0.4]],
      [['walker', 3], ['armored', 5], ['runner', 2], ['tank', 0.8], ['screamer', 0.5]],
      [['crawler', 6], ['walker', 3], ['runner', 2], ['screamer', 0.6], ['bloater', 1]],
      [['bloater', 3], ['runner', 3], ['armored', 2], ['crawler', 2], ['tank', 1], ['abom', 0.3]],
      [['walker', 3], ['runner', 3], ['armored', 2], ['crawler', 2], ['bloater', 1.5], ['screamer', 1], ['tank', 1], ['abom', 0.7]],
    ],
    bosses: {
      zbrute:      { hp: [20750, 50750], def: 40,  rad: 1.3, h: 4.0, speed: 3.6, pct: 0.14, range: 3.6, scale: 2.3, skin: '#8a9a5a', accent: '#5a3a1a', reward: 'Heavy Armor: cả đội +40 phòng thủ' },
      zqueen:      { hp: [30800, 60600], def: 52,  rad: 0.9, h: 3.3, speed: 4.2, pct: 0.10, range: 2.8, scale: 1.9, skin: '#d8c0d8', accent: '#8a1a6a', reward: 'Vũ khí hiếm cho mỗi người' },
      zcolonel:    { hp: [50200, 71400], def: 90, rad: 1.1, h: 3.7, speed: 3.2, pct: 0.12, range: 3.0, scale: 2.1, skin: '#7a9a7a', accent: '#2a3a1a', reward: 'Military Keycard + súng tên lửa' },
      zstalker:    { hp: [65250, 80250], def: 100, rad: 1.0, h: 3.0, speed: 10, pct: 0.11, range: 2.8, scale: 1.75, skin: '#4a4a5a', accent: '#101018', reward: 'Mutant Core: cả đội +25 tấn công' },
      zexperiment: { hp: [80750, 90750], def: 200, rad: 1.4, h: 4.3, speed: 17, pct: 0.14, range: 3.8, scale: 2.45, skin: '#9ac84a', accent: '#3a6a0a', reward: 'Virus Sample: chữa nhiễm, cả đội +25% máu' },
      zapoc:       { hp: [117500, 297500], def: 300, rad: 1.8, h: 5.4, speed: 20, pct: 0.17, range: 4.6, scale: 3.1, skin: '#7a2a3a', accent: '#1a0006', reward: 'Legendary Weapon + Ending' },
    },
    boost: 1.5, // vật phẩm chỉ số trên map này mạnh gấp 1,5
    craft: { med: { cost: 3, name: 'Thuốc', icon: '💉', key: '4', desc: 'Hồi 50% máu, chữa nhiễm' }, ammo: { cost: 2, name: 'Đạn', icon: '🔸', key: '5', desc: '+20 đạn' }, trap: { cost: 4, name: 'Bẫy nổ', icon: '💣', key: '6', desc: 'Đặt mìn dưới chân' } },
    day: 150000, night: 90000,
  };
  // khu chứa điểm (x, z); -1 nếu là vùng chết ngoài bản đồ
  function zmZoneAt(x, z) { for (let i = 0; i < ZM.zones.length; i++) { const Z = ZM.zones[i]; if (Math.abs(x - Z.x) <= 30 && Math.abs(z - Z.z) <= 30) return i; } return -1; }
  function genZombie(id, meta, open) {
    const R = rng(meta.seed), half = meta.half, obs = [], pickups = [], spawns = [];
    const S0 = ZM.zones[0].safe;
    for (let i = 0; i < 16; i++) spawns.push([S0[0] + ((i % 4) - 1.5) * 2.2, S0[1] + 2 + Math.floor(i / 4) * 2.2, 0]);
    const keep = [];
    for (const Z of ZM.zones) { keep.push([Z.safe[0], Z.safe[1], 7], [Z.arena[0], Z.arena[1], 10]); for (const p of Z.obj.pts) keep.push([p[0], p[1], 3.5]); }
    for (const g of ZM.gates) keep.push([g.x, g.z, 8]);
    const free = (x, z, r) => {
      const zi = zmZoneAt(x, z); if (zi < 0) return false;
      const Z = ZM.zones[zi]; if (Math.abs(x - Z.x) > 28.5 - r || Math.abs(z - Z.z) > 28.5 - r) return false;
      for (const k of keep) if (Math.hypot(x - k[0], z - k[1]) < r + k[2]) return false;
      for (const o of obs) if (o.k !== 'zwall' && o.k !== 'zgate' && Math.hypot(x - o.x, z - o.z) < r + o.r + 1.6) return false;
      return true;
    };
    const line = (x1, z1, x2, z2) => { const len = Math.hypot(x2 - x1, z2 - z1), n = Math.max(1, Math.ceil(len / 1.3)), a = []; for (let i = 0; i <= n; i++) a.push({ x: x1 + (x2 - x1) * i / n, z: z1 + (z2 - z1) * i / n, r: 0.95, h: 40, nc: 1 }); return a; };
    for (const [x1, z1, x2, z2] of ZM.walls) obs.push({ k: 'zwall', x: (x1 + x2) / 2, z: (z1 + z2) / 2, r: 0, h: 6, ry: x1 === x2 ? Math.PI / 2 : 0, len: Math.hypot(x2 - x1, z2 - z1), cols: line(x1, z1, x2, z2), s: 0 });
    ZM.gates.forEach((g, i) => {
      if (i < open) return;
      const w = ZM.gateW / 2 - 0.6, cols = g.axis === 'x' ? line(g.x - w, g.z, g.x + w, g.z) : line(g.x, g.z - w, g.x, g.z + w);
      obs.push({ k: 'zgate', gate: i, x: g.x, z: g.z, r: 0, h: 6, ry: g.axis === 'x' ? 0 : Math.PI / 2, len: ZM.gateW, cols, s: 0 });
    });
    const house = (zi, style, lx, lz, w, d, h) => {
      const Z = ZM.zones[zi], x = Z.x + lx, z = Z.z + lz;
      const o = { k: 'house', style, x, z, r: Math.hypot(w, d) / 2, h, w, d, ry: Math.round(Math.atan2(Z.x - x, Z.z - z) / (Math.PI / 2)) * (Math.PI / 2), s: 0 };
      o.cols = houseCols(o); obs.push(o); pickups.push({ k: 'chest', x, z, home: 1 });
    };
    house(0, 'cabin', -18, 12, 9, 7, 3.4); house(0, 'cabin', 18, 14, 9, 7, 3.4); house(0, 'cabin', -19, -14, 9, 7, 3.4); house(0, 'townhouse', 19, -14, 9, 8, 4);
    house(1, 'shop', -13, 17, 10, 8, 4); house(1, 'shop', 14, -6, 10, 8, 4); // cửa hàng vũ khí + bệnh viện
    house(2, 'adobe', -17, 4, 10, 8, 3.8); house(2, 'adobe', 17, -4, 10, 8, 3.8);
    house(4, 'titanruin', -11, 17, 10, 8, 4); house(4, 'titanruin', 11, -17, 10, 8, 4); house(4, 'titanruin', -13, -15, 9, 8, 4);
    const scatter = (zi, k, n, rmin, rmax, hmin, hmax) => {
      const Z = ZM.zones[zi];
      for (let c = 0, tr = 0; c < n && tr < n * 60; tr++) {
        const r = rmin + R() * (rmax - rmin), x = Z.x + (R() * 2 - 1) * 27, z = Z.z + (R() * 2 - 1) * 27;
        if (!free(x, z, r)) continue;
        obs.push({ k, x, z, r, h: hmin + R() * (hmax - hmin), ry: R() * Math.PI * 2, s: Math.floor(R() * 3) }); c++;
      }
    };
    scatter(0, 'car', 6, 1.6, 1.6, 1.5, 1.5); scatter(0, 'barrel', 8, 0.5, 0.5, 1.1, 1.1); scatter(0, 'deadtree', 10, 0.4, 0.5, 4, 6); scatter(0, 'bench', 4, 0.9, 0.9, 0.6, 0.6);
    scatter(1, 'ztower', 7, 3.0, 4.0, 12, 24); scatter(1, 'car', 9, 1.6, 1.6, 1.5, 1.5); scatter(1, 'lamp', 8, 0.25, 0.25, 5, 5); scatter(1, 'crate', 8, 0.75, 0.75, 1.2, 1.2);
    scatter(2, 'ztent', 5, 2.4, 2.4, 2.6, 2.6); scatter(2, 'zsandbag', 14, 1.1, 1.1, 1.1, 1.1); scatter(2, 'crate', 14, 0.75, 0.75, 1.2, 1.2); scatter(2, 'barrel', 10, 0.5, 0.5, 1.1, 1.1);
    scatter(3, 'ztrain', 5, 3.0, 3.0, 3.2, 3.2); scatter(3, 'zpillar', 22, 0.8, 0.8, 6, 6); scatter(3, 'barrel', 8, 0.5, 0.5, 1.1, 1.1); scatter(3, 'crate', 8, 0.75, 0.75, 1.2, 1.2);
    scatter(4, 'zvat', 12, 1.1, 1.1, 3.6, 3.6); scatter(4, 'crate', 8, 0.75, 0.75, 1.2, 1.2); scatter(4, 'barrel', 10, 0.5, 0.5, 1.1, 1.1);
    scatter(5, 'zflesh', 14, 0.9, 1.8, 2, 4); scatter(5, 'deadtree', 12, 0.4, 0.5, 4, 6); scatter(5, 'grave', 14, 0.6, 0.6, 1.2, 1.2); scatter(5, 'car', 4, 1.6, 1.6, 1.5, 1.5);
    ZM.zones.forEach((Z) => {
      const put1 = (k, n) => { for (let c = 0, tr = 0; c < n && tr < n * 80; tr++) { const x = Z.x + (R() * 2 - 1) * 26, z = Z.z + (R() * 2 - 1) * 26; if (!free(x, z, 1) || pickups.some((p) => Math.hypot(p.x - x, p.z - z) < 7)) continue; pickups.push({ k, x, z }); c++; } };
      put1('chest', 3); put1('item', 3); put1('hp', 4); put1('ammo', 4); put1('mythic', 1);
    });
    for (let i = pickups.length - 1; i >= 0; i--) if (pickups[i].k === 'chest' || pickups[i].k === 'ammo') pickups.splice(i, 1); // bỏ nhặt vũ khí: không còn rương vũ khí / hộp đạn
    pickups.forEach((p, i) => { p.id = i + 1; });
    const cols = [];
    for (const o of obs) { if (o.cols) for (const c of o.cols) cols.push(c); else if (o.r > 0) cols.push({ x: o.x, z: o.z, r: o.r, h: o.h }); }
    const roofs = obs.filter((o) => o.k === 'house').map((o) => ({ x: o.x, z: o.z, ry: o.ry, w: o.w, d: o.d, h: o.h, flat: FLAT_ROOF.has(o.style), rh: o.h * 0.6 }));
    return { id, name: meta.name, half, zm: 1, open, obstacles: obs, cols, roofs, spawns, pickups, boss: null, vspots: [] };
  }

  function genMap(id) {
    if (mapCache[id]) return mapCache[id];
    if (id === 'zombie' || id.startsWith('zombie@')) return (mapCache[id] = genZombie(id, MAPS.zombie, +id.split('@')[1] || 0)); // zombie@n: n cổng đã mở
    const meta = MAPS[id] || MAPS.beach;
    if (meta.aram) return (mapCache[id] = genAram(id, meta));
    const R = rng(meta.seed);
    const half = meta.half;
    const spawns = [];
    const sr = half * 0.62;
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const x = Math.sin(a) * sr, z = Math.cos(a) * sr;
      spawns.push([x, z, Math.atan2(-x, -z)]);
    }
    const obs = [], pickups = [];
    function free(x, z, r) {
      if (Math.abs(x) > half - r - 1.2 || Math.abs(z) > half - r - 1.2) return false;
      for (const s of spawns) if (Math.hypot(x - s[0], z - s[1]) < r + 2.8) return false;
      for (const o of obs) if (Math.hypot(x - o.x, z - o.z) < r + o.r + 1.0) return false;
      return true;
    }
    function two(o, off, rr) {
      return [
        { x: o.x + Math.sin(o.ry) * off, z: o.z + Math.cos(o.ry) * off, r: rr, h: o.h },
        { x: o.x - Math.sin(o.ry) * off, z: o.z - Math.cos(o.ry) * off, r: rr, h: o.h },
      ];
    }
    function fixed(k, x, z, r, h, ry, cols) {
      const o = { k, x, z, r, h, ry: ry || 0, s: 0 };
      if (cols) o.cols = cols(o);
      obs.push(o);
      return o;
    }
    function scatter(k, n, rmin, rmax, hmin, hmax, opt) {
      opt = opt || {};
      let c = 0, tries = 0;
      while (c < n && tries < n * 60) {
        tries++;
        const r = rmin + R() * (rmax - rmin);
        const x = (R() * 2 - 1) * (half - 2), z = (R() * 2 - 1) * (half - 2);
        if (opt.ring && Math.hypot(x, z) < opt.ring) continue;
        if (!free(x, z, r)) continue;
        const h = hmin + R() * (hmax - hmin);
        const o = { k, x, z, r, h, ry: opt.snap ? Math.floor(R() * 4) * Math.PI / 2 : R() * Math.PI * 2, s: Math.floor(R() * 3) };
        if (opt.cols) o.cols = opt.cols(o);
        obs.push(o); c++;
      }
    }
    function houses(style, n, w, d, h, minR) {
      let c = 0, tries = 0;
      while (c < n && tries < 900) {
        tries++;
        const x = (R() * 2 - 1) * (half - 14), z = (R() * 2 - 1) * (half - 14);
        if (Math.hypot(x, z) < minR) continue;
        const r = Math.hypot(w, d) / 2;
        if (!free(x, z, r)) continue;
        const ry = Math.round(Math.atan2(-x, -z) / (Math.PI / 2)) * (Math.PI / 2); // cửa quay về phía trung tâm
        const o = { k: 'house', style, x, z, r, h, w, d, ry, s: 0 };
        o.cols = houseCols(o); obs.push(o); pickups.push({ k: 'chest', x, z, home: 1 }); c++;
      }
    }
    const car = (o) => two(o, 0.95, 1.0);

    if (id === 'beach') {
      fixed('hut', -38, -34, 3, 3.2, 0.3);
      fixed('hut', 48, -42, 3, 3.2, 1.2);
      fixed('boat', 34, 30, 2.6, 1.5, 0.6, (o) => two(o, 1.3, 1.3));
      fixed('boat', -50, 52, 2.6, 1.5, 2.2, (o) => two(o, 1.3, 1.3));
      houses('cabin', 6, 9, 7, 3.4, 14);
      scatter('palm', 55, 0.4, 0.4, 7, 9);
      scatter('rock', 28, 1.0, 1.8, 1.2, 2.2);
      scatter('umbrella', 20, 0.3, 0.3, 2.4, 2.4);
      scatter('lounger', 20, 0.8, 0.8, 0.5, 0.5);
      scatter('sandcastle', 10, 0.9, 0.9, 1, 1);
    } else if (id === 'street') {
      houses('shop', 10, 12, 9, 4.2, 14);
      scatter('car', 30, 2.0, 2.0, 1.5, 1.5, { snap: true, cols: car });
      scatter('dumpster', 8, 1.3, 1.3, 1.5, 1.5, { snap: true, cols: (o) => two(o, 0.5, 0.9) });
      scatter('lamp', 28, 0.25, 0.25, 5, 5);
      scatter('crate', 26, 0.75, 0.75, 1.2, 1.2);
      scatter('planter', 20, 0.8, 0.8, 1.1, 1.1);
      scatter('bin', 20, 0.4, 0.4, 1, 1);
      scatter('cone', 26, 0.25, 0.25, 0.7, 0.7);
    } else if (id === 'cemetery') {
      fixed('crypt', -30, -28, 3.2, 4.5, 0.5, (o) => two(o, 1.3, 1.9));
      fixed('crypt', 34, 30, 3.2, 4.5, 2.4, (o) => two(o, 1.3, 1.9));
      fixed('crypt', -46, 40, 3.2, 4.5, 1.4, (o) => two(o, 1.3, 1.9));
      fixed('crypt', 50, -44, 3.2, 4.5, 3.6, (o) => two(o, 1.3, 1.9));
      houses('chapel', 2, 9, 13, 5, 16);
      houses('cabin', 4, 8, 7, 3.4, 14);
      scatter('deadtree', 28, 0.5, 0.5, 6, 7);
      scatter('angel', 14, 0.6, 0.6, 2.6, 2.6);
      scatter('grave', 150, 0.45, 0.45, 1.1, 1.5, { ring: 8 });
      scatter('lantern', 16, 0.2, 0.2, 2.8, 2.8);
    } else if (id === 'park') {
      fixed('fountain', 0, 0, 3.6, 1.3, 0);
      houses('pavilion', 4, 10, 8, 3.6, 14);
      houses('townhouse', 3, 11, 9, 4, 18);
      scatter('tree', 55, 0.5, 0.5, 7, 9);
      scatter('bench', 28, 0.9, 0.9, 0.6, 0.6);
      scatter('flowerbed', 20, 1.4, 1.4, 0.5, 0.5);
      scatter('lamp', 28, 0.25, 0.25, 5, 5);
      scatter('kiosk', 4, 2.0, 2.0, 3, 3, { ring: 12 });
      scatter('statue', 6, 0.8, 0.8, 3.6, 3.6, { ring: 9 });
      scatter('bin', 16, 0.4, 0.4, 1, 1);
    } else if (id === 'tea') {
      fixed('banyan', -32, -30, 1.5, 10, 0);
      fixed('banyan', 40, 36, 1.5, 10, 0);
      const clusters = [[-12, -10], [12, -12], [-14, 12], [11, 11], [0, 0], [-30, 2], [30, -4], [2, -30], [-4, 30]];
      clusters.forEach(([cx, cz], i) => {
        fixed('teatable', cx, cz, 0.65, 0.75, i);
        for (let j = 0; j < 4; j++) {
          const a = j * Math.PI / 2 + 0.7 + i;
          fixed('stool', cx + Math.sin(a) * 1.25, cz + Math.cos(a) * 1.25, 0.3, 0.42, a);
          obs[obs.length - 1].s = j;
        }
      });
      houses('townhouse', 8, 10, 8, 4, 16);
      scatter('parasol', 14, 0.2, 0.2, 3.1, 3.1);
      scatter('bike', 22, 1.1, 1.1, 1.1, 1.1, { cols: (o) => two(o, 0.55, 0.5) });
      scatter('cooler', 10, 0.6, 0.6, 0.8, 0.8);
      scatter('crate', 14, 0.6, 0.6, 0.7, 0.7);
    } else if (id === 'office') {
      for (const px of [-15, 15]) for (const pz of [-15, 15]) fixed('pillar', px, pz, 0.8, 9, 0);
      houses('meeting', 5, 10, 8, 3.4, 18);
      scatter('desk', 38, 1.5, 1.5, 0.95, 0.95, { snap: true, ring: 8, cols: (o) => [{ x: o.x + Math.cos(o.ry) * 0.6, z: o.z - Math.sin(o.ry) * 0.6, r: 0.62, h: o.h }, { x: o.x - Math.cos(o.ry) * 0.6, z: o.z + Math.sin(o.ry) * 0.6, r: 0.62, h: o.h }] });
      scatter('cabinet', 12, 0.7, 0.7, 2.3, 2.3, { snap: true, ring: 9 });
      scatter('rack', 10, 0.75, 0.75, 2.8, 2.8, { snap: true, ring: 10 });
      scatter('sofa', 7, 1.4, 1.4, 0.7, 0.7, { snap: true, ring: 9, cols: (o) => two(o, 0.01, 0.9) });
      scatter('plant', 20, 0.45, 0.45, 1.4, 1.4);
      scatter('watercooler', 8, 0.4, 0.4, 1.5, 1.5);
      scatter('printer', 8, 0.7, 0.7, 1.05, 1.05, { snap: true });
      scatter('officechair', 20, 0.4, 0.4, 0.55, 0.55);
    } else if (id === 'forest') {
      for (const [x, z, ry] of [[-26, -22, 0.4], [27, -25, 2.1], [-24, 27, 4.0], [25, 24, 5.3]]) fixed('ancient', x, z, 1.4, 12, ry);
      fixed('flowerarch', 0, -15, 0, 3.4, 0, (o) => two({ ...o, ry: Math.PI / 2 }, 1.7, 0.3));
      fixed('flowerarch', 0, 15, 0, 3.4, Math.PI, (o) => two({ ...o, ry: Math.PI / 2 }, 1.7, 0.3));
      houses('cabin', 6, 9, 7, 3.4, 16);
      scatter('tree', 46, 0.5, 0.5, 7, 10);
      scatter('bloomtree', 40, 0.45, 0.45, 5.5, 8.5);
      scatter('flowerbush', 34, 0.8, 1.1, 0.9, 1.2);
      scatter('flowerbed', 10, 1.4, 1.4, 0.5, 0.5, { ring: 8 });
      scatter('log', 12, 0.6, 0.6, 0.6, 0.6, { cols: (o) => two(o, 0.7, 0.45) });
      scatter('mushroom', 14, 0.3, 0.3, 0.8, 1.3);
      scatter('flowerpatch', 160, 0, 0, 1.2, 2.6);
    } else if (id === 'jujutsu') {
      const gate = (o) => two({ ...o, ry: o.ry + Math.PI / 2 }, 2.3, 0.4);
      fixed('torii', 0, -20, 0, 6, 0, gate); fixed('torii', 0, 20, 0, 6, Math.PI, gate); fixed('torii', -20, 0, 0, 6, Math.PI / 2, gate); fixed('torii', 20, 0, 0, 6, -Math.PI / 2, gate);
      for (const [x, z] of [[-6, -14], [6, -14], [-6, 14], [6, 14], [-14, -6], [-14, 6], [14, -6], [14, 6]]) fixed('stonelantern', x, z, 0.5, 2.2, 0);
      houses('temple', 6, 10, 8, 3.8, 18);
      scatter('sakura', 34, 0.45, 0.45, 5.5, 8);
      scatter('bamboo', 26, 0.9, 0.9, 7, 10);
      scatter('tree', 16, 0.5, 0.5, 7, 9);
      scatter('stonelantern', 14, 0.5, 0.5, 2.2, 2.2, { ring: 22 });
      scatter('sandrock', 16, 0.9, 1.6, 1.0, 1.8);
      scatter('talisman', 10, 0.35, 0.35, 2.4, 2.4, { ring: 10 });
    } else if (id === 'titan') {
      for (const [x, z] of [[-24, -24], [24, -24], [-24, 24], [24, 24]]) fixed('titancrystal', x, z, 1.4, 7, 0);
      houses('titanruin', 4, 10, 9, 4, 16);
      scatter('titanpillar', 20, 0.7, 0.7, 3, 7);
      scatter('titanrock', 36, 1.0, 2.2, 1.2, 2.8);
      scatter('titancrystal', 14, 0.7, 0.7, 2.2, 3.8);
      scatter('skull', 8, 0.55, 0.55, 0.7, 0.7);
    } else if (id === 'stream') {
      // sân khấu giữa để trống cho boss; 4 cột đèn neon, dàn loa thùng, bàn gaming, thùng đồ, khối LED
      for (const [x, z] of [[-18, -18], [18, -18], [-18, 18], [18, 18]]) fixed('neonpillar', x, z, 0.8, 7, 0);
      for (const [x, z, ry] of [[-9, -12, 0], [9, -12, 0], [-9, 12, Math.PI], [9, 12, Math.PI]]) fixed('speakerstack', x, z, 1.2, 3.4, ry);
      houses('streamroom', 6, 10, 8, 4, 22);
      scatter('gamingdesk', 14, 1.3, 1.3, 1.2, 1.2, { ring: 16 });
      scatter('speakerstack', 10, 1.2, 1.2, 3.4, 3.4, { ring: 20 });
      scatter('neonpillar', 12, 0.6, 0.6, 4, 6, { ring: 18 });
      scatter('crate', 16, 0.75, 0.75, 1.2, 1.2, { ring: 12 });
      scatter('ledcube', 14, 0.7, 0.7, 1.4, 1.4, { ring: 12 });
    } else if (id === 'stadium') {
      // sân 104 x 68: khung thành hai đầu, bảng quảng cáo quanh sân, cabin dự bị, cờ góc, máy quay, túi bóng, hàng rào hình nhân đá phạt
      const along = (o, ds, r) => ds.map((d) => ({ x: o.x + Math.sin(o.ry) * d, z: o.z + Math.cos(o.ry) * d, r, h: o.h }));
      const goalCols = (o) => { const c = [], cs = Math.cos(o.ry), sn = Math.sin(o.ry), add = (lx, lz, r, h) => c.push({ x: o.x + lx * cs + lz * sn, z: o.z - lx * sn + lz * cs, r, h });
        for (const x of [-3.66, 3.66]) add(x, 0, 0.2, 2.44);
        for (let x = -3.4; x <= 3.41; x += 0.85) add(x, -2, 0.32, 2.2);
        for (const x of [-3.66, 3.66]) add(x, -1, 0.32, 2.2);
        return c; };
      fixed('goal', 0, -52, 4.2, 2.44, 0, goalCols); fixed('goal', 0, 52, 4.2, 2.44, Math.PI, goalCols);
      for (const s of [-1, 1]) {
        for (let z = -45; z <= 45; z += 9) if (Math.abs(z) > 6) fixed('adboard', s * 39, z, 2.7, 1.0, 0, (o) => along(o, [-2.2, -0.75, 0.75, 2.2], 0.45));
        for (let x = -30; x <= 30; x += 9) if (Math.abs(x) > 8) fixed('adboard', x, s * 57, 2.7, 1.0, Math.PI / 2, (o) => along(o, [-2.2, -0.75, 0.75, 2.2], 0.45));
        fixed('dugout', s * 41, 0, 3.2, 2.3, 0, (o) => along(o, [-2.2, 0, 2.2], 1.1));
        for (const z of [-52, 52]) fixed('cornerflag', s * 34, z, 0.15, 1.6, 0);
        for (const z of [-25, 25]) fixed('tvcamera', s * 44, z, 0.6, 2.2, s > 0 ? -Math.PI / 2 : Math.PI / 2);
      }
      scatter('fkwall', 6, 1.6, 1.6, 1.9, 1.9, { ring: 12, cols: (o) => along(o, [-0.9, 0, 0.9], 0.45) });
      scatter('ballbag', 6, 0.5, 0.5, 0.6, 0.6, { ring: 10 });
      scatter('cooler', 8, 0.55, 0.55, 0.8, 0.8, { ring: 14 });
    } else if (id === 'tenkaichi') {
      // võ đài để trống; trang trí đặt quanh mép sàn đấu
      for (const x of [-33, 33]) for (let z = -30; z <= 30; z += 15) fixed('palm', x, z, 0.4, 8, 0);
      for (const x of [-31, -16, 16, 31]) for (const z of [-33, 33]) fixed('dbflag', x, z, 0.35, 6, 0);
      for (const x of [-31.5, 31.5]) for (const z of [-22, -7, 7, 22]) fixed('stonelantern', x, z, 0.5, 2.2, 0);
    } else if (id === 'italy') {
      fixed('fountain', -13, -12, 3.6, 1.3, 0);
      fixed('belltower', 17, -17, 3.4, 18, 0);
      const arch = (o) => two({ ...o, ry: o.ry + Math.PI / 2 }, 3.1, 0.75);
      fixed('itarch', 0, -25, 0, 5.4, 0, arch); fixed('itarch', 0, 25, 0, 5.4, Math.PI, arch); fixed('itarch', -25, 0, 0, 5.4, Math.PI / 2, arch); fixed('itarch', 25, 0, 0, 5.4, -Math.PI / 2, arch);
      for (const [x, z, ry] of [[12, 12, 0], [17, 8, 1.57], [-12, 13, 0.3], [-17, 8, 1.8]]) fixed('stall', x, z, 1.5, 1.1, ry, (o) => two({ ...o, ry: o.ry + Math.PI / 2 }, 0.8, 0.75));
      houses('italy', 9, 10, 8, 4.6, 17);
      scatter('cypress', 26, 0.55, 0.55, 5, 8, { ring: 14 });
      scatter('barrel', 24, 0.5, 0.5, 1.1, 1.1, { ring: 10 });
      scatter('crate', 22, 0.75, 0.75, 1.2, 1.2, { ring: 10 });
      scatter('planter', 18, 0.8, 0.8, 1.1, 1.1, { ring: 10 });
      scatter('clothesline', 10, 0.3, 0.3, 4.2, 4.2, { ring: 18 });
      scatter('lamp', 16, 0.25, 0.25, 5, 5, { ring: 11 });
      scatter('bench', 10, 0.9, 0.9, 0.6, 0.6, { ring: 9 });
      scatter('car', 5, 2.0, 2.0, 1.5, 1.5, { snap: true, ring: 22, cols: car });
    } else if (id === 'neon') {
      // phố neon: 4 tháp hologram quanh quảng trường giữa, cửa hiệu, xe bay đỗ, máy bán hàng, biển hiệu
      for (const [x, z] of [[-17, -17], [17, -17], [-17, 17], [17, 17]]) fixed('holo', x, z, 1.1, 8, 0);
      houses('neonshop', 8, 11, 9, 4.6, 18);
      scatter('car', 16, 2.0, 2.0, 1.5, 1.5, { snap: true, ring: 12, cols: car });
      scatter('neonpillar', 12, 0.6, 0.6, 4, 6.5, { ring: 14 });
      scatter('vending', 14, 0.7, 0.7, 2.1, 2.1, { snap: true, ring: 10 });
      scatter('neonsign', 10, 0.45, 0.45, 5.5, 7.5, { ring: 16 });
      scatter('crate', 14, 0.75, 0.75, 1.2, 1.2, { ring: 10 });
      scatter('ledcube', 10, 0.7, 0.7, 1.4, 1.4, { ring: 10 });
      scatter('bin', 12, 0.4, 0.4, 1, 1, { ring: 9 });
    } else if (id === 'space') {
      // trạm không gian: lò phản ứng giữa trạm, khoang tròn, thùng hàng, bảng điều khiển, bồn nhiên liệu, ăng-ten
      fixed('reactor', 0, 0, 2.6, 5, 0);
      for (const [x, z] of [[-20, 0], [20, 0], [0, -20], [0, 20]]) fixed('spacepillar', x, z, 0.9, 7, 0);
      houses('spacepod', 6, 10, 9, 4, 20);
      scatter('spacecrate', 26, 0.8, 0.8, 1.3, 1.3, { snap: true, ring: 8 });
      scatter('console', 14, 0.8, 0.8, 1.3, 1.3, { snap: true, ring: 9 });
      scatter('fueltank', 10, 1.1, 1.1, 3.2, 3.2, { ring: 14 });
      scatter('antenna', 6, 0.6, 0.6, 5, 5, { ring: 18 });
      scatter('spacepillar', 10, 0.9, 0.9, 7, 7, { ring: 14 });
    } else if (id === 'desert') {
      for (const [x, z] of [[-24, -24], [24, -24], [-24, 24], [24, 24]]) fixed('obelisk', x, z, 1.1, 8, 0);
      houses('adobe', 6, 9, 8, 3.6, 16);
      scatter('ruincol', 20, 0.6, 0.6, 2.5, 5.5);
      scatter('cactus', 50, 0.45, 0.45, 2.2, 3.8);
      scatter('sandrock', 30, 1.0, 2.2, 1.2, 2.6);
      scatter('skull', 10, 0.55, 0.55, 0.7, 0.7);
      scatter('barrel', 14, 0.5, 0.5, 1.1, 1.1);
    }
    // vị trí boss: chỗ trống gần trung tâm
    let boss = null;
    for (let rr = 0; rr <= 24 && !boss && !meta.noBoss; rr += 2) {
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2, x = Math.sin(a) * rr, z = Math.cos(a) * rr;
        if (free(x, z, 2.2)) { boss = [x, z]; break; }
        if (rr === 0) break;
      }
    }
    // rương thần thoại (đỏ) + rương ngoài trời + cục máu
    const okSpot = (x, z, gap) => { for (const p of pickups) if (Math.hypot(p.x - x, p.z - z) < gap) return false; if (boss && Math.hypot(boss[0] - x, boss[1] - z) < 5) return false; return free(x, z, 1.2); };
    let nc = 0, tries = 0;
    const place = (k, n, gap, minC, edge) => {
      let c = 0, tr = 0;
      while (c < n && tr++ < n * 80) { const x = (R() * 2 - 1) * (half - edge), z = (R() * 2 - 1) * (half - edge); if (Math.hypot(x, z) < minC || !okSpot(x, z, gap)) continue; pickups.push({ k, x, z }); c++; }
    };
    if (!meta.randomAnime) { place('mythic', 5, 18, 10, 8);   // rương thần thoại (đỏ)
    place('chest', 26, 9, 6, 6);     // rương vũ khí (vàng)
    place('item', 24, 8, 6, 6);      // rương chỉ số (xanh tím) – nhiều gấp 1,5
    }
    place('hp', 13, 12, 0, 6);       // cục máu
    place('ammo', 20, 8, 0, 6);      // hộp đạn cho vũ khí tầm xa
    // chỗ đỗ phương tiện (loại xe được server chọn ngẫu nhiên mỗi trận); trong văn phòng không có xe
    const vspots = [];
    for (let tr = 0; id !== 'office' && !meta.randomAnime && vspots.length < 14 && tr < 1200; tr++) {
      const x = (R() * 2 - 1) * (half - 8), z = (R() * 2 - 1) * (half - 8);
      if (!free(x, z, 2.4) || vspots.some((v) => Math.hypot(v[0] - x, v[1] - z) < 14)) continue;
      if (pickups.some((p) => Math.hypot(p.x - x, p.z - z) < 3)) continue;
      vspots.push([x, z, R() * Math.PI * 2]);
    }
    for (let i = pickups.length - 1; i >= 0; i--) if (pickups[i].k === 'chest' || pickups[i].k === 'ammo') pickups.splice(i, 1); // bỏ nhặt vũ khí: không còn rương vũ khí / hộp đạn
    pickups.forEach((p, i) => { p.id = i + 1; });

    const cols = [];
    for (const o of obs) {
      if (o.cols) for (const c of o.cols) cols.push(c);
      else if (o.r > 0) cols.push({ x: o.x, z: o.z, r: o.r, h: o.h });
    }
    // nóc nhà đứng được: mái bằng (cao h + 0,35) hoặc mái chóp (cao dần tới h + rh ở giữa)
    const roofs = obs.filter((o) => o.k === 'house').map((o) => ({ x: o.x, z: o.z, ry: o.ry, w: o.w, d: o.d, h: o.h, flat: FLAT_ROOF.has(o.style), rh: o.style === 'chapel' ? 3.0 : o.h * 0.6 }));
    const m = { id, name: meta.name, half, obstacles: obs, cols, roofs, spawns, pickups, boss, vspots };
    mapCache[id] = m;
    return m;
  }

  // Cầu Băng (ARAM): một đường thẳng dọc trục z, rộng 2×halfX; trụ là quái (máy chủ tạo) – ở đây chỉ có khối va chạm của trụ (tw: không chặn tầm nhìn/đạn)
  function genAram(id, meta) {
    const R = rng(meta.seed), half = meta.half, hx = meta.halfX, obs = [], cols = [], spawns = [], pickups = [];
    for (const team of [0, 1]) {
      const az = ARAM.sideZ(team, ARAM.altarZ);
      for (let i = 0; i < ARAM.size; i++) { const a = (i / ARAM.size) * Math.PI * 2; spawns.push([Math.sin(a) * 2.6, az + Math.cos(a) * 2.6, team ? Math.PI : 0]); }
      obs.push({ k: 'altar', x: 0, z: az, r: 0, h: 0, ry: team ? Math.PI : 0, team });
      for (const T of ARAM.towers) cols.push({ x: 0, z: ARAM.sideZ(team, T.z), r: 1.1, h: 7, tw: 1 });
    }
    // tảng băng, cột đá ven cầu (chỉ sát mép, giữa cầu thoáng)
    for (let z = -half + 4; z < half - 4; z += 5 + R() * 3) for (const s of [-1, 1]) {
      if (R() < 0.45) continue;
      const r = 0.8 + R() * 0.9, x = s * (hx - 0.4 - R() * 1.2), h = R() < 0.5 ? 1.1 : 2.2 + R() * 2.5;
      const o = { k: h < 1.6 ? 'icerock' : 'icespike', x, z, r, h, ry: R() * 6.28 }; obs.push(o); cols.push({ x, z, r, h });
    }
    ARAM.cores.forEach(([x, z]) => pickups.push({ k: 'core', x, z }));
    for (let i = pickups.length - 1; i >= 0; i--) if (pickups[i].k === 'chest' || pickups[i].k === 'ammo') pickups.splice(i, 1); // bỏ nhặt vũ khí: không còn rương vũ khí / hộp đạn
    pickups.forEach((p, i) => { p.id = i + 1; });
    return { id, name: meta.name, half, halfX: hx, aram: 1, obstacles: obs, cols, spawns, pickups, boss: null, vspots: [] };
  }

  // đường thẳng (x1,z1)->(x2,z2) có bị tường/vật cao chặn không
  function lineBlocked(map, x1, z1, x2, z2) {
    const dx = x2 - x1, dz = z2 - z1, L2 = dx * dx + dz * dz;
    if (L2 < 1) return false;
    for (const c of map.cols) {
      if (c.h <= 1.6 || c.tw) continue;
      let t = ((c.x - x1) * dx + (c.z - z1) * dz) / L2; t = Math.max(0, Math.min(1, t));
      if (Math.hypot(x1 + dx * t - c.x, z1 + dz * t - c.z) < c.r) return true;
    }
    return false;
  }

  // chiều cao mặt đứng được tại (x,z): đỉnh mọi vật thể (kể cả vật cao, nóc nhà) mà người chơi đang ở trên
  function roofTop(R, x, z) {
    const dx = x - R.x, dz = z - R.z, c = Math.cos(R.ry), sn = Math.sin(R.ry), lx = dx * c - dz * sn, lz = dx * sn + dz * c;
    if (R.flat) return Math.abs(lx) < R.w / 2 + 0.4 && Math.abs(lz) < R.d / 2 + 0.4 ? R.h + 0.35 : 0;
    const m = Math.max(Math.abs(lx) / (R.w * 0.58), Math.abs(lz) / (R.d * 0.58));
    return m < 1 ? R.h + R.rh * (1 - m) : 0;
  }
  function groundAt(map, x, z, y) {
    let g = 0;
    for (const c of map.cols) {
      if (Math.hypot(x - c.x, z - c.z) < c.r - 0.05 && y >= c.h - 0.35 && c.h > g) g = c.h;
    }
    if (map.roofs) for (const R of map.roofs) { const top = roofTop(R, x, z); if (top > g && y >= top - 0.6) g = top; }
    return g;
  }
  // đẩy người chơi ra khỏi vật cản (vòng tròn)
  function resolveCircles(map, p, radius) {
    for (const c of map.cols) {
      if (p.y >= c.h - 0.2) continue; // đang đứng / nhảy trên đỉnh vật cản (kể cả nóc nhà)
      const dx = p.x - c.x, dz = p.z - c.z;
      const d = Math.hypot(dx, dz), min = c.r + radius;
      if (d < min) {
        if (d < 1e-4) { p.x += min; continue; }
        p.x = c.x + (dx / d) * min; p.z = c.z + (dz / d) * min;
      }
    }
    const lim = map.half - 0.6, limX = (map.halfX || map.half) - 0.6;
    p.x = Math.max(-limX, Math.min(limX, p.x));
    p.z = Math.max(-lim, Math.min(lim, p.z));
  }

  // điểm đến khi dịch chuyển: lùi dần cho tới khi không kẹt trong vật cản
  function blinkDest(map, x, z, yaw, dist) {
    const lim = map.half - 1, limX = (map.halfX || map.half) - 1;
    for (let d = dist; d > 0.4; d -= 0.5) {
      const nx = x + Math.sin(yaw) * d, nz = z + Math.cos(yaw) * d;
      if (Math.abs(nx) > limX || Math.abs(nz) > lim) continue;
      let ok = true;
      for (const c of map.cols) if (Math.hypot(nx - c.x, nz - c.z) < c.r + 0.5) { ok = false; break; }
      if (ok) return [nx, nz];
    }
    return [x, z];
  }

  const hex = /^#[0-9a-fA-F]{6}$/;
  function cleanProfile(p) {
    p = p || {};
    const pick = (list, v, d) => (list.some((x) => x.id === v) ? v : d);
    const col = (v, d) => (typeof v === 'string' && hex.test(v) ? v : d);
    let ws = Array.isArray(p.weapons) ? p.weapons.filter((k) => WEAPONS[k]) : [];
    if (ws.length < 2) ws = ['fist', 'fist'];
    return {
      name: String(p.name || 'Chiến binh').replace(/[<>&"']/g, '').slice(0, 14) || 'Chiến binh',
      gender: p.gender === 'f' ? 'f' : 'm',
      outfit: pick(OUTFITS_ALL, p.outfit, 'office'),
      hair: pick(HAIRS, p.hair, 'short'),
      acc: pick(ACCS, p.acc, 'none'),
      hairColor: col(p.hairColor, '#2b2b3a'),
      skin: col(p.skin, '#ffdcc2'),
      eye: col(p.eye, '#3aa0ff'),
      accent: col(p.accent, '#2f4a8a'),
      weapons: ws.slice(0, 2),
    };
  }

  // nhân vật anime dùng cho chế độ random
  const ANIME_SERIES = ['aot', 'dragon', 'pirate', 'ninja', 'slayer', 'jujutsu', 'bleach', 'opm', 'mha', 'jojo', 'edgerun', 'solo', 'csm'];
  // ARAM: đội 0 ở phía z âm, đội 1 ở phía z dương (vị trí trụ theo z của đội 1, đội 0 lấy đối xứng)
  const ARAM = {
    size: 5, respawn: 15000, range: 10, shotEvery: 1200, shotPct: 0.2, mainRegen: 0.05,
    towers: [{ tk: 'outer', z: 18, hp: 10000 }, { tk: 'inner', z: 32, hp: 10000 }, { tk: 'main', z: 45, hp: 50000 }],
    altarZ: 58, altarR: 6, heal: 0.1, burn: 0.3,
    cores: [[-6, -26], [6, -26], [-7, -9], [7, -9], [0, 0], [-7, 9], [7, 9], [-6, 26], [6, 26]], coreNeed: 3, coreBack: 25000,
    wave: 30000, waveN: 3,
    sideZ: (team, z) => (team === 0 ? -z : z),
  };
  const ANIME_POOL = OUTFITS.filter((o) => ANIME_SERIES.includes(o.series) && o.preset).map((o) => o.id);
  // võ đài: nhân vật nguyên tác (vũ khí đặc trưng, 20000 máu) có đủ chiêu Q, E, C
  const ARENA_POOL = OUTFITS.filter((o) => o.preset && SIG_WEAPON[o.id] && SPECIALS[o.id] && SPECIALS[o.id].r && SPECIALS[o.id].kc).map((o) => o.id);

  /* ================= CÂN BẰNG CHUNG =================
     Mọi nhân vật có bộ chiêu: tấn công gốc BAL.atk, đánh thường BAL.normal mỗi đòn. Sát thương chiêu = % tấn công gốc (chưa trừ phòng thủ):
     Q 500% · E 700% (chỉ một trong hai chiêu Q / E gây sát thương: chiêu đó 1200%) · C 400% · Z 2000%.
     % là TỔNG khi một mục tiêu trúng đủ mọi đòn của một lượt chiêu (chiêu bấm nhiều lần: cộng cả các lần; chiêu giữ phím: tụ đầy).
     dmg, fin… khai báo ở trên chỉ còn là TỈ LỆ giữa các đòn trong chiêu; đoạn này nhân lại cho đúng tổng. Muốn chỉnh mức chung: sửa BAL.
     Thêm kind mới nhiều đòn thì thêm cách cộng tổng vào HITS (không có thì tính dmg × hits + fin).
     Hút máu: Q (hoặc E nếu Q không gây sát thương) hồi BAL.heal sát thương gây ra, đánh thường hồi BAL.healAtk. */
  const BAL = { atk: 300, normal: 400, q: 5, e: 7, solo: 12, c: 4, z: 20, heal: 0.3, healAtk: 0.05 };
  const RAW = C.DMGX * BAL.atk / C.ATK;   // sát thương thật của 1 điểm dmg
  const NORMAL_DMG = BAL.normal / RAW;    // dmg của một đòn đánh thường
  const ticks = (from, to, every) => Math.floor((to - from) / every + 1e-6) + 1;
  const own = (K) => 1 + (K.atk || 0);    // chiêu tự cộng tấn công cho chính nó
  const nFin = (K) => K.n * K.dmg + K.fin, n1Fin = (K) => (K.n - 1) * K.dmg + K.fin, nDmg = (K) => K.n * K.dmg;
  const HITS = {
    buff: (K) => (K.burst ? K.burst.dmg * own(K) : 0), soul: () => 0,
    cone: (K) => K.dmg * (K.hits || 1), nova: (K) => K.dmg * ((K.hits || 1) + (K.beat ? 1 : 0)), // beat: nhát cuối gấp đôi
    orb: (K) => K.dmg * (K.recast || 1), chargeorb: (K) => K.dmg * 2, beam: (K) => K.dmgMax || K.dmg,
    dash: (K) => (K.frenzy ? K.frenzy * K.dmg : (K.hits || 1) * K.dmg + ((K.endHits || 0) + (K.endR ? 1 : 0)) * (K.endDmg || 0) * (K.endHits ? K.vulnMul || 1 : 1)) * (K.recast || 1),
    meteor: nFin, airpunch: nDmg, tigerhunt: (K) => 2 * K.dmg + K.dmg2, collier: (K) => K.dmg + (K.n - 1) * K.dmg2 + K.fin, partytable: nFin,
    bajrang: (K) => K.dmg + K.dmg2, amaterasu: (K) => K.ticks * K.dmg, murad: nDmg, chainslam: (K) => K.dmg + K.endDmg, timewinder: (K) => 2 * K.dmg,
    yjslash: (K) => K.dmg * (1 + K.mult2 + K.slam.mult), sonic: (K) => K.dmg + K.rdmg, eyebeam: (K) => K.ticks * K.dmg,
    shadowstep: nFin, orarush: (K) => Math.floor(K.dur / K.every) * K.dmg + K.fin, webstrike: (K) => K.web + K.dmg, bloodwhip: n1Fin,
    bloodpool: (K) => ticks(0, K.dur * 1000, K.every) * K.dmg, yutadash: (K) => K.charges * (K.dmg + K.cursed),
    rikapunch: (K) => K.dmg + K.cursed + Math.floor(K.dur / K.every) * K.tick, kdwhirl: (K) => K.spin + Math.round(K.travel / K.every) * K.dmg + K.fin,
    kdtornado: (K) => Math.round(K.dur / K.every) * K.dmg + K.fin, kdhakai: (K) => K.dmg + K.fin, sawdash: nDmg, sawblitz: n1Fin, devildevour: (K) => (K.n + 1) * K.dmg + K.fin, sawspin: (K) => ticks(K.every, K.dur * 1000, K.every) * K.dmg,
    shadowslash: n1Fin, shadowdash: (K) => K.chain * K.dmg, raidragon: (K) => K.dmg + K.shocks * K.sdmg, kamui: (K) => K.dmg + K.ticks * K.tdmg + K.fin,
    suiwheel: nFin, blackclones: nFin, rampage: nFin, omega: (K) => (K.dmg + K.dmg2) * K.tier[K.tier.length - 1], apebeam: n1Fin, obexec: nFin,
    obrift: (K) => K.n * K.tick + K.fin, akirush: n1Fin, cursedragon: nFin, cleave: nDmg, moonstep: (K) => K.dmg + K.n * K.bdmg, moondragon: (K) => K.dmg + K.cuts * K.cdmg,
    // C (chiêu phản đòn: tính cả số lần phản tối đa)
    breath: (K) => ticks(300, K.dur, K.every) * K.dmg, lapseblue: (K) => Math.floor(K.dur / K.every) * K.dmg + K.fin, dashkick: (K) => K.charges * K.dmg,
    spindash: (K) => (K.rounds || 1) * K.dmg, flipmark: (K) => K.dmg + K.dmg2, hakiguard: (K) => ticks(0, K.dur * 1000, K.every) * K.cdmg,
    reiatsu: (K) => Math.ceil(K.dur * 1000 / K.every) * K.dmg, aegis: (K) => K.dmg + K.cap, baguaguard: (K) => ticks(0, K.dur * 1000, K.gap) * K.cdmg + K.fin,
    suiguard: (K) => K.dmg + ticks(0, K.water, K.every) * K.cwater + Math.floor((K.dur * 1000 - K.water) / K.every) * K.cfire,
    qinshield: (K) => Math.ceil(K.dur * 1000 / K.gap) * K.ctr, moonclones: (K) => K.charges * (K.n * K.dmg + K.cdmg), obguard: (K) => K.fin,
    curseward: (K) => Math.floor(K.dur * 1000 / K.every) * K.dmg, gravfield: (K) => ticks(200, K.dur, K.every) * K.dmg,
    riftscythe: (K) => K.dmg + K.ticks * K.rdmg, gunbarrage: (K) => Math.round(K.dur * 1000 / K.every) * K.dmg,
    // Z
    rumbling: (K) => K.dmg + 2 * K.qdmg, odmstorm: (K) => nFin(K) * own(K), whitestar: (K) => K.dmg + K.fin, enmastorm: (K) => K.dmg + K.n * K.sdmg + K.fin,
    hellmemories: (K) => nFin(K) + Math.floor(K.field / K.fieldEvery) * K.fieldDmg, kagebunshin: n1Fin, stormdragon: (K) => K.dmg + K.dmg2, flamethunder: (K) => K.dmg + K.bdmg,
    blindbomb: (K) => 4 * K.dmg, thunder: (K) => Math.ceil((K.dur * 1000 - 500) / K.every) * K.dmg * own(K), missiles: nDmg, lastbreath: (K) => K.hits * K.dmg,
    yangdragon: (K) => K.dmg + K.boom * (1 + K.wave2), ruyigiant: (K) => K.n * K.dmg + K.endDmg, spearboost: nDmg, dragonkick: (K) => (K.kicks - 1) * K.dmg + K.fdmg,
    zedmark: (K) => K.dmg * (1 + K.pct), twindash: (K) => K.dmg + 1.8 * K.dmg2, fiveslash: nDmg, cataclysm: n1Fin, spiderassault: (K) => K.web + nFin(K), demonking: n1Fin,
    cyberskel: (K) => K.fin * own(K), yutadomain: (K) => ticks(K.first, K.dur * 1000 - 600, K.every) * K.techs.reduce((s, T) => s + T.dmg * (T.crit ? 1.8 : 1), 0) / K.techs.length
      + Math.ceil((K.dur * 1000 - 800 - K.first) / K.rikaEvery) * K.rikaDmg + K.fin + K.finRika,
    malevolent: (K) => ticks(K.first, K.dur * 1000, K.every) * K.dmg, moonstorm: (K) => (K.form * 1000 / K.every - 1) * K.dmg + K.fin, powerrush: nFin,
    apeform: (K) => K.dmg * own(K), akigun: (K) => K.dmg * own(K), obcore: (K) => K.tdmg + K.dmg * own(K), shadowarmy: (K) => Math.round(K.dur * 1000 / K.every) * K.tdmg // gai bóng tối + tuyệt kỹ của Igris, Beru (mỗi K.skEvery ms một chiêu)
      + Math.floor(K.dur * 1000 / K.skEvery) * Object.values(K.sk).reduce((s, L) => s + L.reduce((a, Q) => a + (Q.n || 1) * Q.dmg - (Q.fin ? Q.dmg - Q.fin : 0), 0) / L.length, 0),
    wolfdive: (K) => K.dmg + K.dmg2, sunforms: (K) => (K.forms.length - 1) * K.dmg + K.fin,
  };
  const BAL_KEYS = ['dmg', 'dmg2', 'dmgMax', 'fin', 'fin2', 'finRika', 'endDmg', 'startDmg', 'boom', 'web', 'cap', 'cursed', 'execDmg', 'tick', 'tdmg', 'sdmg', 'cdmg', 'rdmg', 'bdmg', 'fdmg', 'qdmg', 'rikaDmg', 'fieldDmg', 'cwater', 'cfire', 'ctr'];
  const hitSum = (K) => { // tổng dmg của một lượt chiêu; 0 = chiêu không gây sát thương
    if (!K) return 0;
    if (K.kind === 'rush') return 1;
    if (HITS[K.kind]) return HITS[K.kind](K) || 0;
    return (K.dmg > 1 ? K.dmg * (K.hits || 1) : 0) + (K.fin || 0);
  };
  const scaled = new Set(), KIT = {}; // KIT[id] = { q, e, c, z: % tấn công gốc (0 = không gây sát thương), heal: 'q' | 'e' | '' }
  const fit = (K, pct) => { // chia lại sát thương để cả lượt chiêu bằng pct × tấn công gốc
    if (!pct || scaled.has(K)) return; scaled.add(K);
    const want = pct * BAL.atk / RAW, k = want / hitSum(K);
    if (K.kind === 'rush') { K.dmg = want / (K.hits || 1); return; }
    if (K.kind === 'steel') { K.dmg = K.tdmg = want; return; } // Yasuo, Yone: mỗi nhát đâm và cú lốc đều đủ %
    for (const f of BAL_KEYS) if (typeof K[f] === 'number' && !(f === 'boom' && K.kind !== 'yangdragon')) K[f] *= k; // boom của chiêu khác là bán kính nổ
    if (K.kind === 'kdwhirl') K.spin *= k;
    if (K.burst) K.burst = { ...K.burst, dmg: K.burst.dmg * k };
    if (K.sk && !Array.isArray(K.sk) && typeof K.sk === 'object') for (const L of Object.values(K.sk)) for (const Q of L) { Q.dmg *= k; if (Q.fin) Q.fin *= k; }
    if (K.techs) K.techs = K.techs.map((T) => ({ ...T, dmg: T.dmg * k }));
  };
  const vn = (v) => String(v).replace(/\B(?=(\d{3})+$)/g, '.');
  const told = new Set(), tell = (K, pct, heal) => { // mô tả chiêu: bỏ số cũ, ghi mức sát thương mới
    if (!K || !K.desc || told.has(K)) return; told.add(K);
    const d = K.desc.replace(/gấp [\d,]+ (lần )?đòn (đánh hiện tại|vũ khí đang cầm|đánh)/g, 'lớn').replace(/ ?\(tối thiểu \d+\)/g, '')
      .replace(/chém sấm sét \d+% công kích/, 'chém sấm sét').replace(/\d+% công kích/g, 'sát thương lớn').replace(/\d+% (sát thương (vật lý|huyết thuật))/g, '$1').replace(/(đòn cuối|gây thêm) \d+% sát thương/g, '$1 sát thương lớn')
      .replace(/HỒI MÁU bằng \d+% sát thương gây ra/, 'HỒI MÁU theo sát thương gây ra');
    K.desc = (pct ? '⚔️ ' + pct * 100 + '% tấn công (' + vn(pct * BAL.atk) + ' sát thương khi trúng đủ)' + (heal ? ' · 💚 hồi máu ' + BAL.heal * 100 + '% sát thương gây ra' : '') + '. ' : '') + d;
  };
  for (const id in SPECIALS) {
    const K = SPECIALS[id], q = hitSum(K) > 0, e = hitSum(K.r) > 0 || !!(K.r && K.r.kind === 'soul'), both = q && e; // soul (Yone E): sát thương riêng, 20% lượng đã gây
    KIT[id] = { q: q ? (both ? BAL.q : BAL.solo) : 0, e: e ? (both ? BAL.e : BAL.solo) : 0, c: hitSum(K.kc) > 0 ? BAL.c : 0, z: hitSum(K.z) > 0 ? BAL.z : 0, heal: q ? 'q' : e ? 'e' : '' };
    if (K.r && K.r.kind === 'soul') KIT[id].e = 0;
  }
  for (const id in SPECIALS) {
    const K = SPECIALS[id], P = KIT[id];
    fit(K, P.q); tell(K, P.q, P.heal === 'q');
    if (K.r) { fit(K.r, P.e); tell(K.r, P.e, P.heal === 'e'); if (K.r.steal) K.r.steal = 0; } // Black Goku E: hút máu theo mức chung
    if (K.kc) { fit(K.kc, P.c); tell(K.kc, P.c); }
    if (K.z) { fit(K.z, P.z); tell(K.z, P.z); }
  }
  // tấn công gốc trước khi đổi sang BAL.atk: dùng cho boss, quái triệu hồi, kỹ năng thần thoại, tông xe để chúng giữ nguyên sát thương cũ
  const hasKit = (o) => !!SPECIALS[(o && o.profile ? o.profile.outfit : o && o.outfit) || ''];
  const atkLegacy = (o) => (hasKit(o) ? (isSig(o) ? 100 : 30) / BAL.atk : 1);
  const isNormal = (o, wk) => hasKit(o) && !!WEAPONS[wk] && !SKILLS[wk];
  const atkScale = (o, wk) => (typeof wk === 'string' && wk.startsWith('sp_') || isNormal(o, wk) ? 1 : atkLegacy(o));
  // phần sát thương hút thành máu của một đòn trúng: đánh thường BAL.healAtk; chiêu Q (hoặc E) BAL.heal
  const healPart = (o, wk) => {
    if (typeof wk !== 'string') return 0;
    if (!wk.startsWith('sp_')) return isNormal(o, wk) ? BAL.healAtk : 0;
    const e = wk.endsWith('.r'), P = KIT[e ? wk.slice(3, -2) : wk.slice(3)];
    return P && P.heal === (e ? 'e' : 'q') ? BAL.heal : 0;
  };
  { // những hệ số riêng tính theo tấn công gốc cũ
    const L = SIG_STATS.old / BAL.atk, Z = SPECIALS.jinwoo.z;
    delete PASSIVE.toji.spMul; delete PASSIVE.satoru.spMul; // hai nhân vật này từng bị giảm 30% sát thương chiêu
    SPECIALS.domixi.kc.dmg = 0.1; // chỉ để gây choáng
    PASSIVE.honglien.spin *= L; SPECIALS.yangjian.kc.stat *= L; Z.mul *= L;
  }

  return { BAL, KIT, NORMAL_DMG, hasKit, atkLegacy, atkScale, healPart, isNormal, GIANTS, NPC_LOOKS, OUTFITS_ALL, ARAM, ANIME_POOL, ARENA_POOL, GEAR, SIG_WEAPON, SIG_STATS, baseHp, baseAtk, PASSIVE, SAIYAN, formsOf, formMul, formAdd, formAtkMul, formDefMul, spdMul, ZM, zmZoneAt, BOSS_INFO, SERIES, SPECIALS, lineLen, C, WEAPONS, SKILLS, STATS, VEHICLES, MODES, TEAMS, BOSSES, BOSS_BY_MAP, OUTFITS, HAIRS, ACCS, MAPS, genMap, groundAt, resolveCircles, lineBlocked, blinkDest, cleanProfile, rng };
});
