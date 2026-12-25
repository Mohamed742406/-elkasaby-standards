'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const LS = { page: 'mushaf.page', marks: 'mushaf.marks', mem: 'mushaf.mem', theme: 'mushaf.theme', reciter: 'mushaf.reciter' };

/* القراء المتاحون: كل قارئ له معرّفه على CDN شبكة إسلاميك نتورك ومعدل البِت المتاح له */
const RECITERS = [
  { id: 'ar.alafasy',            name: 'مشاري العفاسي',        br: 128 },
  { id: 'ar.husary',             name: 'محمود خليل الحصري',    br: 128 },
  { id: 'ar.minshawi',           name: 'محمد صديق المنشاوي',   br: 128 },
  { id: 'ar.abdulbasitmurattal', name: 'عبد الباسط عبد الصمد', br: 192 },
  { id: 'ar.shaatree',           name: 'أبو بكر الشاطري',      br: 128 },
  { id: 'ar.mahermuaiqly',       name: 'ماهر المعيقلي',        br: 128 },
  { id: 'ar.abdurrahmaansudais', name: 'عبد الرحمن السديس',    br: 192 }
];
const curReciter = () => RECITERS.find(r => r.id === read(LS.reciter, 'ar.alafasy')) || RECITERS[0];
const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';
const toAr = n => String(n).replace(/[0-9]/g, d => AR_DIGITS[+d]);
const anumHTML = (key, extra = '') => {
  const n = ayahOf(key);
  return `<span class="anum" data-v="${key}"${extra}><span class="anum-n">${n}</span><span class="anum-g" aria-hidden="true">${toAr(n)}</span></span>`;
};
const TOTAL = 604;

const state = { meta: null, page: 1, data: null, cache: new Map(), verse: null, action: 'tafsir', req: 0, offsets: [] };

const mushaf = $('#mushaf'), mushafInner = $('#mushafInner'), loader = $('#loader');

/* ---------- أدوات ---------- */
const AR = { '٠': '0', '١': '1', '٢': '2', '٣': '3', '٤': '4', '٥': '5', '٦': '6', '٧': '7', '٨': '8', '٩': '9', '۰': '0', '۱': '1', '۲': '2', '۳': '3', '۴': '4', '۵': '5', '۶': '6', '۷': '7', '۸': '8', '۹': '9' };
const ld = s => String(s).replace(/[٠-٩۰-۹]/g, d => AR[d]);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const normAr = s => (s || '')
  .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u08D3-\u08E1\u0640]/g, '')
  .replace(/[\u0622\u0623\u0625\u0671\u0672\u0673]/g, '\u0627')
  .replace(/\u0649/g, '\u064A')
  .replace(/\u0629/g, '\u0647')
  .replace(/\s+/g, ' ').trim();
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const surahOf = key => parseInt(key.split(':')[0], 10);
const ayahOf = key => parseInt(key.split(':')[1], 10);

/* ---------- التهيئة ---------- */
async function init() {
  const t = read(LS.theme, 'light');
  setTheme(t);
  state.meta = await fetch('data/meta.json').then(r => r.json());
  let acc = 0;
  state.meta.surahs.forEach(s => { state.offsets[s.n] = acc; acc += s.ayahs; });
  bindUI();
  sizePage();
  const h = parseHash();
  state.design = h.d ? parseInt(h.d, 10) : 5;
  if (state.design) document.documentElement.dataset.design = String(state.design);
  const saved = parseInt(read(LS.page, 1), 10);
  await loadPage(h.p || saved || 1);
  if (document.fonts) {
    document.fonts.ready.then(() => { fit(); });
    document.fonts.load('20px Hafs', 'بِسْمِ ٱللَّهِ').then(() => fit()).catch(() => {});
  }
  if (h.v) setTimeout(() => openAyah(h.v), 900);
  if (h.s === 'index') setTimeout(() => { renderIndex('surah'); openSheet('indexSheet'); }, 300);
  if (h.s === 'marks') setTimeout(() => { renderMarks(); openSheet('marksSheet'); }, 300);
}

