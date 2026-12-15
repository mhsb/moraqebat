'use strict';
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const FA = '۰۱۲۳۴۵۶۷۸۹';
  const fa = n => String(n).replace(/\d/g, d => FA[d]);
  const WD = ['یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه', 'شنبه'];
  const STORE = 'rajab-murageba-v1';
  const pad = n => String(n).padStart(2, '0');
  const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  const sod = d => new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ---------- تاریخ ---------- */
  function hijri(date) {
    try {
      const f = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { day: 'numeric', month: 'numeric', year: 'numeric' });
      const o = {};
      f.formatToParts(date).forEach(p => { o[p.type] = p.value; });
      const r = { d: +o.day, m: +o.month, y: parseInt(o.year, 10) };
      return (r.d && r.m) ? r : null;
    } catch (e) { return null; }
  }
  function pfmt(date, opts) {
    try { return new Intl.DateTimeFormat('fa-IR-u-ca-persian', opts).format(date); } catch (e) { return ''; }
  }
  function autoStart() {
    const today = sod(new Date());
    for (let off = -29; off <= 380; off++) {
      const dt = addDays(today, off);
      const h = hijri(dt);
      if (!h) break;
      if (h.m === 7 && h.d === 1) return iso(dt);
    }
    return iso(today);
  }

  /* ---------- وضعیت ---------- */
  function defaults() { return { start: autoStart(), variant: '1000', v: {}, c: {}, fs: 1.55, archive: {} }; }
  function load() {
    let s = defaults();
    try { const j = JSON.parse(localStorage.getItem(STORE)); if (j && typeof j === 'object') s = Object.assign(s, j); } catch (e) { /* ignore */ }
    return s;
  }
  let S = load();
  function save() { try { localStorage.setItem(STORE, JSON.stringify(S)); } catch (e) { /* ignore */ } }

  let tab = 'today';
  let sel = 1;

  function todayNum() { return Math.round((sod(new Date()) - parse(S.start)) / 864e5) + 1; }

  // اگر ماه رجب مدت‌ها گذشته، به دورهٔ جدید برو و پیشرفت قبلی را بایگانی کن
  (function rollover() {
    if (todayNum() > 75) {
      const ns = autoStart();
      if (ns !== S.start) {
        S.archive = S.archive || {};
        S.archive[S.start] = { v: S.v, c: S.c, variant: S.variant };
        S.start = ns; S.v = {}; S.c = {};
        save();
      }
    }
    const t = todayNum();
    sel = (t >= 1 && t <= 30) ? t : 1;
  })();

  /* ---------- منطق روز ---------- */
  function info(d) {
    const date = addDays(parse(S.start), d - 1);
    const wd = date.getDay();
    return { date, wd, fri: wd === 5, last: d === 30, thu: wd === 4, sat: wd === 6 };
  }
  function target(it, d) {
    const { fri, last } = info(d);
    if (it.id === 'tawhid') {
      if (last) return S.variant === '10000' ? 375 : 25;
      if (fri) return 100;
      return S.variant === '10000' ? 369 : 23;
    }
    if (it.kind !== 'count') return 0;
    if (last && it.last != null) return it.last;
    return it.count;
  }
  const sessions = it => it.sessions || 1;
  const key = (d, id) => d + ':' + id;
  const val = (d, id) => S.v[key(d, id)] || 0;
  function setVal(d, id, n) {
    const k = key(d, id);
    if (n > 0) S.v[k] = n; else delete S.v[k];
    delete S.c[k];
    save();
  }
  const isDone = (d, it) => val(d, it.id) >= sessions(it);
  const OPTIONAL = { roze: 1, sadaqa: 1, jomeh: 1 };
  function dayItems(d) {
    const list = ITEMS.slice();
    if (info(d).fri) list.push({ id: 'jomeh', n: 15, title: 'نماز جمعهٔ ماه رجب', kind: 'check', sub: '۴ رکعت بین نماز ظهر و عصر', text: 'sadaqa' });
    return list;
  }
  function dayProgress(d) {
    const req = dayItems(d).filter(i => !OPTIONAL[i.id]);
    const done = req.filter(i => isDone(d, i)).length;
    return { done, total: req.length };
  }
  function overall() {
    let done = 0, total = 0;
    for (let d = 1; d <= 30; d++) { const p = dayProgress(d); done += p.done; total += p.total; }
    return Math.round(done / total * 100);
  }
  function subText(it, d) {
    const inf = info(d);
    if (it.kind === 'count') {
      const tg = target(it, d);
      const ses = sessions(it);
      if (ses > 1) return `${fa(ses)} نوبت (${it.sessionNames.join(' و ')}) × ${fa(tg)} مرتبه`;
      return `${fa(tg)} مرتبه`;
    }
    if (it.id === 'roze') return (inf.thu || inf.fri || inf.sat) ? '★ پنجشنبه، جمعه و شنبه متصل = ۹۰۰ سال عبادت' : 'اختیاری (در صورت میسر بودن)';
    if (it.id === 'sadaqa') return 'اختیاری · ثواب بسیار';
    return it.sub || '';
  }

  /* ---------- نمای اصلی ---------- */
  const view = $('#view');
  function render() {
    $('#yearLabel').textContent = (() => { const h = hijri(parse(S.start)); return h ? `رجب ${fa(h.y)} هجری قمری` : 'رجب'; })();
    $('#topProg').textContent = `پیشرفت ماه: ${fa(overall())}٪`;
    document.documentElement.style.setProperty('--ar-size', S.fs + 'rem');
    document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
    if (tab === 'today') renderToday();
    else if (tab === 'grid') renderGrid();
    else if (tab === 'texts') renderTexts();
    else renderSettings();
  }

  function renderToday() {
    const d = sel, inf = info(d), t = todayNum();
    const p = dayProgress(d);
    const pct = Math.round(p.done / p.total * 100);
    let strip = '';
    for (let i = 1; i <= 30; i++) {
      const pr = dayProgress(i);
      strip += `<button class="chip${i === d ? ' on' : ''}${pr.done === pr.total ? ' done' : ''}${i === t ? ' today' : ''}" data-day="${i}">${fa(i)}</button>`;
    }
    const pd = pfmt(inf.date, { day: 'numeric', month: 'long' });
    const items = dayItems(d).map(it => {
      const v = val(d, it.id), ses = sessions(it), done = v >= ses;
      const cls = done ? 'full' : (v > 0 ? 'half' : '');
      const ck = done ? '<span class="tick">✓</span>' : (ses > 1 ? `<span>${fa(v)}/${fa(ses)}</span>` : '');
      const star = (it.id === 'roze' && (inf.thu || inf.fri || inf.sat)) ? '<span class="star">★</span>' : '';
      const cnt = it.kind === 'count' ? '<button class="mini" data-act="cnt">شمارش</button>' : '';
      return `<div class="item${done ? ' done' : ''}" data-id="${it.id}">
        <button class="ck ${cls}" data-act="tog" aria-label="ثبت ${esc(it.title)}">${ck}</button>
        <button class="main" data-act="txt"><div class="t"><span class="n">${fa(it.n)}</span>${esc(it.title)} ${star}</div><div class="s">${esc(subText(it, d))}</div></button>
        ${cnt}</div>`;
    }).join('');
    const ev = EVENTS[d] ? `<div class="event">◆ ${esc(EVENTS[d])}</div>` : '';
    const rel = d === t ? '<span class="badge">امروز</span>' : (inf.fri ? '<span class="badge gold">جمعه</span>' : '');
    const notNow = (t < 1 || t > 30) ? `<div class="dmeta" style="margin-top:6px">امروز خارج از ماه رجبِ تنظیم‌شده است؛ در تنظیمات تاریخ شروع را بررسی کنید.</div>` : '';
    view.innerHTML = `
      <div class="strip" id="strip">${strip}</div>
      <div class="card hero">
        <div class="row">
          <div><div class="dname">${WD[inf.wd]} ${rel}</div><div class="dmeta">${fa(pd)}</div></div>
          <div style="text-align:end"><div class="dnum">${fa(d)}</div><div class="dmeta">رجب</div></div>
        </div>
        ${ev}${notNow}
        <div class="bar"><b style="width:${pct}%"></b></div>
        <div class="dmeta" style="margin-top:4px">${fa(p.done)} از ${fa(p.total)} عمل لازم انجام شد (روزه و صدقه اختیاری‌اند)</div>
      </div>
      <div class="list">${items}</div>
      <p class="hadith">${esc(HADITH.text)}<small>${esc(HADITH.src)}</small></p>`;
    const on = $('#strip .on');
    if (on) on.scrollIntoView({ inline: 'center', block: 'nearest' });
  }

  /* ---------- جدول ---------- */
  function cellHtml(d, it, inf) {
    const v = val(d, it.id), ses = sessions(it), done = v >= ses;
    const cls = 'cell' + (done ? ' full' : (v > 0 ? ' half' : ''));
    let label = '';
    if (done) label = '✓';
    else if (it.kind === 'count') label = fa(target(it, d));
    return `<button class="${cls}" data-d="${d}" data-id="${it.id}" aria-label="${esc(it.title)} روز ${d}"><span>${label}</span></button>`;
  }
  function renderGrid() {
    const t = todayNum();
    let head = '<th class="sticky c1"><span>رجب</span></th><th class="sticky c2"><span>روز</span></th>';
    ITEMS.forEach(it => { head += `<th><span>${esc(it.short)}</span></th>`; });
    let rows = '';
    for (let d = 1; d <= 30; d++) {
      const inf = info(d);
      let tds = `<td class="sticky c1"><button class="mini" data-goday="${d}">${fa(d)}${EVENTS[d] ? ' ◆' : ''}</button></td><td class="sticky c2">${WD[inf.wd]}</td>`;
      ITEMS.forEach(it => {
        if (it.id === 'sadaqa' && inf.fri) {
          const j = { id: 'jomeh', title: 'نماز جمعه', kind: 'check' };
          tds += `<td class="cw"><div class="dual">${cellHtml(d, it, inf)}${cellHtml(d, j, inf)}</div></td>`;
        } else {
          const star = (it.id === 'roze' && (inf.thu || inf.fri || inf.sat)) ? '<i class="stard">★</i>' : '';
          tds += `<td class="cw">${star}${cellHtml(d, it, inf)}</td>`;
        }
      });
      rows += `<tr class="${d === t ? 'today' : ''}${inf.fri ? ' fri' : ''}${(inf.wd === 5 || d === 30) ? ' sep' : ''}">${tds}</tr>`;
    }
    view.innerHTML = `
      <div class="gridwrap"><table class="g"><thead><tr>${head}</tr></thead><tbody>${rows}</tbody></table></div>
      <p class="legend">روی هر دایره بزنید تا ثبت شود. در «استغفار ۱» یک بار = نوبت صبح (نیمه‌پر)، دو بار = شب (پر). ★ روزهٔ پنجشنبه، جمعه و شنبه. در روز جمعه، ستون آخر دو دایره دارد: صدقه و نماز جمعه. عدد روی دایره، تعداد ذکر همان روز است.</p>`;
    const row = $('tr.today');
    if (row) { const w = $('.gridwrap'); w.scrollTop = Math.max(0, row.offsetTop - 160); }
  }

  /* ---------- متن‌ها ---------- */
  function textBlock(x) {
    let h = '';
    (x.fa || []).forEach(p => { h += `<p class="fa">${esc(p)}</p>`; });
    (x.ar || []).forEach(p => { h += `<p class="ar" lang="ar">${esc(p)}</p>`; });
    (x.fa2 || []).forEach(p => { h += `<p class="fa">${esc(p)}</p>`; });
    return h;
  }
  function renderTexts() {
    let h = `<div class="tools card" style="padding:10px 14px;justify-content:space-between"><span>اندازهٔ متن عربی</span>
      <span><button class="btn ghost sm" data-fs="-0.1">−</button> <button class="btn ghost sm" data-fs="0.1">+</button></span></div>`;
    ITEMS.forEach(it => {
      const x = TEXTS[it.text];
      h += `<details class="tx"><summary><span class="n item-n" style="background:var(--line);border-radius:50%;width:24px;height:24px;display:inline-flex;align-items:center;justify-content:center;font-size:.72rem;color:var(--mute)">${fa(it.n)}</span>${esc(x.title)}</summary><div class="body">${textBlock(x)}</div></details>`;
    });
    let dly = `<p class="fa">${esc(DAILY.fa[0])}</p>`;
    for (let i = 1; i < DAILY.ar.length; i++) dly += `<p class="fa">${esc(DAILY.fa[i])}</p><p class="ar" lang="ar">${esc(DAILY.ar[i])}</p>`;
    h += `<details class="tx"><summary><span>❖</span>${esc(DAILY.title)}</summary><div class="body">${dly}</div></details>`;
    h += `<details class="tx"><summary><span>❖</span>حدیث آغازین</summary><div class="body"><p class="fa">${esc(HADITH.text)}</p><p class="fa" style="color:var(--mute)">${esc(HADITH.src)}</p></div></details>`;
    h += `<div class="card set"><h3>منبع</h3><div class="hint">محتوای این برنامه برگرفته از جدول «مراقبهٔ رجب‌المرجب ۱۴۴۷» رادیو مناهج است.<br>${SOURCE.links.map(esc).join(' · ')}<br>${esc(SOURCE.note)}</div></div>`;
    view.innerHTML = h;
  }

  /* ---------- تنظیمات ---------- */
  function renderSettings() {
    const sd = parse(S.start);
    const hj = hijri(sd);
    view.innerHTML = `
      <div class="card set"><h3>روز اول رجب</h3>
        <div class="hint">به‌صورت خودکار از تقویم هجری قمری تشخیص داده می‌شود. اگر با رؤیت هلال در ایران یک روز اختلاف دارد، با دکمه‌ها جابه‌جا کنید.</div>
        <div class="row"><input type="date" id="startDate" value="${S.start}">
          <button class="btn ghost sm" data-shift="-1">یک روز قبل</button>
          <button class="btn ghost sm" data-shift="1">یک روز بعد</button>
          <button class="btn ghost sm" data-auto="1">تشخیص خودکار</button></div>
        <div class="hint">شروع: ${WD[sd.getDay()]} ${fa(pfmt(sd, { day: 'numeric', month: 'long', year: 'numeric' }))}${hj ? '' : ' — تقویم قمری در این مرورگر در دسترس نیست؛ تاریخ را دستی وارد کنید.'}</div>
      </div>
      <div class="card set"><h3>روش سورهٔ توحید</h3>
        <label><input type="radio" name="var" value="1000" ${S.variant === '1000' ? 'checked' : ''}> ۱۰۰۰ مرتبه در ماه (روزانه ۲۳، روز آخر ۲۵، جمعه‌ها ۱۰۰)</label>
        <label><input type="radio" name="var" value="10000" ${S.variant === '10000' ? 'checked' : ''}> ۱۰٬۰۰۰ مرتبه در ماه (روزانه ۳۶۹، روز آخر ۳۷۵، جمعه‌ها ۱۰۰)</label>
      </div>
      <div class="card set"><h3>اندازهٔ متن عربی</h3>
        <input type="range" id="fs" min="1.1" max="2.6" step="0.05" value="${S.fs}">
        <p class="ar" lang="ar" style="line-height:2">بِسْمِ اللهِ الرَّحْمَنِ الرَّحِيمِ</p>
      </div>
      <div class="card set"><h3>پشتیبان‌گیری</h3>
        <div class="hint">پیشرفت شما فقط روی همین دستگاه ذخیره می‌شود. برای انتقال به دستگاه دیگر، پشتیبان بگیرید.</div>
        <div class="row"><button class="btn sm" id="exp">دریافت فایل پشتیبان</button>
          <button class="btn ghost sm" id="imp">بازیابی از فایل</button><input type="file" id="impf" accept="application/json,.json" hidden></div>
      </div>
      <div class="card set"><h3>پاک‌کردن پیشرفت</h3>
        <div class="row"><button class="btn warn sm" id="reset">پاک‌کردن همهٔ علامت‌ها</button></div></div>`;
  }

  /* ---------- برگه (sheet) ---------- */
  const wrap = $('#sheetWrap'), sheet = $('#sheet');
  let sheetHandler = null;
  function openSheet(html, handler) {
    sheet.innerHTML = `<div class="grab"></div><button class="close" data-act="close" aria-label="بستن">✕</button>${html}`;
    sheetHandler = handler || null;
    wrap.hidden = false;
    sheet.scrollTop = 0;
  }
  function closeSheet() { wrap.hidden = true; sheetHandler = null; render(); }
  $('#sheetBack').addEventListener('click', closeSheet);
  sheet.addEventListener('click', e => {
    const b = e.target.closest('[data-act]');
    if (!b) return;
    if (b.dataset.act === 'close') return closeSheet();
    if (sheetHandler) sheetHandler(b.dataset.act, b);
  });

  function openText(it, d) {
    const x = TEXTS[it.text];
    const tg = it.kind === 'count' ? `<div class="dmeta">هدف روز ${fa(d)}: ${esc(subText(it, d))}</div>` : '';
    openSheet(`<h2>${esc(x.title)}</h2>${tg}${textBlock(x)}
      <div class="tools">${it.kind === 'count' ? '<button class="btn" data-act="cnt">شمارنده</button>' : ''}
      <button class="btn ghost" data-act="done">${isDone(d, it) ? 'برداشتن علامت' : 'ثبت انجام'}</button></div>`,
      (act) => {
        if (act === 'cnt') openCounter(it, d);
        if (act === 'done') { setVal(d, it.id, isDone(d, it) ? 0 : sessions(it)); closeSheet(); }
      });
  }

  function openCounter(it, d) {
    const k = key(d, it.id);
    const draw = () => {
      const tg = target(it, d), ses = sessions(it), v = val(d, it.id), c = S.c[k] || 0;
      if (v >= ses) {
        sheet.querySelector('.cwrap').innerHTML = `<h2>${esc(it.title)}</h2><p class="fa">✓ برای روز ${fa(d)} کامل شد.</p>
          <div class="tools" style="justify-content:center"><button class="btn ghost" data-act="again">از نو</button><button class="btn" data-act="close">بستن</button></div>`;
        return;
      }
      const ses_name = ses > 1 ? `نوبت ${it.sessionNames[v]} (${fa(v + 1)} از ${fa(ses)})` : '';
      sheet.querySelector('.cwrap').innerHTML = `<h2>${esc(it.title)}</h2>
        <div class="dmeta">روز ${fa(d)} · ${esc(ses_name)}</div>
        <button class="cnt-big" style="--p:${Math.round(c / tg * 100)}" data-act="tap" aria-label="شمارش"><span>${fa(c)}</span><small>از ${fa(tg)}</small></button>
        <div class="tools" style="justify-content:center"><button class="btn ghost sm" data-act="undo">−۱</button>
        <button class="btn ghost sm" data-act="zero">صفر</button>
        <button class="btn ghost sm" data-act="finish">تمام شد</button>
        <button class="btn ghost sm" data-act="read">متن</button></div>`;
    };
    openSheet('<div class="counter cwrap"></div>', (act) => {
      const tg = target(it, d), ses = sessions(it);
      let c = S.c[k] || 0, v = val(d, it.id);
      if (act === 'tap') {
        c++;
        if (navigator.vibrate) navigator.vibrate(c >= tg ? [30, 40, 30] : 8);
        if (c >= tg) { S.v[k] = Math.min(ses, v + 1); delete S.c[k]; } else S.c[k] = c;
        save(); draw();
      } else if (act === 'undo') { if (c > 0) { S.c[k] = c - 1; save(); draw(); } }
      else if (act === 'zero') { delete S.c[k]; save(); draw(); }
      else if (act === 'finish') { S.v[k] = Math.min(ses, v + 1); delete S.c[k]; save(); draw(); }
      else if (act === 'again') { setVal(d, it.id, 0); draw(); }
      else if (act === 'read') openText(it, d);
    });
    draw();
  }

  /* ---------- رویدادها ---------- */
  $('#tabs').addEventListener('click', e => {
    const b = e.target.closest('button[data-tab]');
    if (!b) return;
    tab = b.dataset.tab; render(); window.scrollTo(0, 0);
  });

  view.addEventListener('click', e => {
    const chip = e.target.closest('[data-day]');
    if (chip) { sel = +chip.dataset.day; render(); return; }

    const goday = e.target.closest('[data-goday]');
    if (goday) { sel = +goday.dataset.goday; tab = 'today'; render(); window.scrollTo(0, 0); return; }

    const cell = e.target.closest('button.cell');
    if (cell) {
      const d = +cell.dataset.d, id = cell.dataset.id;
      const it = id === 'jomeh' ? { id: 'jomeh', kind: 'check' } : ITEMS.find(x => x.id === id);
      const ses = sessions(it), v = val(d, id);
      setVal(d, id, (v + 1) % (ses + 1));
      const st = $('.gridwrap'), top = st ? st.scrollTop : 0, left = st ? st.scrollLeft : 0;
      render();
      const st2 = $('.gridwrap'); if (st2) { st2.scrollTop = top; st2.scrollLeft = left; }
      return;
    }

    const itemEl = e.target.closest('.item');
    if (itemEl) {
      const act = e.target.closest('[data-act]');
      const it = dayItems(sel).find(x => x.id === itemEl.dataset.id);
      if (!act || !it) return;
      if (act.dataset.act === 'tog') {
        const ses = sessions(it), v = val(sel, it.id);
        setVal(sel, it.id, (v + 1) % (ses + 1));
        if (navigator.vibrate) navigator.vibrate(8);
        render();
      } else if (act.dataset.act === 'txt') openText(it, sel);
      else if (act.dataset.act === 'cnt') openCounter(it, sel);
      return;
    }

    const fs = e.target.closest('[data-fs]');
    if (fs) { S.fs = Math.min(2.6, Math.max(1.1, +(S.fs + +fs.dataset.fs).toFixed(2))); save(); document.documentElement.style.setProperty('--ar-size', S.fs + 'rem'); return; }

    const sh = e.target.closest('[data-shift]');
    if (sh) { S.start = iso(addDays(parse(S.start), +sh.dataset.shift)); save(); render(); return; }
    if (e.target.closest('[data-auto]')) { S.start = autoStart(); save(); toast('تاریخ شروع خودکار تنظیم شد'); render(); return; }

    if (e.target.id === 'exp') return exportData();
    if (e.target.id === 'imp') return $('#impf').click();
    if (e.target.id === 'reset') {
      if (confirm('همهٔ علامت‌ها و شمارنده‌های این ماه پاک شود؟')) { S.v = {}; S.c = {}; save(); toast('پاک شد'); render(); }
    }
  });
  view.addEventListener('change', e => {
    if (e.target.id === 'startDate' && /^\d{4}-\d{2}-\d{2}$/.test(e.target.value)) { S.start = e.target.value; save(); render(); }
    if (e.target.name === 'var') { S.variant = e.target.value; save(); toast('ثبت شد'); }
    if (e.target.id === 'impf' && e.target.files[0]) importData(e.target.files[0]);
  });
  view.addEventListener('input', e => {
    if (e.target.id === 'fs') { S.fs = +e.target.value; save(); document.documentElement.style.setProperty('--ar-size', S.fs + 'rem'); }
  });

  /* ---------- پشتیبان ---------- */
  function exportData() {
    const blob = new Blob([JSON.stringify({ app: 'rajab-murageba', version: 1, data: S }, null, 1)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `rajab-murageba-${S.start}.json`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }
  function importData(file) {
    const r = new FileReader();
    r.onload = () => {
      try {
        const j = JSON.parse(r.result);
        const d = j && j.data;
        if (!d || typeof d.v !== 'object' || typeof d.start !== 'string') throw new Error('bad');
        S = Object.assign(defaults(), d);
        save(); toast('بازیابی شد'); render();
      } catch (e) { toast('فایل معتبر نیست'); }
    };
    r.readAsText(file);
  }

  let tt;
  function toast(msg) {
    const t = $('#toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(tt); tt = setTimeout(() => t.classList.remove('show'), 1800);
  }

  render();
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    navigator.serviceWorker.register('sw.js').catch(() => { /* ignore */ });
  }
})();
