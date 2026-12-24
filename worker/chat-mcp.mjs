/* 3S Work chat + MCP endpoint (Cloudflare Worker side).
   Chat:  GET  /api/work/chat?since=ID   (x-work-key) – newest 400 messages, or those after ID
          POST /api/work/chat {ch, who, text} (x-work-key)
   MCP:   POST /api/mcp  (x-work-key or Authorization: Bearer <code>) – Streamable HTTP, JSON responses only.
          Read-only tools over the shared state, plus one tool that posts a chat message as "Trợ lý AI".
   Channels: all · team:<team> · p:<project> · dm:<a>|<b> (ids sorted). Anyone holding the company code can read every
   channel, the same trust model as the rest of 3S Work; the page only lists the channels a role belongs to. */
import { opsState, opsTask, tokenOf } from './ops.mjs';
import '../public/work-selectors.js';

const W = globalThis.W3S, Q = globalThis.W3SSel;
const HDR = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' };
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: HDR });
const cut = (v, n) => String(v ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, n);
const CH_RE = /^(all|team:[a-z0-9]{1,8}|p:p\d{1,7}|dm:[a-z0-9-]{1,12}\|[a-z0-9-]{1,12})$/;
const MAX_TEXT = 1000, KEEP = 6000;

let ready = false;
async function table(db) {
  if (ready) return;
  await db.batch([db.prepare('CREATE TABLE IF NOT EXISTS work_chat (id INTEGER PRIMARY KEY AUTOINCREMENT, at INTEGER NOT NULL, ch TEXT NOT NULL, who TEXT NOT NULL, text TEXT NOT NULL)'),
    db.prepare('CREATE INDEX IF NOT EXISTS work_chat_ch ON work_chat (ch, id)')]);
  ready = true;
}
export function validChannel(ch, who) {
  if (!CH_RE.test(ch)) return false;
  if (ch.startsWith('team:')) return !!W.TEAM[ch.slice(5)];
  if (ch.startsWith('dm:')) { const [a, b] = ch.slice(3).split('|'); return a < b && !!W.PERSON[a] && !!W.PERSON[b] && (who === 'ai' || who === a || who === b); }
  return true;
}
async function post(db, ch, who, text) {
  await table(db);
  const r = await db.prepare('INSERT INTO work_chat (at, ch, who, text) VALUES (?, ?, ?, ?)').bind(Date.now(), ch, who, text).run();
  const id = r.meta.last_row_id;
  if (id % 200 === 0) await db.prepare('DELETE FROM work_chat WHERE id <= ?').bind(id - KEEP).run();
  return id;
}

export async function chat(req, env) {
  const db = env.DB, u = new URL(req.url);
  await table(db);
  if (req.method === 'GET') {
    const since = Math.max(0, parseInt(u.searchParams.get('since'), 10) || 0);
    /* private messages only for the role that asks; without a role, none. (Roles in the shared simulation are chosen, not proven: real privacy is in real operation) */
    const me = cut(u.searchParams.get('who'), 12), mine = "(substr(ch, 1, 3) <> 'dm:' OR instr('|' || substr(ch, 4) || '|', '|' || ?1 || '|') > 0)", as = W.PERSON[me] ? me : '-';
    const rs = since ? await db.prepare(`SELECT id, at, ch, who, text FROM work_chat WHERE id > ?2 AND ${mine} ORDER BY id LIMIT 300`).bind(as, since).all()
      : await db.prepare(`SELECT id, at, ch, who, text FROM (SELECT * FROM work_chat WHERE ${mine} ORDER BY id DESC LIMIT 400) ORDER BY id`).bind(as).all();
    return json({ ok: true, msgs: rs.results, now: Date.now() });
  }
  if (req.method === 'POST') {
    const t = await req.text(); if (t.length > 4096) return json({ ok: false, error: 'too_large' });
    let b; try { b = JSON.parse(t); } catch { return json({ ok: false, error: 'bad_json' }); }
    const ch = cut(b && b.ch, 40), who = cut(b && b.who, 12), text = cut(b && b.text, MAX_TEXT);
    if (!W.PERSON[who]) return json({ ok: false, error: 'bad_who' });
    if (!text) return json({ ok: false, error: 'bad_text' });
    if (!validChannel(ch, who)) return json({ ok: false, error: 'bad_channel' });
    return json({ ok: true, id: await post(db, ch, who, text) });
  }
  return json({ ok: false, error: 'not_found' }, 404);
}