function parseHash() {
  const q = new URLSearchParams(location.hash.replace(/^#/, ''));
  const p = parseInt(q.get('p') || '', 10);
  return { p: Number.isFinite(p) ? p : null, v: q.get('v') || null, s: q.get('s') || null, d: q.get('d') || null };
}

/* ---------- تحميل الصفحة ---------- */
async function loadPage(n, force = false) {
  n = Math.min(TOTAL, Math.max(1, n));
  if (n === state.page && state.data && !force) return;
  state.page = n;
  const token = ++state.req;
  let d = state.cache.get(n);
  if (!d) {
    mushaf.classList.add('loading'); loader.hidden = false;
    try {
      d = await fetch(`data/pages/${String(n).padStart(3, '0')}.json`).then(r => r.json());
      state.cache.set(n, d);
    } catch (e) {
      mushaf.classList.remove('loading'); loader.hidden = true;
      return;
    }
    if (token !== state.req) return;
    mushaf.classList.remove('loading'); loader.hidden = true;
  }
  state.data = d;
  render();
  write(LS.page, n);
  try { history.replaceState(null, '', `#p=${n}`); } catch (e) {}
  prefetch(n + 1); prefetch(n - 1);
}

function prefetch(n) {
  if (n < 1 || n > TOTAL || state.cache.has(n)) return;
  const run = () => fetch(`data/pages/${String(n).padStart(3, '0')}.json`).then(r => r.json()).then(d => state.cache.set(n, d)).catch(() => {});
  if ('requestIdleCallback' in window) requestIdleCallback(run, { timeout: 1200 }); else setTimeout(run, 350);
}

/* ---------- رسم الصفحة ---------- */
function render() {
  const d = state.data, lines = d.L;
  const lens = lines.map(l => l.t === 'txt' ? l.w.reduce((a, t) => a + (t[1] ? t[1].length + 1 : 2), 0) : 0);
  const maxLen = Math.max(1, ...lens);
  let html = '';
  if (state.design === 2) {
    const order = [], map = new Map();
    lines.forEach(l => {
      if (l.t !== 'txt') return;
      l.w.forEach(t => {
        if (!map.has(t[0])) { map.set(t[0], []); order.push(t[0]); }
        if (!t[2]) map.get(t[0]).push(t[1]);
      });
    });
    html = order.map(k => `<div class="ln flow" data-v="${k}"><span class="anum" data-v="${k}">${ayahOf(k)}</span>&nbsp;${map.get(k).map(esc).join(' ')}</div>`).join('');
    mushafInner.innerHTML = html;
    const firstKey2 = order[0] || '1:1';
    const s2 = state.meta.surahs[surahOf(firstKey2) - 1];
    $('#tbSurah').textContent = s2 ? s2.short : '';
    $('#tbJuz').textContent = 'الجزء ' + d.j;
    $('#tbPage').textContent = d.p + ' / 604';
    const st2 = $('#tbType'); if (st2) st2.textContent = s2 ? s2.type : '';
    const sp2 = $('#tbPos'); if (sp2) sp2.textContent = 'صفحة ' + d.p + ' · الجزء ' + d.j;
    const pf2 = $('#progFill'); if (pf2) pf2.style.width = (d.p / TOTAL * 100).toFixed(2) + '%';
    const stg = $('#stage');
    if (stg) stg.scrollTop = 0;
    window.scrollTo(0, 0);
    requestAnimationFrame(() => { if (stg) stg.scrollTop = 0; window.scrollTo(0, 0); });
    return;
  }
  lines.forEach((l, i) => {
    if (l.t === 'hdr') {
      const s = state.meta.surahs[l.s - 1];
      const nm = s ? s.name : '';
      html += `<div class="hdr" data-plain="${esc(nm)}" data-font="Plex Ar" data-scale="0.56">${esc(nm)}</div>`;
    } else if (l.t === 'bsm') {
      html += `<div class="ln bism" data-plain="${esc(state.meta.bismillah)}" data-font="Amiri Quran" data-scale="1">${esc(state.meta.bismillah)}</div>`;
    } else if (l.t === 'txt') {
      const short = lens[i] < maxLen * 0.52;
      const parts = l.w.map(t => t[2]
        ? anumHTML(t[0])
        : `<span class="wd" data-v="${t[0]}">${esc(t[1])}</span>`);
      const plain = l.w.filter(t => !t[2]).map(t => t[1]).join(' ') + ' ' + ayahOf(l.w[l.w.length - 1][0]);
      html += `<div class="ln${short ? ' short' : ''}" data-plain="${esc(plain)}" data-font="Hafs" data-scale="1">${parts.join(' ')}</div>`;
    } else {
      html += '<div class="ln blank" data-plain="" data-font="Hafs" data-scale="1">&nbsp;</div>';
    }
  });
  mushafInner.innerHTML = html;
  const firstKey = lines.find(l => l.t === 'txt')?.w[0][0] || '1:1';
  const surahNum = surahOf(firstKey);
  const s = state.meta.surahs[surahNum - 1];
  $('#tbSurah').textContent = s ? s.short : '';
  $('#tbJuz').textContent = 'الجزء ' + d.j;
  $('#tbPage').textContent = d.p + ' / 604';
  const st = $('#tbType'); if (st) st.textContent = s ? s.type : '';
  const sp = $('#tbPos'); if (sp) sp.textContent = 'صفحة ' + d.p + ' · الجزء ' + d.j;
  $('#bandSurah').textContent = s ? `سورة ${s.short}` : '';
  $('#bandJuz').textContent = `الجزء ${d.j}`;
  $('#pgNum').textContent = d.p;
  const pf = $('#progFill');
  if (pf) pf.style.width = (d.p / TOTAL * 100).toFixed(2) + '%';
  const tb = document.querySelector('.toolbar');
  if (tb) {
    const q = d.rub ? ((d.rub - 1) % 4) + 1 : null;
    tb.dataset.label = q ? (d.p + ' — الحزب ' + q + '/4') : String(d.p);
    const pill = document.getElementById('tbPill');
    if (pill) pill.textContent = tb.dataset.label;
  }
  fit();
}

/* ---------- المقاس ---------- */
function sizePage() {
  const st = $('#stage');
  const cs = getComputedStyle(st);
  const padX = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight);
  const padY = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom);
  const availW = Math.max(120, st.clientWidth - padX - 2);
  const availH = Math.max(160, st.clientHeight - padY - 2);
  let w = availW, h = availH;
  const maxW = window.innerWidth >= 900 ? 560 : availW;
  if (w > maxW) w = maxW;
  if (window.innerWidth >= 900) h = Math.min(availH, w / 0.70);
  mushaf.style.width = Math.floor(w) + 'px';
  mushaf.style.height = Math.floor(h) + 'px';
  fit();
}
let measurer = null;
function getMeasurer() {
  if (measurer && measurer.isConnected) return measurer;
  const clip = document.createElement('div');
  clip.setAttribute('aria-hidden', 'true');
  clip.style.cssText = 'position:fixed;inset:0;overflow:hidden;visibility:hidden;pointer-events:none;z-index:-1';
  measurer = document.createElement('span');
  measurer.style.cssText = 'position:absolute;top:0;right:0;white-space:pre;line-height:1;font-weight:400';
  clip.appendChild(measurer);
  document.body.appendChild(clip);
  return measurer;
}
function fit() {
  if (!state.data) return;
  const inner = mushafInner;
  const kids = Array.from(inner.children).filter(k => k.dataset && k.dataset.plain !== undefined);
  if (!kids.length) return;
  const availW = Math.max(40, inner.clientWidth - 2);
  const availH = Math.max(40, inner.clientHeight);
  const m = getMeasurer();
  const REF = 20;
  let fsW = 40, hFactor = 0;
  for (const k of kids) {
    const font = k.dataset.font || 'Hafs';
    const scale = parseFloat(k.dataset.scale || '1');
    hFactor += scale * 1.85;
    const plain = k.dataset.plain || '';
    if (!plain) continue;
    m.style.fontFamily = font;
    m.style.fontSize = (REF * scale) + 'px';
    m.textContent = plain;
    const w = m.getBoundingClientRect().width || 1;
    const cand = REF * availW / w;
    if (cand < fsW) fsW = cand;
  }
  const fsH = availH / (hFactor || 1);
  let fs = Math.max(7, Math.min(30, fsW * 0.995, fsH));
  const apply = v => inner.style.setProperty('--qfs', v.toFixed(2) + 'px');
  apply(fs);
  const overflow = () => kids.some(k => k.scrollWidth > inner.clientWidth + 1) ||
    kids.reduce((a, k) => a + k.offsetHeight, 0) > inner.clientHeight + 1;
  let guard = 0;
  while (overflow() && fs > 7 && guard++ < 70) { fs *= 0.985; apply(fs); }
}

