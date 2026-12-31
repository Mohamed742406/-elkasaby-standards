/* الفهرس: بالكود / بالتصنيف / آخر ما فتحت */
var recentlyViewed = JSON.parse(localStorage.getItem('elkasaby-rv') || '[]');

recentlyViewed = (function(raw){
    return (Array.isArray(raw) ? raw : []).map(function(x){
        return (typeof x === 'string') ? {code:x, ts:0} : x;
    }).filter(function(x){ return x && x.code; });
})(recentlyViewed);


var idxResumeCode = null;


function idxTimeAr(ts) {
    if (!ts) return '';
    var d = new Date(ts), now = new Date();
    var hm = ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2);
    if (d.toDateString() === now.toDateString()) return 'النهاردة ' + hm;
    var y = new Date(now.getTime() - 86400000);
    if (d.toDateString() === y.toDateString()) return 'أمس ' + hm;
    var mm = ('0' + (d.getMonth() + 1)).slice(-2);
    return d.getDate() + ' ' + (MONTHS_AR[mm] || mm) + ' ' + hm;
}


function addToRecent(code) {
    recentlyViewed = recentlyViewed.filter(function(r){ return r.code !== code; });
    recentlyViewed.unshift({code: code, ts: Date.now()});
    if (recentlyViewed.length > 8) recentlyViewed = recentlyViewed.slice(0, 8);
    localStorage.setItem('elkasaby-rv', JSON.stringify(recentlyViewed));
    renderRecentlyViewed();
}


function renderRecentlyViewed() {
    var list   = document.getElementById('idxRecentList');
    var resume = document.getElementById('idxResume');
    var items = recentlyViewed.map(function(r){
        var f = files.find(function(x){ return x.code === r.code; });
        return f ? {f: f, ts: r.ts} : null;
    }).filter(Boolean);

    if (resume) {
        if (items.length) {
            var f0 = items[0].f;
            idxResumeCode = f0.code;
            var tEl = document.getElementById('idxResumeTitle');
            var mEl = document.getElementById('idxResumeMeta');
            if (tEl) tEl.textContent = f0.code + ' — ' + f0.title;
            if (mEl) mEl.textContent = (f0.pages ? f0.pages + ' صفحة في الدليل' : 'الملف مرفوع')
                + (items[0].ts ? ' · آخر فتح ' + idxTimeAr(items[0].ts) : '');
            resume.style.display = 'flex';
        } else {
            idxResumeCode = null;
            resume.style.display = 'none';
        }
    }

    if (!list) return;
    if (!items.length) {
        list.innerHTML = '<div class="idx-empty">لسه مفتحتش أي مواصفة — ابدأ من «بالكود» أو «بالتصنيف».</div>';
        return;
    }
    list.innerHTML = items.map(function(it){
        var f = it.f;
        var safe = f.code.replace(/'/g, "\\'");
        var icon = (typeof TOPIC_ICONS !== 'undefined' && TOPIC_ICONS[f.topic]) ? TOPIC_ICONS[f.topic] : '📄';
        var ttl  = (typeof titleHtml === 'function') ? titleHtml(f.title) : f.title;
        return '<div class="idx-item">'
            + '<span class="idx-code">' + f.code + '</span>'
            + '<div class="idx-item-body">'
            +   '<div class="idx-item-title">' + ttl + '</div>'
            +   '<div class="idx-item-meta">' + icon + ' ' + f.topic
            +     (f.pages ? ' · ' + f.pages + ' صفحة' : '')
            +     (it.ts ? ' · آخر فتح ' + idxTimeAr(it.ts) : '') + '</div>'
            + '</div>'
            + '<button class="idx-open" onclick="openDetailByCode(\'' + safe + '\')">فتح</button>'
            + '</div>';
    }).join('');
}


function idxTab(name) {
    document.querySelectorAll('.idx-tab').forEach(function(b){ b.classList.toggle('active', b.dataset.idx === name); });
    var panes = {code: 'idxPaneCode', cat: 'idxPaneCat', recent: 'idxPaneRecent'};
    Object.keys(panes).forEach(function(k){
        var el = document.getElementById(panes[k]);
        if (el) el.classList.toggle('on', k === name);
    });
    if (name === 'recent') renderRecentlyViewed();
}


function idxResumeOpen() {
    if (idxResumeCode) openDetailByCode(idxResumeCode);
}


function updateIdxCounts() {
    var active = files.filter(function(f){ return f.fileName !== '#' && !f.mergedInto; });
    setEl('idxTotal', active.length);
    var cats = {all: active.length}, tops = {all: active.length};
    active.forEach(function(f){
        cats[f.group] = (cats[f.group] || 0) + 1;
        tops[f.topic] = (tops[f.topic] || 0) + 1;
    });
    document.querySelectorAll('[data-catn]').forEach(function(el){ el.textContent = cats[el.dataset.catn] || 0; });
    document.querySelectorAll('[data-topicn]').forEach(function(el){ el.textContent = tops[el.dataset.topicn] || 0; });
}


function copyDeepLink(code) {
    var url = window.location.origin + window.location.pathname + '?code=' + encodeURIComponent(code);
    if(navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(function(){ showToast('✅ تم نسخ رابط المواصفة!'); });
    } else {
        var ta = document.createElement('textarea');
        ta.value = url;
        document.body.appendChild(ta); ta.select();
        try { document.execCommand('copy'); showToast('✅ تم نسخ الرابط!'); } catch(e){}
        document.body.removeChild(ta);
    }
}


// ══ SPEC HELP SHEET (طريقة الاستخدام + المصادر + تنبيه) ══
