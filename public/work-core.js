/* 3S Work core: org chart, workflow templates, task engine.
   Runs in the browser (du-an.html, index.html) and on the server (worker/worker.mjs).
   Local mode keeps state in localStorage under KEY; shared mode gets it from /api/work. */
(function (G) {
'use strict';
const KEY = '3s-work-v1', HOUR = 36e5, DAY = 864e5;
const rng = seed => { let a = seed >>> 0 || 1; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
const hashStr = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
let R = Math.random;
const rnd = (a, b) => a + R() * (b - a), pick = a => a[Math.floor(R() * a.length)];

/* ---------------- org chart (same people as the 3D office) ---------------- */
const TEAMS = [
  { id: 'th', name: 'Nội dung tổng hợp', short: 'Tổng hợp', color: '#40C5CC', co: '3S Media', fl: 10, tpl: 'video', genre: 'tin tức, tổng hợp, top list, kiến thức' },
  { id: 'gm', name: 'Gaming', short: 'Gaming', color: '#FF4C2B', co: '3S Media', fl: 10, tpl: 'video', genre: 'game, review, gameplay, tin game' },
  { id: 'd2', name: '2D', short: '2D', color: '#1E9AA3', co: '3S Media', fl: 9, tpl: 'video', genre: 'hoạt hình 2D, kể chuyện bằng hình vẽ' },
  { id: 'kd', name: 'Chuyện kinh dị', short: 'Kinh dị', color: '#C2341C', co: '3S Media', fl: 9, tpl: 'video', genre: 'truyện kinh dị, giọng kể u ám' },
  { id: 'nt', name: 'Chuyện ngôn tình', short: 'Ngôn tình', color: '#FF6F7D', co: '3S Media', fl: 8, tpl: 'video', genre: 'truyện ngôn tình, cảm xúc, giọng kể nhẹ nhàng' },
  { id: 'ads', name: '3S Ads · Quảng cáo', short: '3S Ads', color: '#D946EF', co: '3S Ads', fl: 12, tpl: 'ads', genre: 'quảng cáo, thương hiệu, TVC' },
  { id: 'std', name: '3S Studio · Quay & Livestream', short: '3S Studio', color: '#8B5CF6', co: '3S Studio', fl: 14, tpl: 'live', genre: 'quay phim, livestream, podcast' },
  { id: 'tec', name: '3S Tech · Công nghệ & AI', short: '3S Tech', color: '#3B82F6', co: '3S Tech', fl: 14, tpl: 'software', genre: 'AI, phần mềm nội bộ, dữ liệu' },
  { id: 'acd', name: '3S Academy · Đào tạo', short: '3S Academy', color: '#10B981', co: '3S Academy', fl: 12, tpl: 'course', genre: 'đào tạo sáng tạo nội dung' },
  { id: 'hc', name: 'Hành chính nhân sự', short: 'HCNS', color: '#4AD03D', co: '3S Group', fl: 4, tpl: 'hr', genre: 'tuyển dụng, chấm công, chính sách' }];
/* v18: departments that fill the rest of 3S Tower. n = head count (13 or 10), t = [lead, bt, edit, qtk] titles, d = duties in the same order */
const XTEAMS = [
  { id: 'cs', name: 'Chăm sóc khách hàng', short: 'CSKH', color: '#22B8CF', co: '3S Group', fl: 2, n: 13, tpl: 'task', genre: 'hỗ trợ khách hàng, tổng đài, phản hồi mạng xã hội', t: ['Trưởng phòng CSKH','Chuyên viên tư vấn','Chuyên viên xử lý khiếu nại','Phân tích trải nghiệm'], tp: ['Kịch bản trả lời khách hàng dịp Tết','Giảm thời gian phản hồi xuống 5 phút','Khảo sát hài lòng quý 4','Bộ câu hỏi thường gặp mới'] },
  { id: 'sal', name: 'Kinh doanh', short: 'Kinh doanh', color: '#F59F00', co: '3S Group', fl: 3, n: 13, tpl: 'task', genre: 'bán hàng doanh nghiệp, hợp đồng, báo giá', t: ['Trưởng phòng Kinh doanh','Chuyên viên kinh doanh','Thiết kế hồ sơ thầu','Quản lý khách hàng'], tp: ['Hồ sơ thầu gói truyền thông 2027','Gói dịch vụ trọn năm cho chuỗi bán lẻ','Chăm sóc 20 khách hàng lớn','Bảng giá dịch vụ mới'] },
  { id: 'mkt', name: 'Marketing', short: 'Marketing', color: '#F06595', co: '3S Group', fl: 3, n: 13, tpl: 'ads', genre: 'marketing thương hiệu 3S, chiến dịch đa kênh', t: ['Trưởng phòng Marketing','Chuyên viên nội dung','Thiết kế đồ họa','Digital Marketing'], tp: ['Chiến dịch thương hiệu 3S mùa xuân','Ra mắt website mới của tập đoàn','Chuỗi bài giới thiệu 5 công ty','Email chăm sóc khách hàng cũ'] },
  { id: 'doc', name: 'Phim tài liệu', short: 'Tài liệu', color: '#2F9E8F', co: '3S Media', fl: 5, n: 13, tpl: 'video', genre: 'phim tài liệu, phóng sự, lịch sử, văn hoá', t: ['Trưởng nhóm','Biên tập','Edit','Quản trị kênh'], tp: ['Làng nghề trăm năm bên sông','Hành trình hạt cà phê Việt','Những người giữ rừng','Phố cổ qua bốn mùa','Nghề lặn biển đêm'] },
  { id: 'kid', name: 'Nội dung thiếu nhi', short: 'Thiếu nhi', color: '#FAB005', co: '3S Media', fl: 5, n: 13, tpl: 'video', genre: 'nội dung thiếu nhi, bài học vui, nhạc thiếu nhi', t: ['Trưởng nhóm','Biên tập','Edit','Quản trị kênh'], tp: ['Bé học màu sắc cùng gấu Bông','10 bài hát vui cho bé','Thí nghiệm khoa học tại nhà','Kể chuyện trước giờ ngủ','Bé tập đếm với xe lửa'] },
  { id: 'sho', name: 'Shorts & TikTok', short: 'Shorts', color: '#E64980', co: '3S Media', fl: 6, n: 13, tpl: 'video', genre: 'video ngắn, xu hướng, TikTok, Shorts, Reels', t: ['Trưởng nhóm','Biên tập','Edit','Quản trị kênh'], tp: ['30 mẹo nhà bếp trong 30 giây','Thử thách một ngày không điện thoại','Hậu trường studio 3S','Mẹo Excel siêu nhanh','Món ăn vặt dưới 20 nghìn'] },
  { id: 'nws', name: 'Tin tức nhanh', short: 'Tin nhanh', color: '#339AF0', co: '3S Media', fl: 6, n: 13, tpl: 'video', genre: 'bản tin nhanh, thời sự công nghệ, đời sống', t: ['Trưởng nhóm','Biên tập','Edit','Quản trị kênh'], tp: ['Bản tin công nghệ trong tuần','5 tin đáng chú ý sáng nay','Điểm tin giáo dục','Bản tin thể thao cuối tuần','Giải thích nhanh: lãi suất là gì'] },
  { id: 'evt', name: 'Tổ chức sự kiện', short: 'Sự kiện', color: '#FF922B', co: '3S Studio', fl: 7, n: 10, tpl: 'task', genre: 'sự kiện, hội nghị, ra mắt sản phẩm', t: ['Trưởng phòng Sự kiện','Lên ý tưởng chương trình','Thiết kế sân khấu','Điều phối sự kiện'], tp: ['Tiệc tất niên 3S Group','Hội nghị khách hàng đầu năm','Lễ ra mắt kênh mới','Ngày hội tuyển dụng'] },
  { id: 'brd', name: 'Thương hiệu & Thiết kế', short: 'Thiết kế', color: '#BE4BDB', co: '3S Ads', fl: 11, n: 10, tpl: 'task', genre: 'nhận diện thương hiệu, thiết kế, bao bì', t: ['Giám đốc sáng tạo','Chiến lược thương hiệu','Thiết kế nhận diện','Kiểm soát chất lượng'], tp: ['Bộ nhận diện cho chuỗi trà Sen Việt','Thiết kế lịch Tết 2027','Bao bì sản phẩm hạt dinh dưỡng','Cẩm nang thương hiệu 3S'] },
  { id: 'kol', name: 'Đối tác & KOL', short: 'KOL', color: '#F76707', co: '3S Ads', fl: 11, n: 10, tpl: 'ads', genre: 'hợp tác KOL, nhà sáng tạo, đối tác', t: ['Trưởng phòng Đối tác','Chuyên viên booking','Sản xuất nội dung KOL','Phân tích hiệu quả'], tp: ['Mạng lưới 50 nhà sáng tạo','Chiến dịch KOL cho mỹ phẩm','Hợp tác kênh du lịch','Chương trình đại sứ 3S'] },
  { id: 'snd', name: 'Âm thanh & Thu âm', short: 'Âm thanh', color: '#7950F2', co: '3S Studio', fl: 13, n: 10, tpl: 'live', genre: 'thu âm, lồng tiếng, nhạc nền, podcast', t: ['Trưởng phòng Âm thanh','Đạo diễn lồng tiếng','Kỹ sư thu âm','Kỹ thuật hậu kỳ'], tp: ['Lồng tiếng series hoạt hình','Thư viện nhạc nền độc quyền','Podcast chuyện nghề','Sách nói thiếu nhi'] },
  { id: 'dat', name: 'Dữ liệu & Phân tích', short: 'Dữ liệu', color: '#1C7ED6', co: '3S Tech', fl: 15, n: 10, tpl: 'software', genre: 'kho dữ liệu, báo cáo, mô hình dự báo', t: ['Trưởng phòng Dữ liệu','Kỹ sư học máy','Kỹ sư dữ liệu','Phân tích nghiệp vụ'], tp: ['Kho dữ liệu hợp nhất','Dự báo lượt xem 30 ngày','Báo cáo doanh thu tự động','Phân nhóm khán giả'] },
  { id: 'ops', name: 'Hạ tầng & Bảo mật', short: 'Hạ tầng', color: '#495FAF', co: '3S Tech', fl: 15, n: 10, tpl: 'software', genre: 'máy chủ, mạng, bảo mật, sao lưu', t: ['Trưởng phòng Hạ tầng','Kiến trúc sư hệ thống','Kỹ sư vận hành','Chuyên viên bảo mật'], tp: ['Sao lưu dữ liệu hằng ngày','Nâng cấp mạng nội bộ','Diễn tập ứng phó sự cố','Đăng nhập hai lớp toàn công ty'] },
  { id: 'fin', name: 'Tài chính - Kế toán', short: 'Tài chính', color: '#37B24D', co: '3S Group', fl: 18, n: 13, tpl: 'task', genre: 'ngân sách, kế toán hợp nhất, dòng tiền', t: ['Giám đốc Tài chính','Chuyên viên tài chính','Kế toán tổng hợp','Kiểm soát nội bộ'], tp: ['Quyết toán năm 2026','Ngân sách tập đoàn quý 1','Rà soát chi phí sản xuất','Quy trình thanh toán mới'] },
  { id: 'leg', name: 'Pháp chế & Bản quyền', short: 'Pháp chế', color: '#868E96', co: '3S Group', fl: 19, n: 10, tpl: 'task', genre: 'hợp đồng, bản quyền, tuân thủ', t: ['Trưởng phòng Pháp chế','Chuyên viên hợp đồng','Chuyên viên bản quyền','Chuyên viên tuân thủ'], tp: ['Mẫu hợp đồng nhà sáng tạo','Rà soát bản quyền nhạc nền','Đăng ký nhãn hiệu 3S','Hướng dẫn bảo vệ dữ liệu cá nhân'] },
  { id: 'str', name: 'Chiến lược & Đầu tư', short: 'Chiến lược', color: '#C2A24A', co: '3S Group', fl: 20, n: 10, tpl: 'task', genre: 'kế hoạch tập đoàn, nghiên cứu thị trường, đầu tư', t: ['Giám đốc Chiến lược','Chuyên viên chiến lược','Nghiên cứu thị trường','Phân tích đầu tư'], tp: ['Kế hoạch phát triển 2027','Nghiên cứu thị trường video ngắn','Đánh giá cơ hội đầu tư studio mới','Bản đồ đối thủ cạnh tranh'] }
];
TEAMS.push(...XTEAMS);
/* 8 middle names x 23 given names: every pair is used once, so all 184 new names are different */
const X_MID = ['Minh','Ngọc','Hoàng','Thu','Quang','Bảo','Thanh','Hải'], X_GIV = ['An','Bình','Chi','Dương','Giang','Hân','Huy','Khánh','Lâm','Linh','Long','Mai','Nam','Nhung','Phong','Quyên','Sơn','Thảo','Trang','Trung','Tùng','Vy','Yên'];
const TEAM = Object.fromEntries(TEAMS.map(t => [t.id, t]));
const NAMES = {
  th: ['Hùng','Lan','Khoa','Vy','Minh','Tú','Hải','Nga','Kiên','Phương','Đạt','Hoàng','Xuân'], gm: ['Tuấn','Hà','Long','Phong','Khánh','Đức','Vinh','Huy','Trâm','Bách','Mai Anh','Kiệt','Hồng'],
  d2: ['Ngọc','Trang','Duy','My','Thư','Quỳnh','Hiếu','Tâm','Uyên','Thịnh','Diệu','Lực','Thanh Hà'], kd: ['Quân','Thảo','Bảo','Nhi','Sang','Lộc','Thắng','Như','Kha','Dũng','Ly','Tài','Hiền'],
  nt: ['Linh','Hương','Nam','Yến','Ánh','Giang','Phúc','Trinh','Hoa','Khôi','Thục','Gia Bảo','Thơ'],
  ads: ['Thanh','Diệp','Khải','Vân','Lâm','Cúc','Toàn','Minh Thư','Quốc','Ngân'], std: ['Đông','Hằng','Tín','Mỹ','Sơn','Loan','Phát','Thiện','Bích','Tuệ'],
  tec: ['Nhân','Thùy','Trí','Kim','Việt','Hân','Định','Khoa Nam','Lam','Hưng'], acd: ['Hòa','Diễm','Khang','Thoa','Nghĩa','Vi','Tường','Phượng','Đăng','Chi'] };
const MEDIA_ROLES = ['lead','bt','edit','qtk','bt','edit','edit','edit','qtk','bt','edit','edit','qtk'], SUB_ROLES = ['lead','bt','bt','edit','edit','qtk','qtk','bt','edit','qtk'];
const RT = { lead: 'Trưởng nhóm', bt: 'Biên tập', edit: 'Edit', qtk: 'Quản trị kênh' };
const SUBT = { ads: ['Giám đốc 3S Ads','Copywriter','Designer','Media Buyer'], std: ['Giám đốc 3S Studio','Đạo diễn','Quay phim','Kỹ thuật livestream'],
  tec: ['Giám đốc công nghệ (CTO)','Kỹ sư AI','Lập trình viên','Phân tích dữ liệu'], acd: ['Giám đốc 3S Academy','Giảng viên','Thiết kế học liệu','Tư vấn tuyển sinh'] };
{ let q = 0; XTEAMS.forEach(t => { NAMES[t.id] = Array.from({ length: t.n }, () => X_MID[q % 8] + ' ' + X_GIV[q++ % 23]); SUBT[t.id] = t.t; }); }
const PEOPLE = [], PERSON = {};
const mk = (id, name, role, title, team, boss) => { const p = { id, name, role, title, team, boss }; PEOPLE.push(p); PERSON[id] = p; return p; };
mk('ct', 'Minh Khôi', 'ct', 'Chủ tịch Tập đoàn', null, null);
mk('gd', 'Gia Huy', 'gd', 'Giám đốc 3S Media', null, 'ct');
TEAMS.forEach(t => {
  if (t.id === 'hc') {
    [['Hạnh','lead','Trưởng phòng HCNS'],['Mai','kt','Kế toán'],['Thu','kt','Kế toán'],['Châu','hr','HR'],['Đạt','sk','Nội dung sự kiện'],['Bình','hcl','Hành chính'],['Oanh','kt','Kế toán'],['Lợi','hr','HR'],['Xuyến','hcl','Hành chính']]
      .forEach(([n, r, ti], i) => mk('hc-' + i, n, r, ti, 'hc', i ? 'hc-0' : 'gd'));
  } else {
    const sub = !!SUBT[t.id], media = t.co === '3S Media', roles = t.n ? (t.n === 13 ? MEDIA_ROLES : SUB_ROLES) : sub ? SUB_ROLES : MEDIA_ROLES;
    roles.forEach((r, i) => { const ti = sub ? SUBT[t.id][['lead','bt','edit','qtk'].indexOf(r)] : RT[r]; mk(t.id + '-' + i, NAMES[t.id][i], r, ti, t.id, i ? t.id + '-0' : (media ? 'gd' : 'ct')); });
  }
  t.lead = t.id + '-0'; t.owner = t.co !== '3S Media' || t.id === 'hc' ? 'ct' : 'gd';
});
/* names and titles the company edited itself live in S.names = { id: [name, title] } (only the ones that differ) */
const BASE = Object.fromEntries(PEOPLE.map(p => [p.id, [p.name, p.title]]));
const cleanText = (v, n) => String(v ?? '').normalize('NFC').replace(/[<>&"`\\\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202e]/g, ' ').replace(/'/g, '’').replace(/\s+/g, ' ').trim().slice(0, n).trim();
let namesSig = '{}', namesVer = 0;
function applyNames(o) { const sig = JSON.stringify(o || {}); if (sig === namesSig) return false; namesSig = sig; namesVer++;
  PEOPLE.forEach(p => { const b = BASE[p.id], x = (o && Array.isArray(o[p.id]) && o[p.id]) || []; p.name = cleanText(x[0], 40) || b[0]; p.title = cleanText(x[1], 60) || b[1]; }); return true; }
function setPeople(list) { const m = { ...(S.names || {}) };
  list.slice(0, 60).forEach(([id, n, t]) => { const b = BASE[id]; if (!b) return; const nn = cleanText(n, 40) || b[0], tt = cleanText(t, 60) || b[1]; if (nn === b[0] && tt === b[1]) delete m[id]; else m[id] = [nn, tt]; });
  S.names = m; applyNames(m); }
const canPeople = who => ['ct', 'gd', 'hc-0'].includes(who);
const members = (team, role) => PEOPLE.filter(p => p.team === team && (!role || p.role === role));

/* ---------------- workflow templates (quy trình) ---------------- */
const TPL = {
  task: { name: 'Dự án phòng ban', icon: '🗂️', kpi: 'Hoàn thành đúng hạn, đạt mục tiêu đã chốt', stages: [
    { k: 'brief', name: 'Khảo sát & đề xuất', role: 'bt', h: 8 }, { k: 'make', name: 'Triển khai', role: 'edit', h: 18 }, { k: 'check', name: 'Kiểm tra & hoàn thiện', role: 'qtk', h: 6 }, { k: 'wrap', name: 'Báo cáo kết quả', role: 'qtk', h: 4 }] },
  video: { name: 'Sản xuất video YouTube', icon: '🎬', kpi: 'Đạt 50.000 lượt xem trong 48 giờ, CTR từ 6%', stages: [
    { k: 'idea', name: 'Lên ý tưởng & hook', role: 'bt', h: 6 }, { k: 'script', name: 'Viết kịch bản', role: 'bt', h: 14 }, { k: 'edit', name: 'Dựng video', role: 'edit', h: 22 },
    { k: 'thumb', name: 'Thiết kế thumbnail', role: 'edit', h: 6 }, { k: 'seo', name: 'SEO & lịch đăng', role: 'qtk', h: 4 }, { k: 'publish', name: 'Đăng & báo cáo 48h', role: 'qtk', h: 10 }] },
  ads: { name: 'Chiến dịch quảng cáo', icon: '📣', kpi: 'ROAS từ 3 trở lên, CPC dưới 2.500đ', stages: [
    { k: 'insight', name: 'Insight & thông điệp', role: 'bt', h: 8 }, { k: 'kv', name: 'Key visual & TVC', role: 'edit', h: 18 }, { k: 'media', name: 'Media plan & ngân sách', role: 'qtk', h: 6 },
    { k: 'run', name: 'Chạy & tối ưu quảng cáo', role: 'qtk', h: 16 }, { k: 'adsreport', name: 'Báo cáo hiệu quả', role: 'qtk', h: 4 }] },
  live: { name: 'Quay & livestream', icon: '🎥', kpi: 'Đỉnh 5.000 người xem, không gián đoạn', stages: [
    { k: 'storyboard', name: 'Kịch bản phân cảnh', role: 'bt', h: 8 }, { k: 'shoot', name: 'Chuẩn bị & ghi hình', role: 'edit', h: 14 }, { k: 'stream', name: 'Vận hành livestream', role: 'qtk', h: 8 },
    { k: 'post', name: 'Hậu kỳ & highlight', role: 'edit', h: 12 }, { k: 'livereport', name: 'Báo cáo buổi live', role: 'qtk', h: 3 }] },
  software: { name: 'Phát triển tính năng', icon: '🧩', kpi: 'Tiết kiệm 20% thời gian sản xuất, không lỗi nghiêm trọng', stages: [
    { k: 'req', name: 'Phân tích yêu cầu', role: 'qtk', h: 8 }, { k: 'design', name: 'Thiết kế giải pháp AI', role: 'bt', h: 12 }, { k: 'code', name: 'Lập trình', role: 'edit', h: 28 },
    { k: 'test', name: 'Kiểm thử', role: 'qtk', h: 10 }, { k: 'release', name: 'Phát hành & đo lường', role: 'bt', h: 6 }] },
  course: { name: 'Xây dựng khóa học', icon: '🎓', kpi: '150 học viên đăng ký, hài lòng trên 90%', stages: [
    { k: 'outline', name: 'Đề cương khóa học', role: 'bt', h: 8 }, { k: 'lessons', name: 'Soạn bài giảng', role: 'bt', h: 18 }, { k: 'record', name: 'Quay & dựng bài học', role: 'edit', h: 22 },
    { k: 'landing', name: 'Trang tuyển sinh', role: 'qtk', h: 8 }, { k: 'enroll', name: 'Báo cáo tuyển sinh', role: 'qtk', h: 6 }] },
  hr: { name: 'Tuyển dụng nhân sự', icon: '🧑‍💼', kpi: 'Tuyển đủ chỉ tiêu trong 30 ngày', stages: [
    { k: 'jd', name: 'Mô tả vị trí (JD)', role: 'hr', h: 4 }, { k: 'source', name: 'Đăng tuyển & lọc CV', role: 'hr', h: 12 }, { k: 'interview', name: 'Phỏng vấn', role: 'hr', h: 12 },
    { k: 'budget', name: 'Ngân sách lương', role: 'kt', h: 4 }, { k: 'onboard', name: 'Onboarding', role: 'hcl', h: 6 }] } };
const TOPICS = {
  th: ['Top 10 phát minh thay đổi thế giới','7 sự thật thú vị về não bộ','Vì sao người Nhật sống thọ?','10 kỳ quan thiên nhiên ít người biết','Bí ẩn tam giác Bermuda','5 thói quen buổi sáng của người thành công'],
  gm: ['Top 7 game nhập vai đáng chơi 2026','Review game sinh tồn mới ra mắt','Mẹo leo rank nhanh cho người mới','Lịch sử dòng game đua xe','10 boss khó nhất mọi thời đại','Tin game tuần: bom tấn tháng 12'],
  d2: ['Chú mèo phi hành gia – tập 1','Cậu bé và con rồng giấy','Sự tích cây vú sữa (hoạt hình 2D)','Bài học từ chú kiến chăm chỉ','Hành trình của giọt nước','Cô bé bán diêm phiên bản mới'],
  kd: ['Căn nhà số 13 cuối hẻm','Chuyến xe buýt lúc nửa đêm','Bí ẩn ngôi trường bỏ hoang','Tiếng gõ cửa lúc 3 giờ sáng','Người lạ trong gương','Đêm trực ở bệnh viện cũ'],
  nt: ['Mùa hạ năm ấy','Hẹn em dưới tán phượng','Người thương cũ trở về','Chuyện tình quán cà phê góc phố','Lá thư không gửi','Yêu em từ cái nhìn đầu tiên'],
  ads: ['Chiến dịch Tết cho chuỗi cà phê Mộc','Ra mắt sữa hạt Green Day','Black Friday cho shop thời trang Lam','Quảng bá app học tiếng Anh Speakup','Khai trương nhà hàng Hoa Mai','Chiến dịch hè resort biển Xanh'],
  std: ['Livestream ra mắt điện thoại Nova X','Podcast "Người trẻ khởi nghiệp" số 12','Quay TVC mỹ phẩm Lumi','Livestream bán hàng 12.12','Ghi hình talkshow cuối tuần','Quay MV cho ca sĩ trẻ'],
  tec: ['AI tự động viết phụ đề video','Dashboard số liệu kênh YouTube','Bot Zalo báo cáo công việc','Công cụ gợi ý tiêu đề bằng AI','Kho lưu trữ footage tập trung','AI chấm điểm thumbnail'],
  acd: ['Khóa YouTube từ 0 đến 100K sub','Khóa dựng video CapCut cơ bản','Khóa viết kịch bản video ngắn','Khóa thiết kế thumbnail chuyên nghiệp','Khóa livestream bán hàng','Khóa AI cho người làm nội dung'],
  hc: ['Tuyển 5 Editor video','Tuyển 2 Kỹ sư AI','Tuyển thực tập sinh biên tập','Tuyển Media Buyer','Tuyển Kế toán tổng hợp','Tuyển Giảng viên dựng phim'] };
XTEAMS.forEach(t => { TOPICS[t.id] = t.tp; });
const STATUS = { new: 'Chờ nhận', doing: 'Đang làm', review: 'Chờ duyệt', rework: 'Cần sửa', done: 'Hoàn thành' };
const PSTATUS = { plan: 'Lên kế hoạch', run: 'Đang chạy', accept: 'Chờ nghiệm thu', done: 'Hoàn thành', pause: 'Tạm dừng' };
const REWORK = ['Hook 15 giây đầu chưa đủ mạnh, viết lại cho gắt hơn nhé.','Thiếu số liệu dẫn chứng, bổ sung nguồn giúp anh.','Nhịp dựng đoạn giữa hơi chậm, cắt gọn 20%.','Màu sắc chưa đúng nhận diện thương hiệu, chỉnh lại.','Tiêu đề dài quá, rút còn dưới 60 ký tự.','Phần kết chưa có lời kêu gọi hành động rõ ràng.','Chi phí vượt kế hoạch, cân đối lại ngân sách.'];
const APPROVE = ['Tốt, chuyển bước tiếp nhé!','Ổn rồi, duyệt.','Làm tốt lắm 👍','Đạt yêu cầu, chuyển tiếp.','Rất tốt, giữ phong độ!'];

/* ---------------- state ---------------- */
let S = null;
const fresh = () => ({ v: 1, clock: Date.now(), seq: { p: 0, t: 0, f: 0 }, projects: [], tasks: [], feed: [], auto: { on: true, speed: 10, mine: false }, me: 'ct', nextProj: 0 });
const LS = typeof localStorage !== 'undefined' ? localStorage : null;
/* S.real = records of real work (trial area or server). The simulation never saves over them, runs them, trims them or invents for them */
const save = () => { if (!LS || S.real || S.realAt) return; /* realAt = the shared company copy: it lives on the server and is never written over this computer's own copy */ try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* storage full: trim feed */ S.feed = S.feed.slice(0, 150); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (_) {} } };
const load = () => { if (!LS) return init(); try { const raw = localStorage.getItem(KEY); let s = JSON.parse(raw || 'null'); if (s && s.realAt) { /* up to v21 the shared copy landed here: put it aside under its own name */ localStorage.removeItem(KEY); try { localStorage.setItem(KEY + '-chung-cu', raw); } catch (e) {} s = null; } if (s && s.v === 1) { S = s; applyNames(S.names); return S; } } catch (e) {} S = fresh(); seed(); save(); return S; };
const reset = () => { const keep = S && S.names; S = fresh(); if (keep) S.names = keep; applyNames(S.names); seed(); save(); return S; };
const init = () => { S = fresh(); applyNames(null); seed(); return S; };
const use = s => { S = s; applyNames(S && S.names); return S; };
/* look at another state for the length of `f` (which must not wait for anything) */
const reading = (s, f) => { const keep = S; S = s; try { return f(); } finally { S = keep; } };
/* lookups by id go through an index that is rebuilt only when the list itself was replaced or grew */
const finder = (key, of) => { let l = null, n = -1, m = null; return () => { const a = S[key]; if (a !== l || a.length !== n) { l = a; n = a.length; m = of(a); } return m; }; };
const pIdx = finder('projects', a => new Map(a.map(p => [p.id, p]))), tIdx = finder('tasks', a => new Map(a.map(t => [t.id, t]))),
  gIdx = finder('tasks', a => { const m = new Map(); for (const t of a) { const g = m.get(t.pid); g ? g.push(t) : m.set(t.pid, [t]); } return m; });
const P = id => pIdx().get(id), T = id => tIdx().get(id);
const tasksOf = pid => (gIdx().get(pid) || []).slice();
const stagesOf = p => p.stages || (S && S.real && G.W3SRules && TPL[p.tpl] ? G.W3SRules.stagesOf(p.tpl) : TPL[p.tpl].stages); /* a project may carry its own agreed steps */
const feed = (who, text, ref, kind) => { S.feed.unshift({ id: ++S.seq.f, at: S.clock, who, text, ref: ref || null, kind: kind || 'info' }); if (S.feed.length > 250) S.feed.length = 250; };
const load_ = pid => S.tasks.filter(t => t.assignee === pid && t.status !== 'done').length;
const chooseStaff = (team, role) => { let c = members(team, role); if (!c.length) c = members(team).filter(p => p.role !== 'lead'); c = c.slice().sort((a, b) => load_(a.id) - load_(b.id) || R() - .5); return c[0].id; };
const nm = id => (PERSON[id] || {}).name || id;

function newTask(p, stage, extra) {
  const st = stage === 'plan' ? { k: 'plan', name: 'Lập kế hoạch & phân công', role: 'lead', h: 3 } : stage === 'accept' ? { k: 'accept', name: 'Nghiệm thu dự án', role: 'owner', h: 2 } : stagesOf(p)[stage];
  const team = TEAM[p.team];
  const assignee = stage === 'plan' ? p.lead : stage === 'accept' ? p.owner : (p.plan && p.plan[stage]) || chooseStaff(p.team, st.role);
  const reviewer = stage === 'plan' ? p.owner : stage === 'accept' ? null : p.lead;
  const t = { id: 't' + (++S.seq.t), code: 'CV-' + String(S.seq.t).padStart(4, '0'), pid: p.id, stage, k: st.k, title: st.name + ' · ' + p.topic, team: team.id,
    assignee, reviewer, creator: stage === 'plan' || stage === 'accept' ? p.owner : p.lead, status: 'new', progress: 0, rev: 0,
    need: st.h * rnd(.75, 1.3), created: S.clock, due: S.clock + Math.max(1, Math.ceil(st.h / 6)) * DAY, next: S.clock + rnd(.3, 2.5) * HOUR,
    started: null, submitted: null, done: null, out: null, comments: [], hist: [{ at: S.clock, who: stage === 'plan' || stage === 'accept' ? p.owner : p.lead, s: 'new' }],
    checklist: checklistFor(st.k).map(x => ({ t: x, ok: false })), ...extra };
  S.tasks.push(t); p.cur = t.id;
  return t;
}
function checklistFor(k) {
  const L = { plan: ['Chốt mục tiêu & KPI','Chia bước theo quy trình','Phân công người thực hiện','Đặt hạn từng bước'], accept: ['Đối chiếu KPI','Kiểm tra thành phẩm','Ký nghiệm thu'],
    idea: ['5 ý tưởng','Hook 15 giây','Chọn ý tưởng tốt nhất'], script: ['Mở bài','Thân bài','Kết & CTA','Soát chính tả'], edit: ['Dựng thô','Âm thanh & nhạc','Phụ đề','Xuất file 1080p'],
    thumb: ['3 phương án','Kiểm tra trên mobile','Chọn bản cuối'], seo: ['Tiêu đề','Mô tả & tag','Chương video','Hẹn giờ đăng'], publish: ['Đăng đúng giờ','Ghim bình luận','Báo cáo 48h'] };
  return L[k] || ['Chuẩn bị','Thực hiện','Tự kiểm tra','Nộp thành phẩm'];
}
function createProject(o) {
  if (S.real) return null;
  const team = TEAM[o.team], tpl = o.tpl || team.tpl, id = 'p' + (++S.seq.p);
  const p = { id, code: 'DA-' + String(S.seq.p).padStart(3, '0'), topic: o.topic, name: (TPL[tpl].icon || '') + ' ' + o.topic, tpl, team: team.id, owner: o.owner || team.owner, lead: team.lead,
    goal: o.goal || TPL[tpl].kpi, priority: o.priority || 'normal', status: 'plan', stage: -1, created: S.clock, due: o.due || S.clock + (o.days || 10) * DAY, done: null, plan: null, cur: null, result: null, seed: hashStr(id + o.topic), manual: !!o.manual, nonce: o.nonce ? String(o.nonce).slice(0, 16) : undefined };
  if (tpl === 'video' && (o.channel || o.postAt)) { const w = readPost({ channel: o.channel, at: o.postAt }, { channel: '', at: null }, S.clock); if (!w.error) { p.channel = w.channel; p.postAt = w.at; } }
  S.projects.push(p);
  feed(p.owner, `giao dự án <b>${esc(p.topic)}</b> cho nhóm ${team.short} (trưởng nhóm ${nm(p.lead)})`, { p: id }, 'assign');
  newTask(p, 'plan');
  return p;
}
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/* ---------------- actions (who = person id) ---------------- */
function start(t, who) { if (S.real) return; if (!['new', 'rework'].includes(t.status)) return; if (t.status === 'rework') t.checklist.forEach(c => c.ok = false); t.status = 'doing'; t.started = t.started || S.clock; if (t.progress >= 100) t.progress = 60; t.hist.push({ at: S.clock, who, s: 'doing' });
  feed(t.assignee, `bắt đầu làm <b>${esc(TPL_STAGE(t))}</b> · ${esc(P(t.pid).topic)}`, { t: t.id }, 'start'); }
function submit(t, who) {
  if (S.real || t.status !== 'doing') return; const p = P(t.pid); t.progress = 100; t.submitted = S.clock; t.out = { rev: t.rev, seed: hashStr(t.id + ':' + t.rev), at: S.clock }; t.checklist.forEach(c => c.ok = true);
  if (t.k === 'plan') p.plan = stagesOf(p).map(s => chooseStaff(p.team, s.role));
  if (t.k === 'accept') { finishProject(p, t, who); return; }
  t.status = 'review'; t.next = S.clock + rnd(1, 4) * HOUR; t.hist.push({ at: S.clock, who, s: 'review' });
  feed(t.assignee, `nộp thành phẩm <b>${esc(TPL_STAGE(t))}</b>${t.rev ? ' (bản v' + (t.rev + 1) + ')' : ''} · chờ ${nm(t.reviewer)} duyệt`, { t: t.id }, 'submit');
}
function approve(t, who, note) {
  if (S.real || t.status !== 'review') return; const p = P(t.pid); t.status = 'done'; t.done = S.clock; t.hist.push({ at: S.clock, who, s: 'done' });
  t.comments.push({ at: S.clock, who, text: note || pick(APPROVE) });
  feed(who, `duyệt <b>${esc(TPL_STAGE(t))}</b> của ${nm(t.assignee)} → chuyển bước tiếp`, { t: t.id }, 'approve');
  advance(p, t);
}
function rework(t, who, note) {
  if (S.real || t.status !== 'review') return; t.status = 'rework'; t.rev++; t.progress = 55; t.next = S.clock + rnd(.5, 2) * HOUR; t.hist.push({ at: S.clock, who, s: 'rework' });
  const text = note || pick(REWORK); t.comments.push({ at: S.clock, who, text });
  feed(who, `yêu cầu sửa <b>${esc(TPL_STAGE(t))}</b>: “${esc(text)}”`, { t: t.id }, 'rework');
}
/* What a person may do in the simulation, the same answer for every way in: the page's buttons, drag and drop, the browser that folds the
   queued actions, and the server, which only knows the short list made by index(). null = allowed, otherwise the reason. */
function policy(b, who, t) {
  if (b.op === 'settings') return ['ct', 'gd'].includes(who) ? null : 'forbidden'; if (b.op === 'people') return canPeople(who) ? null : 'forbidden';
  if (b.op === 'create') { const tm = TEAM[b.team]; return !tm ? 'bad_team' : who === 'ct' || (who === 'gd' && tm.owner === 'gd') ? null : 'forbidden'; }
  if (b.op === 'post') { const p = P(b.p); return !p || !postOf(p) ? 'bad_task' : ['ct', 'gd', p.owner, p.lead].includes(who) || tasksOf(p.id).some(x => POSTERS.includes(x.k) && x.assignee === who) ? null : 'forbidden'; }
  if (!t) return 'bad_task'; const boss = who === 'ct', mine = boss || t.assignee === who, ck = t.checklist;
  switch (b.op) {
    case 'comment': return null;
    case 'video': { const p = t.pid && P(t.pid); return t.k && (!FILMED.includes(t.k) || !t.out) ? 'bad_state' : mine || who === 'gd' || t.reviewer === who || (p && p.owner === who) ? null : 'forbidden'; }
    case 'start': return !mine ? 'forbidden' : ['new', 'rework'].includes(t.status) ? null : 'bad_state';
    case 'check': { if (!mine) return 'forbidden'; if (t.status !== 'doing') return 'bad_state'; if (!ck) return null; const i = +b.i, f = ck.findIndex(c => !c.ok); if (!ck[i]) return 'bad_item'; return (b.ok ? i === f : i === (f < 0 ? ck.length : f) - 1) ? null : 'bad_order'; }
    case 'submit': return !mine ? 'forbidden' : t.status !== 'doing' ? 'bad_state' : ck && ck.some(c => !c.ok) ? 'need_checklist' : null;
    /* people and deadlines of open work: the chairman, the director, and whoever reviews it. b.to left out = "may this person at all?" */
    case 'assign': case 'reviewer': {
      if (!boss && who !== 'gd' && t.reviewer !== who) return 'forbidden'; const isA = b.op === 'assign', other = isA ? t.reviewer : t.assignee; if (!t.reviewer || t.status === 'done' || (isA && t.status === 'review')) return 'bad_state'; if (b.to == null) return null;
      const to = PERSON[b.to], from = PERSON[t.assignee]; return !to ? 'bad_person' : b.to === (isA ? t.assignee : t.reviewer) ? 'nothing' : b.to === other ? 'self_review' : isA ? (from && to.team === from.team ? null : 'other_team') : ['ct', 'gd', 'lead'].includes(to.role) ? null : 'bad_reviewer'; }
    case 'due': return !boss && who !== 'gd' && t.reviewer !== who ? 'forbidden' : t.status === 'done' ? 'bad_state' : null;
    case 'approve': case 'rework': return !boss && t.reviewer !== who ? 'forbidden' : t.status !== 'review' ? 'bad_state' : b.op === 'rework' && !String(b.note || '').trim() ? 'need_reason' : null;
  }
  return 'bad_op';
}
/* the same step on a record of the short list, so the server also counts actions that are queued but not folded in yet */
function stepOf(b, t) {
  if (b.op === 'approve') return null; if (b.op === 'submit') return t.reviewer ? { ...t, status: 'review' } : null; if (b.op === 'rework') return { ...t, status: 'rework' };
  if (b.op === 'assign') return { ...t, assignee: b.to, status: t.status === 'doing' ? 'new' : t.status, checklist: t.checklist && t.checklist.map(() => ({ ok: false })) }; if (b.op === 'reviewer') return { ...t, reviewer: b.to };
  if (b.op === 'start') return { ...t, status: 'doing', checklist: t.checklist && t.status === 'rework' ? t.checklist.map(() => ({ ok: false })) : t.checklist };
  if (b.op === 'check' && t.checklist) return { ...t, checklist: t.checklist.map((c, i) => i === +b.i ? { ok: !!b.ok } : c) }; return t;
}
/* One shared-mode action, re-checked against the real state. Used by the browser that runs the company clock.
   Returns null when applied, or an error code. */
function applyAction(b) {
  const str = (v, n) => String(v ?? '').trim().slice(0, n), who = str(b && b.who, 12);
  if (S.real) return 'bad_op'; if (!PERSON[who]) return 'bad_who';
  const no = policy(b, who, T(str(b.t, 16))); if (no) return no;
  if (b.op === 'post') return setPost(P(b.p), who, b.channel, b.at);
  if (b.op === 'settings') {
    if (typeof b.on === 'boolean') S.auto.on = b.on;
    if ([1, 10, 60].includes(b.speed)) S.auto.speed = b.speed;
    if (typeof b.mine === 'boolean') S.auto.mine = b.mine;
    return null;
  }
  if (b.op === 'create') {
    const team = TEAM[str(b.team, 8)];
    const topic = str(b.topic, 120); if (!topic) return 'bad_topic';
    if (b.nonce && S.projects.some(p => p.nonce === b.nonce)) return null;
    createProject({ team: team.id, topic, due: +b.due > S.clock && +b.due < S.clock + 730 * DAY ? Math.round(+b.due) : undefined, days: Math.max(2, Math.min(60, Math.round(+b.days || 10))), priority: b.priority === 'high' ? 'high' : 'normal', goal: str(b.goal, 200) || undefined, owner: who, manual: true, nonce: b.nonce, channel: b.channel, postAt: b.postAt });
    return null;
  }
  if (b.op === 'people') { if (!Array.isArray(b.list)) return 'bad_action'; setPeople(b.list.filter(Array.isArray)); return null; }
  const t = T(str(b.t, 16));
  switch (b.op) {
    case 'start': start(t, who); return null;
    case 'submit': submit(t, who); return null;
    case 'approve': case 'rework': (b.op === 'approve' ? approve : rework)(t, who, str(b.note, 300) || undefined); return null;
    case 'comment': { const text = str(b.text, 500); if (!text) return 'bad_text'; comment(t, who, text); return null; }
    case 'check': t.checklist[+b.i].ok = !!b.ok; return null;
    case 'video': return setVideo(t, who, b.url) ? null : 'bad_url';
    case 'assign': case 'reviewer': if (!PERSON[b.to]) return 'bad_person'; hand(t, who, b.op, b.to, str(b.why, 300)); return null;
    case 'due': { const due = Math.floor(+b.due / 6e4) * 6e4; if (!(due > S.clock && due < S.clock + 730 * DAY)) return 'bad_due'; if (due === t.due) return 'nothing'; const was = t.due; t.due = due; feed(who, `đổi hạn <b>${esc(TPL_STAGE(t))}</b> · ${esc(P(t.pid).topic)} từ ${postWhen(was)} sang ${postWhen(due)}${reason(b.why)}`, { t: t.id }, 'assign'); return null; }
  }
  return 'bad_op';
}
const reason = v => { const s = String(v ?? '').trim().slice(0, 300); return s ? `. Lý do: ${esc(s)}` : ''; };
/* another person does it, or reviews it. Work that was under way starts again with the new person: what the first one had half done is not theirs */
function hand(t, who, op, to, why) {
  const isA = op === 'assign', from = isA ? t.assignee : t.reviewer; if (isA) { t.assignee = to; t.checklist.forEach(c => { c.ok = false; }); if (t.status === 'doing') { t.status = t.rev ? 'rework' : 'new'; t.hist.push({ at: S.clock, who, s: t.status }); } t.progress = t.rev ? 55 : 0; t.next = S.clock + rnd(.3, 2.5) * HOUR; const p = P(t.pid); if (p && p.plan && typeof t.stage === 'number') p.plan[t.stage] = to; } else t.reviewer = to;
  feed(who, `${isA ? 'chuyển' : 'đổi người duyệt'} <b>${esc(TPL_STAGE(t))}</b> · ${esc(P(t.pid).topic)} từ ${nm(from)} sang ${nm(to)}${reason(why)}`, { t: t.id }, 'assign');
}
/* compact who-may-do-what list the server uses to refuse actions without reading the whole state */
const index = () => { const o = {}; for (const t of S.tasks) if (t.status !== 'done') o[t.id] = [t.assignee, t.reviewer, t.status, t.checklist.map(c => c.ok ? 1 : 0).join('')]; return { t: o }; };
/* a real video in place of the example; an empty address goes back to the example */
function setVideo(t, who, v) {
  if (!String(v || '').trim()) { delete t.video; return true; } const url = linkOf(v); if (!url) return false;
  if (t.video !== url) { t.video = url; feed(who, `gắn video vào <b>${esc(TPL_STAGE(t))}</b> · ${esc(P(t.pid).topic)}`, { t: t.id }, 'info'); } return true;
}
function comment(t, who, text) { t.comments.push({ at: S.clock, who, text }); feed(who, `bình luận ở <b>${esc(TPL_STAGE(t))}</b>: “${esc(text)}”`, { t: t.id }, 'comment'); }
function advance(p, t) {
  if (t.k === 'plan') { p.status = 'run'; p.stage = 0; feed(p.lead, `phân công xong, dự án <b>${esc(p.topic)}</b> bắt đầu chạy`, { p: p.id }, 'run'); newTask(p, 0); return; }
  const n = stagesOf(p).length;
  if (p.stage < n - 1) { p.stage++; const nt = newTask(p, p.stage, { input: t.id }); feed(p.lead, `chuyển tiếp sang bước <b>${esc(stagesOf(p)[p.stage].name)}</b> cho ${nm(nt.assignee)}`, { t: nt.id }, 'forward'); }
  else { p.status = 'accept'; p.stage = n; newTask(p, 'accept'); feed(p.lead, `hoàn tất mọi bước, trình ${nm(p.owner)} nghiệm thu <b>${esc(p.topic)}</b>`, { p: p.id }, 'forward'); }
}
function finishProject(p, t, who) {
  t.status = 'done'; t.done = S.clock; t.hist.push({ at: S.clock, who, s: 'done' });
  const r = rng(p.seed), ts = tasksOf(p.id).filter(x => x.k !== 'accept'), late = ts.filter(x => x.done && x.done > x.due).length;
  p.status = 'done'; p.done = S.clock; p.result = { score: Math.round(78 + r() * 20 - late * 3), late, reworks: ts.reduce((a, x) => a + x.rev, 0), kpi: Math.round(85 + r() * 40) };
  feed(who, `nghiệm thu dự án <b>${esc(p.topic)}</b> · đạt ${p.result.kpi}% KPI`, { p: p.id }, 'done');
}
const TPL_STAGE = t => t.name ? t.name : t.k === 'plan' ? 'Lập kế hoạch' : t.k === 'accept' ? 'Nghiệm thu' : stagesOf(P(t.pid))[t.stage].name;

/* ---------------- simulation: everyone works on their own; "me" waits for the user unless auto.mine ---------------- */
function step(dtMs) {
  if (S.real) return;
  S.clock += dtMs; const h = dtMs / HOUR, me = S.me, mine = S.auto.mine, hold = (who, t) => { if (mine) return false; const p = P(t.pid) || {}; return p.manual && (who === me || who === p.owner); };
  for (const t of S.tasks) {
    if (t.status === 'done') continue;
    if ((t.status === 'new' || t.status === 'rework') && S.clock >= t.next) { if (hold(t.assignee, t)) continue; if (S.tasks.filter(x => x.assignee === t.assignee && x.status === 'doing').length < 2) start(t, t.assignee); }
    else if (t.status === 'doing') { if (hold(t.assignee, t)) continue; t.progress = Math.min(100, t.progress + h / t.need * 100); const nOk = Math.floor(t.progress / 100 * t.checklist.length); t.checklist.forEach((c, i) => c.ok = i < nOk); if (t.progress >= 100) submit(t, t.assignee); }
    else if (t.status === 'review' && S.clock >= t.next) { if (hold(t.reviewer, t)) continue; const ok = R() < (t.rev === 0 ? .78 : t.rev === 1 ? .92 : 1); ok ? approve(t, t.reviewer) : rework(t, t.reviewer); }
  }
  const running = S.projects.filter(p => p.status !== 'done').length;
  if (S.clock >= S.nextProj && running < 36) { const tm = pick(TEAMS), used = new Set(S.projects.filter(p => p.status !== 'done').map(p => p.topic)); const tp = TOPICS[tm.id].filter(x => !used.has(x));
    if (tp.length) createProject({ team: tm.id, topic: pick(tp), days: Math.round(rnd(6, 14)), priority: R() < .2 ? 'high' : 'normal' }); S.nextProj = S.clock + rnd(1.2, 4.5) * HOUR; }
  prune();
}
/* keep storage small: only the 60 most recent finished projects are kept */
function prune() { if (S.real) return; const d = S.projects.filter(p => p.status === 'done'); if (d.length <= 66) return; const drop = new Set(d.sort((a, b) => a.done - b.done).slice(0, d.length - 60).map(p => p.id));
  S.projects = S.projects.filter(p => !drop.has(p.id)); S.tasks = S.tasks.filter(t => !drop.has(t.pid)); }
function seed() {
  R = rng(20261217); S.clock = Date.now() - 21 * DAY; S.nextProj = S.clock; S.auto.mine = true;
  for (let i = 0; i < 21 * 24 * 2; i++) step(HOUR / 2);
  S.auto.mine = false; S.clock = Date.now(); R = Math.random;
}
/* real-time driver: speed × 2 virtual minutes per real second */
function tick(dtReal) { if (S.real) return; if (!S.auto.on) { S.clock += dtReal; return; } let v = dtReal * S.auto.speed * 120; while (v > 0) { const d = Math.min(v, HOUR / 4); step(d); v -= d; } }

/* ---------------- stats for dashboards and the 3D office ---------------- */
function teamStats(team) {
  const ts = S.tasks.filter(t => !team || t.team === team), c = { new: 0, doing: 0, review: 0, rework: 0, done: 0 };
  ts.forEach(t => c[t.status]++);
  const ps = S.projects.filter(p => !team || p.team === team);
  return { ...c, active: c.new + c.doing + c.review + c.rework, projects: ps.filter(p => p.status !== 'done').length, projDone: ps.filter(p => p.status === 'done').length,
    late: ts.filter(t => t.status !== 'done' && S.clock > t.due).length, outputs: ts.filter(t => t.out).length };
}
function health(p) {
  if (p.status === 'done') return p.result ? p.result.score : 90;
  const ts = tasksOf(p.id), late = ts.filter(t => (t.status !== 'done' && S.clock > t.due) || (t.done && t.done > t.due)).length, rw = ts.reduce((a, t) => a + t.rev, 0);
  const timeUse = (S.clock - p.created) / Math.max(1, p.due - p.created), prog = progress(p) / 100;
  return Math.max(20, Math.min(99, Math.round(92 - late * 9 - rw * 3 - Math.max(0, timeUse - prog) * 40)));
}
function progress(p) { if (p.status === 'done') return 100; if (p.kind === 'quick') return Math.round((T(p.cur) || { progress: 0 }).progress); const n = stagesOf(p).length + 2, cur = T(p.cur); let k = p.stage < 0 ? 0 : p.stage + 1; return Math.round((k + (cur ? cur.progress / 100 : 0)) / n * 100); }

/* one number for the whole release, the same as in sw.js: a page and a server of different releases notice it */
/* ---------- watching a video inside the page ----------
   linkOf: the first web address in whatever somebody pasted (phones paste "Xem video này https://…"), as https, or ''.
   film:   how to play that address here. The player's address is always built from the id, never taken from what was typed.
           null = not something this page can play; it is then opened on its own site */
const linkOf = v => { const m = /(?:https?:\/\/)?(?:[\w-]+\.)+[a-z]{2,}\/[^\s<>"']+/i.exec(String(v || '').slice(0, 2000)); if (!m) return '';
  try { const u = new URL('https://' + m[0].replace(/^https?:\/\//i, '')); return u.username || u.password || u.href.length > 500 ? '' : u.href; } catch (e) { return ''; } };
function film(v) {
  let u; try { u = new URL(String(v || '')); } catch (e) { return null; } if (u.protocol !== 'https:' || u.username || u.password) return null;
  const h = u.hostname.replace(/^(www|m|music)\./, ''), s = u.pathname.split('/').filter(Boolean), q = u.searchParams;
  if (['youtube.com', 'youtu.be', 'youtube-nocookie.com'].includes(h)) {
    const id = h === 'youtu.be' ? s[0] : s[0] === 'watch' ? q.get('v') : ['shorts', 'live', 'embed'].includes(s[0]) ? s[1] : ''; if (!/^[\w-]{11}$/.test(id || '')) return null;
    const a = /^(?:(\d{1,2})h)?(?:(\d{1,3})m)?(?:(\d{1,6})s?)?$/.exec(q.get('t') || q.get('start') || '') || [], at = (+a[1] || 0) * 3600 + (+a[2] || 0) * 60 + (+a[3] || 0);
    return { on: 'YouTube', tall: s[0] === 'shorts', src: `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&playsinline=1&rel=0${at ? '&start=' + at : ''}`, img: `https://i.ytimg.com/vi/${id}/hqdefault.jpg` }; }
  if (h === 'drive.google.com') { const id = s[0] === 'file' && s[1] === 'd' ? s[2] : s[0] === 'open' || s[0] === 'uc' ? q.get('id') : '', rk = q.get('resourcekey'); if (!/^[\w-]{10,100}$/.test(id || '')) return null;
    return { on: 'Google Drive', src: `https://drive.google.com/file/d/${id}/preview${/^[\w-]{1,60}$/.test(rk || '') ? '?resourcekey=' + rk : ''}` }; }
  if (h === 'vimeo.com') { const k = s[1] || q.get('h') || ''; return /^\d{5,12}$/.test(s[0] || '') ? { on: 'Vimeo', src: `https://player.vimeo.com/video/${s[0]}?autoplay=1${/^[0-9a-f]{6,20}$/.test(k) ? '&h=' + k : ''}` } : null; }
  if (h === 'tiktok.com') return /^@/.test(s[0] || '') && s[1] === 'video' && /^\d{8,25}$/.test(s[2] || '') ? { on: 'TikTok', tall: true, src: `https://www.tiktok.com/player/v1/${s[2]}?autoplay=1` } : null;
  return /\.(mp4|m4v|webm|mov)$/i.test(u.pathname) ? { on: h, file: true, src: u.href } : null;
}
/* the steps of the simulation whose result is a video */
const FILMED = ['edit', 'post', 'record'];
/* the company's own YouTube channels, shown in 3S Work and in the 3D office. Add a line here and both pages show it. `id` is what a project keeps: never change or reuse one */
const CHANNELS = [
  { id: 'cz', name: 'Comfort Zone TV', url: 'https://www.youtube.com/@ComfortZoneTV3s/videos' },
  { id: 'fp', name: 'Funny Pet\'s Life', url: 'https://www.youtube.com/@funnypetslife67911' },
  { id: 'lu', name: 'Level UP', url: 'https://www.youtube.com/@LevelUPAnimations' },
  { id: 'mp', name: 'MAI PM', url: 'https://www.youtube.com/@MAIPM1102' },
  { id: 'bz', name: 'Baby Zoo Kids Songs', url: 'https://www.youtube.com/@babyzookidssongs' },
  { id: 'dp', name: 'Daily Paw Stories', url: 'https://www.youtube.com/@Daily_Paw_Stories' },
  { id: 'ds', name: 'Doctora Sophia Español', url: 'https://www.youtube.com/@DoctorSophiaESP' },
  { id: 'nd', name: 'Natural Days Life', url: 'https://www.youtube.com/@NaturalDaysLife' }];

/* ---------- which video goes out on which channel, and when ----------
   A project of the video kind may carry `channel` (an id above, or 'other') and `postAt` (the planned hour, null = taken off the calendar).
   In real work only people fill these in. The simulation gives its own videos a channel that fits the topic and an evening hour,
   worked out from the project itself, so nothing is stored, nothing is drawn by lot and older saved copies show a calendar too. */
const POSTERS = ['seo', 'publish'], isChannel = id => id === 'other' || CHANNELS.some(c => c.id === id), channelName = id => id === 'other' ? 'Kênh khác' : (CHANNELS.find(c => c.id === id) || {}).name || 'Chưa chọn kênh';
const FIT = [['fp', /(^|\s)(mèo|chó|cún|thú cưng)(?=\s|$)/i], ['ds', /(^|\s)(bé học|bé tập)(?=\s|$)/i], ['nd', /thiên nhiên|động vật hoang dã/i]], FIT_TEAM = { th: 'cz', sho: 'cz', gm: 'lu', d2: 'lu', nws: 'mp', kid: 'bz', doc: 'nd' };
/* the company's channel closest to a topic; stories (horror, romance) fit none of the eight */
const channelFor = p => (FIT.find(([, r]) => r.test(String(p.topic).normalize('NFC'))) || [])[0] || FIT_TEAM[p.team] || 'other';
const VN = 7 * HOUR, dayNo = ts => Math.floor((ts + VN) / DAY), hourOn = (d, h) => d * DAY - VN + h * HOUR;
const autoSlot = p => { const h = hashStr(p.id + p.topic); return hourOn(Math.max(dayNo(p.created) + 2, Math.min(dayNo(p.created) + 5 + h % 3, dayNo(p.due) - 1)), 17 + (h >>> 3) % 5); };
/* { channel, at, live, url, auto, ready, late, ends, cur }: at = the planned hour, or the real one once it is out; ends = when the steps before
   publishing should be finished; null = not a video, or nothing is known about its publishing */
function postOf(p) {
  if (!p || p.tpl !== 'video' || p.kind === 'quick') return null;
  const st = stagesOf(p), k = st.findIndex(s => s.k === 'publish'), n = k < 0 ? st.length : k, i = p.status === 'done' ? st.length : typeof p.stage === 'number' ? p.stage : -1, cur = p.status === 'done' ? null : T(p.cur) || null, before = i < n;
  if (S.real) {
    if (p.status === 'done' && !p.publishedAt) return null; const left = before ? [cur ? cur.due : 0, ...st.slice(i + 1, n).map(s => s.due || 0)] : [0];
    return { channel: p.channel || '', at: p.publishedAt || p.postAt || null, live: !!p.publishedAt, url: p.publishedUrl || '', auto: false, ready: !before, late: before && !!cur && cur.due < S.clock, ends: Math.max(...left), cur };
  }
  const pub = tasksOf(p.id).find(t => t.k === 'publish'), out = pub && pub.started || (p.status === 'done' ? p.done : 0), free = p.manual || p.status === 'plan'; let at = p.postAt !== undefined ? p.postAt : free ? null : autoSlot(p);
  if (p.postAt === undefined && at && pub && pub.done && at > pub.done) { const e = at - DAY * Math.ceil((at - pub.done) / DAY); at = e >= out ? e : pub.done; } /* the sample staff were quicker than their slot: it went out that much earlier */
  const live = !!out && S.clock >= Math.max(out, at || 0), h = !before ? 0 : (cur ? cur.need * (1 - Math.min(100, cur.progress) / 100) : 0) + st.slice(i + 1, n).reduce((a, s) => a + s.h, 0);
  /* a step takes the sample company about twice its hours, waiting for the review included */
  return { channel: p.channel !== undefined ? p.channel : channelFor(p), at: live ? Math.max(out, at || 0) : at, live, url: '', auto: p.channel === undefined && p.postAt === undefined, ready: !before, late: false, ends: before ? S.clock + h * 2 * HOUR : 0, cur };
}
/* what a person asks for, checked the same way everywhere. now = { channel, at, live }: once a video is out only its channel can be put right */
function readPost(b, x, now) {
  const channel = String(b.channel ?? ''), at = b.at == null || b.at === '' ? null : Math.floor(+b.at / 6e4) * 6e4; if (channel && !isChannel(channel)) return { error: 'bad_channel' };
  if (x.live) return !channel ? { error: 'need_channel' } : channel === x.channel ? { error: 'nothing' } : { channel, live: true };
  if (at != null && !channel) return { error: 'need_channel' }; if (at !== x.at && at != null && !(at > now && at < now + 730 * DAY)) return { error: 'bad_post' };
  return channel === x.channel && at === x.at ? { error: 'nothing' } : { channel, at };
}
const postWhen = ts => { const d = new Date(ts + VN), z = v => String(v).padStart(2, '0'); return `${z(d.getUTCHours())}:${z(d.getUTCMinutes())} ngày ${z(d.getUTCDate())}/${z(d.getUTCMonth() + 1)}`; };
/* simulation only; real work goes through work-rules.js. Returns null when saved, or the reason */
function setPost(p, who, channel, at) {
  if (S.real) return 'bad_op'; const x = postOf(p); if (!x) return 'bad_task'; const w = readPost({ channel, at }, x, S.clock); if (w.error) return w.error;
  p.channel = w.channel; if (!w.live) p.postAt = w.at; else if (p.postAt === undefined) p.postAt = x.at; const T1 = `<b>${esc(p.topic)}</b>`, C = `<b>${esc(channelName(w.channel))}</b>`;
  feed(who, w.live || (w.at == null && x.at == null) ? `chọn kênh ${C} cho ${T1}` : w.at == null ? `bỏ lịch đăng của ${T1}` : `xếp lịch đăng ${T1}: kênh ${C}, ${postWhen(w.at)}`, { p: p.id }, 'info'); return null;
}
G.W3S = { BUILD: 36, CHANNELS, POSTERS, isChannel, channelName, channelFor, postOf, readPost, setPost, FILMED, film, linkOf, policy, stepOf, KEY, HOUR, DAY, TEAMS, XTEAMS, TEAM, PEOPLE, PERSON, TPL, TOPICS, STATUS, PSTATUS, members, BASE, cleanText, applyNames, canPeople, get namesVer() { return namesVer; }, rng, hashStr, esc,
  get S() { return S; }, load, save, reset, init, use, reading, prune, applyAction, index, P, T, tasksOf, stagesOf, createProject, start, submit, approve, rework, comment, setVideo, step, tick, teamStats, health, progress, stageName: TPL_STAGE, nm };
})(typeof window !== 'undefined' ? window : globalThis);
