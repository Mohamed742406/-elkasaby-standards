/* ══════════════════════════════════════════════════════════════════
   قشرة المنصة: شريط التبويبات + كود العينة المشترك
   التبويبات 2 و3 و4 هي منصات محمد الأصلية بالحرف (ملفات منسوخة كما هي)
   ══════════════════════════════════════════════════════════════════ */
const LS='qlp_state_v1';
const BRIDGE='qlp_bridge_v1';

let ST={code:'',project:'',client:'',date:''};
/* الاختبارات المطلوبة: 1 = مطلوب، 0 = مش مطلوب (مايتحسبش ناقص ومايمنعش حاجة) */
let REQ={g:1,a:1,p:1,c:1};
const REQ_IDS={g:['rq-g','sq-g'],a:['rq-a','sq-a'],p:['rq-p','sq-p'],c:['rq-c','sq-c']};
function syncReqUI(){
  Object.keys(REQ_IDS).forEach(k=>REQ_IDS[k].forEach(id=>{ const el=document.getElementById(id); if(el) el.checked=!!REQ[k]; }));
}
function saveReq(){ ST.req={g:REQ.g,a:REQ.a,p:REQ.p,c:REQ.c}; try{ localStorage.setItem(LS,JSON.stringify(ST)); }catch(e){} }
function setReq(k,on){
  REQ[k]=on?1:0;
  syncReqUI(); saveReq();
  clearMarks();
  refreshResults();
  if($('p-log')&&$('p-log').classList.contains('active')) renderLog();
}

const FRAMES={
  gradation:{el:'f-gradation',code:['sampleNo'],proj:['projectName'],client:['clientName'],
             date:['sampleDate','testDate']},
  atterberg:{el:'f-atterberg',code:['sampleId'],proj:['projName'],client:['clientName'],
             date:['sampleDate','testDate']},
  proctor:{el:'f-proctor',code:['sampleNo1557','sampleNo698'],proj:['projectName1557','projectName698'],
           client:['clientName1557','clientName698'],
           date:['testDate1557','testDate698','dateReceived1557','dateReceived698']}
};

const $=id=>document.getElementById(id);
function docOf(key){
  try{ const f=$(FRAMES[key].el); const d=f&&f.contentDocument; return (d&&d.body)?d:null; }catch(e){ return null; }
}
function setField(doc,ids,val){
  if(!doc||!ids) return 0;
  let n=0;
  ids.forEach(id=>{
    const el=doc.getElementById(id);
    if(!el) return;
    el.value=val;
    el.dispatchEvent(new Event('input',{bubbles:true}));
    el.dispatchEvent(new Event('change',{bubbles:true}));
    n++;
  });
  return n;
}
function applyToAll(quiet){
  ST={code:$('code').value.trim(),project:$('proj').value.trim(),client:$('client').value.trim(),date:$('date').value,
      req:{g:REQ.g,a:REQ.a,p:REQ.p,c:REQ.c}};
  localStorage.setItem(LS,JSON.stringify(ST));
  Object.keys(FRAMES).forEach(k=>{
    const d=docOf(k); if(!d) return;
    setField(d,FRAMES[k].code,ST.code);
    setField(d,FRAMES[k].proj,ST.project);
    setField(d,FRAMES[k].client,ST.client);
    setField(d,FRAMES[k].date,ST.date);
  });
  renderSummary();
  updateMini();
  if(!quiet) flash('الكود وبيانات العينة اتكتبوا في التبويبات');
}
function onCode(){ ST.code=$('code').value.trim(); clearMarks(); applyToAll(); }
function onMeta(){ clearMarks(); applyToAll(); }

/* ── طي/فتح شريط بيانات العينة ── */
function updateMini(){
  const c=$('code')?$('code').value.trim():'';
  const mc=$('miniCode'); if(mc) mc.textContent=c||'—';
  const parts=[];
  if($('proj')&&$('proj').value.trim()) parts.push($('proj').value.trim());
  if($('client')&&$('client').value.trim()) parts.push($('client').value.trim());
  if($('date')&&$('date').value) parts.push($('date').value);
  const mm=$('miniMeta'); if(mm) mm.textContent=parts.join(' · ');
}
function toggleBar(force){
  const cur=document.body.classList.contains('bar-collapsed');
  const col=(typeof force==='boolean')?force:!cur;
  document.body.classList.toggle('bar-collapsed',col);
  const b=$('barToggle'); if(b) b.textContent=col?'▴ بيانات العينة':'▾ إخفاء البيانات';
  try{ localStorage.setItem(LS+'_bar',col?'1':'0'); }catch(e){}
  updateMini();
}

/* ── قراءة نتائج كل تبويب من داخل المنصات نفسها ── */
function numOf(txt){
  if(txt===null||txt===undefined) return NaN;
  const m=String(txt).replace(/[^\d.\-]/g,' ');
  const v=parseFloat(m);
  return isFinite(v)?v:NaN;
}
function readGradation(){
  const d=docOf('gradation'); if(!d) return null;
  const w=d.defaultView||{};
  const out={rows:[],p4:NaN,p200:NaN,p10:NaN,p40:NaN,cu:NaN,cc:NaN,d10:NaN,d30:NaN,d60:NaN,uscs:'',uscsName:'',aashto:'',gi:''};
  /* 1) جدول الملخص — وضع Double Sieve و Single Sieve */
  const rows=[];
  d.querySelectorAll('#summaryBody tr, #s1_summaryBody tr').forEach(tr=>{
    const td=tr.querySelectorAll('td');
    if(td.length<4) return;
    const mm=numOf(td[1].textContent), pass=numOf(td[3].textContent);
    if(isFinite(mm)&&isFinite(pass)) rows.push({mm,pass});
  });
  d.querySelectorAll('#ss_tbody tr').forEach(tr=>{
    const td=tr.querySelectorAll('td');
    if(td.length<5) return;
    const mm=numOf(td[1].textContent), pass=numOf(td[4].textContent);
    if(isFinite(mm)&&isFinite(pass)) rows.push({mm,pass});
  });
  if(!rows.some(r=>r.pass>0)) rows.length=0;   /* مفيش بيانات: كل النسب صفر */
  out.rows=rows;
  /* 2) دوال المنصة نفسها (أدق: تراعي قواعد الحذف والقص) */
  const apiPass=(mm)=>{
    const r=rows.find(x=>Math.abs(x.mm-mm)<0.001); if(r) return r.pass;
    const fns=['getCombinedPassing','s1_getCombinedPassing','ss_getPass'];
    for(const fn of fns){
      try{ if(typeof w[fn]==='function'){ const v=w[fn](mm); if(isFinite(v)) return v; } }catch(e){}
    }
    return NaN;
  };
  out.p4=apiPass(4.75); out.p200=apiPass(0.075); out.p10=apiPass(2); out.p40=apiPass(0.425);
  if(!rows.length && !(out.p4>0||out.p200>0||out.p10>0||out.p40>0)){ out.p4=out.p200=out.p10=out.p40=NaN; }
  const g=ids=>{ for(const id of ids){ const e=d.getElementById(id); const v=e?numOf(e.textContent):NaN; if(isFinite(v)) return v; } return NaN; };
  out.p19=apiPass(19);
  out.d10=g(['d10_val','s1_d10_val','ss_d10']); out.d30=g(['d30_val','s1_d30_val','ss_d30']); out.d60=g(['d60_val','s1_d60_val','ss_d60']);
  out.cu=g(['cu_val','s1_cu_val','ss_cu']); out.cc=g(['cc_val','s1_cc_val','ss_cc']);
  /* استنتاج D10/D30/D60 من النسب لو المنصة مش عارضاهم */
  const dx=(pct)=>{
    const arr=rows.filter(r=>isFinite(r.pass)&&r.pass>0&&r.mm>0).slice().sort((x,y)=>x.mm-y.mm);
    for(let i=0;i<arr.length-1;i++){
      const a1=arr[i], b1=arr[i+1];
      if(a1.pass<=pct && b1.pass>=pct && b1.pass>a1.pass){
        const t=(pct-a1.pass)/(b1.pass-a1.pass);
        return Math.pow(10, Math.log10(a1.mm)+t*(Math.log10(b1.mm)-Math.log10(a1.mm)));
      }
    }
    return NaN;
  };
  if(!isFinite(out.d10)) out.d10=dx(10);
  if(!isFinite(out.d30)) out.d30=dx(30);
  if(!isFinite(out.d60)) out.d60=dx(60);
  if(!isFinite(out.cu)&&isFinite(out.d10)&&out.d10>0&&isFinite(out.d60)) out.cu=out.d60/out.d10;
  if(!isFinite(out.cc)&&isFinite(out.d10)&&out.d10>0&&isFinite(out.d30)&&isFinite(out.d60)&&out.d60>0) out.cc=(out.d30*out.d30)/(out.d60*out.d10);
  /* 3) التصنيف: بنستخدم دوال المنصة نفسها (D2487 / M145) — نفس النتيجة في أي وضع */
  const cls=sel=>{
    const el=d.querySelector(sel);
    if(!el) return {sym:'',name:''};
    const b=el.querySelector('.class-badge'), n=el.querySelector('.class-name');
    if(b) return {sym:(b.textContent||'').trim(), name:n?(n.textContent||'').trim():''};
    const t=(el.textContent||'').trim();
    return {sym:'', name:t};
  };
  const valOf=ids=>{ for(const id of ids){ const e=d.getElementById(id); if(!e) continue; const v=numOf(e.value!==undefined?e.value:e.textContent); if(isFinite(v)) return v; } return NaN; };
  const ll=valOf(['ll','ss_ll']), pl=valOf(['pl','ss_pl']);
  out.ll=ll; out.pl=pl;
  const getter=mm=>apiPass(mm);
  try{
    if(typeof w.uscsClassify==='function'&&isFinite(out.p200)){
      const u=w.uscsClassify({p200:out.p200,p4:out.p4,ll:ll,pl:pl,isNP:false,peat:false,Cu:out.cu,Cc:out.cc});
      if(u&&u.symbol){ out.uscs=u.symbol; out.uscsName=u.name||''; }
    }
  }catch(e){}
  if(!out.uscs){ let u=cls('#classResultBox'); if(!u.sym) u=cls('#s1_classResultBox'); out.uscs=u.sym||''; out.uscsName=u.name||''; }
  try{
    if(typeof w.classifyAASHTO==='function'&&isFinite(out.p200)){
      const t=w.classifyAASHTO(getter,ll,pl,false);
      if(t&&t.symbol&&t.symbol!=='—'){ out.aashto=t.symbol; out.aashtoName=t.name||''; out.gi=(t.gi==='—'?'':String(t.gi)); }
    }
  }catch(e){}
  if(!out.aashto){
    const a2=cls('#aashtoResultBox'); const a3=(a2&&a2.sym)?a2:cls('#s1_aashtoResultBox');
    out.aashto=(a3&&a3.sym)||'';
    const giEl=d.querySelector('#aashtoResultBox')||d.querySelector('#s1_aashtoResultBox');
    if(giEl){ const m=giEl.textContent.match(/GI\s*=\s*(\d+)/); out.gi=m?m[1]:''; }
  }
  return out;
}
function readAtterberg(){
  const d=docOf('atterberg'); if(!d) return null;
  const txt=id=>{ const e=d.getElementById(id); return e?e.textContent.trim():''; };
  return {ll:numOf(txt('llResultDisplay')),pl:numOf(txt('rpt_PL')),pi:numOf(txt('rpt_PI')),
          llRaw:txt('llResultDisplay')};
}
function readProctor(){
  const d=docOf('proctor'); if(!d) return null;
  /* صندوق النتيجة في منصة البروكتور بيحط كل رقم في span.rb-val
     (الكثافة الجافة القصوى، وبعدها الرطوبة المثلى) — مش نص «MDD = ...» */
  const boxVals=id=>{
    const el=d.getElementById(id); if(!el) return [NaN,NaN];
    const v=[...el.querySelectorAll('.rb-val')].map(x=>numOf(x.textContent));
    return [isFinite(v[0])?v[0]:NaN, isFinite(v[1])?v[1]:NaN];
  };
  const main=[NaN,NaN];
  for(const p of ['1557','698']){
    const v=boxVals('resultBox'+p);
    if(isFinite(v[0])){ main[0]=v[0]; main[1]=v[1]; break; }
  }
  let corr=[NaN,NaN];
  for(const p of ['1557','698']){
    const v=boxVals('resultBoxCorrected'+p);
    if(isFinite(v[0])){ corr=v; break; }
  }
  const raw=(d.getElementById('resultBox1557')||{}).textContent||'';
  return {mdd:main[0], omc:main[1], mddCorr:corr[0], omcCorr:corr[1], raw:raw};
}
/* ══════════════════ ربط التبويبات ببعضها ══════════════════
   كل رقم بيتكرر في أكتر من تبويب بيتسحب من مصدره:
   1) أتربيرج D4318 ← التدرج D6913 (LL و PL)
   2) التدرج D6913 ← البروكتور D1557/D698 (Pc بتاعة تصحيح D4718 حسب منخل الطريقة،
      والمار No.200، والتصنيف، و LL/PI)
   3) التدرج + أتربيرج ← التصنيف (عن طريق qlp_bridge_v1)
   القاعدة: الرقم اللي المستخدم كتبه بإيده مانلمسوش. الرقم اللي سحبناه إحنا بنحدّثه
   لما المصدر يتغير. زرار «مزامنة بين التبويبات» بيفرض السحب (force). */
