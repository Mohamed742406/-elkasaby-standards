/* ============================================================
   SAMPLE LOG — سجل العينات  (ASTM D6913 platform)
   Local archive of every calculated sample (IndexedDB, 1000+ records)
   ============================================================ */
(function () {
'use strict';

const DB_NAME = 'd6913_sample_log', DB_VER = 1, STORE = 'samples';
const LS_KEY = 'd6913_sample_log_v1';
const PAGE_SIZE = 50;

let _db = null, _lsMode = false;
let _cache = [];        /* all records */
let _filtered = [];
let _page = 1;
let _currentId = null;  /* record loaded in the form */
let _selectedId = null; /* row highlighted in the list */
let _sort = 'updated_desc';
let _q = '';

/* ---------- helpers ---------- */
const $ = id => document.getElementById(id);
const val = id => { const e = $(id); return e ? (e.value || '').trim() : ''; };
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const pad = n => String(n).padStart(2, '0');
function stamp(d) { d = d || new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
function stampFull(d) { d = d || new Date(); return stamp(d) + '_' + pad(d.getHours()) + pad(d.getMinutes()); }
function uid() { return 'sm_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7); }
function toast(msg, ok) {
  const t = $('log_toast'); if (!t) { return; }
  t.textContent = msg;
  t.style.display = 'block';
  t.style.background = ok === false ? '#ffebee' : '#e8f5e9';
  t.style.color = ok === false ? '#c62828' : '#1F6B3A';
  clearTimeout(t._t);
  t._t = setTimeout(() => { t.style.display = 'none'; }, 3500);
}

/* ---------- storage: IndexedDB with localStorage fallback ---------- */
function dbOpen() {
  return new Promise(resolve => {
    if (!window.indexedDB) { _lsMode = true; return resolve(null); }
    let req;
    try { req = indexedDB.open(DB_NAME, DB_VER); } catch (e) { _lsMode = true; return resolve(null); }
    req.onupgradeneeded = e => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains(STORE)) {
        const st = db.createObjectStore(STORE, { keyPath: 'id' });
        st.createIndex('updatedAt', 'updatedAt');
      }
    };
    req.onsuccess = e => resolve(e.target.result);
    req.onerror = () => { _lsMode = true; resolve(null); };
  });
}
function lsAll() {
  try { const raw = localStorage.getItem(LS_KEY); return raw ? JSON.parse(raw) : []; }
  catch (e) { return []; }
}
function lsWrite(list) {
  try { localStorage.setItem(LS_KEY, JSON.stringify(list)); return true; }
  catch (e) { toast('مساحة التخزين المحلي امتلأت — صدّر نسخة JSON واحذف عينات قديمة', false); return false; }
}
function dbAll() {
  if (_lsMode || !_db) return Promise.resolve(lsAll());
  return new Promise(resolve => {
    const tx = _db.transaction(STORE, 'readonly').objectStore(STORE).getAll();
    tx.onsuccess = () => resolve(tx.result || []);
    tx.onerror = () => resolve(lsAll());
  });
}
function dbPut(rec) {
  if (_lsMode || !_db) {
    const all = lsAll().filter(r => r.id !== rec.id); all.push(rec); return Promise.resolve(lsWrite(all));
  }
  return new Promise(resolve => {
    const tx = _db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).put(rec);
    tx.oncomplete = () => resolve(true);
    tx.onerror = () => { _lsMode = true; const all = lsAll().filter(r => r.id !== rec.id); all.push(rec); resolve(lsWrite(all)); };
  });
}
function dbPutMany(list) {
  if (_lsMode || !_db) {
    const map = {}; lsAll().forEach(r => { map[r.id] = r; });
    list.forEach(r => { map[r.id] = r; });
    return Promise.resolve(lsWrite(Object.keys(map).map(k => map[k])));
  }
  return new Promise(resolve => {
    const tx = _db.transaction(STORE, 'readwrite');
    const st = tx.objectStore(STORE);
    list.forEach(r => st.put(r));
    tx.oncomplete = () => resolve(true);
    tx.onerror = () => resolve(false);
  });
}
function dbDelete(id) {
  if (_lsMode || !_db) return Promise.resolve(lsWrite(lsAll().filter(r => r.id !== id)));
  return new Promise(resolve => {
    const tx = _db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).delete(id);
    tx.oncomplete = () => resolve(true);
    tx.onerror = () => resolve(false);
  });
}
function dbClear() {
  if (_lsMode || !_db) return Promise.resolve(lsWrite([]));
  return new Promise(resolve => {
    const tx = _db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).clear();
    tx.oncomplete = () => resolve(true);
    tx.onerror = () => resolve(false);
  });
}

