/* رسم كروت المواصفات */
function displayFiles(list, q) {
    q = (q || '').toLowerCase().trim();
    list = list.filter(function(f){ return !f.mergedInto; });
    var c = document.getElementById('filesContainer');
    c.innerHTML = '';
    setEl('count', list.length);
 
    if (!list.length) {
        c.style.display = 'block';
        c.innerHTML = '<div style="text-align:center;padding:5rem 1rem;">'
            + '<div style="font-size:3.5rem;opacity:.3;margin-bottom:1rem;">🔍</div>'
            + '<h3 style="font-size:1rem;font-weight:700;color:#9ca3af;">لا توجد ملفات تطابق البحث</h3>'
            + '<p style="color:#9ca3af;margin-top:.5rem;font-size:.85rem;">جرّب البحث برقم الكود فقط أو غيّر الفلتر</p>'
            + '<button onclick="resetFilters()" style="margin-top:1rem;background:#1E3A8A;color:#fff;padding:.625rem 1.25rem;border-radius:.75rem;font-weight:700;border:none;cursor:pointer;">إعادة تعيين</button>'
            + '</div>';
        return;
    }
    c.style.display = '';
 
    list.forEach(function(file, i) {
        var isSoon = file.fileName === '#';
        var icon   = TOPIC_ICONS[file.topic] || '📄';
        var fn = file.fileName.replace(/\\/g,'\\\\').replace(/'/g,"\\'");
        var fc = file.code.replace(/'/g,"\\'");
        var ft = file.title.replace(/'/g,"\\'");
 
        var badge = '';
        var pagesBadge = '';
        if (isSoon)               badge = '<div class="soon-badge">قريباً ⏳</div>';
        else if (file.badgeText) badge = '<div class="new-badge">' + file.badgeText + '</div>';
        else if (file.isNew)     badge = '<div class="new-badge nb-new">جديد 🆕</div>';
        else if (editionOf(file.code).status === 'withdrawn') badge = '';
        else if (file.isHot)     badge = '<div class="hot-badge">الأكثر طلباً ⭐</div>';
        badge += pagesBadge;
 
        var actions = '';
        var favHtml = '';
        if (isSoon) {
            actions = '<div style="text-align:center;padding:.625rem;border-radius:.75rem;font-weight:700;background:#f3f4f6;color:#9ca3af;border:1px solid #e5e7eb;width:100%;">'
                    + '⏳ جاري التجهيز...</div>';
        } else {
            actions =
                '<a href="' + encodeURI(file.fileName) + '" target="_blank" rel="noopener" class="btn-outline" '
                + 'onclick="event.stopPropagation()" '
                + 'style="padding:.5rem;border-radius:.75rem;font-weight:700;display:flex;align-items:center;justify-content:center;gap:.25rem;width:33%;font-size:.78rem;text-decoration:none;">'
                + '👁️<span>معاينة</span></a>'
 
                + '<button class="btn-primary" '
                + 'onclick="openCommentModal(\'' + fn + '\',\'' + fc + '\',\'' + ft + '\');event.stopPropagation();" '
                + 'style="padding:.5rem;border-radius:.75rem;font-weight:700;display:flex;align-items:center;justify-content:center;gap:.25rem;width:33%;font-size:.78rem;">'
                + '⬇️<span>تحميل</span></button>'
 
                + '<button class="d-action-btn" '
                + 'onclick="openShare(\'' + fc + '\',\'' + ft + '\',\'' + fn + '\');event.stopPropagation();" '
                + 'style="padding:.5rem;border-radius:.75rem;font-weight:700;display:flex;align-items:center;justify-content:center;gap:.25rem;width:33%;font-size:.78rem;border:2px solid #d1d5db;background:transparent;color:#4b5563;cursor:pointer;">'
                + '↗️<span>شارك</span></button>';
            var alsoBlock = '';
            if (file.alsoFiles) {
                alsoBlock = file.alsoFiles.map(function(v){
                    var vfn = v.fileName.replace(/\\/g,'\\\\').replace(/'/g,"\\'");
                    var vfc = v.code.replace(/'/g,"\\'");
                    var vft = v.title.replace(/'/g,"\\'");
                    return '<div class="alt-std">'
                        + '<span class="alt-std-label">\ud83d\udcce \u0645\u0644\u0641 \u062b\u0627\u0646\u064d: ' + iso(v.title) + (v.pages ? ' \u00b7 ' + v.pages + ' \u0635\u0641\u062d\u0629' : '') + '</span>'
                        + '<span class="alt-std-label">إصدار الملف الإضافي: ' + fileEditionValue(v.code) + '</span>'
                        + '<span class="alt-std-actions">'
                        + '<a class="alt-std-btn" href="' + encodeURI(v.fileName) + '" target="_blank" rel="noopener" onclick="event.stopPropagation()">\ud83d\udc41\ufe0f \u0645\u0639\u0627\u064a\u0646\u0629</a>'
                        + '<button class="alt-std-btn dl" onclick="openCommentModal(\'' + vfn + '\',\'' + vfc + '\',\'' + vft + '\');event.stopPropagation();">\u2b07\ufe0f \u062a\u062d\u0645\u064a\u0644</button>'
                        + '</span></div>';
                }).join('');
            }
            // fav button overlay
            var isFav = favorites.indexOf(file.code) > -1;
            var favHtml = '<button class="fav-btn' + (isFav?' active':'') + '" onclick="toggleFav(\'' + fc + '\',event)" title="' + (isFav?'إزالة من المفضلة':'إضافة للمفضلة') + '">' + (isFav?'⭐':'☆') + '</button>';
        }
 
        var card = document.createElement('div');
        card.className = 'file-card d-card fade-in' + (badge ? ' has-ribbon' : '');
        card.style.animationDelay = (i * 0.035) + 's';
        card.innerHTML = badge
            + '<div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:.75rem;">'
            + '<span class="code-chip" dir="ltr" style="background:#eff6ff;color:#1E3A8A;padding:.2rem .6rem;border-radius:.5rem;font-weight:700;font-family:monospace;font-size:.78rem;border:1px solid #bfdbfe;">' + chipText(file.code) + '</span>'
            + ''
            + '<div class="tags-row" style="display:flex;gap:.35rem;align-items:center;">'
            + '<span class="topic-' + file.topic + '" style="padding:.15rem .5rem;border-radius:9999px;font-size:.7rem;font-weight:700;">' + icon + ' ' + file.topic + '</span>'
            + '<span style="background:#f3f4f6;color:#6b7280;padding:.15rem .5rem;border-radius:9999px;font-size:.7rem;font-weight:700;">' + file.group + '</span>'
            + '</div></div>'
            + '<div class="card-strip-slot">' + (file.code === 'ASTM C618' ? '<div class="c618-important-strip">🔥 جديد وهام جداً — دستور الفلاي أش والبوزولانا N · F · C</div>' : (file.strip ? '<div class="c618-important-strip">' + iso(file.strip) + '</div>' : '')) + '</div>'
            + '<h3 class="d-text" style="font-size:.9rem;font-weight:700;margin-bottom:.4rem;line-height:1.45;">' + titleHtml(file.title, q) + '</h3>'
            + '<p class="d-text2 card-desc" style="color:#6b7280;font-size:.82rem;margin-bottom:.5rem;line-height:1.55;">' + hl(iso(file.desc), q) + '</p>'
            + editionPair(file.code)
            + '<div class="card-meta">' + '<span style="display:flex;align-items:center;gap:.35rem;">' + (file.dateAdded ? '<div class="date-badge">📅 ' + file.dateAdded.replace('-','/')  + '</div>' : '<span></span>') + '<span class="st-pill ' + editionOf(file.code).cls + '">' + editionOf(file.code).label + '</span>' + '</span>' + (file.pages ? '<span class="pages-chip">📄 ' + file.pages + ' صفحة</span>' : '') + '</div>'
            + (isSoon ? '' : '<div class="rating-slot" style="justify-content:space-between;">' + favHtml + '<span class="rating-stars-holder"></span></div>')
            + '<div class="card-actions" style="padding-top:.875rem;border-top:1px solid #f3f4f6;display:flex;gap:.4rem;">' + actions + '</div>' + summarySlot(file.code) + quizSlot(file.code) + alsoBlock;
 
        if (!isSoon) {
            card.addEventListener('click', (function(f){ return function(e){
                if (!e.target.closest('button') && !e.target.closest('a')) openDetail(f);
            }; })(file));
        }
        c.appendChild(card);
        // inject rating stars
        injectCardRating(file.code, card);
    });
}
 
// ── Filters ────────────────────────────
