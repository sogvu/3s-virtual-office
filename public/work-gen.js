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
/* cover photos: free Unsplash photos (via picsum.photos), stored in img/cover, picked per team so a project always gets the same one */
const POOL = { th: [1067, 249, 43, 238, 1048, 342, 57], gm: [96, 274, 319, 1078, 1079, 352, 1042], d2: [20, 104, 1022, 25, 56, 106, 360], kd: [1083, 227, 229, 1028, 95, 220, 254, 276],
  nt: [129, 996, 1011, 223, 225, 27, 1027], ads: [342, 348, 274, 158, 352, 1079], std: [250, 355, 158, 91, 39, 1082], tec: [0, 2, 180, 201, 366, 370, 1031, 48], acd: [193, 1010, 24, 1073, 20, 367], hc: [7, 1, 192, 42, 163, 3],
  cs: [1, 192, 42, 7, 163], sal: [3, 7, 163, 1, 370], mkt: [342, 48, 352, 1079, 366], doc: [1067, 1011, 1022, 27, 249], kid: [20, 25, 24, 106, 104], sho: [250, 1082, 96, 39, 158], nws: [180, 201, 0, 48, 1031], evt: [158, 1082, 39, 91, 355],
  brd: [366, 20, 104, 342, 360], kol: [91, 348, 1079, 250, 342], snd: [39, 1082, 158, 355], dat: [0, 180, 2, 370, 366], ops: [1031, 48, 2, 201, 370], fin: [201, 7, 370, 163, 0], leg: [1073, 24, 193, 1010, 367], str: [43, 57, 1048, 1031, 192] };
const AUTH = { 0: 'Alejandro Escamilla', 1: 'Alejandro Escamilla', 2: 'Alejandro Escamilla', 3: 'Alejandro Escamilla', 7: 'Alejandro Escamilla', 20: 'Aleks Dorohovich', 24: 'Alejandro Escamilla', 25: 'Alejandro Escamilla', 27: 'Yoni Kaplan-Nadel', 39: 'Luke Chesser', 42: 'Luke Chesser', 43: 'Oleg Chursin', 48: 'Luke Chesser', 56: 'Sebastian Muller', 57: 'Nicholas Swanson', 91: 'Jennifer Trovato', 95: 'Kundan Ramisetti', 96: 'Pawel Kadysz', 104: 'Dyaa Eldin', 106: 'Arvee Marie', 129: 'Charlie Foster', 158: 'Daniel Robert', 163: 'Linh Nguyen', 180: 'Galymzhan Abdugalimov', 192: 'Adam Przewoski', 193: 'Vadim Sherbakov', 201: 'Craig Garner', 220: 'Robin Röcker', 223: 'Maria Carrasco', 225: 'Vee O', 227: 'Andrea Boldizsar', 229: 'Orlova Maria', 238: 'Anders Jildén', 249: 'Anders Jildén', 250: 'Nicola Perantoni', 254: 'Pavel Voinov', 274: 'Wojtek Witkowski', 276: 'davide ragusa', 319: 'Kristian Karlsson', 342: 'Steven Lewis', 348: 'Anna Dziubinska', 352: 'Caleb George', 355: 'Mario Calvo', 360: 'Cas Cornelissen', 366: 'Rayi Christian Wicaksono', 367: 'James Tarbotton', 370: 'Aleksi Tappura', 996: 'Léa Dubedout', 1010: 'Samantha Sophia', 1011: 'Roberto Nickson', 1022: 'Vashishtha Jogi', 1027: 'Roksolana Zasiadko', 1028: 'Dikaseva', 1031: 'Mike Wilson', 1042: 'Jeremy Thomas', 1048: 'Anthony Delanoix', 1067: 'Kevin Young', 1073: 'Patrick Tomasso', 1078: 'Vladimir Kudinov', 1079: 'Kamesh Vedula', 1082: 'Lukas Budimaier', 1083: 'Sweet Ice Cream Photography' };
const coverId = (p, k) => { const a = POOL[p.team] || POOL.tec; return a[(W.hashStr(p.id) + (k || 0)) % a.length]; };
const cover = (p, k) => p ? 'img/cover/' + coverId(p, k) + '.webp' : '';
const teamCover = id => 'img/cover/' + (POOL[id] || POOL.tec)[0] + '.webp';
const coverCredit = url => { const m = /(\d+)\.webp/.exec(url || ''); return m && AUTH[m[1]] ? 'Ảnh: ' + AUTH[m[1]] + ' / Unsplash' : ''; };
const canvasThumb = (title, color, variant, label, img) => `<canvas class="thumb" width="640" height="360" data-t="${esc(title)}" data-c="${color}" data-v="${variant}"${img ? ` data-img="${img}"` : ''}></canvas><span class="cap">${label}</span>`;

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


