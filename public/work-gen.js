/* 3S Work deliverables: builds the finished product of each task (script, edit timeline, thumbnails, SEO pack, reports...).
   Output is generated from the task seed, so the same task always shows the same product; a rework (rev) produces a new version. */
(function (G) {
'use strict';
const W = G.W3S, esc = W.esc;
const fmtN = n => n >= 1e6 ? (n / 1e6).toFixed(1).replace('.', ',') + ' Tr' : n >= 1e3 ? (n / 1e3).toFixed(1).replace('.', ',') + 'K' : String(Math.round(n));
const vnd = n => Math.round(n).toLocaleString('vi-VN') + 'đ';
const tc = s => { s = Math.round(s); return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); };
const table = (head, rows) => `<table class="dt"><thead><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
const kpis = arr => `<div class="ok-kpis">${arr.map(([l, v, d, good]) => `<div><small>${l}</small><b>${v}</b>${d ? `<em class="${good === false ? 'bad' : 'good'}">${d}</em>` : ''}</div>`).join('')}</div>`;
const bars = (vals, color) => { const m = Math.max(...vals) || 1; return `<div class="ok-bars">${vals.map(v => `<i style="height:${Math.max(4, v / m * 100)}%;background:${color}"></i>`).join('')}</div>`; };
/* pictures: every sample topic has its own set, about that very topic. A topic somebody typed is matched by the words in its name, and only then by the kind of work its team does.
   Numbers = Unsplash photos (via picsum.photos), c-... = Wikimedia Commons (public domain or CC BY), the rest = drawn for 3S. Files are in img/cover; three per set, so the three thumbnails differ. */
/*PICS*/
const SETS = {
  invent: 'c-bulb-1 403 111', brain: 'c-brain-6 c-brain-3 c-brain-2', japan: '827 c-fuji-4 844', wonder: '1032 564 829', bermuda: '1019 515 149',
  morning: '691 357 365', rpg: '1040 c-dragonstatue-1 142', survive: '1036 548 877', rank: 'c-keyboard-3 c-esports-1 c-keyboard-1', race: 'c-racecar-5 c-arcaderace-0 c-arcaderace-6',
  boss: 'c-dragonstatue-9 c-dragonstatue-2 c-dragonstatue-3', game: 'c-gamepad-1 c-arcaderace-11 c-keyboard-2', meo: 'meo-phi-hanh-1 meo-phi-hanh-2 meo-phi-hanh-3', rong: 'rong-giay-1 rong-giay-2 rong-giay-3', vusua: 'vu-sua-1 vu-sua-2 vu-sua-3',
  kien: 'kien-1 kien-2 kien-3', giot: 'giot-nuoc-1 giot-nuoc-2 giot-nuoc-3', diem: 'ban-diem-1 ban-diem-2 ban-diem-3', gau: 'gau-bong-1 gau-bong-2 gau-bong-3', baihat: 'bai-hat-1 bai-hat-2 bai-hat-3',
  thinghiem: 'thi-nghiem-1 thi-nghiem-2 thi-nghiem-3', kechuyen: 'ke-chuyen-1 ke-chuyen-2 ke-chuyen-3', xelua: 'xe-lua-1 xe-lua-2 xe-lua-3', oldschool: 'c-classroomold-4 c-schoolold-2 c-schoolold-9', phuong: 'c-phuong-4 c-phuong-6 c-phuong-1',
  summer: '839 646 1012', exlove: '524 1005 129', cafe: '437 513 431', love: '815 838 1004', fashion: '535 21 758',
  resort: '645 218 640', phone: '160 373 504', singer: '453 158 452', writing: '403 180 885', creator: '823 250 454',
  website: 'website-1 website-2 48', forest: '498 600 921', kitchen: '292 488 490', offline: '390 103 633', sport: '585 840 1077',
  travel: '177 1015 442', music: '1082 39 145', ghosthouse: '556 1047 719', door: 'c-knocker-1 c-door-10 c-knocker-3', mirror: '978 497 680',
  oldhospital: 'c-hospital-3 c-hospital-5 c-hospital-10', nightbus: 'xe-buyt-dem-1 694 171', letter: '998 c-letters-8 c-letters-9', tetcafe: 'tet-ca-phe-1 tet-ca-phe-2 c-phin-3', nutmilk: 'sua-hat-1 sua-hat-2 sua-hat-3',
  english: 'ngoai-ngu-1 ngoai-ngu-2 ngoai-ngu-3', restaurant: 'nha-hang-1 195 163', podcast: 'podcast-1 podcast-2 podcast-3', cosmetics: 'c-brushes-1 c-brushes-7 c-cosmetics-10', sale: 'ban-hang-1 ban-hang-2 ban-hang-3',
  tvstudio: 'talkshow-1 truong-quay-1 hau-truong-1', editing: 'phu-de-1 phu-de-2 c-editing-0', chart: 'bieu-do-1 bieu-do-2 bieu-do-3', chat: 'chat-1 chat-2 chat-3', footage: 'kho-phim-1 kho-phim-2 c-hdd-6',
  frames: 'cham-anh-1 cham-anh-2 thiet-ke-1', design: 'thiet-ke-1 cham-anh-2 532', robot: 'ai-1 ai-2 ai-3', code: 'c-code-1 ai-3 c-code-9', intern: 'thuc-tap-1 832 5',
  accounting: 'ke-toan-1 c-calculator-0 ke-toan-2', filmset: 'hau-truong-1 c-clapper-4 495', tet: 'tet-1 tet-2 c-hoadao-0', clock: 'dong-ho-1 dong-ho-2 175', survey: 'khao-sat-1 khao-sat-2 khao-sat-3',
  question: 'hoi-dap-1 hoi-dap-2 hoi-dap-3', support: 'cskh-1 cskh-2 cskh-3', contract: 'hop-dong-1 c-contract-0 c-contract-1', retail: 'chuoi-cua-hang-1 c-supermarket-4 chuoi-cua-hang-2', meeting: 'hop-1 378 7',
  price: 'bang-gia-1 bang-gia-2 bang-gia-3', spring: 'xuan-1 82 696', tower: 'tap-doan-1 1031 972', mail: 'thu-1 thu-2 619', craft: 'c-pottery-4 c-pottery-3 c-craft-0',
  coffee: '766 425 1060', oldtown: 'c-hoian-0 428 c-hoian-5', diver: '541 446 848', excel: 'excel-1 excel-2 366', snack: 'c-banhmi-0 c-banhmi-8 c-banhmi-11',
  tech: '96 967 c-circuit-0', news: 'ban-tin-1 c-newspapers-9 882', school: 'lop-hoc-1 193 1073', money: 'lai-suat-1 lai-suat-2 c-coins-6', party: '828 56 452',
  conference: 'hoi-nghi-2 hoi-nghi-1 hop-1', stage: 'ra-mat-1 san-khau-1 158', crowd: '692 bieu-do-3 hoi-nghi-1', jobfair: 'tuyen-dung-1 thuc-tap-1 hop-1', lotustea: 'tra-sen-1 tra-sen-2 tra-sen-3',
  calendar: 'lich-1 lich-2 lich-3', nuts: 'bao-bi-1 hat-1 139', brandbook: 'thuong-hieu-1 thuong-hieu-2 526', team: 'dai-su-2 dai-su-1 hop-1', booth: 'long-tieng-1 long-tieng-2 long-tieng-3',
  audiobook: 'sach-noi-2 sach-noi-1 ke-chuyen-1', server: 'c-server-4 c-hdd-6 sao-luu-1', finance: 'doanh-thu-1 chi-phi-1 bieu-do-1', disk: 'sao-luu-1 c-hdd-6 c-hdd-7', cable: 'mang-1 c-cables-0 c-server-4',
  fire: 'su-co-1 su-co-2 c-extinguisher-4', lock: 'mat-khau-1 mat-khau-2 336', payment: 'thanh-toan-1 thanh-toan-2 thanh-toan-3', stamp: 'nhan-hieu-1 nhan-hieu-2 hop-dong-1', plan: 'muc-tieu-1 muc-tieu-2 muc-tieu-3',
  chess: 'doi-thu-1 doi-thu-2 doi-thu-3', dog: '237 1025 1062', cat: '40 c-kitten-0 c-kitten-1', animal: '1074 1084 433', health: 'suc-khoe-1 suc-khoe-2 292',
  vietnam: 'c-hoian-1 428 c-hanoi-5' };
const TOPIC_SET = Object.fromEntries(Object.entries({
  invent: 'Top 10 phát minh thay đổi thế giới',
  brain: '7 sự thật thú vị về não bộ',
  japan: 'Vì sao người Nhật sống thọ?',
  wonder: '10 kỳ quan thiên nhiên ít người biết',
  bermuda: 'Bí ẩn tam giác Bermuda',
  morning: '5 thói quen buổi sáng của người thành công',
  rpg: 'Top 7 game nhập vai đáng chơi 2026',
  survive: 'Review game sinh tồn mới ra mắt',
  rank: 'Mẹo leo rank nhanh cho người mới',
  race: 'Lịch sử dòng game đua xe',
  boss: '10 boss khó nhất mọi thời đại',
  game: 'Tin game tuần: bom tấn tháng 12',
  meo: 'Chú mèo phi hành gia – tập 1',
  rong: 'Cậu bé và con rồng giấy',
  vusua: 'Sự tích cây vú sữa (hoạt hình 2D)',
  kien: 'Bài học từ chú kiến chăm chỉ',
  giot: 'Hành trình của giọt nước',
  diem: 'Cô bé bán diêm phiên bản mới',
  gau: 'Bé học màu sắc cùng gấu Bông',
  baihat: '10 bài hát vui cho bé',
  thinghiem: 'Thí nghiệm khoa học tại nhà',
  kechuyen: 'Kể chuyện trước giờ ngủ',
  xelua: 'Bé tập đếm với xe lửa',
  oldschool: 'Bí ẩn ngôi trường bỏ hoang',
  phuong: 'Hẹn em dưới tán phượng',
  summer: 'Mùa hạ năm ấy',
  exlove: 'Người thương cũ trở về',
  cafe: 'Chuyện tình quán cà phê góc phố',
  love: 'Yêu em từ cái nhìn đầu tiên',
  fashion: 'Black Friday cho shop thời trang Lam',
  resort: 'Chiến dịch hè resort biển Xanh',
  phone: ['Livestream ra mắt điện thoại Nova X', 'Nghiên cứu thị trường video ngắn'],
  singer: 'Quay MV cho ca sĩ trẻ',
  writing: ['Công cụ gợi ý tiêu đề bằng AI', 'Khóa viết kịch bản video ngắn'],
  creator: ['Khóa YouTube từ 0 đến 100K sub', 'Mạng lưới 50 nhà sáng tạo'],
  website: 'Ra mắt website mới của tập đoàn',
  forest: 'Những người giữ rừng',
  kitchen: '30 mẹo nhà bếp trong 30 giây',
  offline: 'Thử thách một ngày không điện thoại',
  sport: 'Bản tin thể thao cuối tuần',
  travel: 'Hợp tác kênh du lịch',
  music: ['Thư viện nhạc nền độc quyền', 'Rà soát bản quyền nhạc nền'],
  ghosthouse: 'Căn nhà số 13 cuối hẻm',
  door: 'Tiếng gõ cửa lúc 3 giờ sáng',
  mirror: 'Người lạ trong gương',
  oldhospital: 'Đêm trực ở bệnh viện cũ',
  nightbus: 'Chuyến xe buýt lúc nửa đêm',
  letter: 'Lá thư không gửi',
  tetcafe: 'Chiến dịch Tết cho chuỗi cà phê Mộc',
  nutmilk: 'Ra mắt sữa hạt Green Day',
  english: 'Quảng bá app học tiếng Anh Speakup',
  restaurant: 'Khai trương nhà hàng Hoa Mai',
  podcast: ['Podcast "Người trẻ khởi nghiệp" số 12', 'Podcast chuyện nghề'],
  cosmetics: ['Quay TVC mỹ phẩm Lumi', 'Chiến dịch KOL cho mỹ phẩm'],
  sale: ['Livestream bán hàng 12.12', 'Khóa livestream bán hàng'],
  tvstudio: ['Ghi hình talkshow cuối tuần', 'Đánh giá cơ hội đầu tư studio mới'],
  editing: ['AI tự động viết phụ đề video', 'Khóa dựng video CapCut cơ bản', 'Tuyển 5 Editor video'],
  chart: ['Dashboard số liệu kênh YouTube', 'Tuyển Media Buyer', 'Dự báo lượt xem 30 ngày'],
  chat: 'Bot Zalo báo cáo công việc',
  footage: 'Kho lưu trữ footage tập trung',
  frames: 'AI chấm điểm thumbnail',
  design: 'Khóa thiết kế thumbnail chuyên nghiệp',
  robot: 'Khóa AI cho người làm nội dung',
  code: 'Tuyển 2 Kỹ sư AI',
  intern: 'Tuyển thực tập sinh biên tập',
  accounting: ['Tuyển Kế toán tổng hợp', 'Quyết toán năm 2026'],
  filmset: ['Tuyển Giảng viên dựng phim', 'Hậu trường studio 3S'],
  tet: 'Kịch bản trả lời khách hàng dịp Tết',
  clock: 'Giảm thời gian phản hồi xuống 5 phút',
  survey: 'Khảo sát hài lòng quý 4',
  question: 'Bộ câu hỏi thường gặp mới',
  contract: ['Hồ sơ thầu gói truyền thông 2027', 'Mẫu hợp đồng nhà sáng tạo'],
  retail: 'Gói dịch vụ trọn năm cho chuỗi bán lẻ',
  meeting: 'Chăm sóc 20 khách hàng lớn',
  price: 'Bảng giá dịch vụ mới',
  spring: 'Chiến dịch thương hiệu 3S mùa xuân',
  tower: 'Chuỗi bài giới thiệu 5 công ty',
  mail: 'Email chăm sóc khách hàng cũ',
  craft: 'Làng nghề trăm năm bên sông',
  coffee: 'Hành trình hạt cà phê Việt',
  oldtown: 'Phố cổ qua bốn mùa',
  diver: 'Nghề lặn biển đêm',
  excel: 'Mẹo Excel siêu nhanh',
  snack: 'Món ăn vặt dưới 20 nghìn',
  tech: 'Bản tin công nghệ trong tuần',
  news: '5 tin đáng chú ý sáng nay',
  school: 'Điểm tin giáo dục',
  money: ['Giải thích nhanh: lãi suất là gì', 'Ngân sách tập đoàn quý 1'],
  party: 'Tiệc tất niên 3S Group',
  conference: 'Hội nghị khách hàng đầu năm',
  stage: 'Lễ ra mắt kênh mới',
  crowd: 'Phân nhóm khán giả',
  jobfair: 'Ngày hội tuyển dụng',
  lotustea: 'Bộ nhận diện cho chuỗi trà Sen Việt',
  calendar: 'Thiết kế lịch Tết 2027',
  nuts: 'Bao bì sản phẩm hạt dinh dưỡng',
  brandbook: 'Cẩm nang thương hiệu 3S',
  team: 'Chương trình đại sứ 3S',
  booth: 'Lồng tiếng series hoạt hình',
  audiobook: 'Sách nói thiếu nhi',
  server: 'Kho dữ liệu hợp nhất',
  finance: ['Báo cáo doanh thu tự động', 'Rà soát chi phí sản xuất'],
  disk: 'Sao lưu dữ liệu hằng ngày',
  cable: 'Nâng cấp mạng nội bộ',
  fire: 'Diễn tập ứng phó sự cố',
  lock: ['Đăng nhập hai lớp toàn công ty', 'Hướng dẫn bảo vệ dữ liệu cá nhân'],
  payment: 'Quy trình thanh toán mới',
  stamp: 'Đăng ký nhãn hiệu 3S',
  plan: 'Kế hoạch phát triển 2027',
  chess: 'Bản đồ đối thủ cạnh tranh' }).flatMap(([s, t]) => [].concat(t).map(x => [x, s])));
/* words of a topic somebody typed: the most exact one decides (more words), then the one that comes first */
const WORD_SET = Object.fromEntries(Object.entries({
  invent: 'phát minh|lịch sử|sáng chế|khoa học', brain: 'não|não bộ|trí nhớ|tâm lý', japan: 'nhật|nhật bản|sống thọ',
  wonder: 'thiên nhiên|kỳ quan|thác|phong cảnh|núi', bermuda: 'bermuda|bí ẩn đại dương|bão', morning: 'buổi sáng|thói quen|dậy sớm',
  rpg: 'nhập vai|hiệp sĩ|lâu đài|trung cổ', survive: 'sinh tồn|cắm trại|lều', rank: 'leo rank|esport|esports|rank|bàn phím',
  race: 'đua xe|xe đua', boss: 'boss|quái vật|rồng', game: 'game|trò chơi|mario|gaming|playstation|xbox|minecraft|roblox',
  meo: 'phi hành gia|vũ trụ|không gian|hành tinh', rong: 'rồng giấy|gấp giấy|origami', vusua: 'vú sữa|cổ tích|sự tích',
  kien: 'kiến|côn trùng', giot: 'giọt nước|nước sạch|tiết kiệm nước', diem: 'bán diêm|giáng sinh|noel',
  gau: 'gấu|gấu bông|màu sắc|đồ chơi|bé|em bé|trẻ em|thiếu nhi', baihat: 'bài hát|hát|nhạc thiếu nhi', thinghiem: 'thí nghiệm|hóa học',
  kechuyen: 'kể chuyện|giờ ngủ|ngủ|truyện', xelua: 'xe lửa|tàu hỏa|tập đếm|số đếm', oldschool: 'trường bỏ hoang|ngôi trường',
  phuong: 'phượng|hoa phượng', summer: 'mùa hạ|thanh xuân|tuổi học trò|mùa hè', exlove: 'chia tay|người yêu cũ|người thương|nhớ',
  cafe: 'quán cà phê|quán cafe', love: 'yêu|tình yêu|ngôn tình|chuyện tình|valentine|hôn nhân|đám cưới', fashion: 'thời trang|quần áo|black friday|giày|váy',
  resort: 'resort|biển|bãi biển|khách sạn', phone: 'mạng xã hội|facebook|instagram|điện thoại|smartphone|iphone|video ngắn|tiktok|shorts', singer: 'ca sĩ|mv|ca nhạc|âm nhạc|concert|hòa nhạc',
  writing: 'kịch bản|viết|tiêu đề|bài viết|content', creator: 'youtube|nhà sáng tạo|kol|vlog|kênh|chụp ảnh|nhiếp ảnh', website: 'website|trang web|landing page',
  forest: 'rừng|giữ rừng|cây xanh|môi trường', kitchen: 'nhà bếp|nấu ăn|bếp|mẹo nhà bếp|công thức|rau', offline: 'không điện thoại|dã ngoại|công viên|nghỉ ngơi',
  sport: 'thể thao|bóng đá|world cup|sân vận động|cầu thủ', travel: 'du lịch|khám phá|hành trình|phượt', music: 'nhạc|nhạc nền|âm thanh|piano|guitar',
  ghosthouse: 'ma|chuyện ma|truyện ma|kinh dị|nhà hoang|rùng rợn|căn nhà', door: 'gõ cửa|cánh cửa', mirror: 'gương',
  oldhospital: 'bệnh viện cũ|đêm trực|bệnh viện', nightbus: 'xe buýt|chuyến xe|nửa đêm', letter: 'lá thư|bức thư|nhật ký',
  tetcafe: 'cà phê tết', nutmilk: 'sữa hạt|sữa', english: 'tiếng anh|ngoại ngữ|từ vựng|ielts',
  restaurant: 'nhà hàng|khai trương|món ngon|ẩm thực', podcast: 'podcast|phỏng vấn|radio', cosmetics: 'mỹ phẩm|son|skincare|làm đẹp|trang điểm|dưỡng da',
  sale: 'livestream|bán hàng|khuyến mãi|đơn hàng|giao hàng|sale', tvstudio: 'talkshow|truyền hình|trường quay|studio', editing: 'dựng video|dựng phim|editor|capcut|premiere|phụ đề|edit',
  chart: 'dashboard|số liệu|lượt xem|phân tích|thống kê|báo cáo|media buyer|quảng cáo', chat: 'zalo|bot|tin nhắn|chatbot|messenger', footage: 'footage|tư liệu|kho phim|điện ảnh|phim',
  frames: 'thumbnail|ảnh bìa|triển lãm', design: 'thiết kế|đồ họa|banner|poster', robot: 'trí tuệ nhân tạo|robot|chatgpt',
  code: 'lập trình|kỹ sư|phần mềm|website app|ứng dụng|app', intern: 'thực tập|thực tập sinh|sinh viên', accounting: 'kế toán|quyết toán|thuế|sổ sách',
  filmset: 'hậu trường|quay phim|tvc|giảng viên', tet: 'tết|năm mới|hoa đào|hoa mai|xuân', clock: 'thời gian|phản hồi|phút|đồng hồ',
  survey: 'khảo sát|hài lòng|đánh giá', question: 'câu hỏi|hỏi đáp|faq|giải đáp', support: 'khách hàng|chăm sóc khách hàng|tổng đài|cskh',
  contract: 'hợp đồng|hồ sơ|hồ sơ thầu|đấu thầu|pháp lý', retail: 'bán lẻ|siêu thị|cửa hàng|tạp hóa', meeting: 'họp|đối tác|khách hàng lớn|cuộc họp',
  price: 'bảng giá|giá|giảm giá', spring: 'mùa xuân|hoa', tower: 'tập đoàn|công ty|doanh nghiệp|tòa nhà|bất động sản',
  mail: 'email|thư điện tử|newsletter', craft: 'làng nghề|gốm|thủ công|thợ', coffee: 'cà phê|cafe',
  oldtown: 'phố cổ|hội an|hà nội|phố', diver: 'lặn|đại dương|dưới biển|cá', excel: 'excel|văn phòng|word|bảng tính',
  snack: 'ăn vặt|đồ ăn|bánh mì|bánh|món ăn|đường phố|street food', tech: 'công nghệ|linh kiện|chip|máy tính|laptop', news: 'tin|bản tin|tin tức|điểm tin|báo',
  school: 'giáo dục|trường học|học|khóa|khóa học|học sinh|thầy cô', money: 'lãi suất|tiền|ngân sách|tiết kiệm|đầu tư|ngân hàng|tài chính', party: 'tất niên|tiệc|sinh nhật|pháo hoa|liên hoan',
  conference: 'hội nghị|hội thảo|sự kiện', stage: 'lễ ra mắt|sân khấu|ra mắt', crowd: 'khán giả|ngày hội|đám đông|cộng đồng',
  jobfair: 'tuyển|tuyển dụng|việc làm|ứng viên|phỏng vấn xin việc', lotustea: 'trà|trà sen|sen', calendar: 'lịch|lịch tết|kế hoạch tháng',
  nuts: 'hạt|hạt dinh dưỡng|bao bì', brandbook: 'thương hiệu|nhận diện|cẩm nang|logo', team: 'đại sứ|đội ngũ|đồng đội|đào tạo nội bộ|teambuilding',
  booth: 'lồng tiếng|thu âm|giọng đọc|voice', audiobook: 'sách nói|sách|đọc sách', server: 'máy chủ|dữ liệu|kho dữ liệu',
  finance: 'doanh thu|chi phí|lợi nhuận|báo cáo doanh thu', disk: 'sao lưu|ổ cứng|lưu trữ', cable: 'mạng nội bộ|đường truyền|wifi|mạng',
  fire: 'sự cố|cháy|phòng cháy|diễn tập|an toàn', lock: 'bảo mật|đăng nhập|mật khẩu|dữ liệu cá nhân|bảo vệ dữ liệu', payment: 'thanh toán|thẻ|chuyển khoản',
  stamp: 'nhãn hiệu|bản quyền|đăng ký|con dấu', plan: 'kế hoạch|chiến lược|mục tiêu|phát triển|lộ trình', chess: 'đối thủ|cạnh tranh|cờ vua',
  dog: 'chó|cún|cún con|chú chó', cat: 'mèo|mèo con|chú mèo', animal: 'động vật|thú cưng|cứu hộ|hổ|sư tử|thú|con vật|hoang dã',
  health: 'sức khỏe|bác sĩ|y tế|dinh dưỡng|tập luyện|gym', vietnam: 'việt nam|sài gòn|quê hương|ruộng bậc thang|miền tây|hạ long' }).flatMap(([s, w]) => w.split('|').map(x => [x, s])));
const TEAM_SET = { th: 'wonder', gm: 'game', d2: 'meo', kd: 'ghosthouse', nt: 'love', ads: 'fashion', std: 'filmset', tec: 'code', acd: 'school', hc: 'jobfair', cs: 'support', sal: 'contract', mkt: 'creator', doc: 'forest', kid: 'gau', sho: 'phone', nws: 'news', evt: 'stage', brd: 'design', kol: 'creator', snd: 'podcast', dat: 'chart', ops: 'server', fin: 'accounting', leg: 'contract', str: 'plan' };
const AUTH = {
  '5': 'Alejandro Escamilla', '7': 'Alejandro Escamilla', '21': 'Alejandro Escamilla', '39': 'Luke Chesser', '40': 'Ryan Mcguire', '48': 'Luke Chesser',
  '56': 'Sebastian Muller', '82': 'Rula Sibai', '96': 'Pawel Kadysz', '103': 'Ilham Rahmansyah', '111': 'Gabe Rodriguez', '129': 'Charlie Foster',
  '139': 'Steve Richey', '142': 'Vadim Sherbakov', '145': 'Lucas Boesche', '149': 'Guillaume', '158': 'Daniel Robert', '160': 'Thom',
  '163': 'Linh Nguyen', '171': 'Riley Briggs', '175': 'petradr', '177': 'Danka & Peter', '180': 'Galymzhan Abdugalimov', '193': 'Vadim Sherbakov',
  '195': 'Matthew Skinner', '218': 'Monika Majkowska', '237': 'André Spieker', '250': 'Nicola Perantoni', '292': 'Webvilla', '336': 'Sylwia Bartyzel',
  '357': 'Sonja Langford', '365': 'Carli Jean', '366': 'Rayi Christian Wicaksono', '373': 'Jay Wennington', '378': 'Charles Forerunner', '390': 'Brooklyn Morgan',
  '403': 'Sergey Zolkin', '425': 'Daniel Ruswick', '428': 'Thong Vo', '431': 'Carli Jean', '433': 'Thomas Lefebvre', '437': 'Bonnie Meisels',
  '442': 'Sylwia Bartyzel', '446': 'Jacob Walti', '452': 'Desi Mendoza', '453': 'Gonzalo Poblete', '454': 'Mia Domenico', '488': 'Monstruo Estudio',
  '490': 'Todd Quackenbush', '495': 'Ryan Tauss', '497': 'Volkan Olmez', '498': 'Kim Daniel', '504': 'Jonathan Velasquez', '513': 'Jeff Sheldon',
  '515': 'Jeff Sheldon', '524': 'Charles Forerunner', '526': 'Jeff Sheldon', '532': 'Jeff Sheldon', '535': 'Jeff Sheldon', '541': 'Talia Cohen',
  '548': 'Joshua Earle', '556': 'Kyle Richner', '564': 'Sebastian Boguszewicz', '585': 'Abigail  Keenan', '600': 'Dustin Scarpitti', '619': 'Davey Heuser',
  '633': 'Doug Robichaud', '640': 'Sarah Bürvenich', '645': 'Thomas Lefebvre', '646': 'Morgan Sessions', '680': 'Milada Vigerova', '691': 'David Mao',
  '692': 'Nicolai Berntsen', '694': 'Matthew Wiebe', '696': 'Leigh Kendell', '719': 'Stefan Ringler', '758': 'Eli DeFaria', '766': 'Padurariu Alexandru',
  '815': 'Mayur Gala', '823': 'Benjamin Combs', '827': 'kazuend', '828': 'kazuend', '829': 'Drew Hays', '832': 'hieu le',
  '838': 'London Scout', '839': 'Abigail  Keenan', '840': 'Noah Kuhn', '844': 'kazuend', '848': 'Stefanus Martanto Setyo Husodo', '877': 'Sebastian Unrau',
  '882': 'Bino Storyteller', '885': 'Dustin Lee', '921': 'Eutah Mizushima', '967': 'NASA', '972': 'Matthew Wiebe', '978': 'María Victoria Heredia Reyes',
  '998': 'Joanna Kosinska', '1004': 'Greg Rakozy', '1005': 'Matthew Wiebe', '1012': 'Scott Webb', '1015': 'Alexey Topolyanskiy', '1019': 'Patrick Fore',
  '1025': 'Matthew Wiebe', '1031': 'Mike Wilson', '1032': 'NASA', '1036': 'Wolfgang Lutz', '1040': 'Rachel Davis', '1047': 'sergee bee',
  '1060': 'Karl Fredrickson', '1062': 'Matthew Wiebe', '1073': 'Patrick Tomasso', '1074': 'Samuel Scrimshaw', '1077': 'Maico Amorim', '1082': 'Lukas Budimaier',
  '1084': 'Jay Ruzesky', 'c-bulb-1': ['domdomegg', 'CC BY 4.0', 'Close-up light bulb filament 1.JPG'], 'c-brain-6': ['ChatGPT (OpenAI)', 'phạm vi công cộng', 'Neural Activity in the Human Brain.png'], 'c-brain-3': ['John Campbell', 'CC BY 2.0', 'Brain model 12.jpg'], 'c-brain-2': ['Wellcome Collection', 'CC BY 4.0', 'Model of a human brain, Europe, 1801-1850 Wellcome L0057095.jpg'], 'c-fuji-4': ['Midori', 'CC BY 3.0', 'Lake Kawaguchiko Sakura Mount Fuji 4.JPG'],
  'c-dragonstatue-1': ['Ville Miettinen', 'CC BY 2.0', 'Dragon Ljubljana.jpg'], 'c-keyboard-3': ['Jorge Franganillo', 'CC BY 2.0', 'Mars Gaming- MK6 gaming keyboard.jpg'], 'c-esports-1': ['갱맘TV', 'CC BY 3.0', 'LoL Worlds 2020 Stage - 02.jpg'], 'c-keyboard-1': ['Jorge Franganillo', 'CC BY 2.0', 'Mars Gaming MK6 gaming keyboard (49426225481).jpg'], 'c-racecar-5': ['BWard 1997', 'CC BY 4.0', 'Legends Car Racing Action - 2025 American Speedfest (2).jpg'], 'c-arcaderace-0': ['Joost J. Bakker IJmuiden', 'CC BY 4.0', 'The Fast and the Furious arcade game machines.jpg'],
  'c-arcaderace-6': ['M.T', 'CC0', 'BabaMikado-1F-2.png'], 'c-dragonstatue-9': ['Bobo Boom', 'CC BY 2.0', 'Statue on Dragon Bridge (48153747572).jpg'], 'c-dragonstatue-2': ['Grandmaster Huon', 'CC0', 'Portrait of dragon statue on coastline.jpeg'], 'c-dragonstatue-3': ['Balon Greyjoy', 'phạm vi công cộng', '20191212 Wat Xieng Thong dragon statue-8.jpg'], 'c-gamepad-1': ['Vu Hoang', 'CC BY 2.0', 'Hands holding video game controller (50811892858).jpg'], 'c-arcaderace-11': ['Chepe263', 'CC BY 3.0', 'Namco system22 rave racer.jpg'],
  'c-keyboard-2': ['Jorge Franganillo', 'CC BY 2.0', 'Mars Gaming MK6 gaming keyboard (49426451032).jpg'], 'c-classroomold-4': ['Wordbuilder', 'CC BY 3.0', 'Wheatland NM School Classroom 1.jpg'], 'c-schoolold-2': ['Dmitriy Protsenko', 'phạm vi công cộng', 'Abandoned School (45542005632).jpg'], 'c-schoolold-9': ['Tiffany Bailey', 'CC BY 2.0', 'Abandoned Art School 64 (6342422709).jpg'], 'c-phuong-4': ['Forest and Kim Starr', 'CC BY 3.0 us', 'Starr-090806-4056-Delonix regia-flowers-Kahului-Maui (24971843295).jpg'], 'c-phuong-6': ['Forest and Kim Starr', 'CC BY 3.0 us', 'Starr-090602-8772-Delonix regia-flowers and leaves-Wailuku-Maui (24331385004).jpg'],
  'c-phuong-1': ['Ligocsicnarf89', 'CC BY 4.0', '4 Delonix regia-6.jpg'], 'c-knocker-1': ['Bernard Gagnon', 'CC BY 4.0', 'Door knocker in Catania.jpg'], 'c-door-10': ['Estormiz', 'CC0', 'Storehouse Door Oulu Market Square 20140321.JPG'], 'c-knocker-3': ['Bernard Gagnon', 'CC BY 4.0', 'Door knocker in Coimbra 01.jpg'], 'c-hospital-3': ['Jan Bommes', 'CC BY 2.0', 'Abandoned Hospital (90) (9035093637).jpg'], 'c-hospital-5': ['Dmitriy Protsenko', 'phạm vi công cộng', 'Abandoned Hospital - Flickr - Staropramen1969.jpg'],
  'c-hospital-10': ['Nicolas Henderson', 'CC BY 2.0', 'Abandoned Hospital, Big Spring, Texas (26030046722).jpg'], 'c-letters-8': ['Sijtze Reurich', 'phạm vi công cộng', 'Brief Deventer 1894.jpg'], 'c-letters-9': ['Theo van Doesburg', 'phạm vi công cộng', 'Letter by Theo van Doesburg to Jacobus Johannes Pieter Oud 1919-12-23 RKD VDA 149 envelope recto.jpg'], 'c-phin-3': ['The Hippie Triathlete', 'CC BY 2.0', 'Vietnamese coffees (4381041370).jpg'], 'c-brushes-1': ['geehairimages', 'CC BY 2.0', 'Eye Makeup Palette and Brush Kit.jpg'], 'c-brushes-7': ['geehairimages', 'CC BY 2.0', 'Make Up Brushes and Bronzer - 50888164487.jpg'],
  'c-cosmetics-10': ['MAISONWM 6628 LSINGAOR', 'CC0', 'HK KT 觀塘 Kwun Tong 創紀之城 APM mall shop beautycare make-up cosmetic products January 2026 N13P 01.jpg'], 'c-editing-0': ['Ben2742', 'CC0', 'Video editing color keyboard with Yamaha AW4416 Recording Workstation (2014-03-01 by Ben2742) pixabay - 660070.jpg'], 'c-hdd-6': ['Mk2010', 'CC BY 4.0', 'Hard disk drive platter, Western Digital Caviar 250Gb WD2500AAKS.jpg'], 'c-code-1': ['Sai Kiran Anagani _imkiran', 'CC0', 'CSS code on a screen (Unsplash).jpg'], 'c-code-9': ['Ilya Pavlov ilyapavlov', 'CC0', 'Colorful lines of code (Unsplash).jpg'], 'c-calculator-0': ['jakeandlindsay', 'CC BY 2.0', 'Calculator (5639214967).jpg'],
  'c-clapper-4': ['Thomas Marlowe', 'CC0', 'Clapboard (191836749).jpeg'], 'c-hoadao-0': ['Casablanca1911 at vi.wikipedia', 'phạm vi công cộng', 'Hoa đào.JPG'], 'c-contract-0': ['Blogtrepreneur', 'CC BY 2.0', 'Legal Contract & Signature - Warm Tones.jpg'], 'c-contract-1': ['Pfc. Franklin E. Mercado', 'phạm vi công cộng', 'USMC-110310-M-5396M-008.jpg'], 'c-supermarket-4': ['David Villa', 'CC BY 2.0', 'Shelves of beverage at a supermarket in Taipei 20061221.jpg'], 'c-pottery-4': ['AIDEPCUL', 'CC BY 4.0', 'Kulol charxida idish shakllantirish.png'],
  'c-pottery-3': ['Alex Jones alexjones', 'CC0', 'Pottery and craft (Unsplash).jpg'], 'c-craft-0': ['Syced', 'CC0', 'Silk weaving, 2003 Ha Dong.jpg'], 'c-hoian-0': ['Andre Hospers', 'CC BY 4.0', 'Hoi An Ancient Town (85907).jpg'], 'c-hoian-5': ['Andre Hospers', 'CC BY 4.0', 'Hoi An Ancient Town (69985).jpg'], 'c-banhmi-0': ['Andy Li', 'CC0', 'Special Baguette (Bánh mì) - Banh Mi Ancient Saigon 2024-12-20.jpg'], 'c-banhmi-8': ['Nummymuffin', 'phạm vi công cộng', 'Bánh mì xíu mại-meatball-sandwich.jpg'],
  'c-banhmi-11': ['Jean-Marie Hullot', 'CC BY 3.0', 'Bánh-mì - Phương-thảo.jpg'], 'c-circuit-0': ['Ashley Pomeroy', 'CC BY 4.0', 'Printed Circuit Board 9990.jpg'], 'c-newspapers-9': ['Josemite', 'CC BY 4.0', 'The Sharon Herald 2024.jpg'], 'c-coins-6': ['Kevin Schneider', 'CC0', 'Stacks of Coins.jpg'], 'c-server-4': ['Carl Lender', 'CC BY 2.0', 'Datacenter Server Racks (22370909788).jpg'], 
  'c-hdd-7': ['Shixart1985', 'CC BY 2.0', 'Computer hard disk drives with blue neon light from above.jpg'], 'c-cables-0': ['Wikimedia Commons', 'phạm vi công cộng', 'Cable closet bh.jpg'], 'c-extinguisher-4': ['Tony Webster', 'CC BY 2.0', 'Fire Extinguisher (52469309592).jpg'], 'c-kitten-0': ['Felinlove', 'CC BY 4.0', 'Black-ticked-tabby-oriental-shorthair-kitten.jpg'], 'c-kitten-1': ['Apalce365', 'CC BY 4.0', 'Kitten-in-beige-background.png'], 'c-hoian-1': ['Andre Hospers', 'CC BY 4.0', 'Hoi An Ancient Town (71916).jpg'],
  'c-hanoi-5': ['Richard Mortel', 'CC BY 2.0', 'Old Quarter street scene, Hanoi (11) (38464616512).jpg'] };
/*/PICS*/
const picMemo = new Map();
const wordSet = topic => { const s = ` ${String(topic || '').normalize('NFC').replace(/(^|[^\p{L}])AI(?![\p{L}])/gu, '$1 trí tuệ nhân tạo ').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ')} `; let best = '', n = 0, at = 0;
  for (const w in WORD_SET) { const i = s.indexOf(` ${w} `); if (i < 0) continue; const k = w.split(' ').length; if (k > n || (k === n && (i < at || (i === at && w.length > best.length)))) { best = w; n = k; at = i; } } return best && WORD_SET[best]; };
const picSet = p => { const k = p.team + '|' + p.topic; let a = picMemo.get(k); if (!a) { let by = 'topic', set = TOPIC_SET[p.topic]; if (!set) { by = 'words'; set = wordSet(p.topic); } if (!set) { by = 'team'; set = TEAM_SET[p.team] || TEAM_SET.tec; } a = { by, set, ids: SETS[set].split(' ') }; if (picMemo.size > 800) picMemo.clear(); picMemo.set(k, a); } return a; };
const pics = p => picSet(p).ids;
const coverId = (p, k) => { const a = pics(p); return a[(W.hashStr(p.id) + (k || 0)) % a.length]; };
const cover = (p, k) => p ? 'img/cover/' + coverId(p, k) + '.webp' : '';
const teamCover = id => 'img/cover/' + SETS[TEAM_SET[id] || TEAM_SET.tec].split(' ')[0] + '.webp';
const picId = url => (/([\w-]+)\.webp/.exec(url || '') || [])[1];
const coverCredit = url => { const a = AUTH[picId(url)]; return !a ? '' : typeof a === 'string' ? 'Ảnh: ' + a + ' / Unsplash' : `Ảnh: ${a[0]} / Wikimedia Commons, ${a[1]}`; };
/* the line under a set of thumbnails: who took the photos (drawings need none) */
const picCredits = urls => { const l = [...new Set(urls)].map(u => { const a = AUTH[picId(u)]; return !a ? '' : typeof a === 'string' ? esc(a) + ' (Unsplash)' : `<a href="https://commons.wikimedia.org/wiki/File:${encodeURIComponent(a[2])}" target="_blank" rel="noopener noreferrer nofollow">${esc(a[0])}</a> (${esc(a[1])}, đã cắt)`; }).filter(Boolean); return l.length ? `<p class="muted small">Ảnh nền: ${[...new Set(l)].join(', ')}</p>` : ''; };
/* n thumbnails of one project; when a set has fewer pictures than that, the repeated one is framed differently (data-z) */
const thumbs = (p, color, labels, from = 0, first = 0) => { const n = pics(p).length, urls = labels.map((_, i) => cover(p, i + from)); return `<div class="thumbs">${labels.map((l, i) => `<figure>${canvasThumb(p.topic, color, i + first, l, urls[i], Math.floor(i / n))}</figure>`).join('')}</div>${picCredits(urls)}`; };
const canvasThumb = (title, color, variant, label, img, z) => `<canvas class="thumb" width="640" height="360" data-t="${esc(title)}" data-c="${color}" data-v="${variant}"${img ? ` data-img="${img}"` : ''}${z ? ` data-z="${z}"` : ''}></canvas><span class="cap">${label}</span>`;

const fnum = n => n >= 100 ? Math.round(n).toLocaleString('vi-VN') : (Math.round(n * 10) / 10).toString().replace('.', ',');
/* what each new department hands in: find = findings, opt = options, out = deliverables, chk = checks, kpi = [name, low, high, unit, lower-is-better], next = follow-ups */
const DEPT = {
  cs: { find: ['Khách phải chờ lâu nhất vào 19:00–21:00, khi ca trực mỏng.', 'Bốn trong mười câu hỏi lặp lại cùng một nội dung.'], opt: ['Soạn bộ trả lời mẫu cho 20 câu hỏi hay gặp', 'Tăng một ca trực buổi tối', 'Mở kênh Zalo riêng cho khách doanh nghiệp'], out: ['Bộ 20 câu trả lời mẫu', 'Lịch trực mới theo giờ cao điểm', 'Phiếu ghi nhận khiếu nại', 'Bảng theo dõi phản hồi hằng ngày'], chk: ['Giọng văn lịch sự, đúng tên khách', 'Có hướng xử lý khi khách chưa hài lòng', 'Đã thử với 5 tình huống thật'], kpi: [['Thời gian phản hồi', 18, 35, ' phút', 1], ['Khách hài lòng', 68, 76, '%'], ['Khiếu nại mở lại', 8, 14, ' ca/tuần', 1]], next: ['Cập nhật bộ trả lời mẫu mỗi tháng một lần.', 'Mời khách thân thiết đánh giá thêm sau 2 tuần.'] },
  sal: { find: ['Khách cũ mang lại phần lớn hợp đồng nhưng ít được gọi lại.', 'Báo giá mất hơn hai ngày vì phải hỏi nhiều phòng.'], opt: ['Chuẩn hoá báo giá thành 3 gói', 'Gọi lại toàn bộ khách của năm trước', 'Tổ chức buổi gặp khách theo ngành'], out: ['Bảng giá 3 gói dịch vụ', 'Hồ sơ năng lực bản mới', 'Danh sách khách cần gọi lại', 'Kịch bản buổi gặp đầu tiên'], chk: ['Giá đã qua Tài chính', 'Điều khoản đã qua Pháp chế', 'Hồ sơ đúng nhận diện 3S'], kpi: [['Tỷ lệ chốt', 14, 22, '%'], ['Thời gian ra báo giá', 2, 3.5, ' ngày', 1], ['Khách quay lại', 24, 35, '%']], next: ['Giữ lịch gọi lại khách cũ mỗi quý.', 'Bổ sung gói riêng cho khách nhỏ.'] },
  evt: { find: ['Khâu đón khách là chỗ hay chậm nhất ở sự kiện gần đây.', 'Khách nhớ phần trải nghiệm hơn phần phát biểu.'], opt: ['Sự kiện nửa ngày tại sảnh 3S Tower', 'Thuê hội trường bên ngoài', 'Kết hợp trực tiếp và livestream'], out: ['Kịch bản chương trình theo phút', 'Sơ đồ sân khấu và chỗ ngồi', 'Danh sách khách và thư mời', 'Phương án khi mưa hoặc mất điện'], chk: ['Đã tổng duyệt âm thanh, ánh sáng', 'Lối thoát hiểm thông thoáng', 'Có người phụ trách từng khu vực'], kpi: [['Khách tham dự', 120, 260, ' người'], ['Thời gian đón khách', 9, 16, ' phút', 1], ['Đánh giá', 3.8, 4.1, '/5']], next: ['Gửi ảnh và lời cảm ơn khách trong 48 giờ.', 'Đặt chỗ cho kỳ sau sớm hơn ba tuần.'] },
  brd: { find: ['Logo đang được dùng với bốn sắc độ khác nhau.', 'Bao bì khó đọc khi nhìn từ xa hai mét.'], opt: ['Làm mới, giữ lại nét quen thuộc', 'Thiết kế lại hoàn toàn', 'Chỉ chuẩn hoá màu và chữ'], out: ['Logo và các biến thể', 'Bảng màu và bộ chữ', 'Mẫu ứng dụng: danh thiếp, bao bì, mạng xã hội', 'Sổ tay hướng dẫn sử dụng'], chk: ['Đọc rõ ở cỡ 16 px', 'Đủ tương phản cho người mắt kém', 'In thử đúng màu'], kpi: [['Nhận ra thương hiệu', 41, 55, '%'], ['Thời gian duyệt thiết kế', 4, 7, ' ngày', 1], ['Mẫu dùng sai chuẩn', 9, 18, ' mẫu', 1]], next: ['Tập huấn sổ tay cho các nhóm nội dung.', 'Rà lại ứng dụng sau ba tháng.'] },
  fin: { find: ['Chi phí thuê ngoài tăng nhanh hơn doanh thu.', 'Hồ sơ thanh toán thường thiếu một chứng từ.'], opt: ['Đặt hạn mức chi theo từng phòng', 'Gộp nhà cung cấp để thương lượng giá', 'Duyệt chi theo hai cấp'], out: ['Bảng tổng hợp thu chi', 'Hạn mức theo phòng ban', 'Danh sách chứng từ bắt buộc', 'Lịch thanh toán hằng tháng'], chk: ['Khớp số dư ngân hàng', 'Đủ chứng từ gốc', 'Đã đối chiếu với từng phòng'], kpi: [['Thời gian thanh toán', 6, 11, ' ngày', 1], ['Hồ sơ thiếu chứng từ', 12, 22, '%', 1], ['Chi đúng ngân sách', 78, 84, '%']], next: ['Chốt sổ trước ngày 5 hằng tháng.', 'Xem lại hạn mức mỗi quý.'] },
  leg: { find: ['Ba mẫu hợp đồng đang dùng song song, điều khoản lệch nhau.', 'Nhạc nền cũ chưa lưu đủ giấy phép.'], opt: ['Dùng một mẫu hợp đồng chung kèm phụ lục', 'Rà lại toàn bộ hợp đồng cũ', 'Lập kho giấy phép dùng chung'], out: ['Mẫu hợp đồng bản mới', 'Bảng rủi ro và cách xử lý', 'Kho giấy phép bản quyền', 'Hướng dẫn một trang cho các nhóm'], chk: ['Điều khoản thanh toán rõ ràng', 'Có điều khoản chấm dứt', 'Luật sư phụ trách đã đọc lại'], kpi: [['Thời gian rà hợp đồng', 4, 7, ' ngày', 1], ['Nội dung đủ giấy phép', 80, 88, '%'], ['Yêu cầu gỡ bản quyền', 5, 11, ' lượt/quý', 1]], next: ['Rà kho giấy phép mỗi tháng.', 'Tập huấn bản quyền cho biên tập mới.'] },
  str: { find: ['Doanh thu còn phụ thuộc vào hai mảng chính.', 'Thị trường video ngắn tăng nhưng giá quảng cáo giảm.'], opt: ['Mở rộng mảng dịch vụ doanh nghiệp', 'Đầu tư thêm cho nội dung thiếu nhi', 'Hợp tác với đối tác khu vực'], out: ['Báo cáo thị trường', 'Ba kịch bản tăng trưởng', 'Kế hoạch vốn theo quý', 'Danh sách rủi ro chính'], chk: ['Số liệu có nguồn', 'Đã tính kịch bản xấu nhất', 'Các công ty thành viên đã góp ý'], kpi: [['Tỷ trọng mảng mới', 12, 19, '%'], ['Thời gian ra quyết định', 9, 15, ' ngày', 1], ['Mục tiêu quý đạt', 74, 82, '%']], next: ['Trình HĐQT bản tóm tắt hai trang.', 'Theo dõi ba chỉ số chính mỗi tuần.'] }
};


/* ---------- the video of a deliverable ----------
   A picture with a play button; the player itself is only loaded when somebody presses it (work-ui.js, `play`). */
const screen = (url, o = {}) => { const f = W.film(url), c = `vid-scr vpl${f && f.tall ? ' tall' : ''}`, st = o.color ? ` style="--c:${o.color}"` : '', in_ = `${f && f.img && o.pic ? `<img src="${esc(f.img)}" alt="" loading="lazy">` : ''}<b aria-hidden="true">${f ? '▶' : '↗'}</b><span>${esc(o.title || '')}</span>`;
  if (f) return `<button type="button" class="${c}"${st} data-play="${esc(url)}" aria-label="Xem video${o.title ? ': ' + esc(o.title) : ''}">${in_}<em>${esc(f.on)}</em></button>`;
  let h = ''; try { h = new URL(url).hostname; } catch (e) { return ''; } return `<a class="${c}"${st} href="${esc(url)}" target="_blank" rel="noopener noreferrer nofollow">${in_}<em>Mở ở ${esc(h)}</em></a>`; };
/* examples: videos of the company's own channels (W3S.CHANNELS), picked per team so a project always gets the same one */
const FILMS = { MTKHN9CK3m4: ['When Adorable Animals Have a HUGE Crush on Their Human', 'Comfort Zone TV'], '3wMNUz_D91M': ['Live Animal News Bloopers That Sent the Studio Into Laughter', 'Comfort Zone TV'], 'vL9mJ6BF-_E': ['HILARIOUS DOGS Are MORE Than READY for CHRISTMAS!', "Funny Pet's Life"], '7tMXXFDy-t0': ["Animal MAMAS Don't Mess Around When It Comes to Their BABIES!", "Funny Pet's Life"],
  '6Dp3xGBgku8': ['Every time Mario jumps, he gets FLATTER!', 'Level UP'], ZU1CfEfCZdQ: ['Mario can ONLY touch Lava!', 'Level UP'], Ccear2nhpt8: ['LIVE NEWS Went Off the Rails When These ANIMALS Showed Up!', 'MAI PM'], 'YuGQAi_Wd9I': ['When Hilarious Animals Make Even the Toughest Cops Crack Up!', 'MAI PM'],
  AHkMyK14joU: ['Pets, Toys & Magical Animal Adventures', 'Baby Zoo Kids Songs'], u_YqklhIstA: ["Let's Build a Snowman & Have Winter Fun", 'Baby Zoo Kids Songs'], KClycgBI4QY: ['Incredible Moment 9 Trapped Bison Rescued From Swamp in Poland', 'Daily Paw Stories'], uHXl9wvrG70: ['Paddleboarder Jumps Into River to Save Exhausted Sheep', 'Daily Paw Stories'],
  '1-Jpbd9FxV8': ['Aprende a Ir al Baño', 'Doctora Sophia Español'], 'Cta-aAdLpoQ': ['Compartir es Cuidar', 'Doctora Sophia Español'], LbIvUdoTMhE: ['A Cozy Morning Making Homemade Pâté for My Pets', 'Natural Days Life'], qm0p4Qd3g7Q: ['Today I Went to Gather Wild Rattan Fruit for My Masked Palm Civet', 'Natural Days Life'] };
/* the sample topics the company's channels do not cover: a video on that very topic from another YouTube channel, always shown with its name and as somebody else's work */
const TOPIC_FILM = {
  'Top 10 phát minh thay đổi thế giới': ['bMt7WoXVHP8', 'TOP 10 PHÁT MINH VĨ ĐẠI NHẤT LỊCH SỬ LOÀI NGƯỜI', 'BLV Hải Thanh History'], '7 sự thật thú vị về não bộ': ['-otGqiDgdJw', 'Hiểu tất tần tật về não bộ con người trong 12 phút', 'Beyond Limits'], 'Vì sao người Nhật sống thọ?': ['XLCWdt0wxvM', 'Người nhật sống thọ 90 tuổi, bí mật là gì?', 'KIẾN THỨC THÚ VỊ Official'], '10 kỳ quan thiên nhiên ít người biết': ['MkXzKlUwW_U', 'Khám phá 33 Kỳ Quan Thiên Nhiên Vĩ Đại Nhất Trên Hành Tinh Trái Đất', 'THIÊN HÀ TV'], 'Bí ẩn tam giác Bermuda': ['TGHLgqJSO3M', 'VÙNG NGUY HIỂM của biển cả TAM GIÁC QUỶ BERMUDA', 'SAMURICE'], '5 thói quen buổi sáng của người thành công': ['RKdAz_6hu_M', '4 thói quen buổi sáng của người thành công', 'Better Version'],
  'Top 7 game nhập vai đáng chơi 2026': ['2Yz9HoAqkAE', 'ARPG NĂM 2026 VẪN SỐNG THỌ LẮM', 'ATK Gaming'], 'Review game sinh tồn mới ra mắt': ['xbFUZLxHSp8', 'Top game Xây dựng Sinh tồn mới ra mắt gần đây', 'Ncn | NguyeZ Gaming'], 'Mẹo leo rank nhanh cho người mới': ['t4KhBeInEDc', 'Tại Sao Bạn Không Lên Được Rank Chiến Tướng ?', 'Ha Le Quyen'], 'Lịch sử dòng game đua xe': ['_Ow2J1FOckU', 'Need for Speed: A Gaming History', 'gameranx'], '10 boss khó nhất mọi thời đại': ['s5Ppu1oQ1Jo', 'Top 10 Boss Fight khó nhất thập kỷ', 'Cờ Su'], 'Tin game tuần: bom tấn tháng 12': ['oqc-tw7PsFE', 'TOP 10 GAME MỚI RA MẮT THÁNG 12/2026 – Khép Lại Một Năm Bùng Nổ!', 'GAME MỚI'],
  'Chú mèo phi hành gia – tập 1': ['FGrE1utkhzs', 'Shooting Star - Astronaut Cat’s Space Adventure', 'MiloTv'], 'Cậu bé và con rồng giấy': ['iew6Tp2ZPTs', 'The Boy and the Paper Dragon', 'Huggy Toons'], 'Sự tích cây vú sữa (hoạt hình 2D)': ['UyaH6vJfZJs', 'SỰ TÍCH CÂY VÚ SỮA - TRUYỆN CỔ TÍCH', 'Vầng Trăng Cổ Tích'], 'Bài học từ chú kiến chăm chỉ': ['4zGSggZotUM', 'Kiến và Châu Chấu', 'Kids Planet Vietnamese'], 'Hành trình của giọt nước': ['SCcsIxvyYjA', 'Vòng tuần hoàn của nước', 'Hoạt Hình Khám Phá Khoa Học Cùng Dr.Binocs'], 'Cô bé bán diêm phiên bản mới': ['A8QaZ0uQgdI', 'Cô bé bán diêm câu chuyện cổ tích - Truyện cổ tích việt nam - Hoạt hình', 'Câu chuyện cổ tích việt nam'],
  'Căn nhà số 13 cuối hẻm': ['MUIm_KlBXEw', 'Kể Truyện Ma: Căn Nhà Cuối Ngõ – Chuyện Ma Mới Về Hồn Ông Tư Ám Oán', 'HẺM Truyện Ma'], 'Chuyến xe buýt lúc nửa đêm': ['hqcPg0xMu2M', 'Chuyến Xe Buýt Số 0 Lúc Nửa Đêm: Bảy Điều Luật Của Tài Xế Ca Đêm', 'Đêm Kể Chuyện Ma'], 'Bí ẩn ngôi trường bỏ hoang': ['iNgJHbRfI5U', 'CHUYỆN MA: NGÔI TRƯỜNG BỎ HOANG - Chuyện tâm linh Nguyễn Huy kể', 'Nguyễn Huy - Những Chuyện Ly Kỳ'], 'Tiếng gõ cửa lúc 3 giờ sáng': ['2LBoPJ-242s', 'TIẾNG GÕ CỬA LÚC 3 GIỜ SÁNG', 'Truyện Kinh Dị audio'], 'Người lạ trong gương': ['QQmBEUATdiQ', 'Chiếc gương - Phim ngắn kinh dị', 'T03'], 'Đêm trực ở bệnh viện cũ': ['KaMvsn5I8X4', '[Truyện ma] Trực đêm bệnh viện một mình ở khoa ngoại', 'Hành Trình U Linh'],
  'Mùa hạ năm ấy': ['4Ie0VXB2LCQ', 'MÙA HẠ NĂM ẤY, MẶT TRỜI NGỦ SAY', 'PEACE WALKER FILM'], 'Hẹn em dưới tán phượng': ['d4tiVLJY_oQ', 'Hẹn Em Ở Lần Yêu Sau - Đạo diễn: Nguyễn Đan Thanh', 'Fiona Meo'], 'Người thương cũ trở về': ['xDbdgPkUp1E', 'TRƯƠNG KIỀU DIỄM | THƯ TỪ NGƯỜI THƯƠNG CŨ', 'VMAS LABEL'], 'Chuyện tình quán cà phê góc phố': ['88CD7kqzAcw', 'Coffee to Go/Cafe Para Llevar', 'NITVShorts'], 'Lá thư không gửi': ['RDPH0HuVzB8', 'chúng mình bỏ lỡ nhau rồi | "lá thư không gửi" #18', 'Vì sao thế nhỉ!'], 'Yêu em từ cái nhìn đầu tiên': ['WWUHpoYABiM', 'GIN TUẤN KIỆT | Yêu Em Từ Cái Nhìn Đầu Tiên', 'Gin Tuấn Kiệt'],
  'Làng nghề trăm năm bên sông': ['MunHBy7ywA8', 'Phim Tài Liệu Làng Nghề | Đất, Nước và Gốm Thanh Hà', 'Nguyễn Nhi'], 'Hành trình hạt cà phê Việt': ['uYXeQcdwOIw', 'Quá trình trồng, thu hoạch, chế biến cà phê tại Việt Nam', 'Kiến Thành Farm'], 'Những người giữ rừng': ['ydCNFhgwfdE', 'Những trái tim giữ rừng', 'Ấn tượng VTV'], 'Phố cổ qua bốn mùa': ['cz7Ufg_S5zQ', 'Hà Nội - Nhà của chúng tôi | Tập 1: Phố cổ Hà Nội', 'Ấn tượng VTV'], 'Nghề lặn biển đêm': ['hku0CEEP-SM', 'Ngư Dân Làm Nghề Lặn Biển Giữa Đại Dương', 'Văn Tiên TV'],
  'Bé học màu sắc cùng gấu Bông': ['gDb6MCGUShI', 'Bé học màu sắc cùng các nghệ sỹ', 'VOI TV'], '10 bài hát vui cho bé': 'AHkMyK14joU', 'Thí nghiệm khoa học tại nhà': ['9k559nGQL9k', '6 Thí Nghiệm Khoa Học Vật Lý Tại Nhà', 'MangoVid'], 'Kể chuyện trước giờ ngủ': ['SKDipmjp4ZM', 'Kể chuyện bé ngủ ngon', 'Giấc Mơ Bé Nhỏ'], 'Bé tập đếm với xe lửa': ['jyh4lNqT2XA', 'tàu số bob | 1 đến 10', 'Kids Tv Vietnam - nhac thieu nhi hay nhất'],
  '30 mẹo nhà bếp trong 30 giây': ['DhRXl_KxrAk', '10 Mẹo Vặt Bếp Hữu Ích Mà Nhiều Người Làm Sai', 'MẸO'], 'Thử thách một ngày không điện thoại': ['XqooHh0aSUA', 'ONE DAY CHALLENGE: 24H KHÔNG DÙNG ĐIỆN THOẠI', 'hellonhiday'], 'Hậu trường studio 3S': ['Z8f0SGmQ4TE', 'HẬU TRƯỜNG NHÀ GIA TIÊN P1 - Hành Trình Sản Xuất Nhà Gia Tiên', 'Huỳnh Lập Official'], 'Mẹo Excel siêu nhanh': ['ZgzamzTO_po', '10 kỹ năng quan trọng trong Excel nhất định bạn phải biết', 'Gà Excel'], 'Món ăn vặt dưới 20 nghìn': ['H9S6cLbPUYk', 'Top 10 Món Ăn Vặt Học Sinh Mê Tít Không Thể Bỏ Qua!', 'Tâm Cook Official'],
  'Bản tin công nghệ trong tuần': ['oh8RWOvJhyc', 'Tin công nghệ tuần: Galaxy S26 Ultra hút khách, MacBook Neo giá rẻ', 'VTC NEWS'], '5 tin đáng chú ý sáng nay': ['knumRyFSVQ4', '60 Giây Sáng - Ngày 22/12/2026 - HTV Tin Tức Thời Sự Mới Nhất 2026', '60 Giây Official'], 'Điểm tin giáo dục': ['qyBlg2pUaa4', 'Bộ Giáo dục và Đào tạo giảm mạnh điểm cộng IELTS, giải học sinh giỏi, bỏ hẳn từ năm…', 'Báo Nhân Dân'], 'Bản tin thể thao cuối tuần': ['TtQwD3q20V4', 'Điểm tin 24/12: Ronaldo giải cơn khát Saudi Super Cup', 'VTV Thể Thao'], 'Giải thích nhanh: lãi suất là gì': ['fI8B4U3TbSo', 'LÃI SUẤT - YẾU TỐ CỐT LÕI CỦA THỊ TRƯỜNG TÀI CHÍNH', 'Học viện Bò và Gấu'],
  'Livestream ra mắt điện thoại Nova X': ['q0ZC0rXxBFM', 'Trực Tiếp Sự Kiện Ra Mắt Điện Thoại vivo T1 Series Tại Việt Nam', 'vivo Việt Nam'], 'Podcast "Người trẻ khởi nghiệp" số 12': ['VIjos8VdBbY', '20 TUỔI LÀM CEO, LÊN SHARK TANK – HÀNH TRÌNH KHỞI NGHIỆP CỦA MỘT NỮ SINH GEN Z', 'Rising Vietnam'], 'Quay TVC mỹ phẩm Lumi': ['oUkeK_OK-e0', 'Hậu trường quay TVC mỹ phẩm Dr Pepti cùng hoa hậu Bảo Ngọc', 'ColorMedia - Sản xuất Quảng cáo, Phim doanh nghiệp'], 'Livestream bán hàng 12.12': ['JrM68IpRLGw', '10\' đầu Khi Livestream - Làm gì để THU HÚT người XEM', 'Nguyễn Văn Minh - Diễn Giả Nhà Đào Tạo'], 'Ghi hình talkshow cuối tuần': ['2jiOBCJ1Ioo', 'Cuộc hẹn cuối tuần full | Phan Mạnh Quỳnh', 'VTV Giải Trí Official'], 'Quay MV cho ca sĩ trẻ': ['rPxABfeaGHs', '[ BTS HẬU TRƯỜNG ] TOÀN CẢNH 3 NGÀY QUAY MV BẮC BLING (BẮC NINH)', 'Hòa Minzy'],
  'Lồng tiếng series hoạt hình': ['ukW0qlSJewE', 'DORAEMON | CẬN CẢNH LỒNG TIẾNG CHO JAIAN (CHAIEN)', 'LUYỆN GIỌNG NÓI'], 'Thư viện nhạc nền độc quyền': ['XXex0odso8M', 'Nhạc nền làm vlog nhẹ nhàng, Không Bản Quyền!', 'Nhạc Không Bản Quyền'], 'Podcast chuyện nghề': ['Gq2sjxsMTB4', 'Làm đúng nghề không phải lúc nào cũng vui - ThS. Phoenix Ho', 'Vietcetera'], 'Sách nói thiếu nhi': ['owdY1UF6fAk', '[Sách Nói] Những Truyện Hay Viết Cho Thiếu Nhi - Chương 1', 'Fonos - Kho sách nói bản quyền'],
  'Khóa YouTube từ 0 đến 100K sub': ['_MUV2Tg9HEU', 'Làm youtube cho người mới bắt đầu (quy trình 5 bước)', 'Sơn Zim'], 'Khóa dựng video CapCut cơ bản': ['1QXBNUNS3_I', 'Học EDIT CAPCUT PC A-Z', 'Minh Travel'], 'Khóa viết kịch bản video ngắn': ['lA_6OBWtgak', 'Cách Viết Kịch Bản Cho Video Của Bạn', 'Solo Creator'], 'Khóa thiết kế thumbnail chuyên nghiệp': ['d818pvvwBgM', 'Cách tạo hình thu nhỏ Thumbnail Youtube thu hút nhiều lượt xem (chi tiết từng bước)', 'Hồ Mạnh Thắng Official'], 'Khóa livestream bán hàng': ['DwR3bRCkHFg', 'Quy trình livestream bán hàng trên tiktok cho người mới bắt đầu', 'Đàm Văn Tuấn'], 'Khóa AI cho người làm nội dung': ['U2oEJKsPdHo', 'Chia sẻ kinh nghiệm sử dụng AI hiệu quả, đơn giản ai cũng làm được', 'Duy Luân Dễ Thương'] };
const FILM_OF = { gm: ['6Dp3xGBgku8', 'ZU1CfEfCZdQ'], d2: ['ZU1CfEfCZdQ', '6Dp3xGBgku8', 'Cta-aAdLpoQ'], kid: ['AHkMyK14joU', 'u_YqklhIstA', '1-Jpbd9FxV8', 'Cta-aAdLpoQ'], doc: ['LbIvUdoTMhE', 'qm0p4Qd3g7Q', 'KClycgBI4QY'] };
const FILM_ANY = ['MTKHN9CK3m4', 'vL9mJ6BF-_E', '7tMXXFDy-t0', 'YuGQAi_Wd9I', 'uHXl9wvrG70', 'LbIvUdoTMhE'];
/* the topic itself, else the team's kind of video, else one of the company's */
const sample = p => { const any = a => a[W.hashStr(p.id) % a.length], team = (W.TOPICS[p.team] || []).map(x => TOPIC_FILM[x]).filter(Boolean), v = TOPIC_FILM[p.topic] || any(FILM_OF[p.team] || (team.length ? team : FILM_ANY)), own = typeof v === 'string', [id, title, by] = own ? [v, ...FILMS[v]] : v; return { url: 'https://www.youtube.com/watch?v=' + id, title, by, own }; };
/* the pasted video, or an example that says it is one; `foot` = the box to paste another link, only where that is allowed */
const video = (t, p, color, foot) => { const x = t.video ? null : sample(p);
  return `<div class="vid">${screen(x ? x.url : t.video, { color, title: x ? x.title : p.topic, pic: true })}<p class="vnt">${x ? (x.own ? `Video mẫu từ kênh <b>${esc(x.by)}</b> của công ty` : `Video tham khảo từ kênh <b>${esc(x.by)}</b> trên YouTube, không phải do công ty làm`) : 'Video đã gắn. <a href="' + esc(t.video) + '" target="_blank" rel="noopener noreferrer nofollow">Mở ở trang gốc</a>'}</p>${foot || ''}</div>`; };

function gen(t, foot) {
  const p = W.P(t.pid), team = W.TEAM[p.team], r = W.rng(t.out ? t.out.seed : W.hashStr(t.id)), pick = a => a[Math.floor(r() * a.length)], rr = (a, b) => a + r() * (b - a);
  const topic = p.topic, who = W.nm(t.assignee), ver = t.out ? 'v' + (t.out.rev + 1) : 'nháp', col = team.color;
  const prevNote = t.rev && t.comments.length ? `<p class="ok-note">✎ Bản ${ver}: đã chỉnh theo góp ý “${esc([...t.comments].reverse().find(c => c.who === t.reviewer)?.text || '')}”</p>` : '';
  const head = (kind, sub) => `<div class="ok-head"><span class="ok-kind" style="--c:${col}">${kind}</span><h3>${esc(sub)}</h3><p>${esc(team.short)} · ${who} · Bản ${ver}</p></div>${prevNote}`;
  const hooks = [`Bạn có biết ${topic.toLowerCase()} ẩn chứa điều mà 90% người xem chưa từng nghe?`, `Chỉ 15 giây nữa thôi, mọi thứ bạn nghĩ về “${topic}” sẽ thay đổi.`, `Đừng lướt qua! “${topic}” có một chi tiết khiến ai cũng phải xem lại.`, `Câu chuyện “${topic}” bắt đầu từ một đêm không ai ngờ tới…`];
  switch (t.k) {
    case 'plan': { const st = W.stagesOf(p), plan = p.plan || []; let d = p.created;
      return head('Kế hoạch dự án', topic) + `<p><b>Mục tiêu:</b> ${esc(p.goal)}</p>` + table(['#', 'Bước', 'Người thực hiện', 'Người duyệt', 'Hạn'], st.map((s, i) => { d += Math.max(1, Math.ceil(s.h / 6)) * W.DAY; return [i + 1, s.name, W.nm(plan[i] || '—'), W.nm(p.lead), new Date(d).toLocaleDateString('vi-VN')]; }))
        + `<p class="muted">Quy trình: ${esc(W.TPL[p.tpl].name)} · Sau bước cuối trình ${W.nm(p.owner)} nghiệm thu.</p>`; }
    case 'accept': { const res = p.result || { kpi: 100, score: 90, late: 0, reworks: 0 };
      return head('Biên bản nghiệm thu', topic) + kpis([['KPI đạt', res.kpi + '%', res.kpi >= 100 ? 'Vượt mục tiêu' : 'Gần đạt', res.kpi >= 100], ['Điểm dự án', res.score + '/100'], ['Bước trễ hạn', res.late, null], ['Lần sửa', res.reworks]])
        + `<p><b>Kết luận:</b> ${res.kpi >= 100 ? 'Đạt và vượt KPI. Nghiệm thu, khen thưởng nhóm.' : 'Đạt yêu cầu chất lượng, rút kinh nghiệm về tốc độ.'}</p><p><b>Bài học:</b> ${pick(['Chốt brief kỹ giúp giảm số lần sửa.', 'Duyệt nhanh trong 2 giờ giúp dự án về đích sớm.', 'Thumbnail tốt quyết định 40% lượt xem ban đầu.', 'Chia nhỏ việc dựng giúp các Edit làm song song.'])}</p>`; }
    /* ----- YouTube video ----- */
    case 'idea': { const ideas = [0, 1, 2, 3, 4].map(i => [i + 1, esc(hooks[(i + Math.floor(r() * 4)) % 4]), Math.round(rr(62, 96)) + '%']); ideas.sort((a, b) => parseInt(b[2]) - parseInt(a[2]));
      return head('Ý tưởng & hook', topic) + table(['#', 'Hook 15 giây đầu', 'Điểm AI dự đoán'], ideas) + `<p>✅ Chọn ý tưởng <b>#${ideas[0][0]}</b> vì hợp phong cách “${esc(team.genre)}”.</p>`; }
    case 'script': { const secs = ['Mở bài: đặt câu hỏi gây tò mò', 'Bối cảnh & nhân vật chính', 'Diễn biến chính, cao trào', 'Bất ngờ / sự thật ẩn giấu', 'Kết & kêu gọi đăng ký'];
      const words = Math.round(rr(1100, 1600));
      return head('Kịch bản', topic) + `<div class="script"><p><b>[00:00–00:15] HOOK</b><br>${esc(hooks[Math.floor(r() * 4)])}</p>${secs.map((s, i) => `<p><b>[${tc(15 + i * rr(95, 130))}] ${s.toUpperCase()}</b><br>${esc(pick(['Giọng dẫn trầm, nhịp chậm, chèn nhạc nền nhẹ.', 'Cắt nhanh 3 cảnh minh họa, chữ nổi số liệu chính.', 'Lồng tiếng nhân vật, hiệu ứng âm thanh tăng kịch tính.', 'Đặt câu hỏi cho người xem bình luận.']))} Nội dung bám chủ đề “${esc(topic)}”.</p>`).join('')}<p><b>CTA:</b> Đăng ký kênh và bật chuông để không bỏ lỡ tập sau!</p></div>`
        + kpis([['Số chữ', words.toLocaleString('vi-VN')], ['Thời lượng', tc(words / 2.4)], ['Điểm giữ chân dự đoán', Math.round(rr(62, 78)) + '%', 'Mục tiêu 65%', true]]); }
    case 'edit': { let s = 0; const segs = ['Hook', 'Intro logo', 'Phần 1', 'Phần 2', 'Cao trào', 'Kết & CTA'].map(n => { const d = n === 'Hook' ? 15 : n === 'Intro logo' ? 4 : rr(70, 160); const row = [tc(s), n, pick(['B-roll kho', 'Quay mới', 'Minh họa 2D', 'Footage AI']), pick(['Lo-fi nhẹ', 'Cinematic', 'Hồi hộp', 'Sôi động']), pick(['Whoosh', 'Riser', 'Pop chữ', '—'])]; s += d; return row; });
      return head('Bản dựng video', topic) + video(t, p, col, foot) + table(['Timecode', 'Phân đoạn', 'Hình ảnh', 'Nhạc', 'SFX'], segs)
        + kpis([['Thời lượng', tc(s)], ['Độ phân giải', '1920×1080 · 30fps'], ['Phụ đề', 'Tiếng Việt'], ['Tệp', `${p.code}_${ver}.mp4`]]); }
    case 'thumb': return head('Thumbnail', topic) + thumbs(p, col, [0, 1, 2].map(i => `Phương án ${'ABC'[i]} · CTR dự đoán ${(rr(5.2, 9.4)).toFixed(1)}%`));
    case 'seo': { const title = pick([`${topic} | Sự thật bất ngờ`, `${topic} (Ai cũng nên xem)`, `${topic} – Bạn đã biết chưa?`]).slice(0, 70);
      return head('Gói SEO & lịch đăng', topic) + `<p><b>Tiêu đề:</b> ${esc(title)}</p><p><b>Mô tả:</b> ${esc(topic)} – video thuộc chuyên mục ${esc(team.short)} của 3S Media. Xem đến cuối để biết chi tiết thú vị nhất! #3SMedia #${team.id}</p>`
        + `<p><b>Tag:</b> ${[topic, team.short, '3S Media', 'kiến thức', 'xu hướng'].map(x => `<span class="tag">${esc(x)}</span>`).join(' ')}</p>` + table(['Chương', 'Mốc'], [['Mở đầu', '00:00'], ['Phần chính', '01:20'], ['Cao trào', '06:10'], ['Kết', '10:40']])
        + `<p>🕖 Hẹn giờ đăng: <b>${pick(['19:00', '20:00', '11:30'])}</b> ${pick(['Thứ Ba', 'Thứ Năm', 'Thứ Bảy'])} · khung giờ người xem hoạt động cao nhất.</p>`; }
    case 'publish': { const v = Math.round(rr(38e3, 140e3)), ctr = rr(5, 9.5), hrs = Array.from({ length: 12 }, (_, i) => Math.round(v / 12 * (1.6 - i * .09) * rr(.8, 1.2)));
      return head('Báo cáo sau đăng 48 giờ', topic) + kpis([['Lượt xem', fmtN(v), v >= 5e4 ? 'Đạt KPI 50K' : 'Dưới KPI', v >= 5e4], ['CTR', ctr.toFixed(1) + '%', ctr >= 6 ? '≥ 6%' : '< 6%', ctr >= 6], ['Giữ chân', Math.round(rr(48, 70)) + '%'], ['Đăng ký mới', '+' + fmtN(v * rr(.006, .015))], ['Thích', fmtN(v * rr(.03, .06))], ['Bình luận', fmtN(v * rr(.002, .006))]])
        + `<p class="muted">Lượt xem theo từng 4 giờ</p>` + bars(hrs, col); }
    /* ----- ads ----- */
    case 'insight': return head('Insight & thông điệp', topic) + `<p><b>Insight:</b> ${pick(['Khách hàng trẻ muốn trải nghiệm nhanh, đẹp, đáng chia sẻ.', 'Người mua ngại thử sản phẩm mới nếu chưa có đánh giá thật.', 'Dịp lễ ai cũng tìm món quà vừa túi tiền mà vẫn tinh tế.'])}</p><p><b>Big idea:</b> “${esc(pick(['Chạm là mê', 'Vui trọn từng khoảnh khắc', 'Chọn xanh, sống khỏe']))}”</p><p><b>Thông điệp chính:</b> ${esc(topic)} – ưu đãi rõ ràng, hình ảnh tươi sáng, kêu gọi mua ngay.</p>` + table(['Nhóm khách', 'Độ tuổi', 'Kênh chính'], [['Sinh viên', '18–24', 'TikTok'], ['Nhân viên văn phòng', '24–35', 'Facebook, Instagram'], ['Gia đình trẻ', '28–40', 'YouTube, Zalo']]);
    case 'kv': return head('Key visual & TVC', topic) + thumbs(p, col, ['Key visual chính', 'Banner 1200×628'], 0, 3) + table(['Cảnh', 'Thời lượng', 'Mô tả'], [['1', '0–3s', 'Logo + sản phẩm nổi bật'], ['2', '3–10s', 'Khách hàng dùng sản phẩm'], ['3', '10–15s', 'Ưu đãi + kêu gọi hành động']]);
    case 'media': { const b = Math.round(rr(80, 260)) * 1e6, ch = [['Facebook & Instagram', .38], ['TikTok', .32], ['Google Search', .18], ['YouTube', .12]];
      return head('Media plan & ngân sách', topic) + table(['Kênh', 'Ngân sách', 'Mục tiêu', 'KPI'], ch.map(([n, k]) => [n, vnd(b * k), pick(['Chuyển đổi', 'Tiếp cận', 'Lượt xem']), pick(['CPC < 2.500đ', 'CPM < 35.000đ', 'CPV < 300đ'])])) + kpis([['Tổng ngân sách', vnd(b)], ['Thời gian', Math.round(rr(14, 30)) + ' ngày']]); }
    case 'run': return head('Nhật ký tối ưu quảng cáo', topic) + table(['Ngày', 'Điều chỉnh', 'Kết quả'], [['N1', 'Chạy 6 mẫu quảng cáo A/B', 'CTR 1,4%'], ['N3', 'Tắt 3 mẫu kém, tăng ngân sách mẫu tốt', 'CPC giảm 22%'], ['N6', 'Thêm tệp khách tương tự', 'Chuyển đổi +35%'], ['N10', 'Chạy lại nhóm đã xem 75% video', 'ROAS 3,6']]);
    case 'adsreport': { const sp = rr(80, 250) * 1e6, roas = rr(2.6, 5.2);
      return head('Báo cáo hiệu quả chiến dịch', topic) + kpis([['Chi tiêu', vnd(sp)], ['Hiển thị', fmtN(sp / 28)], ['Nhấp chuột', fmtN(sp / 2100)], ['CPC', vnd(rr(1500, 2700)), null], ['Đơn hàng', fmtN(sp / rr(90e3, 160e3))], ['ROAS', roas.toFixed(1), roas >= 3 ? 'Đạt ≥ 3' : 'Chưa đạt', roas >= 3]]) + bars(Array.from({ length: 14 }, () => rr(20, 100)), col); }
    /* ----- studio ----- */
    case 'storyboard': return head('Kịch bản phân cảnh', topic) + table(['Cảnh', 'Góc máy', 'Nội dung', 'Thời lượng'], ['Mở màn', 'Giới thiệu khách mời', 'Phần chính', 'Tương tác khán giả', 'Kết thúc'].map((x, i) => [i + 1, pick(['Toàn cảnh', 'Trung cảnh', 'Cận cảnh', 'Flycam']), x, Math.round(rr(3, 25)) + ' phút']));
    case 'shoot': return head('Kế hoạch ghi hình', topic) + table(['Hạng mục', 'Chi tiết'], [['Máy quay', '3 máy cinema 4K + 1 flycam'], ['Ánh sáng', 'Key light, fill light, đèn nền RGB'], ['Âm thanh', '4 mic cài áo, 1 mic phòng thu'], ['Nhân sự', '6 người · ' + who + ' phụ trách'], ['Lịch', 'Set up 7:00 · Ghi hình 8:30–17:00']]);
    case 'stream': { const pk = Math.round(rr(3500, 12000));
      return head('Nhật ký buổi livestream', topic) + kpis([['Người xem đỉnh', fmtN(pk), pk >= 5000 ? 'Đạt 5K' : 'Dưới 5K', pk >= 5000], ['Thời lượng', tc(rr(90, 180) * 60).replace(':', 'h') + 'p'], ['Bình luận', fmtN(pk * rr(2, 5))], ['Gián đoạn', '0 lần', 'Ổn định', true]]) + bars(Array.from({ length: 12 }, (_, i) => Math.sin(i / 3) * 40 + 60 + r() * 20), col); }
    case 'post': return head('Hậu kỳ & highlight', topic) + video(t, p, col, foot) + thumbs(p, col, [0, 1, 2].map(i => 'Highlight ' + (i + 1) + ' · ' + tc(rr(30, 90))), 1);
    case 'livereport': return head('Báo cáo buổi live', topic) + kpis([['Tổng lượt xem', fmtN(rr(4e4, 2e5))], ['Đơn hàng', fmtN(rr(200, 1800))], ['Doanh thu', vnd(rr(80, 900) * 1e6)], ['Đánh giá', rr(4.5, 4.9).toFixed(1) + '/5']]);
    /* ----- tech ----- */
    case 'req': return head('Phân tích yêu cầu', topic) + table(['Mã', 'Câu chuyện người dùng', 'Ưu tiên'], [['US-1', 'Là Biên tập, tôi muốn ' + topic.toLowerCase() + ' để tiết kiệm thời gian', 'Cao'], ['US-2', 'Là Trưởng nhóm, tôi muốn xem báo cáo tiến độ', 'Trung bình'], ['US-3', 'Là Giám đốc, tôi muốn số liệu hằng tuần', 'Trung bình']]);
    case 'design': return head('Thiết kế giải pháp', topic) + `<ul class="ok-list"><li>Giao diện web nội bộ, đăng nhập bằng tài khoản công ty</li><li>Dịch vụ AI Claude xử lý ngôn ngữ tiếng Việt</li><li>Lưu dữ liệu trên Cloudflare D1, sao lưu hằng ngày</li><li>Webhook báo kết quả về Zalo nhóm</li></ul>` + table(['Thành phần', 'Công nghệ'], [['Frontend', 'HTML + JS'], ['API', 'Cloudflare Workers'], ['AI', 'Claude API'], ['Thông báo', 'Zalo Bot']]);
    case 'code': return head('Pull request', topic) + `<pre class="code">feat: ${esc(topic.toLowerCase())}\n\n+ ${Math.round(rr(320, 1400))} dòng   − ${Math.round(rr(20, 220))} dòng   ${Math.round(rr(6, 24))} tệp\n\n✓ build    ✓ lint    ✓ ${Math.round(rr(30, 90))} unit test</pre>`;
    case 'test': { const n = Math.round(rr(40, 90)), f = Math.round(rr(0, 4));
      return head('Báo cáo kiểm thử', topic) + kpis([['Ca kiểm thử', n], ['Đạt', n - f, null], ['Lỗi', f, f ? 'Đã ghi nhận' : 'Không lỗi', !f], ['Bao phủ', Math.round(rr(72, 94)) + '%']]); }
    case 'release': return head('Phát hành & đo lường', topic) + kpis([['Người dùng nội bộ', Math.round(rr(30, 116))], ['Thời gian tiết kiệm', Math.round(rr(18, 42)) + '%', 'Mục tiêu 20%', true], ['Lỗi sau phát hành', 0, 'Ổn định', true]]);
    /* ----- academy ----- */
    case 'outline': return head('Đề cương khóa học', topic) + table(['Chương', 'Nội dung', 'Số bài'], ['Nền tảng', 'Công cụ & quy trình', 'Thực hành dự án', 'Tối ưu & kiếm tiền'].map((x, i) => ['Chương ' + (i + 1), x, Math.round(rr(4, 9))]));
    case 'lessons': return head('Bộ bài giảng', topic) + `<ul class="ok-list">${Array.from({ length: 6 }, (_, i) => `<li>Bài ${i + 1}: ${pick(['Tư duy nội dung', 'Viết hook', 'Dựng cơ bản', 'Màu & âm thanh', 'Thumbnail', 'Phân tích số liệu', 'Bài tập thực hành'])} · slide + bài tập</li>`).join('')}</ul>`;
    case 'record': return head('Video bài học', topic) + video(t, p, col, foot) + kpis([['Số bài', Math.round(rr(18, 32))], ['Tổng thời lượng', Math.round(rr(6, 14)) + ' giờ'], ['Định dạng', '1080p + phụ đề']]);
    case 'landing': return head('Trang tuyển sinh', topic) + `<div class="landing" style="--c:${col}"><h4>${esc(topic)}</h4><p>Học từ chuyên gia 3S Academy · Chứng chỉ sau khóa</p><button>Đăng ký ngay – ưu đãi 30%</button></div>`;
    case 'enroll': { const n = Math.round(rr(110, 260));
      return head('Báo cáo tuyển sinh', topic) + kpis([['Học viên', n, n >= 150 ? 'Đạt 150' : 'Dưới 150', n >= 150], ['Tỉ lệ chuyển đổi', rr(18, 34).toFixed(1) + '%'], ['Doanh thu', vnd(n * rr(1.2, 2.5) * 1e6)], ['Hài lòng', Math.round(rr(90, 98)) + '%']]); }
    /* ----- HR ----- */
    case 'jd': return head('Mô tả vị trí', topic) + `<ul class="ok-list"><li><b>Nhiệm vụ:</b> thực hiện công việc chuyên môn theo quy trình của 3S Group</li><li><b>Yêu cầu:</b> 1+ năm kinh nghiệm, chủ động, làm việc nhóm tốt</li><li><b>Quyền lợi:</b> lương cạnh tranh, thưởng dự án, đào tạo tại 3S Academy</li></ul>`;
    case 'source': { const cv = Math.round(rr(60, 220));
      return head('Phễu tuyển dụng', topic) + table(['Bước', 'Số lượng'], [['CV nhận', cv], ['Qua lọc', Math.round(cv * .35)], ['Mời phỏng vấn', Math.round(cv * .15)]]) + bars([cv, cv * .35, cv * .15, cv * .06], col); }
    case 'interview': return head('Kết quả phỏng vấn', topic) + table(['Ứng viên', 'Chuyên môn', 'Thái độ', 'Kết quả'], ['Ứng viên A', 'Ứng viên B', 'Ứng viên C', 'Ứng viên D'].map(x => [x, Math.round(rr(6, 10)) + '/10', Math.round(rr(7, 10)) + '/10', r() < .6 ? '✅ Đạt' : '— Dự phòng']));
    case 'budget': return head('Ngân sách lương', topic) + table(['Hạng mục', 'Chi phí/tháng'], [['Lương cơ bản', vnd(rr(12, 25) * 1e6)], ['Bảo hiểm', vnd(rr(2, 4) * 1e6)], ['Thiết bị', vnd(rr(1, 3) * 1e6)]]);
    case 'onboard': return head('Onboarding', topic) + `<ul class="ok-list"><li>✅ Cấp tài khoản & thiết bị</li><li>✅ Giới thiệu văn hóa 3S Group</li><li>✅ Ghép người hướng dẫn</li><li>✅ Kế hoạch 30-60-90 ngày</li></ul>`;
    /* ----- department projects (CSKH, Kinh doanh, Tài chính, Pháp chế…) ----- */
    case 'brief': { const f = DEPT[p.team] || DEPT.cs, a = f.find;
      return head('Khảo sát & đề xuất', topic) + `<p><b>Hiện trạng:</b> ${esc(pick(a))}</p>` + table(['Phương án', 'Nội dung', 'Công sức', 'Đánh giá'], f.opt.map((o, i) => ['PA ' + (i + 1), esc(o), Math.round(rr(2, 9)) + ' ngày công', i ? pick(['Khả thi', 'Tốn thời gian', 'Để giai đoạn 2']) : '✅ Đề xuất chọn']))
        + `<p><b>Mục tiêu:</b> ${esc(p.goal)}. Phạm vi: ${esc(team.genre)}.</p>`; }
    case 'make': { const f = DEPT[p.team] || DEPT.cs;
      return head('Kết quả triển khai', topic) + table(['Hạng mục', 'Phụ trách', 'Tiến độ'], f.out.map((o, i) => [esc(o), W.nm(i % 2 ? t.assignee : (W.members(p.team)[(i * 3 + 1) % W.members(p.team).length] || {}).id), '100% ✅'])) + `<p>Tài liệu bàn giao: <b>${p.code}_${ver}</b> gồm ${f.out.length} hạng mục, gửi kèm bước kiểm tra.</p>`; }
    case 'check': { const n = Math.round(rr(14, 30)), f = Math.round(rr(0, 3));
      return head('Biên bản kiểm tra', topic) + kpis([['Tiêu chí kiểm tra', n], ['Đạt ngay', n - f], ['Phải chỉnh', f, f ? 'Đã xử lý xong' : 'Không có lỗi', true]]) + `<ul class="ok-list">${(DEPT[p.team] || DEPT.cs).chk.map(c => `<li>✅ ${esc(c)}</li>`).join('')}</ul>`; }
    case 'wrap': { const f = DEPT[p.team] || DEPT.cs, v = f.kpi.map(([l, a, b, u, low]) => { const x = rr(a, b), y = Math.min(u === '%' ? 97 : u === '/5' ? 4.9 : 1e12, x * (low ? rr(.62, .88) : rr(1.08, 1.35))); return [l, fnum(x) + u, fnum(y) + u, (y > x ? '+' : '') + Math.round((y / x - 1) * 100) + '%']; });
      return head('Báo cáo kết quả', topic) + table(['Chỉ số', 'Trước', 'Sau', 'Thay đổi'], v) + `<p><b>Kiến nghị:</b> ${esc(pick(f.next))}</p><p class="muted">Số liệu mô phỏng, dùng để minh hoạ quy trình.</p>`; }
  }
  return head('Thành phẩm', topic) + '<p>Đã hoàn thành.</p>';
}

/* thumbnails / key visuals painted on canvas */
function paintThumbs(root) {
  root.querySelectorAll('canvas.thumb').forEach(cv => {
    if (cv.dataset.done) return; cv.dataset.done = 1;
    if (cv.dataset.img) { const im = new Image(); im.onload = () => drawThumb(cv, im); im.onerror = () => drawThumb(cv, null); im.src = cv.dataset.img; } else drawThumb(cv, null);
  });
}
function drawThumb(cv, im) {
  const x = cv.getContext('2d'), W_ = cv.width, H = cv.height, c = cv.dataset.c, v = +cv.dataset.v, t = cv.dataset.t, small = !!cv.dataset.s, top = small ? 110 : 66; /* small = a card of the library: only the title, below the label of the card */
  if (im) {
    /* the picture in full; a picture used a second time is brought closer, its subject (right of the middle) kept in view. Then a dark wash on the left for the title */
    const n = +cv.dataset.z || 0, z = 1 + n * .22, s = Math.max(W_ / im.width, H / im.height) * z, w = im.width * s, h = im.height * s, ox = (W_ - w) * (n ? .8 : .5), oy = (H - h) * .5;
    x.drawImage(im, ox, oy, w, h);
    const g = x.createLinearGradient(0, 0, W_, 0); g.addColorStop(0, 'rgba(8,10,20,.74)'); g.addColorStop(.45, 'rgba(8,10,20,.4)'); g.addColorStop(.86, 'rgba(8,10,20,0)'); x.fillStyle = g; x.fillRect(0, 0, W_, H);
    const g2 = x.createLinearGradient(0, H * .55, 0, H); g2.addColorStop(0, 'rgba(0,0,0,0)'); g2.addColorStop(1, c + 'aa'); x.fillStyle = g2; x.fillRect(0, H * .55, W_, H * .45);
    x.fillStyle = c; x.fillRect(0, 0, 10, H);
  } else {
    const g = x.createLinearGradient(0, 0, W_, H); g.addColorStop(0, v % 2 ? '#0f172a' : c); g.addColorStop(1, v % 2 ? c : '#111827'); x.fillStyle = g; x.fillRect(0, 0, W_, H);
    for (let i = 0; i < 26; i++) { x.fillStyle = `rgba(255,255,255,${.03 + (i % 5) * .012})`; x.beginPath(); x.arc((i * 97 + v * 53) % W_, (i * 61 + v * 31) % H, 8 + (i * 7) % 40, 0, 7); x.fill(); }
  }
  const words = t.toUpperCase().split(' '), lines = []; let l = ''; words.forEach(w => { if ((l + ' ' + w).trim().length > 14) { lines.push(l.trim()); l = w; } else l += ' ' + w; }); lines.push(l.trim());
  x.textBaseline = 'top'; x.font = '900 46px "Be Vietnam Pro",sans-serif'; x.lineJoin = 'round'; lines.slice(0, 3).forEach((s, i) => { x.lineWidth = 10; x.strokeStyle = '#000'; x.strokeText(s, 30, top + i * 56); x.fillStyle = i === 1 ? '#FE9E1D' : '#fff'; x.fillText(s, 30, top + i * 56); });
  if (small) return;
  x.fillStyle = '#FE9E1D'; x.fillRect(30, H - 62, 150, 36); x.fillStyle = '#111'; x.font = '800 20px sans-serif'; x.fillText(v >= 3 ? 'ƯU ĐÃI 30%' : '3S MEDIA', 42, H - 55);
  if (v < 3) { x.fillStyle = 'rgba(0,0,0,.8)'; x.fillRect(W_ - 84, H - 44, 66, 28); x.fillStyle = '#fff'; x.font = '700 17px sans-serif'; x.fillText(['12:48', '09:31', '15:06'][v % 3], W_ - 76, H - 39); }
}
G.W3SGen = { gen, screen, paintThumbs, fmtN, cover, teamCover, coverCredit, picCredits, picSet };
})(window);
