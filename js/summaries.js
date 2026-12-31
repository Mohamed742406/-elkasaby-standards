/* قسم الملخصات العربية */
function summariesList() {
    return files.filter(function(f){ return SUMMARY_IDS[stableId(f.code)]; });
}

function renderSummariesSection() {
    var sec = document.getElementById('summariesSection');
    if (!sec) return;
    var list = summariesList();
    if (!list.length) { sec.style.display = 'none'; return; }
    sec.style.display = '';
    var n = list.length;
    var label = n === 1 ? 'ملخص واحد' : (n === 2 ? 'ملخصان' : (n <= 10 ? n + ' ملخصات' : n + ' ملخص'));
    setEl('sumCount', label);
    document.getElementById('sumList').innerHTML = list.map(function(f){
        var id = stableId(f.code);
        var safeCode = f.code.replace(/'/g, "\\'");
        return '<div class="sum-row">'
            + '<div class="sum-row-main"><span class="code-chip" dir="ltr" style="background:#eff6ff;color:#1E3A8A;padding:.2rem .6rem;border-radius:.5rem;font-weight:700;font-family:monospace;font-size:.78rem;border:1px solid #bfdbfe;">' + chipText(f.code) + '</span>'
            + '<span class="sum-row-title">' + iso(f.title) + '</span></div>'
            + '<div class="sum-row-side">'
            + '<a class="sum-row-btn" href="' + summaryHref(id) + '" target="_blank" rel="noopener">📄 الملخص العربي (PDF)</a>'
            + '<a class="sum-row-link" href="#" onclick="openDetailByCode(\'' + safeCode + '\');return false;">المواصفة</a>'
            + '</div></div>';
    }).join('');
}

function toggleSummaries(force) {
    var list = document.getElementById('sumList');
    var btn  = document.getElementById('sumToggle');
    if (!list || !btn) return;
    var open = (typeof force === 'boolean') ? force : list.hasAttribute('hidden');
    if (open) { list.removeAttribute('hidden'); } else { list.setAttribute('hidden', ''); }
    btn.classList.toggle('open', open);
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    setEl('sumToggleLabel', open ? 'اخفي الملخصات' : 'اعرض الملخصات');
}

function goToSummaries() {
    var sec = document.getElementById('summariesSection');
    if (sec && sec.style.display !== 'none') {
        toggleSummaries(true);
        sec.scrollIntoView({behavior:'smooth', block:'center'});
    } else {
        showToast('لسه مفيش ملخصات مرفوعة');
    }
}

function summarySlot(code) {
  var id = stableId(code);
  if (!id || !SUMMARY_IDS[id]) return '';
  return '<div class="sum-slot">' + summaryAnchor(id) + '</div>';
}

/* بنك الأسئلة على الكارت — نفس شكل زرار الملخص العربي */
function quizSlot(code) {
  if (typeof QUIZ_MAP === 'undefined' || !QUIZ_MAP[code]) return '';
  var q = QUIZ_MAP[code];
  if (!q || !q[0]) return '';
  return '<div class="sum-slot">'
    + '<a class="sum-btn" href="quiz/' + q[0] + '.html" '
    + 'onclick="event.stopPropagation()">'
    + '\ud83d\udcdd بنك الأسئلة (اختبر نفسك)</a></div>';
}
