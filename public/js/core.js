/* النواة: التخزين المحلي + المزامنة التلقائية */
(function () {
'use strict';
const FIT = window.FIT = window.FIT || {};
const pad = n => String(n).padStart(2, '0');
FIT.$ = (s, r) => (r || document).querySelector(s);
FIT.$$ = (s, r) => Array.from((r || document).querySelectorAll(s));
FIT.esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
FIT.dstr = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
FIT.today = () => FIT.dstr(new Date());
FIT.parseD = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
FIT.addDays = (s, n) => { const d = FIT.parseD(s); d.setDate(d.getDate() + n); return FIT.dstr(d); };
FIT.diffDays = (a, b) => Math.round((FIT.parseD(b) - FIT.parseD(a)) / 864e5);
FIT.num = (v, d) => { const n = parseFloat(String(v == null ? '' : v).replace(/[٠-٩]/g, x => '٠١٢٣٤٥٦٧٨٩'.indexOf(x)).replace(/[,،٬]/g, '').replace(/[^\d.\-]/g, '')); return isNaN(n) ? (d == null ? 0 : d) : n; };
FIT.r0 = n => Math.round(n || 0);
FIT.r1 = n => Math.round((n || 0) * 10) / 10;
FIT.fmt = n => Math.round(n || 0).toLocaleString('en-US');
FIT.uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
FIT.clamp = clamp;

/* ---------- emitter ---------- */
const L = {};
FIT.on = (e, f) => { (L[e] = L[e] || []).push(f); };
FIT.emit = (e, a) => { (L[e] || []).forEach(f => { try { f(a); } catch (x) { console.error(x); } }); };

/* ---------- storage ---------- */
const KEY = 'acc_v1';
let S = { docs: {}, dirty: {} };
try { const j = JSON.parse(localStorage.getItem(KEY) || '{}'); S.docs = j.docs || {}; S.dirty = j.dirty || {}; } catch (e) {}
let pst = null;
function persistNow() { pst = null; try { localStorage.setItem(KEY, JSON.stringify({ docs: S.docs, dirty: S.dirty })); } catch (e) {} }
function persist() { if (!pst) pst = setTimeout(persistNow, 250); }
window.addEventListener('pagehide', () => { if (pst) { clearTimeout(pst); persistNow(); } });
document.addEventListener('visibilitychange', () => { if (document.hidden && pst) { clearTimeout(pst); persistNow(); } });
FIT.get = (id, def) => S.docs[id] || def;
FIT.set = (id, obj) => { obj.u = Date.now(); S.docs[id] = obj; S.dirty[id] = 1; persist(); FIT.emit('data', id); schedulePush(300); };
FIT.allDocs = () => S.docs;
FIT.dirtyCount = () => Object.keys(S.dirty).length;

/* ---------- sync ---------- */
FIT.sync = { state: 'idle' };
const setSync = s => { FIT.sync.state = s; FIT.emit('sync', s); };
let pushing = false, pt = null;
async function api(path, opt) {
  const r = await fetch(path, Object.assign({ credentials: 'same-origin' }, opt));
  if (r.status === 401) { setSync('auth'); FIT.emit('auth'); const e = new Error('auth'); e.status = 401; throw e; }
  if (!r.ok) { const e = new Error('http'); e.status = r.status; try { e.body = await r.json(); } catch (x) {} throw e; }
  return r.json();
}
FIT.api = api;
function schedulePush(ms) { clearTimeout(pt); pt = setTimeout(push, ms); }
async function push() {
  if (pushing) { schedulePush(800); return; }
  if (!Object.keys(S.dirty).length) { if (FIT.sync.state !== 'auth') setSync('ok'); return; }
  pushing = true; setSync('saving');
  try {
    for (const id of Object.keys(S.dirty)) {
      const doc = S.docs[id]; if (!doc) { delete S.dirty[id]; continue; }
      const u0 = doc.u;
      await api('/api/doc/' + encodeURIComponent(id), { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(doc) });
      if (S.docs[id] && S.docs[id].u === u0) delete S.dirty[id];
      persist();
    }
    setSync(Object.keys(S.dirty).length ? 'saving' : 'ok');
    if (Object.keys(S.dirty).length) schedulePush(500);
  } catch (e) {
    if (e.status !== 401) { setSync('offline'); schedulePush(15000); }
  } finally { pushing = false; }
}
FIT.push = push;
FIT.pull = async function () {
  const j = await api('/api/all');
  let changed = false;
  const srv = j.docs || {};
  for (const id of Object.keys(srv)) {
    const d = srv[id], l = S.docs[id];
    if (!l || (d.u || 0) > (l.u || 0)) { S.docs[id] = d; delete S.dirty[id]; changed = true; }
    else if ((l.u || 0) > (d.u || 0)) S.dirty[id] = 1;
  }
  for (const id of Object.keys(S.docs)) if (!(id in srv)) S.dirty[id] = 1;
  persist();
  if (changed) FIT.emit('data', '*');
  FIT.pulled = true;
  push();
  return changed;
};
FIT.login = async pw => {
  const r = await fetch('/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: pw }), credentials: 'same-origin' });
  if (r.status === 429) throw new Error('many');
  if (!r.ok) throw new Error(r.status === 500 ? 'config' : 'bad');
  setSync('idle'); return true;
};
FIT.logout = async () => { try { await fetch('/api/logout', { method: 'POST' }); } catch (e) {} };
window.addEventListener('online', () => schedulePush(200));
window.addEventListener('pagehide', () => {
  for (const id of Object.keys(S.dirty)) { try { fetch('/api/doc/' + encodeURIComponent(id), { method: 'PUT', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(S.docs[id]) }); } catch (e) {} }
});

/* ================= المنطق المالي ================= */
const ym = d => String(d).slice(0, 7);
FIT.ym = ym;
FIT.addMonths = (ymStr, n) => { const [y, m] = ymStr.split('-').map(Number); const d = new Date(y, m - 1 + n, 1); return d.getFullYear() + '-' + pad(d.getMonth() + 1); };
FIT.monthLabel = s => { const M = ['كانون الثاني', 'شباط', 'آذار', 'نيسان', 'أيار', 'حزيران', 'تموز', 'آب', 'أيلول', 'تشرين الأول', 'تشرين الثاني', 'كانون الأول']; const [y, m] = s.split('-').map(Number); return M[m - 1] + ' ' + y; };
FIT.dueDate = (start, i) => { // نفس يوم الشهر، مع ضبط آخر يوم بالشهر
  const [y, m, d] = start.split('-').map(Number); const t = new Date(y, m - 1 + i, 1); const last = new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate();
  return FIT.dstr(new Date(t.getFullYear(), t.getMonth(), Math.min(d, last)));
};
FIT.iqd = n => { n = Math.round(n || 0); return (n < 0 ? '−' : '') + Math.abs(n).toLocaleString('en-US'); };

/* ---------- الإعدادات ---------- */
FIT.cfg = () => { const c = FIT.get('cfg', null) || {}; return Object.assign({ name: 'مهدي كمونة', alertDays: 5, cats: FIT.DEF_CATS, srcs: FIT.DEF_SRCS }, c); };
FIT.saveCfg = c => FIT.set('cfg', c);
FIT.cat = id => { const c = FIT.cfg().cats.find(x => x.id === id); return c || { id, e: '🧾', n: id ? 'فرع محذوف' : 'بدون فرع' }; };
FIT.catColor = id => { const i = FIT.cfg().cats.findIndex(x => x.id === id); return FIT.COLORS[(i < 0 ? 5 : i) % FIT.COLORS.length]; };
FIT.srcName = id => { if (FIT.SYS_SRC[id]) return FIT.SYS_SRC[id]; const s = FIT.cfg().srcs.find(x => x.id === id); return s || { e: '💵', n: 'مصدر محذوف' }; };

/* ---------- المصاريف والواردات (مستند لكل شهر) ---------- */
FIT.monthList = (pre, m) => (FIT.get(pre + '-' + m, { list: [] }).list || []);
FIT.saveMonthList = (pre, m, list) => FIT.set(pre + '-' + m, { list });
FIT.exps = m => FIT.monthList('x', m);
FIT.incs = m => FIT.monthList('i', m);
FIT.upsert = (pre, e) => { // يضيف أو يعدّل، ولو تغيّر الشهر ينقله
  const m = ym(e.d); let found = null;
  for (const id of Object.keys(FIT.allDocs())) if (id.startsWith(pre + '-')) { const l = FIT.allDocs()[id].list || []; if (l.some(x => x.id === e.id)) { found = id.slice(2); break; } }
  if (found && found !== m) FIT.saveMonthList(pre, found, FIT.monthList(pre, found).filter(x => x.id !== e.id));
  const l = FIT.monthList(pre, m).filter(x => x.id !== e.id); l.push(e); l.sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : (a.t || 0) - (b.t || 0));
  FIT.saveMonthList(pre, m, l);
};
FIT.removeEntry = (pre, id) => { for (const k of Object.keys(FIT.allDocs())) if (k.startsWith(pre + '-')) { const l = FIT.allDocs()[k].list || []; if (l.some(x => x.id === id)) FIT.saveMonthList(pre, k.slice(2), l.filter(x => x.id !== id)); } };
FIT.allEntries = pre => { const out = []; for (const k of Object.keys(FIT.allDocs())) if (k.startsWith(pre + '-')) (FIT.allDocs()[k].list || []).forEach(x => out.push(x)); return out; };
FIT.findEntry = (pre, id) => FIT.allEntries(pre).find(x => x.id === id);
FIT.sum = (list, f) => list.reduce((a, x) => a + (f ? f(x) : x.amt || 0), 0);

/* ---------- ديون / أقساط / مطلوب ---------- */
FIT.items = kind => (FIT.get(kind, { list: [] }).list || []);
FIT.saveItems = (kind, list) => FIT.set(kind, { list });
FIT.findItem = id => { for (const k of ['debt', 'inst', 'recv']) { const it = FIT.items(k).find(x => x.id === id); if (it) return Object.assign({ kind: k }, it); } return null; };
FIT.upsertItem = (kind, it) => { const o = Object.assign({}, it); delete o.kind; const l = FIT.items(kind).slice(); const i = l.findIndex(x => x.id === o.id); if (i >= 0) l[i] = o; else l.push(o); FIT.saveItems(kind, l); };
FIT.removeItem = id => { for (const k of ['debt', 'inst', 'recv']) { const l = FIT.items(k); if (l.some(x => x.id === id)) FIT.saveItems(k, l.filter(x => x.id !== id)); } FIT.removeLinkedIncome(id); };
FIT.paid = it => FIT.sum(it.pays || []);
FIT.remain = it => Math.max(0, (it.total || 0) - FIT.paid(it));
FIT.removeLinkedIncome = ref => { for (const k of Object.keys(FIT.allDocs())) if (k.startsWith('i-')) { const l = FIT.allDocs()[k].list || []; if (l.some(x => x.ref === ref)) FIT.saveMonthList('i', k.slice(2), l.filter(x => x.ref !== ref)); } };
// جدول الأقساط الشهرية: يوزّع المدفوع بالترتيب على الأشهر
FIT.sched = it => {
  const n = it.months | 0; if (n < 1 || !it.start) return null;
  const total = it.total || 0, base = it.monthly > 0 ? Math.min(it.monthly, total) : Math.round(total / n); let left = FIT.paid(it); const today = FIT.today(); const rows = [];
  for (let i = 0; i < n; i++) {
    const amt = i === n - 1 ? Math.max(0, total - base * (n - 1)) : base, take = Math.min(amt, Math.max(0, left)); left -= take;
    const due = FIT.dueDate(it.start, i), st = take >= amt - 0.5 ? 'paid' : due < today ? 'late' : take > 0 ? 'part' : 'wait';
    rows.push({ i: i + 1, due, amt, paid: take, rem: amt - take, st: take > 0 && take < amt - 0.5 && due < today ? 'late' : st });
  }
  return rows;
};
FIT.nextDue = it => { // أقرب موعد غير مسدد
  if (FIT.remain(it) <= 0) return null;
  const s = FIT.sched(it); if (s) { const r = s.find(x => x.st !== 'paid'); return r ? { due: r.due, amt: r.rem, n: r.i, of: s.length } : null; }
  return it.due ? { due: it.due, amt: FIT.remain(it) } : null;
};
FIT.lateRows = it => { const s = FIT.sched(it); return s ? s.filter(r => r.st === 'late') : []; };
FIT.isUsd = it => !!it && it.cur === 'USD';
FIT.cfmt = (it, n) => (FIT.isUsd(it) ? '$' : '') + FIT.iqd(n);
FIT.rate = () => FIT.cfg().rate || 1700;
FIT.pRate = (it, p) => FIT.isUsd(it) ? ((p && p.rate) || it.rate || FIT.rate()) : 1;
FIT.totals = () => {
  const o = {}, agg = a => ({ remain: FIT.sum(a, FIT.remain), paid: FIT.sum(a, FIT.paid), total: FIT.sum(a, x => x.total || 0) });
  for (const k of ['debt', 'inst', 'recv']) { const l = FIT.items(k); o[k] = Object.assign(agg(l.filter(x => !FIT.isUsd(x))), { n: l.filter(x => FIT.remain(x) > 0).length, all: l.length, u: agg(l.filter(FIT.isUsd)) }); }
  o.debt_all = o.debt.remain + o.inst.remain; o.debt_all_u = o.debt.u.remain + o.inst.u.remain; return o;
};
FIT.alerts = () => {
  const cfg = FIT.cfg(), lim = cfg.alertDays == null ? 5 : cfg.alertDays, today = FIT.today(), out = [];
  for (const k of ['debt', 'inst', 'recv']) for (const it of FIT.items(k)) {
    const nd = FIT.nextDue(it); if (!nd) continue; const days = FIT.diffDays(today, nd.due);
    if (days > lim) continue;
    const late = FIT.lateRows(it).length;
    out.push({ kind: k, cur: it.cur === 'USD' ? 'USD' : 'IQD', id: it.id, title: it.title, who: it.who, due: nd.due, days, amt: nd.amt, late, sev: days < 0 ? 'bad' : 'warn' });
  }
  return out.sort((a, b) => a.days - b.days);
};

/* ---------- ميزانيات الفروع ---------- */
FIT.budgets = () => FIT.cfg().budgets || {};
FIT.budgetStatus = m => { const b = FIT.budgets(), by = {}; FIT.exps(m).forEach(x => by[x.cat] = (by[x.cat] || 0) + x.amt); return Object.keys(b).filter(k => b[k] > 0).map(k => { const c = FIT.cat(k), sp = by[k] || 0; return { id: k, e: c.e, n: c.n, limit: b[k], spent: sp, pct: sp / b[k] * 100 }; }).sort((a, b) => b.pct - a.pct); };
FIT.budgetAlerts = () => FIT.budgetStatus(FIT.ym(FIT.today())).filter(x => x.pct >= 80).map(x => Object.assign({ sev: x.pct >= 100 ? 'bad' : 'warn' }, x));
FIT.monthTotals = n => { const out = [], cur = FIT.ym(FIT.today()); for (let i = n - 1; i >= 0; i--) { const m = FIT.addMonths(cur, -i); out.push({ m, total: FIT.sum(FIT.exps(m)), n: FIT.exps(m).length }); } return out; };

/* ---------- المخزن ---------- */
FIT.ledger = () => {
  const L = [];
  FIT.allEntries('i').forEach(x => L.push({ t: 'in', d: x.d, amt: x.amt, id: x.id, ttl: FIT.srcName(x.src).n, ic: FIT.srcName(x.src).e, note: x.note, src: x.src, at: x.at || 0 }));
  FIT.allEntries('x').forEach(x => { const c = FIT.cat(x.cat); L.push({ t: 'exp', d: x.d, amt: -x.amt, id: x.id, ttl: c.n, ic: c.e, note: x.note, at: x.at || 0, img: !!x.img }); });
  for (const k of ['debt', 'inst', 'recv']) for (const it of FIT.items(k)) (it.pays || []).forEach(p => { const r = FIT.pRate(it, p), a = Math.round(p.amt * r); L.push({ t: k, d: p.d, amt: k === 'recv' ? a : -a, id: p.id, item: it.id, ttl: (k === 'recv' ? 'استلام من ' : 'تسديد ') + (it.title || ''), ic: FIT.KINDS[k].e, note: FIT.isUsd(it) ? ('$' + FIT.iqd(p.amt) + ' × ' + FIT.iqd(r) + (p.note ? ' · ' + p.note : '')) : p.note, at: p.at || 0 }); });
  return L.sort((a, b) => a.d < b.d ? 1 : a.d > b.d ? -1 : (b.at || 0) - (a.at || 0));
};
FIT.vault = () => { const L = FIT.ledger(); const inn = FIT.sum(L.filter(x => x.amt > 0), x => x.amt), out = -FIT.sum(L.filter(x => x.amt < 0), x => x.amt); return { in: inn, out, bal: inn - out }; };

/* ---------- ملخص للذكاء الاصطناعي ---------- */
FIT.aiData = scope => {
  const today = FIT.today(), cur = ym(today), data = { today, currency: 'IQD' };
  const monthsBack = n => { const a = []; for (let i = 0; i < n; i++) a.push(FIT.addMonths(cur, -i)); return a; };
  const expSummary = () => monthsBack(3).map(m => { const l = FIT.exps(m), by = {}; l.forEach(x => { const n = FIT.cat(x.cat).n; by[n] = (by[n] || 0) + x.amt; }); return { month: m, total: FIT.sum(l), count: l.length, by_category: by, biggest: l.slice().sort((a, b) => b.amt - a.amt).slice(0, 6).map(x => ({ d: x.d, amt: x.amt, cat: FIT.cat(x.cat).n, note: x.note || '' })) }; });
  const itemSummary = k => FIT.items(k).filter(x => FIT.remain(x) > 0 || k === 'recv').map(it => { const nd = FIT.nextDue(it), s = FIT.sched(it); return { title: it.title, who: it.who || '', currency: it.cur === 'USD' ? 'USD' : 'IQD', total: it.total, paid: FIT.paid(it), remaining: FIT.remain(it), months: it.months || 0, monthly: s ? s[0].amt : null, next_due: nd ? nd.due : null, next_amount: nd ? nd.amt : null, late_months: FIT.lateRows(it).length, note: it.note || '' }; });
  const incSummary = () => monthsBack(3).map(m => { const l = FIT.incs(m), by = {}; l.forEach(x => { const n = FIT.srcName(x.src).n; by[n] = (by[n] || 0) + x.amt; }); return { month: m, total: FIT.sum(l), by_source: by }; });
  const v = FIT.vault(), t = FIT.totals();
  if (scope === 'exp' || scope === 'all') data.expenses = expSummary();
  if (scope === 'debt' || scope === 'all') data.debts = itemSummary('debt');
  if (scope === 'inst' || scope === 'all') data.installments = itemSummary('inst');
  if (scope === 'recv' || scope === 'all') data.owed_to_me = itemSummary('recv');
  if (scope === 'vault' || scope === 'inc') { data.vault_balance = v.bal; data.vault_total_in = v.in; data.vault_total_out = v.out; data.income = incSummary(); }
  if (scope === 'all') data.totals = { debts_remaining_IQD: t.debt.remain, installments_remaining_IQD: t.inst.remain, owed_to_me_remaining_IQD: t.recv.remain, debts_remaining_USD: t.debt.u.remain, installments_remaining_USD: t.inst.u.remain, owed_to_me_remaining_USD: t.recv.u.remain, note: 'items with currency USD are in dollars; vault is in IQD' };
  return data;
};
})();
