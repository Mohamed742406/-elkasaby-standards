/* الفلاتر: التصنيف، الموضوع، المفضلة */
var currentCategory = 'all';

var currentTopic    = 'all';

var favorites = JSON.parse(localStorage.getItem('elkasaby-favs') || '[]');

function toggleFav(code, e) {
    e.stopPropagation();
    var idx = favorites.indexOf(code);
    if (idx > -1) favorites.splice(idx, 1);
    else favorites.push(code);
    localStorage.setItem('elkasaby-favs', JSON.stringify(favorites));
    updateFavBar();
    searchFiles();
}


function updateFavBar() {
    var bar = document.getElementById('favBar');
    var cnt = document.getElementById('favCount');
    if (bar) { bar.classList.toggle('show', favorites.length > 0); }
    if (cnt) cnt.textContent = favorites.length;
}


function showFavorites() {
    var favFiles = files.filter(function(f){ return favorites.indexOf(f.code) > -1 || (f.alsoFiles && f.alsoFiles.some(function(v){ return favorites.indexOf(v.code) > -1; })); });
    displayFiles(favFiles, currentQuery);
    setEl('count', favFiles.length);
}


function showAll() {
    searchFiles();
}
 
// ══ STATS API (Cloudflare Worker) ══
// ضع رابط الـ Worker هنا بعد النشر. لو تُرك فارغًا تظهر «—» و«التقييم غير متاح».

function filterCategory(cat) {
    currentCategory = cat;
    document.querySelectorAll('.cat-btn').forEach(function(b){ b.classList.toggle('active', b.dataset.category === cat); });
    searchFiles();
}
 

function filterTopic(topic) {
    currentTopic = topic;
    document.querySelectorAll('.topic-btn').forEach(function(b){ b.classList.toggle('active', b.dataset.topic === topic); });
    searchFiles();
}
 

function byDateAdded(a,b){ var da=a.dateAdded||'', db=b.dateAdded||''; if (db!==da) return db<da?-1:1; return 0; }

