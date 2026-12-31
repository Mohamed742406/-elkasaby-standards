/* نافذة الدعاء */
function closeDua() {
    var overlay = document.getElementById('duaOverlay');
    if (!overlay) return;
    overlay.style.animation = 'duaFadeIn .3s ease reverse forwards';
    setTimeout(function(){ overlay.classList.remove('show'); }, 280);
    try { localStorage.setItem('elkasaby-dua-v2', '1'); } catch(e){}
}


function initDuaModal() {
    // Show only once per browser session (or first visit ever)
    var shown = false;
    try { shown = !!localStorage.getItem('elkasaby-dua-v2'); } catch(e){}
    if (shown) return;

    // Generate twinkling stars
    var starsEl = document.getElementById('duaStars');
    if (starsEl) {
        var starsHTML = '';
        for (var i = 0; i < 22; i++) {
            var top  = Math.random() * 100;
            var left = Math.random() * 100;
            var delay = (Math.random() * 3).toFixed(2);
            var dur   = (1.5 + Math.random() * 2).toFixed(2);
            var op    = (0.3 + Math.random() * 0.5).toFixed(2);
            starsHTML += '<div class="dua-star" style="top:'+top+'%;left:'+left+'%;'
                +'--d:'+dur+'s;--delay:'+delay+'s;--op:'+op+'"></div>';
        }
        starsEl.innerHTML = starsHTML;
    }

    // Show after short delay so page loads first
    setTimeout(function(){
        var overlay = document.getElementById('duaOverlay');
        if (overlay) overlay.classList.add('show');
    }, 600);

    // Close on overlay click (outside box)
    var overlay = document.getElementById('duaOverlay');
    if (overlay) {
        overlay.addEventListener('click', function(e){
            if (e.target === overlay) closeDua();
        });
    }

    // Close on Escape key
    document.addEventListener('keydown', function(e){
        if (e.key === 'Escape') {
            var o = document.getElementById('duaOverlay');
            if (o && o.classList.contains('show')) closeDua();
        }
    });
}

// ── Service Worker Registration ─────────────