const PC_SIEVE={
  A:{mm:4.75,label:'No. 4 (4.75 مم)'},
  B:{mm:9.5, label:'3/8 بوصة (9.5 مم)'},
  C:{mm:19,  label:'3/4 بوصة (19 مم)'}
};
/* نفس افتراضي منصة البروكتور: 1557 = C و 698 = A */
const PROC_METHOD_DEFAULT={'1557':'C','698':'A'};
function procMethod(dp,p){
  let v='';
  try{ const el=dp.getElementById('compactionMethod'+p); v=el?String(el.value||'').trim().toUpperCase():''; }catch(e){}
  return PC_SIEVE[v]?v:(PROC_METHOD_DEFAULT[String(p)]||'C');
}
/* نسبة المار من منخل معيّن حسب التدرج المحسوب في التبويب */
function gradPassing(g,mm){
  if(!g) return NaN;
  if(Array.isArray(g.rows)){
    const r=g.rows.find(x=>isFinite(x.mm)&&Math.abs(x.mm-mm)<0.02);
    if(r&&isFinite(r.pass)) return r.pass;
  }
  if(Math.abs(mm-4.75)<0.01&&isFinite(g.p4)) return g.p4;
  if(Math.abs(mm-19)<0.01&&isFinite(g.p19)) return g.p19;
  return NaN;
}
/* بيكتب رقم مسحوب من تبويب تاني، ويسيبه لو المستخدم عدّله بإيده */
function autoSet(doc,id,val,force){
  if(!doc) return false;
  const el=doc.getElementById(id); if(!el) return false;
  const v=String(val==null?'':val).trim();
  if(v==='') return false;
  const cur=String(el.value==null?'':el.value).trim();
  const auto=(el.dataset&&el.dataset.auto!=null)?String(el.dataset.auto):'';
  if(!force && cur!=='' && cur!==auto) return false;      /* مكتوب بإيده — مانلمسوش */
  if(cur===v){ if(el.dataset) el.dataset.auto=v; return false; }
  el.value=v;
  if(el.dataset) el.dataset.auto=v;
  try{ el.dispatchEvent(new Event('input',{bubbles:true})); el.dispatchEvent(new Event('change',{bubbles:true})); }catch(e){}
  return true;
}
/* سطر صغير تحت الخانة يقول الرقم جاي منين */
function linkNote(doc,id,host,text,after){
  if(!doc||!host||!host.parentNode) return;
  let el=doc.getElementById(id);
  if(!el){
    el=doc.createElement('div'); el.id=id;
    el.style.cssText='font-size:11px;line-height:1.65;margin:6px 0 0;padding:5px 8px;border-radius:6px;background:#eef4ff;border:1px solid #cddcf5;color:#1b3a6b;font-weight:700';
    if(after) host.parentNode.insertBefore(el,host.nextSibling);
    else host.parentNode.insertBefore(el,host);
  }
  if(el.textContent!==text) el.textContent=text;
}
function syncLinks(force){
  const dg=docOf('gradation'), dp=docOf('proctor');
  let dc=null;
  try{ const cf=$('f-classification'); dc=(cf&&cf.contentDocument&&cf.contentDocument.body)?cf.contentDocument:null; }catch(e){}
  const did=[];
  const a=readAtterberg(), g=readGradation();
  /* 1) أتربيرج ← التدرج */
  if(dg&&a&&isFinite(a.ll)){
    let n=0;
    if(autoSet(dg,'ll',a.ll,force)) n++;
    if(isFinite(a.pl)&&autoSet(dg,'pl',a.pl,force)) n++;
    if(autoSet(dg,'ss_ll',a.ll,force)) n++;
    if(isFinite(a.pl)&&autoSet(dg,'ss_pl',a.pl,force)) n++;
    if(n) did.push('LL/PL للتدرج');
  }
  if(dg){
    const host=dg.getElementById('ll')?dg.getElementById('ll').closest('.seg'):null;
    const hasLL=!!(a&&isFinite(a.ll));
    if(host) linkNote(dg,'qlpNoteLL',host,hasLL
      ? '🔗 حد السيولة LL وحد اللدونة PL مسحوبين أوتوماتيك من تبويب أتربيرج D4318 — تقدر تعدّلهم بإيدك هنا.'
      : '🔗 حد السيولة LL وحد اللدونة PL بيتسحبوا أوتوماتيك من تبويب أتربيرج D4318 أول ما تحسبهم هناك.','after');
  }
  /* 2) التدرج ← البروكتور (بما فيه تصحيح D4718) */
  if(dp&&g&&isFinite(g.p200)){
    let n=0;
    ['1557','698'].forEach(p=>{
      const method=procMethod(dp,p), sv=PC_SIEVE[method];
      const pass=gradPassing(g,sv.mm);
      const pc=isFinite(pass)?Math.round((100-pass)*10)/10:NaN;
      if(isFinite(pc)&&autoSet(dp,'pcVal'+p,pc.toFixed(1),force)) n++;
      const pass19=gradPassing(g,19);
      if(isFinite(pass19)) autoSet(dp,'percentRetained34in'+p,(100-pass19).toFixed(1),force);
      autoSet(dp,'percentPassingNo200'+p,g.p200.toFixed(1),force);
      if(a&&isFinite(a.ll)) autoSet(dp,'liquidLimit'+p,String(Math.round(a.ll)),force);
      if(a&&isFinite(a.pi)) autoSet(dp,'plasticityIndex'+p,String(Math.round(a.pi)),force);
      if(g.uscs&&g.uscs!=='—') autoSet(dp,'soilClassification'+p,g.uscs+(g.uscsName?(' - '+g.uscsName):''),force);
      if(g.aashto&&g.aashto!=='—') autoSet(dp,'aashtoClass'+p,g.aashto,force);
      /* سطر المصدر تحت جدول تصحيح D4718 */
      const tb=dp.getElementById('d4718Table'+p);
      const pcEl=dp.getElementById('pcVal'+p);
      const cur=pcEl?String(pcEl.value||'').trim():'';
      const auto=(pcEl&&pcEl.dataset&&pcEl.dataset.auto!=null)?String(pcEl.dataset.auto):'';
      const manual=(cur!==''&&cur!==auto);
      let msg;
      if(!isFinite(pc)){
        msg='مفيش تدرج محسوب للعينة دي — اكتب Pc بإيدك. منخل التصحيح للطريقة '+method+' هو '+sv.label+'.';
      }else if(manual){
        msg='Pc = '+cur+'% مكتوبة بإيدك. اللي جاي من التدرج (المار من '+sv.label+') = '+pass.toFixed(1)+'% يعني Pc = '+pc.toFixed(1)+'% — امسح الخانة لو عايز ترجع لرقم التدرج.';
      }else{
        msg='Pc مسحوبة من تدرج العينة '+(ST.code||'(بدون كود)')+': المار من '+sv.label+' = '+pass.toFixed(1)+'% ← المحجوز Pc = '+pc.toFixed(1)+'% ، والناعم Pf = '+(100-pc).toFixed(1)+'% (الطريقة '+method+'). تقدر تعدّلها بإيدك.';
      }
      if(tb) linkNote(dp,'qlpNotePc'+p,tb,'🔗 '+msg,'after');
    });
    if(n) did.push('نسب التدرج للبروكتور');
  }
  /* 3) سطر المصدر في تبويب التصنيف */
  if(dc&&dc.body){
    linkNote(dc,'qlpNoteCls',dc.body.firstChild,'🔗 الأرقام دي مسحوبة أوتوماتيك من تبويب التدرج D6913 (مار No.4 وNo.10 وNo.40 وNo.200 و Cu و Cc) ومن تبويب أتربيرج D4318 (LL و PL).','before');
  }
  return did;
}
/* زرار «مزامنة بين التبويبات»: بيفرض السحب حتى لو فيه رقم مكتوب بإيد المستخدم */
function syncChain(){
  const did=syncLinks(true);
  try{ recalcAll(); }catch(e){}
  refreshResults();
  flash(did.length?('تمت المزامنة: '+did.join(' · ')):'مفيش بيانات كفاية للمزامنة');
}
function refreshResults(){
  let g=null,a=null,p=null;
  /* أول حاجة: اسحب الأرقام اللي جاية من تبويب تاني (لو المصدر فيه بيانات) */
  try{ syncLinks(false); }catch(e){}
  try{ g=readGradation(); }catch(e){}
  try{ a=readAtterberg(); }catch(e){}
  try{ p=readProctor(); }catch(e){}
  const bridge={code:ST.code,project:ST.project,client:ST.client,date:ST.date,
                grad:g?{p4:g.p4,p200:g.p200,p10:g.p10,p40:g.p40,cu:g.cu,cc:g.cc,d10:g.d10,d30:g.d30,d60:g.d60,
                        uscs:g.uscs,uscsName:g.uscsName,aashto:g.aashto,gi:g.gi}:null,
                att:a?{ll:a.ll,pl:a.pl,pi:a.pi}:null,
                proc:p?{mdd:p.mdd,omc:p.omc,mddCorr:p.mddCorr}:null};
  localStorage.setItem(BRIDGE,JSON.stringify(bridge));
  const cl0=readClassification();
  window.__RES={g,a,p,cls:cl0};
  renderSummary();
  try{ const cf=$('f-classification'); if(cf&&cf.contentWindow) cf.contentWindow.postMessage({type:'bridge'},'*'); }catch(e){}
  setTimeout(()=>{ try{ window.__RES.cls=readClassification(); renderSummary(); }catch(e){} },150);
}
function renderSummary(){
  const R=window.__RES||{};
  const g=R.g,a=R.a,p=R.p;
  $('sumCode').textContent=ST.code?('كود العينة: '+ST.code):'مفيش كود';
  const parts=[];
  if(ST.project) parts.push('المشروع: '+ST.project);
  if(ST.client) parts.push('العميل: '+ST.client);
  if(ST.date) parts.push('التاريخ: '+ST.date);
  $('sumMeta').textContent=parts.length?parts.join('  ·  '):'اكتب بيانات العينة فوق';
  const rows=[
    {k:'g',t:'gradation',nm:'التدرج D6913',
     vals:(g&&isFinite(g.p200))?[['مار No.4',fmt(g.p4,1)+'%'],['مار No.200',fmt(g.p200,1)+'%'],['Cu',fmt(g.cu,2)],['Cc',fmt(g.cc,2)]]:null},
    {k:'a',t:'atterberg',nm:'أتربيرج D4318',
     vals:(a&&isFinite(a.ll))?[['LL',fmt(a.ll,1)],['PL',fmt(a.pl,1)],['PI',fmt(a.pi,1)]]:null},
    {k:'p',t:'proctor',nm:'البروكتور D1557/D698',
     vals:(p&&isFinite(p.mdd))?[['MDD',fmt(p.mdd,3)],['OMC',fmt(p.omc,1)+'%'],['مصححة',fmt(p.mddCorr,3)]]:null},
    {k:'c',t:'classification',nm:'التصنيف D2487 / M145',
     vals:(R.cls&&(R.cls.uscs||R.cls.aashto))?[['USCS',R.cls.uscs||'—'],['AASHTO',R.cls.aashto||'—'],['GI',R.cls.gi||'—']]:null}
  ];
  $('sumRows').innerHTML=rows.map(r=>{
    const req=!!REQ[r.k];
    const cls=!req?' off':(r.vals?' done':'');
    const pill=!req?'<span class="pill nr">مش مطلوب</span>':(r.vals?'<span class="pill g">محسوب</span>':'<span class="pill warn">ناقص</span>');
    const vals=!req?'<span class="mut">مش مطلوب في العينة دي — علّم «'+r.nm.split(' ')[0]+'» من «الاختبارات المطلوبة» لو هيتحسب</span>'
                   :(r.vals?r.vals.map(v=>'<span>'+v[0]+' <b>'+v[1]+'</b></span>').join(''):'<span class="mut">لسه مفيش نتيجة — افتح التبويب واحسب</span>');
    return '<div class="row'+cls+'">'+
      '<div class="nm">'+r.nm+'</div>'+
      '<div class="vals">'+vals+'</div>'+
      '<div class="ract">'+pill+
        '<button class="btn" onclick="show(\''+r.t+'\')">افتح</button></div>'+
    '</div>';
  }).join('');
  $('sumNote').textContent=(g||a||p)?'لو النتيجة مش ظاهرة، اضغط «تحديث النتائج» بعد ما تحسب في التبويب.':'اكتب كود العينة فوق واضغط «تطبيق على التبويبات»، وبعدها اشتغل في أي تبويب وارجع هنا واضغط «تحديث النتائج».';
}
function fmt(n,d){ return (typeof n==='number'&&isFinite(n)?Number(n).toFixed(d):'—'); }

