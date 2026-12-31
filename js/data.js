/* بيانات المواصفات: بتتحمّل من data/specs.json وبيتبنى منها كل الجداول */
var files = [];

var NS = 'elkasaby-v6';

var RELATED = {};

function getRelated(code) {
    return (RELATED[code] || []).filter(function(c){
        return files.some(function(f){ return f.code===c; });
    }).slice(0,3);
}



var TOPIC_ICONS = {خرسانة:'🏗️', تربة:'🌍', أسفلت:'🛣️', مواسير:'🔧', طلاءات:'🎨', ركام:'🪨', أسمنت:'🏭', إضافات:'🧪'};
 

/* ── Editions & status (verified against the official source only) ──── */

/* edition: the year-bearing designation to show next to the code.
   status: active | superseded | withdrawn | unknown
   src: the official page the value was read from. */

var EDITIONS = {};

var FILE_EDITIONS = {};

var STATUS_LABEL = {active:'سارية', superseded:'فيه أحدث إصدار', withdrawn:'مسحوبة', reapproved:'معاد اعتمادها', unstated:'الحالة غير معلنة', unknown:'غير متأكد'};

var STATUS_CLASS = {active:'st-active', superseded:'st-superseded', withdrawn:'st-withdrawn', reapproved:'st-reapproved', unstated:'st-unstated', unknown:'st-unknown'};

function editionOf(code) {
  var e = EDITIONS[code];
  if (!e) return {edition:'', designation:'', status:'unknown', note:'', label:'غير متأكد', cls:'st-unknown'};
  return {edition:e.edition||'', designation:e.designation||'', status:e.status, note:e.note||'',
          label:e.label || STATUS_LABEL[e.status] || 'غير متأكد', cls:STATUS_CLASS[e.status]||'st-unknown'};
}

/* ── ملخصات عربية (PDF) ─────────────────────────────────────────
   الاصطلاح: summaries/<stableId(code)>.pdf
   الزرار بيظهر بس للـids اللي ملفها مرفوع فعلًا (خريطة صريحة، بتتحدث مع كل دفعة). */

function stableId(code) {
  if (typeof code !== 'string') return '';
  return code.toLowerCase()
    .replace(/ε\d*/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-\d{2}[a-z]?$/, '');
}

var SUMMARY_IDS = {};

var VERIFIED_IDS = {};

var SUMMARY_FILE = {};

function summaryHref(id) {
  return 'summaries/' + (SUMMARY_FILE[id] || id) + '.pdf';
}

function summaryAnchor(id) {
  return '<a class="sum-btn" href="' + summaryHref(id) + '" target="_blank" rel="noopener" '
    + 'onclick="event.stopPropagation()">' + (VERIFIED_IDS[id] ? '✅ ' : '📄 ') + 'الملخص العربي (PDF)</a>';
}

function fileEditionValue(code) {
  var designation = FILE_EDITIONS[code];
  return designation ? '<bdi dir="ltr">' + designation + '</bdi>' : 'غير محدد';
}

function editionPair(code) {
  var e = editionOf(code);
  var publisher = e.designation || (e.status === 'withdrawn' ? code : '');
  return '<dl class="edition-pair">'
    + '<div class="edition-publisher"><dt>عند الناشر</dt><dd>' + (publisher ? '<bdi dir="ltr">' + publisher + '</bdi>' : 'غير محدد') + '</dd></div>'
    + '<div class="edition-file"><dt>الملف اللي عندنا</dt><dd>' + fileEditionValue(code) + '</dd></div></dl>';
}


var INFOGRAPHICS = {};

var QUIZ_MAP = {};

/* ── تحميل بيانات المواصفات من data/specs.json ─────────────────
   إضافة مواصفة جديدة = كائن جديد في الملف ده، وباقي الجداول بتتبني لوحدها. */
function buildSpecMaps(list) {
    files = list;
    list.forEach(function (s) {
        if ('edition' in s) EDITIONS[s.code] = s.edition;
        if ('fileEdition' in s) FILE_EDITIONS[s.code] = s.fileEdition;
        if (s.summary) {
            SUMMARY_IDS[s.summary.id] = 1;
            if (s.summary.verified) VERIFIED_IDS[s.summary.id] = 1;
            if (s.summary.file) SUMMARY_FILE[s.summary.id] = s.summary.file;
        }
        if (s.infographic) INFOGRAPHICS[s.code] = s.infographic;
        if (s.quiz) QUIZ_MAP[s.code] = [s.quiz.slug, s.quiz.count];
        if (s.related) RELATED[s.code] = s.related;
    });
}

function showSpecsLoadError() {
    var c = document.getElementById('filesContainer');
    if (!c) return;
    c.style.display = 'block';
    c.innerHTML = '<div style="text-align:center;padding:4rem 1rem;">'
        + '<div style="font-size:3rem;margin-bottom:1rem;">⚠️</div>'
        + '<h3 style="font-size:1rem;font-weight:700;margin-bottom:.5rem;">مش قادر أحمّل بيانات المواصفات</h3>'
        + '<p style="color:#6b7280;font-size:.9rem;line-height:1.8;max-width:32rem;margin:0 auto;">'
        + 'بيانات المواصفات بقت في ملف <bdi dir="ltr">data/specs.json</bdi> وبتتحمّل مع صفحة المنصة. '
        + 'لو بتفتح <bdi dir="ltr">index.html</bdi> من جهازك بالدبل كليك، افتح المنصة من رابطها بدل كدة.'
        + '</p></div>';
}

var SPECS_READY = fetch('data/specs.json', {cache: 'no-cache'})
    .then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
    })
    .then(function (data) {
        var list = Array.isArray(data) ? data : (data.specs || []);
        buildSpecMaps(list);
        return list;
    })
    .catch(function (err) {
        showSpecsLoadError();
        throw err;
    });

