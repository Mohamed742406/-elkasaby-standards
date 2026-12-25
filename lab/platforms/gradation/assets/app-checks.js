
/* ===================== v2 additions (D6913 checks) ===================== */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const val=id=>{const e=$(id);if(!e)return NaN;const x=parseFloat(e.value);return x;};
const has=id=>{const e=$(id);return !!e&&String(e.value).trim()!==''&&!isNaN(parseFloat(e.value));};
const n0=id=>{const x=val(id);return isNaN(x)?0:x;};
function shown(el){ /* false if an ancestor row/box is hidden by inline style */
  for(let e=el;e&&e!==document.body;e=e.parentElement){ if(e.style&&e.style.display==='none')return false; if(e.id&&/^tab_/.test(e.id))break; }
  return true;
}
const f1=x=>(Math.round(x*10)/10).toString();
const f2=x=>(Math.round(x*100)/100).toString();
function gk(g){return g>=1000?f2(g/1000)+' كجم':f1(g)+' جم';}

/* Table 2 (D6913-17) minimum dry mass, g. A = Method A, B = Method B (null = D: composite, not practical) */
const T2=[
 {mm:0.425,lbl:'No.40',A:50,B:75},{mm:2,lbl:'No.10',A:50,B:100},{mm:4.75,lbl:'No.4',A:75,B:200},
 {mm:9.5,lbl:'⅜"',A:165,B:null},{mm:19,lbl:'¾"',A:1300,B:null},{mm:25,lbl:'1"',A:3000,B:null},
 {mm:37.5,lbl:'1½"',A:10000,B:null},{mm:50,lbl:'2"',A:25000,B:null},{mm:75,lbl:'3"',A:70000,B:null}];
/* ladder of sieves (app sizes) used to find the next larger sieve */
const LAD=[0.425,2,4.75,9.5,19,25,37.5,50,63,75];
const LBL={0.075:'No.200',0.15:'No.100',0.425:'No.40',2:'No.10',4.75:'No.4',9.5:'⅜"',19:'¾"',25:'1"',37.5:'1½"',50:'2"',63:'2½"',75:'3"'};
/* Table 3 overloading limits, g: sieve diameter 200 mm / 305 mm / 370x580 mm */
const T3={75:[2700,6100,18000],50:[2000,4500,13000],37.5:[1500,3400,10000],25:[1100,2500,7000],19:[900,2000,6000],
 9.5:[550,1200,3600],4.75:[325,730,2000],2:[180,410,1000],0.425:[75,170,500],0.15:[40,90,300],0.075:[20,50,100]};

function method(){return ($('v2_method')||{}).value||'A';}
window._ppR=function(x){ /* percent passing rounded per method */
  if(x===undefined||isNaN(x)||!isFinite(x))return '—';
  const vis=id=>{const e=$(id);return !!e&&getComputedStyle(e).display!=='none';};
  const comp=vis('tab_simp')?false:(vis('tab_single')||vis('tab_test'))?true:(typeof _lastCalcMode==='undefined'||_lastCalcMode!=='simple');
  return (!comp&&method()==='B')?(Math.round(x*10)/10).toFixed(1):String(Math.round(x));
};

/* ---------- gather mode data ---------- */
const D2CP=[[75,'cp_75'],[63,'cp_63'],[50,'cp_50'],[37.5,'cp_375'],[25,'cp_25'],[19,'cp_19']];
const D2SS1=[[75,'ss1_75'],[63,'ss1_63'],[50,'ss1_50'],[37.5,'ss1_375'],[25,'ss1_25'],[19,'ss1_19'],[9.5,'ss1_95'],[4.75,'ss1_475']];
const D2SS2=[[9.5,'ss2_95'],[4.75,'ss2_475'],[2,'ss2_2'],[0.425,'ss2_0425'],[0.15,'ss2_015'],[0.075,'ss2_0075'],[0,'ss2_pan']];
const S1CP=[[75,'s1_cp_75'],[63,'s1_cp_63'],[50,'s1_cp_50'],[37.5,'s1_cp_375'],[25,'s1_cp_25'],[19,'s1_cp_19'],[9.5,'s1_cp_95'],['SEP','s1_cp_sep']];
const S1SUB=[['SEP','s1_sub_sep'],[9.5,'s1_sub_95'],[4.75,'s1_sub_475'],[2,'s1_sub_2'],[0.425,'s1_sub_0425'],[0.15,'s1_sub_015'],[0.075,'s1_sub_0075'],[0,'s1_sub_pan']];