/* ---------------- MCP ---------------- */
const TOOLS = [
  { name: 'tong_quan', description: 'Tổng quan 3S Work: số việc theo trạng thái, việc trễ hạn, dự án đang chạy, theo từng nhóm.', inputSchema: { type: 'object', properties: {} } },
  { name: 'tim_viec', description: 'Tìm công việc. Lọc theo từ khoá (mã CV-, tên bước, chủ đề dự án, tên người), nhóm, trạng thái, người thực hiện, chỉ việc trễ. Trả tối đa 40 việc.',
    inputSchema: { type: 'object', properties: { tu_khoa: { type: 'string' }, nhom: { type: 'string', description: 'mã nhóm, ví dụ th, gm, ads' }, trang_thai: { type: 'string', enum: ['new', 'doing', 'review', 'rework', 'done', 'open'] }, nguoi: { type: 'string', description: 'tên hoặc mã nhân sự' }, chi_tre_han: { type: 'boolean' } } } },
  { name: 'chi_tiet_viec', description: 'Chi tiết một công việc theo mã (ví dụ CV-0123): các bước, checklist, bình luận, lịch sử.', inputSchema: { type: 'object', properties: { ma: { type: 'string' } }, required: ['ma'] } },
  { name: 'du_an', description: 'Danh sách dự án hoặc chi tiết một dự án (mã DA-xxx hoặc từ khoá chủ đề) kèm tiến độ từng bước.', inputSchema: { type: 'object', properties: { ma_hoac_tu_khoa: { type: 'string' }, chi_dang_chay: { type: 'boolean' } } } },
  { name: 'khoi_luong', description: 'Khối lượng việc từng nhân sự: số việc đang mở, đang trễ, phải duyệt; ai quá tải, ai rảnh.', inputSchema: { type: 'object', properties: { nhom: { type: 'string' } } } },
  { name: 'lich_dang', description: 'Lịch đăng video lên các kênh YouTube của công ty: kênh, giờ đăng, trạng thái (đã đăng, sẵn sàng, đang làm, nguy cơ trễ, quá giờ đăng, chưa xếp lịch). Mặc định từ 7 ngày trước đến 14 ngày tới, kèm video chưa xếp lịch.', inputSchema: { type: 'object', properties: { kenh: { type: 'string', description: 'Tên kênh, có thể viết một phần' }, nhom: { type: 'string' }, so_ngay_toi: { type: 'number' } } } },
  { name: 'nhan_su', description: 'Danh sách nhóm và nhân sự (mã, tên, chức danh, nhóm).', inputSchema: { type: 'object', properties: { nhom: { type: 'string' } } } },
  { name: 'doc_chat', description: 'Đọc tin nhắn gần nhất của một kênh chat: all, team:<mã nhóm>, p:<mã dự án nội bộ>.', inputSchema: { type: 'object', properties: { kenh: { type: 'string' }, so_tin: { type: 'number' } }, required: ['kenh'] } },
  { name: 'gui_tin_nhan', description: 'Gửi một tin nhắn vào kênh chat chung (all) hoặc kênh nhóm (team:<mã nhóm>) dưới tên "Trợ lý AI". Không gửi được tin riêng.', inputSchema: { type: 'object', properties: { kenh: { type: 'string' }, noi_dung: { type: 'string' } }, required: ['kenh', 'noi_dung'] } }
];
const fold = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
const ST = { new: 'Chờ nhận', doing: 'Đang làm', review: 'Chờ duyệt', rework: 'Cần sửa', done: 'Hoàn thành' };
const d = ts => ts ? new Date(ts + 7 * 3600e3).toISOString().slice(0, 16).replace('T', ' ') : null;

