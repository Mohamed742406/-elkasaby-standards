/* نافذة المواصفة: المعاينة والتحميل والمشاركة والمساعدة */
var pendingFile     = null;

var pendingCode     = null;

function openDetailByCode(code) {
    var f = files.find(function(x){ return x.code===code; });
    if (f && f.mergedInto) f = files.find(function(x){ return x.code===f.mergedInto; });
    if(f) openDetail(f);
}

// ─── Search History ───────────────────────────

function openSpecHelp() {
    var f = window.__curFile;
    if (!f) return;
    var code = f.code;
    var pub = (typeof editionOf === 'function') ? editionOf(code) : {};
    var publisher = pub.designation || (pub.status === 'withdrawn' ? code : '');
    var hasSummary = !!(typeof SUMMARY_IDS !== 'undefined' && SUMMARY_IDS[stableId(code)]);
    var hasInfo = !!(typeof INFOGRAPHICS !== 'undefined' && INFOGRAPHICS[code]);
    setEl('helpTitle', 'مساعدة — ' + code);
    var pages = f.pages ? (f.pages + ' صفحة') : '';
    var steps = ''
        + '<div class="help-step"><b>١</b><span>افتح «معاينة الملف» أو نزّل الدليل' + (pages ? ' (' + pages + ')' : '') + '، وابدأ من فهرس الملف في أوله للوصول للبند اللي محتاجه.</span></div>'
        + '<div class="help-step"><b>٢</b><span>كل بند فيه أربع حاجات: النص الإنجليزي، والترجمة، والشرح بالعامية، ومثال عملي — وخلاصة آخر البند.</span></div>'
        + '<div class="help-step"><b>٣</b><span>' + (hasSummary ? 'نزّل «الملخص العربي» للمراجعة السريعة، والمخطط الانسيابي في آخر الملخص.' : (hasInfo ? 'شوف الإنفوجرافيك في صفحة المواصفة لملخص بصري سريع.' : 'استخدم فهرس الملف للتنقل بين البنود.')) + '</span></div>';
    document.getElementById('helpSteps').innerHTML = steps;
    var src = '<div class="help-src"><span><bdi dir="ltr">' + code + '</bdi></span><em>النص الأصلي — الإصدار اللي عندنا</em></div>';
    if (publisher && publisher !== code) {
        src += '<div class="help-src"><span><bdi dir="ltr">' + publisher + '</bdi></span><em>الأحدث عند الناشر</em></div>';
    }
    src += '<div class="help-src"><span>دليل القصبى</span><em>' + (pages || 'الملف المرفوع') + '</em></div>';
    if (typeof QUIZ_MAP !== 'undefined' && QUIZ_MAP[code]) {
        var qm = QUIZ_MAP[code];
        src += '<a class="help-src" href="quiz/' + qm[0] + '.html" style="text-decoration:none"><span>📝 اختبر نفسك</span><em>' + qm[1] + ' سؤال مربوطين بالبنود</em></a>';
    }
    if (hasSummary) {
        src += '<div class="help-src"><span>الملخص العربي</span><a href="' + summaryHref(stableId(code)) + '" target="_blank" rel="noopener">افتح PDF</a></div>';
    }
    if (hasInfo) {
        src += '<div class="help-src"><span>إنفوجرافيك المواصفة</span><a href="' + INFOGRAPHICS[code] + '" target="_blank" rel="noopener">افتح الصورة</a></div>';
    }
    document.getElementById('helpSources').innerHTML = src;
    document.getElementById('helpSheet').classList.add('open');
}

function closeSpecHelp() {
    var el = document.getElementById('helpSheet');
    if (el) el.classList.remove('open');
}

document.addEventListener('keydown', function(e){
    if (e.key === 'Escape') closeSpecHelp();
});

// ─── Related Files ────────────────────────────

function incrementDownload(code) {
    if (!STATS_API) return;
    fetch(STATS_API + '/download', {method:'POST', headers:{'content-type':'application/json'}, body: JSON.stringify({code: code})}).catch(function(){});
}
 