function dry(mm,w){return mm/(1+w/100);}
function dataDouble(){
  const sep1=parseFloat($('sep1').value)||19, sep2=parseFloat($('sep2').value)||9.5;
  const CP=dry(n0('cp1mm'),n0('wcp')), FP=dry(n0('fpmm'),n0('wfp')), S=CP+FP;
  const SubS1=dry(n0('subs1mm'),n0('subs1w')), SubS2=n0('subs2md_input');
  const ssId={};D2SS1.forEach(r=>ssId[r[0]]=r[1]);
  const cpAt=n0((D2CP.find(r=>r[0]===sep1)||[0,'cp_19'])[1]);
  const FP1=S-cpAt, ss1At2=n0(ssId[sep2]||'ss1_95');
  const sets=[
   {name:'الجزء الخشن الأول (CP)',rows:D2CP.filter(r=>r[0]>=sep1),base:S,f:1,spec:S},
   {name:'العينة الجزئية الأولى (1stSubS)',rows:D2SS1.filter(r=>r[0]<=sep1&&r[0]>=sep2),base:SubS1,f:SubS1>0?FP1/SubS1:0,spec:S},
   {name:'العينة الجزئية الثانية (2ndSubS)',rows:D2SS2.filter(r=>r[0]<sep2||r[0]===0||r[0]===sep2),base:SubS2,f:(SubS1>0&&SubS2>0)?(FP1/SubS1)*(SubS1-ss1At2)/SubS2:0,spec:S}
  ];
  return {mode:'double',S,CP,FP,SubS1,SubS2,sep1,sep2,cpAt,ss1At2,sets,composite:true};
}
function dataSingle(){
  const sep=parseFloat($('s1_sep').value)||19;
  const CP=dry(n0('s1_cpmm'),n0('s1_wcp')), FP=dry(n0('s1_fpmm'),n0('s1_wfp')), S=CP+FP, SubS=n0('s1_subsmd');
  const cpAt=n0('s1_cp_sep');
  const f=SubS>0?(S-cpAt)/SubS:0;
  const sets=[
   {name:'الجزء الخشن (CP)',rows:S1CP.map(r=>[r[0]==='SEP'?sep:r[0],r[1]]).filter((r,i)=>S1CP[i][0]==='SEP'||r[0]>sep),base:S,f:1,spec:S},
   {name:'العينة الجزئية (SubS)',rows:S1SUB.map(r=>[r[0]==='SEP'?sep:r[0],r[1]]).filter((r,i)=>S1SUB[i][0]==='SEP'||r[0]<sep),base:SubS,f:f,spec:S}
  ];
  return {mode:'single',S,CP,FP,SubS,sep,cpAt,sets,composite:true};
}
function dataSimple(){
  const T=n0('ss_total');
  const rows=(typeof SS_SIEVES!=='undefined'?SS_SIEVES:[]).map(s=>[s.mm,s.id]);
  rows.push([0,'ss_pan']);
  return {mode:'simple',S:T,sets:[{name:'العينة',rows:rows,base:T,f:1,spec:T}],composite:false};
}
function activeMode(){
  const vis=id=>{const e=$(id);return e&&getComputedStyle(e).display!=='none';};
  if(vis('tab_single'))return 'single'; if(vis('tab_simp'))return 'simple'; return 'double';
}
function dataFor(m){return m==='single'?dataSingle():m==='simple'?dataSimple():dataDouble();}