async function state(db) {
  const b = await db.prepare('SELECT body FROM work_state WHERE id = 1').first();
  if (!b || !b.body) throw new Error('Chưa có dữ liệu chung: mở 3S Work trên trình duyệt một lần để khởi tạo.');
  const S = JSON.parse(b.body); W.applyNames(S.names); return S;
}
function who(S, q) { if (!q) return null; if (W.PERSON[q]) return q; const f = fold(q); const p = W.PEOPLE.find(x => fold(x.name) === f) || W.PEOPLE.find(x => fold(x.name).includes(f)); return p ? p.id : '__none'; }
function brief(S, t) { const p = S.projects.find(x => x.id === t.pid) || {};
  return { ma: t.code, buoc: t.title.split(' · ')[0], du_an: (p.code || '') + ' · ' + (p.topic || ''), nhom: (W.TEAM[t.team] || {}).short, thuc_hien: W.nm(t.assignee), duyet: t.reviewer ? W.nm(t.reviewer) : null,
    trang_thai: ST[t.status], tien_do: Math.round(t.status === 'done' || t.status === 'review' ? 100 : t.progress), han: d(t.due), tre_han: t.status !== 'done' && S.clock > t.due, xong_luc: d(t.done) }; }

async function callTool(env, name, a, tk) {
  const db = env.DB; a = a || {};
  if (tk) { if (name === 'gui_tin_nhan' || name === 'doc_chat') throw new Error('Tài khoản tích hợp này chỉ được đọc dự án và công việc.'); if (tk.team) a = { ...a, nhom: tk.team }; }
  if (name === 'nhan_su') return W.TEAMS.filter(t => !a.nhom || t.id === a.nhom).map(t => ({ nhom: t.id, ten: t.name, nhan_su: W.members(t.id).map(p => ({ ma: p.id, ten: p.name, chuc_danh: p.title })) }));
  if (name === 'doc_chat') { const ch = cut(a.kenh, 40); if (!CH_RE.test(ch) || ch.startsWith('dm:')) throw new Error('Kênh không hợp lệ (tin riêng không đọc được qua MCP).'); await table(db);
    const n = Math.max(1, Math.min(100, Math.round(+a.so_tin || 30)));
    const rs = await db.prepare('SELECT at, who, text FROM (SELECT * FROM work_chat WHERE ch = ? ORDER BY id DESC LIMIT ?) ORDER BY id').bind(ch, n).all();
    return rs.results.map(m => ({ luc: d(m.at), nguoi: m.who === 'ai' ? 'Trợ lý AI' : W.nm(m.who), noi_dung: m.text })); }
  if (name === 'gui_tin_nhan') { const ch = cut(a.kenh, 40), text = cut(a.noi_dung, MAX_TEXT);
    if (!(ch === 'all' || (ch.startsWith('team:') && W.TEAM[ch.slice(5)]))) throw new Error('Chỉ gửi được vào kênh all hoặc team:<mã nhóm>.');
    if (!text) throw new Error('Nội dung trống.');
    return { da_gui: true, id: await post(db, ch, 'ai', text) }; }
  const S = tk ? await opsState(db, tk, Date.now()) : await state(db), late = t => t.status !== 'done' && S.clock > t.due;
  if (name === 'tong_quan') { const open = S.tasks.filter(t => t.status !== 'done');
    return { gio_cong_ty: d(S.clock), viec_dang_mo: open.length, theo_trang_thai: Object.fromEntries(Object.keys(ST).map(k => [ST[k], S.tasks.filter(t => t.status === k).length])), tre_han: open.filter(late).length,
      du_an_dang_chay: S.projects.filter(p => p.status !== 'done').length, du_an_da_nghiem_thu: S.projects.filter(p => p.status === 'done').length,
      theo_nhom: W.TEAMS.map(t => ({ nhom: t.id, ten: t.short, dang_mo: open.filter(x => x.team === t.id).length, tre: open.filter(x => x.team === t.id && late(x)).length })) }; }
  if (name === 'tim_viec') { const k = fold(a.tu_khoa), pid = who(S, a.nguoi);
    const l = S.tasks.filter(t => (!a.nhom || t.team === a.nhom) && (!a.trang_thai || (a.trang_thai === 'open' ? t.status !== 'done' : t.status === a.trang_thai)) && (!pid || t.assignee === pid || t.reviewer === pid) && (!a.chi_tre_han || late(t))
      && (!k || fold(t.code + ' ' + t.title + ' ' + W.nm(t.assignee)).includes(k))).sort((x, y) => x.due - y.due);
    return { tong: l.length, viec: l.slice(0, 40).map(t => brief(S, t)) }; }
  if (name === 'chi_tiet_viec') { const c = String(a.ma || '').toUpperCase().replace(/^CV-?/, ''), t0 = S.tasks.find(x => x.code === 'CV-' + c.padStart(4, '0')), t = t0 && tk ? await opsTask(db, t0) : t0;
    if (!t) throw new Error('Không tìm thấy việc ' + a.ma);
    return { ...brief(S, t), nguoi_giao: W.nm(t.creator), so_lan_sua: t.rev, checklist: t.checklist.map(x => (x.ok ? '[x] ' : '[ ] ') + x.t),
      binh_luan: t.comments.slice(-15).map(x => ({ luc: d(x.at), nguoi: W.nm(x.who), noi_dung: x.text })), lich_su: t.hist.map(h => ({ luc: d(h.at), nguoi: W.nm(h.who), trang_thai: ST[h.s] })) }; }
  if (name === 'du_an') { const k = fold(a.ma_hoac_tu_khoa);
    const l = S.projects.filter(p => (!a.chi_dang_chay || p.status !== 'done') && (!k || fold(p.code + ' ' + p.topic).includes(k)));
    if (l.length === 1 || (k && l.length && fold(l[0].code) === k)) { const p = l[0], ts = S.tasks.filter(t => t.pid === p.id);
      return { ma: p.code, chu_de: p.topic, nhom: W.TEAM[p.team].short, nguoi_giao: W.nm(p.owner), truong_nhom: W.nm(p.lead), muc_tieu: p.goal, trang_thai: W.PSTATUS[p.status], han: d(p.due), kpi_dat: p.result ? p.result.kpi : null,
        cac_buoc: ts.map(t => brief(S, t)) }; }
    return { tong: l.length, du_an: l.slice(-40).reverse().map(p => ({ ma: p.code, chu_de: p.topic, nhom: W.TEAM[p.team].short, trang_thai: W.PSTATUS[p.status], han: d(p.due) })) }; }
  if (name === 'lich_dang') { const days = Math.max(1, Math.min(60, Math.round(+a.so_ngay_toi || 14))), k = fold(a.kenh); let ps = S.projects;
    if (tk) { const code = new Map(ps.map(p => [p.id, p.code])), r = await db.prepare("SELECT p.data FROM ops_projects p WHERE (?1 = '' OR p.team = ?1) AND p.data ->> 'tpl' = 'video' AND (p.status <> 'done' OR p.done > ?2) ORDER BY p.no DESC LIMIT 400").bind(tk.team || '', S.clock - 60 * 864e5).all(); ps = r.results.map(x => JSON.parse(x.data)).map(p => ({ ...p, code: code.get(p.id) })); }
    return W.reading({ ...S, projects: ps }, () => { const l = ps.filter(p => !p.archived && (!a.nhom || p.team === a.nhom)).map(p => ({ p, x: W.postOf(p) })).filter(({ p, x }) => x && (!k || fold(W.channelName(x.channel)).includes(k)) && (x.at ? x.at > S.clock - 7 * 864e5 && x.at < S.clock + days * 864e5 : p.status !== 'done')).sort((u, v) => (u.x.at || 9e15) - (v.x.at || 9e15));
      return { gio_cong_ty: d(S.clock), tong: l.length, lich: l.slice(0, 60).map(({ p, x }) => ({ kenh: W.channelName(x.channel), gio_dang: d(x.at), trang_thai: Q.POST[Q.postState(x, S.clock)], video: p.topic, ma: p.code, nhom: (W.TEAM[p.team] || {}).short, dang_o_buoc: x.live || !x.cur ? null : x.cur.title.split(' · ')[0], nguoi_lam: x.live || !x.cur ? null : W.nm(x.cur.assignee), lien_ket: x.url || null })) }; }); }
  if (name === 'khoi_luong') return W.TEAMS.filter(t => !a.nhom || t.id === a.nhom).flatMap(t => W.members(t.id).map(p => { const o = S.tasks.filter(x => x.assignee === p.id && x.status !== 'done'), lt = o.filter(late).length, rv = S.tasks.filter(x => x.reviewer === p.id && x.status === 'review').length;
    return { nhom: t.short, ten: p.name, chuc_danh: p.title, dang_mo: o.length, tre: lt, phai_duyet: rv, danh_gia: o.length >= 5 || lt >= 2 ? 'Quá tải' : !o.length && !rv ? 'Đang rảnh' : 'Vừa sức' }; }));
  throw new Error('Không có công cụ ' + name);
}

