/* واجهة عامة: إخفاء الهيدر عند النزول + ظهور العناصر بالتمرير */
(function(){
  var last = 0, hdr = document.querySelector('.hdr');
  if (!hdr) return;
  window.addEventListener('scroll', function(){
    var y = window.scrollY || 0;
    if (window.innerWidth <= 640) {
      var dd = document.getElementById('themeDropdown');
      var open = dd && dd.style.display === 'block';
      if (y > last + 6 && y > 120 && !open) hdr.classList.add('hdr-hide');
      else if (y < last - 6 || y < 80) hdr.classList.remove('hdr-hide');
    } else hdr.classList.remove('hdr-hide');
    last = y;
  }, { passive: true });
})();

(function(){
  if (!('IntersectionObserver' in window)) return;
  // auto-tag main sections & cards as reveal
  var sels = ['section', '.d-card', 'header'];
  sels.forEach(function(s){
    document.querySelectorAll(s).forEach(function(el){ el.classList.add('reveal'); });
  });
  var io = new IntersectionObserver(function(entries){
    entries.forEach(function(e){
      if (e.isIntersecting) { e.target.classList.add('in-view'); io.unobserve(e.target); }
    });
  }, { threshold: 0.08, rootMargin: '0px 0px -40px 0px' });
  document.querySelectorAll('.reveal').forEach(function(el){ io.observe(el); });
})();