/* ---------- لوحة الآية ---------- */
function verseTokens(key) {
  const out = [];
  const pages = [state.page - 1, state.page, state.page + 1].filter(p => state.cache.has(p)).sort((a, b) => a - b);
  pages.forEach(p => {
    state.cache.get(p).L.forEach(l => { if (l.t === 'txt') l.w.forEach(t => { if (t[0] === key) out.push(t); }); });
  });
  return out;
}
function verseData(key) {
  const pages = [state.page - 1, state.page, state.page + 1];
  const out = { t: null, m: null };
  for (const p of pages) {
    const d = state.cache.get(p);
    if (!d) continue;
    if (!out.t && d.t && d.t[key]) out.t = d.t[key];
    if (!out.m && d.m && d.m[key]) out.m = d.m[key];
  }
  return out;
}
function highlight(key) {
  $$('[data-v]', mushafInner).forEach(el => el.classList.toggle('hl', el.dataset.v === key));
}
function openAyah(key) {
  state.verse = key;
  highlight(key);
  const toks = verseTokens(key);
  const text = toks.filter(t => !t[2]).map(t => t[1]).join(' ');
  const s = state.meta.surahs[surahOf(key) - 1];
  $('#ayahRef').textContent = `${s ? s.short : ''} · الآية ${ayahOf(key)}`;
  $('#ayahText').innerHTML = `${esc(text)} ${anumHTML(key, ' style="vertical-align:middle"')}`;
  setAction('tafsir');
  syncActions();
  openSheet('ayahSheet');
}
function setAction(a) {
  state.action = a;
  $$('#ayahActions .act').forEach(b => b.classList.toggle('on', b.dataset.act === a));
  renderBody();
}
function syncActions() {
  const marks = read(LS.marks, {});
  const mem = read(LS.mem, {});
  $('.act[data-act="bookmark"]').classList.toggle('on', !!marks[state.verse]);
  $('.act[data-act="memorize"]').classList.toggle('on', !!mem[state.verse]);
}
function renderBody() {
  const key = state.verse, a = state.action, body = $('#ayahBody'), player = $('#player');
  const d = verseData(key);
  player.hidden = a !== 'listen';
  if (a === 'listen') {
    const cur = curReciter();
    body.innerHTML = '<h4>القارئ</h4><div class="reciters" id="reciters">' +
      RECITERS.map(r => `<button class="rec${r.id === cur.id ? ' on' : ''}" type="button" data-rec="${r.id}">${esc(r.name)}</button>`).join('') +
      '</div><div class="src-line">التلاوة: Islamic Network CDN — رواية حفص عن عاصم</div>';
    $('#plName').textContent = cur.name;
    return;
  }
  if (a === 'tafsir') {
    const t = d.t;
    body.innerHTML = t
      ? `<h4>التفسير الميسر</h4><p>${esc(ld(t)).replace(/\n\n/g, '</p><p>')}</p><div class="src-line">المصدر: التفسير الميسر — مجمع الملك فهد لطباعة المصحف الشريف</div>`
      : '<div class="empty">لا يوجد تفسير لهذه الآية في المصدر.</div>';
    return;
  }
  if (a === 'words') {
    const m = d.m;
    body.innerHTML = m
      ? `<h4>معاني الكلمات</h4>` + m.w.map(w => `<div class="word-row"><b>${esc(ld(w[0]))}</b><span>${esc(ld(w[1]))}</span></div>`).join('') +
        `<div class="src-line">المصدر: ${esc(m.b)}${m.a ? ' — ' + esc(m.a) : ''}</div>`
      : '<div class="empty">كل كلمات هذه الآية واضحة، لا توجد كلمات غريبة تحتاج شرحًا.<br>جرّب «التفسير» لفهم المعنى كاملًا.</div>';
    return;
  }
  if (a === 'memorize') {
    const mem = read(LS.mem, {}), has = !!mem[key];
    if (has) delete mem[key]; else mem[key] = Date.now();
    write(LS.mem, mem); syncActions();
    body.innerHTML = has
      ? '<div class="empty">أُزيلت الآية من ورد الحفظ.</div>'
      : `<div class="empty">أُضيفت الآية إلى ورد الحفظ.<br>عندك الآن ${Object.keys(mem).length} آية محفوظة.</div>`;
    return;
  }
  if (a === 'bookmark') {
    const marks = read(LS.marks, {}), has = !!marks[key];
    if (has) delete marks[key]; else marks[key] = Date.now();
    write(LS.marks, marks); syncActions();
    body.innerHTML = has
      ? '<div class="empty">أُزيلت العلامة.</div>'
      : `<div class="empty">تم وضع علامة على الآية.<br>تلاقيها في «علاماتي» من الشريط العلوي.</div>`;
    return;
  }
}

