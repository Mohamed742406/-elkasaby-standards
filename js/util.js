/* أدوات مساعدة عامة: نصوص، تواريخ، تنبيهات، روابط */
function normalizeAr(str) {
    if (!str) return '';
    return str
        .replace(/[أإآا]/g, 'ا')
        .replace(/ة/g, 'ه')
        .replace(/ى/g, 'ي')
        .replace(/ئ|ؤ/g, 'ء')
        .replace(/\s+/g, ' ')
        .trim()
        .toLowerCase();
}

var MONTHS_AR = {'01':'يناير','02':'فبراير','03':'مارس','04':'أبريل','05':'مايو','06':'يونيو','07':'يوليو','08':'أغسطس','09':'سبتمبر','10':'أكتوبر','11':'نوفمبر','12':'ديسمبر'};


function formatDate(d) {
    if(!d) return '';
    var parts = d.split('-');
    return (MONTHS_AR[parts[1]] || parts[1]) + ' ' + parts[0];
}

// ─── Recently Viewed + Multi-Index (الفهرس) ─────────────────────────

function splitTitle(t) {
    var m = String(t).match(/^(.*?)\s*\(([^\n]*)\)\s*$/);
    if (m && /[\u0600-\u06FF]/.test(m[1]) && /[A-Za-z]/.test(m[2])) return { ar: m[1], en: m[2] };
    if (!/[\u0600-\u06FF]/.test(t) && /[A-Za-z]/.test(t)) return { ar: '', en: String(t) };
    return { ar: String(t), en: '' };
}

function iso(s) {
    /* isolate Latin runs that sit inside Arabic parentheses, so the
       brackets are laid out LTR and stop mirroring in RTL paragraphs */
    return String(s == null ? '' : s).replace(/\(([^()]*[A-Za-z][^()]*)\)/g, '\u2068($1)\u2069');
}

function titleHtml(t, q) {
    var p = splitTitle(t), f = q ? function(x){ return hl(iso(x), q); } : function(x){ return iso(x); };
    return (p.ar ? '<span class="t-ar">' + f(p.ar) + '</span>' : '') + (p.en ? '<span class="t-en d-text2">' + f(p.en) + '</span>' : '<span class="t-en d-text2" aria-hidden="true"></span>');
}


function hl(text, q) {
    if (!q || q.length < 2) return text;
    try {
        var re = new RegExp('(' + q.replace(/[.*+?^${}()|[\]\\]/g,'\\$&') + ')', 'gi');
        return text.replace(re, '<mark class="hl">$1</mark>');
    } catch(e) { return text; }
}


function setEl(id, val){
    var el = document.getElementById(id);
    if(!el) return;
    if(id === 'modalContent' || id === 'shareContent') {
        el.innerHTML = val;
    } else {
        el.textContent = val;
    }
}
 
// ── Theme (3-way: light / dark / gold) ─────────────

function showToast(msg) {
    var t = document.getElementById('toast');
    setEl('toastMsg', msg);
    t.classList.add('show');
    setTimeout(function(){ t.classList.remove('show'); }, 3000);
}
 
// ── Display Files ──────────────────────

function chipText(code) {
  return code.replace(/-\d{2}[a-z]?(?:ε\d+)?$/i, '');
}

function copyLink(url) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(function(){ showToast('✅ تم نسخ الرابط!'); });
    } else {
        var ta = document.createElement('textarea');
        ta.value = url; ta.style.position='fixed'; ta.style.opacity='0';
        document.body.appendChild(ta); ta.select();
        try { document.execCommand('copy'); showToast('✅ تم نسخ الرابط!'); } catch(e){}
        document.body.removeChild(ta);
    }
}
 