function gen(t) {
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
      return head('Bản dựng video', topic) + `<div class="vid"><div class="vid-scr" style="--c:${col}"><b>▶</b><span>${esc(topic)}</span><em>${tc(s)}</em></div></div>` + table(['Timecode', 'Phân đoạn', 'Hình ảnh', 'Nhạc', 'SFX'], segs)
        + kpis([['Thời lượng', tc(s)], ['Độ phân giải', '1920×1080 · 30fps'], ['Phụ đề', 'Tiếng Việt'], ['Tệp', `${p.code}_${ver}.mp4`]]); }
    case 'thumb': return head('Thumbnail', topic) + `<div class="thumbs">${[0, 1, 2].map(i => `<figure>${canvasThumb(topic, col, i, `Phương án ${'ABC'[i]} · CTR dự đoán ${(rr(5.2, 9.4)).toFixed(1)}%`, cover(p, i))}</figure>`).join('')}</div>`;
    case 'seo': { const title = pick([`${topic} | Sự thật bất ngờ`, `${topic} (Ai cũng nên xem)`, `${topic} – Bạn đã biết chưa?`]).slice(0, 70);
      return head('Gói SEO & lịch đăng', topic) + `<p><b>Tiêu đề:</b> ${esc(title)}</p><p><b>Mô tả:</b> ${esc(topic)} – video thuộc chuyên mục ${esc(team.short)} của 3S Media. Xem đến cuối để biết chi tiết thú vị nhất! #3SMedia #${team.id}</p>`
        + `<p><b>Tag:</b> ${[topic, team.short, '3S Media', 'kiến thức', 'xu hướng'].map(x => `<span class="tag">${esc(x)}</span>`).join(' ')}</p>` + table(['Chương', 'Mốc'], [['Mở đầu', '00:00'], ['Phần chính', '01:20'], ['Cao trào', '06:10'], ['Kết', '10:40']])
        + `<p>🕖 Hẹn giờ đăng: <b>${pick(['19:00', '20:00', '11:30'])}</b> ${pick(['Thứ Ba', 'Thứ Năm', 'Thứ Bảy'])} · khung giờ người xem hoạt động cao nhất.</p>`; }
    case 'publish': { const v = Math.round(rr(38e3, 140e3)), ctr = rr(5, 9.5), hrs = Array.from({ length: 12 }, (_, i) => Math.round(v / 12 * (1.6 - i * .09) * rr(.8, 1.2)));
      return head('Báo cáo sau đăng 48 giờ', topic) + kpis([['Lượt xem', fmtN(v), v >= 5e4 ? 'Đạt KPI 50K' : 'Dưới KPI', v >= 5e4], ['CTR', ctr.toFixed(1) + '%', ctr >= 6 ? '≥ 6%' : '< 6%', ctr >= 6], ['Giữ chân', Math.round(rr(48, 70)) + '%'], ['Đăng ký mới', '+' + fmtN(v * rr(.006, .015))], ['Thích', fmtN(v * rr(.03, .06))], ['Bình luận', fmtN(v * rr(.002, .006))]])
        + `<p class="muted">Lượt xem theo từng 4 giờ</p>` + bars(hrs, col); }
    /* ----- ads ----- */
    case 'insight': return head('Insight & thông điệp', topic) + `<p><b>Insight:</b> ${pick(['Khách hàng trẻ muốn trải nghiệm nhanh, đẹp, đáng chia sẻ.', 'Người mua ngại thử sản phẩm mới nếu chưa có đánh giá thật.', 'Dịp lễ ai cũng tìm món quà vừa túi tiền mà vẫn tinh tế.'])}</p><p><b>Big idea:</b> “${esc(pick(['Chạm là mê', 'Vui trọn từng khoảnh khắc', 'Chọn xanh, sống khỏe']))}”</p><p><b>Thông điệp chính:</b> ${esc(topic)} – ưu đãi rõ ràng, hình ảnh tươi sáng, kêu gọi mua ngay.</p>` + table(['Nhóm khách', 'Độ tuổi', 'Kênh chính'], [['Sinh viên', '18–24', 'TikTok'], ['Nhân viên văn phòng', '24–35', 'Facebook, Instagram'], ['Gia đình trẻ', '28–40', 'YouTube, Zalo']]);
    case 'kv': return head('Key visual & TVC', topic) + `<div class="thumbs">${[0, 1].map(i => `<figure>${canvasThumb(topic, col, i + 3, i ? 'Banner 1200×628' : 'Key visual chính', cover(p, i))}</figure>`).join('')}</div>` + table(['Cảnh', 'Thời lượng', 'Mô tả'], [['1', '0–3s', 'Logo + sản phẩm nổi bật'], ['2', '3–10s', 'Khách hàng dùng sản phẩm'], ['3', '10–15s', 'Ưu đãi + kêu gọi hành động']]);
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
    case 'post': return head('Hậu kỳ & highlight', topic) + `<div class="thumbs">${[0, 1, 2].map(i => `<figure>${canvasThumb(topic, col, i, 'Highlight ' + (i + 1) + ' · ' + tc(rr(30, 90)), cover(p, i + 1))}</figure>`).join('')}</div>`;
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
    case 'record': return head('Video bài học', topic) + `<div class="vid"><div class="vid-scr" style="--c:${col}"><b>▶</b><span>${esc(topic)}</span><em>${Math.round(rr(18, 32))} bài</em></div></div>` + kpis([['Tổng thời lượng', Math.round(rr(6, 14)) + ' giờ'], ['Định dạng', '1080p + phụ đề']]);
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
  const x = cv.getContext('2d'), W_ = cv.width, H = cv.height, c = cv.dataset.c, v = +cv.dataset.v, t = cv.dataset.t;
  if (im) {
    /* real photo, cover-fit, each variant framed a little differently, then a dark wash on the left for the title */
    const z = 1 + (v % 3) * .12, s = Math.max(W_ / im.width, H / im.height) * z, w = im.width * s, h = im.height * s, ox = (W_ - w) * [.5, 0, 1, .5, .2][v % 5], oy = (H - h) * .5;
    x.drawImage(im, ox, oy, w, h);
    const g = x.createLinearGradient(0, 0, W_, 0); g.addColorStop(0, 'rgba(8,10,20,.88)'); g.addColorStop(.55, 'rgba(8,10,20,.45)'); g.addColorStop(1, 'rgba(8,10,20,0)'); x.fillStyle = g; x.fillRect(0, 0, W_, H);
    const g2 = x.createLinearGradient(0, H * .55, 0, H); g2.addColorStop(0, 'rgba(0,0,0,0)'); g2.addColorStop(1, c + 'aa'); x.fillStyle = g2; x.fillRect(0, H * .55, W_, H * .45);
    x.fillStyle = c; x.fillRect(0, 0, 10, H);
  } else {
    const g = x.createLinearGradient(0, 0, W_, H); g.addColorStop(0, v % 2 ? '#0f172a' : c); g.addColorStop(1, v % 2 ? c : '#111827'); x.fillStyle = g; x.fillRect(0, 0, W_, H);
    for (let i = 0; i < 26; i++) { x.fillStyle = `rgba(255,255,255,${.03 + (i % 5) * .012})`; x.beginPath(); x.arc((i * 97 + v * 53) % W_, (i * 61 + v * 31) % H, 8 + (i * 7) % 40, 0, 7); x.fill(); }
  }
  const words = t.toUpperCase().split(' '), lines = []; let l = ''; words.forEach(w => { if ((l + ' ' + w).trim().length > 14) { lines.push(l.trim()); l = w; } else l += ' ' + w; }); lines.push(l.trim());
  x.textBaseline = 'top'; x.font = '900 46px "Be Vietnam Pro",sans-serif'; x.lineJoin = 'round'; lines.slice(0, 3).forEach((s, i) => { x.lineWidth = 10; x.strokeStyle = '#000'; x.strokeText(s, 30, 66 + i * 56); x.fillStyle = i === 1 ? '#FE9E1D' : '#fff'; x.fillText(s, 30, 66 + i * 56); });
  x.fillStyle = '#FE9E1D'; x.fillRect(30, H - 62, 150, 36); x.fillStyle = '#111'; x.font = '800 20px sans-serif'; x.fillText(v >= 3 ? 'ƯU ĐÃI 30%' : '3S MEDIA', 42, H - 55);
  if (v < 3) { x.fillStyle = 'rgba(0,0,0,.8)'; x.fillRect(W_ - 84, H - 44, 66, 28); x.fillStyle = '#fff'; x.font = '700 17px sans-serif'; x.fillText(['12:48', '09:31', '15:06'][v % 3], W_ - 76, H - 39); }
}
G.W3SGen = { gen, paintThumbs, fmtN, cover, teamCover, coverCredit };
})(window);
