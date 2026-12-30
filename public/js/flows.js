/* الشاشات السفلية: إضافة وتعديل المصاريف والواردات والديون والتسديد والذكاء الاصطناعي */
(function () {
'use strict';
const F = window.FIT, $ = F.$, esc = F.esc, fmt = F.iqd, num = F.num, K = F.KINDS, M = F.M;

/* ---------- أدوات ---------- */
function compress(file, max, q) {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => { let w = img.naturalWidth, h = img.naturalHeight; const s = Math.min(1, max / Math.max(w, h)); w = Math.round(w * s); h = Math.round(h * s); const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.drawImage(img, 0, 0, w, h); URL.revokeObjectURL(url); res(c.toDataURL('image/jpeg', q || .7)); };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('img')); }; img.src = url;
  });
}
function pickImage() {
  return new Promise(res => {
    const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*'; inp.style.cssText = 'position:fixed;left:-999px;opacity:0';
    inp.onchange = () => { const f = inp.files && inp.files[0]; inp.remove(); res(f || null); };
    inp.addEventListener('cancel', () => { inp.remove(); res(null); });
    document.body.append(inp); inp.click();
  });
}
const amtField = (id, val, label) => `<div class="field"><label>${label}</label><div class="row" style="gap:8px"><input class="inp n amt" id="${id}" inputmode="decimal" placeholder="0" value="${val ? esc(val) : ''}" autocomplete="off"><button class="btn sm" type="button" data-k3="${id}" aria-label="ثلاث اصفار">+٠٠٠</button></div><div class="mut xs" id="${id}h" style="margin-top:4px;min-height:1.2em"></div></div>`;
function bindAmt(sh) {
  F.$$('input.amt', sh).forEach(i => { const h = $('#' + i.id + 'h', sh), up = () => { const n = num(i.value); h.textContent = n ? fmt(n) + (sh.dataset && sh.dataset.cur === 'USD' && /^(it3|it3m|pa)$/.test(i.id) ? ' دولار' : ' دينار') : ''; };
    const fm = () => { const raw = i.value, pos = i.selectionStart == null ? raw.length : i.selectionStart; const norm = raw.replace(/[٠-٩]/g, x => '٠١٢٣٤٥٦٧٨٩'.indexOf(x)); const before = norm.slice(0, pos).replace(/[^\d.]/g, '').length; let c = norm.replace(/[^\d.]/g, ''); const dot = c.indexOf('.'); if (dot >= 0) c = c.slice(0, dot + 1) + c.slice(dot + 1).replace(/\./g, ''); const [ip, dp] = c.split('.'); let out = (ip || '').replace(/^0+(?=\d)/, '').replace(/\B(?=(\d{3})+(?!\d))/g, ','); if (dp !== undefined) out += '.' + dp; if (out === raw) return; i.value = out; let k = 0, np = 0; while (np < out.length && k < before) { if (/[\d.]/.test(out[np])) k++; np++; } try { i.setSelectionRange(np, np); } catch (e) { } };
    i.addEventListener('input', () => { fm(); up(); }); fm(); up(); });
  F.$$('[data-k3]', sh).forEach(b => b.onclick = () => { const i = $('#' + b.dataset.k3, sh); i.value = (i.value || '1') + '000'; i.dispatchEvent(new Event('input')); i.focus(); });
}
const dateField = (id, val, o) => { o = o || {}; const t = F.today(); return `<div class="field"><label>${o.label || 'التاريخ'}</label>${o.chips === false ? '' : `<div class="chips" style="margin-bottom:8px">${[[0, 'اليوم'], [1, 'أمس'], [2, 'قبل يومين']].map(c => `<button type="button" class="pill ${val === F.addDays(t, -c[0]) ? 'on' : ''}" data-dc="${id}|${c[0]}">${c[1]}</button>`).join('')}</div>`}<input class="inp n dmy" type="text" inputmode="numeric" placeholder="يوم/شهر/سنة" maxlength="10" dir="ltr" autocomplete="off" id="${id}" value="${val || ''}" ${o.future ? '' : `data-max="${t}"`}></div>`; };
function bindDate(sh) {
  F.$$('[data-dc]', sh).forEach(b => b.onclick = () => { const [id, n] = b.dataset.dc.split('|'); $('#' + id, sh).value = F.addDays(F.today(), -n); F.$$(`[data-dc^="${id}|"]`, sh).forEach(x => x.classList.toggle('on', x === b)); });
  F.$$('input.dmy', sh).forEach(i => i.addEventListener('change', () => F.$$(`[data-dc^="${i.id}|"]`, sh).forEach(x => x.classList.toggle('on', F.addDays(F.today(), -x.dataset.dc.split('|')[1]) === i.value))));
}
const photoField = st => `<div class="field"><label>صورة (اختياري)</label><div id="phBox"></div></div>`;
function drawPhoto(sh, st, onRead) {
  const b = $('#phBox', sh); if (!b) return;
  b.innerHTML = st.img ? `<div class="row" style="gap:10px;align-items:flex-start"><img src="${esc(st.img)}" class="thumb" style="max-height:120px" id="phImg" alt=""><div class="col" style="display:grid;gap:8px"><button class="btn sm" type="button" id="phDel">✕ إزالة</button>${onRead ? '<button class="btn sm pri" type="button" id="phRead">🔍 اقرأها بالذكاء</button>' : ''}</div></div>` : `<button class="btn blk" type="button" id="phAdd">📎 إرفاق صورة (فاتورة / وصل)</button>`;
  const add = $('#phAdd', b); if (add) add.onclick = async () => { const f = await pickImage(); if (!f) return; try { st.img = await compress(f, 640, .6); st.big = await compress(f, 1000, .7); drawPhoto(sh, st, onRead); } catch (e) { F.toast('تعذر قراءة الصورة'); } };
  const del = $('#phDel', b); if (del) del.onclick = () => { st.img = ''; st.big = ''; drawPhoto(sh, st, onRead); };
  const rd = $('#phRead', b); if (rd) rd.onclick = () => onRead();
  const im = $('#phImg', b); if (im) im.onclick = () => F.zoomImg(st.img);
}
F.zoomImg = src => { const sh = F.sheet(`<img src="${esc(src)}" style="width:100%;border-radius:16px" alt="">`); return sh; };

