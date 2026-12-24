/* Builds the messages the Zalo bot sends: plain text (at most 2000 characters) plus the style runs Zalo draws (bold, size, colour).
   The styles travel beside the text (text_styles), so a topic that contains * or < can never break the layout, and a client that
   ignores them still shows a clean message. The same code is inlined into index.html for the in-app preview (a test compares the
   two copies), so keep it dependency-free. */
export const ZALO_MAX = 2000;
const DOW = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];

export function vnDate(d = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
}
export function vnHour(d = new Date()) {
  return Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', hourCycle: 'h23' }).format(d));
}
const hm = ms => new Intl.DateTimeFormat('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(ms));
/* shorten at a word, never in the middle of one */
const cut = (s, n) => {
  s = String(s || '').replace(/\s+/g, ' ').trim(); if (s.length <= n) return s;
  const t = s.slice(0, n - 1), i = t.lastIndexOf(' ');
  return (i > n * 0.6 ? t.slice(0, i) : t).replace(/[\s,;:.–-]+$|[\uD800-\uDBFF]$/, '') + '…';
};

const dot = s => (/[.…!?]$/.test(s) ? s : s + '.');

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

/* one message: every line is a list of pieces, a piece is a string or [string, style, …]. Offsets are UTF-16 units, as Zalo counts them */
export const ST = { big: ['b', 'f_20'], head: ['b', 'f_18'], bad: ['b', 'f_18', 'c_db342e'], good: ['b', 'f_18', 'c_15a85f'], b: ['b'], small: ['f_13'] };
export function message(lines) {
  let text = ''; const styles = [];
  lines.forEach((line, i) => {
    if (i) text += '\n';
    for (const p of Array.isArray(line) ? line : [line]) {
      const s = String(Array.isArray(p) ? p[0] : p); if (Array.isArray(p) && s) styles.push({ start: text.length, len: s.length, st: p[1] }); text += s;
    }
  });
  if (text.length > ZALO_MAX) { text = text.slice(0, ZALO_MAX - 1) + '…'; return { text, styles: styles.filter(x => x.start < ZALO_MAX - 1).map(x => ({ ...x, len: Math.min(x.len, ZALO_MAX - 1 - x.start) })) }; }
  return { text, styles };
}

/* one named part ("Kết luận", "Tiếp theo", …) of a report written as "• Tên: nội dung" lines, by the office or by Claude */
const bare = l => l.replace(/[*_#`]+/g, '').replace(/^\s*(?:[•\-–—]|\d+[.)])\s*/, '').trim();
function part(report, name) {
  const l = String(report || '').split('\n').map(bare).filter(Boolean), i = l.findIndex(x => x.toLowerCase().startsWith(name.toLowerCase())); if (i < 0) return '';
  const k = l[i].indexOf(':'); return k < 0 ? '' : l[i].slice(k + 1).trim() || l[i + 1] || '';
}
const firstLine = t => String(t || '').split('\n').map(bare).find(Boolean) || '';

export function buildSummary(journals, date, opts = {}) {
  const J = mergeJournals(journals), P = opts.prev ? mergeJournals(opts.prev) : null, [y, m, d] = String(date).split('-').map(Number);
  const day = `${DOW[new Date(Date.UTC(y, m - 1, d, 12)).getUTCDay()]}, ${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}/${y}`;
  const V = s => J.videos.filter(v => v.status === s), A = s => J.goals.filter(g => g.status === s);
  const done = [...A('done'), ...V('Hoàn tất')], run = [...A('run'), ...V('Đang chạy')], stop = [...V('Đã dừng'), ...A('stop')];
  const was = (list, ok) => (P && list(P).length ? ` (hôm qua ${list(P).filter(x => x.status === ok).length}/${list(P).length})` : '');
  const isGoal = x => 'goal' in x, nameOf = x => (isGoal(x) ? x.goal : x.topic) || x.code || 'Chưa đặt tên';
  const steps = g => (g.tasks ? `${g.doneTasks || 0}/${g.tasks} bước` : ''), about = v => [v.code, v.teamName && 'nhóm ' + cut(v.teamName, 28)].filter(Boolean).join(', ');
  const render = (most, wide, note) => {
    const L = [[[opts.org || '3S GROUP', ST.b]], [['Báo cáo công việc ngày', ST.big]], day, ''];
    /* a heading, the first few items, and how many were left out */
    const list = (title, style, items, more) => {
      if (!items.length) return; L.push([[`${title} (${items.length})`, style]]);
      items.slice(0, most).forEach((x, i) => { L.push([`${i + 1}. `, [cut(nameOf(x), 90), ST.b]]); for (const t of more(x)) if (t) L.push(t); });
      if (most && items.length > most) L.push(`Và ${items.length - most} việc khác.`); L.push('');
    };
    if (!done.length && !run.length && !stop.length && !J.monthly.length) {
      L.push([['Trong ngày chưa ghi nhận công việc nào.', ST.b]], '', 'Văn phòng 3D chỉ ghi nhận khi trang đang mở. Để có số liệu, hãy mở trang rồi bật Tự động hoặc giao mục tiêu cho AI Agent.', '');
    } else {
      /* the result first, in one sentence */
      const say = [done.length ? `${done.length} việc đã xong` : done.length + run.length + stop.length ? 'Chưa việc nào xong' : 'Không có video hay mục tiêu nào', run.length && `${run.length} việc đang làm`, stop.length && `${stop.length} việc cần xem lại`].filter(Boolean).join(', ') + '.';
      L.push([[say, ST.b]], '');
      const top = Object.entries(J.people).sort((a, b) => b[1] - a[1]), best = top.filter(([, n]) => n > 1 && n === top[0][1]), fig = [];
      if (J.goals.length) fig.push(['Mục tiêu AI hoàn thành: ', [`${A('done').length}/${J.goals.length}`, ST.b], was(x => x.goals, 'done')]);
      if (J.videos.length) fig.push(['Video hoàn thành: ', [`${V('Hoàn tất').length}/${J.videos.length}`, ST.b], was(x => x.videos, 'Hoàn tất')]);
      if (J.videos.length > 2) { const t = {}; for (const v of J.videos) { const k = v.teamName || v.team || 'Khác'; t[k] = (t[k] || 0) + 1; } fig.push('Video theo nhóm: ' + Object.entries(t).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${cut(k, 28)} ${n}`).join(', ')); }
      if (top.length) fig.push(['Nhân sự tham gia: ', [`${top.length} người`, ST.b], best.length && best.length <= 3 ? `, nhiều việc nhất: ${best.map(([k]) => cut(k, 24)).join(', ')} (${best[0][1]} việc)` : '']);
      if (fig.length) L.push([['Số liệu chính', ST.head]], ...fig, '');
      /* what needs a decision comes before what went well */
      list('Cần xem lại', ST.bad, stop, x => [isGoal(x) ? `Mục tiêu AI, dừng ${steps(x) ? 'khi xong ' + steps(x) : 'trước khi lập kế hoạch'}` : [about(x), x.step && 'dừng ở bước ' + cut(x.step, 40)].filter(Boolean).join(', ')]);
      list('Đã xong', ST.good, done, x => (isGoal(x) ? (note ? [['Kết luận', part(x.report, 'Kết luận') || x.summary || firstLine(x.report)], ['Tiếp theo', part(x.report, 'Tiếp theo') || part(x.report, 'Quyết định')]].map(([k, t]) => t && dot(`${k}: ${cut(t, wide)}`)) : []) : [about(x)]));
      list('Đang làm', ST.head, run, x => [isGoal(x) ? (steps(x) ? `Mục tiêu AI, đã xong ${steps(x)}` : 'Mục tiêu AI, đang lập kế hoạch') : [about(x), x.step && 'đang ở bước ' + cut(x.step, 40)].filter(Boolean).join(', ')]);
      if (J.monthly.length) {
        const last = J.monthly[J.monthly.length - 1], idea = part(last.text, 'Đề xuất'), gist = idea ? 'Đề xuất: ' + idea : firstLine(last.text);
        L.push([['Báo cáo tháng', ST.head]], `Lập lúc ${hm(last.at)}${J.monthly.length > 1 ? `, bản mới nhất trong ${J.monthly.length} bản` : ''}.`); if (note && gist) L.push(dot(cut(gist, wide))); L.push('');
      }
    }
    const seen = J.first ? `, ghi nhận từ ${hm(J.first)} đến ${hm(J.last || J.first)}${J.devices > 1 ? ` trên ${J.devices} máy` : ''}` : '';
    L.push([[`Số liệu mô phỏng từ văn phòng 3D${seen}.`, ST.small]], [['Gõ /baocao để nhận bản mới nhất.', ST.small]]);
    return message(L);
  };
  /* shorten the lists until the text fits Zalo's 2000-character limit */
  const full = L => L.styles.length && L.text.length < ZALO_MAX;
  for (const a of [[6, 220, 1], [5, 160, 1], [4, 120, 1], [3, 90, 1], [3, 0, 0], [2, 0, 0]]) { const r = render(...a); if (full(r)) return r; }
  return render(0, 0, 0);
}