function openDetailByCode(code) {
    var f = files.filter(function(x){ return x.code === code; })[0];
    if (f) openDetail(f);
}

function openDetail(file) {
    window.__curFile = file;
    try{
        var qm = (typeof QUIZ_MAP !== 'undefined') ? QUIZ_MAP[file.code] : null;
        var qh = qm ? ('quiz/' + qm[0] + '.html') : '#';
        var qn = qm ? (qm[1] + ' سؤال') : '';
        var qf=document.getElementById('quizFab');
        if(qf){ qf.style.display=qm?'inline-block':'none'; qf.href=qh; qf.textContent='📝 بنك الأسئلة'+(qn?' — '+qn:''); }
    }catch(e){}
    if(typeof addToRecent==="function") addToRecent(file.code);
    var icon = TOPIC_ICONS[file.topic] || '📄';
    var fn = file.fileName.replace(/\\/g,'\\\\').replace(/'/g,"\\'");
    var fc = file.code.replace(/'/g,"\\'");
    var ft = file.title.replace(/'/g,"\\'");
    setEl('modalContent',
        '<div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:1rem;">'
        + '<span style="background:#eff6ff;color:#1E3A8A;padding:.25rem .75rem;border-radius:.5rem;font-weight:700;font-family:monospace;font-size:.85rem;">' + chipText(file.code) + '</span>'
        + '<span class="topic-' + file.topic + '" style="padding:.2rem .75rem;border-radius:9999px;font-size:.78rem;font-weight:700;">' + icon + ' ' + file.topic + '</span></div>'
        + '<h3 class="d-text" style="font-size:1.15rem;font-weight:700;margin-bottom:.875rem;">' + titleHtml(file.title) + '</h3>'
        + '<p class="d-text2" style="color:#6b7280;line-height:1.7;margin-bottom:1.25rem;">' + iso(file.desc) + '</p>'
        + editionPair(file.code)
        + (INFOGRAPHICS[file.code] ? '<div style="margin-bottom:1.25rem;border-radius:.875rem;overflow:hidden;border:1px solid #e5e7eb;box-shadow:0 2px 8px rgba(0,0,0,.07)"><img src="'+INFOGRAPHICS[file.code]+'" alt="إنفوجرافيك '+file.code+'" loading="lazy" onerror="this.parentNode.style.display=\'none\'" style="width:100%;display:block;cursor:zoom-in;" onclick="this.style.transform=this.style.transform?\'\':\' scale(1.5)\';this.style.transition=\'transform .3s\';this.style.zIndex=\'10\';this.style.position=\'relative\'"/><div style="text-align:center;font-size:.7rem;color:#9ca3af;padding:.4rem;">📊 ملخص بصري للمواصفة — اضغط للتكبير</div></div>' : '')
        + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:.625rem;margin-bottom:1.25rem;">'
        + '<div class="d-inner-bg" style="background:#f9fafb;padding:.75rem;border-radius:.75rem;"><div style="font-size:.7rem;color:#9ca3af;margin-bottom:.2rem;">نوع الكود</div><div class="d-text" style="font-weight:700;">' + file.group + '</div></div>'
        + '<div class="d-inner-bg" style="background:#f9fafb;padding:.75rem;border-radius:.75rem;"><div style="font-size:.7rem;color:#9ca3af;margin-bottom:.2rem;">الموضوع</div><div class="d-text" style="font-weight:700;">' + icon + ' ' + file.topic + '</div></div>'
        + '</div>'
        + '<div style="display:flex;flex-direction:column;gap:.625rem;">'
        + '<a href="' + encodeURI(file.fileName) + '" target="_blank" rel="noopener" class="btn-outline" style="padding:.875rem;border-radius:.75rem;font-weight:700;display:flex;align-items:center;justify-content:center;gap:.4rem;text-decoration:none;border:2px solid #1E3A8A;color:#1E3A8A;">👁️ معاينة الملف</a>'
        + '<button class="btn-primary" onclick="openCommentModal(\'' + fn + '\',\'' + fc + '\',\'' + ft + '\');closeModal(\'detailModal\');" style="padding:.875rem;border-radius:.75rem;font-weight:700;display:flex;align-items:center;justify-content:center;gap:.4rem;">⬇️ تحميل الملف</button>'
        + '<button class="d-action-btn" onclick="openShare(\'' + fc + '\',\'' + ft + '\',\'' + fn + '\');closeModal(\'detailModal\');" style="padding:.875rem;border-radius:.75rem;font-weight:700;display:flex;align-items:center;justify-content:center;gap:.4rem;border:2px solid #d1d5db;background:transparent;color:#4b5563;cursor:pointer;">↗️ مشاركة</button>'
        + '</div>'
        + (qm ? '<a href="quiz/' + qm[0] + '.html" style="margin-bottom:.625rem;padding:.875rem;border-radius:.75rem;font-weight:800;display:flex;align-items:center;justify-content:center;gap:.4rem;text-decoration:none;border:2px solid #16a34a;color:#15803d;background:#f0fdf4;">📝 اختبر نفسك — ' + qm[1] + ' سؤال على المواصفة</a>' : '')
        + summarySlot(file.code)
        + (file.alsoFiles ? file.alsoFiles.map(function(v){
            var vfn = v.fileName.replace(/\\/g,'\\\\').replace(/'/g,"\\'");
            var vfc = v.code.replace(/'/g,"\\'");
            var vft = v.title.replace(/'/g,"\\'");
            return '<div class="alt-std" style="margin-top:.85rem;padding-top:.85rem;">'
                + '<span class="alt-std-label">\ud83d\udcce \u0645\u0644\u0641 \u062b\u0627\u0646\u064d: ' + iso(v.title) + (v.pages ? ' \u00b7 ' + v.pages + ' \u0635\u0641\u062d\u0629' : '') + '</span>'
                + '<span class="alt-std-label">إصدار الملف الإضافي: ' + fileEditionValue(v.code) + '</span>'
                + '<span class="alt-std-actions">'
                + '<a class="alt-std-btn" href="' + encodeURI(v.fileName) + '" target="_blank" rel="noopener">\ud83d\udc41\ufe0f \u0645\u0639\u0627\u064a\u0646\u0629</a>'
                + '<button class="alt-std-btn dl" onclick="openCommentModal(\'' + vfn + '\',\'' + vfc + '\',\'' + vft + '\');">\u2b07\ufe0f \u062a\u062d\u0645\u064a\u0644</button>'
                + '</span></div>';
        }).join('') : '')
        + (file.dateAdded ? '<div style="margin-top:.5rem;font-size:.72rem;color:#9ca3af">📅 أضيف: ' + formatDate(file.dateAdded) + '</div>' : '')
        + '<div style="margin-top:.75rem;display:flex;align-items:center;gap:.5rem">'
        + '<button class="copy-link-btn" onclick="copyDeepLink(\'' + fc + '\');event.stopPropagation()">🔗 نسخ رابط المواصفة</button>'
        + '</div>'
        + (getRelated(file.code).length ? '<div class="related-strip"><div class="related-title">مواصفات ذات صلة</div><div class="related-chips">'
        + getRelated(file.code).map(function(c){ return '<div class="related-chip" onclick="openDetailByCode(\'' + c + '\');closeModal(\'detailModal\')">'+c+'</div>'; }).join('')
        + '</div></div>' : '')
        + '<div id="modal-rating-block-' + file.code.replace(/\s/g,'_') + '"></div>'
    );
    document.getElementById('detailModal').classList.add('open');
    // Inject rating after modal opens
    fetchRating(file.code, function(data) {
        var el = document.getElementById('modal-rating-block-' + file.code.replace(/\s/g,'_'));
        if (!el) return;
        el.innerHTML = data ? buildModalStars(file.code, data) : '<div style="margin:1rem 0 .25rem;border-top:1px solid #f3f4f6;padding-top:1rem;" class="d-sep"><div style="font-size:.78rem;color:#9ca3af;">⭐ التقييم غير متاح حاليًا</div></div>';
    });
}
 
// ── Download ───────────────────────────

function openCommentModal(fileName, code, title) {
    pendingFile = fileName; pendingCode = code;
    var wa = 'السلام عليكم يا هندسة 👋\nحمّلت ملف: ' + title + ' (' + code + ')\nشكراً على المجهود الرائع! 🙏';
    var el = document.getElementById('commentWhatsApp');
    if(el) el.href = 'https://wa.me/966581295794?text=' + encodeURIComponent(wa);
    document.getElementById('commentModal').classList.add('open');
}
 

function proceedDownload() {
    closeModal('commentModal');
    if (!pendingFile) return;
    incrementDownload(pendingCode);
    var a = document.createElement('a');
    a.href = encodeURI(pendingFile);
    a.download = pendingFile;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    showToast('شكراً لك! ❤️ جاري التحميل...');
    pendingFile = null; pendingCode = null;
}
 
// ── Share ──────────────────────────────

function openShare(code, title, fileName) {
    var url  = window.location.href.split('?')[0];
    var txt  = encodeURIComponent('شوف المواصفة دي على منصة القصبى:\n' + title + ' (' + code + ')\n' + url);
    var el   = document.getElementById('shareContent');
    if(!el) return;
    el.innerHTML =
        '<a href="https://wa.me/?text=' + txt + '" target="_blank" style="background:#16a34a;color:#fff;padding:.875rem;border-radius:.75rem;font-weight:700;display:flex;align-items:center;justify-content:center;gap:.4rem;text-decoration:none;">📱واتساب</a>'
        + '<a href="https://t.me/share/url?url=' + encodeURIComponent(url) + '&text=' + encodeURIComponent(title+' | منصة القصبى') + '" target="_blank" style="background:#2563eb;color:#fff;padding:.875rem;border-radius:.75rem;font-weight:700;display:flex;align-items:center;justify-content:center;gap:.4rem;text-decoration:none;">✈️تيليجرام</a>'
        + '<button onclick="copyLink(\'' + url.replace(/'/g,"\\'") + '\')" style="padding:.875rem;border-radius:.75rem;font-weight:700;display:flex;align-items:center;justify-content:center;gap:.4rem;border:2px solid #d1d5db;background:transparent;color:#4b5563;cursor:pointer;">🔗نسخ الرابط</button>'
        + '<p style="text-align:center;font-size:.72rem;color:#9ca3af;margin-top:.25rem;">مشاركة: <strong>' + title + '</strong></p>';
    document.getElementById('shareModal').classList.add('open');
}
 

function closeModal(id) {
    var el = document.getElementById(id);
    if (el) el.classList.remove('open');
}
 
// ── Star click delegation ───────────────

document.addEventListener('click', function(e) {
    var btn = e.target.closest('.star-btn, .modal-star-btn');
    if (!btn) return;
    e.stopPropagation();
    var row  = btn.closest('[data-code]');
    if (!row) return;
    var code  = row.getAttribute('data-code');
    var stars = parseInt(btn.getAttribute('data-stars'), 10);
    if (code && stars) submitRatingUI(code, stars);
});

// ── Keyboard shortcuts ─────────────────

document.addEventListener('keydown', function(e){
    // F = toggle favorites view
    if (e.key === 'f' && document.activeElement.tagName !== 'INPUT') {
        if (favorites.length > 0) showFavorites();
        return;
    }
    if (e.key === 'Escape') {
        closeModal('detailModal'); closeModal('shareModal');
    }
    if (e.key === '/') {
        var s = document.getElementById('searchInput');
        if (s && document.activeElement !== s) { e.preventDefault(); s.focus(); }
    }
});

// ══ RATING SYSTEM ══════════════════════