/* ---------- الصوت ---------- */
const audio = $('#audio');
function playAyah() {
  const key = state.verse, s = surahOf(key), a = ayahOf(key);
  const g = (state.offsets[s] || 0) + a;
  const r = curReciter();
  const src = `https://cdn.islamic.network/quran/audio/${r.br}/${r.id}/${g}.mp3`;
  if (audio.src !== src) { audio.src = src; $('#plFill').style.width = '0%'; $('#plTime').textContent = '0:00'; }
  $('#plName').textContent = r.name;
  audio.play().catch(() => {});
}
audio.addEventListener('timeupdate', () => {
  const pct = audio.duration ? (audio.currentTime / audio.duration) * 100 : 0;
  $('#plFill').style.width = pct + '%';
  const t = Math.floor(audio.currentTime || 0);
  $('#plTime').textContent = `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
});
audio.addEventListener('play', () => { $('#ppIco').innerHTML = '<path d="M7 5h4v14H7zM13 5h4v14h-4z"/>'; });
audio.addEventListener('pause', () => { $('#ppIco').innerHTML = '<path d="M7 5l11 7-11 7z"/>'; });
audio.addEventListener('ended', () => { $('#plFill').style.width = '0%'; });

/* ---------- اللوحات ---------- */
let openName = null;
function openSheet(id) {
  if (openName && openName !== id) closeSheet();
  openName = id;
  const el = document.getElementById(id);
  el.classList.add('open'); el.setAttribute('aria-hidden', 'false');
  const scrim = $('#scrim'); scrim.hidden = false; requestAnimationFrame(() => scrim.classList.add('on'));
}
function closeSheet() {
  if (!openName) return;
  const el = document.getElementById(openName);
  el.classList.remove('open'); el.setAttribute('aria-hidden', 'true');
  const scrim = $('#scrim'); scrim.classList.remove('on'); setTimeout(() => { if (!openName) scrim.hidden = true; }, 300);
  openName = null;
}

/* ---------- الفهرس ---------- */
function renderIndex(tab) {
  const box = $('#idxBody');
  $$('#idxTabs .tab').forEach(t => t.classList.toggle('on', t.dataset.tab === tab));
  if (tab === 'surah') {
    box.innerHTML = `<input class="srch" id="srch" placeholder="ابحث باسم السورة أو رقمها…">
      <div id="surahList"></div>`;
    const list = $('#surahList');
    const draw = (q = '') => {
      const qq = q.trim();
      const digits = ld(qq).replace(/[^0-9]/g, '');
      const pnum = digits ? parseInt(digits, 10) : NaN;
      const pageHit = (pnum >= 1 && pnum <= TOTAL)
        ? `<button class="row page-hit" data-page="${pnum}">
             <span class="num">${pnum}</span>
             <span class="nm">انتقل إلى صفحة ${pnum}<span class="sub">من 604 صفحات مصحف المدينة</span></span>
             <span class="go">فتح</span></button>`
        : '';
      const nq = normAr(qq);
      const rows = state.meta.surahs.filter(s => !nq || normAr(s.short).includes(nq) || normAr(s.name).includes(nq) || String(s.n) === nq)
        .map(s => `<button class="row" data-page="${s.page}">
          <span class="num">${s.n}</span>
          <span class="nm">${esc(s.short)}<span class="sub">${s.type} · ${s.ayahs} آية · صفحة ${s.page}</span></span>
          <span class="go">فتح</span></button>`).join('');
      list.innerHTML = pageHit + rows || '<div class="empty">لا توجد سورة بهذا الاسم.</div>';
    };
    draw();
    $('#srch').addEventListener('input', e => draw(e.target.value));
  } else if (tab === 'juz') {
    box.innerHTML = state.meta.juz.map(j => `<button class="row" data-page="${j.page}">
        <span class="num">${j.n}</span>
        <span class="nm">الجزء ${j.n}<span class="sub">يبدأ من صفحة ${j.page}</span></span>
        <span class="go">فتح</span></button>`).join('');
  } else if (tab === 'taj') {
    box.innerHTML = '';
    tajList();
  } else if (tab === 'page') {
    let g = '';
    for (let i = 1; i <= TOTAL; i++) g += `<button class="pg-cell${i === state.page ? ' cur' : ''}" data-page="${i}">${i}</button>`;
    box.innerHTML = `<div class="pg-grid">${g}</div>`;
  } else {
    box.innerHTML = `
      <div class="help-step"><b>1</b><span>اقلِب الصفحة بالسحب يمينًا أو شمالًا، أو من الزرّين تحت.</span></div>
      <div class="help-step"><b>2</b><span>دوس على أي آية في الصفحة، تفتح لك لوحة فيها: استمع، التفسير، معاني الكلمات، احفظ، علامة.</span></div>
      <div class="help-step"><b>3</b><span>«استمع» يشغّل تلاوة الآية وحدها. «التفسير» التفسير الميسر. «معاني الكلمات» شرح الكلمات الغريبة في الآية.</span></div>
      <div class="help-step"><b>4</b><span>«احفظ» يضيف الآية إلى ورد الحفظ، و«علامة» تحفظها في علاماتي — الاتنين تفتحهم من زر العلامة في الشريط العلوي.</span></div>
      <div class="help-step"><b>5</b><span>التطبيق يفتح تلقائيًا على آخر صفحة وقفت عندها، والفهرس فيه السور والأجزاء والصفحات.</span></div>
      <div class="credit">النص القرآني: مصحف المدينة النبوية برواية حفص عن عاصم، 604 صفحات — بيانات Quran.com API برسم مجمع الملك فهد (KFGQPC).<br>
      الخط: Uthmanic Hafs من مجمع الملك فهد لطباعة المصحف الشريف، وخط الواجهة IBM Plex Sans Arabic (رخصة OFL).<br>
      التفسير: التفسير الميسر — مجمع الملك فهد لطباعة المصحف الشريف (Quranpedia.net).<br>
      معاني الكلمات: السراج في بيان غريب القرآن — د. محمد بن عبد العزيز الخضيري.<br>
      التلاوة: مشاري راشد العفاسي — Islamic Network CDN.</div>`;
  }
}

/* ---------- علاماتي ---------- */
function renderMarks() {
  const marks = read(LS.marks, {}), mem = read(LS.mem, {});
  const mk = Object.keys(marks).sort((a, b) => marks[b] - marks[a]);
  const mm = Object.keys(mem).sort((a, b) => mem[b] - mem[a]);
  const row = (k, tag) => {
    const s = state.meta.surahs[surahOf(k) - 1];
    return `<button class="row" data-verse="${k}">
      <span class="num">${ayahOf(k)}</span>
      <span class="nm">${esc(s ? s.short : '')} · الآية ${ayahOf(k)}<span class="sub">${tag}</span></span>
      <span class="go">فتح</span></button>`;
  };
  const curS = state.meta.surahs[surahOf((state.data && state.data.L.find(l => l.t === 'txt')?.w[0][0]) || '1:1') - 1];
  const cont = `<button class="cont-card" data-page="${state.page}">
      <span class="cc-k">تابع من حيث وقفت</span>
      <span class="cc-t">صفحة ${state.page}${curS ? ' · ' + esc(curS.short) : ''} · الجزء ${state.data ? state.data.j : 1}</span>
      <span class="cc-go">افتح</span>
    </button>`;
  $('#marksBody').innerHTML = cont +
    `<h4 style="font-size:12px;color:var(--ink2);margin:14px 0 2px">العلامات (${mk.length})</h4>` +
    (mk.length ? mk.map(k => row(k, 'علامة')).join('') : '<div class="empty">لا توجد علامات بعد.</div>') +
    `<h4 style="font-size:12px;color:var(--ink2);margin:16px 0 2px">ورد الحفظ (${mm.length})</h4>` +
    (mm.length ? mm.map(k => row(k, 'في ورد الحفظ')).join('') : '<div class="empty">لسه ما ضفتش آيات للحفظ.</div>');
}

/* ---------- الأحداث ---------- */
function bindUI() {
  $('#btnPrev').addEventListener('click', () => loadPage(state.page - 1));
  $('#btnNext').addEventListener('click', () => loadPage(state.page + 1));
  const pp = document.getElementById('pillPrev'), pn = document.getElementById('pillNext');
  if (pp) pp.addEventListener('click', () => loadPage(state.page - 1));
  if (pn) pn.addEventListener('click', () => loadPage(state.page + 1));
  $('#btnSearch').addEventListener('click', () => { renderIndex('surah'); openSheet('indexSheet'); setTimeout(() => { const s = $('#srch'); if (s) s.focus(); }, 350); });
  $('#btnSurah').addEventListener('click', () => { renderIndex('surah'); openSheet('indexSheet'); });
  $('#btnPlay').addEventListener('click', () => {
    const first = state.data && state.data.L.find(l => l.t === 'txt');
    if (!first) return;
    openAyah(first.w[0][0]);
    setAction('listen');
    playAyah();
  });
  $('#btnIndex').addEventListener('click', () => { renderIndex('surah'); openSheet('indexSheet'); });
  $('#btnMarks').addEventListener('click', () => { renderMarks(); openSheet('marksSheet'); });
  $('#btnTheme').addEventListener('click', () => setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'));
  $('#ayahClose').addEventListener('click', closeSheet);
  $('#indexClose').addEventListener('click', closeSheet);
  $('#marksClose').addEventListener('click', closeSheet);
  $('#tajClose').addEventListener('click', closeSheet);
  $('#idxBody').addEventListener('click', e => {
    if (e.target.closest('[data-back]')) { tajList(); return; }
    const ch = e.target.closest('[data-ch]');
    if (ch) { if (ch.dataset.r) tajOpen(ch.dataset.ch, ch.dataset.r); else tajRules(ch.dataset.ch); }
  });
  $('#tajBody').addEventListener('click', e => {
    const ch = e.target.closest('[data-ch]');
    if (ch) { tajOpen(ch.dataset.ch, ch.dataset.r); return; }
    const ex = e.target.closest('[data-exi]');
    if (ex) { playEx(parseInt(ex.dataset.exi, 10)); return; }
    const opt = e.target.closest('[data-opt]');
    if (opt) {
      if (TJ.quiz.picked !== null) return;
      const q = TJ.rule.quiz[TJ.quiz.i];
      TJ.quiz.picked = parseInt(opt.dataset.opt, 10);
      if (TJ.quiz.picked === q.a) TJ.quiz.score++;
      tajQuizHTML(TJ.rule);
      return;
    }
    if (e.target.closest('#tjNext')) { TJ.quiz.i++; TJ.quiz.picked = null; tajQuizHTML(TJ.rule); return; }
    if (e.target.closest('#tjAgain')) { TJ.quiz = { i: 0, score: 0, picked: null, done: false }; tajQuizHTML(TJ.rule); return; }
  });
  $('#scrim').addEventListener('click', closeSheet);

  mushafInner.addEventListener('click', e => {
    const el = e.target.closest('[data-v]');
    if (el) openAyah(el.dataset.v);
  });

  $('#ayahActions').addEventListener('click', e => {
    const b = e.target.closest('.act'); if (!b) return;
    const a = b.dataset.act;
    if (a === 'listen') { setAction('listen'); playAyah(); return; }
    setAction(a);
  });
  $('#ppBtn').addEventListener('click', () => { audio.paused ? audio.play().catch(() => {}) : audio.pause(); });
  $('#ayahBody').addEventListener('click', e => {
    const b = e.target.closest('[data-rec]'); if (!b) return;
    audio.pause();
    write(LS.reciter, b.dataset.rec);
    renderBody();
    playAyah();
  });

  $('#idxTabs').addEventListener('click', e => { const t = e.target.closest('.tab'); if (t) renderIndex(t.dataset.tab); });
  $('#idxBody').addEventListener('click', e => {
    const b = e.target.closest('[data-page]'); if (!b) return;
    closeSheet(); loadPage(parseInt(b.dataset.page, 10));
  });
  $('#marksBody').addEventListener('click', e => {
    const pg = e.target.closest('[data-page]');
    if (pg) { closeSheet(); loadPage(parseInt(pg.dataset.page, 10)); }
  });
  $('#marksBody').addEventListener('click', async e => {
    const b = e.target.closest('[data-verse]'); if (!b) return;
    const k = b.dataset.verse; closeSheet();
    await loadPage(parseInt(read(LS.page, 1), 10), true);
    const s = state.meta.surahs[surahOf(k) - 1];
    if (s && s.page !== state.page) await loadPage(s.page);
    setTimeout(() => openAyah(k), 120);
  });
  $('#btnExport').addEventListener('click', () => {
    const data = { marks: read(LS.marks, {}), memorize: read(LS.mem, {}), exported: new Date().toISOString() };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'mushaf-marks.json'; a.click();
  });

  window.addEventListener('resize', () => { sizePage(); });
  window.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft') loadPage(state.page + 1);
    if (e.key === 'ArrowRight') loadPage(state.page - 1);
    if (e.key === 'Escape') closeSheet();
  });
  let tx = 0, ty = 0;
  const stage = $('#stage');
  stage.addEventListener('touchstart', e => { tx = e.touches[0].clientX; ty = e.touches[0].clientY; }, { passive: true });
  stage.addEventListener('touchend', e => {
    const dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty;
    if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.6) loadPage(state.page + (dx < 0 ? 1 : -1));
  }, { passive: true });
}

function setTheme(t) {
  document.documentElement.dataset.theme = t;
  write(LS.theme, t);
  document.querySelector('meta[name="theme-color"]').setAttribute('content', t === 'dark' ? '#08110e' : '#efe8d8');
  $('#icoTheme').innerHTML = t === 'dark'
    ? '<circle cx="12" cy="12" r="4.2"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M18.4 5.6L17 7M7 17l-1.4 1.4"/>'
    : '<path d="M20 14.5A8 8 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/>';
}

init();

/* ---------- أحكام التجويد ---------- */
const TJ = { data: null, quiz: { i: 0, score: 0, picked: null, done: false } };
async function tajData() {
  if (TJ.data) return TJ.data;
  const r = await fetch('data/tajweed.json', { cache: 'no-store' });
  TJ.data = await r.json();
  return TJ.data;
}
function tajList() {
  const box = $('#idxBody');
  box.innerHTML = '<div class="empty">جاري التحميل…</div>';
  tajData().then(d => {
    box.innerHTML = d.chapters.map(ch => {
      const ready = ch.rules.filter(r => r.ready);
      const n = ch.rules.length;
      const sub = `${n} أحكام · ${ready.length} جاهز`;
      return `<button class="tj-chap" data-ch="${ch.id}">
        <span class="tj-num">${ch.num}</span>
        <span class="tj-ct"><b>${esc(ch.title)}</b><span>${esc(sub)}</span></span><span class="tj-badge">${ready.length === n ? 'كامل' : 'جاهز'}</span></button>`;
    }).join('') +
      '<div class="tj-note">الشرح والأمثلة من متن «تحفة الأطفال» ومتن «المقدمة الجزرية»، وكل حكم فيه تعريف وشرح مبسّط وصوت وفيديو وأمثلة وتمرين.</div>';
  });
}
function tajRules(chId) {
  const box = $('#idxBody');
  tajData().then(d => {
    const ch = d.chapters.find(c => c.id === chId);
    if (!ch) return;
    box.innerHTML = `<button class="tj-back" type="button" data-back="1">‹ كل الأبواب</button>` +
      `<div class="tj-crumb" style="margin:6px 2px 10px">الباب ${esc(ch.num)} · ${esc(ch.title)}</div>` +
      ch.rules.map(r => `<button class="tj-chap" data-ch="${ch.id}" data-r="${r.id}">
        <span class="tj-num">${esc(r.title.slice(0, 1))}</span>
        <span class="tj-ct"><b>${esc(r.title)}</b><span>${r.ready ? 'شرح وصوت وفيديو وتمرين' : 'تحت الإنشاء'}</span></span>
        <span class="tj-badge${r.ready ? '' : ' soon'}">${r.ready ? 'جاهز' : 'قريبًا'}</span></button>`).join('');
  });
}
function tajExHTML(ex, i) {
  const words = (ex.lead ? '… ' : '') + ex.words.map(w => w.hl ? `<span class="hl">${esc(w.t)}</span>` : esc(w.t)).join(' ') + (ex.trail ? ' …' : '');
  const lbl = ex.clipOnly ? 'اسمع الموضع' : 'اسمع الآية';
  return `<div class="tj-card" style="margin-bottom:8px">
    <div class="tj-ex-top"><span class="tj-ex-ref">${esc(ex.ref)}</span>
      <button class="tj-play" type="button" data-exi="${i}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5l11 7-11 7z" fill="currentColor" stroke="none"/></svg>${lbl}</button></div>
    <div class="tj-ex">${words}</div>
    <div class="tj-ex-note">${esc(ex.note)}</div>
  </div>`;
}
function tajRuleHTML(ch, rule, d) {
  const ready = rule.ready;
  const head = `<div class="tj-head">
    <div class="tj-crumb">الباب ${esc(ch.num)} · ${esc(ch.title)}</div>
    <div class="tj-h1">${esc(rule.title)}</div>
    ${rule.lettersNote ? `<div class="tj-lhead">${esc(rule.lettersNote)}</div>` : ''}
    <div class="tj-letters">${(rule.letters || []).map(l => `<span class="tj-let">${esc(l)}</span>`).join('')}</div>
  </div>`;
  if (!ready) {
    return head + '<div class="tj-card"><p>هذا الحكم لسه تحت الإنشاء، هنكمله بعد ما محمد يوافق على نموذج الإظهار.</p></div>';
  }
  const body = `
    <div class="tj-sec">تعريف الحكم</div>
    <div class="tj-card"><p class="tj-def">${esc(rule.define)}</p></div>

    <div class="tj-sec">الشرح ببساطة</div>
    <div class="tj-card"><p>${esc(rule.kid)}</p><p class="tj-how">${esc(rule.how)}</p></div>

    <div class="tj-sec">الشرح الصوتي</div>
    ${rule.narr ? `<div class="tj-narr">
      <button class="np" id="tajNarrBtn" type="button" aria-label="تشغيل الشرح">
        <svg viewBox="0 0 24 24" aria-hidden="true" id="tajNarrIco"><path d="M7 5l11 7-11 7z"/></svg>
      </button>
      <div class="nmid">
        <div class="nbar"><span class="nfill" id="tajNarrFill"></span></div>
        <div class="nmeta"><span>شرح الحكم · صوت: Charon</span><span id="tajNarrTime">0:00</span></div>
      </div>
    </div>
    <audio id="tajNarr" preload="metadata" src="${rule.narr}"></audio>` : '<div class="tj-card"><p>الشرح الصوتي بيتجهّز.</p></div>'}

    <div class="tj-sec">فيديو قصير</div>
    ${rule.video ? `<video class="tj-video" id="tajVid" controls playsinline preload="metadata"
      ${rule.poster ? `poster="${rule.poster}"` : ''} src="${rule.video}"></video>` : '<div class="tj-card"><p>الفيديو بيتجهّز.</p></div>'}
    <div class="tj-note">الفيديو بيشرح الحكم في أقل من دقيقة، والأمثلة فيه بصوت الشيخ الحصري.</div>

    <div class="tj-sec">المثال من القرآن والموضع ملوّن</div>
    <div class="tj-note">تلاوة الأمثلة بصوت الشيخ محمود خليل الحصري، والموضع الملوّن هو موضع الحكم.</div>
    ${rule.examples.map((ex, i) => tajExHTML(ex, i)).join('')}

    <div class="tj-sec">من المتن</div>
    <div class="tj-card">
      <div class="tj-matn">${rule.matn.map(l => esc(l)).join('<br>')}</div>
      <div class="tj-mref">${esc(rule.matnRef)}</div>
      ${rule.matn2 ? `<div class="tj-matn" style="margin-top:8px">${rule.matn2.map(l => esc(l)).join('<br>')}</div><div class="tj-mref">${esc(rule.matn2Ref)}</div>` : ''}
    </div>

    <div class="tj-sec">شرح الشيخ في نفس الحكم</div>
    ${(rule.links || []).map(l => `<a class="tj-link" href="${l.url}" target="_blank" rel="noopener noreferrer">
        <span class="tl-ico"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4h6v6M20 4l-8 8"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg></span>
        <span class="tl-t"><b>${esc(l.who)}</b><span>${esc(l.what)} · ${esc(l.site)}</span></span>
      </a>`).join('')}
    <div class="tj-note">الدروس بتفتح على موقع صاحبها في تاب جديد، مش محمّلة جوه التطبيق.</div>

    <div class="tj-sec">تمرين</div>
    <div id="tjQuiz"></div>

    <div class="tj-src">المصادر: ${d.sources.map(s => `${esc(s.name)} · ${esc(s.author)}`).join(' · ')}.<br>
    أمثلة الآيات من نص المصحف داخل التطبيق. الشرح الصوتي بصوت Charon، وأمثلة التلاوة بصوت الشيخ الحصري.</div>`;
  return head + body;
}
function tajQuizHTML(rule) {
  const box = $('#tjQuiz'); if (!box) return;
  const q = rule.quiz[TJ.quiz.i];
  if (!q) {
    const total = rule.quiz.length;
    box.innerHTML = `<div class="tj-card"><p>خلصت تمرين الباب: ${TJ.quiz.score} من ${total} صح.</p>
      <div class="tj-qbar"><span class="tj-score">${TJ.quiz.score === total ? 'ماشاء الله، الباب تمام.' : 'راجع الحكم وجرب تاني.'}</span>
      <button class="ghost-btn" id="tjAgain" type="button">أعد التمرين</button></div></div>`;
    return;
  }
  const picked = TJ.quiz.picked;
  box.innerHTML = `<div class="tj-card">
    <div class="tj-q">${esc(q.q)}</div>
    ${q.opts.map((o, i) => {
      let cls = 'tj-opt';
      if (picked !== null) {
        if (i === q.a) cls += ' ok';
        else if (i === picked) cls += ' no';
      }
      return `<button class="${cls}" type="button" data-opt="${i}">${esc(o)}</button>`;
    }).join('')}
    ${picked !== null ? `<div class="tj-why">${esc(q.why)}</div>
      <div class="tj-qbar"><span class="tj-score">سؤال ${TJ.quiz.i + 1} من ${rule.quiz.length} · صح ${TJ.quiz.score}</span>
      <button class="ghost-btn" id="tjNext" type="button">${TJ.quiz.i + 1 < rule.quiz.length ? 'السؤال التالي' : 'النتيجة'}</button></div>` : ''}
  </div>`;
}
function tajOpen(chId, ruleId) {
  tajData().then(d => {
    const ch = d.chapters.find(c => c.id === chId);
    const rule = ch && ch.rules.find(r => r.id === ruleId);
    if (!ch || !rule) return;
    TJ.quiz = { i: 0, score: 0, picked: null, done: false };
    TJ.rule = rule;
    $('#tajBody').innerHTML = tajRuleHTML(ch, rule, d);
    tajQuizHTML(rule);
    openSheet('tajSheet');
    const narr = $('#tajNarr'), btn = $('#tajNarrBtn'), fill = $('#tajNarrFill'), time = $('#tajNarrTime');
    if (narr && btn && narr.getAttribute('src')) {
      const setIco = playing => { $('#tajNarrIco').innerHTML = playing ? '<path d="M7 5h4v14H7zM13 5h4v14h-4z"/>' : '<path d="M7 5l11 7-11 7z"/>'; };
      btn.addEventListener('click', () => {
        if (narr.paused) { audio.pause(); const v = $('#tajVid'); if (v) v.pause(); narr.play().catch(() => {}); }
        else narr.pause();
      });
      narr.addEventListener('play', () => setIco(true));
      narr.addEventListener('pause', () => setIco(false));
      narr.addEventListener('timeupdate', () => {
        const pct = narr.duration ? (narr.currentTime / narr.duration) * 100 : 0;
        fill.style.width = pct + '%';
        const t = Math.floor(narr.currentTime || 0);
        time.textContent = `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
      });
    }
    const vid = $('#tajVid');
    if (vid) vid.addEventListener('play', () => { audio.pause(); if (narr) narr.pause(); });
  });
}
const TJ_RECITER = { id: 'ar.husary', name: 'محمود خليل الحصري', br: 128 };
function playEx(i) {
  const rule = TJ.rule, ex = rule && rule.examples && rule.examples[i];
  if (!ex || !ex.audio) return;
  const a0 = ex.audio.start || 0, a1 = ex.audio.end || 0;
  const narr = $('#tajNarr'); if (narr && !narr.paused) narr.pause();
  const vid = $('#tajVid'); if (vid && !vid.paused) vid.pause();
  const go = () => {
    try { audio.currentTime = a0; } catch (err) {}
    audio.play().catch(() => {});
    const stop = () => {
      if (a1 && audio.currentTime >= a1) { audio.pause(); audio.removeEventListener('timeupdate', stop); }
    };
    audio.addEventListener('timeupdate', stop);
  };
  if (audio.src !== ex.audio.src) {
    audio.src = ex.audio.src;
    audio.addEventListener('loadedmetadata', go, { once: true });
    audio.load();
  } else go();
  $('#plName').textContent = TJ_RECITER.name;
}