/* ---------- checks ---------- */
function minMass(D){
  /* Warning only (no calculation shown unless the mass is short). Largest sieve that really retains material = first sieve from the top with cumulative retained > 0. */
  const out=[]; const S=D.S;
  if(!(S>0))return out;
  let mm=NaN,pct=NaN;
  outer: for(const st of D.sets){
    for(const r of st.rows){
      if(!r[0])continue; const e=$(r[1]); if(!e||!shown(e))continue;
      const x=parseFloat(e.value); if(x>0){ mm=r[0]; pct=x*st.f/S*100; break outer; }
    }
  }
  if(isNaN(mm))return out;
  let idx=LAD.indexOf(mm); if(idx<0)idx=0;
  const lblMax=LBL[LAD[idx]]||LAD[idx]+' مم';
  let eff=idx, why='';
  if(pct>1){eff=idx+1; why='المحجوز عليه '+f2(pct)+'% (أكتر من 1%) فالمقاس الأقصى بقى المنخل الأكبر منه';}
  else why='المحجوز عليه '+f2(pct)+'% (1% أو أقل) فالمقاس الأقصى هو نفس المنخل';
  if(eff>=LAD.length)return out;
  const effMm=LAD[eff]; const row=T2.find(r=>r.mm>=effMm)||T2[T2.length-1];
  const M=D.composite?'A':method(); let req=M==='B'?row.B:row.A;
  const nm=row.lbl+' ('+(row.mm===25?'25.4':row.mm===50?'50.8':row.mm===37.5?'38.1':row.mm===75?'76.2':row.mm)+' مم)';
  let tag='Method '+M;
  if(req===null){req=row.A; tag='Method A';}
  if(S+1e-9<req){
    const eMm=LBL[effMm]||effMm+' مم';
    const jump=(row.mm>effMm)?(' (Table 2 ما فيهوش '+eMm+'، فاتاخد أقرب صف أكبر '+row.lbl+')'):'';
    out.push({lv:'err',mm:true,t:'🚫 <b>وزن العينة غير مطابق لأكبر مقاس</b><br>أكبر منخل محجوز عليه مادة: '+lblMax+' — '+why+'.<br>المقاس الأقصى حسب Table 2: '+nm+jump+'.<br>الوزن المطلوب (D6913 Table 2، '+tag+') = <b>'+gk(req)+'</b> — الوزن الفعلي = <b>'+gk(S)+'</b> (ناقص '+gk(req-S)+').<br>العينة تتسجل "undersized" في الداتا شيت (D6913 بند 9.2).'});
  }
  return out;
}
function monotonic(D){ /* returns array of error strings */
  const errs=[];
  D.sets.forEach(st=>{
    let prev=-1,prevL='';
    st.rows.forEach(r=>{
      const e=$(r[1]); if(!e||!shown(e)||String(e.value).trim()==='')return;
      const x=parseFloat(e.value); if(isNaN(x))return;
      const lbl=r[0]===0?'Pan':(LBL[r[0]]||r[0]+' مم');
      if(x<0)errs.push('قيمة سالبة عند '+lbl+' ('+st.name+')');
      if(prev>=0&&x+1e-9<prev)errs.push('الوزن التراكمي عند '+lbl+' ('+f1(x)+' جم) أقل من اللي قبله عند '+prevL+' ('+f1(prev)+' جم) في '+st.name);
      if(st.base>0&&x>st.base*1.0005&&r[0]!==0)errs.push('الوزن التراكمي عند '+lbl+' ('+f1(x)+' جم) أكبر من وزن '+st.name+' ('+f1(st.base)+' جم)');
      prev=x;prevL=lbl;
    });
  });
  return errs;
}
function overload(D){
  const out=[]; const di=parseInt(($('v2_sieved')||{}).value||'0',10);
  D.sets.forEach(st=>{
    let prev=0;
    st.rows.forEach(r=>{
      if(!r[0])return; const e=$(r[1]); if(!e||!shown(e)||String(e.value).trim()==='')return;
      const x=parseFloat(e.value); if(isNaN(x))return;
      const mr=x-prev; prev=x;
      const lim=T3[r[0]]; if(!lim)return;
      if(mr>lim[di]+1e-9) out.push('⚠️ تحميل زيادة على منخل '+(LBL[r[0]]||r[0])+' ('+st.name+'): المحجوز '+f1(mr)+' جم أكبر من الحد '+lim[di]+' جم لمنخل '+(['200 مم','305 مم','370×580 مم'][di])+' (D6913 Table 3). انخل العينة على دفعات أو استخدم منخل أكبر.');
    });
  });
  return out;
}
function accept(D){
  const out=[];
  const pc=(x,b)=>b>0?x/b*100:NaN; const fL=x=>(x>0.495&&x<0.505)?x.toFixed(3):f2(x);
  if(D.mode==='double'){
    const cpw=val('v2_cpw'),cpp=val('v2_cppan');
    if(!isNaN(cpw)&&!isNaN(cpp)&&D.S>0){
      const L=pc((D.CP-cpw)+cpp,D.S);
      out.push({lv:L<=0.5?'ok':'err',t:(L<=0.5?'✅':'❌')+' فقد الجزء الخشن الأول (معادلة 5) = '+fL(L)+'% (الحد 0.5%)'+(L>0.5?' — غير مطابق، إلا لو مياه الغسيل اتضافت للجزء الناعم. سجّل ده في الداتا شيت.':'')});
    }
    const c2=val('v2_cp2w'),c2p=val('v2_cp2pan');
    if(!isNaN(c2)&&!isNaN(c2p)&&D.SubS1>0){
      const L=pc((D.ss1At2-c2)+c2p,D.SubS1);
      out.push({lv:L<=0.5?'ok':'err',t:(L<=0.5?'✅':'❌')+' فقد الجزء الخشن الثاني (12.6.2.3) = '+fL(L)+'% من وزن 1stSubS (الحد 0.5%)'});
    }
    const e1=$(({75:'ss1_75',63:'ss1_63',50:'ss1_50',37.5:'ss1_375',25:'ss1_25',19:'ss1_19',9.5:'ss1_95',4.75:'ss1_475'})[D.sep1]);
    if(e1&&D.SubS1>0&&String(e1.value).trim()!==''){const p=pc(parseFloat(e1.value),D.SubS1);
      if(p>2)out.push({lv:'err',t:'❌ المحجوز على منخل الفصل الأول في الجزء الناعم = '+f2(p)+'% من 1stSubS (الحد 2%) — غير مطابق (D6913 12.6.2.4/11.5.2.2). النسبة المارة بتتاخد من الجزء الخشن.'});}
    const id2=({9.5:'ss2_95',4.75:'ss2_475'})[D.sep2]; const e2=id2&&$(id2);
    if(e2&&D.SubS2>0&&String(e2.value).trim()!==''){const p=pc(parseFloat(e2.value),D.SubS2);
      if(p>2)out.push({lv:'err',t:'❌ المحجوز على منخل الفصل الثاني في 2ndSubS = '+f2(p)+'% (الحد 2%) — غير مطابق (D6913 12.6.3.2).'});}
  } else if(D.mode==='single'){
    const cpw=val('v2_cpw'),cpp=val('v2_cppan');
    if(!isNaN(cpw)&&!isNaN(cpp)&&D.S>0){
      const L=pc((D.CP-cpw)+cpp,D.S);
      out.push({lv:L<=0.5?'ok':'err',t:(L<=0.5?'✅':'❌')+' فقد الجزء الخشن (معادلة 5) = '+fL(L)+'% (الحد 0.5%)'+(L>0.5?' — غير مطابق، إلا لو مياه الغسيل اتضافت للجزء الناعم.':'')});
    }
    const e=$('s1_sub_sep');
    if(e&&D.SubS>0&&String(e.value).trim()!==''){const p=pc(parseFloat(e.value),D.SubS);
      if(p>2)out.push({lv:'err',t:'❌ المحجوز على منخل الفصل في الجزء الناعم = '+f2(p)+'% (الحد 2%) — غير مطابق (D6913 12.5.2.2).'});}
  }
  return out;
}
function methodNote(D){
  const o=[]; const M=method();
  if(D.composite&&M==='B')o.push({lv:'warn',t:'⚠️ النخل المركب (فصل) بيطبق Method A بس (D6913 بند 12). النتايج اتقربت لأقرب 1% مثل Method A.'});
  return o;
}
function effMethodRounding(D){return D.composite?'A':method();}