/* ---------- capture the form ---------- */
const WEIGHT_IDS = [
  'cp1mm', 'wcp', 'fpmm', 'wfp', 'subs1mm', 'subs1w', 'subs2md_input', 'ss2_washed_md',
  'cp_75', 'cp_63', 'cp_50', 'cp_375', 'cp_25', 'cp_19',
  'ss1_75', 'ss1_63', 'ss1_50', 'ss1_375', 'ss1_25', 'ss1_19', 'ss1_95', 'ss1_475',
  'ss2_95', 'ss2_475', 'ss2_2', 'ss2_0425', 'ss2_015', 'ss2_0075', 'ss2_pan',
  'll', 'pl', 'll_od', 'll_nd',
  's1_cpmm', 's1_wcp', 's1_fpmm', 's1_wfp', 's1_subsmd', 's1_sub_washed',
  's1_cp_75', 's1_cp_63', 's1_cp_50', 's1_cp_375', 's1_cp_25', 's1_cp_19', 's1_cp_95', 's1_cp_sep',
  's1_sub_sep', 's1_sub_95', 's1_sub_475', 's1_sub_2', 's1_sub_0425', 's1_sub_015', 's1_sub_0075', 's1_sub_pan',
  's1_ll', 's1_pl', 's1_ll_od', 's1_ll_nd',
  'ss_total', 'ss_washed', 'ss_pan',
  'ss_r75', 'ss_r63', 'ss_r50', 'ss_r375', 'ss_r25', 'ss_r19', 'ss_r95', 'ss_r475', 'ss_r2', 'ss_r0425', 'ss_r015', 'ss_r0075',
  'ss_ll', 'ss_pl', 'ss_ll_od', 'ss_ll_nd'
];
const CHECK_IDS = ['chkTrim_d', 'chkTrim_s1', 'chkTrim_ss', 'isPeat', 's1_isPeat', 'ss_isPeat'];
const SELECT_IDS = ['sep1', 'sep2', 's1_sep', 'plasticityFlag', 's1_plasticityFlag', 'ss_plasticityFlag'];

function captureInputs() {
  const o = {};
  WEIGHT_IDS.forEach(id => { const e = $(id); if (e) o[id] = e.value; });
  SELECT_IDS.forEach(id => { const e = $(id); if (e) o[id] = e.value; });
  CHECK_IDS.forEach(id => { const e = $(id); if (e) o[id] = !!e.checked; });
  return o;
}
function captureMeta() {
  return {
    client: val('clientName'), project: val('projectName'), site: val('siteLocation'),
    sampleNo: val('sampleNo'), sampleDate: val('sampleDate'), testDate: val('testDate'),
    technician: val('technicianName'), env: val('envConditions'),
    method: val('methodUsed'), sieveType: val('sieveType')
  };
}
function captureCustomSieves() {
  if (typeof _ssCustomSieves === 'undefined' || !_ssCustomSieves) return [];
  return _ssCustomSieves.map(s => {
    const el = $('ss_cust_inp_' + s.key);
    return { mm: s.mm, lbl: s.lbl, key: s.key, val: el ? el.value : '' };
  });
}