/* ---------- الذكاء الاصطناعي: نداء الخادم ---------- */
const AIERR = { 401: 'انتهت الجلسة، سجّل دخول من جديد', 413: 'الصورة أو البيانات كبيرة', 429: 'طلبات كثيرة، انتظر دقيقة', 503: 'مفتاح Gemini غير مضاف بالموقع (GEMINI_API_KEY)' };
F.ai = async body => {
  let last;
  for (let i = 0; i < 2; i++) {
    try { return await F.api('/api/analyze', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.assign({ today: F.today(), cats: F.cfg().cats.map(c => ({ id: c.id, n: c.n })) }, body)) }); }
    catch (e) { last = e; if (e.status === 401 || e.status === 503 || e.status === 413 || e.status === 400) break; await new Promise(r => setTimeout(r, 700)); }
  }
  const b = last.body || {}; const err = new Error(AIERR[last.status] || ('صار خطأ بالتحليل' + (b.st ? ' (' + b.st + ')' : ''))); err.status = last.status; throw err;
};
const md = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').split('\n').map(l => /^\s*[-•]\s+/.test(l) ? `<div class="mdli">• ${l.replace(/^\s*[-•]\s+/, '')}</div>` : l.trim() ? `<p style="margin:6px 0">${l}</p>` : '').join('');
const busy = msg => F.sheet(`<div class="empty" style="padding:38px 0"><div class="spin"></div><div style="margin-top:12px">${msg}</div></div>`);

