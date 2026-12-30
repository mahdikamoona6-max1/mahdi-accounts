/* الكشوفات: بناء البيانات + الرسم على Canvas (يدعم العربي) + PDF + CSV */
(function () {
'use strict';
const F = window.FIT, esc = F.esc, fmt = F.iqd, K = F.KINDS;
const inR = (d, f, t) => (!f || d >= f) && (!t || d <= t);
const dm = d => d ? d.split('-').reverse().join('/') : '';
const TITLES = { exp: 'كشف المصروفات', inc: 'كشف الواردات', debt: 'كشف الديون', inst: 'كشف الأقساط', recv: 'كشف المبالغ المطلوبة (الي اطلبهم)', vault: 'كشف حركة المخزن', all: 'كشف الحسابات الكلي' };
F.REPORT_TYPES = [['exp', '🧾 المصروفات'], ['debt', '💳 الديون'], ['inst', '🗓️ الأقساط'], ['recv', '🤲 الي اطلبهم'], ['all', '📚 كشف كلي']];

function expSections(f, t) {
  const l = F.allEntries('x').filter(x => inR(x.d, f, t)).sort((a, b) => a.d < b.d ? -1 : 1), tot = F.sum(l), by = {};
  l.forEach(x => { const n = F.cat(x.cat).n; (by[n] = by[n] || { c: 0, v: 0 }); by[n].c++; by[n].v += x.amt; });
  return { sum: [['إجمالي المصاريف', fmt(tot) + ' د.ع'], ['عدد العمليات', String(l.length)]], secs: [
    { h: 'حسب الفرع', cols: [['الفرع', 4], ['العدد', 1.2], ['المبلغ', 2.4], ['النسبة', 1.2]], rows: Object.keys(by).sort((a, b) => by[b].v - by[a].v).map(n => [n, by[n].c, fmt(by[n].v), tot ? Math.round(by[n].v / tot * 100) + '%' : '']), foot: ['المجموع', l.length, fmt(tot), ''] },
    { h: 'التفاصيل', cols: [['التاريخ', 2], ['الفرع', 2.6], ['ملاحظة', 4], ['المبلغ', 2.2]], rows: l.map(x => [dm(x.d), F.cat(x.cat).n, x.note || '', fmt(x.amt)]), foot: ['', '', 'المجموع', fmt(tot)] }], csv: [['التاريخ', 'الفرع', 'ملاحظة', 'المبلغ']].concat(l.map(x => [x.d, F.cat(x.cat).n, x.note || '', x.amt])) };
}
function incSections(f, t) {
  const l = F.allEntries('i').filter(x => inR(x.d, f, t)).sort((a, b) => a.d < b.d ? -1 : 1), tot = F.sum(l), by = {};
  l.forEach(x => { const n = F.srcName(x.src).n; (by[n] = by[n] || { c: 0, v: 0 }); by[n].c++; by[n].v += x.amt; });
  return { sum: [['إجمالي الواردات', fmt(tot) + ' د.ع'], ['عدد العمليات', String(l.length)]], secs: [
    { h: 'حسب المصدر', cols: [['المصدر', 4], ['العدد', 1.2], ['المبلغ', 2.6]], rows: Object.keys(by).sort((a, b) => by[b].v - by[a].v).map(n => [n, by[n].c, fmt(by[n].v)]), foot: ['المجموع', l.length, fmt(tot)] },
    { h: 'التفاصيل', cols: [['التاريخ', 2], ['المصدر', 3], ['ملاحظة', 4], ['المبلغ', 2.2]], rows: l.map(x => [dm(x.d), F.srcName(x.src).n, x.note || '', fmt(x.amt)]), foot: ['', '', 'المجموع', fmt(tot)] }], csv: [['التاريخ', 'المصدر', 'ملاحظة', 'المبلغ']].concat(l.map(x => [x.d, F.srcName(x.src).n, x.note || '', x.amt])) };
}
function itemSections(k, f, t) {
  const l = F.items(k), tt = F.totals()[k], isR = k === 'recv', pays = [];
  l.forEach(it => (it.pays || []).filter(p => inR(p.d, f, t)).forEach(p => pays.push({ d: p.d, ttl: it.title, who: it.who, amt: p.amt, note: p.note, cur: it.cur })));
  pays.sort((a, b) => a.d < b.d ? -1 : 1); const pt = F.sum(pays.filter(x => x.cur !== 'USD')), ptu = F.sum(pays.filter(x => x.cur === 'USD'));
  const secs = [{ h: (isR ? 'المبالغ المطلوبة' : K[k].ns) + ' (الوضع الحالي)', cols: [['الاسم', 3.2], ['الجهة', 2.2], ['الكلي', 2], [isR ? 'المستلم' : 'المسدد', 2], ['المتبقي', 2], ['الموعد القادم', 2.2]], rows: l.map(it => { const nd = F.nextDue(it), c = n => F.cfmt(it, n); return [it.title + (F.isUsd(it) ? ' ($)' : ''), it.who || '', c(it.total), c(F.paid(it)), c(F.remain(it)), F.remain(it) <= 0 ? 'مسدد' : nd ? dm(nd.due) : '']; }), foot: ['المجموع (دينار)', '', fmt(tt.total), fmt(tt.paid), fmt(tt.remain), ''] },
    { h: (isR ? 'دفعات الاستلام' : 'دفعات التسديد') + ' خلال الفترة', cols: [['التاريخ', 2], ['الاسم', 3.4], ['الجهة', 2.2], ['ملاحظة', 3], ['المبلغ', 2]], rows: pays.map(p => [dm(p.d), p.ttl, p.who || '', p.note || '', (p.cur === 'USD' ? '$' : '') + fmt(p.amt)]), foot: ['', '', '', 'المجموع', fmt(pt) + (ptu ? ' + $' + fmt(ptu) : '')] }];
  l.forEach(it => { const s = F.sched(it); if (s && F.remain(it) > 0) secs.push({ h: 'جدول: ' + it.title, cols: [['الشهر', 1.2], ['الاستحقاق', 2.2], ['المبلغ', 2.2], ['المسدد', 2.2], ['الحالة', 2.4]], rows: s.map(r => [r.i, dm(r.due), F.cfmt(it, r.amt), F.cfmt(it, r.paid), r.st === 'paid' ? 'مسدد' : r.st === 'late' ? 'متأخر' : r.st === 'part' ? 'جزئي' : 'قادم']) }); });
  return { sum: [[isR ? 'إجمالي المطلوب' : 'إجمالي ' + K[k].ns, fmt(tt.total) + ' د.ع'], [isR ? 'المستلم' : 'المسدد', fmt(tt.paid) + ' د.ع'], ['المتبقي', fmt(tt.remain) + ' د.ع'], [(isR ? 'المستلم' : 'المسدد') + ' بالفترة', fmt(pt) + ' د.ع']].concat(tt.u.total ? [[(isR ? 'المطلوب' : 'المتبقي') + ' بالدولار', '$' + fmt(tt.u.remain)], ['إجمالي بالدولار', '$' + fmt(tt.u.total)]] : []), secs, csv: [['الاسم', 'الجهة', 'الكلي', isR ? 'المستلم' : 'المسدد', 'المتبقي', 'ملاحظات']].concat(l.map(it => [it.title + (F.isUsd(it) ? ' (USD)' : ''), it.who || '', it.total, F.paid(it), F.remain(it), it.note || ''])).concat([[], ['التاريخ', 'الاسم', 'الجهة', 'المبلغ', 'ملاحظة']]).concat(pays.map(p => [p.d, p.ttl, p.who || '', (p.cur === 'USD' ? '$' : '') + p.amt, p.note || ''])) };
}
function vaultSections(f, t) {
  const L = F.ledger(), before = F.sum(L.filter(x => f && x.d < f), x => x.amt), l = L.filter(x => inR(x.d, f, t)).reverse(), inn = F.sum(l.filter(x => x.amt > 0), x => x.amt), out = -F.sum(l.filter(x => x.amt < 0), x => x.amt);
  let run = before; const rows = l.map(x => { run += x.amt; return [dm(x.d), x.ttl + (x.note ? ' — ' + x.note : ''), x.amt > 0 ? fmt(x.amt) : '', x.amt < 0 ? fmt(-x.amt) : '', fmt(run)]; });
  return { sum: [['الرصيد قبل الفترة', fmt(before) + ' د.ع'], ['الواردات', fmt(inn) + ' د.ع'], ['الصرف', fmt(out) + ' د.ع'], ['الرصيد بعد الفترة', fmt(before + inn - out) + ' د.ع']], secs: [{ h: 'حركة المخزن', cols: [['التاريخ', 2], ['البيان', 5], ['وارد', 2], ['صادر', 2], ['الرصيد', 2.2]], rows, foot: ['', 'المجموع', fmt(inn), fmt(out), fmt(before + inn - out)] }], csv: [['التاريخ', 'البيان', 'وارد', 'صادر', 'الرصيد']].concat(l.map((x, i) => [x.d, x.ttl + (x.note ? ' — ' + x.note : ''), x.amt > 0 ? x.amt : '', x.amt < 0 ? -x.amt : '', rows[i][4].replace(/,/g, '')])) };
}
F.reportData = (type, f, t) => {
  const per = f || t ? `من ${f ? dm(f) : 'البداية'} إلى ${t ? dm(t) : 'اليوم'}` : 'كل الفترات';
  let d;
  if (type === 'exp') d = expSections(f, t); else if (type === 'inc') d = incSections(f, t); else if (type === 'vault') d = vaultSections(f, t); else if (type === 'debt' || type === 'inst' || type === 'recv') d = itemSections(type, f, t);
  else { const a = expSections(f, t), b = incSections(f, t), v = vaultSections(f, t), tt = F.totals(); d = { sum: [['رصيد المخزن الحالي', fmt(F.vault().bal) + ' د.ع'], ['واردات الفترة', fmt(F.sum(F.allEntries('i').filter(x => inR(x.d, f, t)))) + ' د.ع'], ['مصاريف الفترة', fmt(F.sum(F.allEntries('x').filter(x => inR(x.d, f, t)))) + ' د.ع'], ['الدين الكلي (دين + قسط)', fmt(tt.debt_all) + ' د.ع'], ['المطلوب لي', fmt(tt.recv.remain) + ' د.ع']].concat(tt.debt_all_u || tt.recv.u.remain ? [['الدين الكلي بالدولار', '$' + fmt(tt.debt_all_u)], ['المطلوب لي بالدولار', '$' + fmt(tt.recv.u.remain)]] : []), secs: [a.secs[0]].concat(itemSections('debt', f, t).secs.slice(0, 1), itemSections('inst', f, t).secs.slice(0, 1), itemSections('recv', f, t).secs.slice(0, 1)), csv: a.csv }; }
  return { title: TITLES[type], period: per, type, sum: d.sum, secs: d.secs, csv: d.csv };
};


/* ---------- كشف حساب رسمي (A4) لدين/قسط أو لشخص ---------- */
F.statementData = opt => {
  const who = (opt.who || '').trim();
  const items = opt.id ? [F.findItem(opt.id)].filter(Boolean) : F.items('debt').concat(F.items('inst')).filter(x => (x.who || '').trim() === who);
  if (!items.length) return null;
  const isR = items.length === 1 && items[0].kind === 'recv', me = F.cfg().name, other = who || (items[0].who || '').trim() || '—';
  const secs = [], csv = [['البند', 'التاريخ', 'المبلغ', 'العملة', 'المتبقي بعدها', 'ملاحظة']], tot = { IQD: { t: 0, p: 0 }, USD: { t: 0, p: 0 } };
  items.forEach(it => {
    const cu = F.isUsd(it) ? 'USD' : 'IQD', c = n => F.cfmt(it, n), name = it.title + (it.who && items.length > 1 ? '' : ''), paid = F.paid(it);
    tot[cu].t += it.total || 0; tot[cu].p += paid;
    const pays = (it.pays || []).slice().sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : (a.at || 0) - (b.at || 0)); let run = it.total || 0;
    const prow = pays.map((p, i) => { run -= p.amt; csv.push([it.title, p.d, p.amt, cu, run, p.note || '']); return [i + 1, dm(p.d), c(p.amt), c(Math.max(0, run)), p.note || '']; });
    secs.push({ h: (items.length > 1 ? it.title + ' — ' : '') + 'سجل الدفعات', cols: [['#', 0.9], ['التاريخ', 2.2], ['المبلغ', 2.4], ['المتبقي بعدها', 2.6], ['ملاحظة', 4]], rows: prow, foot: ['', 'المجموع', c(paid), c(Math.max(0, (it.total || 0) - paid)), ''] });
    const sc = F.sched(it);
    if (sc) secs.push({ h: (items.length > 1 ? it.title + ' — ' : '') + 'جدول الأقساط', cols: [['الشهر', 1.2], ['الاستحقاق', 2.2], ['المبلغ', 2.2], ['المسدد', 2.2], ['المتبقي', 2.2], ['الحالة', 1.8]], rows: sc.map(r => [r.i, dm(r.due), c(r.amt), c(r.paid), c(Math.max(0, r.amt - r.paid)), r.st === 'paid' ? 'مسدد' : r.st === 'late' ? 'متأخر' : r.st === 'part' ? 'جزئي' : 'قادم']) });
    if (it.note) secs.push({ h: 'ملاحظات' + (items.length > 1 ? ' — ' + it.title : ''), cols: [['الملاحظة', 1]], rows: [[it.note]] });
  });
  const one = items.length === 1 ? items[0] : null, mk = u => { const o = tot[u]; return o.t ? (u === 'USD' ? '$' : '') : null; };
  const sum = [[isR ? 'الدائن (أنا)' : 'الدائن (الجهة)', isR ? me : other], [isR ? 'المدين (عليه)' : 'المدين', isR ? other : me]];
  if (one) {
    const c = n => F.cfmt(one, n), nd = F.nextDue(one), cu = F.isUsd(one) ? ' $' : ' د.ع';
    sum.push(['البند', one.title], ['تاريخ البند', dm(one.date || '')], ['المبلغ الكلي', c(one.total) + (F.isUsd(one) ? '' : ' د.ع')], [isR ? 'المستلم' : 'المسدد', c(F.paid(one)) + (F.isUsd(one) ? '' : ' د.ع')], ['المتبقي', c(F.remain(one)) + (F.isUsd(one) ? '' : ' د.ع')], ['نسبة السداد', (one.total ? Math.round(F.paid(one) / one.total * 100) : 0) + '%']);
    if (one.months >= 1) sum.push(['عدد الأشهر', String(one.months)], ['القسط الشهري', c(F.sched(one)[0].amt) + (F.isUsd(one) ? '' : ' د.ع')]);
    sum.push(['الموعد القادم', F.remain(one) <= 0 ? 'مسدد بالكامل' : nd ? dm(nd.due) + (F.isUsd(one) ? '' : '') : '—']);
  } else {
    sum.push(['عدد البنود', String(items.length)]);
    if (tot.IQD.t) sum.push(['إجمالي بالدينار', fmt(tot.IQD.t) + ' د.ع'], ['المسدد بالدينار', fmt(tot.IQD.p) + ' د.ع'], ['المتبقي بالدينار', fmt(tot.IQD.t - tot.IQD.p) + ' د.ع']);
    if (tot.USD.t) sum.push(['إجمالي بالدولار', '$' + fmt(tot.USD.t)], ['المسدد بالدولار', '$' + fmt(tot.USD.p)], ['المتبقي بالدولار', '$' + fmt(tot.USD.t - tot.USD.p)]);
  }
  const left = [tot.IQD.t - tot.IQD.p > 0.5 ? fmt(tot.IQD.t - tot.IQD.p) + ' د.ع' : '', tot.USD.t - tot.USD.p > 0.5 ? '$' + fmt(tot.USD.t - tot.USD.p) : ''].filter(Boolean).join(' + ');
  return { title: 'كشف حساب', period: 'حتى تاريخ ' + dm(F.today()), type: 'stmt', sum, secs, csv, fname: ('كشف حساب ' + (who || one.title) + ' ' + F.today()).replace(/[\\/:*?"<>|]+/g, ' '),
    closing: { text: left ? 'المتبقي بذمة ' + (isR ? other : me) + ' حتى ' + dm(F.today()) + ':  ' + left : 'تم تسديد المبلغ بالكامل — لا يوجد رصيد متبقٍ', sign: [isR ? 'توقيع المدين' : 'توقيع المدين', 'توقيع الدائن'] } };
};

/* ---------- الرسم ---------- */
const FONT = "'IBM Plex Sans Arabic','Geeza Pro','Segoe UI',Tahoma,Arial,sans-serif";
F.renderReport = async rep => {
  try { await document.fonts.load("600 24px 'IBM Plex Sans Arabic'"); await document.fonts.load("400 24px 'IBM Plex Sans Arabic'"); } catch (e) {}
  const W = 1240, H = 1754, MG = 70, CW = W - MG * 2, pages = []; let cv, g, y;
  const np = () => { cv = document.createElement('canvas'); cv.width = W; cv.height = H; g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.direction = 'rtl'; g.textBaseline = 'middle'; pages.push(cv); y = MG; };
  const font = (w, s) => { g.font = `${w} ${s}px ${FONT}`; };
  const fit = (s, mw) => { s = String(s == null ? '' : s); if (g.measureText(s).width <= mw) return s; while (s.length > 1 && g.measureText(s + '…').width > mw) s = s.slice(0, -1); return s + '…'; };
  const txt = (s, x, yy, al, col) => { g.textAlign = al; g.fillStyle = col || '#1d1a2e'; g.fillText(s, x, yy); };
  np();
  // رأس
  const grd = g.createLinearGradient(W, 0, 0, 0); grd.addColorStop(0, '#5b21b6'); grd.addColorStop(1, '#7c3aed'); g.fillStyle = grd; g.beginPath(); g.roundRect(MG, y, CW, 150, 22); g.fill();
  font(700, 44); txt(F.cfg().name, W - MG - 30, y + 48, 'right', '#fff'); font(400, 26); txt('حساباتي — ' + rep.title, W - MG - 30, y + 98, 'right', '#e9defd');
  font(400, 24); txt(rep.period, MG + 30, y + 48, 'left', '#fff'); txt('بتاريخ ' + dm(F.today()), MG + 30, y + 98, 'left', '#e9defd'); y += 180;
  // ملخص
  const cols = 2, cw = (CW - 20) / cols; rep.sum.forEach((s, i) => { const cx = W - MG - (i % cols) * (cw + 20) - cw, cy = y + Math.floor(i / cols) * 92; g.fillStyle = '#f4f1fb'; g.beginPath(); g.roundRect(cx, cy, cw, 78, 14); g.fill(); font(400, 22); txt(s[0], cx + cw - 20, cy + 26, 'right', '#6b6585'); font(700, 30); txt(s[1], cx + cw - 20, cy + 56, 'right', '#1d1a2e'); });
  y += Math.ceil(rep.sum.length / cols) * 92 + 14;
  for (const sec of rep.secs) {
    const tw = sec.cols.reduce((a, c) => a + c[1], 0), cws = sec.cols.map(c => c[1] / tw * CW), RH = 50;
    const head = () => { font(700, 30); txt(sec.h, W - MG, y + 20, 'right', '#5b21b6'); y += 46; g.fillStyle = '#5b21b6'; g.beginPath(); g.roundRect(MG, y, CW, RH, 10); g.fill(); let x = W - MG; font(600, 22); sec.cols.forEach((c, i) => { txt(c[0], i === 0 ? x - 14 : x - cws[i] / 2, y + RH / 2, i === 0 ? 'right' : 'center', '#fff'); x -= cws[i]; }); y += RH; };
    if (y + 46 + RH * 3 > H - MG - 40) np(); head();
    const drawRow = (r, bold, k) => {
      if (y + RH > H - MG - 40) { np(); head(); }
      g.fillStyle = bold ? '#ece6fb' : k % 2 ? '#faf8fe' : '#fff'; g.fillRect(MG, y, CW, RH); g.strokeStyle = '#ece8f5'; g.lineWidth = 1; g.beginPath(); g.moveTo(MG, y + RH); g.lineTo(W - MG, y + RH); g.stroke();
      let x = W - MG; font(bold ? 700 : 400, 22); r.forEach((c, i) => { const s = fit(c, cws[i] - 20); txt(s, i === 0 ? x - 14 : x - cws[i] / 2, y + RH / 2, i === 0 ? 'right' : 'center'); x -= cws[i]; }); y += RH;
    };
    if (!sec.rows.length) { font(400, 22); txt('لا توجد بيانات بهذه الفترة', W - MG - 14, y + 30, 'right', '#8a84a3'); y += 60; }
    else { sec.rows.forEach((r, k) => drawRow(r, false, k)); if (sec.foot) drawRow(sec.foot, true, 0); y += 30; }
  }
  if (rep.closing) {
    if (y + 250 > H - MG - 40) np();
    g.fillStyle = '#f4f1fb'; g.beginPath(); g.roundRect(MG, y, CW, 84, 16); g.fill(); g.strokeStyle = '#5b21b6'; g.lineWidth = 2; g.stroke(); font(700, 30); txt(rep.closing.text, W - MG - 28, y + 42, 'right', '#3b1c86'); y += 130;
    const sw = (CW - 80) / 2; (rep.closing.sign || []).forEach((lb, i) => { const x0 = W - MG - i * (sw + 80); g.strokeStyle = '#8a84a3'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x0, y + 70); g.lineTo(x0 - sw, y + 70); g.stroke(); font(400, 22); txt(lb, x0 - sw / 2, y + 100, 'center', '#6b6684'); });
    y += 130;
  }
  pages.forEach((p, i) => { const c = p.getContext('2d'); c.direction = 'rtl'; c.textBaseline = 'middle'; c.font = `400 20px ${FONT}`; c.fillStyle = '#8a84a3'; c.textAlign = 'center'; c.fillText(`صفحة ${i + 1} من ${pages.length} · حساباتي`, W / 2, H - 36); });
  return pages;
};
const toBlob = (cv, type, q) => new Promise(r => cv.toBlob(r, type, q));
F.pdfFromCanvases = async cvs => {
  const PW = 595, PH = 842, enc = new TextEncoder(), parts = [], offs = []; let len = 0; const add = b => { if (typeof b === 'string') b = enc.encode(b); parts.push(b); len += b.length; };
  const n = cvs.length; add('%PDF-1.4\n');
  const obj = (k, body, stream) => { offs[k] = len; add(k + ' 0 obj\n' + body); if (stream) { add('\nstream\n'); add(stream); add('\nendstream'); } add('\nendobj\n'); };
  obj(1, '<< /Type /Catalog /Pages 2 0 R >>'); obj(2, '<< /Type /Pages /Kids [' + Array.from({ length: n }, (_, i) => (3 + 3 * i) + ' 0 R').join(' ') + '] /Count ' + n + ' >>');
  for (let i = 0; i < n; i++) { const cv = cvs[i], jb = new Uint8Array(await (await toBlob(cv, 'image/jpeg', .9)).arrayBuffer()), b = 3 + 3 * i, cs = 'q ' + PW + ' 0 0 ' + PH + ' 0 0 cm /Im0 Do Q';
    obj(b, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + PW + ' ' + PH + '] /Resources << /XObject << /Im0 ' + (b + 1) + ' 0 R >> >> /Contents ' + (b + 2) + ' 0 R >>');
    obj(b + 1, '<< /Type /XObject /Subtype /Image /Width ' + cv.width + ' /Height ' + cv.height + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + jb.length + ' >>', jb); obj(b + 2, '<< /Length ' + cs.length + ' >>', cs); }
  const tot = 3 + 3 * n, xr = len; add('xref\n0 ' + tot + '\n0000000000 65535 f \n'); for (let k = 1; k < tot; k++) add(String(offs[k]).padStart(10, '0') + ' 00000 n \n');
  add('trailer\n<< /Size ' + tot + ' /Root 1 0 R >>\nstartxref\n' + xr + '\n%%EOF');
  const out = new Uint8Array(len); let o = 0; parts.forEach(b => { out.set(b, o); o += b.length; }); return new Blob([out], { type: 'application/pdf' });
};
F.csvOf = rows => '\ufeff' + rows.map(r => r.map(c => '"' + String(c == null ? '' : c).replace(/"/g, '""') + '"').join(',')).join('\r\n');
const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
F.saveFile = async (name, blob) => {
  if (isIOS && navigator.canShare) { try { const f = new File([blob], name, { type: blob.type }); if (navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], title: name }); return; } } catch (e) { if (e && e.name === 'AbortError') return; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 5000);
};
F.reportName = rep => rep.fname || (rep.title + ' ' + F.today()).replace(/[\\/:*?"<>|]+/g, ' ');
})();