/* ---------- read the results off the screen ---------- */
function num(txt) { const m = String(txt || '').replace(/[^\d.\-]/g, ''); const v = parseFloat(m); return isNaN(v) ? null : v; }
function txt(id) { const e = $(id); return e ? (e.textContent || '').trim() : ''; }
function classBox(id) {
  const box = $(id); if (!box) return { sym: '', name: '' };
  const b = box.querySelector('.class-badge'), n = box.querySelector('.class-name');
  if (b) return { sym: (b.textContent || '').trim(), name: n ? (n.textContent || '').trim() : '' };
  return { sym: (box.textContent || '').trim().slice(0, 40), name: '' };
}
function scrapeRows(mode) {
  const rows = [];
  if (mode === 'double' || mode === 'single') {
    const bodyId = mode === 'double' ? 'summaryBody' : 's1_summaryBody';
    document.querySelectorAll('#' + bodyId + ' tr').forEach(tr => {
      const c = tr.cells; if (!c || c.length < 4) return;
      rows.push({
        lbl: (c[0].innerText || '').split('\n')[0].trim(),
        mm: (c[1].innerText || '').trim(),
        cmr: (c[2].innerText || '').trim(),
        pass: (c[3].innerText || '').trim()
      });
    });
    return rows;
  }
  document.querySelectorAll('#ss_tbody tr').forEach(tr => {
    const c = tr.cells; if (!c || c.length < 5) return;
    const inp = c[2].querySelector('input');
    rows.push({
      lbl: (c[0].innerText || '').split('\n')[0].trim(),
      mm: (c[1].innerText || '').trim(),
      cmr: inp ? inp.value : (c[2].innerText || '').trim(),
      pass: (c[4].innerText || '').trim()
    });
  });
  return rows;
}
function passAt(rows, mm) {
  const r = rows.find(x => Math.abs(parseFloat(x.mm) - mm) < 0.0001);
  if (!r) return null;
  return num(r.pass);
}
function extractResults(mode) {
  const rows = scrapeRows(mode);
  const res = { mode: mode, rows: rows };
  if (mode === 'double') {
    res.smd = txt('smd_disp'); res.cp1md = txt('cp1md_disp'); res.fpmd = txt('fpmd_disp'); res.subs1md = txt('subs1md_disp');
    res.cscf1 = txt('cscf1_val'); res.cscf2 = txt('cscf2_val'); res.cffp2 = txt('cffp2_val');
    res.washLoss = txt('wash_loss_disp'); res.washLossPct = txt('wash_loss_pct');
    res.d10 = txt('d10_val'); res.d30 = txt('d30_val'); res.d60 = txt('d60_val');
    res.cu = txt('cu_val'); res.cc = txt('cc_val'); res.grad = txt('cucc_check');
    res.uscs = classBox('classResultBox'); res.aashto = classBox('aashtoResultBox');
  } else if (mode === 'single') {
    res.smd = txt('s1_smd_disp'); res.cpmd = txt('s1_cpmd_disp'); res.fpmd = txt('s1_fpmd_disp');
    res.cscf1 = txt('s1_cscf_val'); res.washLoss = txt('s1_wash_loss_disp'); res.washLossPct = txt('s1_wash_loss_pct');
    res.d10 = txt('s1_d10_val'); res.d30 = txt('s1_d30_val'); res.d60 = txt('s1_d60_val');
    res.cu = txt('s1_cu_val'); res.cc = txt('s1_cc_val'); res.grad = txt('s1_cucc_check');
    res.uscs = classBox('s1_classResultBox'); res.aashto = classBox('s1_aashtoResultBox');
  } else {
    res.smd = val('ss_total'); res.washed = val('ss_washed');
    res.d10 = txt('ss_d10'); res.d30 = txt('ss_d30'); res.d60 = txt('ss_d60');
    res.cu = txt('ss_cu'); res.cc = txt('ss_cc'); res.grad = txt('ss_gradcheck');
    const box = $('ss_classBox');
    const badge = box ? box.querySelector('span[style*="font-weight:900"]') : null;
    const nm = box ? box.querySelector('div[style*="font-weight:700"]') : null;
    res.uscs = { sym: badge ? (badge.textContent || '').trim() : '', name: nm ? (nm.textContent || '').trim() : '' };
    const a = box ? (box.innerText || '').match(/AASHTO:\s*([^\n]+)/) : null;
    res.aashto = { sym: a ? a[1].trim() : '', name: '' };
  }
  const p475 = passAt(rows, 4.75), p0075 = passAt(rows, 0.075);
  res.gravel = (p475 != null) ? +(100 - p475).toFixed(1) : null;
  res.sand = (p475 != null && p0075 != null) ? +(p475 - p0075).toFixed(1) : null;
  res.fines = (p0075 != null) ? +p0075.toFixed(1) : null;
  return res;
}
/* ---------- records ---------- */
function nextCode() {
  let max = 0;
  _cache.forEach(r => {
    const c = (r.code || (r.meta && r.meta.sampleNo) || '');
    const m = /^S-?(\d+)$/i.exec(c.trim());
    if (m) max = Math.max(max, parseInt(m[1], 10));
  });
  return 'S-' + String(max + 1).padStart(2, '0');
}
function sortCache() {
  const cmp = {
    updated_desc: (a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''),
    updated_asc: (a, b) => (a.updatedAt || '').localeCompare(b.updatedAt || ''),
    code_asc: (a, b) => String(a.code || '').localeCompare(String(b.code || ''), 'en', { numeric: true }),
    code_desc: (a, b) => String(b.code || '').localeCompare(String(a.code || ''), 'en', { numeric: true }),
    client_asc: (a, b) => String((a.meta || {}).client || '').localeCompare(String((b.meta || {}).client || ''), 'ar'),
    date_desc: (a, b) => String((b.meta || {}).testDate || '').localeCompare(String((a.meta || {}).testDate || ''))
  }[ _sort ] || ((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
  _cache.sort(cmp);
}
function haystack(r) {
  if (r._s) return r._s;
  const m = r.meta || {};
  r._s = [r.code, m.sampleNo, m.client, m.project, m.site, m.technician, m.testDate, m.sampleDate, m.method,
    (r.results || {}).uscs ? ((r.results.uscs.sym || '') + ' ' + (r.results.uscs.name || '')) : '',
    (r.results || {}).aashto ? (r.results.aashto.sym || '') : ''].join(' ').toLowerCase();
  return r._s;
}

/* ---------- save the sample shown on screen ---------- */
async function log_save(mode) {
  const rows = scrapeRows(mode);
  const hasData = rows.some(r => r.cmr && r.cmr !== '—' && r.cmr !== '0');
  if (!hasData) { alert('احسب النتائج الأول (زر «احسب النتائج») وبعدين احفظ العينة في السجل.'); return; }
  const meta = captureMeta();
  let code = (meta.sampleNo || '').trim();
  if (!code) { code = nextCode(); const el = $('sampleNo'); if (el) el.value = code; meta.sampleNo = code; }
  const now = new Date().toISOString();
  const payload = {
    code: code, mode: mode, meta: meta,
    inputs: captureInputs(), customSieves: captureCustomSieves(),
    results: extractResults(mode), updatedAt: now
  };
  let rec = _currentId ? _cache.find(r => r.id === _currentId) : null;
  let updating = !!rec;
  /* the code changed while a saved sample is open → this is a NEW sample, never a silent overwrite */
  if (rec && (rec.code || '') !== code) {
    if (confirm('كود العينة اتغير من "' + (rec.code || '') + '" إلى "' + code + '".\n\nموافق = تحفظ كعينة جديدة في السجل.\nإلغاء = تعدّل العينة المفتوحة وتخلي كودها "' + code + '".')) {
      rec = null; updating = false;
    }
  }
  if (!rec) {
    if (_cache.some(r => (r.code || '') === code) &&
        !confirm('كود العينة "' + code + '" موجود بالفعل في السجل.\nتحفظ نسخة جديدة بنفس الكود؟')) return;
    rec = { id: uid(), createdAt: now };
  }
  Object.assign(rec, payload);
  await dbPut(rec);
  _currentId = rec.id;
  const i = _cache.findIndex(r => r.id === rec.id);
  if (i === -1) _cache.push(rec); else _cache[i] = rec;
  sortCache(); refreshChip(); log_render();
  toast((updating ? '✅ تم تحديث العينة ' : '✅ تم حفظ العينة ') + code + ' في السجل', true);
}

/* ---------- custom sieves (simple sieve tab) ---------- */
function clearCustomSieves() {
  if (typeof _ssCustomSieves === 'undefined' || !_ssCustomSieves) return;
  [..._ssCustomSieves].forEach(s => {
    const row = $(s.rowId); if (row) row.remove();
    const k = SS_SIEVES.findIndex(x => x.id === s.inputId); if (k !== -1) SS_SIEVES.splice(k, 1);
    const opt = $('ss_del_select') ? $('ss_del_select').querySelector('option[value="' + s.key + '"]') : null;
    if (opt) opt.remove();
  });
  _ssCustomSieves.length = 0;
}
function addCustomSieve(mm, lbl, key) {
  const sel = $('ss_add_select'); if (!sel) return;
  let opt = sel.querySelector('option[value="' + mm + '|' + lbl + '|' + key + '"]');
  if (!opt) {
    opt = document.createElement('option');
    opt.value = mm + '|' + lbl + '|' + key;
    opt.textContent = lbl + ' — ' + mm + ' mm';
    sel.appendChild(opt);
  }
  sel.value = opt.value;
  if (typeof ss_addSieve === 'function') ss_addSieve();
}

/* ---------- load a record into the form ---------- */
const META_MAP = { client: 'clientName', project: 'projectName', site: 'siteLocation', sampleNo: 'sampleNo',
  sampleDate: 'sampleDate', testDate: 'testDate', technician: 'technicianName', env: 'envConditions',
  method: 'methodUsed', sieveType: 'sieveType' };

function applyRecord(rec) {
  if (!rec) return;
  const m = rec.meta || {};
  Object.keys(META_MAP).forEach(k => { const el = $(META_MAP[k]); if (el) el.value = m[k] || ''; });
  /* custom sieves must exist before their inputs can be filled */
  clearCustomSieves();
  (rec.customSieves || []).forEach(s => addCustomSieve(s.mm, s.lbl, s.key));
  const inp = rec.inputs || {};
  Object.keys(inp).forEach(id => {
    const el = $(id); if (!el) return;
    if (el.type === 'checkbox') el.checked = !!inp[id]; else el.value = inp[id];
  });
  (rec.customSieves || []).forEach(s => {
    const el = $('ss_cust_inp_' + s.key); if (el) el.value = (s.val == null ? '' : s.val);
  });
  const mode = rec.mode || 'double';
  try {
    if (mode === 'double') { if (typeof d2_onSepChange === 'function') d2_onSepChange(); calculate(); }
    else if (mode === 'single') { if (typeof s1_onSepChange === 'function') s1_onSepChange(); s1_calculate(); }
    else { ss_calculate(); }
  } catch (e) { console.error(e); }
  try { syncReport(); updateReportTable(); } catch (e) {}
  _currentId = rec.id;
  _selectedId = rec.id;
  switchMainTab(mode === 'double' ? 'test' : mode === 'single' ? 'single' : 'simp');
  refreshChip(); log_render();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

/* ---------- new sample from a template ---------- */
function newFromRecord(src, keepCode) {
  const base = src || _cache[0] || null;
  if (!base) { alert('لسه مفيش عينة محفوظة. املا بيانات المشروع والأوزان واحفظ أول عينة.'); return; }
  const mode = base.mode || 'double';
  /* start from a clean sheet so no stale numbers from the previous sample stay on screen */
  try {
    if (mode === 'double' && typeof resetForm === 'function') resetForm();
    else if (mode === 'single' && typeof s1_resetForm === 'function') s1_resetForm();
    else if (typeof ss_reset === 'function') ss_reset();
  } catch (e) { console.error(e); }
  clearCustomSieves();
  ['wcp', 'wfp', 'subs1w', 's1_wcp', 's1_wfp', 'll', 'pl', 'll_od', 'll_nd', 's1_ll', 's1_pl', 's1_ll_od', 's1_ll_nd', 'ss_ll', 'ss_pl', 'ss_ll_od', 'ss_ll_nd'].forEach(id => { const el = $(id); if (el) el.value = ''; });
  const meta = Object.assign({}, base.meta || {});
  meta.sampleNo = keepCode ? (base.code || '') : nextCode();
  meta.testDate = stamp();
  Object.keys(META_MAP).forEach(k => { const el = $(META_MAP[k]); if (el) el.value = meta[k] || ''; });
  /* keep the project + sieve set-up, leave every weight empty */
  const inp = base.inputs || {};
  ['sep1', 'sep2', 's1_sep', 'chkTrim_d', 'chkTrim_s1', 'chkTrim_ss'].forEach(id => {
    const el = $(id); if (!el || inp[id] === undefined) return;
    if (el.type === 'checkbox') el.checked = !!inp[id]; else el.value = inp[id];
  });
  (base.customSieves || []).forEach(s => addCustomSieve(s.mm, s.lbl, s.key));
  try {
    if (mode === 'double' && typeof d2_onSepChange === 'function') d2_onSepChange();
    if (mode === 'single' && typeof s1_onSepChange === 'function') s1_onSepChange();
  } catch (e) {}
  _currentId = null;
  switchMainTab(mode === 'double' ? 'test' : mode === 'single' ? 'single' : 'simp');
  refreshChip(); log_render();
  window.scrollTo({ top: 0, behavior: 'smooth' });
  toast('🆕 عينة جديدة ' + meta.sampleNo + ' — بيانات المشروع والمناخل من العينة ' + (base.code || '') + '، أدخل الأوزان بس', true);
}

/* ---------- delete ---------- */
async function log_delete(id) {
  const r = _cache.find(x => x.id === id); if (!r) return;
  if (!confirm('حذف العينة "' + (r.code || '') + '" نهائياً من السجل؟')) return;
  await dbDelete(id);
  _cache = _cache.filter(x => x.id !== id);
  if (_currentId === id) _currentId = null;
  if (_selectedId === id) _selectedId = null;
  refreshChip(); log_render();
  toast('🗑️ تم حذف العينة ' + (r.code || ''), true);
}

/* ---------- list rendering ---------- */
function filteredList() {
  const q = _q.trim().toLowerCase();
  _filtered = q ? _cache.filter(r => haystack(r).indexOf(q) !== -1) : _cache.slice();
  return _filtered;
}
function modeLabel(m) { return m === 'single' ? 'فصل واحد' : m === 'simple' ? 'نخل مفرد' : 'فصلين'; }
function log_render() {
  const body = $('log_tbody'); if (!body) return;
  const list = filteredList();
  const pages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
  if (_page > pages) _page = pages;
  const start = (_page - 1) * PAGE_SIZE;
  const slice = list.slice(start, start + PAGE_SIZE);
  if (!list.length) {
    body.innerHTML = '<tr><td colspan="8" style="text-align:center;color:#888;padding:26px">' +
      (_cache.length ? 'مفيش عينة مطابقة للبحث' : 'السجل فاضي — احفظ أول عينة من تبويب الاختبار') + '</td></tr>';
  } else {
    body.innerHTML = slice.map(r => {
      const m = r.meta || {}, res = r.results || {};
      const p200 = (res.fines != null) ? res.fines + '%' : '—';
      const uscs = res.uscs && res.uscs.sym ? res.uscs.sym : '—';
      const sel = (r.id === _selectedId) ? ' class="log-row-sel"' : '';
      return '<tr data-id="' + r.id + '"' + sel + '>' +
        '<td data-l="كود العينة"><b>' + esc(r.code || '—') + '</b></td>' +
        '<td data-l="التاريخ">' + esc(m.testDate || (r.createdAt || '').slice(0, 10)) + '</td>' +
        '<td data-l="العميل / المشروع" class="log-cell-wide">' + esc(m.client || '—') + (m.project ? '<div style="font-size:10px;color:#777">' + esc(m.project) + '</div>' : '') + '</td>' +
        '<td data-l="النوع">' + modeLabel(r.mode) + '</td>' +
        '<td data-l="S,Md"><span dir="ltr">' + esc(res.smd || '—') + '</span></td>' +
        '<td data-l="مار No.200"><span dir="ltr">' + p200 + '</span></td>' +
        '<td data-l="التصنيف">' + esc(uscs) + '</td>' +
        '<td data-l="إجراءات" class="log-actions">' +
          '<button class="log-btn" title="معاينة" onclick="SampleLog.preview(\'' + r.id + '\')">👁</button>' +
          '<button class="log-btn" title="فتح وتعديل" onclick="SampleLog.open(\'' + r.id + '\')">✏️</button>' +
          '<button class="log-btn" title="تكرار كعينة جديدة" onclick="SampleLog.duplicate(\'' + r.id + '\')">⧉</button>' +
          '<button class="log-btn log-btn-del" title="حذف" onclick="SampleLog.remove(\'' + r.id + '\')">🗑</button>' +
        '</td></tr>';
    }).join('');
  }
  const cnt = $('log_count');
  if (cnt) cnt.textContent = (q0() ? 'نتائج البحث: ' + list.length + ' من ' : '') + _cache.length + ' عينة';
  const pg = $('log_pager_info');
  if (pg) pg.textContent = 'صفحة ' + _page + ' من ' + pages;
  const prev = $('log_prev'), next = $('log_next');
  if (prev) prev.disabled = _page <= 1;
  if (next) next.disabled = _page >= pages;
  const sel = $('log_sel_info');
  if (sel) {
    const r = _cache.find(x => x.id === _selectedId);
    sel.textContent = r ? ('المحددة: ' + (r.code || '')) : 'مفيش عينة محددة';
  }
}
function q0() { return _q.trim() !== ''; }
function refreshChip() {
  const r = _cache.find(x => x.id === _currentId);
  document.querySelectorAll('.log-chip').forEach(el => {
    if (r) { el.innerHTML = '📌 العينة الحالية: <b>' + esc(r.code || '') + '</b> — الحفظ هيحدّثها'; el.classList.add('log-chip-on'); }
    else { el.innerHTML = '🆕 عينة جديدة — الحفظ هيضيفها للسجل'; el.classList.remove('log-chip-on'); }
  });
}
/* ---------- preview ---------- */
function preview(id) {
  const r = _cache.find(x => x.id === id); if (!r) return;
  const m = r.meta || {}, res = r.results || {};
  const rows = (res.rows || []).map(x => '<tr><td>' + esc(x.lbl) + '</td><td>' + esc(x.mm) + '</td><td>' + esc(x.cmr) + '</td><td><b>' + esc(x.pass) + '</b></td></tr>').join('');
  const uscs = res.uscs || {}, aashto = res.aashto || {};
  const kv = (k, v) => '<tr><th>' + k + '</th><td dir="ltr" style="text-align:right">' + esc(v || '—') + '</td></tr>';
  const html =
    '<div class="lp-grid">' +
      '<table class="lp-kv">' + kv('كود العينة', r.code) + kv('نوع الاختبار', modeLabel(r.mode)) +
        kv('العميل', m.client) + kv('المشروع', m.project) + kv('الموقع', m.site) +
        kv('تاريخ الاختبار', m.testDate) + kv('تاريخ الاستلام', m.sampleDate) +
        kv('الفني', m.technician) + kv('الظروف', m.env) + '</table>' +
      '<table class="lp-kv">' +
        kv('S,Md', res.smd) + kv('1stCSCF', res.cscf1) + kv('2ndCSCF', res.cscf2) +
        kv('D10 (mm)', res.d10) + kv('D30 (mm)', res.d30) + kv('D60 (mm)', res.d60) +
        kv('Cu', res.cu) + kv('Cc', res.cc) + kv('التدرج', res.grad) + '</table>' +
    '</div>' +
    '<div class="lp-badges">' +
      '<span class="lp-badge uscs">USCS: ' + esc(uscs.sym || '—') + (uscs.name ? ' — ' + esc(uscs.name) : '') + '</span>' +
      '<span class="lp-badge aashto">AASHTO: ' + esc(aashto.sym || '—') + (aashto.name ? ' — ' + esc(aashto.name) : '') + '</span>' +
      '<span class="lp-badge frac">Gravel ' + (res.gravel == null ? '—' : res.gravel + '%') + ' | Sand ' + (res.sand == null ? '—' : res.sand + '%') + ' | Fines ' + (res.fines == null ? '—' : res.fines + '%') + '</span>' +
    '</div>' +
    '<div style="max-height:38vh;overflow:auto;border:1px solid #ddd;border-radius:6px">' +
      '<table class="lp-grad"><thead><tr><th>المنخل</th><th>المقاس (mm)</th><th>CMR (جم)</th><th>% مار</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
    '<div class="lp-foot">محفوظة: ' + esc((r.createdAt || '').slice(0, 16).replace('T', ' ')) + ' — آخر تحديث: ' + esc((r.updatedAt || '').slice(0, 16).replace('T', ' ')) + '</div>';
  $('log_preview_title').textContent = '👁 العينة ' + (r.code || '');
  $('log_preview_body').innerHTML = html;
  $('log_preview_actions').innerHTML =
    '<button class="log-primary" onclick="SampleLog.open(\'' + r.id + '\');SampleLog.closePreview()">✏️ فتح وتعديل</button>' +
    '<button class="log-secondary" onclick="SampleLog.duplicate(\'' + r.id + '\');SampleLog.closePreview()">⧉ تكرار كعينة جديدة</button>' +
    '<button class="log-secondary" onclick="SampleLog.closePreview()">إغلاق</button>';
  $('log_preview').style.display = 'flex';
}
function closePreview() { const m = $('log_preview'); if (m) m.style.display = 'none'; }

/* ---------- export ---------- */
function download(blob, name) {
  const url = URL.createObjectURL(blob), a = document.createElement('a');
  a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
function plain(rec) {
  const o = {};
  Object.keys(rec).forEach(k => { if (k !== '_s') o[k] = rec[k]; });
  return o;
}
function exportJSON() {
  if (!_cache.length) { alert('السجل فاضي — مفيش حاجة تتصدّر'); return; }
  const data = { app: 'ASTM D6913 — Sample Log', version: 1, exportedAt: new Date().toISOString(), count: _cache.length, samples: _cache.map(plain) };
  download(new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' }), 'D6913_SampleLog_' + stampFull() + '.json');
  toast('💾 تم تصدير ' + _cache.length + ' عينة (JSON)', true);
}
function summaryRow(r) {
  const m = r.meta || {}, res = r.results || {};
  return {
    code: r.code || '', mode: modeLabel(r.mode), client: m.client || '', project: m.project || '',
    site: m.site || '', sampleDate: m.sampleDate || '', testDate: m.testDate || '',
    technician: m.technician || '', smd: res.smd || '', d10: res.d10 || '', d30: res.d30 || '',
    d60: res.d60 || '', cu: res.cu || '', cc: res.cc || '',
    gravel: res.gravel == null ? '' : res.gravel, sand: res.sand == null ? '' : res.sand,
    fines: res.fines == null ? '' : res.fines,
    uscs: (res.uscs || {}).sym || '', aashto: (res.aashto || {}).sym || ''
  };
}
async function exportExcel() {
  if (!_cache.length) { alert('السجل فاضي — مفيش حاجة تتصدّر'); return; }
  if (typeof ExcelJS === 'undefined') { exportCSV(); return; }
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('سجل العينات', { views: [{ rightToLeft: true }] });
  ws.columns = [
    { header: 'كود العينة', key: 'code', width: 14 }, { header: 'النوع', key: 'mode', width: 12 },
    { header: 'العميل', key: 'client', width: 20 }, { header: 'المشروع', key: 'project', width: 20 },
    { header: 'الموقع', key: 'site', width: 16 }, { header: 'تاريخ الاستلام', key: 'sampleDate', width: 14 },
    { header: 'تاريخ الاختبار', key: 'testDate', width: 14 }, { header: 'الفني', key: 'technician', width: 16 },
    { header: 'S,Md (g)', key: 'smd', width: 13 }, { header: 'D10', key: 'd10', width: 9 },
    { header: 'D30', key: 'd30', width: 9 }, { header: 'D60', key: 'd60', width: 9 },
    { header: 'Cu', key: 'cu', width: 9 }, { header: 'Cc', key: 'cc', width: 9 },
    { header: 'Gravel %', key: 'gravel', width: 10 }, { header: 'Sand %', key: 'sand', width: 10 },
    { header: 'Fines %', key: 'fines', width: 10 }, { header: 'USCS', key: 'uscs', width: 10 },
    { header: 'AASHTO', key: 'aashto', width: 10 }
  ];
  ws.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
  ws.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF5B2D8E' } };
  _cache.forEach(r => ws.addRow(summaryRow(r)));

  const gs = wb.addWorksheet('التدرج', { views: [{ rightToLeft: true }] });
  gs.columns = [
    { header: 'كود العينة', key: 'code', width: 14 }, { header: 'المنخل', key: 'lbl', width: 14 },
    { header: 'المقاس (mm)', key: 'mm', width: 12 }, { header: 'CMR (g)', key: 'cmr', width: 12 },
    { header: '% مار', key: 'pass', width: 10 }
  ];
  gs.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
  gs.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1F6B3A' } };
  _cache.forEach(r => (r.results && r.results.rows ? r.results.rows : []).forEach(x => {
    gs.addRow({ code: r.code || '', lbl: x.lbl || '', mm: x.mm || '', cmr: x.cmr || '', pass: x.pass || '' });
  }));

  const buf = await wb.xlsx.writeBuffer();
  download(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), 'D6913_SampleLog_' + stampFull() + '.xlsx');
  toast('📊 تم تصدير ' + _cache.length + ' عينة (Excel)', true);
}
function exportCSV() {
  if (!_cache.length) { alert('السجل فاضي — مفيش حاجة تتصدّر'); return; }
  const cols = ['code', 'mode', 'client', 'project', 'site', 'sampleDate', 'testDate', 'technician', 'smd', 'd10', 'd30', 'd60', 'cu', 'cc', 'gravel', 'sand', 'fines', 'uscs', 'aashto'];
  const head = ['كود العينة', 'النوع', 'العميل', 'المشروع', 'الموقع', 'تاريخ الاستلام', 'تاريخ الاختبار', 'الفني', 'S,Md (g)', 'D10', 'D30', 'D60', 'Cu', 'Cc', 'Gravel %', 'Sand %', 'Fines %', 'USCS', 'AASHTO'];
  const cell = v => { const s = String(v == null ? '' : v); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  const lines = [head.map(cell).join(',')];
  _cache.forEach(r => { const o = summaryRow(r); lines.push(cols.map(c => cell(o[c])).join(',')); });
  download(new Blob(['\ufeff' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' }), 'D6913_SampleLog_' + stampFull() + '.csv');
  toast('📄 تم تصدير ' + _cache.length + ' عينة (CSV)', true);
}

/* ---------- import ---------- */
let _pendingImport = null;
function importFile(ev) {
  const f = ev.target.files && ev.target.files[0]; if (!f) return;
  const rd = new FileReader();
  rd.onload = e => {
    try {
      const d = JSON.parse(e.target.result);
      const list = Array.isArray(d) ? d : (d.samples || []);
      if (!Array.isArray(list) || !list.length) throw new Error('الملف مفيهوش عينات');
      _pendingImport = list.map(r => Object.assign({}, r, { id: r.id || uid() }));
      const info = $('log_import_info');
      if (info) info.textContent = 'الملف فيه ' + _pendingImport.length + ' عينة، والسجل الحالي فيه ' + _cache.length + ' عينة.';
      $('log_import').style.display = 'flex';
    } catch (err) { alert('ملف غير صالح: ' + err.message); }
    ev.target.value = '';
  };
  rd.readAsText(f);
}
async function importMerge() {
  if (!_pendingImport) return;
  await dbPutMany(_pendingImport);
  const map = {}; _cache.forEach(r => { map[r.id] = r; });
  _pendingImport.forEach(r => { map[r.id] = r; });
  _cache = Object.keys(map).map(k => map[k]);
  _pendingImport = null; $('log_import').style.display = 'none';
  sortCache(); log_render(); refreshChip();
  toast('✅ تم دمج ' + _cache.length + ' عينة في السجل', true);
}
async function importReplace() {
  if (!_pendingImport) return;
  if (!confirm('استبدال كل السجل الحالي (' + _cache.length + ' عينة) بالملف المستورد؟')) return;
  await dbClear(); await dbPutMany(_pendingImport);
  _cache = _pendingImport.slice(); _pendingImport = null;
  _currentId = null; _selectedId = null;
  $('log_import').style.display = 'none';
  sortCache(); log_render(); refreshChip();
  toast('✅ تم استبدال السجل بـ ' + _cache.length + ' عينة', true);
}

/* ---------- init ---------- */
async function init() {
  /* make the combined-results tables fit a phone (no sideways scroll) */
  ['summaryBody', 's1_summaryBody'].forEach(id => {
    const tb = $(id); const t = tb && tb.closest ? tb.closest('table') : null;
    if (t) t.classList.add('res-table');
  });
  _db = await dbOpen();
  const _t0 = performance.now();
  _cache = await dbAll();
  window._logLoadMs = +(performance.now() - _t0).toFixed(0);
  _cache.forEach(r => { delete r._s; });
  sortCache(); log_render(); refreshChip();
  const s = $('log_search');
  if (s) {
    let t = null;
    s.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => { _q = s.value; _page = 1; log_render(); }, 120); });
  }
  const so = $('log_sort');
  if (so) so.addEventListener('change', () => { _sort = so.value; sortCache(); _page = 1; log_render(); });
  const fi = $('log_import_file');
  if (fi) fi.addEventListener('change', importFile);
}

window.SampleLog = {
  save: log_save,
  open: id => { const r = _cache.find(x => x.id === id); if (r) applyRecord(r); },
  duplicate: id => { const r = _cache.find(x => x.id === id); if (r) newFromRecord(r, false); },
  remove: log_delete,
  preview: preview,
  closePreview: closePreview,
  newSample: () => newFromRecord(_cache.find(x => x.id === _selectedId) || _cache[0], false),
  newEmpty: () => {
    _currentId = null;
    const el = $('sampleNo'); if (el) el.value = nextCode();
    refreshChip(); toast('🆕 عينة جديدة — املأ بيانات المشروع والأوزان', true);
  },
  select: id => { _selectedId = id; log_render(); },
  page: n => { _page = n; log_render(); },
  prev: () => { _page = Math.max(1, _page - 1); log_render(); },
  next: () => { _page = _page + 1; log_render(); },
  exportJSON, exportExcel, exportCSV,
  importMerge, importReplace,
  cancelImport: () => { _pendingImport = null; $('log_import').style.display = 'none'; },
  render: log_render,
  _cache: () => _cache,
  _bulk: async (n) => {           /* used by the speed test only */
    const now = Date.now(); const list = [];    for (let i = 0; i < n; i++) list.push({ id: uid() + '_' + i, code: 'S-' + String(i + 1).padStart(4, '0'), mode: 'double', meta: { client: 'Demo Client ' + (i % 40), project: 'Demo Project ' + (i % 17), site: 'Jeddah', sampleNo: 'S-' + (i + 1), testDate: '2026-12-' + String((i % 28) + 1).padStart(2, '0'), technician: 'Tech ' + (i % 5), method: 'ASTM D6913-17', sieveType: 'Composite' }, inputs: {}, customSieves: [], results: { smd: (4000 + i) + ' g', d10: '0.15', d30: '1.1', d60: '6.5', cu: '41.6', cc: '1.2', rows: [{ lbl: 'No.4', mm: '4.75', cmr: '5013.9', pass: '50%' }, { lbl: 'No.200', mm: '0.075', cmr: '9487.2', pass: '6%' }], uscs: { sym: 'GW-GC', name: 'Well-graded gravel' }, aashto: { sym: 'A-2-6', name: 'Clayey Gravel' }, gravel: 50, sand: 44, fines: 6 }, createdAt: new Date(now - 86400000 - i * 60000).toISOString(), updatedAt: new Date(now - 86400000 - i * 60000).toISOString() });
    await dbPutMany(list);
    const map = {}; _cache.forEach(r => { map[r.id] = r; });
    list.forEach(r => { map[r.id] = r; });
    _cache = Object.keys(map).map(k => map[k]);
    sortCache();
    return list.length;
  }
};

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
})();