/* ---------- required fields (block) ---------- */
function required(m){
  const miss=[];
  const need=(id,lbl)=>{if(!has(id)||val(id)<0)miss.push(lbl);};
  const needPos=(id,lbl)=>{if(!has(id)||!(val(id)>0))miss.push(lbl);};
  if(m==='double'){
    needPos('cp1mm','وزن الجزء الخشن الأول (CP)'); need('wcp','رطوبة CP'); needPos('fpmm','وزن الجزء الناعم (FP)'); need('wfp','رطوبة FP');
    needPos('subs1mm','وزن العينة الجزئية الأولى (SubS1)'); need('subs1w','رطوبة SubS1'); needPos('subs2md_input','الوزن الجاف للعينة الجزئية الثانية (SubS2)');
    const a=parseFloat($('sep1').value),b=parseFloat($('sep2').value); if(!isNaN(a)&&!isNaN(b)&&a<=b)miss.push('منخل الفصل الأول لازم يكون أكبر من الثاني');
  } else if(m==='single'){
    needPos('s1_cpmm','وزن الجزء الخشن'); need('s1_wcp','رطوبة الجزء الخشن'); needPos('s1_fpmm','وزن الجزء الناعم'); need('s1_wfp','رطوبة الجزء الناعم'); needPos('s1_subsmd','الوزن الجاف للعينة الجزئية (SubS)');
  } else { needPos('ss_total','الوزن الكلي الجاف'); }
  return miss;
}