const rpc = (id, result) => ({ jsonrpc: '2.0', id, result });
const rpcErr = (id, code, message) => ({ jsonrpc: '2.0', id: id ?? null, error: { code, message } });
export async function mcp(req, env, keyOk) {
  /* a 3so_… token reads real operation with the rights it was given; the company code keeps reading the shared simulation only */
  const k = req.headers.get('x-work-key') || (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, ''), tk = k.startsWith('3so_') ? await tokenOf(req, env, Date.now()) : null;
  if (!tk && !keyOk(env, k)) return new Response(JSON.stringify({ error: 'unauthorized' }), { status: 401, headers: { ...HDR, 'www-authenticate': 'Bearer' } });
  if (req.method !== 'POST') return new Response(null, { status: 405, headers: { allow: 'POST' } });
  const t = await req.text(); if (t.length > 32768) return json(rpcErr(null, -32600, 'too large'), 413);
  let m; try { m = JSON.parse(t); } catch { return json(rpcErr(null, -32700, 'parse error')); }
  const one = async x => {
    if (!x || x.jsonrpc !== '2.0' || typeof x.method !== 'string') return rpcErr(x && x.id, -32600, 'invalid request');
    if (x.id === undefined) return null; /* notification, e.g. notifications/initialized */
    if (x.method === 'initialize') return rpc(x.id, { protocolVersion: (x.params && x.params.protocolVersion) || '2025-06-18', capabilities: { tools: { listChanged: false } },
      serverInfo: { name: '3s-work', title: '3S Work', version: '1.0.0' }, instructions: (tk ? 'Dữ liệu vận hành thật, chỉ đọc. ' : 'Dữ liệu mô phỏng dùng chung. ') + 'Dữ liệu dự án và công việc của 3S Group (tiếng Việt). Giờ hiển thị theo giờ Việt Nam. Dùng tong_quan trước, rồi tim_viec / du_an / khoi_luong.' });
    if (x.method === 'ping') return rpc(x.id, {});
    if (x.method === 'tools/list') return rpc(x.id, { tools: tk ? TOOLS.filter(t => !['doc_chat', 'gui_tin_nhan'].includes(t.name)) : TOOLS });
    if (x.method === 'tools/call') { const p = x.params || {};
      try { const r = await callTool(env, p.name, p.arguments, tk); return rpc(x.id, { content: [{ type: 'text', text: JSON.stringify(r, null, 1) }] }); }
      catch (e) { return rpc(x.id, { content: [{ type: 'text', text: 'Lỗi: ' + (e && e.message || 'không rõ') }], isError: true }); } }
    return rpcErr(x.id, -32601, 'method not found');
  };
  if (Array.isArray(m)) { const out = (await Promise.all(m.map(one))).filter(Boolean); return out.length ? json(out) : new Response(null, { status: 202 }); }
  const r = await one(m); return r ? json(r) : new Response(null, { status: 202 });
}
