/* الوضع الليلي والثيمات وزر الرجوع لأعلى */
var THEMES = {
    light: { icon: '☀️', label: 'نهاري',  classes: [] },
    dark:  { icon: '🌙', label: 'ليلي',   classes: ['dark'] },
    gold:  { icon: '✨', label: 'ذهبي',   classes: ['gold','dark'] }
};


function applyTheme(t) {
    document.body.classList.remove('dark','gold');
    (THEMES[t] || THEMES.light).classes.forEach(function(c){ document.body.classList.add(c); });
    var cfg = THEMES[t] || THEMES.light;
    var icon  = document.getElementById('themeIcon');
    var label = document.getElementById('themeLabel');
    if(icon)  icon.textContent  = cfg.icon;
    if(label) label.textContent = cfg.label;
    // highlight active option
    ['light','dark','gold'].forEach(function(k){
        var el = document.getElementById('topt-' + k);
        if(el) el.classList.toggle('active-opt', k === t);
    });
}


function setTheme(t) {
    localStorage.setItem('theme', t);
    applyTheme(t);
    closeThemePicker();
}


function toggleThemePicker() {
    var dd = document.getElementById('themeDropdown');
    if(dd) dd.style.display = dd.style.display === 'none' ? 'block' : 'none';
}


function closeThemePicker() {
    var dd = document.getElementById('themeDropdown');
    if(dd) dd.style.display = 'none';
}

// Close picker when clicking outside

document.addEventListener('click', function(e) {
    var wrap = document.getElementById('themePickerWrap');
    if(wrap && !wrap.contains(e.target)) closeThemePicker();
});

// Keep old toggleTheme for any residual calls

function toggleTheme() {
    var cur = localStorage.getItem('theme') || 'light';
    setTheme(cur === 'light' ? 'dark' : cur === 'dark' ? 'gold' : 'light');
}


(function(){
    var t = localStorage.getItem('theme');
    if (!t) t = window.matchMedia('(prefers-color-scheme:dark)').matches ? 'dark' : 'light';
    applyTheme(t);
})();
 
// ── Scroll ─────────────────────────────
window.onscroll = function() {
    var b = document.getElementById('scrollTopBtn');
    if(b) b.style.display = (document.documentElement.scrollTop > 300) ? 'flex' : 'none';
};

function topFunction() { window.scrollTo({top:0,behavior:'smooth'}); }
 
// ── Toast ──────────────────────────────