/* ---------- panel render ---------- */
const PANEL={double:'v2_chk_d',single:'v2_chk_s',simple:'v2_chk_ss'};
const RES_ANCHOR={double:'summaryBody',single:'s1_summaryBody',simple:'ss_tbody'};
function mmBanner(m,items){
  let b=$('v2_mm_'+m);
  if(!b){const a=$(RES_ANCHOR[m]); if(!a)return; const card=a.closest('.card')||a.closest('table')||a;
    b=document.createElement('div'); b.id='v2_mm_'+m; b.className='v2-mm-banner no-print'; b.style.cssText='direction:rtl;margin:10px 0'; card.insertAdjacentElement('afterend',b);}
  b.innerHTML=items.map(i=>'<div style="background:#ffebee;color:#c62828;border:2px solid #c62828;border-radius:8px;padding:10px 14px;font-size:13px;font-weight:600;line-height:1.8">'+i.t+'</div>').join('');
}
function render(m,items){
  mmBanner(m,items.filter(i=>i.mm)); items=items.filter(i=>!i.mm);
  const el=$(PANEL[m]); if(!el)return;
  const col={err:'#c62828',warn:'#8B4500',ok:'#1F6B3A',info:'#1F4E79'}, bg={err:'#ffebee',warn:'#fff3e0',ok:'#e8f5e9',info:'#e3f2fd'};
  el.innerHTML=items.map(i=>'<div class="v2item" style="background:'+bg[i.lv]+';color:'+col[i.lv]+';border-right:4px solid '+col[i.lv]+'">'+i.t+'</div>').join('');
}
function statusFor(m){return $(m==='double'?'status':m==='single'?'s1_status':'ss_status');}
function setStatus(m,msg,ok){const f={double:showStatus,single:window.s1_showStatus,simple:window.ss_showStatus}[m];if(f)f(msg,ok);else{const e=statusFor(m);if(e)e.textContent=msg;}}

function runChecks(m){
  const D=dataFor(m); const items=[];
  mono: {
    const me=monotonic(D);
    if(me.length){me.slice(0,6).forEach(t=>items.push({lv:'err',t:'❌ بيانات غلط: '+t+'. راجع الإدخال (المواصفة ما بتسمحش بتصحيح صامت).'}));}
  }
  items.push(...minMass(D));
  overload(D).forEach(t=>items.push({lv:'warn',t:t}));
  items.push(...accept(D));
  items.push(...methodNote(D));
  render(m,items);
  return {items,mono:items.some(i=>i.lv==='err'&&/بيانات غلط/.test(i.t)),D};
}