/* ---------- مصروف ---------- */
F.openExp = (e, pre) => {
  const st = { cat: (e && e.cat) || (pre && pre.cat) || '', img: (e && e.img) || (pre && pre.img) || '', big: (pre && pre.big) || '' }, d0 = (e && e.d) || (pre && pre.d) || F.today(), cats = F.cfg().cats;
  const sh = F.sheet(`<h2>${e ? 'تعديل مصروف' : 'مصروف جديد'}</h2>${pre && pre.msg ? `<div class="alert warn"><div class="ai">🤖</div><div><b>${esc(pre.msg)}</b><span>راجع البيانات وعدّلها إذا لزم</span></div></div>` : ''}
    ${amtField('xa', (e && e.amt) || (pre && pre.amt) || '', 'المبلغ (دينار)')}
    <div class="field"><label>الفرع</label><div class="cgrid">${cats.map(c => `<button type="button" class="ctile ${st.cat === c.id ? 'sel' : ''}" style="background:${F.catColor(c.id)}" data-c="${esc(c.id)}"><span>${c.e}</span><b>${esc(c.n)}</b></button>`).join('')}</div></div>
    ${dateField('xd', d0)}
    <div class="field"><label>ملاحظة (اختياري)</label><input class="inp" id="xn" maxlength="120" value="${esc((e && e.note) || (pre && pre.note) || '')}" placeholder="مثلاً: تعبئة كاملة"></div>
    ${photoField()}
    <div class="grid2" style="margin-top:6px"><button class="btn pri" id="xs">حفظ</button>${e ? '<button class="btn red" id="xdel">حذف</button>' : '<button class="btn" id="xc">إلغاء</button>'}</div>`);
  bindAmt(sh); bindDate(sh);
  const read = async () => { if (!st.big && !st.img) return; const b2 = busy('الذكاء الاصطناعي يقرأ الفاتورة...'); try { const r = await F.ai({ kind: 'receipt', images: [st.big || st.img] }); F.closeSheet(true); F.openExp(e, { amt: r.amount || '', cat: r.cat || st.cat, d: r.date || d0, note: [r.merchant, r.note].filter(Boolean).join(' - '), img: st.img, big: st.big, msg: r.amount ? 'قرأ الذكاء الفاتورة' : 'ما لقى مبلغ واضح بالصورة' }); } catch (er) { F.closeSheet(true); F.toast(er.message); F.openExp(e, { img: st.img, big: st.big, amt: num($('#xa') && $('#xa').value) || '' }); } };
  drawPhoto(sh, st, read);
  F.$$('[data-c]', sh).forEach(b => b.onclick = () => { st.cat = b.dataset.c; F.$$('.ctile', sh).forEach(x => x.classList.toggle('sel', x === b)); });
  $('#xs', sh).onclick = () => {
    const amt = num($('#xa', sh).value); if (!(amt > 0)) return F.toast('اكتب المبلغ'); if (!st.cat) return F.toast('اختر الفرع'); const d = $('#xd', sh).value; if (!d) return F.toast('اختر التاريخ');
    F.upsert('x', { id: (e && e.id) || F.uid(), d, amt, cat: st.cat, note: $('#xn', sh).value.trim(), img: st.img || undefined, src: (e && e.src) || (pre && pre.msg ? 'ai' : undefined), at: (e && e.at) || Date.now(), t: (e && e.t) || Date.now(), ref: e && e.ref });
    F.closeSheet(); F.toast(e ? 'تم التعديل' : 'تمت إضافة المصروف' + (d !== F.today() ? ' بتاريخ ' + F.dateShort(d) : ''));
  };
  const c = $('#xc', sh); if (c) c.onclick = () => F.closeSheet();
  const dl = $('#xdel', sh); if (dl) dl.onclick = async () => { if (await F.confirm('حذف هذا المصروف؟', 'حذف', true)) { F.removeEntry('x', e.id); F.toast('انحذف'); } };
};
F.openReceipt = async () => {
  const f = await pickImage(); if (!f) return; let img, big;
  try { img = await compress(f, 640, .6); big = await compress(f, 1000, .7); } catch (e) { return F.toast('تعذر قراءة الصورة'); }
  busy('الذكاء الاصطناعي يقرأ الفاتورة...');
  try { const r = await F.ai({ kind: 'receipt', images: [big] }); F.closeSheet(true); F.openExp(null, { amt: r.amount || '', cat: r.cat, d: r.date && r.date <= F.today() ? r.date : F.today(), note: [r.merchant, r.note].filter(Boolean).join(' - '), img, big, msg: r.amount ? 'قرأ الذكاء الفاتورة' : 'ما لقى مبلغ واضح بالصورة' }); }
  catch (er) { F.closeSheet(true); F.toast(er.message); F.openExp(null, { img, big }); }
};
F.openQuick = () => {
  const sh = F.sheet(`<h2>اكتب مصاريفك</h2><div class="mut sm" style="margin-bottom:10px">اكتب بالعامية، مثال: «بانزين ٢٠ الف وكوفي ٣ الاف وماركت ٤٥ الف». تكدر تكتب أمس أو قبل يومين.</div><div class="field"><textarea class="inp" id="qt" rows="4" maxlength="700" placeholder="اكتب مصاريفك هنا..."></textarea></div><button class="btn pri blk" id="qgo">🤖 حلّل وأضف</button>`);
  $('#qgo', sh).onclick = async () => {
    const text = $('#qt', sh).value.trim(); if (text.length < 2) return F.toast('اكتب شي أول');
    $('#qgo', sh).disabled = true; $('#qgo', sh).innerHTML = '<span class="spin"></span> جاري التحليل';
    try { const r = await F.ai({ kind: 'quick', text }); if (!r.items || !r.items.length) throw new Error('ما فهمت أي مبلغ، وضّح أكثر'); showQuick(r.items); }
    catch (er) { F.toast(er.message); $('#qgo', sh).disabled = false; $('#qgo', sh).textContent = '🤖 حلّل وأضف'; }
  };
  setTimeout(() => $('#qt', sh).focus(), 250);
};
function showQuick(items) {
  const cats = F.cfg().cats, other = cats.find(c => c.id === 'other') || cats[cats.length - 1];
  const sh = F.sheet(`<h2>راجع وأضف</h2><div class="mut sm" style="margin-bottom:8px">عدّل أي سطر أو شيل علامة اللي ما تريده.</div>${items.map((i, k) => `<div class="card" style="padding:12px;margin-bottom:10px" data-r="${k}"><div class="row" style="gap:10px;margin-bottom:8px"><input type="checkbox" checked class="chk"><input class="inp n amt" style="flex:1" id="qa${k}" inputmode="decimal" value="${i.amount}"><input class="inp n dmy" type="text" inputmode="numeric" placeholder="يوم/شهر/سنة" maxlength="10" dir="ltr" autocomplete="off" id="qd${k}" style="flex:1" data-max="${F.today()}" value="${i.date && i.date <= F.today() ? i.date : F.today()}"></div><div class="row" style="gap:8px"><select class="inp" id="qc${k}" style="flex:1">${cats.map(c => `<option value="${esc(c.id)}" ${c.id === (i.cat || other.id) ? 'selected' : ''}>${c.e} ${esc(c.n)}</option>`).join('')}</select><input class="inp" id="qn${k}" style="flex:1" value="${esc(i.note || '')}" placeholder="ملاحظة"></div></div>`).join('')}<div class="row spread" style="margin:8px 0"><span class="mut">المجموع</span><b id="qtot"></b></div><button class="btn pri blk" id="qsave">إضافة المحدد</button>`);
  const tot = () => { let t = 0; items.forEach((i, k) => { if ($('[data-r="' + k + '"] .chk', sh).checked) t += num($('#qa' + k, sh).value); }); $('#qtot', sh).innerHTML = M(t) + ' د.ع'; };
  sh.addEventListener('input', tot); sh.addEventListener('change', tot); tot();
  $('#qsave', sh).onclick = () => {
    let n = 0; items.forEach((i, k) => { if (!$('[data-r="' + k + '"] .chk', sh).checked) return; const amt = num($('#qa' + k, sh).value); if (amt > 0) { F.upsert('x', { id: F.uid(), d: $('#qd' + k, sh).value || F.today(), amt, cat: $('#qc' + k, sh).value, note: $('#qn' + k, sh).value.trim(), src: 'ai', at: Date.now(), t: Date.now() + k }); n++; } });
    F.closeSheet(); F.toast(n ? `تمت إضافة ${n} مصروف` : 'ما انضاف شي');
  };
}

