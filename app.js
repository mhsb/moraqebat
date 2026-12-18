'use strict';
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const FA = '۰۱۲۳۴۵۶۷۸۹';
  const fa = n => String(n).replace(/\d/g, d => FA[d]);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const pad = n => String(n).padStart(2, '0');
  const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  const sod = d => new Date(d.getFullYear(), d.getMonth(), d.getDate());

  /* ====================== تقویم شمسی (الگوریتم jalaali) ====================== */
  const div = (a, b) => ~~(a / b);
  const mod = (a, b) => a - ~~(a / b) * b;
  const BREAKS = [-61, 9, 38, 199, 426, 686, 756, 818, 1111, 1181, 1210, 1635, 2060, 2097, 2192, 2262, 2324, 2394, 2456, 3178];
  function jalCal(jy) {
    const bl = BREAKS.length; const gy = jy + 621;
    let leapJ = -14, jp = BREAKS[0], jm, jump = 0, n, i;
    for (i = 1; i < bl; i++) {
      jm = BREAKS[i]; jump = jm - jp;
      if (jy < jm) break;
      leapJ += div(jump, 33) * 8 + div(mod(jump, 33), 4); jp = jm;
    }
    n = jy - jp;
    leapJ += div(n, 33) * 8 + div(mod(n, 33) + 3, 4);
    if (mod(jump, 33) === 4 && jump - n === 4) leapJ += 1;
    const leapG = div(gy, 4) - div((div(gy, 100) + 1) * 3, 4) - 150;
    const march = 20 + leapJ - leapG;
    if (jump - n < 6) n = n - jump + div(jump + 4, 33) * 33;
    let leap = mod(mod(n + 1, 33) - 1, 4);
    if (leap === -1) leap = 4;
    return { leap, gy, march };
  }
  function g2d(gy, gm, gd) {
    let d = div((gy + div(gm - 8, 6) + 100100) * 1461, 4) + div(153 * mod(gm + 9, 12) + 2, 5) + gd - 34840408;
    return d - div(div(gy + 100100 + div(gm - 8, 6), 100) * 3, 4) + 752;
  }
  function d2g(jdn) {
    let j = 4 * jdn + 139361631;
    j += div(div(4 * jdn + 183187720, 146097) * 3, 4) * 4 - 3908;
    const i = div(mod(j, 1461), 4) * 5 + 308;
    const gd = div(mod(i, 153), 5) + 1, gm = mod(div(i, 153), 12) + 1;
    return { gy: div(j, 1461) - 100100 + div(8 - gm, 6), gm, gd };
  }
  function j2d(jy, jm, jd) {
    const r = jalCal(jy);
    return g2d(r.gy, 3, r.march) + (jm - 1) * 31 - div(jm, 7) * (jm - 7) + jd - 1;
  }
  function d2j(jdn) {
    const gy = d2g(jdn).gy; let jy = gy - 621;
    const r = jalCal(jy), jdn1f = g2d(gy, 3, r.march);
    let k = jdn - jdn1f, jm, jd;
    if (k >= 0) {
      if (k <= 185) { return { jy, jm: 1 + div(k, 31), jd: mod(k, 31) + 1 }; }
      k -= 186;
    } else { jy -= 1; k += 179; if (r.leap === 1) k += 1; }
    jm = 7 + div(k, 30); jd = mod(k, 30) + 1;
    return { jy, jm, jd };
  }
  const toJ = date => { const r = d2j(g2d(date.getFullYear(), date.getMonth() + 1, date.getDate())); return { y: r.jy, m: r.jm, d: r.jd }; };
  const fromJ = (y, m, d) => { const g = d2g(j2d(y, m, d)); return new Date(g.gy, g.gm - 1, g.gd); };
  const jLeap = y => jalCal(y).leap === 0;
  const jMonthLen = (y, m) => m <= 6 ? 31 : (m <= 11 ? 30 : (jLeap(y) ? 30 : 29));

  const JM = ['فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور', 'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'];
  const HM = ['محرم', 'صفر', 'ربیع‌الاول', 'ربیع‌الثانی', 'جمادی‌الاول', 'جمادی‌الثانی', 'رجب', 'شعبان', 'رمضان', 'شوال', 'ذی‌القعده', 'ذی‌الحجه'];
  const WD = ['یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه', 'شنبه']; // به‌ترتیب getDay()
  const WD_SAT = ['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج'];
  const jtext = (date, withYear) => { const j = toJ(date); return `${fa(j.d)} ${JM[j.m - 1]}${withYear ? ' ' + fa(j.y) : ''}`; };

  function hijri(date) {
    try {
      const f = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { day: 'numeric', month: 'numeric', year: 'numeric' });
      const o = {}; f.formatToParts(date).forEach(p => { o[p.type] = p.value; });
      const r = { d: +o.day, m: +o.month, y: parseInt(o.year, 10) };
      return (r.d && r.m) ? r : null;
    } catch (e) { return null; }
  }
  function autoStart() {
    const today = sod(new Date());
    for (let off = -29; off <= 380; off++) {
      const dt = addDays(today, off); const h = hijri(dt);
      if (!h) break;
      if (h.m === 7 && h.d === 1) return iso(dt);
    }
    return iso(today);
  }

  /* ====================== وضعیت ====================== */
  const FONTS = {
    quran: { name: 'امیری قرآن', css: '"Amiri Quran","Amiri","Scheherazade New",serif', scale: 1 },
    amiri: { name: 'امیری', css: '"Amiri","Scheherazade New",serif', scale: 1 },
    shahrzad: { name: 'شهرزاد', css: '"Scheherazade New","Amiri",serif', scale: 0.86 }
  };
  const STORE = 'rajab-murageba-v1';
  function defaults() { return { start: autoStart(), manual: false, variant: '1000', v: {}, c: {}, f: {}, fs: 1.5, font: 'quran', theme: 'auto', archive: {} }; }
  function load() {
    let s = defaults();
    try { const j = JSON.parse(localStorage.getItem(STORE)); if (j && typeof j === 'object') s = Object.assign(s, j); } catch (e) { /* ignore */ }
    if (!FONTS[s.font]) s.font = 'quran';
    return s;
  }
  let S = load();
  function save() { try { localStorage.setItem(STORE, JSON.stringify(S)); } catch (e) { /* ignore */ } }
  let tab = 'today', sel = 1;
  const todayNum = () => Math.round((sod(new Date()) - parse(S.start)) / 864e5) + 1;

  (function rollover() {
    if (todayNum() > (S.manual ? 330 : 75)) {
      const ns = autoStart();
      if (ns !== S.start) {
        S.archive = S.archive || {};
        S.archive[S.start] = { v: S.v, c: S.c, f: S.f, variant: S.variant };
        S.start = ns; S.manual = false; S.v = {}; S.c = {}; S.f = {}; save();
      }
    }
    const t = todayNum(); sel = (t >= 1 && t <= 30) ? t : 1;
  })();

  function applyLook() {
    const r = document.documentElement;
    r.style.setProperty('--ar-size', S.fs + 'rem');
    r.style.setProperty('--ar-font', FONTS[S.font].css);
    r.style.setProperty('--ar-scale', FONTS[S.font].scale);
    if (S.theme === 'auto') r.removeAttribute('data-theme'); else r.setAttribute('data-theme', S.theme);
    const dark = S.theme === 'dark' || (S.theme === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
    const m = $('meta[name="theme-color"]'); if (m) m.content = dark ? '#0b3a31' : '#0f5c4d';
  }

  /* ====================== منطق روز و پیشرفت ====================== */
  function info(d) {
    const date = addDays(parse(S.start), d - 1); const wd = date.getDay();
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
  const cur = (d, id) => S.c[key(d, id)] || 0;
  const OPTIONAL = { roze: 1, sadaqa: 1, jomeh: 1 };
  const JOMEH = { id: 'jomeh', n: 15, title: 'نماز جمعهٔ ماه رجب', kind: 'check', sub: '۴ رکعت بین نماز ظهر و عصر', text: 'sadaqa' };
  function dayItems(d) { const l = ITEMS.slice(); if (info(d).fri) l.push(JOMEH); return l; }
  const required = d => dayItems(d).filter(i => !OPTIONAL[i.id]);

  /* ---- حجم کار: تعداد کلمات هر عمل × تعداد تکرار ---- */
  const wc = s => String(s).split(/\s+/).filter(w => /[\u0621-\u064A]/.test(w)).length;
  const WCACHE = {};
  const arWords = id => (id in WCACHE) ? WCACHE[id] : (WCACHE[id] = (TEXTS[id].ar || []).reduce((a, p) => a + (p ? wc(p) : 0), 0));
  // بسم‌الله (۴ کلمه) + سورهٔ توحید (۱۵ کلمه)؛ نماز: در هر رکعت حمد ۲۹ + سه بار کافرون ۲۷ + توحید ۱۵، دو رکعت
  const WORDS_TAWHID = 19, WORDS_NAMAZ_SURAHS = 2 * (29 + 3 * 27 + 15);
  function wordsPerRep(it) {
    if (it.id === 'tawhid') return WORDS_TAWHID;
    if (it.id === 'ist1') return wc(TEXTS.ist1.ar[0]);
    return arWords(it.text);
  }
  const wordsExtra = it => it.id === 'ist1' ? wc(TEXTS.ist1.ar[1]) : 0; // «اللهم اغفرلی...» یک بار در هر نوبت
  function itemWords(d, it) {
    const ses = sessions(it);
    if (it.kind === 'count') return ses * (wordsPerRep(it) * target(it, d) + wordsExtra(it));
    if (it.id === 'namaz') return WORDS_NAMAZ_SURAHS + arWords('namaz');
    return ses * arWords(it.text);
  }

  /* ---- وضعیت هر عمل: شمارش (v, c) جدا از «تیک» (f) نگه داشته می‌شود ---- */
  function itemFrac(d, it) {
    const k = key(d, it.id);
    if (S.f[k]) return 1;
    const ses = sessions(it), v = val(d, it.id);
    if (v >= ses) return 1;
    if (it.kind !== 'count') return 0;
    const tg = target(it, d);
    return Math.min(1, (v + Math.min(cur(d, it.id), tg) / tg) / ses);
  }
  function dayStats(d) {
    let tot = 0, done = 0;
    required(d).forEach(it => { const w = itemWords(d, it); tot += w; done += w * itemFrac(d, it); });
    return { tot, done };
  }
  const dayFrac = d => { const s = dayStats(d); return s.tot ? s.done / s.tot : 0; };
  function overall() { let tot = 0, done = 0; for (let d = 1; d <= 30; d++) { const s = dayStats(d); tot += s.tot; done += s.done; } return tot ? done / tot : 0; }
  const pct = f => Math.round(f * 100);
  const fnum = n => fa(Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '٬'));

  const snap = k => ({ v: S.v[k], c: S.c[k], f: S.f[k] });
  function restore(k, s) { ['v', 'c', 'f'].forEach(n => { if (s[n] === undefined) delete S[n][k]; else S[n][k] = s[n]; }); save(); render(); }
  /* تیک: غیرمخرب است. شمارش‌های قبلی نگه داشته می‌شوند و با برداشتن تیک برمی‌گردند */
  function toggleDone(d, it) {
    const k = key(d, it.id), b = snap(k);
    const hadCount = !!(S.v[k] || S.c[k]);
    let msg;
    if (S.f[k]) {
      delete S.f[k];
      if (itemFrac(d, it) >= 1) { delete S.v[k]; delete S.c[k]; msg = 'علامت و شمارش این عمل پاک شد'; }
      else msg = 'تیک برداشته شد' + (hadCount ? '؛ شمارش‌ها حفظ شد' : '');
    } else if (itemFrac(d, it) >= 1) {
      delete S.v[k]; delete S.c[k]; msg = 'علامت و شمارش این عمل پاک شد';
    } else {
      S.f[k] = 1; msg = 'انجام‌شده ثبت شد' + (hadCount ? '؛ شمارش‌ها حفظ شد' : '');
    }
    save(); render();
    toastUndo(msg, () => restore(k, b));
  }

  function subText(it, d) {
    const inf = info(d);
    if (it.kind === 'count') {
      if (it.sub) return it.sub;
      const tg = target(it, d), ses = sessions(it);
      if (ses > 1) return `${fa(ses)} نوبت${it.sessionNames ? ' (' + it.sessionNames.join(' و ') + ')' : ''} × ${fa(tg)} مرتبه`;
      return `${fa(tg)} مرتبه`;
    }
    if (it.id === 'roze') return (inf.thu || inf.fri || inf.sat) ? '★ پنجشنبه، جمعه و شنبهٔ متصل = ۹۰۰ سال عبادت' : 'اختیاری، در صورت میسر بودن';
    if (it.id === 'sadaqa') return 'اختیاری · ثواب بسیار';
    return it.sub || '';
  }
  function partialText(it, d) {
    if (it.kind !== 'count') return '';
    const k = key(d, it.id), ses = sessions(it), v = val(d, it.id), c = cur(d, it.id), tg = target(it, d), nm = it.sessionNames;
    if (S.f[k]) return (v || c) ? 'تیک‌زده · شمارش‌ها حفظ شده' : '';
    if (v >= ses) return '';
    if (tg === 1 && ses > 1) return v > 0 ? `${fa(v)} از ${fa(ses)} بار خوانده شد` : '';
    if (c > 0) return `${ses > 1 ? (nm ? 'نوبت ' + nm[v] : 'نوبت ' + fa(v + 1)) + ': ' : ''}${fa(c)} از ${fa(tg)}`;
    if (v > 0) return nm ? `نوبت ${nm[0]} انجام شد` : `${fa(v)} از ${fa(ses)} نوبت انجام شد`;
    return '';
  }

  /* ====================== اجزای مشترک ====================== */
  function ringHtml(it, d, cls) {
    const f = itemFrac(d, it), done = f >= 1, p = pct(f);
    let inner = '';
    if (done) inner = '<span class="tick">✓</span>';
    else if (f > 0) inner = `<span class="rv">${fa(p)}٪</span>`;
    else if (it.kind === 'count') { const tg = target(it, d), ses = sessions(it); inner = `<span class="rv mute">${ses > 1 && tg === 1 ? fa(ses) + '×' : fa(tg)}</span>`; }
    return `<span class="ring ${cls || ''}${done ? ' full' : ''}" style="--p:${p}">${inner}</span>`;
  }

  /* ====================== نمای اصلی ====================== */
  const view = $('#view');
  function render() {
    applyLook();
    const o = overall();
    $('#yearLabel').textContent = (() => { const h = hijri(parse(S.start)); return h ? `رجب ${fa(h.y)} هجری قمری` : 'رجب'; })();
    $('#topProg').innerHTML = `<span class="ring" style="--p:${pct(o)}"><span class="rv">${fa(pct(o))}</span></span><span class="lbl">پیشرفت ماه</span>`;
    document.querySelectorAll('#tabs button').forEach(b => { b.classList.toggle('on', b.dataset.tab === tab); b.setAttribute('aria-current', b.dataset.tab === tab ? 'page' : 'false'); });
    if (tab === 'today') renderToday();
    else if (tab === 'grid') renderGrid();
    else if (tab === 'texts') renderTexts();
    else renderSettings();
  }

  const GROUPS = [
    { title: 'ذکرها و استغفار', ids: ['tawhid', 'tahlil1', 'ist1', 'ist2', 'ist3', 'tahlil2'] },
    { title: 'نماز و دعاها', ids: ['namaz', 'arjuh', 'tawqi', 'yamlik', 'khaba', 'manan'] },
    { title: 'اختیاری', ids: ['roze', 'sadaqa', 'jomeh'] }
  ];

  function itemRow(it, d) {
    const done = itemFrac(d, it) >= 1;
    const cnt = it.kind === 'count';
    const star = (it.id === 'roze' && (info(d).thu || info(d).fri || info(d).sat)) ? ' <span class="star">★</span>' : '';
    const part = partialText(it, d);
    // راست: دکمهٔ شمارش (یا متن)، وسط: عنوان، چپ: تیک انجام کل کار
    return `<div class="item${done ? ' done' : ''}" data-id="${it.id}">
      <button class="ringbtn" data-act="${cnt ? 'cnt' : 'txt'}" aria-label="${cnt ? 'شمارش' : 'متن'}: ${esc(it.title)}">${ringHtml(it, d, 'lg')}<small>${cnt ? 'شمارش' : 'متن'}</small></button>
      <button class="main" data-act="txt"><span class="t">${esc(it.title)}${star}</span><span class="s">${esc(subText(it, d))}</span>${part ? `<span class="p">${esc(part)}</span>` : ''}</button>
      <button class="chk${done ? ' on' : ''}" data-act="tog" role="checkbox" aria-checked="${done}" aria-label="تیک انجام کل کار: ${esc(it.title)}"><span>✓</span></button>
    </div>`;
  }

  function renderToday() {
    const d = sel, inf = info(d), t = todayNum();
    const f = dayFrac(d), p = pct(f);
    const req = required(d);
    const nDone = req.filter(i => itemFrac(d, i) >= 1).length;
    const nPart = req.filter(i => { const x = itemFrac(d, i); return x > 0 && x < 1; }).length;

    let strip = '';
    for (let i = 1; i <= 30; i++) {
      const df = dayFrac(i);
      strip += `<button class="chip${i === d ? ' on' : ''}${i === t ? ' today' : ''}${df >= 1 ? ' full' : ''}" data-day="${i}" style="--p:${pct(df)}" aria-label="روز ${fa(i)} رجب، ${fa(pct(df))} درصد"${i === d ? ' aria-current="true"' : ''}><span>${fa(i)}</span></button>`;
    }

    let banner = '';
    if (t < 1) banner = `<div class="note">${fa(1 - t)} روز تا اول رجب مانده است. می‌توانید از حالا با متن‌ها آشنا شوید.</div>`;
    else if (t > 30) banner = `<div class="note">ماه رجب به پایان رسید. اگر تاریخ شروع درست نیست، در «تنظیمات» اصلاح کنید.</div>`;

    let lists = '';
    GROUPS.forEach(g => {
      const its = g.ids.map(id => dayItems(d).find(x => x.id === id)).filter(Boolean);
      if (!its.length) return;
      const gd = its.filter(i => itemFrac(d, i) >= 1).length;
      lists += `<h2 class="gh"><span>${g.title}</span><small>${fa(gd)} از ${fa(its.length)}</small></h2><div class="list">${its.map(i => itemRow(i, d)).join('')}</div>`;
    });

    const ev = EVENTS[d] ? `<div class="event">◆ ${esc(EVENTS[d])}</div>` : '';
    const goT = (t >= 1 && t <= 30 && d !== t) ? `<button class="pill gold" data-day="${t}">برو به امروز</button>` : '';
    const badge = d === t ? '<span class="badge">امروز</span>' : (inf.fri ? '<span class="badge gold">جمعه</span>' : '');
    const st = dayStats(d);
    const status = p >= 100 ? 'همهٔ اعمال امروز انجام شد. قبول باشد 🤲' : `${fa(nDone)} کامل${nPart ? ` · ${fa(nPart)} در حال انجام` : ''} · ${fa(req.length - nDone - nPart)} مانده`;

    view.innerHTML = `
      ${banner}
      <div class="strip" id="strip" role="group" aria-label="روزهای ماه">${strip}</div>
      <section class="card hero" aria-label="خلاصهٔ روز">
        <div class="hero-nav">
          <button class="nav" data-nav="-1" aria-label="روز قبل" ${d <= 1 ? 'disabled' : ''}>›</button>
          <div class="hero-day"><b>${fa(d)} رجب</b> ${badge}</div>
          <button class="nav" data-nav="1" aria-label="روز بعد" ${d >= 30 ? 'disabled' : ''}>‹</button>
        </div>
        <div class="hero-body">
          <span class="ring xl" style="--p:${p}"><span class="rv"><b>${fa(p)}</b><i>٪</i></span></span>
          <div class="hero-info">
            <div class="dname">${WD[inf.wd]}</div>
            <div class="dmeta">${jtext(inf.date, true)}</div>
            ${ev}
            <div class="hstat">${status}</div>
            <div class="hstat wd">حجم انجام‌شده: ${fnum(st.done)} از ${fnum(st.tot)} کلمه</div>
          </div>
        </div>
        ${goT ? `<div class="hero-foot">${goT}</div>` : ''}
      </section>
      ${lists}
      <button class="linkcard" data-act="daily"><b>اعمال هر روز، صبح و شام</b><span>حمد، آیةالکرسی، کافرون، توحید، فلق و ناس، تسبیحات و استغفار ←</span></button>
      <p class="hadith">${esc(HADITH.text)}<small>${esc(HADITH.src)}</small></p>
      <p class="fine">درصد پیشرفت بر پایهٔ حجم کار است: تعداد کلمات هر عمل × تعداد تکرارش. روزه و صدقه اختیاری‌اند و حساب نمی‌شوند.</p>`;
    const on = $('#strip .on');
    if (on) { const y = window.scrollY; on.scrollIntoView({ inline: 'center', block: 'nearest' }); window.scrollTo(0, y); }
  }

  /* ---------- جدول ---------- */
  function cellHtml(d, it) {
    const done = itemFrac(d, it) >= 1;
    const p = pct(itemFrac(d, it));
    let label = done ? '✓' : (it.kind === 'count' ? fa(target(it, d)) : '');
    if (!done && p > 0) label = fa(p);
    return `<button class="cell ring${done ? ' full' : ''}${!done && p > 0 ? ' part' : ''}" style="--p:${p}" data-d="${d}" data-id="${it.id}" aria-label="${esc(it.title)}، روز ${fa(d)}"><span>${label}</span></button>`;
  }
  function renderGrid() {
    const t = todayNum();
    let head = '<th class="sticky c1"><span>رجب</span></th><th class="sticky c2"><span>روز</span></th>';
    ITEMS.forEach(it => { head += `<th><span>${esc(it.short)}</span></th>`; });
    let rows = '';
    for (let d = 1; d <= 30; d++) {
      const inf = info(d);
      let tds = `<td class="sticky c1"><button class="dn" data-goday="${d}" aria-label="روز ${fa(d)}">${fa(d)}</button></td><td class="sticky c2">${WD[inf.wd]}${EVENTS[d] ? ' <i class="ev" title="' + esc(EVENTS[d]) + '">◆</i>' : ''}</td>`;
      ITEMS.forEach(it => {
        if (it.id === 'sadaqa' && inf.fri) {
          tds += `<td class="cw"><div class="dual">${cellHtml(d, it)}${cellHtml(d, JOMEH)}</div></td>`;
        } else {
          const star = (it.id === 'roze' && (inf.thu || inf.fri || inf.sat)) ? '<i class="stard">★</i>' : '';
          tds += `<td class="cw">${star}${cellHtml(d, it)}</td>`;
        }
      });
      rows += `<tr class="${d === t ? 'today' : ''}${inf.fri ? ' fri' : ''}${(inf.fri || d === 30) ? ' sep' : ''}">${tds}</tr>`;
    }
    view.innerHTML = `
      <div class="gridwrap" tabindex="0" aria-label="جدول مراقبه"><table class="g"><thead><tr>${head}</tr></thead><tbody>${rows}</tbody></table></div>
      <p class="legend">با یک ضربه روی هر دایره آن عمل ثبت می‌شود (برای «استغفار ۱» دو ضربه: صبح و شب). عدد وسط دایره، تعداد ذکر آن روز یا درصد پیشرفت است. ★ روزهٔ پنجشنبه و جمعه و شنبه. در جمعه‌ها ستون آخر دو دایره دارد: صدقه و نماز جمعه. برای شمارش، روی شمارهٔ روز بزنید.</p>`;
    const row = $('tr.today');
    if (row) { const w = $('.gridwrap'); w.scrollTop = Math.max(0, row.offsetTop - 170); }
  }

  /* ---------- متن‌ها ---------- */
  function textBlock(x) {
    let h = '';
    (x.fa || []).forEach(p => { h += `<p class="fa">${esc(p)}</p>`; });
    (x.ar || []).forEach(p => { if (p) h += `<p class="ar" lang="ar" dir="rtl">${esc(p)}</p>`; });
    (x.fa2 || []).forEach(p => { h += `<p class="fa">${esc(p)}</p>`; });
    return h;
  }
  function dailyBlock() {
    let h = `<p class="fa">${esc(DAILY.fa[0])}</p>`;
    for (let i = 1; i < DAILY.ar.length; i++) h += `<p class="fa">${esc(DAILY.fa[i])}</p><p class="ar" lang="ar" dir="rtl">${esc(DAILY.ar[i])}</p>`;
    return h;
  }
  function renderTexts() {
    let h = `<div class="card bar-card"><span>اندازهٔ خط عربی</span><span class="stepper"><button data-fs="-0.1" aria-label="کوچک‌تر">−</button><button data-fs="0.1" aria-label="بزرگ‌تر">+</button></span></div>`;
    ITEMS.forEach(it => {
      const x = TEXTS[it.text];
      h += `<details class="tx"><summary><span class="n">${fa(it.n)}</span>${esc(x.title)}</summary><div class="body">${textBlock(x)}</div></details>`;
    });
    h += `<details class="tx"><summary><span class="n">❖</span>${esc(DAILY.title)}</summary><div class="body">${dailyBlock()}</div></details>`;
    h += `<details class="tx"><summary><span class="n">❖</span>حدیث آغازین</summary><div class="body"><p class="fa">${esc(HADITH.text)}</p><p class="fa mute">${esc(HADITH.src)}</p></div></details>`;
    view.innerHTML = h;
  }

  /* ---------- تنظیمات ---------- */
  function renderSettings() {
    const sd = parse(S.start), h = hijri(sd);
    let hnote = '';
    if (h) hnote = (h.m === 7 && h.d === 1)
      ? `این روز در تقویم ام‌القری برابر ۱ رجب ${fa(h.y)} است ✓`
      : `در تقویم ام‌القری این روز ${fa(h.d)} ${HM[h.m - 1]} ${fa(h.y)} است. اگر مطابق رؤیت هلال در ایران است، همین را نگه دارید.`;
    const fonts = Object.keys(FONTS).map(k => `<button class="fopt${S.font === k ? ' on' : ''}" data-font="${k}" style="--ar-font:${FONTS[k].css}" aria-pressed="${S.font === k}"><span class="fn">${FONTS[k].name}</span><span class="fs" lang="ar" dir="rtl">بِسْمِ اللهِ الرَّحْمَنِ الرَّحِيمِ</span></button>`).join('');
    const seg = (name, opts, curV) => `<div class="seg" role="group">${opts.map(([v, l]) => `<button data-${name}="${v}" class="${curV === v ? 'on' : ''}" aria-pressed="${curV === v}">${l}</button>`).join('')}</div>`;
    view.innerHTML = `
      <section class="card set"><h3>روز اول رجب</h3>
        <button class="datebtn" data-act="pickdate"><span class="dl">تاریخ شمسی</span><b>${WD[sd.getDay()]} ${jtext(sd, true)}</b><span class="chev">تغییر</span></button>
        <div class="hint">${esc(hnote)}</div>
        <div class="row"><button class="btn ghost sm" data-shift="-1">یک روز قبل</button><button class="btn ghost sm" data-shift="1">یک روز بعد</button><button class="btn ghost sm" data-auto="1">تشخیص خودکار</button></div>
        ${h ? '' : '<div class="hint">تقویم قمری در این مرورگر در دسترس نیست؛ تاریخ را دستی انتخاب کنید.</div>'}
      </section>
      <section class="card set"><h3>روش سورهٔ توحید</h3>
        ${seg('variant', [['1000', '۱۰۰۰ مرتبه در ماه'], ['10000', '۱۰٬۰۰۰ مرتبه در ماه']], S.variant)}
        <div class="hint">${S.variant === '10000' ? 'روزانه ۳۶۹، روز آخر ۳۷۵، جمعه‌ها ۱۰۰ مرتبه' : 'روزانه ۲۳، روز آخر ۲۵، جمعه‌ها ۱۰۰ مرتبه'}</div>
      </section>
      <section class="card set"><h3>ظاهر</h3>
        <div class="lab">پوسته</div>
        ${seg('theme', [['auto', 'خودکار'], ['light', 'روشن'], ['dark', 'تیره']], S.theme)}
        <div class="lab">فونت متن عربی</div>
        <div class="fonts">${fonts}</div>
        <div class="lab">اندازهٔ خط عربی</div>
        <input type="range" id="fs" min="1.1" max="2.6" step="0.05" value="${S.fs}" aria-label="اندازهٔ خط">
        <p class="ar" lang="ar" dir="rtl" id="fsPrev">اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ وَآلِ مُحَمَّدٍ</p>
      </section>
      <section class="card set"><h3>پشتیبان‌گیری</h3>
        <div class="hint">پیشرفت شما فقط روی همین دستگاه ذخیره می‌شود. برای انتقال به دستگاه دیگر، فایل پشتیبان بگیرید.</div>
        <div class="row"><button class="btn sm" id="exp">دریافت فایل پشتیبان</button><button class="btn ghost sm" id="imp">بازیابی از فایل</button><input type="file" id="impf" accept="application/json,.json" hidden></div>
        <div class="row"><button class="btn warn sm" id="reset">پاک‌کردن علامت‌های این ماه</button></div>
      </section>
      <section class="card set about"><h3>دربارهٔ برنامه</h3>
        <p>محتوا برگرفته از جدول «مراقبهٔ رجب‌المرجب ۱۴۴۷» رادیو مناهج است (Manahej.ir).</p>
        <p class="credit">سازنده: <b>حسین شیبه</b> · سایت: <a href="https://sheibah.ir" target="_blank" rel="noopener">sheibah.ir</a></p>
        <p class="fine">فونت‌ها: امیری، شهرزاد، وزیرمتن (مجوز SIL OFL)</p>
      </section>`;
  }

  /* ====================== برگه‌ها (sheet) ====================== */
  const wrap = $('#sheetWrap'), sheet = $('#sheet');
  let sheetHandler = null, sheetOpen = false, wake = null;
  function openSheet(html, handler) {
    sheet.innerHTML = `<div class="grab"></div><button class="close" data-act="close" aria-label="بستن">✕</button>${html}`;
    sheetHandler = handler || null;
    wrap.hidden = false; sheet.scrollTop = 0;
    if (!sheetOpen) { sheetOpen = true; try { history.pushState({ sheet: 1 }, ''); } catch (e) { /* ignore */ } }
  }
  function hideSheet() {
    if (!sheetOpen) return;
    sheetOpen = false; wrap.hidden = true; sheetHandler = null;
    if (wake) { try { wake.release(); } catch (e) { /* ignore */ } wake = null; }
    render();
  }
  function closeSheet() {
    if (!sheetOpen) return;
    if (history.state && history.state.sheet) history.back(); else hideSheet();
  }
  window.addEventListener('popstate', () => { if (sheetOpen) hideSheet(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeSheet(); });
  $('#sheetBack').addEventListener('click', closeSheet);
  sheet.addEventListener('click', e => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    if (b.dataset.act === 'close') return closeSheet();
    if (sheetHandler) sheetHandler(b.dataset.act, b, e);
  });
  sheet.addEventListener('change', e => { const b = e.target.closest('[data-act]'); if (b && sheetHandler) sheetHandler(b.dataset.act, b, e); });

  function openText(it, d) {
    const x = TEXTS[it.text];
    const tg = it.kind === 'count' ? `<div class="dmeta">هدف روز ${fa(d)}: ${esc(subText(it, d))}</div>` : '';
    const done = itemFrac(d, it) >= 1;
    openSheet(`<h2>${esc(x.title)}</h2>${tg}${textBlock(x)}
      <div class="tools">${it.kind === 'count' ? '<button class="btn" data-act="cnt">شمارنده</button>' : ''}
      <button class="btn ghost" data-act="done">${done ? 'برداشتن علامت' : 'ثبت انجام'}</button></div>`,
    act => {
      if (act === 'cnt') openCounter(it, d);
      if (act === 'done') { toggleDone(d, it); closeSheet(); }
    });
  }
  function openDaily() { openSheet(`<h2>${esc(DAILY.title)}</h2>${dailyBlock()}`); }

  function openCounter(it, d) {
    const k = key(d, it.id), x = TEXTS[it.text];
    const arText = (x.ar || []).filter(Boolean).map(p => `<p class="ar sm" lang="ar" dir="rtl">${esc(p)}</p>`).join('');
    const draw = () => {
      const tg = target(it, d), ses = sessions(it), v = val(d, it.id), c = cur(d, it.id);
      const box = sheet.querySelector('.cwrap');
      if (v >= ses) {
        box.innerHTML = `<h2>${esc(it.title)}</h2><div class="okbig">✓</div><p class="fa">برای روز ${fa(d)} کامل شد. قبول باشد.</p>
          <div class="tools center"><button class="btn ghost" data-act="again">از نو</button><button class="btn" data-act="close">بستن</button></div>`;
        return;
      }
      const sname = ses > 1 ? (it.sessionNames ? `نوبت ${it.sessionNames[v]} (${fa(v + 1)} از ${fa(ses)})` : `بار ${fa(v + 1)} از ${fa(ses)}`) : '';
      const flagged = S.f[k] ? '<div class="fa mute">این عمل با تیک کامل ثبت شده است؛ شمارش جدا نگه داشته می‌شود.</div>' : '';
      box.innerHTML = `<h2>${esc(it.title)}</h2>
        <div class="dmeta">روز ${fa(d)}${sname ? ' · ' + esc(sname) : ''}</div>
        ${flagged}<div class="zekr">${arText}</div>
        <button class="cnt-big" style="--p:${Math.round(c / tg * 100)}" data-act="tap" aria-label="یک شمارش اضافه کن">${c > 0 ? `<span>${fa(c)}</span>` : `<span class="hintc">${tg === 1 ? 'خواندم' : 'لمس کنید'}</span>`}${tg === 1 ? '' : `<small>از ${fa(tg)}</small>`}</button>
        <div class="tools center"><button class="btn ghost sm" data-act="undo">یکی کمتر</button><button class="btn ghost sm" data-act="zero">صفر</button>${tg === 1 ? '' : '<button class="btn ghost sm" data-act="finish">همین‌قدر کافی است</button>'}</div>`;
    };
    openSheet('<div class="counter cwrap"></div>', act => {
      const tg = target(it, d), ses = sessions(it);
      const c = cur(d, it.id), v = val(d, it.id);
      if (act === 'tap') {
        const n = c + 1;
        if (n >= tg) { S.v[k] = Math.min(ses, v + 1); delete S.c[k]; if (navigator.vibrate) navigator.vibrate([30, 40, 30]); if (S.v[k] < ses) toast(it.sessionNames ? `نوبت ${it.sessionNames[v]} کامل شد` : `${fa(S.v[k])} از ${fa(ses)} ثبت شد`); }
        else { S.c[k] = n; if (navigator.vibrate) navigator.vibrate(8); }
        save(); draw();
      } else if (act === 'undo') { if (c > 0) { S.c[k] = c - 1; if (S.c[k] === 0) delete S.c[k]; save(); draw(); } }
      else if (act === 'zero') { delete S.c[k]; save(); draw(); }
      else if (act === 'finish') { S.v[k] = Math.min(ses, v + 1); delete S.c[k]; save(); draw(); }
      else if (act === 'again') { delete S.v[k]; delete S.c[k]; save(); draw(); }
    });
    draw();
    try { if (navigator.wakeLock) navigator.wakeLock.request('screen').then(w => { wake = w; }).catch(() => { }); } catch (e) { /* ignore */ }
  }

  /* ---------- انتخابگر تاریخ شمسی ---------- */
  function openDatePicker(isoStr, onPick) {
    const selJ = toJ(parse(isoStr)), todayJ = toJ(new Date());
    let vy = selJ.y, vm = selJ.m;
    const draw = () => {
      const len = jMonthLen(vy, vm);
      const first = fromJ(vy, vm, 1);
      const lead = (first.getDay() + 1) % 7; // شنبه = ۰
      let cells = '';
      for (let i = 0; i < lead; i++) cells += '<span></span>';
      for (let dd = 1; dd <= len; dd++) {
        const isSel = vy === selJ.y && vm === selJ.m && dd === selJ.d;
        const isTod = vy === todayJ.y && vm === todayJ.m && dd === todayJ.d;
        const g = fromJ(vy, vm, dd).getDay();
        cells += `<button class="cd${isSel ? ' sel' : ''}${isTod ? ' tod' : ''}${g === 5 ? ' fri' : ''}" data-act="pick" data-d="${dd}">${fa(dd)}</button>`;
      }
      const ys = []; for (let y = 1400; y <= 1420; y++) ys.push(`<option value="${y}"${y === vy ? ' selected' : ''}>${fa(y)}</option>`);
      const ms = JM.map((n, i) => `<option value="${i + 1}"${i + 1 === vm ? ' selected' : ''}>${n}</option>`).join('');
      sheet.querySelector('.cal').innerHTML = `
        <div class="calhead"><button class="nav" data-act="mprev" aria-label="ماه قبل">›</button>
          <select data-act="msel" aria-label="ماه">${ms}</select><select data-act="ysel" aria-label="سال">${ys.join('')}</select>
          <button class="nav" data-act="mnext" aria-label="ماه بعد">‹</button></div>
        <div class="calw">${WD_SAT.map(w => `<span>${w}</span>`).join('')}</div>
        <div class="calg">${cells}</div>
        <div class="tools center"><button class="btn ghost sm" data-act="gotoday">برو به امروز</button></div>`;
    };
    openSheet(`<h2>انتخاب روز اول رجب</h2><div class="dmeta">روزی را که ۱ رجب است لمس کنید.</div><div class="cal"></div>`, (act, el) => {
      if (act === 'mprev') { vm--; if (vm < 1) { vm = 12; vy--; } draw(); }
      else if (act === 'mnext') { vm++; if (vm > 12) { vm = 1; vy++; } draw(); }
      else if (act === 'msel') { vm = +el.value; draw(); }
      else if (act === 'ysel') { vy = +el.value; draw(); }
      else if (act === 'gotoday') { vy = todayJ.y; vm = todayJ.m; draw(); }
      else if (act === 'pick') { onPick(iso(fromJ(vy, vm, +el.dataset.d))); closeSheet(); }
    });
    draw();
  }

  /* ====================== رویدادها ====================== */
  $('#tabs').addEventListener('click', e => {
    const b = e.target.closest('button[data-tab]'); if (!b) return;
    tab = b.dataset.tab; render(); window.scrollTo(0, 0);
  });

  function setStart(s, manual) { if (s !== S.start) { S.start = s; } S.manual = manual; save(); const t = todayNum(); sel = (t >= 1 && t <= 30) ? t : 1; }

  view.addEventListener('click', e => {
    const chip = e.target.closest('[data-day]');
    if (chip) { sel = +chip.dataset.day; render(); return; }
    const nav = e.target.closest('[data-nav]');
    if (nav && !nav.disabled) { sel = Math.min(30, Math.max(1, sel + +nav.dataset.nav)); render(); return; }
    const goday = e.target.closest('[data-goday]');
    if (goday) { sel = +goday.dataset.goday; tab = 'today'; render(); window.scrollTo(0, 0); return; }

    const cell = e.target.closest('button.cell');
    if (cell) {
      const d = +cell.dataset.d, id = cell.dataset.id;
      const it = id === 'jomeh' ? JOMEH : ITEMS.find(x => x.id === id);
      const ses = sessions(it), k = key(d, id);
      const st = $('.gridwrap'), top = st ? st.scrollTop : 0, left = st ? st.scrollLeft : 0;
      if (ses > 1 && !S.f[k] && val(d, id) < ses) {
        const b = snap(k); S.v[k] = val(d, id) + 1; delete S.c[k]; save(); render();
        if (S.v[k] >= ses) toastUndo('همهٔ نوبت‌ها ثبت شد', () => restore(k, b));
      } else toggleDone(d, it);
      const st2 = $('.gridwrap'); if (st2) { st2.scrollTop = top; st2.scrollLeft = left; }
      return;
    }

    const itemEl = e.target.closest('.item');
    if (itemEl) {
      const act = e.target.closest('[data-act]'); if (!act) return;
      const it = dayItems(sel).find(x => x.id === itemEl.dataset.id); if (!it) return;
      if (act.dataset.act === 'tog') {
        if (navigator.vibrate) navigator.vibrate(8);
        toggleDone(sel, it);
      } else if (act.dataset.act === 'txt') openText(it, sel);
      else if (act.dataset.act === 'cnt') openCounter(it, sel);
      return;
    }
    const act = e.target.closest('[data-act]');
    if (act && act.dataset.act === 'daily') return openDaily();
    if (act && act.dataset.act === 'pickdate') return openDatePicker(S.start, s => { setStart(s, true); toast('تاریخ شروع ثبت شد'); });

    const fs = e.target.closest('[data-fs]');
    if (fs) { S.fs = Math.min(2.6, Math.max(1.1, +(S.fs + +fs.dataset.fs).toFixed(2))); save(); applyLook(); return; }
    const sh = e.target.closest('[data-shift]');
    if (sh) { setStart(iso(addDays(parse(S.start), +sh.dataset.shift)), true); render(); return; }
    if (e.target.closest('[data-auto]')) { setStart(autoStart(), false); toast('تاریخ شروع خودکار تنظیم شد'); render(); return; }
    const vr = e.target.closest('[data-variant]'); if (vr) { S.variant = vr.dataset.variant; save(); render(); return; }
    const th = e.target.closest('[data-theme]'); if (th) { S.theme = th.dataset.theme; save(); render(); return; }
    const fo = e.target.closest('[data-font]'); if (fo) { S.font = fo.dataset.font; save(); render(); return; }

    if (e.target.id === 'exp') return exportData();
    if (e.target.id === 'imp') return $('#impf').click();
    if (e.target.id === 'reset') { if (confirm('همهٔ علامت‌ها و شمارنده‌های این ماه پاک شود؟')) { S.v = {}; S.c = {}; S.f = {}; save(); toast('پاک شد'); render(); } }
  });
  view.addEventListener('change', e => { if (e.target.id === 'impf' && e.target.files[0]) importData(e.target.files[0]); });
  view.addEventListener('input', e => { if (e.target.id === 'fs') { S.fs = +e.target.value; save(); applyLook(); } });

  function exportData() {
    const blob = new Blob([JSON.stringify({ app: 'rajab-murageba', version: 1, data: S }, null, 1)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `rajab-murageba-${S.start}.json`;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }
  function importData(file) {
    const r = new FileReader();
    r.onload = () => {
      try {
        const j = JSON.parse(r.result), d = j && j.data;
        if (!d || typeof d.v !== 'object' || typeof d.start !== 'string') throw new Error('bad');
        S = Object.assign(defaults(), d); if (!FONTS[S.font]) S.font = 'quran';
        save(); toast('بازیابی شد'); render();
      } catch (e) { toast('فایل معتبر نیست'); }
    };
    r.readAsText(file);
  }

  let tt;
  function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.remove('act'); t.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('show'), 1900); }
  function toastUndo(msg, fn) {
    const t = $('#toast'); t.textContent = '';
    const sp = document.createElement('span'); sp.textContent = msg;
    const bt = document.createElement('button'); bt.textContent = 'بازگردانی';
    bt.addEventListener('click', () => { clearTimeout(tt); t.classList.remove('show', 'act'); fn(); });
    t.append(sp, bt); t.classList.add('show', 'act');
    clearTimeout(tt); tt = setTimeout(() => t.classList.remove('show', 'act'), 6500);
  }

  /* برای تست خودکار */
  window.__rajab = { toJ, fromJ, jMonthLen, itemFrac, dayFrac, overall, dayStats, itemWords, dayItems, toggleDone, snap };

  render();
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    const hadController = !!navigator.serviceWorker.controller;
    let reloading = false;
    // وقتی نسخهٔ جدید سرویس‌ورکر فعال شد، صفحه یک بار خودکار تازه می‌شود
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (hadController && !reloading) { reloading = true; location.reload(); }
    });
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' })
      .then(r => r.update()).catch(() => { /* ignore */ });
  }
})();
