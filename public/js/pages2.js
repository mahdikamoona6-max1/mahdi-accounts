/* صفحات: الكشوفات، المساعد الذكي، الإعدادات */
(function () {
'use strict';
const F = window.FIT, $ = F.$, esc = F.esc, fmt = F.iqd, M = F.M;
const back = '<div class="hdr"><button class="btn sm" data-go="more">→ رجوع</button><div class="hbtns"><span class="sy ' + '"></span></div></div>';
const bk = () => `<div class="hdr"><button class="btn sm" data-go="more">→ رجوع</button><div class="hbtns"><span class="sy ${F.sync.state}"></span></div></div>`;
const monthStart = (d, n) => { const t = new Date(+d.slice(0, 4), +d.slice(5, 7) - 1 + (n || 0), 1); return F.dstr(t); };

/* ============ الكشوفات ============ */
let repCache = null;
const people = () => { const ps = [...new Set(F.items('debt').concat(F.items('inst')).map(x => (x.who || '').trim()).filter(Boolean))]; return ps.length ? `<div class="card"><h3>📄 كشف حساب لشخص (A4)</h3><div class="mut xs" style="margin-bottom:8px">اختار الشخص اللي يطلبك، يطلعله كشف بكل ديونه وأقساطه ودفعاته.</div><div class="chips" style="flex-wrap:wrap">${ps.map(n => `<button class="pill" data-who="${esc(n)}">👤 ${esc(n)}</button>`).join('')}</div></div>` : ''; };
F.pages.reports = {
  render() {
    const u = F.ui, t = F.today();
    return `${bk()}<div class="card"><h3>📄 الكشوفات والتقارير</h3>
      <div class="field"><label>نوع الكشف</label><div class="chips" style="flex-wrap:wrap">${F.REPORT_TYPES.map(r => `<button class="pill ${u.rtype === r[0] ? 'on' : ''}" data-rt="${r[0]}">${r[1]}</button>`).join('')}</div></div>
      <div class="field"><label>الفترة</label><div class="chips" style="flex-wrap:wrap;margin-bottom:8px">${[['m0', 'هذا الشهر'], ['m1', 'الشهر الماضي'], ['m3', 'آخر 3 أشهر'], ['y', 'هذه السنة'], ['all', 'الكل']].map(r => `<button class="pill" data-rp="${r[0]}">${r[1]}</button>`).join('')}</div>
        <div class="grid2"><div><label class="xs mut">من</label><input class="inp n dmy" type="text" inputmode="numeric" placeholder="يوم/شهر/سنة" maxlength="10" dir="ltr" autocomplete="off" id="rf" value="${u.rfrom || ''}"></div><div><label class="xs mut">إلى</label><input class="inp n dmy" type="text" inputmode="numeric" placeholder="يوم/شهر/سنة" maxlength="10" dir="ltr" autocomplete="off" id="rt" value="${u.rto || ''}"></div></div></div>
      <button class="btn pri blk" id="rgo">عرض الكشف</button></div>${people()}<div id="rout"></div>`;
  },
  bind(v) {
    v.onclick = e => {
      const g = e.target.closest('[data-go]'); if (g) { F.go(g.dataset.go); return; }
      const wh = e.target.closest('[data-who]'); if (wh) { F.openStatement({ who: wh.dataset.who }); return; }
      const rt = e.target.closest('[data-rt]'); if (rt) { F.ui.rtype = rt.dataset.rt; F.$$('[data-rt]', v).forEach(x => x.classList.toggle('on', x === rt)); return; }
      const rp = e.target.closest('[data-rp]'); if (rp) {
        const t = F.today(), k = rp.dataset.rp; let f = '', to = t;
        if (k === 'm0') f = monthStart(t); else if (k === 'm1') { f = monthStart(t, -1); to = F.addDays(monthStart(t), -1); } else if (k === 'm3') f = monthStart(t, -2); else if (k === 'y') f = t.slice(0, 4) + '-01-01'; else { f = ''; to = ''; }
        $('#rf', v).value = f; $('#rt', v).value = to; return;
      }
      if (e.target.closest('#rgo')) show(v);
    };
  }
};
async function show(v) {
  F.ui.rfrom = $('#rf', v).value; F.ui.rto = $('#rt', v).value; const out = $('#rout', v), btn = $('#rgo', v);
  btn.disabled = true; out.innerHTML = '<div class="card empty"><div class="spin"></div><div style="margin-top:8px">جاري تجهيز الكشف...</div></div>';
  try {
    const rep = F.reportData(F.ui.rtype, F.ui.rfrom, F.ui.rto), pages = await F.renderReport(rep), nm = F.reportName(rep);
    out.innerHTML = `<div class="card"><div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn pri grow" id="rpdf">⬇️ PDF</button><button class="btn grow" id="rcsv">📊 Excel (CSV)</button></div><div class="mut xs" style="margin-top:8px">${pages.length} صفحة · على الآيفون يطلع خيار الحفظ بالملفات أو المشاركة.</div></div>${pages.map((p, i) => `<img class="rpage" alt="صفحة ${i + 1}" src="${p.toDataURL('image/jpeg', .85)}">`).join('')}`;
    $('#rpdf', out).onclick = async () => { try { await F.saveFile(nm + '.pdf', await F.pdfFromCanvases(pages)); } catch (e) { F.toast('تعذر إنشاء PDF'); } };
    $('#rcsv', out).onclick = async () => { try { await F.saveFile(nm + '.csv', new Blob([F.csvOf(rep.csv)], { type: 'text/csv;charset=utf-8' })); } catch (e) { F.toast('تعذر إنشاء الملف'); } };
  } catch (e) { console.error(e); out.innerHTML = '<div class="card empty">تعذر إنشاء الكشف</div>'; }
  btn.disabled = false;
}

/* ============ المساعد الذكي ============ */
F.pages.ai = {
  render() {
    const rows = [['all', '📚', 'كل حساباتي', 'تحليل شامل وخطة'], ['exp', '🧾', 'المصاريف', 'وين تروح فلوسك وكيف توفر'], ['debt', '💳', 'الديون', 'أولوية التسديد'], ['inst', '🗓️', 'الأقساط', 'ثقلها وجدولها'], ['recv', '🤲', 'الي اطلبهم', 'مطالباتك']];
    return `${bk()}<div class="card"><h3>🤖 المساعد الذكي <small>Gemini</small></h3><div class="mut sm" style="margin-bottom:8px">اختر أي جزء تريد تحليله، أو اسأل سؤالك الخاص. وتكدر تصوّر فاتورة أو تكتب مصاريفك من زر +.</div>${rows.map(r => `<button class="lrow" style="width:100%;text-align:start" data-ai="${r[0]}"><div class="ic">${r[1]}</div><div class="grow"><div class="tt">${r[2]}</div><div class="ds">${r[3]}</div></div><span class="chev">‹</span></button>`).join('')}</div><div id="aist"></div>`;
  },
  bind(v) {
    v.onclick = e => { const g = e.target.closest('[data-go]'); if (g) { F.go(g.dataset.go); return; } const a = e.target.closest('[data-ai]'); if (a) F.openAI(a.dataset.ai); };
    F.api('/api/status').then(s => { if (!s.ai && $('#aist', v)) $('#aist', v).innerHTML = '<div class="alert bad"><div class="ai">⚠️</div><div><b>مفتاح Gemini غير مضاف</b><span>أضف GEMINI_API_KEY بإعدادات Vercel</span></div></div>'; }).catch(() => {});
  }
};

/* ============ الإعدادات ============ */
F.pages.settings = {
  render() {
    const c = F.cfg();
    return `${bk()}<div class="card"><h3>👤 عام</h3><div class="field"><label>الاسم (يطلع بالواجهة)</label><input class="inp" id="sn" maxlength="40" value="${esc(c.name)}"></div>
      <div class="field"><label>أنبّهني قبل الموعد بـ (أيام)</label><div class="stepper"><button type="button" data-sa="-1">−</button><input id="sd" inputmode="numeric" value="${c.alertDays}"><button type="button" data-sa="1">+</button></div></div><button class="btn pri blk" id="ssave">حفظ</button></div>
    <div class="card"><div class="row spread" style="margin-bottom:6px"><h3 style="margin:0">🧾 فروع المصاريف</h3><button class="btn sm pri" data-cadd="1">+ فرع</button></div>${c.cats.map(x => `<button class="fcard" style="width:100%;text-align:start" data-ce="${esc(x.id)}"><div class="ic2" style="background:${F.catColor(x.id)}">${x.e}</div><div class="grow"><b>${esc(x.n)}</b></div><span class="chev">‹</span></button>`).join('')}</div>
    <div class="card"><h3>💾 نسخة احتياطية</h3><div class="mut sm" style="margin-bottom:10px">حمّل نسخة من كل بياناتك، أو استرجعها.</div><div class="grid2"><button class="btn" id="sbk">تنزيل نسخة</button><button class="btn" id="srs">استرجاع نسخة</button></div></div>
    <div class="card"><button class="btn red blk" id="slo">تسجيل خروج</button></div>`;
  },
  bind(v) {
    v.onclick = e => {
      const g = e.target.closest('[data-go]'); if (g) { F.go(g.dataset.go); return; }
      const sa = e.target.closest('[data-sa]'); if (sa) { const i = $('#sd', v); i.value = Math.max(0, Math.min(30, Math.round(F.num(i.value)) + parseInt(sa.dataset.sa, 10))); return; }
      if (e.target.closest('#ssave')) { const c = F.cfg(); c.name = $('#sn', v).value.trim() || 'مهدي كمونة'; c.alertDays = Math.max(0, Math.min(30, Math.round(F.num($('#sd', v).value)))); F.saveCfg(c); F.toast('تم الحفظ'); return; }
      if (e.target.closest('[data-cadd]')) return openCat(); const ce = e.target.closest('[data-ce]'); if (ce) return openCat(F.cfg().cats.find(x => x.id === ce.dataset.ce));
      if (e.target.closest('[data-sadd]')) return openSrc(); const se = e.target.closest('[data-se]'); if (se) return openSrc(F.cfg().srcs.find(x => x.id === se.dataset.se));
      if (e.target.closest('#sbk')) { const docs = F.allDocs(); F.saveFile('حساباتي-نسخة-' + F.today() + '.json', new Blob([JSON.stringify({ app: 'acc', v: 1, docs })], { type: 'application/json' })); return; }
      if (e.target.closest('#srs')) { const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'application/json'; inp.onchange = async () => { try { const j = JSON.parse(await inp.files[0].text()); if (j.app !== 'acc' || !j.docs) throw 0; if (!(await F.confirm('الاسترجاع يستبدل البيانات الحالية بالنسخة. متأكد؟', 'استرجاع', true))) return; let n = 0; for (const id of Object.keys(j.docs)) if (/^(cfg|debt|inst|recv|[xi]-\d{4}-\d{2})$/.test(id)) { F.set(id, j.docs[id]); n++; } F.toast('تم استرجاع ' + n + ' سجل'); } catch (er) { F.toast('ملف غير صالح'); } }; inp.click(); return; }
      if (e.target.closest('#slo')) { F.confirm('تسجيل خروج؟', 'خروج').then(async ok => { if (ok) { await F.logout(); location.reload(); } }); }
    };
  }
};
const EMOJIS = '🚗 ⛽ 🔧 🚬 💨 ☕ 🏋️ 🍗 🍔 🍕 🥬 🛒 👕 👟 👰 👼 🍼 📶 📱 ⚡ 🔌 🔥 💈 💊 🏥 🎓 📚 🎁 ✈️ 🏠 🧾 💡 🚿 🐱 🎮 🎬 🕌 💸 🧴 🔑'.split(' ');
function emojiPick(sh, cur) {
  const box = $('#emo', sh); box.innerHTML = EMOJIS.map(e => `<button type="button" class="emo ${e === cur ? 'on' : ''}" data-e="${e}">${e}</button>`).join('');
  box.onclick = ev => { const b = ev.target.closest('[data-e]'); if (b) { $('#ce', sh).value = b.dataset.e; F.$$('.emo', box).forEach(x => x.classList.toggle('on', x === b)); } };
}
function openCat(c) {
  const sh = F.sheet(`<h2>${c ? 'تعديل فرع' : 'فرع جديد'}</h2><div class="field"><label>الاسم</label><input class="inp" id="cn" maxlength="30" value="${esc((c && c.n) || '')}"></div><div class="field"><label>الرمز</label><input class="inp" id="ce" maxlength="4" value="${esc((c && c.e) || '🧾')}" style="text-align:center;font-size:1.6rem"><div id="emo" class="emogrid"></div></div><div class="grid2"><button class="btn pri" id="cs">حفظ</button>${c && c.id !== 'other' ? '<button class="btn red" id="cd">حذف</button>' : '<button class="btn" id="cc">إلغاء</button>'}</div>`);
  emojiPick(sh, c && c.e);
  $('#cs', sh).onclick = () => { const n = $('#cn', sh).value.trim(), e = $('#ce', sh).value.trim() || '🧾'; if (!n) return F.toast('اكتب الاسم'); const cfg = F.cfg(); if (c) cfg.cats = cfg.cats.map(x => x.id === c.id ? Object.assign({}, x, { n, e }) : x); else { const o = cfg.cats.findIndex(x => x.id === 'other'); const nc = { id: 'c_' + F.uid(), n, e }; if (o >= 0) cfg.cats.splice(o, 0, nc); else cfg.cats.push(nc); } F.saveCfg(cfg); F.closeSheet(); F.toast('تم'); };
  const cc = $('#cc', sh); if (cc) cc.onclick = () => F.closeSheet();
  const cd = $('#cd', sh); if (cd) cd.onclick = async () => { if (await F.confirm('حذف الفرع "' + c.n + '"؟ المصاريف القديمة تبقى بدون اسم فرع.', 'حذف', true)) { const cfg = F.cfg(); cfg.cats = cfg.cats.filter(x => x.id !== c.id); F.saveCfg(cfg); F.toast('انحذف'); } };
}
function openSrc(s) {
  const sh = F.sheet(`<h2>${s ? 'تعديل مصدر' : 'مصدر دخل جديد'}</h2><div class="field"><label>الاسم</label><input class="inp" id="cn" maxlength="30" value="${esc((s && s.n) || '')}"></div><div class="field"><label>الرمز</label><input class="inp" id="ce" maxlength="4" value="${esc((s && s.e) || '💵')}" style="text-align:center;font-size:1.6rem"><div id="emo" class="emogrid"></div></div><div class="grid2"><button class="btn pri" id="cs">حفظ</button>${s ? '<button class="btn red" id="cd">حذف</button>' : '<button class="btn" id="cc">إلغاء</button>'}</div>`);
  emojiPick(sh, s && s.e);
  $('#cs', sh).onclick = () => { const n = $('#cn', sh).value.trim(), e = $('#ce', sh).value.trim() || '💵'; if (!n) return F.toast('اكتب الاسم'); const cfg = F.cfg(); if (s) cfg.srcs = cfg.srcs.map(x => x.id === s.id ? Object.assign({}, x, { n, e }) : x); else cfg.srcs = cfg.srcs.concat([{ id: 's_' + F.uid(), n, e }]); F.saveCfg(cfg); F.closeSheet(); F.toast('تم'); };
  const cc = $('#cc', sh); if (cc) cc.onclick = () => F.closeSheet();
  const cd = $('#cd', sh); if (cd) cd.onclick = async () => { if (await F.confirm('حذف المصدر "' + s.n + '"؟ الواردات القديمة تبقى.', 'حذف', true)) { const cfg = F.cfg(); cfg.srcs = cfg.srcs.filter(x => x.id !== s.id); F.saveCfg(cfg); F.toast('انحذف'); } };
}
})();