/* ---------- واردات المخزن ---------- */
F.openInc = e => {
  const cfg = F.cfg(), srcs = [{ id: 'open', e: '🏁', n: 'رصيد افتتاحي' }].concat(cfg.srcs); let src = (e && e.src) || (cfg.srcs[0] || {}).id;
  const sh = F.sheet(`<h2>${e ? 'تعديل وارد' : 'وارد للمخزن'}</h2>${amtField('ia', (e && e.amt) || '', 'المبلغ (دينار)')}
    <div class="field"><label>مصدر الدخل</label><div class="chips" id="isrc" style="flex-wrap:wrap">${srcs.map(s => `<button type="button" class="pill ${src === s.id ? 'on' : ''}" data-s="${esc(s.id)}">${s.e} ${esc(s.n)}</button>`).join('')}<button type="button" class="pill" data-s="__new">➕ مصدر جديد</button></div><input class="inp hide" id="isn" maxlength="30" placeholder="اسم المصدر الجديد" style="margin-top:8px"></div>
    ${dateField('id1', (e && e.d) || F.today())}
    <div class="field"><label>ملاحظة (اختياري)</label><input class="inp" id="in1" maxlength="120" value="${esc((e && e.note) || '')}"></div>
    <div class="grid2"><button class="btn pri" id="is">حفظ</button>${e ? '<button class="btn red" id="idel">حذف</button>' : '<button class="btn" id="ic">إلغاء</button>'}</div>`);
  bindAmt(sh); bindDate(sh);
  F.$$('[data-s]', sh).forEach(b => b.onclick = () => { src = b.dataset.s; F.$$('#isrc .pill', sh).forEach(x => x.classList.toggle('on', x === b)); $('#isn', sh).classList.toggle('hide', src !== '__new'); if (src === '__new') $('#isn', sh).focus(); });
  $('#is', sh).onclick = () => {
    const amt = num($('#ia', sh).value); if (!(amt > 0)) return F.toast('اكتب المبلغ'); const d = $('#id1', sh).value; if (!d) return F.toast('اختر التاريخ');
    let sid = src; if (src === '__new') { const nm = $('#isn', sh).value.trim(); if (!nm) return F.toast('اكتب اسم المصدر'); const c = F.cfg(), ex = c.srcs.find(s => s.n === nm); sid = ex ? ex.id : 's_' + F.uid(); if (!ex) { c.srcs = c.srcs.concat([{ id: sid, e: '💵', n: nm }]); F.saveCfg(c); } }
    F.upsert('i', { id: (e && e.id) || F.uid(), d, amt, src: sid, note: $('#in1', sh).value.trim(), at: (e && e.at) || Date.now(), t: (e && e.t) || Date.now(), ref: e && e.ref });
    F.closeSheet(); F.toast(e ? 'تم التعديل' : 'دخل المخزن ✓');
  };
  const c = $('#ic', sh); if (c) c.onclick = () => F.closeSheet();
  const dl = $('#idel', sh); if (dl) dl.onclick = async () => { if (await F.confirm('حذف هذا الوارد؟', 'حذف', true)) { F.removeEntry('i', e.id); F.toast('انحذف'); } };
};