/* ---------- wrap calculators ---------- */
function wrap(name,m){
  const orig=window[name]; if(typeof orig!=='function')return;
  window[name]=function(){
    const miss=required(m);
    if(miss.length){
      /* quiet check: show what is missing, do not claim success */
      if(m==='double'&&$('summaryBody'))$('summaryBody').innerHTML='';
      if(m==='single'&&$('s1_summaryBody'))$('s1_summaryBody').innerHTML='';
      ['cscf1_val','cscf2_val','cu_val','cc_val','d10_val','d30_val','d60_val','cucc_check'].forEach(i=>{const e=$(i);if(e&&m==='double')e.textContent='—';});
      setStatus(m,'⚠️ ناقص بيانات: '+miss.join(' ، ')+' — الحساب ما تمش.',false);
      runChecks(m);
      return;
    }
    const r0=runChecks(m);
    if(r0.mono){
      if(m==='double'&&$('summaryBody'))$('summaryBody').innerHTML='';
      if(m==='single'&&$('s1_summaryBody'))$('s1_summaryBody').innerHTML='';
      ['cscf1_val','cscf2_val','cu_val','cc_val','d10_val','d30_val','d60_val','cucc_check'].forEach(i=>{const e=$(i);if(e&&m==='double')e.textContent='—';});
      setStatus(m,'❌ في بيانات غلط (وزن تراكمي بيقل أو أكبر من العينة) — شوف الأخطاء الحمرا تحت، صحّح الخانة وبعدين الحساب هيشتغل تاني.',false);
      return;
    }
    const res=orig.apply(this,arguments);
    const r=runChecks(m);
    const st=statusFor(m);
    if(st&&/successful|بنجاح/.test(st.textContent)){
      const bad=r.items.filter(i=>i.lv==='err').length, warn=r.items.filter(i=>i.lv==='warn').length;
      if(bad)setStatus(m,'⚠️ الحساب تم لكن فيه '+bad+' ملاحظة عدم مطابقة لـ D6913 (شوف تحت).',false);
      else if(warn)st.textContent=st.textContent+' — فيه '+warn+' تنبيه (شوف تحت)';
    }
    return res;
  };
}

/* ---------- UI ---------- */
function build(){
  const css=document.createElement('style');
  css.textContent='.v2bar{background:#f3e5ff;border:1px solid #c9a6ea;border-radius:8px;padding:8px 12px;margin:8px auto;max-width:1200px;font-size:12px;direction:rtl}'+
  '.v2bar .row{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin:4px 0}.v2bar label{display:flex;gap:4px;align-items:center;font-weight:600;color:#4a1a8a}'+
  '.v2bar select,.v2bar input{padding:3px 6px;border:1px solid #b9a0d8;border-radius:5px;font-size:12px}.v2bar input{width:90px}'+
  '.v2chk{margin:6px 0;direction:rtl}.v2item{padding:6px 10px;border-radius:6px;margin:4px 0;font-size:12px;line-height:1.6}';
  css.textContent+='@media print{.v2-mm-banner,[id^="v2_mm_"]{display:none !important}}';
  document.head.appendChild(css);
  const bar=document.createElement('div'); bar.className='v2bar'; bar.id='v2bar';
  const opts='<option value="auto">تلقائي (من أوزان المناخل)</option>'+[75,63,50,37.5,25,19,9.5,4.75,2,0.425].map(x=>'<option value="'+x+'">'+LBL[x]+'</option>').join('');
  bar.innerHTML='<div class="row"><b style="color:#4a1a8a">فحوصات D6913</b>'+
   '<label>الطريقة <select id="v2_method"><option value="A">Method A (أقرب 1%)</option><option value="B">Method B (أقرب 0.1%)</option></select></label>'+
   '<label>قطر المنخل <select id="v2_sieved"><option value="0">200 مم (8")</option><option value="1">305 مم (12")</option><option value="2">370×580 مم</option></select></label>'+
   '</div>'+
   '<div class="row" id="v2_lossrow"><span style="color:#555">فقد الجزء الخشن (اختياري):</span>'+
   '<label>CP بعد الغسيل والتجفيف (جم) <input id="v2_cpw" type="number" step="0.01"></label><label>باقي Pan نخل CP (جم) <input id="v2_cppan" type="number" step="0.01"></label>'+
   '<span id="v2_cp2" style="display:contents"><label>2ndCP بعد الغسيل (جم) <input id="v2_cp2w" type="number" step="0.01"></label><label>باقي Pan 2ndCP (جم) <input id="v2_cp2pan" type="number" step="0.01"></label></span></div>';
  const t0=$('tab_project'); t0.parentNode.insertBefore(bar,t0);
  [['status','v2_chk_d'],['s1_status','v2_chk_s'],['ss_status','v2_chk_ss']].forEach(p=>{
    const s=$(p[0]); if(!s)return; const d=document.createElement('div'); d.id=p[1]; d.className='v2chk'; s.insertAdjacentElement('afterend',d);
  });
  const refresh=()=>{
    const m=activeMode(); $('v2_cp2').style.display=m==='double'?'contents':'none'; $('v2_lossrow').style.display=m==='simple'?'none':'flex';
    const f={double:'calculate',single:'s1_calculate',simple:'ss_calculate'}[m]; if(typeof window[f]==='function')window[f]();
    const mm=$('methodUsed'); if(mm&&/^ASTM D6913/.test(mm.value)){mm.value='ASTM D6913-17 — Method '+method(); if(typeof syncReport==='function')syncReport();}
  };
  ['v2_method','v2_sieved','v2_cpw','v2_cppan','v2_cp2w','v2_cp2pan'].forEach(id=>{$(id).addEventListener('input',refresh);$(id).addEventListener('change',refresh);});
  document.querySelectorAll('[id^="btn_"]').forEach(b=>b.addEventListener('click',()=>setTimeout(()=>{const m=activeMode();$('v2_cp2').style.display=m==='double'?'contents':'none';$('v2_lossrow').style.display=m==='simple'?'none':'flex';},50)));
  window.v2_refresh=refresh;
}

