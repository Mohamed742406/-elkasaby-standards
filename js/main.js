/* تشغيل المنصة بعد تحميل البيانات */
/* تشغيل المنصة بعد ما البيانات تتحمّل */
function bootApp() {
    loadStats();
    initDuaModal();
    // Support ?q= and ?code= URL parameters
    var urlParams = new URLSearchParams(window.location.search);
    var urlQ    = urlParams.get('q');
    var urlCode = urlParams.get('code');
    if (urlQ) {
        var searchEl = document.getElementById('searchInput');
        if (searchEl) { searchEl.value = urlQ; }
        searchFiles();
    } else {
        displayFiles(files.slice().sort(byDateAdded));
    }
    renderSummariesSection();
    // Deep link: open modal directly
    if (urlCode) {
        setTimeout(function(){
            var f = files.find(function(x){ return x.code === decodeURIComponent(urlCode); });
            if(f) openDetail(f);
        }, 400);
    }
    updateIdxCounts();
    renderRecentlyViewed();
    renderSearchHistory();
    var t = localStorage.getItem('theme');
    if (!t) t = window.matchMedia('(prefers-color-scheme:dark)').matches ? 'dark' : 'light';
    if(typeof applyTheme === 'function') applyTheme(t);
}

document.addEventListener('DOMContentLoaded', function () {
    SPECS_READY.then(bootApp).catch(function () {
        /* رسالة الخطأ ظهرت من data.js */
    });
});