/* ---------- دين / قسط / مطلوب ---------- */
F.openItem = (kind, it) => {
  const kd = K[kind], isR = kind === 'recv', st = { img: (it && it.img) || '' }, nm = new Date(), def = F.dstr(new Date(nm.getFullYear(), nm.getMonth() + 1, nm.getDate()));
  const months0 = it ? (it.months || 0) : (kind === 'inst' ? 12 : kind === 'debt' ? 6 : 0);
  let cur = it && it.cur === 'USD' ? 'USD' : 'IQD'; const locked = !!(it && (it.pays || []).length);
  const sh = F.sheet(`<h2>${it ? 'تعديل ' : ''}${it ? kd.n : kd.add}</h2>
    <div class="field"><label>العملة${locked ? ' (ما تتغير بعد وجود تسديدات)' : ''}</label><div class="curseg" id="itCur"><button type="button" class="pill ${cur === 'IQD' ? 'on' : ''}" data-cu="IQD" ${locked ? 'disabled' : ''}>🇮🇶 دينار عراقي</button><button type="button" class="pill ${cur === 'USD' ? 'on' : ''}" data-cu="USD" ${locked ? 'disabled' : ''}>💵 دولار</button></div></div>
    <div class="field"><label>${kind === 'inst' ? 'اسم القسط (مثلاً: قسط السيارة)' : isR ? 'عنوان (مثلاً: سلفة علي)' : 'اسم الدين (مثلاً: دين المحل)'}</label><input class="inp" id="it1" maxlength="60" value="${esc((it && it.title) || '')}"></div>
    <div class="field"><label>${isR ? 'الشخص اللي عليه المبلغ' : 'الجهة / الشخص (لمن الدين)'}</label><input class="inp" id="it2" maxlength="60" value="${esc((it && it.who) || '')}"></div>
    ${amtField('it3', (it && it.total) || '', isR ? 'المبلغ الكلي المطلوب' : 'المبلغ الكلي')}
    <div class="field"><label>${isR ? 'تقسيم الاسترجاع على كم شهر (0 = بدون تقسيم)' : kind === 'inst' ? 'عدد الأشهر' : 'تقسيم على كم شهر (0 = بدون تقسيم)'}</label><div class="chips" id="it4c" style="margin-bottom:8px">${[[0, 'حر'], [3, '٣'], [6, '٦'], [9, '٩'], [12, '١٢'], [18, '١٨'], [24, '٢٤']].map(c => `<button type="button" class="pill" data-mc="${c[0]}">${c[1]}${c[0] ? ' شهر' : ''}</button>`).join('')}</div><div class="stepper"><button type="button" data-st="-1">−</button><input id="it4" inputmode="numeric" value="${months0}"><button type="button" data-st="1">+</button></div><div class="mut xs" id="it4h" style="text-align:center;margin-top:6px"></div></div>
    <div id="itM">${amtField('it3m', (it && it.monthly) || '', isR ? 'دفعة شهرية ثابتة (اختياري) — الأخيرة تكون المتبقي' : 'قسط شهري ثابت (اختياري) — القسط الأخير يكون المتبقي')}</div>
    <div id="itS"><div class="field"><label>${isR ? 'تاريخ أول استلام' : 'تاريخ أول تسديد'} (من هنا أحسب موعد كل شهر)</label><input class="inp n dmy" type="text" inputmode="numeric" placeholder="يوم/شهر/سنة" maxlength="10" dir="ltr" autocomplete="off" id="it5" value="${esc((it && it.start) || def)}"><div class="mut xs" id="itP" style="margin-top:8px;line-height:1.9"></div></div></div>
    <div id="itD"><div class="field"><label>موعد التسديد (اختياري)</label><input class="inp n dmy" type="text" inputmode="numeric" placeholder="يوم/شهر/سنة" maxlength="10" dir="ltr" autocomplete="off" id="it6" value="${esc((it && it.due) || '')}"></div></div>
    ${dateField('it7', (it && it.date) || F.today(), { label: 'تاريخ ' + (isR ? 'إعطاء المبلغ' : 'أخذ الدين') })}
    <div class="field"><label>ملاحظات</label><textarea class="inp" id="it8" rows="2" maxlength="400">${esc((it && it.note) || '')}</textarea></div>
    ${photoField()}
    <div class="grid2" style="margin-top:10px"><button class="btn pri" id="its">حفظ</button><button class="btn" id="itc">إلغاء</button></div>`);
  sh.dataset.cur = cur; bindAmt(sh); bindDate(sh); drawPhoto(sh, st, null);
  const lb = id => $('#' + id, sh).closest('.field').querySelector('label'), lb0 = { it3: lb('it3').textContent, it3m: lb('it3m').textContent };
  const upd = (ev) => {
    const U = cur === 'USD' ? '$' : '', UU = U ? '' : ' د.ع', fm2 = x => U + fmt(x); lb('it3').textContent = lb0.it3 + (U ? ' (بالدولار $)' : ''); lb('it3m').textContent = lb0.it3m + (U ? ' (بالدولار $)' : '');
    { const t0 = num($('#it3', sh).value), m0 = num($('#it3m', sh).value), id = ev && ev.target && ev.target.id; if ((id === 'it3' || id === 'it3m') && t0 > 0 && m0 > 0) $('#it4', sh).value = Math.min(240, Math.max(1, Math.ceil(t0 / m0 - 1e-9))); }
    const n = Math.max(0, Math.round(num($('#it4', sh).value))), t = num($('#it3', sh).value), m = num($('#it3m', sh).value);
    $('#itM', sh).classList.toggle('hide', n < 1); $('#itS', sh).classList.toggle('hide', n < 1); $('#itD', sh).classList.toggle('hide', n >= 1);
    F.$$('[data-mc]', sh).forEach(b => b.classList.toggle('on', parseInt(b.dataset.mc, 10) === n));
    const per = m > 0 ? m : (t && n ? Math.round(t / n) : 0), lastAmt = t && n ? t - per * (n - 1) : 0, bad = n >= 1 && m > 0 && t > 0 && lastAmt <= 0;
    const sd = $('#it5', sh).value;
    $('#itP', sh).innerHTML = n >= 1 && sd ? (() => { const pick = n <= 4 ? [...Array(n).keys()] : [0, 1, 2, n - 1]; return pick.map((i, k) => (k === 3 && n > 4 ? '… ' : '') + `<b>${i + 1}</b>: ${F.dmy(F.dueDate(sd, i))}${t && per ? ' (' + fm2(i === n - 1 ? Math.max(0, lastAmt) : per) + ')' : ''}`).join(' · '); })() : '';
    $('#it4h', sh).textContent = n < 1 ? 'بدون تقسيم: دفعة وحدة أو دفعات حرة' : bad ? 'القسط الشهري كبير: مجموع الأقساط قبل الأخير يوصل أو يزيد على الكلي' : t && n ? (m > 0 ? (n === 1 ? `دفعة وحدة: ${fm2(t)}${UU}` : `الأقساط 1–${n - 1}: ${fm2(per)} · الأخير: ${fm2(lastAmt)}${UU}`) : `القسط الشهري ≈ ${fm2(t / n)}${UU}`) : '';
  };
  F.$$('[data-mc]', sh).forEach(b => b.onclick = () => { $('#it4', sh).value = b.dataset.mc; upd(); });
  F.$$('[data-cu]', sh).forEach(b => b.onclick = () => { if (b.disabled) return; cur = b.dataset.cu; sh.dataset.cur = cur; F.$$('[data-cu]', sh).forEach(x => x.classList.toggle('on', x === b)); F.$$('input.amt', sh).forEach(i => i.dispatchEvent(new Event('input'))); upd(); });
  F.$$('[data-st]', sh).forEach(b => b.onclick = () => { $('#it4', sh).value = Math.max(0, Math.min(240, Math.round(num($('#it4', sh).value)) + parseInt(b.dataset.st, 10))); upd(); });
  sh.addEventListener('input', upd); upd();
  $('#itc', sh).onclick = () => F.closeSheet();
  $('#its', sh).onclick = () => {
    const title = $('#it1', sh).value.trim(), months = Math.max(0, Math.min(240, Math.round(num($('#it4', sh).value)))), monthly = months >= 1 ? num($('#it3m', sh).value) : 0; let total = num($('#it3', sh).value); if (!(total > 0) && monthly > 0) total = monthly * months;
    if (!title) return F.toast('اكتب الاسم'); if (!(total > 0)) return F.toast('اكتب المبلغ الكلي'); if (kind === 'inst' && months < 1) return F.toast('القسط لازم عدد أشهر');
    if (monthly > 0 && monthly * (months - 1) >= total) return F.toast('القسط الشهري × (الأشهر − 1) لازم يكون أقل من المبلغ الكلي');
    if (it && total < F.paid(it)) return F.toast('المبلغ أقل من المسدد (' + (cur === 'USD' ? '$' : '') + fmt(F.paid(it)) + ')');
    
    const o = { id: (it && it.id) || F.uid(), title, who: $('#it2', sh).value.trim(), total, cur: cur === 'USD' ? 'USD' : undefined, months, monthly: monthly > 0 ? monthly : undefined, start: months >= 1 ? ($('#it5', sh).value || def) : '', due: months < 1 ? ($('#it6', sh).value || '') : '', date: $('#it7', sh).value || F.today(), note: $('#it8', sh).value.trim(), img: st.img || undefined, pays: (it && it.pays) || [], at: (it && it.at) || Date.now() };
    F.upsertItem(kind, o);
        F.closeSheet(); F.toast(it ? 'تم التعديل' : 'تمت الإضافة'); if (!it) { F.ui.dtab = kind; }
  };
};
F.openPay = (itemId, payId, pre) => {
  const it = F.findItem(itemId); if (!it) return; const kd = K[it.kind], isR = it.kind === 'recv', p = payId ? (it.pays || []).find(x => x.id === payId) : null;
  const room = F.remain(it) + (p ? p.amt : 0), nd = F.nextDue(it), usd = F.isUsd(it), fc = n => F.cfmt(it, n), MCs = n => usd ? '<span class="num">$' + fmt(n) + '</span>' : M(n) + ' د.ع';
  const sh = F.sheet(`<h2>${p ? 'تعديل دفعة' : kd.pay}: ${esc(it.title)}${usd ? ' 💵' : ''}</h2><div class="kv"><span class="mut">المتبقي</span><b>${MCs(room)}</b></div>
    ${nd && !p && F.sched(it) ? `<div class="kv"><span class="mut">متبقي من قسط الشهر ${nd.n} (${F.dmy(nd.due)})</span><b class="ambc">${MCs(Math.min(nd.amt, room))}</b></div>` : ''}
    ${amtField('pa', (p && p.amt) || pre || '', (isR ? 'المبلغ المستلم' : 'مبلغ التسديد') + (usd ? ' (بالدولار $)' : ''))}
    <div class="row" style="gap:8px;margin:-6px 0 12px;flex-wrap:wrap"><button type="button" class="btn sm" id="pfull">كامل المتبقي (${fc(room)})</button>${nd && !p && F.sched(it) ? `<button type="button" class="btn sm" id="pnext">القسط (${fc(Math.min(nd.amt, room))})</button>` : ''}</div>
    ${dateField('pd', (p && p.d) || F.today(), { label: 'تاريخ ' + (isR ? 'الاستلام' : 'التسديد') })}
    <div class="field"><label>ملاحظة (اختياري)</label><input class="inp" id="pn" maxlength="120" value="${esc((p && p.note) || '')}"></div>
    <div class="grid2"><button class="btn pri" id="ps">حفظ</button>${p ? '<button class="btn red" id="pdel">حذف الدفعة</button>' : '<button class="btn" id="pc">إلغاء</button>'}</div>`);
  sh.dataset.cur = usd ? 'USD' : ''; bindAmt(sh); bindDate(sh);
  $('#pfull', sh).onclick = () => { $('#pa', sh).value = room; $('#pa', sh).dispatchEvent(new Event('input')); };
  const pn = $('#pnext', sh); if (pn) pn.onclick = () => { $('#pa', sh).value = Math.min(nd.amt, room); $('#pa', sh).dispatchEvent(new Event('input')); };
  $('#ps', sh).onclick = () => {
    const amt = num($('#pa', sh).value); if (!(amt > 0)) return F.toast('اكتب المبلغ'); if (amt > room + 0.5) return F.toast('المبلغ أكبر من المتبقي (' + fc(room) + ')'); const d = $('#pd', sh).value; if (!d) return F.toast('اختر التاريخ');
    const cur = F.findItem(itemId), pays = (cur.pays || []).filter(x => !p || x.id !== p.id); pays.push({ id: (p && p.id) || F.uid(), d, amt, note: $('#pn', sh).value.trim(), at: (p && p.at) || Date.now() });
    F.upsertItem(cur.kind, Object.assign({}, cur, { pays })); F.closeSheet(); const c2 = F.findItem(itemId), nd2 = c2 && F.sched(c2) ? F.nextDue(c2) : null, left = nd && !p && nd2 && nd2.n === nd.n && nd2.amt > 0.5 ? ' · متبقي من قسط الشهر ' + nd2.n + ': ' + fc(nd2.amt) : '';
    F.toast(p ? 'تم التعديل' : (isR ? 'تم الاستلام ✓' : 'تم التسديد ✓') + (d !== F.today() ? ' بتاريخ ' + F.dateShort(d) : '') + left);
  };
  const c = $('#pc', sh); if (c) c.onclick = () => F.closeSheet();
  const dl = $('#pdel', sh); if (dl) dl.onclick = async () => { if (await F.confirm('حذف هذه الدفعة؟', 'حذف', true)) { const cur = F.findItem(itemId); F.upsertItem(cur.kind, Object.assign({}, cur, { pays: (cur.pays || []).filter(x => x.id !== p.id) })); F.toast('انحذفت'); } };
};
F.openPayPicker = kind => {
  const kinds = kind ? [kind] : ['debt', 'inst', 'recv'], list = [];
  kinds.forEach(k => F.items(k).filter(x => F.remain(x) > 0).forEach(x => list.push(Object.assign({ kind: k }, x))));
  if (!list.length) return F.toast(kind ? 'ماكو ' + K[kind].n + ' مفتوح' : 'ماكو شي مفتوح');
  if (list.length === 1) return F.openPay(list[0].id);
  const sh = F.sheet(`<h2>${kind ? K[kind].pay + ' — اختر' : 'اختر السجل'}</h2>${list.map(it => { const nd = F.nextDue(it); return `<button class="lrow" style="width:100%;text-align:start" data-pk="${esc(it.id)}"><div class="ic">${K[it.kind].e}</div><div class="grow"><div class="tt">${esc(it.title)}</div><div class="ds">${K[it.kind].n}${it.who ? ' · ' + esc(it.who) : ''} · متبقي ${F.cfmt(it, F.remain(it))}${nd ? ' · ' + F.dueTxt(nd.due) : ''}</div></div><span class="chev">‹</span></button>`; }).join('')}`);
  sh.onclick = e => { const b = e.target.closest('[data-pk]'); if (b) { F.closeSheet(true); F.openPay(b.dataset.pk); } };
};
F.openBudgets = () => {
  const c = F.cfg(), b = c.budgets || {};
  const sh = F.sheet(`<h2>🎯 الميزانية الشهرية</h2><div class="mut sm" style="margin-bottom:10px">اكتب الحد الأعلى الشهري لكل فرع (اترك الفرع فاضي إذا ما تريد له ميزانية). أنبّهك لما توصل 80%.</div>${c.cats.map((x, k) => `<div class="row" style="gap:10px;align-items:center;margin:8px 0"><div class="grow">${x.e} ${esc(x.n)}</div><input class="inp n amt" style="width:46%" id="bg${k}" inputmode="decimal" placeholder="0" value="${b[x.id] ? b[x.id] : ''}" autocomplete="off"><div id="bg${k}h" hidden></div></div>`).join('')}<div class="grid2" style="margin-top:12px"><button class="btn pri" id="bgs">حفظ</button><button class="btn" id="bgc">إلغاء</button></div>`);
  bindAmt(sh);
  $('#bgc', sh).onclick = () => F.closeSheet();
  $('#bgs', sh).onclick = () => { const nb = {}; c.cats.forEach((x, k) => { const v = num($('#bg' + k, sh).value); if (v > 0) nb[x.id] = v; }); F.saveCfg(Object.assign({}, F.cfg(), { budgets: nb })); F.closeSheet(); F.toast('انحفظت الميزانية'); };
};
F.openStatement = async opt => {
  const sh = F.sheet('<h2>📄 كشف حساب</h2><div id="stc"><div class="card empty"><div class="spin"></div><div style="margin-top:8px">جاري تجهيز الكشف...</div></div></div>'), box = $('#stc', sh);
  try {
    const rep = F.statementData(opt); if (!rep) { box.innerHTML = '<div class="card empty">ما لقيت بنود لهذا الشخص</div>'; return; }
    const pages = await F.renderReport(rep), nm = F.reportName(rep);
    box.innerHTML = `<div class="card"><div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn pri grow" id="spdf">⬇️ PDF (A4)</button><button class="btn grow" id="spng">🖼️ صورة PNG</button></div><div class="mut xs" style="margin-top:8px">${pages.length} صفحة A4 · على الآيفون يطلع خيار المشاركة (واتساب، حفظ بالملفات...).</div></div>${pages.map((p, i) => `<img class="rpage" alt="صفحة ${i + 1}" src="${p.toDataURL('image/jpeg', .85)}">`).join('')}`;
    $('#spdf', sh).onclick = async () => { try { F.saveFile(nm + '.pdf', await F.pdfFromCanvases(pages)); } catch (e) { F.toast('تعذّر إنشاء الملف'); } };
    $('#spng', sh).onclick = async () => { try { const bl = await Promise.all(pages.map(p => new Promise(r => p.toBlob(r, 'image/png')))); for (let i = 0; i < bl.length; i++) await F.saveFile(nm + (bl.length > 1 ? ' ' + (i + 1) : '') + '.png', bl[i]); } catch (e) { F.toast('تعذّر إنشاء الصورة'); } };
  } catch (e) { box.innerHTML = '<div class="card empty">صار خطأ بتجهيز الكشف</div>'; }
};
F.openAlerts = () => {
  const al = F.alerts(), ba = F.budgetAlerts();
  const sh = F.sheet(`<h2>🔔 التنبيهات</h2>${ba.map(x => `<div class="alert ${x.sev}" style="width:100%"><div class="ai">${x.pct >= 100 ? '🚨' : '⚠️'}</div><div><b>ميزانية ${esc(x.n)}: ${Math.round(x.pct)}%</b><span>صرفت ${fmt(x.spent)} من ${fmt(x.limit)}${x.pct >= 100 ? ' · تجاوزت بـ ' + fmt(x.spent - x.limit) : ''}</span></div></div>`).join('')}${al.map(a => `<button class="alert ${a.sev}" style="width:100%;text-align:start" data-al="${esc(a.id)}"><div class="ai">${a.sev === 'bad' ? '⏰' : '🔔'}</div><div><b>${esc(a.title)}${a.late > 1 ? ' (' + a.late + ' أقساط متأخرة)' : ''}</b><span>${K[a.kind].n} · ${a.kind === 'recv' ? 'موعد استلام' : 'موعد تسديد'} ${F.dateShort(a.due)} (${F.dueTxt(a.due)}) · ${a.cur === 'USD' ? '$' + fmt(a.amt) : M(a.amt) + ' د.ع'}</span></div></button>`).join('') || (ba.length ? '' : '<div class="empty">ماكو تنبيهات هسه ✓<div class="xs" style="margin-top:6px">أنبّهك قبل ' + F.cfg().alertDays + ' أيام من أي موعد</div></div>')}`);
  sh.onclick = e => { const b = e.target.closest('[data-al]'); if (b) { F.closeSheet(true); F.ui.cur = b.dataset.al; F.go('item'); } };
};