/* ---------- Cu/Cc label ---------- */
window.v2CuLabel=function(Cu,Cc,gd){
  if(isNaN(Cu)||isNaN(Cc))return 'N/A — Cu/Cc unavailable';
  const g=(mm)=>{const d=(gd||[]).find(x=>Math.abs(x.mm-mm)<1e-9);return d?d.pass:NaN;};
  const p4=g(4.75),p200=g(0.075), ccOk=Cc>=1&&Cc<=3;
  if(!isNaN(p4)&&!isNaN(p200)){
    const gravel=100-p4, sand=p4-p200;
    if(gravel>sand) return (Cu>=4&&ccOk)?'Well-Graded (GW) — Cu≥4':'Poorly-Graded (GP)';
    return (Cu>=6&&ccOk)?'Well-Graded (SW) — Cu≥6':'Poorly-Graded (SP)';
  }
  if(Cu>=6&&ccOk)return 'Well-Graded (GW/SW)';
  if(Cu>=4&&Cu<6&&ccOk)return 'Cu 4–6: Well-Graded لو الزلط هو الغالب (GW) فقط — الرمل لازم Cu≥6';
  return 'Poorly-Graded (GP/SP)';
};

/* ---------- A4 fit (scale to fill one page) ---------- */
window.v2Fit=function(root,pageWmm,pageHmm,pre){
  const mm=96/25.4; let lo=0.4,hi=2.0;
  const h=z=>{root.style.width=(pageWmm/z)+'mm';if(pre)pre();return root.offsetHeight;};
  for(let i=0;i<18;i++){const z=(lo+hi)/2; if(h(z)*z<=pageHmm*mm)lo=z; else hi=z;}
  const z=lo; h(z);
  root.style.transformOrigin='top left'; root.style.transform='scale('+z.toFixed(4)+')';
  return z;
};
window.v2ChartImg=function(w,h){
  const cd=window.__v2cd||[]; if(!cd.length||!window.Plotly)return Promise.resolve(null);
  const off=document.createElement('div'); off.style.cssText='position:fixed;left:-9999px;top:0;width:'+w+'px;height:'+h+'px;background:#fff;z-index:-1';document.body.appendChild(off);
  const L=_buildReportChartLayout(cd);
  return Plotly.newPlot(off,[L.trace],Object.assign({},L.layout,{width:w,height:h,autosize:false}),{staticPlot:true,displayModeBar:false})
   .then(()=>Plotly.toImage(off,{format:'png',width:w,height:h,scale:2})).then(u=>{off.remove();return u;}).catch(()=>{off.remove();return null;});
};
window.v2PrintDoc=function(innerHtml,title,dir){
  const css='@page{size:A4 portrait;margin:5mm}*{box-sizing:border-box}html,body{margin:0;padding:0;background:#fff;color:#111;font-family:Segoe UI,Tahoma,Arial,sans-serif}'+
   'body{width:200mm;height:287mm;overflow:hidden;position:relative}#v2root{position:absolute;left:0;top:0;font-size:7.5pt;padding:0}'+
   'table{border-collapse:collapse}img{max-width:100%}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}';
  const scr='('+function(){
    window.addEventListener('load',function(){
      var r=document.getElementById('v2root');
      var host=(window.opener&&window.opener.v2Fit)?window.opener:window;
      var box=r.querySelector('[data-v2box]'),img=box?box.querySelector('img'):null;
      function pre(){
        if(!box)return; box.style.height='0px';
        var rc=box.parentElement,row=rc.parentElement,lh=0;
        for(var i=0;i<row.children.length;i++){if(row.children[i]!==rc)lh=Math.max(lh,row.children[i].offsetHeight);}
        var used=0;for(var j=0;j<rc.children.length;j++){if(rc.children[j]!==box)used+=rc.children[j].offsetHeight;}
        box.style.height=Math.max(lh-used,120)+'px';
      }
      function fin(){ if(!window.__V2_TEST)setTimeout(function(){window.print();},400); }
      var go=function(){
        var z=host.v2Fit(r,200,287,pre); window.__fitz=z;
        if(box&&host.v2ChartImg){
          host.v2ChartImg(Math.round(box.clientWidth),Math.round(box.clientHeight)).then(function(u){
            if(u&&img){img.onload=img.onerror=fin;img.src=u;} else fin();
          });
        } else fin();
      };
      var imgs=document.images,n=imgs.length,d=0;
      if(!n)return go();
      for(var i=0;i<n;i++){ if(imgs[i].complete){if(++d==n)go();} else {imgs[i].onload=imgs[i].onerror=function(){if(++d==n)go();};} }
    });
  }.toString()+')()';
  return '<!DOCTYPE html><html dir="'+(dir||'ltr')+'"><head><meta charset="UTF-8"><title>'+title+'</title><style>'+css+'</style><script>'+scr+'<\/script></head><body><div id="v2root">'+innerHtml+'</div></body></html>';
};

