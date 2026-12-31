/* تقييم المواصفات بالنجوم */
var NS_RATE = 'elkasaby-rate-v1';

var ratingsCache = {};   // code -> {sum, count}

var myRatings    = JSON.parse(localStorage.getItem('elkasaby-myratings-v2') || '{}');


function rateKey(code) {
    return NS_RATE + '-' + code.replace(/\s/g,'_');
}

// Fetch rating (sum + count) from counterapi

function fetchRating(code, cb) {
    loadServerStats(function(d){ cb(d && d.ratings ? (d.ratings[code] || {sum:0, count:0}) : null); });
}

// Submit a star rating (1-5). The vote and the highlighted stars are shown only after the server confirms.

var ratingBusy = {};

function submitRating(code, stars) {
    if (!STATS_API) { showToast('التقييم غير متاح حاليًا'); return; }
    if (ratingBusy[code]) return;
    ratingBusy[code] = true;
    var failed = function() {
        ratingBusy[code] = false;
        showToast('ما اتحفظش التقييم، حاول تاني بعد شوية');
    };
    fetch(STATS_API + '/rate', {method:'POST', headers:{'content-type':'application/json'}, body: JSON.stringify({code: code, stars: stars})})
      .then(function(res){ return res.json().then(function(j){ return {ok: res.ok, j: j}; }); })
      .then(function(x){
          if (!(x.ok && x.j && x.j.ok)) { failed(); return; }
          ratingBusy[code] = false;
          myRatings[code] = stars;
          try { localStorage.setItem('elkasaby-myratings-v2', JSON.stringify(myRatings)); } catch(e){}
          if (statsCache && statsCache.ratings) statsCache.ratings[code] = {sum: x.j.sum, count: x.j.count};
          refreshRatingUI(code, {sum: x.j.sum, count: x.j.count});
          showToast('تم حفظ تقييمك ' + '⭐'.repeat(stars) + ' شكراً!');
      })
      .catch(failed);
}

// Build stars HTML for card (small)

function buildCardStars(code, data) {
    var avg   = data.count > 0 ? (data.sum / data.count) : 0;
    var my    = myRatings[code] || 0;
    var safeId = code.replace(/\s/g,'_');
    var html  = '<div class="star-row" id="stars-card-' + safeId + '" data-code="' + code.replace(/"/g,'&quot;') + '">';
    for (var i = 1; i <= 5; i++) {
        var active = (my > 0 && i <= my) ? ' active' : '';
        html += '<button class="star-btn' + active + '" data-stars="' + i + '" title="' + i + ' نجوم">★</button>';
    }
    if (data.count > 0) {
        html += '<span class="rating-avg">' + avg.toFixed(1) + '</span>';
        html += '<span class="rating-count">(' + data.count + ')</span>';
    } else {
        html += '<span class="rating-count" style="font-size:.65rem;color:#9ca3af;">قيّم</span>';
    }
    html += '</div>';
    return html;
}

// Build stars HTML for modal (large)

function buildModalStars(code, data) {
    var avg  = data.count > 0 ? (data.sum / data.count) : 0;
    var my   = myRatings[code] || 0;
    var safeId = code.replace(/\s/g,'_');
    var html = '<div style="margin:1rem 0 .25rem;border-top:1px solid #f3f4f6;padding-top:1rem;" class="d-sep">';
    html += '<div style="font-size:.72rem;font-weight:700;color:#9ca3af;margin-bottom:.5rem;letter-spacing:.05em;">⭐ تقييمك للمواصفة</div>';
    html += '<div class="modal-star-row" id="stars-modal-' + safeId + '" data-code="' + code.replace(/"/g,'&quot;') + '">';
    for (var i = 1; i <= 5; i++) {
        var active = (my > 0 && i <= my) ? ' active' : '';
        html += '<button class="modal-star-btn' + active + '" data-stars="' + i + '" title="' + i + ' نجوم">★</button>';
    }
    html += '</div>';
    if (data.count > 0) {
        html += '<div class="modal-rating-info">متوسط التقييم: <strong style="color:#f59e0b;">' + avg.toFixed(1) + ' / 5</strong> — من <strong>' + data.count + '</strong> مقيّم</div>';
    } else {
        html += '<div class="modal-rating-info">كن أول من يقيّم هذه المواصفة!</div>';
    }
    html += '</div>';
    return html;
}


function submitRatingUI(code, stars) {
    submitRating(code, stars);   // UI updates only after the server confirms
}


function refreshRatingUI(code, data) {
    var safeId = code.replace(/\s/g,'_');
    var avg    = data.count > 0 ? (data.sum / data.count) : 0;
    var my     = myRatings[code] || 0;

    // Update card stars
    var cardEl = document.getElementById('stars-card-' + safeId);
    if (cardEl) {
        var btns = cardEl.querySelectorAll('.star-btn');
        btns.forEach(function(b, idx) {
            b.classList.toggle('active', my > 0 && idx < my);
        });
        var avgEl = cardEl.querySelector('.rating-avg');
        var cntEl = cardEl.querySelector('.rating-count');
        if (data.count > 0) {
            if (!avgEl) {
                var sp1 = document.createElement('span'); sp1.className='rating-avg';
                var sp2 = document.createElement('span'); sp2.className='rating-count';
                cardEl.appendChild(sp1); cardEl.appendChild(sp2);
                avgEl = sp1; cntEl = sp2;
            }
            avgEl.textContent = avg.toFixed(1);
            cntEl.textContent = '(' + data.count + ')';
        }
    }

    // Update modal stars
    var modalEl = document.getElementById('stars-modal-' + safeId);
    if (modalEl) {
        var mbtns = modalEl.querySelectorAll('.modal-star-btn');
        mbtns.forEach(function(b, idx) {
            b.classList.toggle('active', my > 0 && idx < my);
        });
        var infoEl = modalEl.nextElementSibling;
        if (infoEl && infoEl.classList.contains('modal-rating-info') && data.count > 0) {
            infoEl.innerHTML = 'متوسط التقييم: <strong style="color:#f59e0b;">' + avg.toFixed(1) + ' / 5</strong> — من <strong>' + data.count + '</strong> مقيّم';
        }
    }
}

// Inject rating row into card after render

function injectCardRating(code, cardEl) {
    var safeId = code.replace(/\s/g,'_');
    if (document.getElementById('stars-card-' + safeId)) return;
    var holder = cardEl.querySelector('.rating-stars-holder');
    if (!holder) return;
    fetchRating(code, function(data) {
        if (!data) return;
        holder.innerHTML = buildCardStars(code, data);
    });
}

// ── Init ───────────────────────────────
