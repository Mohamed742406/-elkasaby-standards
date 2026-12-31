/* جولة أول زيارة */
// ══ FIRST-VISIT TOUR (جولة أول زيارة — ٤ خطوات، تظهر مرة واحدة) ══
var TOUR_STEPS = [
  {icon:'🔍', title:'الفهرس', text:'من هنا تختار طريقة العرض: بالكود، أو بالتصنيف، أو آخر ما فتحت — وفيه شريط «تابع من حيث وقفت» بيرجّعك لآخر مواصفة فتحتها.', sel:'.idx-card'},
  {icon:'❓', title:'زر المساعدة في كل مواصفة', text:'افتح أي مواصفة واضغط الزر الأزرق «؟» فوق — هتلاقي طريقة الاستخدام والمصادر والمراجع والتنبيه في نافذة واحدة.', sel:'.idx-card'},
  {icon:'⭐', title:'المفضلة', text:'علّم على أي مواصفة بالنجمة، وهتلاقيها مجمّعة في شريط المفضلة تحت.', sel:'#favBar'},
  {icon:'📥', title:'المعاينة والتحميل', text:'من أي مواصفة تقدر تعاين الملف أو تنزّله، وتنزّل الملخص العربي والإنفوجرافيك لو موجودين.', sel:'#filesContainer'}
];
var tourStep = 0;
function tourSeen(){ try { return !!localStorage.getItem('elkasaby-tour-v1'); } catch(e){ return true; } }
function tourTarget(){ var s = TOUR_STEPS[tourStep].sel; return document.querySelector(s); }
function showTourStep(){
  var st = TOUR_STEPS[tourStep];
  setEl('tourIcon', st.icon);
  setEl('tourTitle', st.title);
  setEl('tourText', st.text);
  setEl('tourStepLabel', (tourStep + 1) + ' من ' + TOUR_STEPS.length);
  var nb = document.getElementById('tourNextBtn');
  if (nb) nb.textContent = (tourStep === TOUR_STEPS.length - 1) ? 'تمام، ابدأ' : 'التالي';
  var bb = document.getElementById('tourBackBtn');
  if (bb) bb.disabled = (tourStep === 0);
  document.querySelectorAll('.tour-hl').forEach(function(el){ el.classList.remove('tour-hl'); });
  var t = tourTarget();
  if (t) {
    t.classList.add('tour-hl');
    try { t.scrollIntoView({block:'center', behavior:'smooth'}); } catch(e){ t.scrollIntoView(); }
  }
}
function startTour(){
  if (tourSeen()) return;
  tourStep = 0;
  var ov = document.getElementById('tourOverlay');
  if (!ov) return;
  ov.classList.add('on');
  showTourStep();
}
function nextTour(){
  tourStep++;
  if (tourStep >= TOUR_STEPS.length) return endTour();
  showTourStep();
}
function prevTour(){
  if (tourStep === 0) return;
  tourStep--;
  showTourStep();
}
function endTour(){
  var ov = document.getElementById('tourOverlay');
  if (ov) ov.classList.remove('on');
  document.querySelectorAll('.tour-hl').forEach(function(el){ el.classList.remove('tour-hl'); });
  try { localStorage.setItem('elkasaby-tour-v1', '1'); } catch(e){}
}
setTimeout(startTour, 1400);