function init(){
  build();
  wrap('calculate','double'); wrap('s1_calculate','single'); wrap('ss_calculate','simple');
  /* A4 print for the main report */
  const origPrint=window.printReport;
  window.printReport=function(){
    syncReport(); updateReportTable();
    const mode=_rptActiveTab();
    let cd=mode==='simple'?[...(_ssGradData||[])]:mode==='single'?[...(_s1GradData||[])]:[...(_gradData||[])];
    cd.sort((a,b)=>b.mm-a.mm); window.__v2cd=cd;
    const open=src=>{
      const el=$('a4Report').cloneNode(true); el.removeAttribute('id'); el.style.cssText='background:#fff;border:0;box-shadow:none;margin:0;padding:0;max-width:none;border-radius:0';
      const live=el.querySelector('#reportChartDiv');
      if(live){ if(src){const im=document.createElement('img');im.src=src;im.style.cssText='position:absolute;left:0;top:0;width:100%;height:100%;object-fit:fill';const bx=live.parentElement;bx.setAttribute('data-v2box','1');bx.style.cssText='position:relative;overflow:hidden;border:0.5px solid #ccc;border-radius:3px;background:#fff;height:90mm';live.replaceWith(im);} else live.innerHTML='<div style="text-align:center;padding:20mm;color:#aaa">⚠ Chart not available — شغّل الحساب</div>';}
      const w=window.open('','_blank','width=900,height=1200'); if(!w){alert('يرجى السماح بالنوافذ المنبثقة لطباعة التقرير');return;}
      w.document.write(window.v2PrintDoc(el.outerHTML,'ASTM D6913 Report','ltr')); w.document.close(); w.focus();
    };
    if(cd.length&&window.Plotly){
      const off=document.createElement('div'); off.style.cssText='position:fixed;left:-9999px;top:0;width:900px;height:500px;background:#fff;z-index:-1';document.body.appendChild(off);
      const {trace,layout}=_buildReportChartLayout(cd);
      Plotly.newPlot(off,[trace],Object.assign({},layout,{width:900,height:500,autosize:false}),{staticPlot:true,displayModeBar:false})
       .then(()=>Plotly.toImage(off,{format:'png',width:900,height:500})).then(u=>{document.body.removeChild(off);open(u);}).catch(()=>{try{document.body.removeChild(off)}catch(e){}open(null);});
    } else open(null);
  };
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
(function(){
  const oo=window.open;
  window.open=function(a,b,c){
    const real=oo.apply(window,arguments);
    if(!real||!c||String(c).indexOf('width=960')<0)return real;
    return {document:{write:function(h){const a1=h.indexOf('<div id="rpt">'),b1=h.lastIndexOf('</div>\n<script>');const inner=(a1>=0&&b1>a1)?h.slice(a1+14,b1):h;real.document.write(window.v2PrintDoc(inner,'ASTM D6913 Report','rtl'));},close:function(){real.document.close();}},focus:function(){real.focus();}};
  };
})();

