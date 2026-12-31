/* البحث وسجل البحث والتظليل */
var currentQuery = '';


var searchHistory  = JSON.parse(localStorage.getItem('elkasaby-sh') || '[]');

function addToSearchHistory(q) {
    if(!q || q.length < 2) return;
    searchHistory = searchHistory.filter(function(s){ return s !== q; });
    searchHistory.unshift(q);
    if(searchHistory.length > 5) searchHistory = searchHistory.slice(0,5);
    localStorage.setItem('elkasaby-sh', JSON.stringify(searchHistory));
    renderSearchHistory();
}


function renderSearchHistory() {
    var sec   = document.getElementById('shSection');
    var strip = document.getElementById('shStrip');
    if(!sec || !strip) return;
    var input = document.getElementById('searchInput');
    var hasInput = input && input.value.trim().length > 0;
    if(searchHistory.length === 0 || hasInput){ sec.style.display='none'; return; }
    sec.style.display = 'block';
    strip.innerHTML = '';
    searchHistory.forEach(function(q){
        var c=document.createElement('div'); c.className='sh-chip';
        c.textContent='🔍 '+q; c.onclick=function(){ applySearch(q); }; strip.appendChild(c);
    });
}


function applySearch(q) {
    if (typeof idxTab === 'function') idxTab('code');
    var el = document.getElementById('searchInput');
    if(el){ el.value=q; searchFiles(); }
}

// ─── Deep Links ───────────────────────────────

function searchFiles() {
    var q    = document.getElementById('searchInput').value.toLowerCase().trim();
    var sort = document.getElementById('sortSelect').value;
    var clr  = document.getElementById('searchClear');
    if(clr) clr.style.display = q ? 'block' : 'none';
 
    var qn = normalizeAr(q);
    var toks = qn.split(/\s+/).filter(Boolean);
    var filtered = files.filter(function(f){
        var hay  = normalizeAr((f.title||'') + ' ' + (f.code||'') + ' ' + (f.desc||'') + ' ' + (f.topic||'')).toLowerCase();
        var hay2 = hay.replace(/[\s\-\/]/g, '');
        var ms = toks.every(function(t){ return hay.indexOf(t) > -1 || hay2.indexOf(t.replace(/[\-\/]/g, '')) > -1; });
        return ms && (currentCategory==='all'||f.group===currentCategory) && (currentTopic==='all'||f.topic===currentTopic);
    });
    if (sort==='newest')         filtered.sort(function(a,b){ var da=a.dateAdded||'', db=b.dateAdded||''; if (db!==da) return db<da?-1:1; return Number(!!b.isNew && editionOf(b.code).status !== 'withdrawn') - Number(!!a.isNew && editionOf(a.code).status !== 'withdrawn'); });
    else if (sort==='mostDownloaded') filtered.sort(function(a,b){ return (b.isHot?1:0)-(a.isHot?1:0); });
    else if (sort==='alpha')     filtered.sort(function(a,b){ return a.code.localeCompare(b.code); });
    else { filtered.sort(byDateAdded); }
 
    var labels = [];
    if (currentCategory!=='all') labels.push(currentCategory);
    if (currentTopic!=='all')    labels.push(currentTopic);
    if (q) labels.push('"'+q+'"');
    setEl('activeFiltersLabel', labels.length ? 'فلاتر: '+labels.join(' · ') : '');
    currentQuery = q;
    displayFiles(filtered, q);
}
 

function clearSearch() {
    document.getElementById('searchInput').value = '';
    document.getElementById('searchClear').style.display = 'none';
    searchFiles();
    renderSearchHistory();
}
 

function resetFilters() {
    currentCategory = 'all'; currentTopic = 'all';
    document.querySelectorAll('.cat-btn').forEach(function(b){ b.classList.toggle('active', b.dataset.category==='all'); });
    document.querySelectorAll('.topic-btn').forEach(function(b){ b.classList.toggle('active', b.dataset.topic==='all'); });
    document.getElementById('searchInput').value = '';
    document.getElementById('sortSelect').value  = 'default';
    searchFiles();
}
 
// ── Detail Modal ───────────────────────