/* ---------- الذكاء الاصطناعي: تحليل أي قسم ---------- */
const SCOPES = { all: ['كل حساباتي', ['حلّل وضعي المالي كله', 'شنو أولوية التسديد؟', 'وين أقدر أوفر؟']], exp: ['المصاريف', ['وين تروح أغلب فلوسي؟', 'شنو المصاريف غير الضرورية؟', 'قارن هذا الشهر بالي قبله']], debt: ['الديون', ['رتّب لي أولوية تسديد الديون', 'كم أحتاج شهرياً حتى أخلص؟']], inst: ['الأقساط', ['هل أقساطي ثقيلة على دخلي؟', 'شنو القسط الأقرب والمتأخر؟']], recv: ['الي اطلبهم', ['منو أولوية أطالبه؟', 'لخّص لي المبالغ عند الناس']], vault: ['المخزن والواردات', ['كم يكفيني الرصيد؟', 'حلّل دخلي ومصادره']], inc: ['الواردات', ['حلّل دخلي ومصادره']] };
F.openAI = (scope, itemId) => {
  const item = itemId ? F.findItem(itemId) : null, sc = SCOPES[scope] || SCOPES.all;
  const sh = F.sheet(`<h2>🤖 تحليل: ${item ? esc(item.title) : sc[0]}</h2><div class="chips" style="margin-bottom:10px;flex-wrap:wrap">${(item ? ['حلّل هذا السجل', 'متى أخلصه لو سددت أكثر؟'] : sc[1]).map(q => `<button class="pill" data-q="${esc(q)}">${esc(q)}</button>`).join('')}</div>
    <div class="field"><textarea class="inp" id="aq" rows="2" maxlength="400" placeholder="اكتب سؤالك (أو اتركه فاضي لتحليل عام)"></textarea></div><button class="btn pri blk" id="ago">🤖 حلّل</button><div id="aout" style="margin-top:14px"></div>`);
  F.$$('[data-q]', sh).forEach(b => b.onclick = () => { $('#aq', sh).value = b.dataset.q; run(); });
  const run = async () => {
    const out = $('#aout', sh), btn = $('#ago', sh); btn.disabled = true; out.innerHTML = '<div class="empty"><div class="spin"></div><div style="margin-top:8px">جاري التحليل...</div></div>';
    try {
      let data; if (item) { const s = F.sched(item), nd = F.nextDue(item); data = { today: F.today(), item: { currency: item.cur === 'USD' ? 'USD' : 'IQD', kind: K[item.kind].n, title: item.title, who: item.who, total: item.total, paid: F.paid(item), remaining: F.remain(item), months: item.months || 0, monthly: s ? s[0].amt : null, next_due: nd ? nd.due : null, late_months: F.lateRows(item).length, note: item.note || '', payments: (item.pays || []).map(p => ({ d: p.d, amt: p.amt })) }, vault_balance: F.vault().bal }; } else data = F.aiData(scope);
      const r = await F.ai({ kind: 'insight', scope: item ? K[item.kind].n : sc[0], question: $('#aq', sh).value.trim(), data });
      out.innerHTML = `<div class="card" style="background:var(--card2)">${md(r.answer)}</div>`;
    } catch (er) { out.innerHTML = `<div class="alert bad"><div class="ai">⚠️</div><div><b>${esc(er.message)}</b><span>جرّب مرة ثانية</span></div></div>`; }
    btn.disabled = false;
  };
  $('#ago', sh).onclick = run;
};
})();
