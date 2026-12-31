/* إحصائيات الزوار والتحميلات */
var STATS_API = 'https://elkasaby-stats.elkasaby1988.workers.dev';

var statsCache = null, statsWaiters = null;

function fmtN(n){ return (typeof n==='number') ? n.toLocaleString('en-US') : '—'; }

function loadServerStats(cb, force){
    if (!STATS_API) { cb(null); return; }
    if (force) { statsCache = null; }
    if (statsCache) { cb(statsCache); return; }
    if (statsWaiters) { statsWaiters.push(cb); return; }
    statsWaiters = [cb];
    fetch(STATS_API + '/stats', {cache:'no-store'}).then(function(r){ return r.ok ? r.json() : null; }).catch(function(){ return null; })
      .then(function(d){ statsCache = d; var w = statsWaiters; statsWaiters = null; w.forEach(function(f){ f(d); }); });
}
// ── Stats ──────────────────────────────

function loadStats() {
    updateFavBar();
    setEl('filesCount', files.filter(function(f){ return f.fileName !== '#' && !f.mergedInto; }).length);
    setEl('count', files.length);
    if (!STATS_API) return;
    var vd = localStorage.getItem('elk-visit-day'), today = new Date().toISOString().slice(0,10);
    var showStats = function(force){
        loadServerStats(function(d){
            if (!d) return;
            setEl('visitorsCount', fmtN(d.visits));
            setEl('downloadsCount', fmtN(d.downloads));
        }, force);
    };
    if (vd !== today) {
        fetch(STATS_API + '/visit', {method:'POST', headers:{'content-type':'application/json'}, body:'{}'})
          .then(function(r){ if (r.ok) localStorage.setItem('elk-visit-day', today); })
          .catch(function(){})
          .then(function(){ showStats(true); });
    } else { showStats(false); }
}
 