function show(t){
  document.querySelectorAll('.pane').forEach(p=>p.classList.remove('active'));
  document.querySelectorAll('#tabs button').forEach(b=>{
    const on=(b.dataset.t===t);
    b.classList.toggle('active',on);
    if(on && b.scrollIntoView) { try{ b.scrollIntoView({inline:'center',block:'nearest'}); }catch(e){} }
  });
  const pane=$('p-'+t); if(pane) pane.classList.add('active');
  if(t==='log'){ renderLog(); try{ logStatusUI(); }catch(e){} }
  if(t!=='summary' && t!=='log') setTimeout(refreshResults,150);
}
/* ── الطباعة ──
   Chrome بيعمل print() على الصفحة الأم لو اتنادت من iframe، فالطباعة بتتم
   في نافذة مستقلة فيها نسخة من تبويب المنصة نفسه (بالحقول والقيم الحالية)
   من غير شريط المنصة. */
const RECALC={
  gradation:['calculate','s1_calculate','ss_calculate'],
  atterberg:['calcPL','updateReport'],
  proctor:[['calcAll','1557'],['calcAll','698']],
  classification:[]
};

/* ══════════════════ كليشيه المختبر (هيدر/فوتر للطباعة) ══════════════════ */
const LH_KEY='qlp_letterhead_v1';
let LH={h:null,f:null};
function lhRead(){ try{ const o=JSON.parse(localStorage.getItem(LH_KEY)||'{}'); return {h:o.h||null,f:o.f||null}; }catch(e){ return {h:null,f:null}; } }
function lhWrite(o){
  LH=o;
  try{ localStorage.setItem(LH_KEY,JSON.stringify(o)); return true; }
  catch(e){ flash('الصور كبيرة على التخزين — جرّب صورة أصغر'); return false; }
}
function openLH(){ renderLH(); $('lhModal').classList.add('on'); }
function closeLH(){ $('lhModal').classList.remove('on'); }
function renderLH(){
  ['h','f'].forEach(k=>{
    const box=$('lhPrev-'+k); if(!box) return;
    box.innerHTML=LH[k]?'<img src="'+LH[k].src+'" alt="">':'مفيش صورة';
  });
  const st=$('lhStatus');
  if(st){
    const parts=[];
    parts.push(LH.h?'<b>هيدر محفوظ</b>':'هيدر: مفيش');
    parts.push(LH.f?'<b>فوتر محفوظ</b>':'فوتر: مفيش');
    st.innerHTML=parts.join(' · ');
  }
}
/* تقليل حجم الصورة قبل التخزين (أقصى عرض 1800px، JPEG) */
function lhPick(input,which){
  const file=input.files&&input.files[0];
  if(!file) return;
  if(!/^image\//.test(file.type)){ flash('اختار صورة (JPG أو PNG)'); return; }
  const fr=new FileReader();
  fr.onload=()=>{
    const im=new Image();
    im.onload=()=>{
      const maxW=1800;
      const scale=Math.min(1, maxW/im.naturalWidth);
      const w=Math.round(im.naturalWidth*scale), h=Math.round(im.naturalHeight*scale);
      const cv=document.createElement('canvas'); cv.width=w; cv.height=h;
      const ctx=cv.getContext('2d');
      ctx.fillStyle='#fff'; ctx.fillRect(0,0,w,h);
      ctx.drawImage(im,0,0,w,h);
      let src;
      try{ src=cv.toDataURL('image/jpeg',0.85); }catch(e){ src=fr.result; }
      const o=lhRead(); o[which]={src:src,w:im.naturalWidth,h:im.naturalHeight};
      if(lhWrite(o)){ renderLH(); flash(which==='h'?'اتحفظت صورة الهيدر':'اتحفظت صورة الفوتر'); }
    };
    im.onerror=()=>flash('الصورة مش مقروءة');
    im.src=fr.result;
  };
  fr.readAsDataURL(file);
  input.value='';
}
function lhClear(which){
  const o=lhRead(); o[which]=null;
  if(lhWrite(o)){ renderLH(); flash('اتشالت الصورة'); }
}
/* الكليشيه: الهيدر في thead والفوتر في tfoot — كده بيتكرروا على كل صفحة
   من غير ما يغطوا أي بيانات (الجدول بيحجز مساحتهم في كل صفحة). */
/* سكربت واحد لكل التقارير: لو الكليشيه زوّد صفحة، صغّر محتوى التقرير بس (الهيدر والفوتر بحجمهم)
   الهدف: نفس عدد صفحات التقرير الأصلي بدون كليشيه — مفيش صفحة زيادة ومفيش فراغ. */
const LHFIT = "(function(){function fit(){try{"
 +"var mm=96/25.4;"
 +"var c=document.querySelector('.lh-content');if(!c)return;"
 +"var hd=document.querySelector('.lh-head'),ft=document.querySelector('.lh-foot');"
 +"var hH=hd?hd.offsetHeight:0,fH=ft?ft.offsetHeight:0;"
 +"var pageH=297*mm-20*mm;"
 +"var avail=pageH-hH-fH-6*mm;"
 +"c.style.zoom='';"
 +"var H=c.scrollHeight;if(!H)return;"
 +"var natural=Math.max(1,Math.ceil(H/pageH));"
 +"var withLH=Math.max(1,Math.ceil(H/avail));"
 +"if(withLH>natural){var z=(natural*avail)/H*0.99;if(z<0.5)z=0.5;c.style.zoom=z;}"
 +"}catch(e){}}"
 +"if(document.readyState==='complete'){fit();}else{window.addEventListener('load',fit);}"
 +"try{fit();}catch(e){}"
 +"window.addEventListener('beforeprint',fit);})();";

function lhWrap(clone, doc){
  const h=LH.h, f=LH.f;
  if(!h&&!f) return;
  const body=clone.querySelector('body'); if(!body) return;
  const head=clone.querySelector('head');
  const mk=t=>doc.createElement(t);
  const img=src=>{ const im=mk('img'); im.src=src; im.className='lh-img'; im.setAttribute('alt',''); return im; };

  /* منصات بتطبع تقريرها في طبقة ثابتة (#a4Report) وبتخفي الباقي: نسيب التقرير لوحده */
  const rep=clone.querySelector('#a4Report');
  if(rep) [...body.children].forEach(ch=>{ if(ch!==rep) ch.remove(); });

  /* ارتفاع الهيدر/الفوتر بعد التمديد لعرض الصفحة (عرض المحتوى 190mm) */
  const contentW=190;
  const hH=h?contentW*(h.h/h.w):0, fH=f?contentW*(f.h/f.w):0;

  if(rep){
    const flow=mk('div'); flow.className='lh-flow';
    if(h){ const d=mk('div'); d.className='lh-head'; d.appendChild(img(h.src)); flow.appendChild(d); }
    const content=mk('div'); content.className='lh-content'; content.appendChild(rep);
    flow.appendChild(content);
    if(f){ const d=mk('div'); d.className='lh-foot'; d.appendChild(img(f.src)); flow.appendChild(d); }
    body.appendChild(flow);

    const st=mk('style'); st.id='lh-style';
    st.textContent='@media print{@page{size:A4 portrait;margin:10mm}'
      +'html,body{background:#fff!important;margin:0!important;padding:0!important;height:auto!important;min-height:0!important;max-height:none!important;overflow:visible!important}'
      +'body *{visibility:visible!important}'
      +'.lh-head{position:fixed;top:0;left:0;right:0;z-index:9}'
      +'.lh-foot{position:fixed;bottom:0;left:0;right:0;z-index:9}'
      +'.lh-img{width:100%;height:auto;display:block}'
      +'.lh-content{padding-top:'+(hH?hH+3:0)+'mm;padding-bottom:'+(fH?fH+3:0)+'mm}'
      +'#a4Report{position:static!important;left:auto!important;top:auto!important;'
      +'width:100%!important;max-width:none!important;box-sizing:border-box!important;'
      +'box-shadow:none!important;border:0!important;border-radius:0!important;margin:0!important;'
      +'padding:0!important}}';
    if(head) head.appendChild(st); else body.appendChild(st);

    const sc=mk('script');
    sc.textContent=LHFIT;
    body.appendChild(sc);
    return;
  }

  /* باقي التبويبات: نفس الطريقة — هيدر وفوتر ثابتين فوق وتحت كل صفحة، والمحتوى بيتصغّر لو زاد */
  const flow=mk('div'); flow.className='lh-flow';
  if(h){ const d=mk('div'); d.className='lh-head'; d.appendChild(img(h.src)); flow.appendChild(d); }
  const content=mk('div'); content.className='lh-content';
  while(body.firstChild) content.appendChild(body.firstChild);
  flow.appendChild(content);
  if(f){ const d=mk('div'); d.className='lh-foot'; d.appendChild(img(f.src)); flow.appendChild(d); }
  body.appendChild(flow);

  const st3=mk('style'); st3.id='lh-style';
  st3.textContent='@media print{@page{size:A4 portrait;margin:10mm}'
    +'html,body{background:#fff!important;margin:0!important;padding:0!important;height:auto!important;min-height:0!important;max-height:none!important;overflow:visible!important}'
    +'.lh-head{position:fixed;top:0;left:0;right:0;z-index:9}'
    +'.lh-foot{position:fixed;bottom:0;left:0;right:0;z-index:9}'
    +'.lh-img{width:100%;height:auto;display:block}'
    +'.lh-content{padding-top:'+(hH?hH+3:0)+'mm;padding-bottom:'+(fH?fH+3:0)+'mm}'
    +'}';
  if(head) head.appendChild(st3); else body.appendChild(st3);

  const sc3=mk('script');
  sc3.textContent=LHFIT;
  body.appendChild(sc3);
}
function buildPrintHTML(t){
  const f=$(FRAMES[t]?FRAMES[t].el:'f-classification');
  const src=f&&f.contentDocument;
  if(!src||!src.documentElement) return null;
  const clone=src.documentElement.cloneNode(true);
  /* 1) نسخ قيم الحقول كـ attributes */
  const live=src.querySelectorAll('input,textarea,select');
  const cl=clone.querySelectorAll('input,textarea,select');
  live.forEach((el,i)=>{
    const c=cl[i]; if(!c) return;
    if(el.type==='checkbox'||el.type==='radio'){
      if(el.checked) c.setAttribute('checked','checked'); else c.removeAttribute('checked');
    }else if(el.tagName==='SELECT'){
      c.querySelectorAll('option').forEach(o=>{ if(o.value===el.value) o.setAttribute('selected','selected'); else o.removeAttribute('selected'); });
    }else{
      c.setAttribute('value', el.value);
    }
  });
  /* 2) الرسومات canvas تتحول صور عشان تطلع في الطباعة */
  const liveCanvas=src.querySelectorAll('canvas');
  const clCanvas=clone.querySelectorAll('canvas');
  liveCanvas.forEach((cv,i)=>{
    const c=clCanvas[i]; if(!c) return;
    try{
      const img=src.createElement('img');
      img.src=cv.toDataURL('image/png');
      img.style.cssText=c.getAttribute('style')||'';
      img.width=cv.width; img.height=cv.height;
      if(c.parentNode) c.parentNode.replaceChild(img,c);
    }catch(e){}
  });
  /* 3) بدون سكربتات: نسخة ثابتة من الشكل اللي على الشاشة بالظبط */
  clone.querySelectorAll('script').forEach(s2=>s2.remove());
  /* 4) أساس للملفات النسبية */
  try{
    const base=src.createElement('base');
    base.href=new URL('.', f.src).href;
    const head=clone.querySelector('head');
    if(head) head.insertBefore(base, head.firstChild);
  }catch(e){}
  try{ lhWrap(clone, src); }catch(e){}
  let html='<!doctype html>'+clone.outerHTML;
  try{ html=qrWrap(html, clone, src, t); }catch(e){}
  return html;
}

/* ===== QR + نشر التقرير ===== */
let LAST_PRINT=null;
function activeTab(){ const b=document.querySelector('#tabs button.active'); return b?b.dataset.t:'summary'; }
function formSnapshot(t){
  const d=docOf(t); const out={};
  if(!d) return out;
  d.querySelectorAll('input[id],select[id],textarea[id]').forEach(el=>{
    if(el.type==='file'||el.type==='password') return;
    if(el.type==='checkbox'||el.type==='radio'){ out[el.id]=!!el.checked; return; }
    out[el.id]=el.value;
  });
  return out;
}
function printMeta(t){
  let res={};
  try{ res=window.__RES||{}; }catch(e){}
  const trim=o=>{ if(!o) return null; const c={}; Object.keys(o).forEach(k=>{ const v=o[k]; if(v!==null&&v!==undefined&&typeof v!=='object') c[k]=v; }); return c; };
  return {code:ST.code, client:ST.client, project:ST.project, date:ST.date,
          style:'تقرير '+t, readings:formSnapshot(t),
          results:{grad:trim(res.g), att:trim(res.a), proc:trim(res.p), cls:res.cls||null}};
}
function qrWrap(html, clone, src, t){
  if(!window.QLV || !QLV.opts().qr) return html;
  const fp=QLV.sha256(html);
  const rec=QLV.recFor(fp);
  const holder=src.createElement('div');
  holder.innerHTML=QLV.qrBlock(rec, fp, 20);
  const block=holder.firstElementChild;
  const target=clone.querySelector('.lh-content') || clone.querySelector('body');
  if(target && block) target.appendChild(block);
  const out='<!doctype html>'+clone.outerHTML;
  LAST_PRINT={html:out, fp:fp, rec:rec, tab:t, meta:printMeta(t)};
  return out;
}
function toggleQR(){
  if(!window.QLV) return;
  const on=!QLV.opts().qr;
  QLV.setQR(on);
  flash(on?'QR على التقرير: مفعّل':'QR على التقرير: مقفول');
  qlStatus();
}
function qlStatus(){
  const el=$('qlState'); if(!el) return;
  if(!window.QLV){ el.textContent=''; return; }
  const qrOn=QLV.opts().qr;
  if(!QLV.cfg().configured){ el.textContent='QR: Firebase مش مضبوط'; return; }
  if(!QLV.signedIn()){ el.textContent='QR: محتاج دخول المعمل الأول'; return; }
  const r=QLV.lastRec();
  el.textContent=(qrOn?'QR على التقرير: مفعّل':'QR على التقرير: مقفول')+' — '+(r?('آخر رقم '+r.id+(r.pub?' (منشور ✓)':'')):'لسه مفيش تقرير منشور');
}
async function publishReport(){
  const t=activeTab();
  const html=buildPrintHTML(t);
  if(!html||!LAST_PRINT){ flash('مفيش تقرير يتنشر'); return; }
  if(!window.QLV || !QLV.cfg().configured){ flash('Firebase مش مضبوط'); return; }
  if(!QLV.signedIn()){ openAuth(); return; }
  flash('بيتنشر...');
  try{
    const r=await QLV.publish(LAST_PRINT);
    flash((r==='exists'?'التقرير منشور بالفعل ✓ ':'اتنشر ✓ ')+LAST_PRINT.rec.id);
  }catch(e){
    const m=String(e&&e.message||e);
    if(m==='not-signed-in'){ openAuth(); return; }
    flash(m==='too-large'?'التقرير كبير أوي على النشر':('النشر فشل — '+m));
  }
  qlStatus();
}
function openAuth(){ const m=$('authModal'); if(!m) return; const s=$('authState'); if(s) s.textContent = (window.QLV&&QLV.signedIn())?('داخل باسم '+QLV.authEmail()):'مش داخل'; m.classList.add('on'); }
function closeAuth(){ const m=$('authModal'); if(m) m.classList.remove('on'); }
async function authEmailDo(){
  const e=($('authEmail')||{}).value||'', p=($('authPass')||{}).value||'';
  const st=$('authState'); if(st) st.textContent='بيدخل...';
  try{ const em=await QLV.signInEmail(e.trim(),p); if(st) st.textContent='داخل باسم '+em; if($('authPass')) $('authPass').value=''; qlStatus(); setTimeout(closeAuth,900); }
  catch(err){ if(st) st.textContent='الدخول فشل — راجع الإيميل والباسورد'; }
}
async function authGoogleDo(){
  const st=$('authState'); if(st) st.textContent='بيفتح جوجل...';
  try{ const em=await QLV.signInGoogle(); if(st) st.textContent='داخل باسم '+em; qlStatus(); setTimeout(closeAuth,900); }
  catch(err){ if(st) st.textContent='دخول جوجل ما تمش — جرّب الإيميل والباسورد'; }
}
function authOut(){ if(window.QLV) QLV.signOut(); const st=$('authState'); if(st) st.textContent='مش داخل'; qlStatus(); }
function buildPrintWindow(t){
  const html=buildPrintHTML(t);
  if(!html) return null;
  const w=window.open('','_print_'+t,'width=1100,height=820,menubar=yes,toolbar=yes,scrollbars=yes');
  if(!w) return null;
  w.document.open();
  w.document.write(html);
  w.document.close();
  return w;
}
function printTabFor(t){
  const w=buildPrintWindow(t);
  if(!w){ alert('المتصفح منع فتح نافذة الطباعة — اسمح بالنوافذ المنبثقة للموقع ده.'); return; }
  setTimeout(()=>{
    const fns=RECALC[t]||[];
    fns.forEach(fn=>{
      try{
        if(Array.isArray(fn)){ if(typeof w[fn[0]]==='function') w[fn[0]](fn[1]); }
        else if(typeof w[fn]==='function') w[fn]();
      }catch(e){}
    });
    setTimeout(()=>{ try{ w.focus(); w.print(); }catch(e){} }, 700);
  }, 900);
}
function printTab(){
  const active=document.querySelector('#tabs button.active');
  const t=active?active.dataset.t:'summary';
  if(t==='summary'){ window.print(); return; }
  printTabFor(t);
}
function flash(msg){
  const d=document.createElement('div');
  d.textContent=msg;
  d.style.cssText='position:fixed;bottom:16px;left:16px;background:#1f8a5f;color:#fff;padding:9px 15px;border-radius:9px;font-size:12.5px;z-index:99;box-shadow:0 4px 14px rgba(0,0,0,.25)';
  document.body.appendChild(d); setTimeout(()=>d.remove(),2000);
}

/* ── بدء التشغيل ── */
/* ══════════════════ سجل العينات ══════════════════ */
const LOG_KEY='qlp_log_v1';

/* ── تخزين السجل ──
   السجل بيتكتب في localStorage، ولو المتصفح رفض الكتابة (مساحة مليانة أو تخزين
   مقفول — بيحصل على الموبايل كتير، وجيت هاب بيعتبر كل المنصات أصل واحد فالمساحة
   مشتركة) بنحتفظ بنسخة في الذاكرة وفي IndexedDB عشان السجل مايفضلش فاضي. */
let MEM_LOG=null;                        /* نسخة الشاشة من السجل */
const LOG_ST={disk:true,idb:false,warn:''};
const IDB_NAME='qlp_log_db', IDB_STORE='kv';

function logDisk(){
  try{
    const raw=localStorage.getItem(LOG_KEY);
    if(!raw) return {ok:true,arr:[]};
    const o=JSON.parse(raw);
    if(Array.isArray(o)) return {ok:true,arr:o};
    /* نسخة مش صالحة: بنحتفظ بيها بدل ما نضيعها ونبدأ من جديد */
    try{ localStorage.setItem(LOG_KEY+'_bad_'+Date.now(),raw); }catch(e){}
    return {ok:false,arr:[],bad:true};
  }catch(e){ return {ok:false,arr:[],err:e}; }
}
/* دمج نسختين من السجل بالـ id (الأحدث حفظاً بيكسب) */
function logMerge(a,b){
  const out=[], idx={};
  (a||[]).concat(b||[]).forEach(r=>{
    if(!r) return;
    const k=r.id||('c:'+r.code);
    const at=idx[k];
    if(at===undefined){ idx[k]=out.length; out.push(r); }
    else if((r.u||0)>(out[at].u||0)) out[at]=r;
  });
  return out;
}
function logRead(){
  const d=logDisk();
  if(MEM_LOG===null) MEM_LOG=d.ok?d.arr.slice():[];
  else if(d.ok&&d.arr.length&&LOG_ST.disk) MEM_LOG=logMerge(MEM_LOG,d.arr);
  return MEM_LOG.slice();
}
function idbOpen(){
  return new Promise(res=>{
    try{
      if(!window.indexedDB) return res(null);
      const r=indexedDB.open(IDB_NAME,1);
      r.onupgradeneeded=()=>{ try{ r.result.createObjectStore(IDB_STORE); }catch(e){} };
      r.onsuccess=()=>res(r.result);
      r.onerror=()=>res(null);
      r.onblocked=()=>res(null);
    }catch(e){ res(null); }
  });
}
function idbGet(){
  return idbOpen().then(db=>new Promise(res=>{
    if(!db) return res(null);
    try{
      const q=db.transaction(IDB_STORE,'readonly').objectStore(IDB_STORE).get('log');
      q.onsuccess=()=>res(q.result||null);
      q.onerror=()=>res(null);
    }catch(e){ res(null); }
  }));
}
function idbPut(arr){
  return idbOpen().then(db=>new Promise(res=>{
    if(!db) return res(false);
    try{
      const t=db.transaction(IDB_STORE,'readwrite');
      t.objectStore(IDB_STORE).put(arr,'log');
      t.oncomplete=()=>{ LOG_ST.idb=true; res(true); };
      t.onerror=()=>res(false);
      t.onabort=()=>res(false);
    }catch(e){ res(false); }
  }));
}
/* بيكتب السجل: localStorage أولاً (بمراجعة إن اللي اتكتب فعلاً اتقرأ)،
   ولو فشل → IndexedDB + الذاكرة. بيرجّع {disk, ok} */
function logWrite(arr){
  MEM_LOG=arr.slice();
  let disk=false;
  const put=()=>{
    try{ localStorage.setItem(LOG_KEY,JSON.stringify(arr)); }catch(e){ return false; }
    try{ const back=JSON.parse(localStorage.getItem(LOG_KEY)||'null'); return Array.isArray(back)&&back.length===arr.length; }catch(e){ return false; }
  };
  disk=put();
  if(!disk){
    /* كاش خط الأساس بيتحسب تاني لوحده — بنفرّغه ونحاول مرة كمان */
    try{ localStorage.removeItem(BASE_KEY); }catch(e){}
    disk=put();
  }
  LOG_ST.disk=disk;
  if(!disk){
    LOG_ST.warn='المتصفح مش قادر يخزّن السجل على الجهاز (مساحة التخزين مليانة أو التخزين مقفول). العينات بتتحفظ في الجلسة دي وفي نسخة احتياطية جوه المتصفح — اعمل «تصدير JSON» كنسخة زيادة.';
  }else if(LOG_ST.warn){ LOG_ST.warn=''; }
  idbPut(arr).then(()=>logStatusUI());
  logStatusUI();
  return {disk:disk, ok:disk||LOG_ST.idb};
}
function logStatusUI(){
  const card=$('logCard'); if(!card) return;
  let el=$('logStoreWarn');
  if(!LOG_ST.warn){ if(el) el.remove(); return; }
  if(!el){
    el=document.createElement('div'); el.id='logStoreWarn';
    el.style.cssText='background:#fff3e0;border:1px solid #f0c070;color:#8a4b00;border-radius:8px;padding:8px 12px;margin:8px 0;font-size:12.5px;line-height:1.6';
    const bar=card.querySelector('.logbar');
    if(bar&&bar.parentNode===card) card.insertBefore(el,bar); else card.appendChild(el);
  }
  el.textContent=LOG_ST.warn;
}
/* تحميل السجل أول ما المنصة تفتح: localStorage + IndexedDB */
async function logBoot(){
  const d=logDisk();
  let mem=d.ok?d.arr.slice():[];
  const back=await idbGet();
  if(Array.isArray(back)&&back.length){
    LOG_ST.idb=true;
    mem=logMerge(mem,back);
    if(!d.ok||!d.arr.length) logWrite(mem);   /* نرجّعه للتخزين الأساسي لو ينفع */
  }
  MEM_LOG=mem;
  renderLog();
  logStatusUI();
}
/* نسخة من قيم كل الحقول في المنصة (نص مضغوط: مفتاح␁قيمة␂…)
   مفتاح الحقل = الـ id، ولو الحقل مالوش id (زي جداول البروكتور) بنستخدم
   ترتيبه في الصفحة '~رقم' — كده قراءات البروكتور بتتحفظ وتترجع كمان. */
function fieldList(d){
  const seen={};
  return [...d.querySelectorAll('input,select,textarea')].map(el=>{
    if(el.id) return {el:el,key:el.id};
    /* حقل مالوش id: مفتاح من نوعه وكلاسه واسمه + ترتيبه بين شبهه */
    const sig=el.tagName.toLowerCase()+'|'+String(el.className||'').trim().replace(/\s+/g,'.')+'|'+(el.name||'');
    seen[sig]=(seen[sig]||0)+1;
    return {el:el,key:'~'+sig+'#'+seen[sig]};
  });
}
function captureForm(t){
  const d=docOf(t); if(!d) return '';
  const parts=[];
  fieldList(d).forEach(f=>{
    const el=f.el;
    if(el.type==='file'||el.type==='password') return;
    let v;
    if(el.type==='checkbox'||el.type==='radio') v=el.checked?'1':'0';
    else v=el.value;
    if(v===''||v==null) return;
    parts.push(f.key+'\u0001'+String(v).replace(/[\u0001\u0002\u0003]/g,' '));
  });
  return parts.join('\u0002');
}
function applyForm(t,str){
  const d=docOf(t); if(!d||!str) return 0;
  const map={};
  fieldList(d).forEach(f=>{ map[f.key]=f.el; });
  let n=0;
  str.split('\u0002').forEach(pair=>{
    const i=pair.indexOf('\u0001'); if(i<0) return;
    const key=pair.slice(0,i), v=pair.slice(i+1);
    const el=map[key]; if(!el) return;
    if(el.type==='checkbox'||el.type==='radio') el.checked=(v==='1');
    else el.value=(v==='\u0003'?'':v);
    try{ el.dispatchEvent(new Event('input',{bubbles:true})); el.dispatchEvent(new Event('change',{bubbles:true})); }catch(e){}
    n++;
  });
  return n;
}
/* ── ضغط بسيط (LZW) عشان السجل يستحمل ألف عينة ── */
function lzwEnc(s){
  if(!s) return '';
  const dict=new Map(); let code=256; const out=[];
  for(let i=0;i<256;i++) dict.set(String.fromCharCode(i),i);
  let w='';
  for(const c of s){
    const wc=w+c;
    if(dict.has(wc)) w=wc;
    else{ out.push(dict.get(w)); dict.set(wc,code++); w=c; }
  }
  if(w) out.push(dict.get(w));
  return out.map(c=>String.fromCharCode(c)).join('');
}
function lzwDec(s){
  if(!s) return '';
  const dict=[]; for(let i=0;i<256;i++) dict[i]=String.fromCharCode(i);
  let code=256;
  let w=dict[s.charCodeAt(0)];
  let out=w;
  for(let i=1;i<s.length;i++){
    const c=s.charCodeAt(i);
    let entry;
    if(dict[c]!==undefined) entry=dict[c];
    else entry=w+w[0];
    out+=entry;
    dict[code++]=w+entry[0];
    w=entry;
  }
  return out;
}
function pack(str){
  if(!str) return '';
  try{ const e=lzwEnc(str); if(lzwDec(e)===str) return 'z'+e; }catch(e){}
  return 'r'+str;
}
function unpack(s){ if(!s) return ''; return s[0]==='z'?lzwDec(s.slice(1)):s.slice(1); }

/* ── خط الأساس (حالة المنصات الافتراضية) — بيتخزن مرة واحدة ── */
const BASE_KEY='qlp_base_v2';
let BASE={};
function baseOf(t){
  if(BASE[t]!=null) return BASE[t];
  let store={};
  try{ store=JSON.parse(localStorage.getItem(BASE_KEY)||'{}'); }catch(e){}
  if(typeof store[t]!=='string'||!store[t]){
    store[t]=captureForm(t);
    try{ localStorage.setItem(BASE_KEY,JSON.stringify(store)); }catch(e){}
  }
  BASE[t]=store[t];
  return BASE[t];
}
/* رجّع كل حقول المنصة لقيمها الافتراضية اللي في HTML نفسه.
   (applyForm(base) مش كفاية لأنه مش بيمسح الحقول اللي افتراضيها فاضي) */
function resetForm(t){
  const d=docOf(t); if(!d) return 0;
  let n=0;
  d.querySelectorAll('input[id],select[id],textarea[id]').forEach(el=>{
    if(el.type==='file') return;
    try{
      if(el.type==='checkbox'||el.type==='radio'){ el.checked=el.defaultChecked; }
      else if(el.tagName==='SELECT'){ const o=[...el.options].find(o=>o.defaultSelected)||el.options[0]; el.value=o?o.value:''; }
      else { el.value=(el.defaultValue!==undefined?el.defaultValue:''); }
      el.dispatchEvent(new Event('input',{bubbles:true}));
      el.dispatchEvent(new Event('change',{bubbles:true}));
      n++;
    }catch(e){}
  });
  return n;
}
function diffForm(t){
  const cur=captureForm(t), base=baseOf(t);
  /* حقول بيانات العينة بتتكتب تلقائياً وقت الفتح، مش محتاجة تتخزن مع كل عينة */
  const meta={};
  const fr=FRAMES[t];
  if(fr) ['code','proj','client','date'].forEach(k=>(fr[k]||[]).forEach(id=>{ meta[id]=1; }));
  const bmap={};
  base.split('\u0002').forEach(p=>{ const i=p.indexOf('\u0001'); if(i>0) bmap[p.slice(0,i)]=p.slice(i+1); });
  const out=[], seen={};
  cur.split('\u0002').forEach(p=>{
    const i=p.indexOf('\u0001'); if(i<0) return;
    const id=p.slice(0,i), v=p.slice(i+1);
    seen[id]=1;
    if(meta[id]) return;
    if(bmap[id]===undefined || bmap[id]!==v) out.push(id+'\u0001'+v);
  });
  Object.keys(bmap).forEach(id=>{ if(meta[id]) return; if(!seen[id] && bmap[id]!=='') out.push(id+'\u0001\u0003'); });
  return out.join('\u0002');
}
function recalcAll(){
  try{ const w=$('f-gradation').contentWindow;
    ['calculate','s1_calculate','ss_calculate'].forEach(fn=>{ try{ if(typeof w[fn]==='function') w[fn](); }catch(e){} });
  }catch(e){}
  try{ const w=$('f-proctor').contentWindow;
    ['1557','698'].forEach(p=>{ try{ if(typeof w.calcAll==='function') w.calcAll(p); }catch(e){} });
  }catch(e){}
  try{ const w=$('f-atterberg').contentWindow;
    try{ if(typeof w.calcPL==='function') w.calcPL(); }catch(e){}
    try{ if(typeof w.updateReport==='function') w.updateReport(); }catch(e){}
  }catch(e){}
}
function readClassification(){
  try{
    const f=$('f-classification'); const d=f&&f.contentDocument;
    if(!d) return null;
    const sym=sel=>{ const el=d.querySelector(sel+' .badge'); const t=el?(el.textContent||'').trim():''; return (t&&t!=='—')?t:''; };
    const nm=sel=>{ const el=d.querySelector(sel+' .bname'); const t=el?(el.textContent||'').trim():''; return (t&&t!=='—')?t:''; };
    const note=d.querySelector('#aashtoBox .note');
    const m=note?(note.textContent||'').match(/GI\s*=\s*(\d+)/):null;
    return {uscs:sym('#uscsBox'),uscsName:nm('#uscsBox'),aashto:sym('#aashtoBox'),aashtoName:nm('#aashtoBox'),gi:m?m[1]:''};
  }catch(e){ return null; }
}
function currentStatus(){
  let g=null,a=null,p=null;
  try{ g=readGradation(); }catch(e){}
  try{ a=readAtterberg(); }catch(e){}
  try{ p=readProctor(); }catch(e){}
  const cl=readClassification();
  const cDone=!!(cl&&(cl.uscs||cl.aashto));
  const done={g:(g&&isFinite(g.p200))?1:0, a:(a&&isFinite(a.ll))?1:0, p:(p&&isFinite(p.mdd))?1:0, c:cDone?1:0};
  const out={};
  ['g','a','p','c'].forEach(k=>{ out[k]= REQ[k] ? (done[k]?2:1) : 0; });
  return out;
}
/* ── علامة الحفظ الظاهرة في شريط كل تبويب ── */
function stampNow(){ const d=new Date(); return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0'); }
function setMarks(code){
  const t=stampNow();
  document.querySelectorAll('.savemark').forEach(m=>{
    m.textContent='✔ اتحفظت في السجل '+t+' · '+code;
    m.classList.add('ok');
  });
}
function clearMarks(){
  document.querySelectorAll('.savemark').forEach(m=>{
    m.textContent='— فيه تغييرات مش محفوظة';
    m.classList.remove('ok');
  });
}
function wireMarks(doc){
  if(!doc||doc.__qlpMarks) return;
  doc.__qlpMarks=1;
  doc.addEventListener('input',clearMarks,true);
  doc.addEventListener('change',clearMarks,true);
}
function newSample(){
  if(!confirm('عينة جديدة؟ قراءات التبويبات الحالية هتتفرغ (العينات المحفوظة في السجل مش هتتأثر).')) return;
  ['gradation','atterberg','proctor'].forEach(t=>{ try{ resetForm(t); }catch(e){} });
  $('code').value=''; ST.code='';
  try{ localStorage.setItem(LS,JSON.stringify(ST)); }catch(e){}
  clearMarks();
  try{ applyToAll(); recalcAll(); }catch(e){}
  show('summary'); refreshResults();
  flash('جاهز لعينة جديدة — اكتب الكود وابدأ القراءات');
}
function saveFromTab(t){
  saveCurrentSample();
}
/* لو خانة الكود فوق فاضية، خد الكود من خانة العينة جوه التبويب نفسه
   (نفس اللي بيتطبع في التقرير) بدل ما الحفظ يوقف */
function codeFromTabs(){
  const tries=[['gradation',['sampleNo']],['atterberg',['sampleId']],['proctor',['sampleNo1557','sampleNo698']]];
  for(const [t,ids] of tries){
    const d=docOf(t); if(!d) continue;
    for(const id of ids){
      const el=d.getElementById(id);
      const v=el?String(el.value||'').trim():'';
      if(v) return v;
    }
  }
  return '';
}
/* نفس الكلام للعميل والمشروع: لو اتكتبوا جوه تبويب المنصة نفسها
   (تبويب «بيانات المشروع» في التدرج) والخانة اللي فوق فاضية، نسحبهم لفوق
   بدل ما الحفظ يكتب فاضي ويصفّر اللي في التبويب */
function metaFromTabs(){
  const fill=(id,field)=>{
    const inp=$(field); if(!inp||inp.value.trim()) return 0;
    const d=docOf('gradation'); if(!d) return 0;
    const el=d.getElementById(id); if(!el) return 0;
    const v=String(el.value||'').trim(); if(!v) return 0;
    inp.value=v; return 1;
  };
  let n=0;
  ['projectName','projectName1557'].forEach(id=>{ n+=fill(id,'proj'); });
  ['clientName','clientName1557'].forEach(id=>{ n+=fill(id,'client'); });
  return n;
}
function saveCurrentSample(){
  try{
    let code=$('code').value.trim();
    if(!code){
      code=codeFromTabs();
      if(code){ $('code').value=code; ST.code=code; updateMini(); }
    }
    if(!code){ flash('اكتب كود العينة الأول'); $('code').focus(); return; }
    try{ metaFromTabs(); }catch(e){}
    try{ applyToAll(); }catch(e){}
    /* قبل الحفظ: اسحب النسب اللي جاية من التدرج (زي Pc بتاعة تصحيح D4718)
       لو الخانة فاضية — من غير ما نمسح رقم كتبه بإيده */
    try{ syncLinks(false); }catch(e){}
    try{ recalcAll(); }catch(e){}
    const arr=logRead();
    const old=arr.find(s=>s.code===code);
    const item={
      id: old?old.id:('s'+Date.now()+Math.random().toString(36).slice(2,6)),
      code: code,
      date: $('date').value,
      client: $('client').value.trim(),
      project: $('proj').value.trim(),
      t: currentStatus(),
      req: {g:REQ.g,a:REQ.a,p:REQ.p,c:REQ.c},
      f: {g:pack(diffForm('gradation')), a:pack(diffForm('atterberg')), p:pack(diffForm('proctor'))},
      u: Date.now()
    };
    const i=arr.findIndex(s=>s.code===code);
    if(i>=0) arr[i]=item; else arr.unshift(item);
    const w=logWrite(arr);
    renderLog();
    setMarks(code);
    if(!w.disk){
      flash('اتحفظت في السجل — بس المتصفح رافض يخزنها على الجهاز (شوف التحذير في السجل)');
    }else{
      flash(old?('تم تحديث العينة '+code+' في السجل'):('تم حفظ العينة '+code+' في السجل'));
    }
  }catch(e){
    flash('الحفظ في السجل فشل — '+String(e&&e.message||e));
  }
}
function openSample(id){
  const arr=logRead(), s=arr.find(x=>x.id===id);
  if(!s) return;
  $('code').value=s.code||''; $('proj').value=s.project||''; $('client').value=s.client||''; $('date').value=s.date||'';
  ST={code:s.code||'',project:s.project||'',client:s.client||'',date:s.date||''};
  REQ = s.req ? {g:s.req.g?1:0,a:s.req.a?1:0,p:s.req.p?1:0,c:s.req.c?1:0} : {g:1,a:1,p:1,c:1};
  syncReqUI(); saveReq();
  ['gradation','atterberg','proctor'].forEach(t=>{
    resetForm(t);                                  /* رجّع المنصة لحالتها الافتراضية */
    try{ applyForm(t, baseOf(t)); }catch(e){}       /* وبعدين حالتها اللي كانت عليها وقت الفتح (حقول بتتحسب لوحدها) */
    const k = t==='gradation'?'g':(t==='atterberg'?'a':'p');
    applyForm(t, unpack(s.f&&s.f[k]));             /* وبعدين قراءات العينة نفسها */
  });
  applyToAll(true);                                /* بيانات العينة (كود/مشروع/عميل/تاريخ) بعد التصفير */
  recalcAll();
  show('summary');
  setTimeout(()=>{ refreshResults(); },350);
  /* العينة المفتوحة من السجل محفوظة أصلاً — العلامة تقول كده بدل «فيه تغييرات» */
  setTimeout(()=>{ document.querySelectorAll('.savemark').forEach(m=>{ m.textContent='✔ العينة '+s.code+' محفوظة في السجل'; m.classList.add('ok'); }); },600);
  flash('فتحت العينة '+s.code);
}
function duplicateSample(id){
  const arr=logRead(), s=arr.find(x=>x.id===id);
  if(!s) return;
  let base=(s.code||'S')+'-C', n=1, code=base;
  while(arr.some(x=>x.code===code)){ n++; code=base+n; }
  const copy=JSON.parse(JSON.stringify(s));
  copy.id='s'+Date.now()+Math.random().toString(36).slice(2,6);
  copy.code=code; copy.u=Date.now();
  arr.unshift(copy);
  if(logWrite(arr).disk){ renderLog(); flash('اتعملت نسخة: '+code); }
  else { renderLog(); flash('اتعملت نسخة: '+code+' — بس المتصفح رافض يخزنها على الجهاز'); }
}
function deleteSample(id){
  const arr=logRead(), s=arr.find(x=>x.id===id);
  if(!s) return;
  if(!confirm('حذف العينة '+s.code+' نهائياً؟')) return;
  const w=logWrite(arr.filter(x=>x.id!==id));
  renderLog();
  flash(w.disk?('اتحذفت العينة '+s.code):('اتحذفت من السجل الحالي — المتصفح رافض يخزن التعديل'));
}
function exportLog(){
  const arr=logRead();
  if(!arr.length){ flash('مفيش عينات للتصدير'); return; }
  const blob=new Blob([JSON.stringify({app:'quick-lab',version:1,exportedAt:new Date().toISOString(),items:arr},null,1)],{type:'application/json'});
  const a=document.createElement('a');
  const d=new Date(), pad=x=>String(x).padStart(2,'0');
  a.href=URL.createObjectURL(blob);
  a.download='سجل-العينات-'+d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())+'.json';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href),4000);
  flash('تم تصدير '+arr.length+' عينة');
}
function importLog(inp){
  const f=inp.files&&inp.files[0]; if(!f) return;
  const r=new FileReader();
  r.onload=()=>{
    let data;
    try{ data=JSON.parse(String(r.result)); }catch(e){ flash('الملف مش JSON صالح'); inp.value=''; return; }
    const items=Array.isArray(data)?data:(data.items||[]);
    if(!items.length){ flash('الملف مفيهوش عينات'); inp.value=''; return; }
    const arr=logRead();
    let added=0, upd=0;
    items.forEach(it=>{
      if(!it||!it.code) return;
      const i=arr.findIndex(x=>x.code===it.code);
      if(i>=0){ arr[i]=Object.assign({},it,{id:arr[i].id}); upd++; }
      else { arr.push(Object.assign({},it,{id:it.id||('s'+Date.now()+Math.random().toString(36).slice(2,6))})); added++; }
    });
    const w=logWrite(arr);
    if(w.disk){ renderLog(); flash('استيراد: '+added+' جديدة و '+upd+' محدّثة'); }
    else { renderLog(); flash('استيراد: '+added+' جديدة و '+upd+' محدّثة — بس المتصفح رافض يخزنها على الجهاز'); }
    inp.value='';
  };
  r.readAsText(f);
}
function esc(s){ return String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function stPill(v){
  if(v===2) return '<span class="pill g">محسوب</span>';
  if(v===1) return '<span class="pill warn">ناقص</span>';
  return '<span class="pill nr">مش مطلوب</span>';
}
/* بيانات قديمة (قبل الاختبارات المطلوبة): 1=محسوب و0=ناقص */
function normT(s){
  const t=(s&&s.t)||{};
  if(s&&s.req) return {g:t.g,a:t.a,p:t.p,c:t.c};
  const m=v=>(v===1?2:1);
  return {g:m(t.g),a:m(t.a),p:m(t.p),c:m(t.c)};
}
function renderLog(){
  const wrap=$('logWrap'); if(!wrap) return;
  let arr=logRead();
  const q=($('logSearch')?$('logSearch').value.trim().toLowerCase():'');
  const sort=$('logSort')?$('logSort').value:'new';
  if(q) arr=arr.filter(s=>[s.code,s.client,s.project,s.date].join(' ').toLowerCase().indexOf(q)>=0);
  /* الترتيب بتاريخ العينة نفسه (YYYY-MM-DD) — واللي مالهوش تاريخ يروح الآخر دايماً */
  const bySaved=(a,b)=>(a.u||0)-(b.u||0);
  const byCode=(a,b)=>String(a.code||'').localeCompare(String(b.code||''),'ar',{numeric:true});
  const tie=(a,b,desc)=>(desc? -bySaved(a,b): bySaved(a,b)) || byCode(a,b);
  const dateOrder=(desc)=>(a,b)=>{
    const da=String(a.date||''), db=String(b.date||'');
    if(!da && !db) return tie(a,b,desc);
    if(!da) return 1;                 /* بدون تاريخ → آخر الجدول */
    if(!db) return -1;
    if(da!==db) return desc ? (da<db?1:-1) : (da<db?-1:1);
    return tie(a,b,desc);             /* نفس التاريخ → الأحدث حفظاً، وبعدين الكود */
  };
  const cmp={
    new: dateOrder(true),             /* الأحدث أولاً — الافتراضي */
    old: dateOrder(false),
    code: byCode,
    saved: (a,b)=> -bySaved(a,b) || byCode(a,b)
  }[sort]||dateOrder(true);
  arr=arr.slice().sort(cmp);
  const total=logRead().length;
  if($('logCount')) $('logCount').textContent=total?((q?(arr.length+' من '+total):total)+' عينة'):'فاضي';
  if(!arr.length){
    wrap.innerHTML='<div class="note">'+(q?'مفيش نتايج للبحث ده.':'مفيش عينات محفوظة لسه — املأ بيانات العينة فوق، وبعد ما تسجل القراءات اضغط «حفظ في السجل» في شريط أي تبويب.')+'</div>';
    return;
  }
  const rows=arr.map(s=>{
    const t=normT(s);
    return '<tr>'+
      '<td data-l="الكود"><b>'+esc(s.code)+'</b></td>'+
      '<td data-l="التاريخ">'+esc(s.date||'—')+'</td>'+
      '<td data-l="العميل">'+esc(s.client||'—')+'</td>'+
      '<td data-l="المشروع">'+esc(s.project||'—')+'</td>'+
      '<td data-l="التدرج">'+stPill(t.g)+'</td>'+
      '<td data-l="أتربيرج">'+stPill(t.a)+'</td>'+
      '<td data-l="البروكتور">'+stPill(t.p)+'</td>'+
      '<td data-l="التصنيف">'+stPill(t.c)+'</td>'+
      '<td class="racts"><button class="btn" onclick="openSample(\''+s.id+'\')">فتح</button>'+
        '<button class="btn" onclick="duplicateSample(\''+s.id+'\')">نسخة</button>'+
        '<button class="btn danger" onclick="deleteSample(\''+s.id+'\')">حذف</button></td>'+
    '</tr>';
  }).join('');
  wrap.innerHTML='<div class="logtable"><table><thead><tr>'+
    '<th>الكود</th><th>التاريخ</th><th>العميل</th><th>المشروع</th><th>التدرج</th><th>أتربيرج</th><th>البروكتور</th><th>التصنيف</th><th>إجراءات</th>'+
    '</tr></thead><tbody>'+rows+'</tbody></table></div>';
}

/* ══════════════════ إخفاء سجلات المنصات الداخلية ══════════════════
   السجل الأساسي بقى تبويب «سجل العينات» في المنصة الموحدة.
   بنخفي سجل كل منصة بالـ CSS من برّه — ملفات المنصات نفسها ما اتلمستش. */
const INNER_LOG_HIDE={
  gradation:'#btn_log,#tab_log,[onclick*="switchMainTab(\'log\')"]',
  proctor:'#tabBtnLog,#panel-log,.logsave,#logChip1557,#logChip698,[onclick*="SampleLog"]'
};
function hideInnerLogs(t,doc){
  if(!doc||!doc.head) return;
  const sel=INNER_LOG_HIDE[t];
  if(!sel) return;
  if(doc.getElementById('qlp-hide-logs')) return;
  const st=doc.createElement('style');
  st.id='qlp-hide-logs';
  st.textContent=sel+'{display:none!important}';
  doc.head.appendChild(st);
}

/* ══════════════════ زرار الحفظ اللي جوه المنصة نفسها ══════════════════
   كل منصة أصلية فيها زرار «حفظ في سجل العينات» جوه التبويب (btn-log-save في
   التدرج، logsave في البروكتور). الزرار ده كان بيحفظ في سجل المنصة القديم
   (IndexedDB خاص بيها) — والتبويب السادس بيقرا سجل المنصة الموحدة بس،
   فالعينة كانت بتتحفظ فعلًا وتفضل مستخبية. بقى بيحفظ في سجل المنصة الموحدة. */
const INNER_SAVE_SEL='.btn-log-save,.logsave';
/* تغيير طريقة الدمك في البروكتور بيغيّر منخل التصحيح — بنعيد السحب */
function wireProcMethods(dp){
  if(!dp) return;
  ['1557','698'].forEach(p=>{
    const el=dp.getElementById('compactionMethod'+p);
    if(!el||el.__qlpMethod) return;
    el.__qlpMethod=1;
    el.addEventListener('change',()=>{ setTimeout(()=>{ try{ syncLinks(false); refreshResults(); }catch(e){} },200); });
  });
}
function wireInnerSave(t,doc){
  if(!doc) return;
  let list=[];
  try{ list=[...doc.querySelectorAll(INNER_SAVE_SEL)]; }catch(e){ return; }
  list.forEach(b=>{
    if(b.__qlpSave) return;
    b.__qlpSave=1;
    try{ b.removeAttribute('onclick'); }catch(e){}
    b.onclick=function(ev){ if(ev){ ev.preventDefault(); ev.stopPropagation(); } saveFromTab(t); return false; };
  });
}

(function init(){
  try{
    const s=JSON.parse(localStorage.getItem(LS)||'{}');
    if(s.code) $('code').value=s.code;
    if(s.project) $('proj').value=s.project;
    if(s.client) $('client').value=s.client;
    if(s.date) $('date').value=s.date;
    ST={code:s.code||'',project:s.project||'',client:s.client||'',date:s.date||''};
    if(s.req) REQ={g:s.req.g?1:0,a:s.req.a?1:0,p:s.req.p?1:0,c:s.req.c?1:0};
  }catch(e){}
  syncReqUI();
  if(!$('date').value){
    const d=new Date();
    $('date').value=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
  }
  renderSummary();
  /* الشريط: مطوي على الموبايل افتراضياً، ومفتوح على الكمبيوتر */
  let barPref=null; try{ barPref=localStorage.getItem(LS+'_bar'); }catch(e){}
  const isMobile=window.matchMedia('(max-width:640px)').matches;
  toggleBar(isMobile ? (barPref==='0'?false:true) : (barPref==='1'));
  updateMini();
  try{ logBoot(); }catch(e){ renderLog(); }
  try{ qlStatus(); }catch(e){}
  const h=(location.hash||'').replace('#','');
  if(h&&['summary','gradation','atterberg','proctor','classification','log'].indexOf(h)>=0) show(h);
  const frames=['f-gradation','f-atterberg','f-proctor','f-classification'];
  const idToTab={'f-gradation':'gradation','f-atterberg':'atterberg','f-proctor':'proctor','f-classification':'classification'};
  let left=frames.length;
  frames.forEach(id=>{
    const f=$(id);
    f.addEventListener('load',()=>{
      /* أي زرار طباعة جوه المنصة نفسها يطبع نسختها هي (مش صفحة المنصة الموحدة) */
      try{ f.contentWindow.print=function(){ printTabFor(idToTab[id]); }; }catch(e){}
      /* خط الأساس قبل أي بيانات تتكتب في المنصة */
      try{ if(idToTab[id]!=='classification') baseOf(idToTab[id]); }catch(e){}
      /* إخفاء السجلات الداخلية جوه المنصات (من غير أي لمس لكود المنصة) */
      try{ hideInnerLogs(idToTab[id], f.contentDocument); }catch(e){}
      try{ wireInnerSave(idToTab[id], f.contentDocument); }catch(e){}
      try{ wireMarks(f.contentDocument); }catch(e){}
      if(ST.code||ST.project||ST.client||ST.date) setTimeout(applyToAll,200);
      left--;
      if(left===0) setTimeout(refreshResults,400);
    });
  });
  /* زرار الحفظ جوه التبويب ممكن يبان قبل ما التبويب نفسه يخلص تحميل،
     فبنعيد الربط كل ثانية لحد ما التحميل يخلص (أقصى حاجة 40 ثانية) */
  let wireTries=0;
  const wireTimer=setInterval(()=>{
    ['gradation','atterberg','proctor'].forEach(t=>{ try{ wireInnerSave(t,docOf(t)); }catch(e){} });
    try{ wireProcMethods(docOf('proctor')); }catch(e){}
    if(++wireTries>=40) clearInterval(wireTimer);
  },1000);
  setInterval(()=>{ if(document.querySelector('#tabs button.active')?.dataset.t==='summary') refreshResults(); },4000);
})();

/* ══════════ شريط الخطوات ١ من ٣ + التقرير المجمّع ══════════ */
var STEP_TABS=['gradation','atterberg','proctor','classification'];
var STEP_MAP={gradation:'g',atterberg:'a',proctor:'p',classification:'cls'};
var __TAB='summary', __REPORTED=false;

(function(){
  var _show=show;
  show=function(t){ _show(t); __TAB=t; if(typeof updateStepper==='function') updateStepper(); };
  var _refresh=refreshResults;
  refreshResults=function(){ _refresh(); if(typeof updateStepper==='function') updateStepper(); };
})();

function stepHasData(t){
  var R=window.__RES||{};
  var k=STEP_MAP[t]; if(!k) return false;
  if(k==='cls') return !!(R.cls&&(R.cls.uscs||R.cls.aashto));
  var v=R[k];
  if(!v) return false;
  return (t==='gradation') ? isFinite(v.p200) : (t==='atterberg' ? isFinite(v.ll) : isFinite(v.mdd));
}

function updateStepper(){
  var bar=document.getElementById('stepper'); if(!bar) return;
  var t=__TAB;
  if(STEP_TABS.indexOf(t)<0){ bar.classList.add('off'); return; }
  bar.classList.remove('off');
  var has=stepHasData(t);
  var cur=has?(__REPORTED?3:2):1;
  bar.querySelectorAll('.stp').forEach(function(b){
    var n=+b.dataset.s;
    b.classList.toggle('done', n<cur);
    b.classList.toggle('now', n===cur);
  });
  var l1=document.getElementById('stpLine1'), l2=document.getElementById('stpLine2');
  if(l1) l1.classList.toggle('on', cur>1);
  if(l2) l2.classList.toggle('on', cur>2);
  var now=document.getElementById('stpNow');
  if(now) now.textContent=['','١','٢','٣'][cur]+' من ٣';
}

function gotoStep(n){
  var t=__TAB;
  if(STEP_TABS.indexOf(t)<0){ flash('افتح تبويب اختبار الأول'); return; }
  if(n===1){
    try{ var f=document.getElementById('f-'+t); if(f&&f.contentWindow) f.contentWindow.scrollTo(0,0); }catch(e){}
    flash('املا القراءات في التبويب');
    return;
  }
  if(n===2){
    try{ recalcAll(); }catch(e){}
    try{ refreshResults(); }catch(e){}
    flash('تم الحساب');
    return;
  }
  openCombinedReport();
}

/* ── اختيار اختبارات التقرير ── */
var RPT_KEY='qlp_rpt_sel_v1';
function rptSel(){ try{ var o=JSON.parse(localStorage.getItem(RPT_KEY)||'null'); return o&&typeof o==='object'?o:{g:1,a:1,p:1}; }catch(e){ return {g:1,a:1,p:1}; } }
function rptToggle(k,on){ var s=rptSel(); s[k]=on?1:0; try{ localStorage.setItem(RPT_KEY,JSON.stringify(s)); }catch(e){} rptInit(); }
function rptInit(){
  var s=rptSel();
  ['g','a','p'].forEach(function(k){ var el=document.getElementById('rpt'+k.toUpperCase()); if(el) el.checked=!!s[k]; });
  var any=!!(s.g||s.a||s.p);
  var btn=document.getElementById('rptBtn'); if(btn) btn.disabled=!any;
  var note=document.getElementById('rptNote');
  if(note){
    note.classList.toggle('ok',any);
    var ready=false; try{ ready=(s.g&&stepHasData('gradation'))||(s.a&&stepHasData('atterberg'))||(s.p&&stepHasData('proctor')); }catch(e){ ready=true; }
    note.textContent=!any?'علّم على اختبار واحد على الأقل.':(ready?'بيطبع تقرير كل تبويب كامل بنمطه، ورا بعض في مستند واحد، وبيانات المشروع والعينة مرة واحدة فوق.':'لسه مفيش نتايج محسوبة — احسب النتايج في التبويبات الأول، وبعدها اطبع التقرير.');
  }
}
if(document.readyState!=='loading') setTimeout(rptInit,0); else document.addEventListener('DOMContentLoaded',rptInit);

/* ── بناء التقرير المجمّع ── */
function rptKV(list){
  return '<div class="rp-kpi">'+list.map(function(x){
    return '<div class="rp-k"><span>'+x[0]+'</span><b>'+x[1]+'</b></div>';
  }).join('')+'</div>';
}
function rptSection(t,title){
  var has=stepHasData(t);
  var head='<section class="rp-sec">'
    +'<div class="rp-h"><span class="rp-n">'+title.n+'</span><h2>'+title.t+'</h2><span class="rp-code">'+title.c+'</span></div>';
  var R=(window.__RES||{});
  var kv=null,note='';
  if(t==='gradation'){
    var g=R.g;
    if(has&&g&&isFinite(g.p200)){
      kv=[['مار No.4',fmt(g.p4,1)+'%'],['مار No.10',fmt(g.p10,1)+'%'],['مار No.40',fmt(g.p40,1)+'%'],
          ['مار No.200',fmt(g.p200,1)+'%'],['D10',fmt(g.d10,2)+' مم'],['D30',fmt(g.d30,2)+' مم'],
          ['D60',fmt(g.d60,2)+' مم'],['Cu',fmt(g.cu,2)],['Cc',fmt(g.cc,2)]];
      var cls=[];
      if(g.uscs) cls.push('USCS: '+g.uscs+(g.uscsName?(' — '+g.uscsName):''));
      if(g.aashto) cls.push('AASHTO: '+g.aashto);
      if(g.gi!==undefined&&g.gi!==null&&g.gi!=='') cls.push('GI: '+g.gi);
      if(cls.length) note='<div class="rp-note">'+cls.join('  ·  ')+'</div>';
    }
  }
  if(t==='atterberg'){
    var a=R.a;
    if(has&&a&&isFinite(a.ll)){
      kv=[['حد السيولة LL',fmt(a.ll,1)+'%'],['حد اللدونة PL',fmt(a.pl,1)+'%'],['معامل اللدونة PI',fmt(a.pi,1)+'%']];
    }
  }
  if(t==='proctor'){
    var p=R.p;
    if(has&&p&&isFinite(p.mdd)){
      kv=[['الكثافة الجافة القصوى MDD',fmt(p.mdd,3)+' جم/سم³'],['المحتوى المائي الأمثل OMC',fmt(p.omc,1)+'%']];
      if(isFinite(p.mddCorr)&&p.mddCorr>0) kv.push(['MDD بعد التصحيح',fmt(p.mddCorr,3)+' جم/سم³']);
    }
  }
  if(!kv) return head+'<div class="rp-miss">غير مُسجَّل — الاختبار ده مش محسوب في العينة الحالية.</div></section>';
  return head+rptKV(kv)+note+'</section>';
}

function _b64(str){ return btoa(unescape(encodeURIComponent(str))); }
function _esc(str){ return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
var RPT_W={gradation:794,atterberg:900,proctor:900};
function _stripBrand(root){
  var bad=['منصة القصبي','دليل الأكواد','mohamedsd-lab','MATERIALS AND DESIGN'];
  var els=root.querySelectorAll('*');
  for(var i=els.length-1;i>=0;i--){
    var el=els[i]; if(el.children.length>2) continue;
    var t=el.textContent||''; if(!t||t.length>200) continue;
    for(var k=0;k<bad.length;k++){ if(t.indexOf(bad[k])>=0){ if(el.parentNode) el.parentNode.removeChild(el); break; } }
  }
}
function _stripPageNo(root){
  var els=root.querySelectorAll('*');
  for(var i=0;i<els.length;i++){
    var el=els[i]; if(el.children.length>3) continue;
    var t=(el.textContent||'').replace(/\s+/g,' ').trim();
    if(t.length>48) continue;
    if(/page/i.test(t) && /\d+\s*(of|\/)\s*\d+/i.test(t)) el.style.display='none';
  }
}
function _imgFromCanvas(d,cv,u){
  var im=d.createElement('img'); im.src=u;
  var w0=cv.offsetWidth||cv.width||300, h0=cv.offsetHeight||cv.height||200;
  im.setAttribute('width',w0); im.setAttribute('height',h0);
  im.style.cssText='max-width:100%;height:auto;display:block';
  return im;
}
function platReport(t){
  var f=document.getElementById('f-'+t); if(!f||!f.contentDocument) return null;
  var w=f.contentWindow, d=f.contentDocument, node=null;
  try{ if(!(t==='gradation' && w.__cap && w.__cap.length>800)) _prepPlatform(t); }catch(e){}
  var body='', css='', dir=(t==='atterberg')?'rtl':'ltr';
  if(t==='gradation' && w.__cap && w.__cap.length>800){
    var cap=w.__cap;
    var mm=cap.match(/<body[^>]*>([\s\S]*)<\/body>/i);
    var re=/<style[^>]*>([\s\S]*?)<\/style>/gi, m2;
    while((m2=re.exec(cap))){ css+=m2[1]+'\n'; }
    body=(mm?mm[1]:cap).replace(/Page\s*\d+\s*of\s*\d+/gi,'');
    body=body.replace(/<([a-z]+)[^>]*>[^<]*(?:mohamedsd-lab|Platform\s*:)[^<]*<\/\1>/gi,'');
    body=body.replace(/MATERIALS AND DESIGN/gi,'');
  } else {
    if(t==='gradation') node=d.getElementById('a4Report');
    else if(t==='atterberg') node=d.getElementById('reportWrapper');
    else node=d.getElementById('reportOverlay1557')||d.getElementById('reportOverlay698');
    if(!node) return null;
    var st=node.style, prev=[st.display, st.visibility, st.position, st.left, st.top], forced=false;
    if(!node.offsetHeight || w.getComputedStyle(node).display==='none'){
      st.display='block'; st.visibility='hidden'; st.position='absolute'; st.left='-12000px'; st.top='0'; forced=true;
    }
    var clone=node.cloneNode(true);
    if(forced){ clone.style.display='block'; clone.style.visibility='visible'; clone.style.position='static'; clone.style.left='auto'; clone.style.top='auto'; }
    var si=node.querySelectorAll('input,select,textarea'), di=clone.querySelectorAll('input,select,textarea');
    for(var i=0;i<di.length;i++){
      var src=si[i], el=di[i], v=src?(src.value||''):'';
      var sp=d.createElement('span'); sp.textContent=v; sp.style.cssText='font:inherit;color:inherit';
      if(el.parentNode) el.parentNode.replaceChild(sp, el);
    }
    Array.prototype.forEach.call(clone.querySelectorAll('button,.btn,.btn-calc,.no-print'), function(b){ if(b.parentNode) b.parentNode.removeChild(b); });
    if(t==='atterberg' && w.__png){
      var pmap={'flowChartReport':w.__png.flow2||w.__png.flow,'plasticityChartReport':w.__png.plast2||w.__png.plast};
      Array.prototype.forEach.call(clone.querySelectorAll('canvas'), function(cv){
        var u=pmap[cv.id]; if(u && cv.parentNode) cv.parentNode.replaceChild(_imgFromCanvas(d,cv,u), cv);
      });
    }
    var sc=node.querySelectorAll('canvas'), dc=clone.querySelectorAll('canvas');
    for(var j=0;j<dc.length;j++){
      try{ var u2=sc[j].toDataURL('image/png'); if(u2 && u2.length>4000 && dc[j].parentNode) dc[j].parentNode.replaceChild(_imgFromCanvas(d,dc[j],u2), dc[j]); }catch(e){}
    }
    if(clone.className && /overlay/.test(clone.className)){
      clone.style.position='static'; clone.style.inset='auto'; clone.style.background='#fff';
      clone.style.padding='0'; clone.style.overflow='visible'; clone.style.zIndex='auto';
    }
    st.display=prev[0]; st.visibility=prev[1]; st.position=prev[2]; st.left=prev[3]; st.top=prev[4];
    try{ if(t==='proctor' && typeof w.closeReport1557==='function' && !prev[0]) w.closeReport1557(); }catch(e){}
    _stripBrand(clone); _stripPageNo(clone);
    body=clone.outerHTML;
    Array.prototype.forEach.call(d.querySelectorAll('style'), function(x){ css+=x.textContent+'\n'; });
  }
  var W=RPT_W[t]||794;
  var html='<!doctype html><html lang="ar" dir="'+dir+'"><head><meta charset="utf-8"><style>'+css+'</style>'
    +'<style>html,body{margin:0;background:#fff}body{width:'+W+'px;overflow-x:hidden}img{max-width:100%}</style></head><body>'+body+'</body></html>';
  return {html:html,w:W};
}
function _measureH(html,W){
  var f=document.createElement('iframe');
  f.style.cssText='position:fixed;left:-20000px;top:0;width:'+W+'px;height:900px;border:0;visibility:hidden';
  document.body.appendChild(f);
  var h=0;
  try{
    var d=f.contentDocument||f.contentWindow.document;
    d.open(); d.write(html); d.close();
    var b=d.body, top=b.getBoundingClientRect().top, maxB=0;
    for(var i=0;i<b.children.length;i++){
      var el=b.children[i];
      if(el.tagName==='SCRIPT'||el.tagName==='STYLE'||el.tagName==='LINK') continue;
      var rc=el.getBoundingClientRect();
      if(rc.height>0 && rc.bottom>maxB) maxB=rc.bottom;
    }
    h=Math.ceil(maxB-top);
    if(!h||h<200) h=Math.max(b.scrollHeight||0, d.documentElement.scrollHeight||0);
  }catch(e){}
  if(f.parentNode) f.parentNode.removeChild(f);
  return h||1000;
}
function lhHead(){
  var o=lhRead(); var im=o&&o.h;
  if(!im||!im.src) return {html:'',h:0};
  var H=Math.round(718*(im.h/im.w));
  var cap=Math.round(1063*0.20), sc=H>cap?(cap/H):1;
  var W=Math.round(718*sc);
  return {html:'<div class="lh" style="width:'+W+'px;margin:0 auto 5px"><img src="'+im.src+'" alt=""></div>',h:Math.round(H*sc)};
}
function rptFull(t,title,no){
  var cap='<div class="pgcap"><b>تقرير '+title.n+' — '+title.t+'</b><span>'+title.c+'</span></div>';
  var lh=lhHead();
  var r=platReport(t);
  if(!r) return '<section class="pgwrap">'+cap+lh.html+'<div class="rp-miss">التقرير مش جاهز — احسب النتايج في التبويب الأول.</div></section>';
  var H=_measureH(r.html,r.w)+30;
  var S=Math.min(718/r.w, Math.max(420,930-lh.h)/H);
  var H2=Math.ceil(H*S);
  return '<section class="pgwrap">'+cap+lh.html
    +'<div class="pgsc" style="height:'+H2+'px;width:'+Math.round(r.w*S)+'px"><iframe class="pgf" style="width:'+r.w+'px;height:'+H+'px;transform:scale('+S+');transform-origin:top right" srcdoc="'+_esc(r.html)+'"></iframe></div>'
    +'<div class="pgno">'+no+'</div></section>';
}
function _snap(w,cv){
  try{ if(!cv) return '';
    if(w.Chart && w.Chart.getChart){ var ch=w.Chart.getChart(cv); if(ch){ try{ ch.options.animation=false; ch.resize(); ch.update('none'); if(ch.render) ch.render(); }catch(e){} } }
    var u=cv.toDataURL('image/png'); return (u&&u.length>4000)?u:'';
  }catch(e){ return ''; }
}
function _prepPlatform(t){
  var f=document.getElementById('f-'+t); if(!f||!f.contentWindow) return;
  var w=f.contentWindow;
  if(t!=='gradation' && w.__prepped) return;
  if(t!=='gradation') w.__prepped=1;
  try{
    var el=f;
    while(el && el!==document.body){
      var cs=window.getComputedStyle(el);
      if(cs && (cs.display==='none'||cs.visibility==='hidden')){
        el.style.setProperty('display','block','important');
        el.style.setProperty('visibility','visible','important');
      }
      el=el.parentElement;
    }
  }catch(e){}
  try{ if(!w.__printHooked){ w.__printHooked=1; w.print=function(){}; } }catch(e){}
  try{
    if(t==='gradation'){
      w.__cap='';
      w.open=function(){ return {document:{open:function(){},write:function(h){ w.__cap+=h; },close:function(){}}, focus:function(){}, print:function(){}, closed:false}; };
      if(typeof w.printReport==='function') w.printReport();
    } else if(t==='atterberg'){
      w.__png={};
      try{ w.switchTab(3); }catch(e){}
      setTimeout(function(){
        try{ w.__png.flow=_snap(w, w.document.getElementById('flowChartTab3')); }catch(e){}
        try{ w.switchTab(4); }catch(e){}
        setTimeout(function(){
          try{ w.__png.plast=_snap(w, w.document.getElementById('plasticityTab4')); }catch(e){}
          try{ w.switchTab(5); }catch(e){}
          setTimeout(function(){
            try{ w.__png.flow2=_snap(w, w.document.getElementById('flowChartReport')); }catch(e){}
            try{ w.__png.plast2=_snap(w, w.document.getElementById('plasticityChartReport')); }catch(e){}
          }, 600);
        }, 600);
      }, 600);
    } else if(t==='proctor'){
      if(typeof w.buildReport1557==='function') w.buildReport1557();
      if(typeof w.forceChartRender==='function') w.forceChartRender('1557');
      setTimeout(function(){
        var u=_snap(w, w.document.getElementById('proctorChart1557'));
        w.__pngP=u||'';
        var im=w.document.getElementById('rp-chartImg');
        if(u&&im){ try{ im.src=u; }catch(e){} }
      }, 700);
    }
  }catch(e){}
}
function openCombinedReport(){
  var s=rptSel();
  if(s.g) _prepPlatform('gradation');
  if(s.a) _prepPlatform('atterberg');
  if(s.p) _prepPlatform('proctor');
  setTimeout(_buildCombinedReport, 3200);
}
function _buildCombinedReport(){
  var s=rptSel();
  if(!(s.g||s.a||s.p)){ flash('علّم على اختبار واحد على الأقل'); return; }
  try{ refreshResults(); }catch(e){}
  var sel=[];
  if(s.g) sel.push(['gradation',{n:'١',t:'التدرج الحبيبي',c:'ASTM D6913'}]);
  if(s.a) sel.push(['atterberg',{n:'٢',t:'حدود أتربيرج',c:'ASTM D4318'}]);
  if(s.p) sel.push(['proctor',{n:'٣',t:'البروكتور',c:'ASTM D1557 / D698'}]);
  var AR=['','١','٢','٣','٤','٥','٦','٧','٨','٩','١٠'];
  var N=sel.length+1;
  function pgno(i){ return 'صفحة '+AR[i]+' من '+AR[N]; }
  var secs=sel.map(function(x,i){ return rptFull(x[0],x[1],pgno(i+2)); }).join('');
  var meta=[
    ST.code?['كود العينة',ST.code]:null,
    ST.project?['المشروع',ST.project]:null,
    ST.client?['العميل',ST.client]:null,
    ST.date?['التاريخ',ST.date]:null
  ].filter(Boolean);
  var RS=(window.__RES||{});
  function _kv(l,v){ return (v===''||v===null||v===undefined)?null:('<span class="sv">'+l+'</span> <b>'+v+'</b>'); }
  var sumRows=[];
  if(s.g){
    var gg=RS.g||{};
    var gp=[_kv('Cu',isFinite(gg.cu)?fmt(gg.cu,2):''),_kv('Cc',isFinite(gg.cc)?fmt(gg.cc,2):''),
            _kv('المار #200',isFinite(gg.p200)?fmt(gg.p200,1)+'%':''),_kv('USCS',gg.uscs||''),_kv('AASHTO',gg.aashto||'')].filter(Boolean);
    sumRows.push(['التدرج الحبيبي','D6913',gp.length?gp.join(' · '):'غير مُسجَّل']);
  }
  if(s.a){
    var aa=RS.a||{}, li='';
    if(isFinite(aa.ll)&&isFinite(aa.pi)&&aa.pi>0&&RS.p&&isFinite(RS.p.omc)) li=fmt((aa.ll-RS.p.omc)/aa.pi,2);
    var ap=[_kv('LL',isFinite(aa.ll)?fmt(aa.ll,1)+'%':''),_kv('PL',isFinite(aa.pl)?fmt(aa.pl,1)+'%':''),
            _kv('PI',isFinite(aa.pi)?fmt(aa.pi,1)+'%':''),_kv('LI',li)].filter(Boolean);
    sumRows.push(['حدود أتربيرج','D4318',ap.length?ap.join(' · '):'غير مُسجَّل']);
  }
  if(s.p){
    var pp=RS.p||{}, cl=(RS.cls&&RS.cls.uscs)||(RS.g&&RS.g.uscs)||'';
    var pp2=[_kv('MDD',isFinite(pp.mdd)?fmt(pp.mdd,3)+' جم/سم³':''),_kv('OMC',isFinite(pp.omc)?fmt(pp.omc,1)+'%':''),
             _kv('التصنيف',cl)].filter(Boolean);
    sumRows.push(['البروكتور','D1557 / D698',pp2.length?pp2.join(' · '):'غير مُسجَّل']);
  }
  var sumHTML='<div class="cov-lab">ملخص النتايج</div><table class="cov-sum"><thead><tr><th>الاختبار</th><th>المواصفة</th><th>أهم النتايج</th></tr></thead><tbody>'
    +sumRows.map(function(r){ return '<tr><td>'+r[0]+'</td><td>'+r[1]+'</td><td>'+r[2]+'</td></tr>'; }).join('')
    +'</tbody></table>';
  var lhc=lhHead();
  var cover='<section class="pgcover" style="min-height:'+Math.max(360,1063-lhc.h-14)+'px">'
    +'<div class="cov-top"><h1>تقرير اختبارات التربة</h1><p>تقرير مجمّع — '+sel.length+' اختبار في '+N+' صفحات</p></div>'
    +lhc.html
    +'<div class="cov-body">'
    +'<table class="rp-meta"><tbody>'
    + meta.map(function(m){ return '<tr><th>'+m[0]+'</th><td>'+m[1]+'</td></tr>'; }).join('')
    +'</tbody></table>'
    +'<div class="cov-lab">الاختبارات المشمولة</div>'
    +'<div class="cov-list">'+sel.map(function(x){ return '<div><b>'+x[1].n+' — '+x[1].t+'</b><span>'+x[1].c+'</span></div>'; }).join('')+'</div>'
    +sumHTML
    +'</div>'
    +'<div class="cov-foot"><span>'+(ST.code||'')+'</span><span>'+pgno(1)+'</span></div>'
    +'</section>';
  var doc='<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8">'
    +'<title>'+(ST.code||'تقرير مجمّع')+'</title>'
    +'<link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800;900&display=swap" rel="stylesheet">'
    +'<style>'
    +'@page{size:A4;margin:8mm 8mm 8mm}'
    +'*{box-sizing:border-box}'
    +'body{margin:0;font-family:Cairo,system-ui,sans-serif;color:#1f2937;font-size:11px;line-height:1.6;background:#fff}'
    +'.pgcover{page-break-after:always;display:flex;flex-direction:column}'+'.cov-body{flex:1;display:flex;flex-direction:column;justify-content:center}'
    +'.cov-top{border-bottom:3px solid #1E3A8A;padding-bottom:10px;margin-bottom:14px}'
    +'.cov-top h1{font-size:27px;margin:0;color:#111827}'
    +'.cov-top p{margin:4px 0 0;font-size:11px;color:#6b7280}'
    +'.rp-meta{width:100%;border-collapse:collapse;margin-bottom:8px}'
    +'.rp-meta th{background:#f3f4f6;text-align:right;font-size:10px;padding:4px 6px;border:1px solid #e5e7eb;width:18%;color:#374151}'
    +'.rp-meta td{font-size:10px;padding:4px 6px;border:1px solid #e5e7eb;font-weight:700}'
    +'.pgcover .rp-meta{margin-top:2mm}'
    +'.pgcover .rp-meta th{font-size:11.5px;padding:10px 12px;width:24%}'
    +'.pgcover .rp-meta td{font-size:12.5px;padding:10px 12px}'
    +'.cov-lab{margin:9mm 0 4mm;font-size:12.5px;font-weight:800;color:#1E3A8A;border-top:1px solid #e5e7eb;padding-top:12px}'
    +'.cov-list{display:grid;gap:8px}'
    +'.cov-list div{background:#eef2ff;border:1px solid #dbeafe;border-radius:6px;padding:9px 12px;display:flex;justify-content:space-between;align-items:center;gap:10px}'+'.cov-sum{width:100%;border-collapse:collapse;font-size:10.5px}'+'.cov-sum th{background:#1E3A8A;color:#fff;text-align:right;padding:6px 8px;font-size:10px}'+'.cov-sum td{border:1px solid #e5e7eb;padding:6px 8px;vertical-align:middle;line-height:1.7}'+'.cov-sum td:first-child{font-weight:800;color:#1E3A8A;width:26%}'+'.cov-sum td:nth-child(2){width:15%;font-size:9.5px;color:#6b7280;font-weight:700;white-space:nowrap}'+'.cov-sum .sv{color:#6b7280;font-size:9px}'+'.cov-sum b{color:#111827;font-weight:800}'+'.cov-sum tbody tr:nth-child(even) td{background:#f8fafc}'+'.cov-sum tbody tr:hover td{background:#fff}'
    +'.cov-list b{font-size:13.5px;font-weight:800;color:#1E3A8A}'
    +'.cov-list span{font-size:11px;color:#6b7280;font-weight:700;white-space:nowrap}'
    +'.cov-foot{margin-top:auto;border-top:1px solid #e5e7eb;padding-top:7px;display:flex;justify-content:space-between;font-size:9.5px;color:#6b7280}'
    +'.pgwrap{page-break-inside:avoid;margin:0}'
    +'.pgwrap+.pgwrap{page-break-before:always}'
    +'.pgcap{display:flex;justify-content:space-between;align-items:center;gap:8px;background:#eef2ff;border-radius:4px;padding:4px 8px;margin-bottom:4px}'
    +'.pgcap b{font-size:10px;font-weight:800;color:#1E3A8A}'
    +'.pgcap span{font-size:8.5px;color:#6b7280;font-weight:700}'
    +'.lh{margin:0 0 5px}.lh img{width:100%;max-width:100%;height:auto;display:block}'
    +'.pgsc{position:relative;overflow:hidden;margin:0 auto}'
    +'.pgf{border:0;display:block;position:absolute;top:0;right:0;background:#fff}'
    +'.pgno{font-size:9px;color:#6b7280;text-align:center;margin-top:4px;border-top:1px solid #f3f4f6;padding-top:3px}'
    +'.rp-miss{border:1px dashed #d1d5db;border-radius:6px;padding:10px;text-align:center;color:#6b7280;font-size:10px;background:#fafafa}'
    +'</style></head><body>'+cover+secs+'</body></html>';

  __REPORTED=true; updateStepper();
  try{ window.__rptDoc=doc; }catch(e){}
  var w=window.open('','_blank');
  if(!w){ flash('المتصفح منع النافذة — اسمح بالنوافذ المنبثقة'); return; }
  w.document.open(); w.document.write(doc); w.document.close();
  setTimeout(function(){ try{ w.focus(); w.print(); }catch(e){} },700);
}
