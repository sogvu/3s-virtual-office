/* Builds the daily work summary text sent to Zalo (plain text, at most 2000 characters).
   The same code is inlined into index.html for the in-app preview, so keep it dependency-free. */
export const ZALO_MAX = 2000;
const DOW = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
const ICON = { 'Hoàn tất': '✅', 'Đang chạy': '⏳', 'Đã dừng': '⛔', done: '✅', run: '⏳', stop: '⛔' };

export function vnDate(d = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
}
export function vnHour(d = new Date()) {
  return Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', hourCycle: 'h23' }).format(d));
}
const hm = ms => new Intl.DateTimeFormat('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(ms));
const cut = (s, n) => { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; };

/* merge the journals of every device that reported on the same day */
export function mergeJournals(list) {
  const out = { videos: [], goals: [], monthly: [], people: {}, events: 0, first: 0, last: 0, devices: 0 };
  for (const j of list || []) {
    if (!j || typeof j !== 'object') continue;
    out.devices++;
    for (const v of j.videos || []) out.videos.push(v);
    for (const g of j.goals || []) out.goals.push(g);
    for (const m of j.monthly || []) out.monthly.push(m);
    for (const [k, n] of Object.entries(j.people || {})) out.people[k] = (out.people[k] || 0) + (Number(n) || 0);
    out.events += Number(j.events) || 0;
    if (j.first && (!out.first || j.first < out.first)) out.first = j.first;
    if (j.last && j.last > out.last) out.last = j.last;
  }
  out.videos.sort((a, b) => (a.t0 || 0) - (b.t0 || 0));
  out.goals.sort((a, b) => (a.t0 || 0) - (b.t0 || 0));
  out.monthly.sort((a, b) => (a.at || 0) - (b.at || 0));
  return out;
}

const bar = (n, d, w = 10) => { const p = d ? n / d : 0, k = Math.round(p * w); return '▰'.repeat(k) + '▱'.repeat(w - k) + ' ' + Math.round(p * 100) + '%'; };
const delta = (a, b) => (b == null ? '' : a > b ? ` (▲${a - b})` : a < b ? ` (▼${b - a})` : ' (=)');
const mins = (a, b) => { if (!a || !b || b < a) return ''; const m = Math.round((b - a) / 60000); return m < 1 ? '<1 phút' : m < 60 ? m + ' phút' : Math.floor(m / 60) + ' giờ ' + (m % 60) + ' phút'; };
const LINE = '━━━━━━━━━━━━━━━━━━';
const MEDAL = ['🥇', '🥈', '🥉', '4.', '5.'];

export function buildSummary(journals, date, opts = {}) {
  const J = mergeJournals(journals);
  const P = opts.prev ? mergeJournals(opts.prev) : null;
  const [y, m, d] = String(date).split('-').map(Number);
  const dow = DOW[new Date(Date.UTC(y, m - 1, d, 12)).getUTCDay()];
  const org = opts.org || '3S GROUP';
  const vDone = J.videos.filter(v => v.status === 'Hoàn tất').length, vRun = J.videos.filter(v => v.status === 'Đang chạy').length, vStop = J.videos.filter(v => v.status === 'Đã dừng').length;
  const gDone = J.goals.filter(g => g.status === 'done').length;
  const pvDone = P ? P.videos.filter(v => v.status === 'Hoàn tất').length : null, pgDone = P ? P.goals.filter(g => g.status === 'done').length : null;
  const render = (nv, ng, np, rep) => {
    const L = [`🏢 ${org} · BÁO CÁO NGÀY`, `📅 ${dow}, ${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}/${y}`, LINE, ''];
    const total = J.videos.length + J.goals.length + J.monthly.length;
    if (!total) {
      L.push('📭 Hôm nay văn phòng chưa ghi nhận công việc nào.', '', '💡 Mở văn phòng 3S, bật "Tự động" hoặc giao mục tiêu cho AI Agent để có số liệu.');
    } else {
      /* overview */
      L.push('📌 TỔNG QUAN');
      if (J.videos.length) L.push(`▸ Video xong: ${vDone}/${J.videos.length}${delta(vDone, pvDone)}`, `   ${bar(vDone, J.videos.length)}`);
      if (J.goals.length) L.push(`▸ Mục tiêu AI: ${gDone}/${J.goals.length}${delta(gDone, pgDone)}`, `   ${bar(gDone, J.goals.length)}`);
      if (J.first) L.push(`▸ Giờ hoạt động: ${hm(J.first)}–${hm(J.last || J.first)}`, `▸ Sự kiện ghi nhận: ${J.events}${J.devices > 1 ? ' · ' + J.devices + ' máy' : ''}`);
      L.push('');
      /* videos */
      if (J.videos.length) {
        L.push('🎬 SẢN XUẤT VIDEO', `✅ ${vDone} xong · ⏳ ${vRun} đang làm · ⛔ ${vStop} dừng`);
        const teams = {};
        for (const v of J.videos) teams[v.teamName || v.team || '?'] = (teams[v.teamName || v.team || '?'] || 0) + 1;
        L.push('Nhóm: ' + Object.entries(teams).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${cut(k, 16)} ${n}`).join(' · '));
        const show = [...J.videos].sort((a, b) => (a.status === 'Hoàn tất' ? 0 : 1) - (b.status === 'Hoàn tất' ? 0 : 1) || (b.t1 || b.t0 || 0) - (a.t1 || a.t0 || 0)).slice(0, nv);
        for (const v of show) L.push(` ${ICON[v.status] || '•'} ${v.code ? v.code + ' · ' : ''}${cut(v.topic, 44)}${v.status === 'Đang chạy' && v.step ? ' — ' + cut(v.step, 20) : ''}`);
        if (J.videos.length > show.length) L.push(` … và ${J.videos.length - show.length} dự án khác`);
        L.push('');
      }
      /* AI agent goals */
      if (J.goals.length) {
        L.push('🤖 AI AGENT');
        J.goals.slice(-ng).forEach((g, i) => {
          L.push(`${i + 1}. ${ICON[g.status] || '•'} ${cut(g.goal, 58)}`);
          const meta = g.tasks ? [`${g.doneTasks || 0}/${g.tasks} việc`, `${g.agents || 0} agent`, mins(g.t0, g.t1)].filter(Boolean).join(' · ') : g.status === 'run' ? 'đang lập kế hoạch' : 'dừng trước khi lập kế hoạch';
          L.push(`   ${meta}`);
          if (g.report && rep) L.push(`   💬 ${cut(g.report, rep)}`);
        });
        if (J.goals.length > ng) L.push(` … và ${J.goals.length - ng} mục tiêu khác`);
        L.push('');
      }
      if (J.monthly.length && rep) {
        const last = J.monthly[J.monthly.length - 1];
        L.push(`📑 BÁO CÁO THÁNG · ${hm(last.at)}`, cut(last.text, rep + 60), '');
      }
      const top = Object.entries(J.people).sort((a, b) => b[1] - a[1]).slice(0, np);
      if (top.length) L.push('🏆 NHÂN SỰ TÍCH CỰC', top.map(([k, n], i) => `${MEDAL[i]} ${cut(k, 20)} · ${n}`).join('\n'), '');
      /* things that need attention */
      const warn = [];
      if (vStop) warn.push(`${vStop} video dừng giữa chừng${J.videos.filter(v => v.status === 'Đã dừng').slice(0, 3).map(v => v.code).filter(Boolean).length ? ': ' + J.videos.filter(v => v.status === 'Đã dừng').slice(0, 3).map(v => v.code).filter(Boolean).join(', ') : ''}`);
      const gStop = J.goals.filter(g => g.status === 'stop').length;
      if (gStop) warn.push(`${gStop} mục tiêu AI đã dừng, chưa có báo cáo`);
      if (vRun) warn.push(`${vRun} video còn đang làm, theo dõi tiếp`);
      if (warn.length) L.push('⚠️ CẦN CHÚ Ý', ...warn.map(w => '• ' + w), '');
    }
    L.push(LINE, opts.footer || '🤖 Bot 3S Office · gửi tự động mỗi ngày', '/baocao · /sanpham · /huy');
    return L.join('\n').replace(/\n{3,}/g, '\n\n');
  };
  /* shrink the lists until the text fits Zalo's 2000-character limit */
  for (const a of [[8, 4, 5, 160], [6, 3, 5, 120], [5, 3, 3, 90], [4, 2, 3, 70], [3, 2, 3, 0], [2, 1, 3, 0], [0, 1, 0, 0], [0, 0, 0, 0]]) {
    const t = render(...a);
    if (t.length <= ZALO_MAX) return t;
  }
  return render(0, 0, 0, 0).slice(0, ZALO_MAX - 1) + '…';
}
