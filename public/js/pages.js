/* الصفحات */
(function () {
'use strict';
const F = window.FIT, $ = F.$, esc = F.esc, fmt = F.iqd;
F.ui = F.ui || { dtab: 'debt', xm: F.ym(F.today()), xcat: '', vm: F.ym(F.today()), vf: '', cur: null, rtype: 'exp', rfrom: '', rto: '' };
const K = F.KINDS;
const M = n => `<span class="num">${fmt(n)}</span>`;
const MU = n => `<span class="num">${fmt(n)}</span> <small class="mut">د.ع</small>`;
const MC = (it, n) => F.isUsd(it) ? `<span class="num">$${fmt(n)}</span>` : M(n);
const TU = (a, u) => !u ? M(a) : (a ? M(a) + ` <span class="usdc">+ $${fmt(u)}</span>` : `<span class="usdc">$${fmt(u)}</span>`);
F.M = M; F.MU = MU;
const pctOf = (a, b) => b > 0 ? Math.max(0, Math.min(100, a / b * 100)) : 0;
const bar = (pct, col) => `<div class="bar"><i style="width:${pct}%;background:${col}"></i></div>`;
const dueTxt = d => { const n = F.diffDays(F.today(), d); return n < 0 ? `متأخر ${-n} يوم` : n === 0 ? 'اليوم' : n === 1 ? 'باجر' : `بعد ${n} يوم`; };
F.dueTxt = dueTxt;
const expChip = (m, go) => { const l = F.exps(m), t = F.sum(l); return `<${go ? 'button' : 'span'} class="expchip" ${go ? 'data-go="exps"' : ''} title="مجموع مصروفات ${F.monthLabel(m).split(' ')[0]}"><span class="ei">🧾</span><span class="et"><b class="num">${fmt(t)}</b><small>${m === F.ym(F.today()) ? 'هذا الشهر' : F.monthLabel(m).split(' ')[0]} · ${l.length} مصروف</small></span></${go ? 'button' : 'span'}>`; };
const hdr = (title, sub, extra) => `<div class="hdr"><div><div class="hello">${sub || ''}</div><div class="hname">${title}</div></div><div class="hbtns">${extra || ''}</div></div>`;
const monthNav = (m, cur) => `<div class="dnav"><button data-mn="1">›</button><div style="text-align:center"><b>${F.monthLabel(m)}</b>${m === F.ym(F.today()) ? '<div class="mut sm">هذا الشهر</div>' : ''}</div><button data-mn="-1" ${m >= F.ym(F.today()) ? 'style="opacity:.3" disabled' : ''}>‹</button></div>`;
F.monthNav = monthNav;
const aiBtn = scope => `<button class="btn sm" data-ai="${scope}" aria-label="تحليل ذكي">🤖 حلّل</button>`;
const itemRow = (k, it) => {
  const rem = F.remain(it), nd = F.nextDue(it), late = F.lateRows(it).length, pct = pctOf(F.paid(it), it.total), done = rem <= 0;
  return `<button class="fcard icard" style="width:100%;text-align:start;display:block" data-item="${esc(it.id)}"><div class="row spread"><div class="grow"><b>${esc(it.title || '—')}</b>${it.who ? `<span class="mut sm"> · ${esc(it.who)}</span>` : ''}</div><div style="text-align:left" class="${done ? 'okc' : ''}"><b>${done ? '✓ مسدد' : MC(it, rem)}</b></div></div>
    ${bar(pct, done ? '#34d399' : K[k].col)}
    <div class="row spread xs mut" style="margin-top:6px"><span>${done ? 'اكتمل' : `${MC(it, F.paid(it))} من ${MC(it, it.total)}`}</span>${nd && !done ? `<span class="${nd.due < F.today() ? 'badc' : F.diffDays(F.today(), nd.due) <= F.cfg().alertDays ? 'ambc' : ''}">${late > 1 ? late + ' أقساط · ' : ''}${nd.n ? `قسط ${nd.n}/${nd.of} · ` : ''}${dueTxt(nd.due)}</span>` : ''}</div></button>`;
};
F.itemRow = itemRow;

/* ============ الرئيسية ============ */
F.pages.home = {
  render() {
    const cfg = F.cfg(), t = F.totals(), v = F.vault(), al = F.alerts(), ba = F.budgetAlerts(), cur = F.ym(F.today());
    const mi = F.sum(F.incs(cur)), mx = F.sum(F.exps(cur)), tx = F.sum(F.exps(F.today().slice(0, 7)).filter(x => x.d === F.today()));
    const td = F.exps(cur).filter(x => x.d === F.today());
    const sec = k => {
      const l = F.items(k), act = l.filter(x => F.remain(x) > 0), r = t[k];
      return `<div class="card"><div class="row spread" style="margin-bottom:10px"><div><h3 style="margin:0">${K[k].e} ${K[k].n === 'مطلوب' ? 'الي اطلبهم' : K[k].n}</h3><div class="mut xs">${act.length ? act.length + ' ' + (k === 'recv' ? 'عند الناس' : 'مفتوح') : 'ماكو'}</div></div><div style="text-align:left"><div class="mut xs">${k === 'recv' ? 'المتبقي لي' : 'المتبقي'}</div><b style="font-size:1.25rem">${TU(r.remain, r.u.remain)}</b></div></div>
        ${r.total ? bar(pctOf(r.paid, r.total), K[k].col) + `<div class="mut xs" style="margin:6px 0 10px">${k === 'recv' ? 'استلمت' : 'سددت'} ${M(r.paid)} من ${M(r.total)}</div>` : ''}${r.u.total ? `<div class="mut xs" style="margin:0 0 10px">بالدولار: ${k === 'recv' ? 'استلمت' : 'سددت'} <span class="usdc">$${fmt(r.u.paid)}</span> من <span class="usdc">$${fmt(r.u.total)}</span></div>` : ''}
        ${act.slice(0, 3).map(it => itemRow(k, it)).join('') || `<div class="empty sm">ما أضفت ${K[k].n} بعد</div>`}
        ${act.length > 3 ? `<div class="mut sm" style="text-align:center;padding:8px 0"><a data-dt="${k}" class="lnk">عرض الكل (${act.length})</a></div>` : ''}
        <div class="row" style="gap:8px;margin-top:12px;flex-wrap:wrap"><button class="btn sm pri grow" data-add="${k}">+ ${K[k].add}</button><button class="btn sm grow" data-payk="${k}">${K[k].pay}</button>${aiBtn(k)}</div></div>`;
    };
    const open = F.items('debt').concat(F.items('inst')).filter(x => F.remain(x) > 0).map(it => ({ it, nd: F.nextDue(it) })).filter(x => x.nd).sort((x, y) => x.nd.due < y.nd.due ? -1 : 1), nx = open[0];
    const rt = F.rate(), dU = t.debt.u.remain + t.inst.u.remain, dR = t.debt.remain + t.inst.remain + dU * rt, dP = t.debt.paid + t.inst.paid + (t.debt.u.paid + t.inst.u.paid) * rt, dT = t.debt.total + t.inst.total + (t.debt.u.total + t.inst.u.total) * rt, pp = dT ? Math.min(100, Math.round(dP / dT * 100)) : 0;
    const hero = M(dR) + ' <small>د.ع</small>';
    const heroU = dU ? '<div class="ov-u"><span class="usdc">منها $' + fmt(dU) + ' × ' + fmt(rt) + '</span></div>' : '';
    return `${hdr(esc(cfg.name), 'حساباتي', `<span class="sy ${F.sync.state}"></span><button class="ibtn" data-a="alerts" aria-label="تنبيهات">🔔${al.length + ba.length ? `<span class="dot">${al.length + ba.length}</span>` : ''}</button>`)}
    <section class="card ov"><div class="ov-top"><div><div class="ov-l">إجمالي الدين الكلي</div><div class="ov-n">${hero}${heroU}</div></div><button class="ov-pill" data-dt="debt">التفاصيل ‹</button></div>
      <div class="ov-split" aria-hidden="true"><i class="s1" style="width:${pp}%"></i><i class="s0" style="width:${100 - pp}%"></i></div>
      <div class="ov-leg"><span><i class="s1"></i>مسدد <b>${M(dP)}</b></span><span><i class="s0"></i>متبقي <b>${M(dR)}</b></span><span>${pp}%</span></div></section>
    <div class="stats">
      <button class="stat" data-dt="inst"><span class="st-i">🗓️</span><span class="st-l">أقساط متبقية</span><b class="st-v">${TU(t.inst.remain, t.inst.u.remain)}</b><span class="st-s">${t.inst.n} مفتوح</span></button>
      <button class="stat" data-dt="recv"><span class="st-i">🤲</span><span class="st-l">الي اطلبهم</span><b class="st-v">${TU(t.recv.remain, t.recv.u.remain)}</b><span class="st-s">${t.recv.n} عند الناس</span></button>
      <button class="stat" data-go="exps"><span class="st-i">🧾</span><span class="st-l">مصروفات الشهر</span><b class="st-v">${M(mx)}</b><span class="st-s">${F.exps(cur).length} مصروف</span></button>
      ${nx ? `<button class="stat ${nx.nd.due < F.today() ? 'late' : ''}" data-item="${esc(nx.it.id)}"><span class="st-i">⏰</span><span class="st-l">أقرب موعد</span><b class="st-v">${dueTxt(nx.nd.due)}</b><span class="st-s">${esc(nx.it.title || '')}</span></button>` : `<div class="stat"><span class="st-i">✅</span><span class="st-l">أقرب موعد</span><b class="st-v">ماكو</b><span class="st-s">ما عليك مواعيد</span></div>`}
    </div>
    <div class="qa"><button data-a="exp"><i>🧾</i>مصروف</button><button data-a="photo"><i>📷</i>وصل</button><button data-add="debt"><i>💳</i>دين</button><button data-add="inst"><i>🗓️</i>قسط</button></div>
    ${open.length ? `<section class="card up"><div class="sec-h"><h3>المواعيد القادمة</h3><span class="mut xs">${open.length} مفتوح</span></div>${open.slice(0, 4).map(({ it, nd }) => `<button class="up-r" data-item="${esc(it.id)}"><span class="up-d ${nd.due < F.today() ? 'late' : F.diffDays(F.today(), nd.due) <= cfg.alertDays ? 'soon' : ''}">${F.dateShort(nd.due)}</span><span class="up-t"><b>${esc(it.title || '—')}</b><small>${it.who ? esc(it.who) + ' · ' : ''}${dueTxt(nd.due)}</small></span><b class="up-a">${MC(it, nd.amt != null ? nd.amt : F.remain(it))}</b></button>`).join('')}</section>` : ''}
    ${ba.length ? `<div class="card" style="padding:12px 14px">${ba.slice(0, 2).map(x => `<button class="alert ${x.sev}" style="width:100%;text-align:start" data-go="exps"><div class="ai">${x.pct >= 100 ? '🚨' : '⚠️'}</div><div><b>ميزانية ${esc(x.n)}: ${Math.round(x.pct)}%</b><span>${fmt(x.spent)} من ${fmt(x.limit)}${x.pct >= 100 ? ' · تجاوزت' : ' · قربت من الحد'}</span></div></button>`).join('')}</div>` : ''}
    ${al.length ? `<div class="card" style="padding:12px 14px">${al.slice(0, 2).map(a => `<button class="alert ${a.sev}" style="width:100%;text-align:start" data-item="${esc(a.id)}"><div class="ai">${a.sev === 'bad' ? '⏰' : '🔔'}</div><div><b>${esc(a.title)} ${a.late > 1 ? '(' + a.late + ' أقساط متأخرة)' : ''}</b><span>${a.kind === 'recv' ? 'موعد استلام' : 'موعد تسديد'}: ${dueTxt(a.due)} · ${a.cur === 'USD' ? '<span class="num">$' + fmt(a.amt) + '</span>' : M(a.amt) + ' د.ع'}</span></div></button>`).join('')}${al.length > 2 ? `<div class="mut sm" style="text-align:center"><a class="lnk" data-a="alerts">كل التنبيهات (${al.length})</a></div>` : ''}</div>` : ''}
    ${sec('debt')}${sec('inst')}${sec('recv')}<div class="card"><div class="row spread" style="margin-bottom:8px"><div><h3 style="margin:0">🧾 مصاريف اليوم</h3><div class="mut xs">${F.dateLong(F.today())}</div></div><b style="font-size:1.25rem">${M(F.sum(td))}</b></div>
      ${td.slice(-3).reverse().map(x => `<button class="fcard" style="width:100%;text-align:start" data-ex="${esc(x.id)}"><div class="ic2" style="background:${F.catColor(x.cat)}">${F.cat(x.cat).e}</div><div class="grow"><b>${esc(F.cat(x.cat).n)}</b><div class="xs mut">${esc(x.note || '')}</div></div><b>${M(x.amt)}</b></button>`).join('') || '<div class="empty sm">ما سجلت مصروف اليوم</div>'}
      <div class="row" style="gap:8px;margin-top:10px;flex-wrap:wrap"><button class="btn sm pri grow" data-a="exp">+ مصروف</button><button class="btn sm" data-a="photo">📷</button><button class="btn sm" data-a="text">✍️</button>${aiBtn('exp')}</div></div><div class="pair2"><div class="card tile2"><h3 style="margin:0">🤖 المساعد الذكي</h3><div class="mut xs">يحلل حساباتك ويعطيك خطة تسديد.</div><button class="btn sm pri" data-ai="all" style="margin-top:auto">حلّل كل حساباتي</button></div><div class="card tile2"><h3 style="margin:0">📄 كشف حساب</h3><div class="mut xs">كشوفات PDF لكل شي، وكشف لكل شخص.</div><button class="btn sm pri" data-go="reports" style="margin-top:auto">فتح الكشوفات</button></div></div>
`;
  },
  bind(v) {
    v.onclick = e => {
      const g = e.target.closest('[data-go]'); if (g) { F.go(g.dataset.go); return; }
      const dt = e.target.closest('[data-dt]'); if (dt) { F.ui.dtab = dt.dataset.dt === 'debt_all' ? 'debt' : dt.dataset.dt; F.go('debts'); return; }
      const it = e.target.closest('[data-item]'); if (it) { F.ui.cur = it.dataset.item; F.go('item'); return; }
      const ex = e.target.closest('[data-ex]'); if (ex) { F.openExp(F.findEntry('x', ex.dataset.ex)); return; }
      const ad = e.target.closest('[data-add]'); if (ad) { F.openItem(ad.dataset.add); return; }
      const pk = e.target.closest('[data-payk]'); if (pk) { F.openPayPicker(pk.dataset.payk); return; }
      const ai = e.target.closest('[data-ai]'); if (ai) { F.openAI(ai.dataset.ai); return; }
      const a = e.target.closest('[data-a]'); if (a) { ({ alerts: F.openAlerts, exp: () => F.openExp(), photo: F.openReceipt, text: F.openQuick })[a.dataset.a](); }
    };
  }
};

/* ============ الديون / الأقساط / المطلوب ============ */
F.pages.debts = {
  render() {
    const tab = F.ui.dtab, kd = K[tab], list = F.items(tab), act = list.filter(x => F.remain(x) > 0), done = list.filter(x => F.remain(x) <= 0), r = F.totals()[tab];
    const nxt = act.map(x => ({ it: x, nd: F.nextDue(x) })).filter(x => x.nd).sort((a, b) => a.nd.due < b.nd.due ? -1 : 1)[0];
    return `${hdr(kd.ns, 'إدارة', `<span class="sy ${F.sync.state}"></span>`)}
    <div class="seg">${['debt', 'inst', 'recv'].map(k => `<button data-t="${k}" class="${tab === k ? 'on' : ''}">${K[k].e} ${K[k].ns}</button>`).join('')}</div>
    <div class="card"><div class="row spread"><div><div class="mut">${tab === 'recv' ? 'المتبقي لك عند الناس' : 'المتبقي عليك'}</div><div class="big">${TU(r.remain, r.u.remain)}${r.remain || !r.u.remain ? ' <small class="mut" style="font-size:.9rem">د.ع</small>' : ''}</div></div><div style="text-align:left" class="mut xs">${r.n} مفتوح<br>${r.all - r.n} مسدد</div></div>
      ${r.total ? `<div style="margin:12px 0 4px">${bar(pctOf(r.paid, r.total), kd.col)}</div><div class="row spread mut xs"><span>${tab === 'recv' ? 'استلمت' : 'سددت'} ${M(r.paid)}</span><span>من ${M(r.total)}</span></div>` : ''}
      ${nxt ? `<div class="kv" style="margin-top:10px"><span class="mut">أقرب موعد</span><span><b>${esc(nxt.it.title)}</b> · <span class="${nxt.nd.due < F.today() ? 'badc' : ''}">${dueTxt(nxt.nd.due)}</span></span></div>` : ''}
      <div class="row" style="gap:8px;margin-top:12px;flex-wrap:wrap"><button class="btn sm pri grow" data-add="${tab}">+ ${kd.add}</button><button class="btn sm grow" data-payk="${tab}">${kd.pay}</button>${aiBtn(tab)}<button class="btn sm" data-rep="${tab}">📄 كشف</button></div></div>
    ${act.map(it => itemRow(tab, it)).join('') || `<div class="card empty">ما كو ${kd.n} مفتوح. اضغط + لإضافة ${kd.n}.</div>`}
    ${done.length ? `<h3 style="margin:18px 4px 10px" class="mut">✓ مسدد بالكامل (${done.length})</h3>${done.map(it => itemRow(tab, it)).join('')}` : ''}`;
  },
  bind(v) {
    v.onclick = e => {
      const t = e.target.closest('[data-t]'); if (t) { F.ui.dtab = t.dataset.t; F.refresh(); return; }
      const it = e.target.closest('[data-item]'); if (it) { F.ui.cur = it.dataset.item; F.go('item'); return; }
      const ad = e.target.closest('[data-add]'); if (ad) { F.openItem(ad.dataset.add); return; }
      const pk = e.target.closest('[data-payk]'); if (pk) { F.openPayPicker(pk.dataset.payk); return; }
      const ai = e.target.closest('[data-ai]'); if (ai) { F.openAI(ai.dataset.ai); return; }
      const rp = e.target.closest('[data-rep]'); if (rp) { F.ui.rtype = rp.dataset.rep; F.go('reports'); }
    };
  }
};

/* ============ تفاصيل دين / قسط / مطلوب ============ */
F.pages.item = {
  render() {
    const it = F.findItem(F.ui.cur); if (!it) return `<div class="hdr"><button class="btn sm" data-go="debts">→ رجوع</button></div><div class="card empty">ما لقيت هذا السجل (انحذف).</div>`;
    const k = it.kind, kd = K[k], rem = F.remain(it), paid = F.paid(it), s = F.sched(it), nd = F.nextDue(it), pct = pctOf(paid, it.total), isR = k === 'recv';
    const pays = (it.pays || []).slice().sort((a, b) => a.d < b.d ? 1 : a.d > b.d ? -1 : (b.at || 0) - (a.at || 0));
    const sRows = s ? s.filter(r => r.st === 'paid').concat(s.filter(r => r.st !== 'paid')) : null;
    const stI = { paid: '✓', part: '◐', late: '!', wait: '○' };
    return `<div class="hdr"><button class="btn sm" data-go="debts">→ رجوع</button><div class="hbtns"><button class="ibtn" data-a="edit" aria-label="تعديل">✏️</button><button class="ibtn" data-a="del" aria-label="حذف">🗑️</button></div></div>
    <div class="card"><div class="row spread"><div class="grow"><div class="mut sm">${kd.e} ${kd.n}${it.who ? ' · ' + esc(it.who) : ''}${F.isUsd(it) ? ' · 💵 دولار' : ''}</div><div style="font-size:1.35rem;font-weight:700">${esc(it.title || '—')}</div></div>${rem <= 0 ? '<span class="tag okc">✓ مسدد</span>' : ''}</div>
      <div class="rings" style="grid-template-columns:110px 1fr;margin:14px 0;text-align:start;align-items:center"><div class="ringw" style="max-width:100px"><div style="display:contents">${F.ring(pct / 100, { color: rem <= 0 ? '#34d399' : kd.col })}</div><div class="t"><b class="num">${Math.round(pct)}%</b><span>${isR ? 'مستلم' : 'مسدد'}</span></div></div>
        <div><div class="kv"><span class="mut">${isR ? 'المبلغ الكلي' : 'الدين الكلي'}</span><b>${MC(it, it.total)}</b></div><div class="kv"><span class="mut">${isR ? 'المستلم' : 'المسدد'}</span><b class="okc">${MC(it, paid)}</b></div><div class="kv"><span class="mut">المتبقي</span><b class="${rem > 0 ? (isR ? 'ambc' : 'badc') : 'okc'}">${MC(it, rem)}</b></div></div></div>
      ${s ? `<div class="kv"><span class="mut">القسط الشهري</span><b>${MC(it, s[0].amt)} × ${s.length} شهر</b></div>` : ''}
      ${nd && s && rem > 0 ? `<div class="kv"><span class="mut">متبقي من قسط الشهر ${nd.n}</span><b class="ambc">${MC(it, nd.amt)}</b></div>` : ''}
      ${nd && rem > 0 ? `<div class="kv"><span class="mut">الموعد القادم</span><b class="${nd.due < F.today() ? 'badc' : ''}">${F.dateShort(nd.due)} · ${dueTxt(nd.due)}</b></div>` : ''}
      ${it.date ? `<div class="kv"><span class="mut">تاريخ الإضافة</span><span>${F.dateShort(it.date)}</span></div>` : ''}
      ${it.note ? `<div class="kv"><span class="mut">ملاحظات</span><span style="text-align:start;max-width:65%">${esc(it.note)}</span></div>` : ''}
      ${it.img ? `<div style="margin-top:10px"><img src="${esc(it.img)}" class="thumb" data-zoom="1" alt="صورة"></div>` : ''}
      <div class="row" style="gap:8px;margin-top:14px;flex-wrap:wrap">${rem > 0 ? `<button class="btn pri" style="flex:1 1 100%" data-a="pay">${kd.pay}</button>` : ''}${nd && s && rem > 0 ? `<button class="btn" style="flex:1 1 42%;white-space:normal;min-width:0" data-a="payn">${isR ? 'استلام' : 'تسديد'} ${nd.amt < s[nd.n - 1].amt - 0.5 ? 'باقي القسط' : 'القسط'}<br><b style="white-space:nowrap">${MC(it, Math.min(nd.amt, rem))}</b></button><button class="btn" style="flex:1 1 42%;white-space:normal;min-width:0" data-a="payp">${isR ? 'استلام' : 'تسديد'} جزئي</button>` : ''}<button class="btn" style="flex:1 1 100%" data-a="stmt">📄 كشف حساب ${isR ? 'للمدين' : 'للدائن'} (A4)</button><button class="btn sm" style="flex:1 1 100%" data-a="ai">🤖 حلّل بالذكاء</button></div></div>
    ${sRows ? `<div class="card"><h3>جدول الأشهر <small>${s.filter(r => r.st === 'paid').length} من ${s.length} مسدد${s.some(r => r.st !== 'paid' && r.paid > 0) ? ' · جزئي' : ''}</small></h3>${sRows.map(r => `<div class="srow ${r.st}"><div class="sic">${stI[r.st]}</div><div class="grow"><b>الشهر ${r.i}</b> <span class="mut sm">· ${F.dateShort(r.due)} ${F.parseD(r.due).getFullYear()}</span>${r.st === 'paid' ? '<div class="xs mut">مسدد بالكامل</div>' : r.paid > 0 ? `<div class="pbar"><i style="width:${Math.round(r.paid / r.amt * 100)}%"></i></div><div class="pchips"><span class="pchip ok">✓ مسدد ${F.cfmt(it, r.paid)}</span><span class="pchip amb">باقي ${F.cfmt(it, r.rem)}</span>${r.st === 'late' ? '<span class="pchip bad">متأخر ' + (-F.diffDays(F.today(), r.due)) + ' يوم</span>' : ''}</div>` : `<div class="xs mut">${r.st === 'late' ? 'متأخر ' + (-F.diffDays(F.today(), r.due)) + ' يوم' : dueTxt(r.due)}</div>`}</div><b>${MC(it, r.amt)}</b></div>`).join('')}</div>` : ''}
    <div class="card"><h3>${isR ? 'سجل الاستلام' : 'سجل التسديدات'} <small>${pays.length}</small></h3>${pays.map(p => `<button class="fcard" style="width:100%;text-align:start" data-pay="${esc(p.id)}"><div class="ic2" style="background:#166534">✓</div><div class="grow"><b>${F.dateLong(p.d)}</b><div class="xs mut">${esc(p.note || '')}</div></div><b>${MC(it, p.amt)}</b></button>`).join('') || '<div class="empty sm">ماكو دفعات بعد</div>'}</div>`;
  },
  bind(v) {
    v.onclick = e => {
      const g = e.target.closest('[data-go]'); if (g) { F.go(g.dataset.go); return; }
      const z = e.target.closest('[data-zoom]'); if (z) { F.zoomImg(z.src); return; }
      const p = e.target.closest('[data-pay]'); if (p) { F.openPay(F.ui.cur, p.dataset.pay); return; }
      const a = e.target.closest('[data-a]'); if (!a) return; const it = F.findItem(F.ui.cur); if (!it) return;
      const act = a.dataset.a;
      if (act === 'edit') F.openItem(it.kind, it);
      else if (act === 'pay') F.openPay(it.id);
      else if (act === 'payp') F.openPay(it.id, null, '');
      else if (act === 'payn') { const nd = F.nextDue(it); F.openPay(it.id, null, Math.min(nd.amt, F.remain(it))); }
      else if (act === 'stmt') F.openStatement({ id: it.id });
      else if (act === 'ai') F.openAI(it.kind, it.id);
      else if (act === 'del') F.confirm(`حذف "${it.title}" نهائياً مع كل دفعاته؟`, 'حذف', true).then(ok => { if (ok) { F.removeItem(it.id); F.toast('انحذف'); F.go('debts'); } });
    };
  }
};

/* ============ المصاريف ============ */
const budgetCard = m => {
  const st = F.budgetStatus(m);
  if (!st.length) return `<div class="card"><div class="row spread"><div><h3 style="margin:0">🎯 الميزانية الشهرية</h3><div class="mut xs">حدد حد أعلى لكل فرع وأنبّهك قبل ما تتجاوزه</div></div><button class="btn sm pri" data-a="budg">+ حدد</button></div></div>`;
  return `<div class="card"><div class="row spread" style="margin-bottom:8px"><h3 style="margin:0">🎯 الميزانية الشهرية</h3><button class="btn sm" data-a="budg">تعديل</button></div>${st.map(x => { const col = x.pct >= 100 ? 'var(--red)' : x.pct >= 80 ? 'var(--amb2)' : 'var(--grn)'; return `<div class="mrow" style="margin:10px 0"><div class="l"><span>${x.e} ${esc(x.n)}</span><span class="num mut"><b style="color:var(--tx)">${fmt(x.spent)}</b> من ${fmt(x.limit)}</span></div><div class="bar"><i style="width:${Math.min(100, Math.round(x.pct))}%;background:${col}"></i></div><div class="xs ${x.pct >= 100 ? 'badc' : x.pct >= 80 ? 'ambc' : 'mut'}">${x.pct >= 100 ? 'تجاوزت بـ ' + fmt(x.spent - x.limit) : 'متبقي ' + fmt(x.limit - x.spent)} · ${Math.round(x.pct)}%</div></div>`; }).join('')}</div>`;
};
const donutCard = (cats, by, tot) => {
  const R = 52, C = 2 * Math.PI * R; let off = 0;
  const seg = cats.slice(0, 8).map(c => { const f = by[c] / tot, len = f * C, el = `<circle cx="70" cy="70" r="${R}" fill="none" stroke="${F.catColor(c)}" stroke-width="16" stroke-dasharray="${Math.max(0, len - 2)} ${C}" stroke-dashoffset="${-off}" transform="rotate(-90 70 70)"/>`; off += len; return el; }).join('');
  return `<div class="card dn"><h3>توزيع المصاريف</h3><div class="dn-w"><svg viewBox="0 0 140 140" class="dn-s" role="img" aria-label="توزيع المصاريف"><circle cx="70" cy="70" r="${R}" fill="none" stroke="rgba(255,255,255,.07)" stroke-width="16"/>${seg}<text x="70" y="66" text-anchor="middle" class="dn-k">المجموع</text><text x="70" y="86" text-anchor="middle" class="dn-v">${fmt(tot)}</text></svg>
  <div class="dn-l">${cats.slice(0, 5).map(c => `<div><i style="background:${F.catColor(c)}"></i><span>${esc(F.cat(c).n)}</span><b>${Math.round(by[c] / tot * 100)}%</b></div>`).join('')}</div></div></div>`;
};
const trendCard = m => {
  const cur = F.ym(F.today()), data = F.monthTotals(6), mx = Math.max(1, ...data.map(d => d.total)), i = data.findIndex(d => d.m === m), prev = i > 0 ? data[i - 1].total : F.sum(F.exps(F.addMonths(m, -1))), tot = (data[i] || { total: F.sum(F.exps(m)) }).total;
  const diff = prev ? Math.round((tot - prev) / prev * 100) : null;
  return `<div class="card"><h3>📊 تطور الصرف <small>آخر 6 أشهر</small></h3><div class="tbars">${data.map(d => `<div class="tb ${d.m === m ? 'on' : ''}"><div class="tv num">${d.total ? (d.total >= 1e6 ? (d.total / 1e6).toFixed(1) + 'M' : Math.round(d.total / 1000) + 'k') : '—'}</div><div class="tcol"><i style="height:${Math.max(3, Math.round(d.total / mx * 100))}%"></i></div><div class="tl">${F.monthLabel(d.m).replace(/ \d+$/, '')}</div></div>`).join('')}</div>${diff == null ? '' : `<div class="xs ${diff > 0 ? 'badc' : 'okc'}" style="margin-top:10px;text-align:center">${diff > 0 ? '▲ أكثر' : '▼ أقل'} بـ ${Math.abs(diff)}% من الشهر الذي قبله (${fmt(prev)})</div>`}</div>`;
};
F.pages.exps = {
  render() {
    const m = F.ui.xm, all = F.exps(m), cat = F.ui.xcat, list = cat ? all.filter(x => x.cat === cat) : all, tot = F.sum(all);
    const by = {}; all.forEach(x => by[x.cat] = (by[x.cat] || 0) + x.amt);
    const cats = Object.keys(by).sort((a, b) => by[b] - by[a]);
    const isCur = m === F.ym(F.today()), days = isCur ? new Date().getDate() : new Date(+m.slice(0, 4), +m.slice(5), 0).getDate();
    const byDay = {}; list.forEach(x => (byDay[x.d] = byDay[x.d] || []).push(x));
    return `${hdr('المصاريف', 'اليومية', `${expChip(m, false)}<span class="sy ${F.sync.state}"></span>`)}${monthNav(m)}
    <div class="card"><div class="row spread"><div><div class="mut">مجموع ${F.monthLabel(m).split(' ')[0]}</div><div class="big">${M(tot)} <small class="mut" style="font-size:.9rem">د.ع</small></div></div><div style="text-align:left" class="mut xs">المعدل اليومي<br><b style="color:var(--tx);font-size:1rem">${M(tot / days)}</b></div></div>
      <div class="row" style="gap:8px;margin-top:12px;flex-wrap:wrap"><button class="btn sm pri grow" data-a="exp">+ مصروف</button><button class="btn sm" data-a="photo">📷 فاتورة</button><button class="btn sm" data-a="text">✍️ كتابة</button>${aiBtn('exp')}<button class="btn sm" data-rep="exp">📄</button></div></div>
    ${budgetCard(m)}${trendCard(m)}
    ${cats.length && tot > 0 ? donutCard(cats, by, tot) : ''}
    ${cats.length ? `<div class="card"><h3>حسب الفرع <small>${cat ? '<a class="lnk" data-cat="">إلغاء الفلتر</a>' : 'اضغط للتصفية'}</small></h3>${cats.map(c => `<button style="width:100%;text-align:start;display:block;opacity:${!cat || cat === c ? 1 : .4}" data-cat="${esc(c)}"><div class="mrow" style="margin:9px 0"><div class="l"><span>${F.cat(c).e} ${esc(F.cat(c).n)}</span><span class="num mut"><b style="color:var(--tx)">${fmt(by[c])}</b> · ${Math.round(by[c] / tot * 100)}%</span></div>${bar(by[c] / by[cats[0]] * 100, F.catColor(c))}</div></button>`).join('')}</div>` : ''}
    ${Object.keys(byDay).sort().reverse().map(d => `<div class="card"><div class="row spread" style="margin-bottom:4px"><b>${d === F.today() ? 'اليوم' : F.dayName(d)} <span class="mut sm">${F.dateShort(d)}</span></b><b>${M(F.sum(byDay[d]))}</b></div>${byDay[d].slice().reverse().map(x => `<button class="fcard" style="width:100%;text-align:start" data-ex="${esc(x.id)}"><div class="ic2" style="background:${F.catColor(x.cat)}">${F.cat(x.cat).e}</div><div class="grow"><b>${esc(F.cat(x.cat).n)}</b>${x.img ? ' 📎' : ''}${x.src === 'ai' ? '<span class="tag">AI</span>' : ''}<div class="xs mut">${esc(x.note || '')}</div></div><b>${M(x.amt)}</b></button>`).join('')}</div>`).join('') || '<div class="card empty">ما كو مصاريف بهذا الشهر.</div>'}`;
  },
  bind(v) {
    v.onclick = e => {
      const mn = e.target.closest('[data-mn]'); if (mn && !mn.disabled) { F.ui.xm = F.addMonths(F.ui.xm, -parseInt(mn.dataset.mn, 10)); F.ui.xcat = ''; F.refresh(); return; }
      const c = e.target.closest('[data-cat]'); if (c) { F.ui.xcat = F.ui.xcat === c.dataset.cat ? '' : c.dataset.cat; F.refresh(); return; }
      const ex = e.target.closest('[data-ex]'); if (ex) { F.openExp(F.findEntry('x', ex.dataset.ex)); return; }
      const ai = e.target.closest('[data-ai]'); if (ai) { F.openAI(ai.dataset.ai); return; }
      const rp = e.target.closest('[data-rep]'); if (rp) { F.ui.rtype = 'exp'; F.go('reports'); return; }
      const a = e.target.closest('[data-a]'); if (a) ({ exp: () => F.openExp(), photo: F.openReceipt, text: F.openQuick, budg: () => F.openBudgets() })[a.dataset.a]();
    };
  }
};

/* ============ المخزن ============ */
F.pages.vault = {
  render() {
    const v = F.vault(), m = F.ui.vm, f = F.ui.vf, L = F.ledger().filter(x => F.ym(x.d) === m), shown = f ? L.filter(x => f === 'in' ? x.t === 'in' : f === 'pay' ? ['debt', 'inst'].includes(x.t) : x.t === f) : L;
    const mi = F.sum(L.filter(x => x.amt > 0), x => x.amt), mo = -F.sum(L.filter(x => x.amt < 0), x => x.amt);
    const chips = [['', 'الكل'], ['in', '🪙 واردات'], ['exp', '🧾 مصاريف'], ['pay', '💳 تسديد دين/قسط'], ['recv', '🤲 استلام مطلوب']];
    return `<div class="hdr"><button class="btn sm" data-go="more">→ رجوع</button><div class="hbtns"><span class="sy ${F.sync.state}"></span></div></div>
    <div class="card vaultc" style="margin-top:0"><div class="mut">🏦 رصيد المخزن الحالي</div><div class="big ${v.bal < 0 ? 'badc' : ''}">${M(v.bal)} <small class="mut" style="font-size:.9rem">د.ع</small></div>
      <div class="row" style="gap:18px;margin-top:10px"><div><div class="mut xs">كل الواردات</div><b class="okc">+${M(v.in)}</b></div><div><div class="mut xs">كل الصرف</div><b class="badc">−${M(v.out)}</b></div></div>
      <div class="row" style="gap:8px;margin-top:14px;flex-wrap:wrap"><button class="btn pri grow" data-a="inc">+ إضافة وارد للمخزن</button>${aiBtn('vault')}<button class="btn sm" data-rep="vault">📄 كشف</button></div></div>
    ${monthNav(m)}
    <div class="card"><div class="grid2"><div><div class="mut xs">واردات الشهر</div><b class="okc" style="font-size:1.2rem">+${M(mi)}</b></div><div><div class="mut xs">صرف الشهر</div><b class="badc" style="font-size:1.2rem">−${M(mo)}</b></div></div><div class="kv" style="margin-top:8px"><span class="mut">صافي الشهر</span><b class="${mi - mo < 0 ? 'badc' : 'okc'}">${mi - mo < 0 ? '−' : '+'}${M(Math.abs(mi - mo))}</b></div></div>
    <div class="chips" style="margin-bottom:12px">${chips.map(c => `<button class="pill ${f === c[0] ? 'on' : ''}" data-f="${c[0]}">${c[1]}</button>`).join('')}</div>
    <div class="card">${shown.map(x => `<button class="fcard" style="width:100%;text-align:start" data-l="${x.t}|${esc(x.id)}|${esc(x.item || '')}"><div class="ic2" style="background:${x.amt > 0 ? '#166534' : '#7f1d1d'}">${x.ic}</div><div class="grow"><b>${esc(x.ttl)}</b><div class="xs mut">${F.dateShort(x.d)}${x.note ? ' · ' + esc(x.note) : ''}</div></div><b class="${x.amt > 0 ? 'okc' : 'badc'}">${x.amt > 0 ? '+' : '−'}${M(Math.abs(x.amt))}</b></button>`).join('') || '<div class="empty">ما كو حركات بهذا الشهر</div>'}</div>`;
  },
  bind(v) {
    v.onclick = e => {
      const g = e.target.closest('[data-go]'); if (g) { F.go(g.dataset.go); return; }
      const mn = e.target.closest('[data-mn]'); if (mn && !mn.disabled) { F.ui.vm = F.addMonths(F.ui.vm, -parseInt(mn.dataset.mn, 10)); F.refresh(); return; }
      const fl = e.target.closest('[data-f]'); if (fl) { F.ui.vf = fl.dataset.f; F.refresh(); return; }
      const ai = e.target.closest('[data-ai]'); if (ai) { F.openAI(ai.dataset.ai); return; }
      const rp = e.target.closest('[data-rep]'); if (rp) { F.ui.rtype = 'vault'; F.go('reports'); return; }
      if (e.target.closest('[data-a="inc"]')) { F.openInc(); return; }
      const l = e.target.closest('[data-l]'); if (l) { const [t, id, item] = l.dataset.l.split('|'); if (t === 'in') F.openInc(F.findEntry('i', id)); else if (t === 'exp') F.openExp(F.findEntry('x', id)); else { F.ui.cur = item; F.go('item'); } }
    };
  }
};

/* ============ المزيد ============ */
F.pages.more = {
  render() {
    const rows = [['reports', '📄', 'الكشوفات والتقارير', 'مصروفات، ديون، أقساط أو كشف كلي (PDF / Excel)'], ['ai', '🤖', 'المساعد الذكي (Gemini)', 'حلّل أي جزء من حساباتك'], ['settings', '⚙️', 'الإعدادات', 'الاسم، فروع المصاريف، التنبيهات']];
    return `${hdr('المزيد', 'حساباتي', `<span class="sy ${F.sync.state}"></span>`)}<div class="card">${rows.map(r => `<button class="lrow" style="width:100%;text-align:start" data-go="${r[0]}"><div class="ic">${r[1]}</div><div class="grow"><div class="tt">${r[2]}</div><div class="ds">${r[3]}</div></div><span class="chev">‹</span></button>`).join('')}</div><div class="mut xs" style="text-align:center;margin-top:14px">حساباتي · نسخة ${esc(F.version || '?')}</div>`;
  },
  bind(v) { v.onclick = e => { const g = e.target.closest('[data-go]'); if (g) F.go(g.dataset.go); }; }
};
})();
