
/* ═══ Utilities ═══ */
function v(id){const x=parseFloat(document.getElementById(id).value);return isNaN(x)?0:x}
function fmt(n){return(isNaN(n)||!isFinite(n))?'—':n.toFixed(1)}
function fmtPct1(n){return(isNaN(n)||!isFinite(n))?'—':n.toFixed(1)+'%'}
function fmtPct(n){return(isNaN(n)||!isFinite(n))?'—':window._ppR(n)+'%'}
function showStatus(msg,ok){const el=document.getElementById('status');el.textContent=msg;el.className=ok?'status-ok':'status-err'}

/* ═══ Tab switching ═══ */
function switchMainTab(name){
  ['project','log','test','single','simp','report'].forEach(t=>{
    const sec=document.getElementById('tab_'+t);
    const btn=document.getElementById('btn_'+t);
    if(sec) sec.classList.toggle('active', t===name);
    if(btn) btn.classList.toggle('active', t===name);
  });
  if(name==='report'){syncReport();updateReportTable();updateReportChart();}
  if(name==='log'&&window.SampleLog) SampleLog.render();
  /* keep the gradation chart sized to its card when its tab becomes visible */
  if((name==='test'||name==='single'||name==='simp')&&window.Plotly){
    const cid=name==='test'?'gradChart':name==='single'?'s1_gradChart':'ss_chart';
    setTimeout(()=>{const el=document.getElementById(cid); if(el&&el.data) try{Plotly.Plots.resize(el);}catch(e){}},80);
  }
}

function showGuideTab(id, btn){
  document.querySelectorAll('#guideModal .gtab-content').forEach(el=>el.style.display='none');
  document.querySelectorAll('#guideModal .inner-gtab').forEach(el=>el.classList.remove('active'));
  document.getElementById(id).style.display='block';
  btn.classList.add('active');
}

/* ═══ Main calculate ═══ */
function calculate(){
  /* 1stCP dry weight — from wet weight + moisture specimen */
  const CP1Mm=parseFloat(document.getElementById('cp1mm').value);
  const wcp  =parseFloat(document.getElementById('wcp').value);
  let CP1_Md=0;
  if(!isNaN(CP1Mm)&&CP1Mm>0&&!isNaN(wcp)&&wcp>=0){
    CP1_Md=CP1Mm/(1+wcp/100);
    document.getElementById('cp1md_disp').textContent=CP1_Md.toFixed(3)+' g';
    document.getElementById('cp1md').value=CP1_Md;
  } else {
    document.getElementById('cp1md_disp').textContent='—';
    document.getElementById('cp1md').value=0;
  }

  const FP_Mm=v('fpmm'), wfp=v('wfp');

  /* SubS1 dry weight — computed from wet weight + moisture */
  const SubS1Mm=parseFloat(document.getElementById('subs1mm').value);
  const SubS1w =parseFloat(document.getElementById('subs1w').value);
  let SubS1=0;
  if(!isNaN(SubS1Mm)&&SubS1Mm>0&&!isNaN(SubS1w)&&SubS1w>=0){
    SubS1=SubS1Mm/(1+SubS1w/100);
    document.getElementById('subs1md_disp').textContent=SubS1.toFixed(3)+' g';
    document.getElementById('subs1md').value=SubS1;
  } else {
    document.getElementById('subs1md_disp').textContent='—';
    document.getElementById('subs1md').value=0;
  }

  /* SubS2 dry weight — entered directly */
  const SubS2Raw=parseFloat(document.getElementById('subs2md_input').value);
  const SubS2=(!isNaN(SubS2Raw)&&SubS2Raw>0)?SubS2Raw:0;
  document.getElementById('subs2md').value=SubS2;
  const FP_Md=FP_Mm/(1+wfp/100);
  const S_Md=CP1_Md+FP_Md;
  document.getElementById('fpmd_disp').textContent=FP_Md?FP_Md.toFixed(3)+' g':'—';
  document.getElementById('smd_disp').textContent=S_Md?S_Md.toFixed(3)+' g':'—';

  if(!S_Md){showStatus('Enter basic data first',false);return;}

  /* ── Dynamic Sep lookups ── */
  /* Sep.1=coarser (1st physical sep on whole sample), Sep.2=finer (2nd sep on 1stSubS) */
  const sep1val=parseFloat(document.getElementById('sep1').value)||19;  // COARSER
  const sep2val=parseFloat(document.getElementById('sep2').value)||9.5;  // FINER
  const D2_CPID   ={75:'cp_75',63:'cp_63',50:'cp_50',37.5:'cp_375',25:'cp_25',19:'cp_19'};
  const D2_SS1ID  ={75:'ss1_75',63:'ss1_63',50:'ss1_50',37.5:'ss1_375',25:'ss1_25',19:'ss1_19',9.5:'ss1_95',4.75:'ss1_475'};
  const D2_SS1PID ={75:'p_ss1_75',63:'p_ss1_63',50:'p_ss1_50',37.5:'p_ss1_375',25:'p_ss1_25',19:'p_ss1_19',9.5:'p_ss1_95',4.75:'p_ss1_475'};
  const D2_LBLS   ={75:'3"',63:'2½"',50:'2"',37.5:'1½"',25:'1"',19:'¾"',9.5:'⅜"',4.75:'No.4',2:'No.10',0.425:'No.40',0.15:'No.100',0.075:'No.200'};
  const D2_ALL    =[75,63,50,37.5,25,19,9.5,4.75,2,0.425,0.15,0.075];

  const cp={75:v('cp_75'),63:v('cp_63'),50:v('cp_50'),37.5:v('cp_375'),25:v('cp_25'),19:v('cp_19')};

  /* CP passing % — only for sieves >= sep2val */
  const cpPassIDs={75:'p_cp_75',63:'p_cp_63',50:'p_cp_50',37.5:'p_cp_375',25:'p_cp_25',19:'p_cp_19'};
  [75,63,50,37.5,25,19].forEach(m=>{
    const el=document.getElementById(cpPassIDs[m]);
    if(el) el.textContent=m>=sep1val?fmtPct((1-cp[m]/S_Md)*100):'—';
  });

  const cpAtSep1=cp[sep1val]!==undefined?cp[sep1val]:v(D2_CPID[sep1val]||'cp_19');
  const CSCF1=(1-cpAtSep1/S_Md)*100;

  /* 1stSubS passing % — sieves between sep2val..sep1val
     Iterate coarser→finer (descending mm) and cap each value so passing
     never increases as sieve size decreases (monotonic constraint). */
  let prevSS1Pass=CSCF1; /* upper bound = Sep.1 passing */
  [75,63,50,37.5,25,19,9.5,4.75].forEach(mm=>{
    const el=document.getElementById(D2_SS1PID[mm]);
    if(!el) return;
    if(mm>=sep2val&&mm<=sep1val){
      const ssv=v(D2_SS1ID[mm]);
      const rawPass=CSCF1*(1-ssv/SubS1);
      const cappedPass=Math.min(rawPass, prevSS1Pass);
      el.textContent=fmtPct(cappedPass);
      prevSS1Pass=cappedPass;
    } else el.textContent='—';
  });

  const ss1AtSep2=v(D2_SS1ID[sep2val]||'ss1_95');
  const CSCF2=CSCF1*(1-ss1AtSep2/SubS1);
  document.getElementById('cscf1_val').textContent=fmtPct1(CSCF1);
  document.getElementById('cscf2_val').textContent=fmtPct1(CSCF2);

  /* ── 2ndSubS effective weight for sieve calcs:
       use washed+dried weight if entered, else fall back to SubS2,Md ── */
  const ss2WashedEl=document.getElementById('ss2_washed_md');
  const ss2WashedVal=ss2WashedEl?parseFloat(ss2WashedEl.value):NaN;
  const SubS2eff=(!isNaN(ss2WashedVal)&&ss2WashedVal>0)?ss2WashedVal:SubS2;
  const d2WashLossFrac=(SubS2>0&&SubS2eff<SubS2)?(SubS2-SubS2eff)/SubS2:0;

  const FP1_Md=S_Md-cpAtSep1;
  const FP2_Md=(FP1_Md/SubS1)*(SubS1-ss1AtSep2);
  document.getElementById('cffp2_val').textContent=(SubS2eff?FP2_Md/SubS2eff:0).toFixed(4);

  /* ── Wash Loss display ── */
  const washBar=document.getElementById('wash_loss_bar');
  const washLossDisp=document.getElementById('wash_loss_disp');
  const washLossPct =document.getElementById('wash_loss_pct');
  const washLossNote=document.getElementById('wash_loss_note');
  const sieveSumDisp=document.getElementById('sieve_sum_disp');
  const sieveCheckDisp=document.getElementById('sieve_check_disp');

  if(!isNaN(ss2WashedVal)&&ss2WashedVal>0&&SubS2>0){
    if(washBar) washBar.style.display='flex';
    const lossGm=SubS2-ss2WashedVal;
    const lossPct=(lossGm/SubS2)*100;
    if(washLossDisp) washLossDisp.textContent=lossGm.toFixed(2)+' g';
    if(washLossPct)  washLossPct.textContent=lossPct.toFixed(2)+'%';
    /* Mass balance after dry sieving: FCMR of Pan (total cumulative) vs washed dry weight */
    const panCum=v('ss2_pan');
    if(sieveSumDisp) sieveSumDisp.textContent=panCum.toFixed(2)+' g';
    const dryLoss=ss2WashedVal-panCum;            /* + = loss , − = gain */
    const dryLossP=dryLoss/ss2WashedVal*100;
    if(sieveCheckDisp){
      sieveCheckDisp.textContent=(dryLoss>=0?'−':'+')+Math.abs(dryLoss).toFixed(2)+' g';
      sieveCheckDisp.style.color=Math.abs(dryLossP)<=0.5?'#1F6B3A':'#c62828';
    }
    if(washLossNote){
      const ok=panCum>0&&Math.abs(dryLossP)<=0.5;
      washLossNote.style.background=panCum<=0?'#fff3e0':ok?'#e8f5e9':'#ffebee';
      washLossNote.style.color=panCum<=0?'#8B4500':ok?'#1F6B3A':'#c62828';
      const p200=lossGm+Math.max(0,panCum-v('ss2_0075'));
      if(panCum<=0) washLossNote.textContent='⚠️ أدخل الوزن التراكمي بعد Pan لإتمام فحص ميزان الكتلة';
      else if(ok)   washLossNote.textContent='✅ النخل الجاف سليم — لا يوجد فقدان في العينة ('+dryLossP.toFixed(2)+'%) | المار No.200 = '+p200.toFixed(2)+' g (فاقد غسيل + Pan)';
      else          washLossNote.textContent='❌ '+(dryLoss>0?'فقد':'زيادة')+' أثناء النخل الجاف: '+Math.abs(dryLoss).toFixed(2)+' g ('+Math.abs(dryLossP).toFixed(2)+'%) — يتجاوز 0.5% | المار No.200 = '+p200.toFixed(2)+' g';
    }
  } else {
    if(washBar) washBar.style.display='none';
  }

  const fcmr={'9.5':v('ss2_95'),'4.75':v('ss2_475'),'2':v('ss2_2'),'0.425':v('ss2_0425'),'0.15':v('ss2_015'),'0.075':v('ss2_0075')};
  const partialIds={'9.5':'fp_95','4.75':'fp_475','2':'fp_2','0.425':'fp_0425','0.15':'fp_015','0.075':'fp_0075'};
  /* % مار جزئي = (1 − FCMR / SubS2,Md) × 100 — dry weight BEFORE washing */
  Object.keys(fcmr).forEach(k=>{
    const el=document.getElementById(partialIds[k]);
    if(!el) return;
    el.textContent = SubS2>0 ? fmtPct(Math.max(0,(1-fcmr[k]/SubS2)*100)) : '—';
  });
  const FCMR_pan2=v('ss2_pan');
  {const el=document.getElementById('fp_pan'); if(el) el.textContent = SubS2>0 ? fmtPct(Math.max(0,(1-FCMR_pan2/SubS2)*100)) : '—';}

  /* Build summary rows — fully dynamic */
  const labels={
    coarse:'CMR = 1stCP,CumRet → % مار = (1−CMR/S,Md)×100',
    sep2:'CMR@Sep.2 → 1stCSCF',
    ss1mid:'CMR = 1stCP + (FP1/SubS1)×FCMR → CSCF1×(1−FCMR/SubS1)',
    sep1:'CMR = 1stCP + (FP1/SubS1)×FCMR@Sep.1 → 2ndCSCF',
    fine:'CMR = 1stCP + (FP1/SubS1)×[ss1@Sep1 + FCMR×(SubS1−ss1@Sep1)/SubS2]'
  };
  const rows=[];
  /* CP sieves ≥ sep1 (coarser) */
  D2_ALL.filter(mm=>mm>=sep1val).forEach(mm=>{
    const cmrV=cp[mm]!==undefined?cp[mm]:0;
    rows.push({lbl:D2_LBLS[mm]+(mm===sep1val?' (Sep.1)':''),mm,type:mm===sep1val?'sep2':'coarse',cmr:cmrV});
  });
  /* 1stSubS intermediate sep2 < mm < sep1 */
  D2_ALL.filter(mm=>mm>sep2val&&mm<sep1val).forEach(mm=>{
    const ss1v=v(D2_SS1ID[mm]||'ss1_19');
    /* CMR cannot be less than cpAtSep1 (monotonic: finer sieves retain ≥ coarser) */
    const cmrRaw=cpAtSep1+(FP1_Md/SubS1)*ss1v;
    rows.push({lbl:D2_LBLS[mm],mm,type:'ss1mid',cmr:Math.max(cmrRaw,cpAtSep1)});
  });
  /* Sep2 row (finer) */
  const cmrSep2Raw=cpAtSep1+(FP1_Md/SubS1)*ss1AtSep2;
  rows.push({lbl:D2_LBLS[sep2val]+' (Sep.2)',mm:sep2val,type:'sep1',cmr:Math.max(cmrSep2Raw,cpAtSep1)});
  /* 2ndSubS sieves < sep2 (finer) */
  /* Compute CMR at sep2 for bounding lower rows */
  const cmrAtSep2=Math.max(cmrSep2Raw,cpAtSep1);
  D2_ALL.filter(mm=>mm<sep2val).forEach(mm=>{
    const fk=String(mm);
    /* Correct formula: use SubS2 (full weight before washing) as denominator.
       Wash loss (all < No.200) passes through ALL sieves, so:
       passing = (SubS2eff - FCMR + WashLoss) / SubS2 = (SubS2 - FCMR) / SubS2
       For No.200: fcmrVal = SubS2eff → passing = WashLoss/SubS2 (unified, no special case) */
    const fcmrVal = fcmr[fk]||0;
    const cmrRaw = SubS2>0
      ? cpAtSep1 + (FP1_Md/SubS1) * (ss1AtSep2 + fcmrVal*(SubS1-ss1AtSep2)/SubS2)
      : cpAtSep1 + (FP1_Md/SubS1) * ss1AtSep2;
    /* CMR must be monotonically non-decreasing as sieve size decreases */
    rows.push({lbl:D2_LBLS[mm],mm,type:'fine',cmr:Math.max(cmrRaw,cmrAtSep2)});
  });

  /* Enforce global monotonicity pass-through: sort rows descending by mm,
     then ensure each row's CMR >= previous row's CMR */
  let prevCmr=0;
  rows.forEach(r=>{r.cmr=Math.max(r.cmr,prevCmr);prevCmr=r.cmr;});

  const body=document.getElementById('summaryBody');
  body.innerHTML='';
  _gradData=[];
  _trimLeading100(rows, r=>Math.min((1-r.cmr/S_Md)*100,100), _trimOn('chkTrim_d')).forEach(r=>{
    const pp=Math.min((1-r.cmr/S_Md)*100, 100); /* passing % cannot exceed 100% */
    const tr=document.createElement('tr');
    const cls=(r.type==='fine'||r.type==='ss1mid')?'td-calc':r.type==='sep1'?'td-sep':'td-pass';
    tr.innerHTML=`<td><b>${r.lbl}</b></td><td>${r.mm}</td><td class="td-input">${fmt(r.cmr)}</td><td class="${cls}" data-mm="${r.mm}">${fmtPct(pp)}</td><td>${fmtPct(pp)}</td><td style="font-size:10px;color:#666;text-align:right">${labels[r.type]}</td>`;
    body.appendChild(tr);
    if(!isNaN(pp)&&isFinite(pp)) _gradData.push({mm:r.mm,pass:pp});
  });
  /* Pan row — excluded from gradation curve and classification (no data-mm) */
  if(SubS2>0){
    const cmrPan=cpAtSep1+(FP1_Md/SubS1)*(ss1AtSep2+FCMR_pan2*(SubS1-ss1AtSep2)/SubS2);
    const ppPan=Math.max(0,(1-cmrPan/S_Md)*100);
    const _panEmpty=((document.getElementById('ss2_pan')?.value)||'').trim()==='';
    const trP=document.createElement('tr');
    trP.style.background='#fff3e0';
    trP.innerHTML=`<td><b>Pan</b><br><span style="font-size:8px;color:#8B4500">فاقد الغسيل + Pan (مش منخل)</span></td><td>-</td><td class="td-input">${_panEmpty?'—':fmt(cmrPan)}</td><td class="td-calc">${_panEmpty?'—':fmtPct(ppPan)}</td><td>${_panEmpty?'—':fmtPct(ppPan)}</td><td style="font-size:10px;color:#666;text-align:right">CMR = 1stCP + (FP1/SubS1)×[ss1@Sep2 + FCMR<sub>pan</sub>×(SubS1−ss1@Sep2)/SubS2] → % مار = 2ndCSCF × (1 − FCMR<sub>pan</sub>/SubS2,Md)</td>`;
    body.appendChild(trP);
  }

  /* ── D10 / D30 / D60 / Cu / Cc ── */
  _D10=interpolateDn(_gradData,10);
  _D30=interpolateDn(_gradData,30);
  _D60=interpolateDn(_gradData,60);
  _Cu=(!isNaN(_D10)&&_D10>0)?_D60/_D10:NaN;
  _Cc=(!isNaN(_D10)&&!isNaN(_D30)&&!isNaN(_D60)&&_D60>0&&_D10>0)?(_D30*_D30)/(_D60*_D10):NaN;
  const fmt3=n=>(isNaN(n)||!isFinite(n))?'—':n.toFixed(3);
  const fmt2c=n=>(isNaN(n)||!isFinite(n))?'—':n.toFixed(2);
  document.getElementById('d10_val').textContent=fmt3(_D10);
  document.getElementById('d30_val').textContent=fmt3(_D30);
  document.getElementById('d60_val').textContent=fmt3(_D60);
  document.getElementById('cu_val').textContent=fmt2c(_Cu);
  document.getElementById('cc_val').textContent=fmt2c(_Cc);
  const cuOkG=!isNaN(_Cu)&&_Cu>=4&&!isNaN(_Cc)&&_Cc>=1&&_Cc<=3;
  const cuOkS=!isNaN(_Cu)&&_Cu>=6&&!isNaN(_Cc)&&_Cc>=1&&_Cc<=3;
  document.getElementById('cucc_check').textContent=
    (isNaN(_Cu)||isNaN(_Cc))?'N/A — Cu/Cc unavailable':
    v2CuLabel(_Cu,_Cc,_gradData);

  showStatus('✅ Calculation successful — ASTM D6913-17 Double Separation',true);
  document.getElementById('btnSave').disabled=false;
  _lastCalcMode = 'double';

  runClassification();
  renderChart();
  syncReport();
  updateReportTable();
  updateReportChart();
}

/* ═══ Auto-hide empty coarse sieves (Trim Leading 100% Sieves) ═══ */
function _trimOn(id){ const e=document.getElementById(id); return !e || e.checked; }
/* items: ordered coarse→fine. Keeps the last 100%-passing sieve before the first retained one. */
function _trimLeading100(items, ppFn, enabled){
  if(enabled===false || !items || !items.length) return items;
  const idx=items.findIndex(it=>{const p=ppFn(it);return !isNaN(p)&&isFinite(p)&&p<99.9999;});
  if(idx<=0) return items;           /* none retained yet, or first sieve already retains */
  return items.slice(idx-1);
}
/* Passing% for sieves that were hidden (coarser than all visible rows) is 100% */
function _passAboveTrim(cells, attr, mmTarget){
  let maxMm=-Infinity;
  cells.forEach(td=>{const v=parseFloat(td.getAttribute(attr)); if(v>maxMm) maxMm=v;});
  return (maxMm>-Infinity && mmTarget>maxMm+0.0001) ? 100 : NaN;
}
function _onTrimChange(mode){
  try{
    if(mode==='double'){ if(document.querySelector('#summaryBody td[data-mm]')) calculate(); }
    else if(mode==='single'){ if(document.querySelector('#s1_summaryBody td[data-s1mm]')) s1_calculate(); }
    else { if(typeof _ssGradFull!=='undefined' && _ssGradFull.length) ss_calculate(); }
  }catch(e){ console.error(e); }
}
function _ssTopMm(){ return (_ssGradData&&_ssGradData.length)?_ssGradData[0].mm:Infinity; }
function _uscsPendingFix(sym,name){
  const emptySym=!sym||sym==='—'||sym==='-';
  const emptyName=!name||name==='—'||/Enter LL/i.test(name);
  if(emptySym&&emptyName) return {sym:'—',name:'Enter LL & PL required'};
  return {sym,name};
}

/* ═══ Global gradation coefficients ═══ */
let _gradData=[], _D10=NaN, _D30=NaN, _D60=NaN, _Cu=NaN, _Cc=NaN;
/* ═══ Last successful calculation mode ═══ */
let _lastCalcMode = null; // 'double' | 'single'

/* ═══ Log-linear interpolation for Dn ═══ */
/* ── Log-Linear Interpolation for Dx (ASTM D6913) ──
   Sorted ascending by mm. Finds the bracket where % passing crosses targetPct
   and interpolates on the log10(diameter) axis. */
function interpolateDn(data, targetPct){
  const sorted = [...data]
    .filter(d => d.pass >= 0 && d.pass <= 100)
    .sort((a, b) => a.mm - b.mm);        // ascending: fine→coarse

  for(let i = 0; i < sorted.length - 1; i++){
    const p1 = sorted[i].pass,   d1 = sorted[i].mm;
    const p2 = sorted[i+1].pass, d2 = sorted[i+1].mm;
    if(p1 <= targetPct && p2 >= targetPct && p2 !== p1 && d1 > 0 && d2 > 0){
      /* Log-Linear Interpolation:  logD = logD1 + (t-p1)/(p2-p1)*(logD2-logD1) */
      const logD = Math.log10(d1) + (targetPct - p1) / (p2 - p1)
                   * (Math.log10(d2) - Math.log10(d1));
      return Math.pow(10, logD);
    }
  }
  /* Extrapolation below the finest point (ASTM D2487 Note 9) — only when fines ≤ 12 %,
     where D10 may fall under 0.075 mm and Cu/Cc are still required. */
  if(sorted.length>=2){
    const a0=sorted[0];
    if(targetPct<a0.pass && a0.pass<=12 && a0.mm>0){
      const b0=sorted.find(d=>d.mm>a0.mm && d.pass>a0.pass);
      if(b0){
        const logD=Math.log10(a0.mm)+(targetPct-a0.pass)/(b0.pass-a0.pass)*(Math.log10(b0.mm)-Math.log10(a0.mm));
        return Math.pow(10,logD);
      }
    }
  }
  return NaN;
}

/* storage for Simple Sieve Dx values (used by ss_renderChart) */
let _ssDx = {D10:NaN, D30:NaN, D60:NaN, D85:NaN};

/* ═══ Read combined passing from summaryBody ═══ */
function getCombinedPassing(mmTarget){
  const cells=document.querySelectorAll('#summaryBody tr td[data-mm]');
  for(const td of cells){
    if(Math.abs(parseFloat(td.getAttribute('data-mm'))-mmTarget)<0.0001){
      const val=parseFloat(td.textContent.replace('%','').trim());
      return isNaN(val)?NaN:val;
    }
  }
  return _passAboveTrim(cells,'data-mm',mmTarget);
}

/* ═══ AASHTO M 145 Classification ═══ */
function classifyAASHTO(getFn, ll, pl, isNP){
  /* AASHTO M 145 §5 (Report): all limiting values are whole numbers — fractions are rounded to the nearest whole number */
  const rnd=x=>isNaN(x)?NaN:Math.round(x);
  const p200=rnd(getFn(0.075)); const p40=rnd(getFn(0.425)); const p10=rnd(getFn(2));
  if(isNaN(p200)) return {symbol:'—',name:'',gi:'—',detail:'Run calculation first.',use:''};
  const PI=isNP?0:(!isNaN(ll)&&!isNaN(pl)&&pl<ll?rnd(ll-pl):NaN);
  ll=rnd(ll);
  const piOk=!isNaN(PI); const llOk=!isNaN(ll);
  /* Group Index (AASHTO M 145): A-1, A-3, A-2-4, A-2-5 => 0 ; A-2-6/A-2-7 => partial (PI) term only */
  function calcGI(f,l,pi,grp){
    if(isNaN(pi)||isNaN(l)) return 0;
    if(grp==='A-2-4'||grp==='A-2-5') return 0;
    let gi;
    if(grp==='A-2-6'||grp==='A-2-7') gi=0.01*(f-15)*(pi-10);
    else gi=(f-35)*(0.2+0.005*(l-40))+0.01*(f-15)*(pi-10);
    return Math.max(0,Math.round(gi));
  }
  const aashtoUse={
    'A-1-a':'Coarse Granular Material (Stone, Gravel & Sand) — Excellent subgrade',
    'A-1-b':'Coarse Granular Material (Gravel & Sand) — Excellent subgrade',
    'A-3':'Fine Sand (non-plastic) — Excellent to Good subgrade',
    'A-2-4':'Granular Material with Silty Fines — Excellent to Good',
    'A-2-5':'Granular Material with Silty Fines (high LL) — Excellent to Good',
    'A-2-6':'Granular Material with Clayey Fines — Excellent to Good',
    'A-2-7':'Granular Material with High-Plasticity Fines — Excellent to Good',
    'A-4':'Silty Soil — Fair to Poor subgrade','A-5':'Elastic Silty Soil — Fair to Poor subgrade',
    'A-6':'Plastic Clay Soil — Fair to Poor subgrade',
    'A-7-5':'Elastic/Plastic Clay — Fair to Poor subgrade',
    'A-7-6':'Swelling Clay — Fair to Poor subgrade'
  };
  const p10v=isNaN(p10)?100:p10, p40v=isNaN(p40)?100:p40;
  const noAtt=isNaN(ll)&&isNaN(pl)&&!isNP;          /* no Atterberg data entered at all */
  const L=isNaN(ll)?(isNP?0:NaN):ll;                 /* NP + unknown LL => treated as LL<=40 */
  const LLok=!isNaN(L);
  const PIv=piOk?PI:NaN;
  let sym,name,gi=0,note='';
  if(p200<=15&&p40v<=30&&p10v<=50&&(!piOk||PI<=6)){sym='A-1-a';name='Stone Fragments, Gravel & Sand';}
  else if(p200<=25&&p40v<=50&&(!piOk||PI<=6)){sym='A-1-b';name='Gravel & Sand';}
  else if(p200<=10&&p40v>50&&(isNP||noAtt)){
    sym='A-3';name='Fine Sand';
    if(noAtt) note=' — NP assumed (enter LL/PL to confirm)';
  }
  else if(p200<=35&&LLok&&piOk&&L<=40&&PI<=10){sym='A-2-4';name='Silty Gravel & Sand';}
  else if(p200<=35&&LLok&&piOk&&L>40&&PI<=10){sym='A-2-5';name='Silty Gravel & Sand (high LL)';}
  else if(p200<=35&&LLok&&piOk&&L<=40&&PI>10){sym='A-2-6';name='Clayey Gravel & Sand';gi=calcGI(p200,L,PI,'A-2-6');}
  else if(p200<=35&&LLok&&piOk&&L>40&&PI>10){sym='A-2-7';name='Clayey Gravel & Sand (high LL)';gi=calcGI(p200,L,PI,'A-2-7');}
  else if(!LLok||!piOk){
    if(p200>35) return {symbol:'A-4/A-7?',name:'LL and PI required',gi:'—',detail:`%Passing No.200=${p200.toFixed(1)}% — Enter LL and PL`,use:''};
    return {symbol:'A-2?',name:'LL and PI required',gi:'—',detail:`%Passing No.200=${p200.toFixed(1)}% — Enter LL/PL or choose NP`,use:''};
  }
  else if(p200>35&&L<=40&&PI<=10){sym='A-4';name='Silty Soil';gi=calcGI(p200,L,PI,sym);}
  else if(p200>35&&L>40&&PI<=10){sym='A-5';name='Elastic Silty Soil';gi=calcGI(p200,L,PI,sym);}
  else if(p200>35&&L<=40&&PI>10){sym='A-6';name='Plastic Clay Soil';gi=calcGI(p200,L,PI,sym);}
  else if(p200>35&&L>40&&PI>L-30){sym='A-7-6';name='Swelling Clay';gi=calcGI(p200,L,PI,sym);}
  else{sym='A-7-5';name='Elastic Clay';gi=calcGI(p200,L,PI,sym);}
  const llStr=!isNaN(ll)?`LL=${ll.toFixed(0)}%, `:''; const piStr=piOk&&!isNP?`PI=${PI.toFixed(0)}%, `:(isNP?'NP, ':'');
  if(sym&&sym.indexOf('A-1')===0&&!piOk&&!isNP) note+=' — PI ≤ 6 assumed (enter LL/PL to confirm)';
  return {symbol:sym,name:name+note,gi,detail:`${llStr}${piStr}%Passing No.200=${p200}% (rounded), No.40=${isNaN(p40)?'—':p40}%, No.10=${isNaN(p10)?'—':p10}%`,use:aashtoUse[sym]||''};
}

/* ═══ Render classification table ═══ */
function renderClassTable(uscs, aashto, tbodyId){
  const tbody=document.getElementById(tbodyId);
  if(!tbody) return;
  const uscsUse={
    GW:'Foundation, Fill, Pavement Base — Well-Graded (Cu≥4, 1≤Cc≤3)',
    GP:'Foundation, Fill — Poorly-Graded',
    GW_GC:'Foundation with Clay Fines — Well-Graded',GW_GM:'Foundation with Silt Fines — Well-Graded',
    GP_GC:'Foundation/Fill — Poorly-Graded with Clay',GP_GM:'Foundation/Fill — Poorly-Graded with Silt',
    SW:'Foundation, Fill, Pavement Base — Well-Graded (Cu≥6, 1≤Cc≤3)',
    SP:'Foundation, Fill — Poorly-Graded',
    SW_SC:'Foundation with Clay Fines — Well-Graded',SW_SM:'Foundation with Silt Fines — Well-Graded',
    SP_SC:'Fill & Foundation — Poorly-Graded with Clay',SP_SM:'Fill & Foundation — Poorly-Graded with Silt',
    GM:'Foundation, Drainage Barrier',GC:'Barrier, Foundation',SM:'Foundation, Fill',SC:'Barrier, Foundation',
    ML:'Limited Fill',CL:'Barrier, Foundation',MH:'Fill (avoid)',CH:'Barrier (watch for swell)',
    'CL-ML':'Review required','GC_GM':'Foundation, Barrier','SC_SM':'Foundation, Barrier','OL':'Poor — organic','OH':'Poor — organic','PT':'Unsuitable — remove','NP':'—'
  };
  /* Detect pending / dual symbol states */
  const isPending = uscs.symbol.includes('*') || uscs.symbol===''|| uscs.symbol==='—';
  const isDual    = uscs.name?.toLowerCase().includes('dual') || uscs.name?.toLowerCase().includes('cu and cc');
  const sym       = uscs.symbol.replace(/-/g,'_');
  let uscsUseText = uscsUse[sym] || uscsUse[uscs.symbol] || '—';
  if(isPending || isDual) uscsUseText = '⚠️ Cu & Cc required — enter sufficient sieve data for D₁₀, D₃₀, D₆₀';

  const uBg = isPending ? '#888' : '#5B2D8E';
  const uscsRow=`<tr style="background:#f3e5ff">
    <td style="font-weight:700;color:#5B2D8E">USCS<br><span style="font-size:9px;color:#888">ASTM D2487</span></td>
    <td><span style="display:inline-block;background:${uBg};color:#fff;padding:3px 10px;border-radius:6px;font-weight:900;font-size:13px">${uscs.symbol}</span></td>
    <td>${uscs.name||'—'}</td>
    <td style="font-size:10px">ASTM D2487</td>
    <td style="font-size:10px;color:${isPending||isDual?'#c62828':'inherit'}">${uscsUseText}</td>
  </tr>`;
  const giStr=aashto.gi==='—'?'—':`GI = ${aashto.gi}`;
  const aashtoRow=`<tr style="background:#fff3e0">
    <td style="font-weight:700;color:#8B4500">AASHTO<br><span style="font-size:9px;color:#888">M 145</span></td>
    <td><span style="display:inline-block;background:#8B4500;color:#fff;padding:3px 10px;border-radius:6px;font-weight:900;font-size:13px">${aashto.symbol}</span><br><span style="font-size:10px;color:#8B4500">${giStr}</span></td>
    <td>${aashto.name||'—'}</td>
    <td style="font-size:10px">AASHTO M 145</td>
    <td style="font-size:10px">${aashto.use||'—'}</td>
  </tr>`;
  tbody.innerHTML=uscsRow+aashtoRow;
}

/* ═══ USCS Classification (ASTM D2487) ═══ */
/* ═══════════════════════════════════════════════════════════════════
   USCS — ASTM D2487-17 (Reapproved 2025) — single source of truth
   Table 1 + Fig.1 (fine-grained) + Fig.2 (organic) + Fig.3 (coarse)
   o = {p200,p4,ll,pl,isNP,llOD,llND,peat,Cu,Cc}
   returns {symbol,name,detail}
   ═══════════════════════════════════════════════════════════════════ */
const _uscsLast={double:null,single:null,simple:null};
function uscsClassify(o){
  const fin=x=>typeof x==='number'&&!isNaN(x)&&isFinite(x);
  const cap=s=>s.charAt(0).toUpperCase()+s.slice(1);
  if(o.peat) return {symbol:'PT',name:'Peat',detail:'Highly organic soil — primarily organic matter, dark in color, organic odor (ASTM D2487 §7).'};
  const p200=o.p200,p4=o.p4;
  if(!fin(p200)) return {symbol:'—',name:'',detail:'Run calculation first to get combined No.200 results.'};
  const pGravel=fin(p4)?Math.max(0,100-p4):NaN;
  const pSand  =fin(p4)?Math.max(0,p4-p200):NaN;
  const ll=o.ll,pl=o.pl;
  const badPL=!o.isNP&&fin(ll)&&fin(pl)&&pl>=ll;
  let pi=NaN;
  if(o.isNP) pi=0; else if(fin(ll)&&fin(pl)&&pl<ll) pi=ll-pl;
  /* A-line (Fig.4): PI=4 up to LL=25.5, then PI=0.73(LL-20) */
  const aLine=fin(ll)?Math.max(4,0.73*(ll-20)):NaN;
  const aboveA=fin(pi)&&fin(aLine)&&pi>=aLine-1e-9;
  const base=`%Passing No.200=${p200.toFixed(1)}%`+(fin(p4)?`, %Passing No.4=${p4.toFixed(1)}%`:'');

  /* ── Fines type from plasticity chart (used for fine-grained soils and for fines of coarse soils) ── */
  function fineType(){
    if(badPL) return {err:'PL must be less than LL.'};
    if(o.isNP&&!fin(ll)) return {sym:'ML',assumed:true};           /* NP, LL unknown → LL<50 assumed */
    if(!fin(ll)||!fin(pi)) return {err:'Enter LL and PL (or choose Non-Plastic).'};
    if(ll<50){
      if(pi>7&&aboveA) return {sym:'CL'};
      if(pi>=4&&pi<=7&&aboveA) return {sym:'CL-ML'};
      return {sym:'ML'};
    }
    return {sym:aboveA?'CH':'MH'};
  }
  const piTxt=fin(ll)&&fin(pi)?`LL=${ll.toFixed(1)}%, PI=${pi.toFixed(1)}%, A-line PI=${aLine.toFixed(1)}%`:'';

  /* ══════ FINE-GRAINED (≥50% passes No.200) — Fig.1 / Fig.2 ══════ */
  if(p200>=50){
    const ft=fineType();
    if(ft.err) return {symbol:badPL?'⚠️':'—',name:badPL?'Inconsistent data':'Enter LL and PL',detail:ft.err};
    const plus=100-p200;
    function fineName(b){
      if(plus<15||!fin(pGravel)) return cap(b);
      const sandMore=pSand>=pGravel;
      if(plus<30) return cap(b)+(sandMore?' with sand':' with gravel');
      if(sandMore) return 'Sandy '+b+(pGravel>=15?' with gravel':'');
      return 'Gravelly '+b+(pSand>=15?' with sand':'');
    }
    /* organic check: LL(oven-dried)/LL(not dried) < 0.75 */
    const ratio=(fin(o.llOD)&&fin(o.llND)&&o.llND>0)?o.llOD/o.llND:NaN;
    const organic=fin(ratio)&&ratio<0.75;
    const ratioTxt=fin(ratio)?` — LL(OD)/LL(ND)=${ratio.toFixed(2)}${organic?' < 0.75 → Organic':' ≥ 0.75 → Inorganic'}`:'';
    if(organic){
      const lln=fin(o.llND)?o.llND:ll;
      const sym=(fin(lln)?lln:ll)<50?'OL':'OH';
      const clay=sym==='OL'?(fin(pi)&&pi>=4&&aboveA):aboveA;
      return {symbol:sym,name:fineName(clay?'organic clay':'organic silt'),detail:base+(piTxt?', '+piTxt:'')+ratioTxt+' — Fine-grained (ASTM D2487).'};
    }
    const bases={'CL':'lean clay','CL-ML':'silty clay','ML':'silt','CH':'fat clay','MH':'elastic silt'};
    return {symbol:ft.sym,name:fineName(bases[ft.sym]),
      detail:base+(piTxt?', '+piTxt:'')+(o.isNP?' — NP':'')+(ft.assumed?' — LL unknown: LL<50 assumed':'')+ratioTxt+' — Fine-grained (ASTM D2487).'};
  }

  /* ══════ COARSE-GRAINED (<50% passes No.200) — Table 1 / Fig.3 ══════ */
  if(!fin(p4)) return {symbol:'—',name:'%Passing No.4 required',detail:base+' — No.4 (4.75 mm) sieve result is required to separate gravel from sand.'};
  const isG=pGravel>pSand;                      /* gravel if >50% of coarse fraction retained on No.4 */
  const g=isG?'G':'S', main=isG?'gravel':'sand', other=isG?'sand':'gravel';
  const pOther=isG?pSand:pGravel;
  const withOther=pOther>=15;
  const cuOk=fin(o.Cu)&&fin(o.Cc);
  const wg=cuOk&&(o.Cu>=(isG?4:6))&&o.Cc>=1&&o.Cc<=3;
  let det=base+`, %Gravel=${pGravel.toFixed(1)}%, %Sand=${pSand.toFixed(1)}%`;
  if(cuOk) det+=`, Cu=${o.Cu.toFixed(2)}, Cc=${o.Cc.toFixed(2)}`;
  const gradedName=wg?'Well-graded '+main:'Poorly graded '+main;

  if(p200<5){
    if(!cuOk) return {symbol:g+'*',name:`${cap(main)} — D10, D30 & D60 required (Cu, Cc)`,detail:det+' — <5% fines. Cu & Cc are required to assign W/P.'};
    return {symbol:g+(wg?'W':'P'),name:gradedName+(withOther?' with '+other:''),detail:det+(wg?' — Well-graded':' — Poorly graded')+' — <5% fines.'};
  }
  const ft=fineType();
  if(p200<=12){
    if(ft.err) return {symbol:'—',name:'Enter LL and PL (fines classification required)',detail:det+' — 5–12% fines: dual symbol requires LL & PL of the fines. '+ft.err};
    const clayey=(ft.sym==='CL'||ft.sym==='CH'||ft.sym==='CL-ML');
    const fc=clayey?'C':'M';
    const finesPhrase=clayey
      ? 'clay'+(withOther?' and '+other:'')+(ft.sym==='CL-ML'?' (or silty clay'+(withOther?' and '+other:'')+')':'')
      : 'silt'+(withOther?' and '+other:'');
    if(!cuOk) return {symbol:`${g}W-${g}${fc}/${g}P-${g}${fc}`,name:'Dual Symbol (Cu and Cc required)',detail:det+' — 5–12% fines.'};
    return {symbol:`${g}${wg?'W':'P'}-${g}${fc}`,name:`${gradedName} with ${finesPhrase}`,detail:det+(piTxt?', '+piTxt:'')+' — Dual symbol (5–12% fines).'};
  }
  /* >12% fines */
  if(ft.err) return {symbol:'—',name:'Enter LL and PL (fines classification required)',detail:det+' — >12% fines: '+ft.err};
  let sym,nm;
  if(ft.sym==='CL-ML'){sym=g+'C-'+g+'M';nm='Silty, clayey '+main;}
  else if(ft.sym==='CL'||ft.sym==='CH'){sym=g+'C';nm='Clayey '+main;}
  else {sym=g+'M';nm='Silty '+main;}
  return {symbol:sym,name:cap(nm)+(withOther?' with '+other:''),detail:det+(piTxt?', '+piTxt:'')+(o.isNP?' — NP':'')+' — >12% fines.'};
}

function classifySoil(){
  const g=id=>parseFloat(document.getElementById(id)?.value);
  const res=uscsClassify({
    p200:getCombinedPassing(0.075),p4:getCombinedPassing(4.75),
    ll:g('ll'),pl:g('pl'),isNP:(document.getElementById('plasticityFlag')?.value||'auto')==='no',
    llOD:g('ll_od'),llND:g('ll_nd'),peat:!!document.getElementById('isPeat')?.checked,
    Cu:_Cu,Cc:_Cc});
  _uscsLast.double={symbol:res.symbol,name:res.name};
  return res;
}

function runClassification(){
  const res=classifySoil();
  const box=document.getElementById('classResultBox');
  const info=document.getElementById('classInputsUsed');
  const isEmpty=res.symbol==='—'||res.symbol==='⚠️';

  let groupName = res.name;

  if(isEmpty){
    box.innerHTML=`<div class="class-empty">${res.name||res.symbol}</div><div class="class-detail" style="margin-top:6px">${res.detail}</div>`;
  } else {
    const fs=res.symbol.length>8?'13px':res.symbol.length>5?'16px':'22px';
    const bg=res.symbol==='NP'?'#777':res.symbol==='PT'?'#3E2723':'#5B2D8E';
    box.innerHTML=`<div class="class-badge" style="background:${bg};font-size:${fs}">${res.symbol}</div><div class="class-name" style="margin-top:8px">${groupName}</div>`;
  }
  if(info) info.textContent=res.detail;

  /* Update OD ratio display */
  const llODv=parseFloat(document.getElementById('ll_od')?.value);
  const llNDv=parseFloat(document.getElementById('ll_nd')?.value);
  const odDisp=document.getElementById('od_ratio_display');
  if(odDisp){
    if(!isNaN(llODv)&&!isNaN(llNDv)&&llNDv>0){
      const r=llODv/llNDv;
      const organic=r<0.75;
      odDisp.innerHTML=`النسبة = LL(OD)/LL(ND)<br><span style="font-size:15px;font-weight:900;color:${organic?'#c62828':'#1F6B3A'}">${r.toFixed(2)}</span><br><span style="font-size:10px;color:${organic?'#c62828':'#1F6B3A'}">${organic?'< 0.75 → Organic ✅':'≥ 0.75 → Inorganic'}</span>`;
    } else {
      odDisp.innerHTML='النسبة = LL(OD)/LL(ND)<br><span style="font-size:13px;font-weight:700;color:#8B4500">—</span><br><span style="font-size:10px">< 0.75 → Organic</span>';
    }
  }
  /* AASHTO */
  const ll=parseFloat(document.getElementById('ll').value);
  const pl=parseFloat(document.getElementById('pl').value);
  const isNP=(document.getElementById('plasticityFlag').value||'auto')==='no';
  const ar=classifyAASHTO(getCombinedPassing,ll,pl,isNP);
  const abox=document.getElementById('aashtoResultBox');
  const adet=document.getElementById('aashtoDetail');
  if(abox){
    if(ar.symbol==='—'){
      abox.innerHTML=`<div class="class-empty">${ar.detail}</div>`;
    } else {
      const fs=ar.symbol.length>6?'13px':'20px';
      abox.innerHTML=`<div class="class-badge" style="background:#8B4500;font-size:${fs}">${ar.symbol}</div><div class="class-name" style="margin-top:8px;color:#8B4500">${ar.name}</div><div style="font-size:11px;color:#555;margin-top:4px">GI = ${ar.gi}</div>`;
    }
  }
  if(adet) adet.textContent=ar.detail+(ar.use?' — '+ar.use:'');
  if(!isEmpty) renderClassTable(res,ar,'classTableBody');
  const rc=document.getElementById('reportClass');
  if(rc) rc.textContent='USCS: '+res.symbol+(res.name?' — '+res.name:'')+(ar.symbol!=='—'?' | AASHTO: '+ar.symbol+' (GI='+ar.gi+')':'');
}

/* ═══ Render chart ═══ */
function renderChart(){
  /* Guard: wait for Plotly CDN to load */
  if(typeof Plotly === 'undefined'){
    setTimeout(renderChart, 400);
    return;
  }
  const rows=Array.from(document.querySelectorAll('#summaryBody tr'));
  const data=[];
  rows.forEach(r=>{
    const tds=r.querySelectorAll('td');
    if(tds.length>=4){
      const sieve=tds[0].innerText.trim();
      const mm=parseFloat(tds[1].innerText.trim());
      const pass=parseFloat((tds[3].innerText||'').replace('%','').trim());
      if(!isNaN(mm)&&!isNaN(pass)) data.push({sieve,mm,pass});
    }
  });
  const el=document.getElementById('gradChart');
  if(!data.length){
    if(el) el.innerHTML='<div style="text-align:center;color:#888;padding:40px">Enter data and click "Calculate" </div>';
    return;
  }
  data.sort((a,b)=>b.mm-a.mm);

  /* Sieve reference lines (vertical) */
  const sieveRefs=[
    {mm:75,  label:'3"'},
    {mm:19,  label:'¾"'},
    {mm:9.5, label:'⅜"'},
    {mm:4.75,label:'No.4'},
    {mm:2,   label:'No.10'},
    {mm:0.425,label:'No.40'},
    {mm:0.075,label:'No.200'}
  ];
  const vShapes=sieveRefs.map(s=>({
    type:'line',x0:s.mm,x1:s.mm,y0:0,y1:100,
    line:{color:'#ddd',dash:'dot',width:1}
  }));
  const hShapes=[10,30,60,90].map(y=>({
    type:'line',x0:0.04,x1:150,y0:y,y1:y,
    line:{color:'#e8e8e8',dash:'dot',width:1}
  }));

  const trace={
    x:data.map(d=>d.mm),
    y:data.map(d=>d.pass),
    text:data.map(d=>`<b>${d.sieve}</b><br>${_ppR(d.pass)}%`),
    mode:'lines+markers',
    line:{color:'#5B2D8E',width:3},
    marker:{size:9,color:'#1F6B3A',symbol:'circle'},
    hovertemplate:'%{text}<extra></extra>',
    name:''
  };

  /* Sieve label annotations above x-axis */
  const annotations=sieveRefs.map(s=>({
    x:Math.log10(s.mm), y:-8, xref:'x', yref:'y',
    text:s.label, showarrow:false,
    font:{size:9,color:'#666'},
    textangle:0
  }));
  /* Data point labels */
  const dataAnnotations=data.map(d=>({
    x:Math.log10(d.mm), y:d.pass+4, xref:'x', yref:'y',
    text:_ppR(d.pass)+'%', showarrow:false,
    font:{size:9,color:'#4a1a8a'}
  }));

  const dxOvD = _makeDxOverlay(_D10, _D30, _D60, 150, 0.04);
  const layout={
    margin:{l:55,r:20,t:(window.innerWidth<600?12:50),b:55},
    paper_bgcolor:'#fff',
    plot_bgcolor:'#fafafa',
    title:{text:(window.innerWidth<600?'':'Grain Size Distribution Curve — Composite Sieving'),font:{size:13,color:'#333'},x:0.5,xanchor:'middle'},
    xaxis:{
      title:{text:'Particle Size (mm)',font:{size:11}},
      type:'log',
      autorange:false,
      range:[2.18, -1.40],
      gridcolor:'#eee',
      zeroline:false,
      tickvals:[100,75,50,37.5,25,19,9.5,4.75,2,1,0.425,0.15,0.075,0.04],
      ticktext:['100','75','50','37.5','25','19','9.5','4.75','2','1','0.425','0.15','0.075','0.04'],
      tickangle:-45,
      tickfont:{size:9}
    },
    yaxis:{
      title:{text:'% Passing',font:{size:11}},
      range:[-6,110],
      gridcolor:'#eee',
      zeroline:true,
      zerolinecolor:'#ccc',
      tickfont:{size:10}
    },
    shapes:[...vShapes,...hShapes,...dxOvD.shapes],
    annotations:[...annotations,...dataAnnotations,...dxOvD.annotations],
    showlegend:false
  };

  Plotly.newPlot('gradChart',[trace],layout,{
    responsive:true,
    displayModeBar:(window.innerWidth>=600),
    modeBarButtonsToRemove:['lasso2d','select2d','autoScale2d']
  });
}

/* ── Reset helper: organic / peat / plasticity displays + AASHTO results ── */
function _resetClassExtras(pfx){
  [pfx+'ll_od',pfx+'ll_nd'].forEach(id=>{const el=document.getElementById(id);if(el)el.value='';});
  const peat=document.getElementById(pfx+'isPeat'); if(peat) peat.checked=false;
  const pi=document.getElementById(pfx+'pi_display');
  if(pi){ pi.textContent='—'; pi.style.color='#1F6B3A'; pi.style.background='#e8f5e9'; pi.style.border='1.5px solid #1F6B3A'; }
  const od=document.getElementById(pfx+'od_ratio_display');
  if(od) od.innerHTML='النسبة = LL(OD)/LL(ND)<br><span style="font-size:13px;font-weight:700;color:#8B4500">—</span><br><span style="font-size:10px">&lt; 0.75 → Organic</span>';
  if(pfx!=='ss_'){
    const ab=document.getElementById(pfx+'aashtoResultBox'); if(ab) ab.innerHTML='<div class="class-empty">Run calculation first</div>';
    const ad=document.getElementById(pfx+'aashtoDetail'); if(ad) ad.textContent='—';
    const ct=document.getElementById(pfx+'classTableBody');
    if(ct) ct.innerHTML='<tr><td colspan="5" style="text-align:center;color:#aaa;padding:12px">Run calculation first</td></tr>';
  }
}

/* ═══ Reset — clears EVERYTHING ═══ */
function resetForm(){
  ['cp_75','cp_63','cp_50','cp_375','cp_25','cp_19',
   'ss1_19','ss1_95',
   'ss2_95','ss2_475','ss2_2','ss2_0425','ss2_015','ss2_0075','ss2_pan',
   'll','pl','fpmm','cp1md',
   'subs1mm','subs1w','subs2md_input',
   'cp1mm','wcp','ss2_washed_md'].forEach(id=>{
    const el=document.getElementById(id);if(el)el.value='';
  });
  /* reset hidden computed fields */
  ['subs1md','subs2md','cp1md'].forEach(id=>{const el=document.getElementById(id);if(el)el.value='0';});
  document.getElementById('plasticityFlag').value='auto';
  _resetClassExtras('');
  ['fpmd_disp','smd_disp','cscf1_val','cscf2_val','cffp2_val',
   'subs1md_disp','cp1md_disp',
   'wash_loss_disp','wash_loss_pct','sieve_sum_disp','sieve_check_disp'].forEach(id=>{
    const el=document.getElementById(id);if(el)el.textContent='—';
  });
  ['p_cp_75','p_cp_63','p_cp_50','p_cp_375','p_cp_25','p_cp_19',
   'p_ss1_75','p_ss1_63','p_ss1_50','p_ss1_375','p_ss1_25','p_ss1_19','p_ss1_95','p_ss1_475',
   'fp_95','fp_475','fp_2','fp_0425','fp_015','fp_0075','fp_pan'].forEach(id=>
    document.getElementById(id).textContent='—');
  document.getElementById('summaryBody').innerHTML=
    '<tr><td colspan="6" style="color:#aaa;text-align:center;padding:20px">Enter data and click "Calculate"</td></tr>';
  _gradData=[];_D10=NaN;_D30=NaN;_D60=NaN;_Cu=NaN;_Cc=NaN;
  ['d10_val','d30_val','d60_val','cu_val','cc_val'].forEach(id=>
    document.getElementById(id).textContent='—');
  document.getElementById('cucc_check').textContent='—';
  const chartEl=document.getElementById('gradChart');
  if(chartEl){
    if(typeof Plotly!=='undefined') try{Plotly.purge(chartEl);}catch(e){}
    chartEl.innerHTML='<div style="text-align:center;color:#888;padding:60px 20px;font-size:13px">Enter data and click "Calculate" </div>';
  }
  document.getElementById('classResultBox').innerHTML=
    '<div class="class-empty">Enter data and click "Calculate".</div>';
  document.getElementById('classInputsUsed').textContent='No calculation performed yet.';
  const rc2=document.getElementById('reportClass');if(rc2) rc2.textContent='Classification: —';
  const st=document.getElementById('status');st.textContent='';st.className='';
  document.getElementById('btnSave').disabled=true;
  /* ── Reset report panel ── */
  _lastCalcMode=null;
  _resetReportPanel();
}

/* ═══ Session save — ask for a file name ═══ */
function _askSessionName(prefix){
  const g=id=>(document.getElementById(id)?.value||'').trim();
  const n=new Date(), pad=x=>String(x).padStart(2,'0');
  const stamp=`${n.getFullYear()}${pad(n.getMonth()+1)}${pad(n.getDate())}`;
  const def=([g('sampleNo'),g('projectName')].filter(Boolean).join(' - ')||prefix)+' '+stamp;
  const nm=window.prompt('اكتب اسم الملف المحفوظ / Enter a file name:',def);
  if(nm===null) return null;                         /* user cancelled */
  const clean=(nm.trim()||def).replace(/[\\\/:*?"<>|]+/g,'_').replace(/\.json$/i,'');
  return {name:clean,file:clean+'.json'};
}

/* ═══ Session helpers (inputs + selects + checkboxes) ═══ */
function _collectSessionInputs(){
  const o={};
  document.querySelectorAll('input[type=number],input[type=text],input[type=date],select,input[type=checkbox]').forEach(inp=>{
    if(!inp.id) return;
    o[inp.id]=(inp.type==='checkbox')?!!inp.checked:inp.value;
  });
  return o;
}
function _applySessionInputs(inputs){
  Object.entries(inputs||{}).forEach(([id,val])=>{
    const el=document.getElementById(id); if(!el) return;
    if(el.type==='checkbox') el.checked=(val===true||val==='true'||val==='on');
    else el.value=val;
  });
}

/* ═══ Session save/load ═══ */
function saveSession(){
  const _nm=_askSessionName('D6913'); if(!_nm) return;
  const inputs={};
  Object.assign(inputs,_collectSessionInputs());
  const session={version:'D6913-v3',savedAt:new Date().toISOString(),name:_nm.name,label:'ASTM D6913 Double Separation',inputs};
  const blob=new Blob([JSON.stringify(session,null,2)],{type:'application/json'});
  const url=URL.createObjectURL(blob),a=document.createElement('a'),n=new Date();
  a.href=url;a.download=_nm.file;
  a.click();URL.revokeObjectURL(url);showStatus('✅ Session saved: '+_nm.file,true);
}
function loadSession(event){
  const file=event.target.files[0];if(!file)return;
  const r=new FileReader();
  r.onload=e=>{
    try{
      const s=JSON.parse(e.target.result);
      if(!s.inputs)throw new Error('Invalid file');
      _applySessionInputs(s.inputs);
      if(typeof d2_onSepChange==='function') d2_onSepChange();
      calculate();syncReport();updateReportTable();updateReportChart();
      showStatus('✅ Session loaded successfully!',true);
    }catch(err){showStatus('❌ '+err.message,false);}
    event.target.value='';
  };
  r.readAsText(file);
}

/* ── Single Separation — Save / Load ── */
function saveSession_s1(){
  const _nm=_askSessionName('SingleSep'); if(!_nm) return;
  const inputs={};
  Object.assign(inputs,_collectSessionInputs());
  const session={version:'D6913-v4',savedAt:new Date().toISOString(),name:_nm.name,label:'Single Separation',mode:'single',inputs};
  const blob=new Blob([JSON.stringify(session,null,2)],{type:'application/json'});
  const url=URL.createObjectURL(blob),a=document.createElement('a'),n=new Date();
  a.href=url;
  a.download=_nm.file;
  a.click();URL.revokeObjectURL(url);
  const st=document.getElementById('s1_status');
  if(st){st.textContent='✅ تم الحفظ باسم: '+_nm.file;st.style.display='block';st.style.background='#e8f5e9';st.style.color='#1F6B3A';}
}
function loadSession_s1(event){
  const file=event.target.files[0];if(!file)return;
  const r=new FileReader();
  r.onload=e=>{
    const st=document.getElementById('s1_status');
    try{
      const s=JSON.parse(e.target.result);
      if(!s.inputs)throw new Error('ملف غير صالح');
      _applySessionInputs(s.inputs);
      if(typeof s1_onSepChange==='function') s1_onSepChange();
      s1_calculate();
      if(st){st.textContent='✅ تم استيراد البيانات بنجاح!';st.style.display='block';st.style.background='#e8f5e9';st.style.color='#1F6B3A';}
    }catch(err){
      if(st){st.textContent='❌ خطأ في الملف: '+err.message;st.style.display='block';st.style.background='#ffebee';st.style.color='#c62828';}
    }
    event.target.value='';
  };
  r.readAsText(file);
}

/* ── Simple Sieve — Save / Load ── */
function saveSession_ss(){
  const _nm=_askSessionName('SimpleSieve'); if(!_nm) return;
  const inputs={};
  Object.assign(inputs,_collectSessionInputs());
  const session={version:'D6913-v4',savedAt:new Date().toISOString(),name:_nm.name,label:'Simple Sieve Analysis',mode:'simple',inputs};
  const blob=new Blob([JSON.stringify(session,null,2)],{type:'application/json'});
  const url=URL.createObjectURL(blob),a=document.createElement('a'),n=new Date();
  a.href=url;
  a.download=_nm.file;
  a.click();URL.revokeObjectURL(url);
  const st=document.getElementById('ss_status');
  if(st){st.textContent='✅ تم الحفظ باسم: '+_nm.file;st.style.display='block';st.style.background='#e8f5e9';st.style.color='#1F6B3A';}
}
function loadSession_ss(event){
  const file=event.target.files[0];if(!file)return;
  const r=new FileReader();
  r.onload=e=>{
    const st=document.getElementById('ss_status');
    try{
      const s=JSON.parse(e.target.result);
      if(!s.inputs)throw new Error('ملف غير صالح');
      _applySessionInputs(s.inputs);
      ss_calculate();
      if(st){st.textContent='✅ تم استيراد البيانات بنجاح!';st.style.display='block';st.style.background='#e8f5e9';st.style.color='#1F6B3A';}
    }catch(err){
      if(st){st.textContent='❌ خطأ في الملف: '+err.message;st.style.display='block';st.style.background='#ffebee';st.style.color='#c62828';}
    }
    event.target.value='';
  };
  r.readAsText(file);
}
function saveResults(){
  const html=`<html><head><meta charset="utf-8"><title>D6913 Report</title></head><body><h1>تقرير ASTM D6913</h1><p>افتح الصفحة واضغط طباعة للحصول على نسخة ورقية.</p></body></html>`;
  const blob=new Blob([html],{type:'text/html;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a'),n=new Date();
  a.href=url;a.download=`D6913_Results_${n.getFullYear()}${String(n.getMonth()+1).padStart(2,'0')}${String(n.getDate()).padStart(2,'0')}.html`;
  a.click();URL.revokeObjectURL(url);showStatus('✅ HTML report downloaded',true);
}

/* ═══ Report helpers ═══ */
function getProjectInfo(){
  return{
    clientName:document.getElementById('clientName')?.value||'',
    projectName:document.getElementById('projectName')?.value||'',
    siteLocation:document.getElementById('siteLocation')?.value||'',
    sampleNo:document.getElementById('sampleNo')?.value||'',
    sampleDate:document.getElementById('sampleDate')?.value||'',
    testDate:document.getElementById('testDate')?.value||'',
    technicianName:document.getElementById('technicianName')?.value||'',
    envConditions:document.getElementById('envConditions')?.value||'',
    methodUsed:document.getElementById('methodUsed')?.value||'',
    sieveType:document.getElementById('sieveType')?.value||''
  };
}

/* Utility: set text content of an element safely */
function rptSet(id, val){ const el=document.getElementById(id); if(el) el.textContent=val||'—'; }

/* Detect which test was calculated — uses explicit mode flag set after each calculation */
function _rptActiveTab(){
  /* Primary: use the explicit flag set after each successful calculation */
  if(_lastCalcMode) return _lastCalcMode;
  /* Fallback: detect from populated data arrays */
  if(_gradData && _gradData.length)   return 'double';
  if(_s1GradData && _s1GradData.length) return 'single';
  /* Last resort: check display text */
  const d2=document.getElementById('smd_disp')?.textContent||'';
  const s1=document.getElementById('s1_smd_disp')?.textContent||'';
  if(d2&&d2!=='—'&&d2.trim()!=='') return 'double';
  if(s1&&s1!=='—'&&s1.trim()!=='') return 'single';
  return null;
}

function syncReport(){
  const info=getProjectInfo();
  const today=new Date().toLocaleDateString('en-GB');
  rptSet('rpt_clientName',  info.clientName  ||'—');
  rptSet('rpt_projectName', info.projectName ||'—');
  rptSet('rpt_siteLocation',info.siteLocation||'—');
  rptSet('rpt_sampleNo',    info.sampleNo    ||'—');
  rptSet('rpt_sampleDate',  info.sampleDate  ||'—');
  rptSet('rpt_testDate',    info.testDate    ||'—');
  rptSet('rpt_technician',  info.technicianName||'—');
  rptSet('rpt_env',         info.envConditions||'—');
  rptSet('rpt_method',      info.methodUsed  ||'ASTM D6913-17');
  rptSet('rpt_reportDate',  today);

  const mode=_rptActiveTab();

  if(mode==='double'){
    /* ── Double Separation ── */
    rptSet('rpt_sieveType', 'Composite Sieving — Double Separation');
    /* Show Sep.2 row */
    const sep2Row=document.getElementById('rpt_sep2_row');
    if(sep2Row) sep2Row.style.display='';
    /* Update report header subtitle */
    const rptSubtitle=document.getElementById('rpt_header_subtitle');
    if(rptSubtitle) rptSubtitle.textContent='ASTM D6913-17 — Composite Sieving / Double Separation';
    const sep1El=document.getElementById('sep1');
    const sep2El=document.getElementById('sep2');
    if(sep1El) rptSet('rpt_sep1', sep1El.options[sep1El.selectedIndex]?.text||'—');
    if(sep2El) rptSet('rpt_sep2', sep2El.options[sep2El.selectedIndex]?.text||'—');
    rptSet('rpt_smd',   document.getElementById('smd_disp')?.textContent||'—');
    rptSet('rpt_subs1', document.getElementById('subs1md_disp')?.textContent||'—');
    rptSet('rpt_cscf1', document.getElementById('cscf1_val')?.textContent||'—');
    rptSet('rpt_cscf2', document.getElementById('cscf2_val')?.textContent||'—');
    /* Classification + fractions + D values table built together */
    _syncReportClassification('classResultBox','aashtoResultBox');
    _syncReportFractions(getCombinedPassing);

  } else if(mode==='single'){
    /* ── Single Separation ── */
    rptSet('rpt_sieveType', 'Composite Sieving — Single Separation');
    /* Hide Sep.2 row */
    const sep2Row=document.getElementById('rpt_sep2_row');
    if(sep2Row) sep2Row.style.display='none';
    /* Update report header subtitle */
    const rptSubtitle=document.getElementById('rpt_header_subtitle');
    if(rptSubtitle) rptSubtitle.textContent='ASTM D6913-17 — Composite Sieving / Single Separation';
    const sepEl=document.getElementById('s1_sep');
    if(sepEl) rptSet('rpt_sep1', sepEl.options[sepEl.selectedIndex]?.text||'—');
    rptSet('rpt_sep2', 'N/A — Single Sep');
    rptSet('rpt_smd',   document.getElementById('s1_smd_disp')?.textContent||'—');
    rptSet('rpt_subs1', document.getElementById('s1_fpmd_disp')?.textContent||'—');
    rptSet('rpt_cscf1', document.getElementById('s1_cscf_val')?.textContent||'—');
    rptSet('rpt_cscf2', 'N/A');
    /* Classification + fractions + D values table built together */
    _syncReportClassification('s1_classResultBox','s1_aashtoResultBox');
    _syncReportFractions(s1_getCombinedPassing);

  } else if(mode==='simple'){
    /* ── Simple Sieve ── */
    rptSet('rpt_sieveType', 'Simple Sieve Analysis');
    const sep2Row=document.getElementById('rpt_sep2_row');
    if(sep2Row) sep2Row.style.display='none';
    const rptSubtitle=document.getElementById('rpt_header_subtitle');
    if(rptSubtitle) rptSubtitle.textContent='ASTM D6913-17 — Simple Sieve Analysis';
    rptSet('rpt_sep1', 'N/A');
    rptSet('rpt_sep2', 'N/A');
    const _tot=(document.getElementById('ss_total')?.value||'').trim();
    const _wsh=(document.getElementById('ss_washed')?.value||'').trim();
    rptSet('rpt_smd',   _tot?_tot+' g':'—');
    rptSet('rpt_subs1', _wsh?_wsh+' g':'N/A');
    rptSet('rpt_cscf1', 'N/A');
    rptSet('rpt_cscf2', 'N/A');
    const _cl=_collectClassification('simple');
    _rpt_uscsSymbol=_cl.uscsSymbol; _rpt_uscsName=_cl.uscsName;
    _rpt_aashtoSymbol=_cl.aashtoSymbol;
    _rpt_aashtoName=_cl.aashtoName+((_cl.aashtoGI&&_cl.aashtoGI!=='—')?' — '+_cl.aashtoGI:'');
    _syncReportFractions(ss_getPass);
  }
}

function _syncReportClassification(uscsBoxId, aashtoBoxId){
  const classBox=document.getElementById(uscsBoxId);
  let uscsSymbol='—', uscsName='—';
  if(classBox){
    const badge=classBox.querySelector('.class-badge');
    const name =classBox.querySelector('.class-name');
    if(badge){ uscsSymbol=badge.textContent.trim(); }
    if(name){  uscsName  =name.textContent.trim(); }
    else if(!badge){ const t=classBox.textContent.trim(); uscsSymbol=t||'—'; uscsName=''; }
  }
  const aashtoBox=document.getElementById(aashtoBoxId);
  let aashtoSymbol='—', aashtoName='—';
  if(aashtoBox){
    const badge=aashtoBox.querySelector('.class-badge');
    const name =aashtoBox.querySelector('.class-name');
    const gi   =aashtoBox.querySelector('div[style*="font-size:11px"]');
    if(badge){ aashtoSymbol=badge.textContent.trim(); }
    if(name){  aashtoName  =name.textContent.trim()+(gi?' — GI='+gi.textContent.trim():''); }
    else if(!badge){ const t=aashtoBox.textContent.trim(); aashtoSymbol=t||'—'; aashtoName=''; }
  }
  /* Store for use in _syncReportFractions */
  _rpt_uscsSymbol=uscsSymbol; _rpt_uscsName=uscsName;
  _rpt_aashtoSymbol=aashtoSymbol; _rpt_aashtoName=aashtoName;
}

let _rpt_uscsSymbol='—',_rpt_uscsName='—',_rpt_aashtoSymbol='—',_rpt_aashtoName='—';

function _syncReportFractions(getFn){
  const p475 =getFn(4.75);
  const p0075=getFn(0.075);
  const gravel=(!isNaN(p475)&&!isNaN(p0075))?(100-p475).toFixed(1)+'%':'—';
  const sand  =(!isNaN(p475)&&!isNaN(p0075))?(p475-p0075).toFixed(1)+'%':'—';
  const fines =(!isNaN(p0075))?p0075.toFixed(1)+'%':'—';

  /* Get Cu/Cc/D values from the appropriate mode */
  const mode=_rptActiveTab();
  const d10 = (document.getElementById(mode==='single'?'s1_d10_val':mode==='simple'?'ss_d10':'d10_val')?.textContent||'—');
  const d30 = (document.getElementById(mode==='single'?'s1_d30_val':mode==='simple'?'ss_d30':'d30_val')?.textContent||'—');
  const d60 = (document.getElementById(mode==='single'?'s1_d60_val':mode==='simple'?'ss_d60':'d60_val')?.textContent||'—');
  const cu = (document.getElementById(mode==='single'?'s1_cu_val':mode==='simple'?'ss_cu':'cu_val')?.textContent||'—');
  const cc = (document.getElementById(mode==='single'?'s1_cc_val':mode==='simple'?'ss_cc':'cc_val')?.textContent||'—');
  const cucc = (document.getElementById(mode==='single'?'s1_cucc_check':mode==='simple'?'ss_gradcheck':'cucc_check')?.textContent||'—');

  /* Build the classification table dynamically */
  const P='padding:1mm 1.5mm;border:0.5px solid #ccc;';
  const L=(col,txt)=>`<td style="${P}font-weight:700;color:${col};width:22%">${txt}</td>`;
  const V=(txt,ex='')=>`<td style="${P}text-align:center;${ex}">${txt}</td>`;
  const rows=`
    <tr style="background:#f5f0ff">
      ${L('#5B2D8E','USCS')}
      <td style="${P}font-weight:900;color:#5B2D8E;text-align:center;width:16%">${_rpt_uscsSymbol}</td>
      <td colspan="2" style="${P}font-weight:700;color:#5B2D8E">${_rpt_uscsName}</td>
    </tr>
    <tr style="background:#fff3e0">
      ${L('#8B4500','AASHTO')}
      <td style="${P}font-weight:900;color:#8B4500;text-align:center">${_rpt_aashtoSymbol}</td>
      <td colspan="2" style="${P}color:#8B4500">${_rpt_aashtoName}</td>
    </tr>
    <tr style="background:#e8f5e9">
      ${L('#1F6B3A','D&#x2081;&#x2080;')}${V(d10)}
      ${L('#1F6B3A','D&#x2083;&#x2080;')}${V(d30)}
    </tr>
    <tr style="background:#e8f5e9">
      ${L('#1F6B3A','D&#x2086;&#x2080;')}${V(d60)}
      ${L('#8B4500','C&#x1D64;')}${V(cu)}
    </tr>
    <tr style="background:#fff9c4">
      ${L('#8B4500','Cc')}${V(cc)}
      ${L('#1A3A6B','Gradation')}
      <td style="${P}text-align:center;font-weight:700;font-size:7pt;color:${cucc.includes('Well')?'#1F6B3A':'#c62828'}">${cucc.replace(/[✅❌⚠️]/g,'').trim()}</td>
    </tr>
    <tr style="background:#e3f2fd">
      ${L('#1A3A6B','% Gravel')}${V(gravel,'font-weight:700')}
      ${L('#1A3A6B','% Sand')}${V(sand,'font-weight:700')}
    </tr>
    <tr style="background:#e3f2fd">
      ${L('#1A3A6B','% Fines')}
      <td colspan="3" style="${P}text-align:center;font-weight:700">${fines}</td>
    </tr>`;
  const tb=document.getElementById('rpt_classBody');
  if(tb) tb.innerHTML=rows;
}

function updateReportTable(){
  const mode=_rptActiveTab();
  if(mode==='simple'){
    const tb=document.getElementById('rpt_sieveBody');
    if(!tb) return;
    tb.innerHTML='';
    let odd=false;
    _collectSieveRows('simple').forEach(r=>{
      odd=!odd;
      const row=document.createElement('tr');
      row.style.background=odd?'#fff':'#f8f8ff';
      const st='border:0.5px solid #ccc;padding:0.8mm 1.5mm;text-align:center;';
      row.innerHTML=`<td style="${st}">${r[0]}</td><td style="${st}">${r[1]}</td><td style="${st}">${r[2]}</td><td style="${st};font-weight:700;color:#1A3A6B">${r[3]}</td>`;
      tb.appendChild(row);
    });
    if(!tb.children.length) tb.innerHTML='<tr><td colspan="4" style="text-align:center;color:#aaa;padding:3mm;font-size:7pt">Run calculation first</td></tr>';
    return;
  }
  const srcId = mode==='single' ? 's1_summaryBody' : 'summaryBody';
  const body=document.getElementById(srcId);
  const tbody=document.getElementById('rpt_sieveBody');
  if(!body||!tbody)return;
  tbody.innerHTML='';
  const rows=body.querySelectorAll('tr');
  let oddRow=false;
  rows.forEach((tr,i)=>{
    const tds=tr.querySelectorAll('td');
    if(tds.length>=4){
      oddRow=!oddRow;
      const row=document.createElement('tr');
      row.style.background=oddRow?'#fff':'#f8f8ff';
      const passPct=tds[3].innerText||'—';
      const lbl=tds[0].innerText||'';
      const isSep=lbl.includes('Sep');
      const tdStyle=`border:0.5px solid #ccc;padding:0.8mm 1.5mm;text-align:center;${isSep?'background:#e8d5f5;font-weight:700':''}`;
      row.innerHTML=
        `<td style="${tdStyle}">${tds[0].innerText}</td>`+
        `<td style="${tdStyle}">${tds[1].innerText}</td>`+
        `<td style="${tdStyle}">${tds[2].innerText}</td>`+
        `<td style="${tdStyle};font-weight:700;color:#1A3A6B">${passPct}</td>`;
      tbody.appendChild(row);
    }
  });
  if(!tbody.children.length){
    tbody.innerHTML='<tr><td colspan="4" style="text-align:center;color:#aaa;padding:3mm;font-size:7pt">Run calculation first</td></tr>';
  }
}

function _buildReportChartLayout(data){
  /* Build Plotly layout for report chart — compact version */
  const sieveRefs=[
    {mm:75,label:'3"'},{mm:19,label:'¾"'},{mm:9.5,label:'⅜"'},
    {mm:4.75,label:'No.4'},{mm:2,label:'No.10'},{mm:0.425,label:'No.40'},{mm:0.075,label:'No.200'}
  ];
  const vShapes=sieveRefs.map(s=>({type:'line',x0:s.mm,x1:s.mm,y0:0,y1:100,line:{color:'#ddd',dash:'dot',width:1}}));
  const hShapes=[10,30,60,90].map(y=>({type:'line',x0:0.04,x1:150,y0:y,y1:y,line:{color:'#e8e8e8',dash:'dot',width:1}}));
  const trace={
    x:data.map(d=>d.mm), y:data.map(d=>d.pass),
    text:data.map(d=>_ppR(d.pass)+'%'),
    mode:'lines+markers+text',
    textposition:'top center',
    textfont:{size:8,color:'#4a1a8a'},
    line:{color:'#5B2D8E',width:2.5},
    marker:{size:7,color:'#1F6B3A'},
    hovertemplate:'%{x} mm<br>%{y:.1f}%<extra></extra>',
    name:''
  };
  const layout={
    margin:{l:45,r:10,t:15,b:50},
    paper_bgcolor:'#fff', plot_bgcolor:'#fafafa',
    xaxis:{
      type:'log', autorange:false, range:[2.18,-1.40],
      gridcolor:'#eee', zeroline:false,
      tickvals:[75,50,25,19,9.5,4.75,2,0.425,0.075],
      ticktext:['75','50','25','19','9.5','4.75','2','0.425','0.075'],
      tickangle:-45, tickfont:{size:8},
      title:{text:'Particle Size (mm)',font:{size:9}}
    },
    yaxis:{
      range:[-6,110], gridcolor:'#eee', zeroline:true,
      tickfont:{size:8},
      title:{text:'% Passing',font:{size:9}}
    },
    shapes:[...vShapes,...hShapes],
    showlegend:false
  };
  return {trace, layout};
}

function updateReportChart(){
  const mode=_rptActiveTab();
  const div=document.getElementById('reportChartDiv');
  if(!window.Plotly||!div) return;

  /* Get gradation data — prefer explicit mode, fallback to whichever array has data */
  let data=[];
  if(mode==='simple'){
    data=[...(_ssGradData||[])];
  } else if(mode==='single'){
    data=[...(_s1GradData||[])];
  } else if(mode==='double'){
    data=[...(_gradData||[])];
  } else {
    /* mode unknown — use whichever array is populated */
    data=(_gradData&&_gradData.length) ? [..._gradData] :
         (_s1GradData&&_s1GradData.length) ? [..._s1GradData] : [];
  }

  /* If global data still empty, try reading from summary table */
  if(!data.length && mode!=='simple'){
    const srcId = mode==='single' ? 's1_summaryBody' : 'summaryBody';
    const rows=Array.from(document.querySelectorAll('#'+srcId+' tr'));
    rows.forEach(r=>{
      const tds=r.querySelectorAll('td');
      if(tds.length>=4){
        const mm=parseFloat(tds[1]?.innerText);
        const pass=parseFloat((tds[3]?.innerText||'').replace('%','').trim());
        if(!isNaN(mm)&&!isNaN(pass)&&isFinite(pass)) data.push({mm,pass});
      }
    });
  }

  if(!data.length){
    div.innerHTML='<div style="text-align:center;color:#aaa;padding:40px;font-size:8pt">Run calculation first </div>';
    return;
  }

  data.sort((a,b)=>b.mm-a.mm);
  const {trace,layout}=_buildReportChartLayout(data);
  Plotly.react(div,[trace],layout,{responsive:true,displayModeBar:false,staticPlot:true});
}

function printReport(){
  syncReport(); updateReportTable();

  /* ── Step 1: build chart data ── */
  const mode = _rptActiveTab();
  let chartData = mode==='simple' ? [...(_ssGradData||[])] : mode==='single' ? [...(_s1GradData||[])] : [...(_gradData||[])];
  if(!chartData.length && mode!=='simple'){
    const srcId = mode==='single' ? 's1_summaryBody' : 'summaryBody';
    Array.from(document.querySelectorAll('#'+srcId+' tr')).forEach(r=>{
      const tds=r.querySelectorAll('td');
      if(tds.length>=4){
        const mm=parseFloat(tds[1]?.innerText);
        const pass=parseFloat((tds[3]?.innerText||'').replace('%','').trim());
        if(!isNaN(mm)&&!isNaN(pass)&&isFinite(pass)) chartData.push({mm,pass});
      }
    });
  }
  chartData.sort((a,b)=>b.mm-a.mm);

  /* ── Step 2: open print window builder ── */
  function _doOpenPrint(chartImgSrc){
    const el=document.getElementById('a4Report');
    const clone=el.cloneNode(true);
    const liveDiv=clone.querySelector('#reportChartDiv');
    if(liveDiv){
      if(chartImgSrc){
        const img=document.createElement('img');
        img.src=chartImgSrc;
        img.style.cssText='width:100%;height:auto;display:block;border:0.5px solid #ccc;border-radius:3px;';
        liveDiv.replaceWith(img);
      } else {
        liveDiv.innerHTML='<div style="text-align:center;padding:20mm;color:#aaa;font-size:8pt">⚠ Chart not available — run calculation first — شغّل الحساب </div>';
      }
    }
    const w=window.open('','_blank','width=900,height=1200');
    if(!w){alert('يرجى السماح بالنوافذ المنبثقة لطباعة التقرير');return;}
    w.document.write('<!DOCTYPE html><html><head><meta charset="UTF-8"><title>ASTM D6913 Report</title>'
      +'<style>'
      +'@page{size:A4 portrait;margin:5mm 6mm 5mm 6mm}'
      +'*{box-sizing:border-box;margin:0;padding:0}'
      +'body{font-family:Segoe UI,Tahoma,Arial,sans-serif;background:#fff;color:#111;overflow:hidden}'
      +'#a4Report{width:199mm;font-size:7.5pt;padding:0;}'
      +'table{width:100%;border-collapse:collapse}'
      +'th,td{border:0.4px solid #ccc;padding:0.6mm 1mm;font-size:6.8pt}'
      +'img{max-width:100%;height:auto;display:block}'
      +'-webkit-print-color-adjust:exact;print-color-adjust:exact;'
      +'</style>'
      +'<script>window.onload=function(){'
      +'var rpt=document.getElementById("a4Report");'
      +'if(rpt){'
      +'var pageH=275;'
      +'var actualH=rpt.getBoundingClientRect().height*0.2646;'
      +'if(actualH>pageH){'
      +'var sc=(pageH/actualH);'
      +'rpt.style.transformOrigin="top center";'
      +'rpt.style.transform="scale("+sc+")";'
      +'document.body.style.height=Math.ceil(actualH*sc+2)+"mm";'
      +'document.body.style.overflow="hidden";'
      +'}'
      +'}'
      +'setTimeout(function(){window.print();},900);'
      +'};<\/script>'
      +'</head><body>'+clone.outerHTML+'</body></html>');
    w.document.close();
    w.focus();
  }

  /* ── Step 3: render chart in OFFSCREEN div (not hidden) → toImage → print ── */
  if(chartData.length && window.Plotly){
    /* Create a temporary visible div off-screen */
    const offDiv=document.createElement('div');
    offDiv.style.cssText='position:fixed;left:-9999px;top:0;width:900px;height:500px;background:#fff;z-index:-1;';
    document.body.appendChild(offDiv);

    const {trace,layout}=_buildReportChartLayout(chartData);
    /* Override layout size explicitly for offscreen render */
    const printLayout=Object.assign({},layout,{width:900,height:500,autosize:false});

    Plotly.newPlot(offDiv,[trace],printLayout,{staticPlot:true,displayModeBar:false})
      .then(function(){
        return Plotly.toImage(offDiv,{format:'png',width:900,height:500});
      })
      .then(function(imgUrl){
        document.body.removeChild(offDiv);
        _doOpenPrint(imgUrl);
      })
      .catch(function(){
        try{document.body.removeChild(offDiv);}catch(e){}
        _doOpenPrint(null);
      });
  } else {
    _doOpenPrint(null);
  }
}


/* ═══════════════════════════════════════════════════════
   SINGLE SEPARATION — فصل واحد
   ══════════════════════════════════════════════════════ */

/* Sep sieve config — which rows to show/hide in SubS table */
const S1_SEP_CONFIG = {
  '75':   {lbl:'3" (Sep)',  subRows:['s1_sub_r95','s1_sub_r475']},
  '63':   {lbl:'2½" (Sep)', subRows:['s1_sub_r95','s1_sub_r475']},
  '50':   {lbl:'2" (Sep)',  subRows:['s1_sub_r95','s1_sub_r475']},
  '37.5': {lbl:'1½" (Sep)', subRows:['s1_sub_r95','s1_sub_r475']},
  '25':   {lbl:'1" (Sep)',  subRows:['s1_sub_r95','s1_sub_r475']},
  '19':   {lbl:'¾" (Sep)',  subRows:['s1_sub_r95','s1_sub_r475']},
  '9.5':  {lbl:'⅜" (Sep)',  subRows:['s1_sub_r475']},
  '4.75': {lbl:'No.4 (Sep)',subRows:[]},
  '2':    {lbl:'No.10 (Sep)',subRows:[]}
};

/* CP rows that should be hidden when Sep is at or below that sieve */
const S1_CP_ALL = [
  {id:'s1_cp_75',  mm:75,    lbl:'3"'},
  {id:'s1_cp_63',  mm:63,    lbl:'2½"'},
  {id:'s1_cp_50',  mm:50,    lbl:'2"'},
  {id:'s1_cp_375', mm:37.5,  lbl:'1½"'},
  {id:'s1_cp_25',  mm:25,    lbl:'1"'},
  {id:'s1_cp_19',  mm:19,    lbl:'¾"',  rowId:'s1_cp_row_19'},
  {id:'s1_cp_95',  mm:9.5,   lbl:'⅜"',  rowId:'s1_cp_row_95'},
];

function s1_onSepChange(){
  const sep=parseFloat(document.getElementById('s1_sep').value);
  const cfg=S1_SEP_CONFIG[String(document.getElementById('s1_sep').value)];

  /* Update Sep row labels */
  document.getElementById('s1_sep_lbl').innerHTML='<b>'+(cfg?cfg.lbl:'Sep')+'</b>';
  document.getElementById('s1_sep_mm_td').innerHTML='<b>'+sep.toFixed(1)+'</b>';
  document.getElementById('s1_sub_sep_lbl').innerHTML='<b>'+(cfg?cfg.lbl:'Sep')+'</b>';
  document.getElementById('s1_sub_sep_mm').innerHTML='<b>'+sep.toFixed(1)+'</b>';

  /* Show rows that are ABOVE Sep (mm > sep) — hide rows equal/below Sep */
  S1_CP_ALL.forEach(r=>{
    const rowEl = r.rowId ? document.getElementById(r.rowId) : document.getElementById(r.id)?.closest('tr');
    if(rowEl) rowEl.style.display=r.mm>sep?'':'none';
  });

  /* Show/hide SubS rows that are above Sep */
  const show95 = sep>9.5;
  const show475= sep>4.75;
  const r95=document.getElementById('s1_sub_r95');
  const r475=document.getElementById('s1_sub_r475');
  if(r95)  r95.style.display =show95 ?'':'none';
  if(r475) r475.style.display=show475?'':'none';

  s1_calculate();
}

let _s1GradData=[], _s1D10=NaN, _s1D30=NaN, _s1D60=NaN, _s1Cu=NaN, _s1Cc=NaN;

function s1_v(id){const x=parseFloat(document.getElementById(id)?.value);return isNaN(x)?0:x;}

function s1_calculate(){
  const sep   = parseFloat(document.getElementById('s1_sep').value)||19;
  const s1set=(id,val)=>{const el=document.getElementById(id);if(el)el.textContent=val;};

  /* CP dry weight from wet + moisture */
  const CP_Mm=parseFloat(document.getElementById('s1_cpmm').value);
  const wcp  =parseFloat(document.getElementById('s1_wcp').value);
  let CP_Md=0;
  if(!isNaN(CP_Mm)&&CP_Mm>0&&!isNaN(wcp)&&wcp>=0){
    CP_Md=CP_Mm/(1+wcp/100);
    s1set('s1_cpmd_disp', CP_Md.toFixed(3)+' g');
    document.getElementById('s1_cpmd').value=CP_Md;
  } else {
    s1set('s1_cpmd_disp','—');
    document.getElementById('s1_cpmd').value=0;
  }

  /* FP dry weight from wet + moisture */
  const wfp   = s1_v('s1_wfp');
  const FP_Mm = s1_v('s1_fpmm');
  const FP_Md = FP_Mm / (1 + wfp/100);
  const S_Md  = CP_Md + FP_Md;
  s1set('s1_fpmd_disp', S_Md>0?FP_Md.toFixed(3)+' g':'—');
  s1set('s1_smd_disp',  S_Md>0?S_Md.toFixed(3)+' g':'—');

  /* SubS effective weight (washed dry if provided) */
  const SubS    = s1_v('s1_subsmd');
  const s1WashEl= document.getElementById('s1_sub_washed');
  const s1WashV = s1WashEl?parseFloat(s1WashEl.value):NaN;
  const SubSeff = (!isNaN(s1WashV)&&s1WashV>0)?s1WashV:SubS;

  /* Wash loss bar */
  const s1WashBar=document.getElementById('s1_wash_bar');
  if(!isNaN(s1WashV)&&s1WashV>0&&SubS>0){
    if(s1WashBar) s1WashBar.style.display='flex';
    const lossGm=SubS-s1WashV, lossPct=(lossGm/SubS)*100;
    s1set('s1_wash_loss_disp', lossGm.toFixed(2)+' g');
    s1set('s1_wash_loss_pct',  lossPct.toFixed(2)+'%');
    /* Mass balance after dry sieving (ASTM D6913):
       recovered = cumulative retained on No.200 + Pan
       loss% = (washed − recovered) / washed × 100 */
    const recovered=s1_v('s1_sub_pan');   /* cumulative FCMR of Pan = total recovered */
    const diffG=s1WashV-recovered;            /* + = loss , − = gain */
    const lossP=diffG/s1WashV*100;
    const chkEl=document.getElementById('s1_sieve_check');
    if(chkEl){
      chkEl.style.background='';
      if(recovered<=0){
        chkEl.textContent='⚠️ أدخل الوزن التراكمي بعد Pan لإتمام فحص ميزان الكتلة';
        chkEl.style.color='#8B4500';
        chkEl.style.background='#fff3e0';
      } else if(Math.abs(lossP)<=0.5){
        chkEl.textContent='✅ النخل الجاف سليم — لا يوجد فقدان في العينة ('+lossP.toFixed(2)+'%)';
        chkEl.style.color='#1F6B3A';
      } else {
        chkEl.textContent='❌ '+(diffG>0?'فقد':'زيادة')+' أثناء النخل الجاف: '+Math.abs(diffG).toFixed(2)+' g ('+Math.abs(lossP).toFixed(2)+'%) — يتجاوز الحد 0.5%';
        chkEl.style.color='#c62828';
      }
    }
    s1set('s1_pass200_disp','المار No.200 = '+(lossGm+Math.max(0,s1_v('s1_sub_pan')-s1_v('s1_sub_0075'))).toFixed(2)+' g (فاقد غسيل + Pan)');
  } else {
    if(s1WashBar) s1WashBar.style.display='none';
  }

  if(!S_Md){s1_showStatus('Enter basic data first',false);return;}

  /* CP passing percentages */
  const cpInputMap={75:'s1_cp_75',63:'s1_cp_63',50:'s1_cp_50',37.5:'s1_cp_375',25:'s1_cp_25',19:'s1_cp_19',9.5:'s1_cp_95'};
  const cpMM=[75,63,50,37.5,25,19,9.5];
  const cpVals={};
  cpMM.forEach(m=>{ cpVals[m]=s1_v(cpInputMap[m]); });
  const cpSep=s1_v('s1_cp_sep');

  /* Show passing % for CP sieves — only for rows visible (mm > sep) */
  const cpPassIds={75:'s1_p_cp_75',63:'s1_p_cp_63',50:'s1_p_cp_50',37.5:'s1_p_cp_375',25:'s1_p_cp_25',19:'s1_p_cp_19',9.5:'s1_p_cp_95'};
  cpMM.forEach(m=>{
    if(m<=sep){s1set(cpPassIds[m],'—');return;}
    s1set(cpPassIds[m],fmtPct((1-cpVals[m]/S_Md)*100));
  });
  /* Sep row in CP */
  const CSCF=(1-cpSep/S_Md)*100;
  s1set('s1_p_cp_sep',fmtPct(CSCF));
  s1set('s1_cscf_val',fmtPct1(CSCF));

  /* SubS partial passing */
  const subFCMR={
    sep:    s1_v('s1_sub_sep'),
    '9.5':  s1_v('s1_sub_95'),
    '4.75': s1_v('s1_sub_475'),
    '2':    s1_v('s1_sub_2'),
    '0.425':s1_v('s1_sub_0425'),
    '0.15': s1_v('s1_sub_015'),
    '0.075':s1_v('s1_sub_0075')
  };
  /* Pan: input is the TOTAL cumulative weight after the pan (FCMR_pan) */
  const FCMR_pan = s1_v('s1_sub_pan');
  const subPartialIds={
    sep:'s1_fp_sep','9.5':'s1_fp_95','4.75':'s1_fp_475',
    '2':'s1_fp_2','0.425':'s1_fp_0425','0.15':'s1_fp_015','0.075':'s1_fp_0075'
  };
  /* % مار جزئي = (1 − FCMR / SubS,Md) × 100 — denominator = dry weight BEFORE washing */
  Object.keys(subFCMR).forEach(k=>{
    const pct = SubS>0 ? (1-subFCMR[k]/SubS)*100 : NaN;
    s1set(subPartialIds[k], isNaN(pct)?'—':fmtPct(Math.max(0,pct)));
  });
  {
    const pctPan = SubS>0 ? (1-FCMR_pan/SubS)*100 : NaN;
    s1set('s1_fp_pan', isNaN(pctPan)?'—':fmtPct(Math.max(0,pctPan)));
  }

  /* Build combined results table */
  const _allSievesRaw=[
    {lbl:'3"',   mm:75,    type:'cp'},
    {lbl:'2½"',  mm:63,    type:'cp'},
    {lbl:'2"',   mm:50,    type:'cp'},
    {lbl:'1½"',  mm:37.5,  type:'cp'},
    {lbl:'1"',   mm:25,    type:'cp'},
    {lbl:'¾"',   mm:19,    type:'cp'},
    {lbl:'⅜"',   mm:9.5,   type:'cp'},
    {lbl:document.getElementById('s1_sep_lbl')?.innerText.replace('<b>','').replace('</b>','')||'Sep',
                 mm:sep,   type:'sep'},
    {lbl:'⅜"',   mm:9.5,   type:'sub'},
    {lbl:'No.4', mm:4.75,  type:'sub'},
    {lbl:'No.10',mm:2,     type:'sub'},
    {lbl:'No.40',mm:0.425, type:'sub'},
    {lbl:'No.100',mm:0.15, type:'sub'},
    {lbl:'No.200',mm:0.075,type:'sub'}
  ];
  /* Filter rules:
     - CP rows: only show if mm > sep
     - Sub rows: only show if mm < sep (avoid duplicate at Sep)
     - Sep row: always show */
  const allSieves=_allSievesRaw.filter(r=>{
    if(r.type==='cp')  return r.mm > sep;
    if(r.type==='sub') return r.mm < sep;
    return true; // sep row always
  });

  /* Wash loss fraction — material finer than No.200 within SubS */
  const s1WashLossFrac = (SubS>0 && SubSeff<SubS) ? (SubS-SubSeff)/SubS : 0;

  /* Compute combined CMR and passing for each */
  function combinedPass(mm){
    if(mm>=sep){
      /* use CP data */
      if(mm===sep) return CSCF;
      const cmrVal = mm===75?cpVals[75]:mm===63?cpVals[63]:mm===50?cpVals[50]:mm===37.5?cpVals[37.5]:mm===25?cpVals[25]:mm===19?(cpVals[19]||0):mm===9.5?(cpVals[9.5]||0):0;
      return (1-cmrVal/S_Md)*100;
    } else {
      /* use SubS data */
      /* Correct formula: accounts for wash loss at ALL sub-sieves
         % passing (combined) = CSCF × (SubS_Md − FCMR) / SubS_Md
         • For No.200: FCMR = SubSeff → gives CSCF × WashLoss/SubS_Md  ✓
         • For other sieves: FCMR from dry sieve, wash loss (all < No.200) adds to "passing" ✓
         Old formula used SubSeff as denominator — wrong when wash loss > 0 */
      const fcmrKey = mm===9.5?'9.5':mm===4.75?'4.75':mm===2?'2':mm===0.425?'0.425':mm===0.15?'0.15':'0.075';
      return SubS>0 ? CSCF*(SubS-subFCMR[fcmrKey])/SubS : 0;
    }
  }

  const body=document.getElementById('s1_summaryBody');
  body.innerHTML='';
  _s1GradData=[];
  const labelEq={
    cp:'% مار = (1 − CMR ÷ S,Md) × 100',
    sep:'CSCF = (1 − CP,CMR@Sep ÷ S,Md) × 100',
    sub:'% مار = CSCF × (SubS,Md − FCMR) ÷ SubS,Md'
  };

  /* collect rows and enforce monotonicity (passing % must decrease as mm decreases) */
  const s1rows=[];
  allSieves.forEach(r=>{
    s1rows.push({...r, pp: combinedPass(r.mm)});
  });
  let prevPass=100;
  s1rows.forEach(r=>{
    r.pp=Math.min(isNaN(r.pp)||!isFinite(r.pp)?prevPass:r.pp, prevPass);
    prevPass=r.pp;
  });
  _trimLeading100(s1rows, r=>r.pp, _trimOn('chkTrim_s1')).forEach(r=>{
    const cls=r.type==='sub'?'td-calc':r.type==='sep'?'td-sep':'td-pass';
    const tr=document.createElement('tr');
    /* CMR مجمع (جم) = S_Md × (1 − pp/100) */
    const cmrG=(!isNaN(r.pp)&&isFinite(r.pp)&&S_Md>0)?(S_Md*(1-r.pp/100)).toFixed(1):'—';
    tr.innerHTML=`<td><b>${r.lbl}</b></td><td>${r.mm}</td><td class="td-input">${cmrG}</td><td class="${cls}" data-s1mm="${r.mm}">${fmtPct(r.pp)}</td><td>${fmtPct(r.pp)}</td><td style="font-size:10px;color:#666;text-align:right">${labelEq[r.type]}</td>`;
    body.appendChild(tr);
    if(!isNaN(r.pp)&&isFinite(r.pp)) _s1GradData.push({mm:r.mm,pass:r.pp});
  });

  /* Pan row — after No.200. Excluded from gradation curve (_s1GradData) and from
     classification lookups (no data-s1mm attribute) because it has no sieve opening. */
  if(SubS>0){
    const cmrPan = CP_Md + (FCMR_pan/SubS)*FP_Md;
    const ppPan  = Math.max(0, CSCF*(SubS-FCMR_pan)/SubS);
    const _panEmpty=((document.getElementById('s1_sub_pan')?.value)||'').trim()==='';
    const trP=document.createElement('tr');
    trP.style.background='#fff3e0';
    trP.innerHTML=`<td><b>Pan</b><br><span style="font-size:8px;color:#8B4500">فاقد الغسيل + Pan (مش منخل)</span></td><td>-</td><td class="td-input">${_panEmpty?'—':fmt(cmrPan)}</td><td class="td-calc">${_panEmpty?'—':fmtPct(ppPan)}</td><td>${_panEmpty?'—':fmtPct(ppPan)}</td><td style="font-size:10px;color:#666;text-align:right">CMR = CP,Md + (FCMR<sub>pan</sub> ÷ SubS,Md) × FP,Md — % مار = CSCF × (SubS,Md − FCMR<sub>pan</sub>) ÷ SubS,Md</td>`;
    body.appendChild(trP);
  }

  /* D10 / D30 / D60 / Cu / Cc */
  _s1D10=interpolateDn(_s1GradData,10);
  _s1D30=interpolateDn(_s1GradData,30);
  _s1D60=interpolateDn(_s1GradData,60);
  _s1Cu=(!isNaN(_s1D10)&&_s1D10>0)?_s1D60/_s1D10:NaN;
  _s1Cc=(!isNaN(_s1D10)&&_s1D10>0&&!isNaN(_s1D30)&&!isNaN(_s1D60)&&_s1D60>0)?(_s1D30*_s1D30)/(_s1D60*_s1D10):NaN;
  const f3=n=>(isNaN(n)||!isFinite(n))?'—':n.toFixed(3);
  const f2=n=>(isNaN(n)||!isFinite(n))?'—':n.toFixed(2);
  s1set('s1_d10_val',f3(_s1D10)); s1set('s1_d30_val',f3(_s1D30)); s1set('s1_d60_val',f3(_s1D60));
  s1set('s1_cu_val',f2(_s1Cu));   s1set('s1_cc_val',f2(_s1Cc));
  const cuOk=!isNaN(_s1Cu)&&isFinite(_s1Cu)&&!isNaN(_s1Cc)&&isFinite(_s1Cc);
  s1set('s1_cucc_check', v2CuLabel(_s1Cu,_s1Cc,_s1GradData));

  s1_showStatus('✅ Calculation successful — Single Separation',true);
  _lastCalcMode = 'single';
  s1_runClassification();
  s1_renderChart();
  /* Sync report data whenever calculation runs */
  syncReport();
  updateReportTable();
  /* Update report chart if report tab is visible */
  if(document.getElementById('tab_report')?.classList.contains('active')) updateReportChart();
}

function s1_getCombinedPassing(mmTarget){
  const cells=document.querySelectorAll('#s1_summaryBody tr td[data-s1mm]');
  for(const td of cells){
    if(Math.abs(parseFloat(td.getAttribute('data-s1mm'))-mmTarget)<0.0001){
      return parseFloat(td.textContent.replace('%','').trim());
    }
  }
  return _passAboveTrim(cells,'data-s1mm',mmTarget);
}

function s1_classifySoil(){
  const g=id=>parseFloat(document.getElementById(id)?.value);
  const res=uscsClassify({
    p200:s1_getCombinedPassing(0.075),p4:s1_getCombinedPassing(4.75),
    ll:g('s1_ll'),pl:g('s1_pl'),isNP:(document.getElementById('s1_plasticityFlag')?.value||'auto')==='no',
    llOD:g('s1_ll_od'),llND:g('s1_ll_nd'),peat:!!document.getElementById('s1_isPeat')?.checked,
    Cu:_s1Cu,Cc:_s1Cc});
  _uscsLast.single={symbol:res.symbol,name:res.name};
  return res;
}

function s1_runClassification(){
  const res=s1_classifySoil();
  const box=document.getElementById('s1_classResultBox');
  const det=document.getElementById('s1_classDetail');
  const isEmpty=res.symbol==='—'||res.symbol==='⚠️';

  let groupName = res.name;

  if(isEmpty){
    box.innerHTML=`<div class="class-empty">${res.name||res.symbol}</div>`;
  } else {
    const fs=res.symbol.length>8?'13px':res.symbol.length>5?'16px':'22px';
    const bg=res.symbol==='NP'?'#777':res.symbol==='PT'?'#3E2723':'#5B2D8E';
    box.innerHTML=`<div class="class-badge" style="background:${bg};font-size:${fs}">${res.symbol}</div><div class="class-name" style="margin-top:8px">${groupName}</div>`;
  }
  if(det) det.textContent=res.detail;

  /* Update OD ratio display */
  const s1llODv=parseFloat(document.getElementById('s1_ll_od')?.value);
  const s1llNDv=parseFloat(document.getElementById('s1_ll_nd')?.value);
  const s1odDisp=document.getElementById('s1_od_ratio_display');
  if(s1odDisp){
    if(!isNaN(s1llODv)&&!isNaN(s1llNDv)&&s1llNDv>0){
      const r=s1llODv/s1llNDv;
      const org=r<0.75;
      s1odDisp.innerHTML=`النسبة = LL(OD)/LL(ND)<br><span style="font-size:15px;font-weight:900;color:${org?'#c62828':'#1F6B3A'}">${r.toFixed(2)}</span><br><span style="font-size:10px;color:${org?'#c62828':'#1F6B3A'}">${org?'< 0.75 → Organic ✅':'≥ 0.75 → Inorganic'}</span>`;
    } else {
      s1odDisp.innerHTML='النسبة = LL(OD)/LL(ND)<br><span style="font-size:13px;font-weight:700;color:#8B4500">—</span><br><span style="font-size:10px">< 0.75 → Organic</span>';
    }
  }
  /* AASHTO */
  const ll=parseFloat(document.getElementById('s1_ll')?.value);
  const pl=parseFloat(document.getElementById('s1_pl')?.value);
  const isNP=(document.getElementById('s1_plasticityFlag')?.value||'auto')==='no';
  const ar=classifyAASHTO(s1_getCombinedPassing,ll,pl,isNP);
  const abox=document.getElementById('s1_aashtoResultBox');
  const adet=document.getElementById('s1_aashtoDetail');
  if(abox){
    if(ar.symbol==='—'){
      abox.innerHTML=`<div class="class-empty">${ar.detail}</div>`;
    } else {
      const fs=ar.symbol.length>6?'13px':'20px';
      abox.innerHTML=`<div class="class-badge" style="background:#8B4500;font-size:${fs}">${ar.symbol}</div><div class="class-name" style="margin-top:8px;color:#8B4500">${ar.name}</div><div style="font-size:11px;color:#555;margin-top:4px">GI = ${ar.gi}</div>`;
    }
  }
  if(adet) adet.textContent=ar.detail+(ar.use?' — '+ar.use:'');
  if(!isEmpty) renderClassTable(res,ar,'s1_classTableBody');
}

function s1_renderChart(){
  if(typeof Plotly==='undefined'){setTimeout(s1_renderChart,400);return;}
  const el=document.getElementById('s1_gradChart');
  if(!_s1GradData.length){
    if(el) el.innerHTML='<div style="text-align:center;color:#888;padding:60px 20px">Enter data and calculate first</div>';
    return;
  }
  const data=[..._s1GradData].sort((a,b)=>b.mm-a.mm);
  const sieveRefs=[{mm:75,label:'3"'},{mm:19,label:'¾"'},{mm:9.5,label:'⅜"'},{mm:4.75,label:'No.4'},{mm:2,label:'No.10'},{mm:0.425,label:'No.40'},{mm:0.075,label:'No.200'}];
  const vShapes=sieveRefs.map(s=>({type:'line',x0:s.mm,x1:s.mm,y0:0,y1:100,line:{color:'#ddd',dash:'dot',width:1}}));
  const hShapes=[10,30,60,90].map(y=>({type:'line',x0:0.04,x1:150,y0:y,y1:y,line:{color:'#e8e8e8',dash:'dot',width:1}}));
  const trace={
    x:data.map(d=>d.mm),y:data.map(d=>d.pass),
    text:data.map(d=>`<b>${d.mm}</b><br>${_ppR(d.pass)}%`),
    mode:'lines+markers',line:{color:'#1A3A6B',width:3},
    marker:{size:9,color:'#1F6B3A'},hovertemplate:'%{text}<extra></extra>',name:''
  };
  const annot=sieveRefs.map(s=>({x:Math.log10(s.mm),y:-8,xref:'x',yref:'y',text:s.label,showarrow:false,font:{size:9,color:'#666'}}));
  const datAnnot=data.map(d=>({x:Math.log10(d.mm),y:d.pass+4,xref:'x',yref:'y',text:_ppR(d.pass)+'%',showarrow:false,font:{size:9,color:'#1A3A6B'}}));
  const dxOvS1 = _makeDxOverlay(_s1D10, _s1D30, _s1D60, 150, 0.04);
  const layout={
    margin:{l:55,r:20,t:(window.innerWidth<600?12:50),b:55},paper_bgcolor:'#fff',plot_bgcolor:'#fafafa',
    title:{text:(window.innerWidth<600?'':'Grain Size Distribution Curve — Single Separation'),font:{size:13,color:'#333'},x:0.5,xanchor:'middle'},
    xaxis:{title:{text:'Particle Size (mm)',font:{size:11}},type:'log',autorange:false,range:[2.18,-1.40],gridcolor:'#eee',zeroline:false,
      tickvals:[100,75,50,37.5,25,19,9.5,4.75,2,0.425,0.15,0.075],
      ticktext:['100','75','50','37.5','25','19','9.5','4.75','2','0.425','0.15','0.075'],tickangle:-45,tickfont:{size:9}},
    yaxis:{title:{text:'% Passing',font:{size:11}},range:[-6,110],gridcolor:'#eee',zeroline:true,zerolinecolor:'#ccc'},
    shapes:[...vShapes,...hShapes,...dxOvS1.shapes],
    annotations:[...annot,...datAnnot,...dxOvS1.annotations],
    showlegend:false
  };
  Plotly.newPlot('s1_gradChart',[trace],layout,{responsive:true,displayModeBar:(window.innerWidth>=600),modeBarButtonsToRemove:['lasso2d','select2d','autoScale2d']});
}

function s1_showStatus(msg,ok){
  const el=document.getElementById('s1_status');
  if(!el)return;
  el.textContent=msg;
  el.className=ok?'status-ok':'status-err';
  el.style.display='block';
}

function s1_resetForm(){
  ['s1_cpmm','s1_wcp','s1_fpmm','s1_wfp','s1_subsmd','s1_sub_washed',
   's1_cp_75','s1_cp_63','s1_cp_50','s1_cp_375','s1_cp_25','s1_cp_19','s1_cp_95','s1_cp_sep',
   's1_sub_sep','s1_sub_95','s1_sub_475','s1_sub_2','s1_sub_0425','s1_sub_015','s1_sub_0075','s1_sub_pan',
   's1_ll','s1_pl','s1_ll_od','s1_ll_nd'].forEach(id=>{const el=document.getElementById(id);if(el)el.value='';});
  const s1hid=document.getElementById('s1_cpmd');if(s1hid)s1hid.value='0';
  { const _pf=document.getElementById('s1_plasticityFlag'); if(_pf) _pf.value='auto'; }
  _resetClassExtras('s1_');
  ['s1_fpmd_disp','s1_smd_disp','s1_cscf_val','s1_cpmd_disp',
   's1_wash_loss_disp','s1_wash_loss_pct','s1_sieve_check'].forEach(id=>{
    const el=document.getElementById(id);if(el)el.textContent='—';
  });
  ['s1_p_cp_75','s1_p_cp_63','s1_p_cp_50','s1_p_cp_375','s1_p_cp_25','s1_p_cp_19','s1_p_cp_95','s1_p_cp_sep',
   's1_fp_sep','s1_fp_95','s1_fp_475','s1_fp_2','s1_fp_0425','s1_fp_015','s1_fp_0075','s1_fp_pan','s1_pass200_disp'].forEach(id=>{
    const el=document.getElementById(id);if(el)el.textContent='—';
  });
  document.getElementById('s1_summaryBody').innerHTML=
    '<tr><td colspan="6" style="color:#aaa;text-align:center;padding:20px">Enter data and click "Calculate"</td></tr>';
  _s1GradData=[];_s1D10=NaN;_s1D30=NaN;_s1D60=NaN;_s1Cu=NaN;_s1Cc=NaN;
  ['s1_d10_val','s1_d30_val','s1_d60_val','s1_cu_val','s1_cc_val'].forEach(id=>{
    const el=document.getElementById(id);if(el)el.textContent='—';
  });
  const cc=document.getElementById('s1_cucc_check');if(cc)cc.textContent='—';
  const chartEl=document.getElementById('s1_gradChart');
  if(chartEl){
    if(typeof Plotly!=='undefined') try{Plotly.purge(chartEl);}catch(e){}
    chartEl.innerHTML='<div style="text-align:center;color:#888;padding:60px 20px;font-size:13px">Enter data and click "Calculate"</div>';
  }
  const box=document.getElementById('s1_classResultBox');
  if(box) box.innerHTML='<div class="class-empty">Enter data and click "Calculate".</div>';
  const det=document.getElementById('s1_classDetail');if(det)det.textContent='—';
  const st=document.getElementById('s1_status');if(st){st.textContent='';st.style.display='none';}
  /* ── Reset report panel ── */
  _lastCalcMode=null;
  _resetReportPanel();
}

/* ── Clear all report fields back to empty state ── */
function _resetReportPanel(){
  const dash='—';
  const rptIds=[
    'rpt_clientName','rpt_projectName','rpt_siteLocation','rpt_sampleNo',
    'rpt_sampleDate','rpt_testDate','rpt_technician','rpt_env',
    'rpt_method','rpt_sieveType','rpt_reportDate','rpt_reportNo','rpt_reportNoCell',
    'rpt_sep1','rpt_sep2','rpt_smd','rpt_subs1','rpt_cscf1','rpt_cscf2'
  ];
  rptIds.forEach(id=>{const el=document.getElementById(id);if(el)el.textContent=dash;});
  /* Clear sieve table */
  const tb=document.getElementById('rpt_sieveBody');
  if(tb) tb.innerHTML='<tr><td colspan="4" style="text-align:center;color:#aaa;padding:3mm;font-size:7pt">Run calculation first</td></tr>';
  /* Clear classification table completely */
  const cb=document.getElementById('rpt_classBody');
  if(cb) cb.innerHTML='<tr><td colspan="4" style="text-align:center;color:#aaa;padding:3mm;font-size:7pt">Run calculation first</td></tr>';
  /* Reset stored classification temp vars */
  _rpt_uscsSymbol='—';_rpt_uscsName='—';_rpt_aashtoSymbol='—';_rpt_aashtoName='—';
  /* Clear chart div */
  const cd=document.getElementById('reportChartDiv');
  if(cd){
    if(window.Plotly) try{Plotly.purge(cd);}catch(e){}
    cd.innerHTML='<div style="text-align:center;color:#aaa;padding:40px;font-size:8pt">Run calculation first</div>';
  }
  /* Reset subtitle */
  const sub=document.getElementById('rpt_header_subtitle');
  if(sub) sub.textContent='ASTM D6913-17 — Composite Sieving';
}


/* ═══ Double-Sep sieve change handler ═══ */
function d2_onSepChange(){
  /* Sep.1 = coarser (1st physical sep on whole sample)
     Sep.2 = finer   (2nd physical sep on 1stSubS)       */
  const sep1=parseFloat(document.getElementById('sep1').value)||19;  // COARSER
  const sep2=parseFloat(document.getElementById('sep2').value)||9.5; // FINER

  if(sep2>=sep1){
    showStatus('⚠️ Sep.2 must be smaller than Sep.1 — corrected automatically',false);
    const opts=[4.75,9.5,19];
    const validSep2=opts.filter(o=>o<sep1);
    document.getElementById('sep2').value=validSep2.length?String(validSep2[validSep2.length-1]):'4.75';
    return d2_onSepChange();
  }

  const LBLS={75:'3"',63:'2½"',50:'2"',37.5:'1½"',25:'1"',19:'¾"',9.5:'⅜"',4.75:'No.4'};

  /* ── CP table: show rows mm ≥ sep1 (sieves from the top down to Sep.1), highlight sep1 row ── */
  const cpRows={75:'d2cpr75',63:'d2cpr63',50:'d2cpr50',37.5:'d2cpr375',25:'d2cpr25',19:'d2cpr19'};
  [75,63,50,37.5,25,19].forEach(mm=>{
    const row=document.getElementById(cpRows[mm]);
    if(!row) return;
    const show=mm>=sep1;
    row.style.display=show?'':'none';
    const tds=row.querySelectorAll('td');
    if(mm===sep1){
      row.style.background='#f3e5ff';
      tds[0].innerHTML=`<b>${LBLS[mm]} (Sep.1)</b>`;
      tds[1].innerHTML=`<b>${mm.toFixed(1)}</b>`;
    } else {
      row.style.background='';
      tds[0].innerHTML=LBLS[mm];
      tds[1].innerHTML=mm.toFixed(1);
    }
  });

  /* ── 1stSubS: show rows sep2 ≤ mm ≤ sep1
       sep1 row = orange check (top of SubS, should be ~0 retained)
       sep2 row = purple (the actual 2nd separation sieve)           ── */
  const ss1Rows={75:'d2ss1r75',63:'d2ss1r63',50:'d2ss1r50',37.5:'d2ss1r375',25:'d2ss1r25',19:'d2ss1r19',9.5:'d2ss1r95',4.75:'d2ss1r475'};
  [75,63,50,37.5,25,19,9.5,4.75].forEach(mm=>{
    const row=document.getElementById(ss1Rows[mm]);
    if(!row) return;
    const show=mm>=sep2&&mm<=sep1;
    row.style.display=show?'':'none';
    if(!show) return;
    if(mm===sep1){
      row.style.background='#fff3e0';
      const lbl=row.querySelector('td');
      if(lbl) lbl.textContent=`${LBLS[mm]} (Sep.1 — check ≤0.5%)`;
    } else if(mm===sep2){
      row.style.background='#f3e5ff';
      const lbl=row.querySelector('td');
      if(lbl) lbl.innerHTML=`<b>${LBLS[mm]} (Sep.2)</b>`;
    } else {
      row.style.background='';
      const lbl=row.querySelector('td');
      if(lbl) lbl.textContent=LBLS[mm]||String(mm);
    }
  });

  /* ── 2ndSubS: show rows mm ≤ sep2, highlight sep2 row as header ── */
  const ss2Rows={9.5:{id:'d2ss2r95',lbl:'d2ss2r95_lbl',name:'⅜"'},4.75:{id:'d2ss2r475',lbl:'d2ss2r475_lbl',name:'No.4'}};
  [9.5,4.75].forEach(mm=>{
    const cfg=ss2Rows[mm];
    const row=document.getElementById(cfg.id);
    if(!row) return;
    const show=mm<=sep2;
    row.style.display=show?'':'none';
    if(!show) return;
    row.style.background=mm===sep2?'#f3e5ff':'';
    const lbl=document.getElementById(cfg.lbl);
    if(lbl) lbl.innerHTML=mm===sep2?`<b>${cfg.name} (Sep.2)</b>`:cfg.name;
  });

  /* ── Update card headers ── */
  const h_cp=document.getElementById('d2_cp_header');
  if(h_cp) h_cp.textContent=`🪨 1stCP — 1stCP — Coarse Part (Retained on Sep.1 = ${LBLS[sep1]||sep1} = ${sep1}mm)`;

  const h_ss1=document.getElementById('d2_ss1_header');
  if(h_ss1) h_ss1.textContent=`🔵 1stSubS — 1stSubS — First Sub-Sample (Sep.2=${sep2}mm ↔ Sep.1=${sep1}mm)`;

  const h_ss2=document.getElementById('d2_ss2_header');
  if(h_ss2) h_ss2.textContent=`🔬 2ndSubS — Fine Part (< Sep.2 = ${LBLS[sep2]||sep2} = ${sep2}mm)`;

  calculate();
}


/* ═══════════════════════════════════════════════════════
   SIMPLE SIEVE ANALYSIS — نخل مفرد
   ══════════════════════════════════════════════════════ */

let _ssGradData=[];
let _ssGradFull=[]; /* untrimmed gradation (used for classification lookups) */

const SS_SIEVES=[
  {id:'ss_r75',  cr:'ss_cr75',  pr:'ss_pret75',  pp:'ss_pp75',  mm:75   },
  {id:'ss_r63',  cr:'ss_cr63',  pr:'ss_pret63',  pp:'ss_pp63',  mm:63   },
  {id:'ss_r50',  cr:'ss_cr50',  pr:'ss_pret50',  pp:'ss_pp50',  mm:50   },
  {id:'ss_r375', cr:'ss_cr375', pr:'ss_pret375', pp:'ss_pp375', mm:37.5 },
  {id:'ss_r25',  cr:'ss_cr25',  pr:'ss_pret25',  pp:'ss_pp25',  mm:25   },
  {id:'ss_r19',  cr:'ss_cr19',  pr:'ss_pret19',  pp:'ss_pp19',  mm:19   },
  {id:'ss_r95',  cr:'ss_cr95',  pr:'ss_pret95',  pp:'ss_pp95',  mm:9.5  },
  {id:'ss_r475', cr:'ss_cr475', pr:'ss_pret475', pp:'ss_pp475', mm:4.75 },
  {id:'ss_r2',   cr:'ss_cr2',   pr:'ss_pret2',   pp:'ss_pp2',   mm:2    },
  {id:'ss_r0425',cr:'ss_cr0425',pr:'ss_pret0425',pp:'ss_pp0425',mm:0.425},
  {id:'ss_r015', cr:'ss_cr015', pr:'ss_pret015', pp:'ss_pp015', mm:0.15 },
  {id:'ss_r0075',cr:'ss_cr0075',pr:'ss_pret0075',pp:'ss_pp0075',mm:0.075},
];

function ss_v(id){const x=parseFloat(document.getElementById(id)?.value);return isNaN(x)?0:x;}
function ss_set(id,val){const el=document.getElementById(id);if(el)el.textContent=val;}
function ss_showStatus(msg,ok){
  const el=document.getElementById('ss_status');
  if(!el)return;
  el.textContent=msg;
  el.style.display='block';
  el.style.background=ok?'#e8f5e9':'#ffebee';
  el.style.color=ok?'#1F6B3A':'#c62828';
}

function ss_calculate(){
  const totalDry = ss_v('ss_total');
  if(!totalDry){ss_showStatus('أدخل وزن العينة الكلي الجاف أولاً',false);return;}

  const washedVal = parseFloat(document.getElementById('ss_washed')?.value);
  const hasWash   = !isNaN(washedVal) && washedVal > 0;

  /*
   * CORRECT LOGIC — ASTM C136 / D6913
   * ─────────────────────────────────
   * المناخل الجافة (بعد الغسيل) تعطي المحجوز على العينة المغسولة فقط.
   * فاقد الغسيل = totalDry − washedDry  (مادة أدق من No.200 ضاعت في الغسيل)
   *
   * الأساس الصحيح للحساب:
   *   إذا كان فيه غسيل:
   *     % مار عند أي منخل = (washedDry − cumRetOnSieves) / totalDry × 100
   *   إذا مافيش غسيل:
   *     % مار = (totalDry − cumRetOnSieves) / totalDry × 100
   *
   *   % المحجوز التراكمي = (cumRetOnSieves + washLoss) / totalDry × 100
   *
   * المحجوز التراكمي المعروض = الوزن الفعلي من المناخل (بدون فاقد الغسيل).
   * ملاحظة: لا يوجد cap — لو البيانات خاطئة (cumRet > washedVal) يظهر 0%.
   */
  const washLoss   = hasWash ? Math.max(0, totalDry - washedVal) : 0;
  const sieveBase  = hasWash ? washedVal : totalDry;  /* الأساس الصحيح */

  let cumRet = 0;
  _ssGradData = [];

  SS_SIEVES.forEach(s=>{
    cumRet = ss_v(s.id);   /* المحجوز التراكمي مُدخَل مباشرةً */

    /* ── الصيغة الصحيحة (ASTM D6913) ──
       % Passing = (TotalDry − cumRet) / TotalDry × 100
       - cumRet هو الوزن التراكمي على المناخل فقط
       - washLoss لا يُضاف هنا؛ هو جزء من المادة المارة بالتعريف
       - للـ No.200: passing = (500-350)/500 = 30% وليس 0%
       - للمناخل ذات cumRet=0: passing = 100% صحيح */
    const pRetPct = Math.min((cumRet / totalDry) * 100, 100);
    const passPct = Math.max(0, 100 - pRetPct);

    ss_set(s.pr, pRetPct.toFixed(1) + '%');
    ss_set(s.pp, _ppR(passPct) + '%');

    if(passPct >= 0 && passPct <= 100)
      _ssGradData.push({mm: s.mm, pass: passPct});
  });

  /* Auto-hide empty coarse sieves (chart / reports only; input table stays full) */
  _ssGradFull=[..._ssGradData];
  _ssGradData=_trimLeading100(_ssGradData,d=>d.pass,_trimOn('chkTrim_ss'));

  /* Pan / finer than No.200 ──────────────────────────────────────────
     المادة الأدق من No.200:
     - بالغسيل:  washLoss = totalDry − washedMass  (المادة التي مرت No.200 أثناء الغسيل)
     - بدون غسيل: totalDry − cumRet_at_200          (الباقي بعد طرح المحجوز التراكمي) */
  const retOnSieves = cumRet;   /* آخر قيمة = cumRet عند No.200 */
  /* المار No.200 الكلي = الكلي − مجموع المحجوز على المناخل (نفس أساس % المار والتصنيف) */
  const finerThan200 = Math.max(0, totalDry - retOnSieves);
  const pct200 = (finerThan200 / totalDry * 100).toFixed(2);
  ss_set('ss_pan_mass', finerThan200.toFixed(2) + ' g  (' + pct200 + '%)');
  if(hasWash){
    const panDry = washedVal - retOnSieves;   /* مادة مرت No.200 أثناء التنخيل الجاف (Pan) */
    ss_set('ss_pan_note', 'فاقد الغسيل ' + washLoss.toFixed(2) + ' g + Pan التنخيل ' + Math.max(0,(parseFloat(document.getElementById('ss_pan')?.value)||retOnSieves)-retOnSieves).toFixed(2) + ' g');
  } else {
    ss_set('ss_pan_note', 'محسوب = الكلي − مجموع المحجوز');
  }

  /* Pan = total cumulative weight after the pan (FCMR_pan) */
  const panRaw=document.getElementById('ss_pan')?.value;
  const hasPan=panRaw!==undefined&&panRaw!==''&&!isNaN(parseFloat(panRaw));
  const panCum=hasPan?parseFloat(panRaw):0;
  if(hasPan){
    ss_set('ss_pret_pan',Math.min(panCum/totalDry*100,100).toFixed(1)+'%');
    ss_set('ss_pp_pan',_ppR(Math.max(0,100-panCum/totalDry*100))+'%');
  } else { ss_set('ss_pret_pan','—'); ss_set('ss_pp_pan','—'); }

  /* Mass balance after dry sieving (ASTM D6913): washed − FCMR_pan */
  const checkBar = document.getElementById('ss_check_bar');
  const checkTxt = document.getElementById('ss_check_txt');
  if(hasWash && checkBar && checkTxt){
    checkBar.style.display='block';
    if(!hasPan){
      checkBar.style.background='#fff3e0';
      checkTxt.textContent='⚠️ أدخل الوزن التراكمي بعد Pan لإتمام فحص ميزان الكتلة';
    } else {
      const dl=washedVal-panCum, dlP=dl/washedVal*100;
      const p200=washLoss+Math.max(0,panCum-retOnSieves);
      const ok=Math.abs(dlP)<=0.5;
      checkBar.style.background=ok?'#e8f5e9':'#ffebee';
      checkTxt.textContent = ok
        ? '✅ النخل الجاف سليم — لا يوجد فقدان في العينة ('+dlP.toFixed(2)+'%) | المار No.200 = '+p200.toFixed(2)+' g (فاقد غسيل + Pan)'
        : '❌ '+(dl>0?'فقد':'زيادة')+' أثناء النخل الجاف: '+Math.abs(dl).toFixed(2)+' g ('+Math.abs(dlP).toFixed(2)+'%) — يتجاوز 0.5% | المار No.200 = '+p200.toFixed(2)+' g';
    }
  } else if(checkBar){
    checkBar.style.display='none';
  }

  /* D10 / D30 / D60 / Cu / Cc */
  const ssD10 = interpolateDn(_ssGradData, 10);
  const ssD30 = interpolateDn(_ssGradData, 30);
  const ssD60 = interpolateDn(_ssGradData, 60);
  const ssD85 = interpolateDn(_ssGradData, 85);
  const ssCu  = (!isNaN(ssD10)&&ssD10>0) ? ssD60/ssD10 : NaN;
  const ssCc  = (!isNaN(ssD10)&&ssD10>0&&!isNaN(ssD30)&&!isNaN(ssD60)&&ssD60>0)
                ? (ssD30*ssD30)/(ssD60*ssD10) : NaN;
  const f3=n=>(isNaN(n)||!isFinite(n))?'—':n.toFixed(3);
  const f2=n=>(isNaN(n)||!isFinite(n))?'—':n.toFixed(2);
  _ssDx = {D10:ssD10, D30:ssD30, D60:ssD60, D85:ssD85};
  ss_set('ss_d10',f3(ssD10)); ss_set('ss_d30',f3(ssD30)); ss_set('ss_d60',f3(ssD60));
  ss_set('ss_cu', f2(ssCu));  ss_set('ss_cc', f2(ssCc));

  /* Gradation check */
  const cuOkG = !isNaN(ssCu)&&ssCu>=4 &&!isNaN(ssCc)&&ssCc>=1&&ssCc<=3;
  const cuOkS = !isNaN(ssCu)&&ssCu>=6 &&!isNaN(ssCc)&&ssCc>=1&&ssCc<=3;
  const gradTxt = (isNaN(ssCu)||isNaN(ssCc)) ? 'N/A — أدخل بيانات كافية'
                : v2CuLabel(ssCu,ssCc,_ssGradData);
  const gradEl = document.getElementById('ss_gradcheck');
  if(gradEl){
    gradEl.textContent = gradTxt;
    gradEl.style.color = gradTxt.includes('Well') ? '#1F6B3A' : '#c62828';
  }

  ss_showStatus('✅ Calculation successful — Simple Sieve Analysis', true);
  _lastCalcMode = 'simple';
  ss_classify();
  ss_renderChart();
  syncReport();
  updateReportTable();
  if(document.getElementById('tab_report')?.classList.contains('active')) updateReportChart();
}

function ss_classify(){
  const p475  = ss_getPass(4.75);
  const p0075 = ss_getPass(0.075);
  const ssD10 = interpolateDn(_ssGradData,10);
  const ssD30 = interpolateDn(_ssGradData,30);
  const ssD60 = interpolateDn(_ssGradData,60);
  const ssCu  = (!isNaN(ssD10)&&ssD10>0)?ssD60/ssD10:NaN;
  const ssCc  = (!isNaN(ssD10)&&ssD10>0&&!isNaN(ssD30)&&!isNaN(ssD60)&&ssD60>0)?(ssD30*ssD30)/(ssD60*ssD10):NaN;
  const ll = parseFloat(document.getElementById('ss_ll')?.value);
  const pl = parseFloat(document.getElementById('ss_pl')?.value);
  const box = document.getElementById('ss_classBox');
  if(!box||isNaN(p0075)){return;}
  const ssIsNP = (document.getElementById('ss_plasticityFlag')?.value||'auto')==='no';

  /* OD ratio display */
  const ssllODv=parseFloat(document.getElementById('ss_ll_od')?.value);
  const ssllNDv=parseFloat(document.getElementById('ss_ll_nd')?.value);
  const ssOdDisp=document.getElementById('ss_od_ratio_display');
  if(ssOdDisp){
    if(!isNaN(ssllODv)&&!isNaN(ssllNDv)&&ssllNDv>0){
      const r=ssllODv/ssllNDv; const org=r<0.75;
      ssOdDisp.innerHTML=`النسبة = LL(OD)/LL(ND)<br><span style="font-size:15px;font-weight:900;color:${org?'#c62828':'#1F6B3A'}">${r.toFixed(2)}</span><br><span style="font-size:10px;color:${org?'#c62828':'#1F6B3A'}">${org?'< 0.75 → Organic ✅':'≥ 0.75 → Inorganic'}</span>`;
    } else {
      ssOdDisp.innerHTML='النسبة = LL(OD)/LL(ND)<br><span style="font-size:13px;font-weight:700;color:#8B4500">—</span><br><span style="font-size:10px">< 0.75 → Organic</span>';
    }
  }

  /* ── Peat (PT) check ── */
  if(document.getElementById('ss_isPeat')?.checked){
    box.innerHTML=`
      <div style="margin-bottom:8px">
        <span style="display:inline-block;background:#3E2723;color:#fff;font-size:20px;font-weight:900;padding:6px 20px;border-radius:8px">PT</span>
        <div style="font-size:12px;font-weight:700;color:#3E2723;margin-top:4px">Peat — مادة عضوية عالية</div>
      </div>
      <div style="background:#efebe9;border-radius:6px;padding:6px 10px;font-size:11px;color:#3E2723">
        Highly organic soil — primarily organic matter, dark in color, organic odor (ASTM D2487 — Highly Organic Soils)
      </div>`;
    return;
  }

  const ssRes = uscsClassify({p200:p0075,p4:p475,ll:ll,pl:pl,isNP:ssIsNP,
    llOD:parseFloat(document.getElementById('ss_ll_od')?.value),llND:parseFloat(document.getElementById('ss_ll_nd')?.value),
    peat:false,Cu:ssCu,Cc:ssCc});
  const sym = ssRes.symbol;
  const fullName = ssRes.name || sym;
  _uscsLast.simple={symbol:sym,name:fullName};

  /* AASHTO */
  const aashto = classifyAASHTO(ss_getPass, ll, pl, ssIsNP);
  const col    = sym.startsWith('G')?'#1F6B3A':(/^(C|M|O)/.test(sym)?'#5B2D8E':'#1A3A6B');
  box.innerHTML=`
    <div style="margin-bottom:8px">
      <span style="display:inline-block;background:${col};color:#fff;font-size:20px;font-weight:900;padding:6px 20px;border-radius:8px">${sym}</span>
      <div style="font-size:12px;font-weight:700;color:${col};margin-top:4px">${fullName}</div>
    </div>
    <div style="background:#fff3e0;border-radius:6px;padding:6px 10px;font-size:12px;color:#8B4500;font-weight:700;margin-bottom:6px">
      AASHTO: ${aashto.symbol} — ${aashto.name} (GI=${aashto.gi})
    </div>
    <div style="background:#e3f2fd;border-radius:6px;padding:6px 10px;font-size:11px;color:#1A3A6B">
      % Gravel: ${isNaN(p475)?'—':(100-p475).toFixed(1)}%&nbsp;&nbsp;
      % Sand: ${(isNaN(p475)||isNaN(p0075))?'—':(p475-p0075).toFixed(1)}%&nbsp;&nbsp;
      % Fines: ${isNaN(p0075)?'—':p0075.toFixed(1)}%
    </div>`;
}

function ss_getPass(mm){
  const pt = (_ssGradFull.length?_ssGradFull:_ssGradData).find(d=>Math.abs(d.mm-mm)<0.0001);
  return pt ? pt.pass : NaN;
}

/* ── Dx Crosshair Shapes + Annotations for Plotly charts ──
   xRange: log10 x-axis domain [max, min] (coarse left = positive, fine = negative)
   Returns {shapes, annotations} ready to spread into layout. */
function _makeDxOverlay(D10, D30, D60, xAxisMin, xAxisMax){
  const DX_DEFS = [
    {val:D10, pct:10, color:'#E65100', label:'D₁₀'},
    {val:D30, pct:30, color:'#1F6B3A', label:'D₃₀'},
    {val:D60, pct:60, color:'#1A3A6B', label:'D₆₀'},
  ];
  const shapes=[], annotations=[];
  DX_DEFS.forEach(({val, pct, color, label})=>{
    if(isNaN(val)||val<=0) return;
    const logX = Math.log10(val);
    const dispVal = val >= 1 ? val.toFixed(3) : val.toFixed(4);

    /* Vertical dashed line at x=val (log scale) */
    shapes.push({
      type:'line', xref:'x', yref:'y',
      x0:val, x1:val, y0:0, y1:pct,
      line:{color, dash:'dash', width:1.5}
    });
    /* Horizontal dashed line from left edge to x=val */
    shapes.push({
      type:'line', xref:'x', yref:'y',
      x0:xAxisMax, x1:val, y0:pct, y1:pct,
      line:{color, dash:'dash', width:1.5}
    });
    /* Dot at intersection */
    annotations.push({
      x:logX, y:pct, xref:'x', yref:'y',
      showarrow:true, arrowhead:4, arrowsize:.8,
      ax:0, ay:-28, arrowcolor:color,
      bgcolor:'#fff', bordercolor:color, borderwidth:1.2, borderpad:3,
      font:{size:9, color, family:'monospace'},
      text:`<b>${label} = ${dispVal} mm</b>`
    });
  });
  return {shapes, annotations};
}




function ss_renderChart(){
  const div = document.getElementById('ss_chart');
  if(!div||!window.Plotly||!_ssGradData.length) return;
  const data = [..._ssGradData].sort((a,b)=>b.mm-a.mm);
  const trace = {
    x:data.map(d=>d.mm), y:data.map(d=>d.pass),
    text:data.map(d=>_ppR(d.pass)+'%'),
    mode:'lines+markers+text', textposition:'top center',
    textfont:{size:9,color:'#4a1a8a'},
    line:{color:'#1F6B3A',width:2.5},
    marker:{size:7,color:'#5B2D8E'},
    name:''
  };
  const refs=[75,50,25,19,9.5,4.75,2,0.425,0.15,0.075];
  const vShapes=refs.map(mm=>({type:'line',xref:'x',yref:'y',x0:mm,x1:mm,y0:0,y1:100,line:{color:'#ddd',dash:'dot',width:1}}));
  const hShapes=[10,30,60,90].map(y=>({type:'line',xref:'x',yref:'y',x0:0.04,x1:150,y0:y,y1:y,line:{color:'#eee',dash:'dot',width:1}}));
  const dxOv = _makeDxOverlay(_ssDx.D10, _ssDx.D30, _ssDx.D60, 150, 0.04);
  const layout={
    margin:{l:55,r:30,t:(window.innerWidth<600?12:45),b:55}, paper_bgcolor:'#fff', plot_bgcolor:'#fafafa',
    title:{text:(window.innerWidth<600?'':'Grain Size Distribution Curve — Simple Sieve Analysis'),font:{size:12,color:'#333'},x:0.5,xanchor:'middle'},
    xaxis:{type:'log',autorange:false,range:[2.18,-1.40],gridcolor:'#eee',zeroline:false,
      tickvals:[75,50,25,19,9.5,4.75,2,0.425,0.15,0.075],
      ticktext:['75','50','25','19','9.5','No.4','No.10','No.40','No.100','No.200'],
      tickangle:-45,tickfont:{size:9},title:{text:'Particle Size (mm)',font:{size:11}}},
    yaxis:{range:[-5,110],gridcolor:'#eee',zeroline:true,tickfont:{size:10},
      title:{text:'% Passing',font:{size:11}}},
    shapes:[...vShapes,...hShapes,...dxOv.shapes],
    annotations:[...dxOv.annotations],
    showlegend:false
  };
  Plotly.react(div,[trace],layout,{responsive:true,displayModeBar:(window.innerWidth>=600),modeBarButtonsToRemove:['lasso2d','select2d']});
}


/* ── Add / Delete custom sieves in Simple Sieve tab ── */
let _ssCustomSieves = []; // {mm, lbl, rowId}

function ss_showAddSieve(){
  const p = document.getElementById('ss_add_panel');
  if(p) p.style.display = p.style.display==='none' ? 'block' : 'none';
}

function ss_addSieve(){
  const sel = document.getElementById('ss_add_select');
  if(!sel||!sel.value) return;
  const [mmStr, lbl, key] = sel.value.split('|');
  const mm = parseFloat(mmStr);
  if(_ssCustomSieves.find(s=>Math.abs(s.mm-mm)<0.001)){
    alert('هذا المنخل مضاف مسبقاً');return;
  }
  const rowId  = 'ss_cust_row_'+key;
  const inputId= 'ss_cust_inp_'+key;
  const crId   = 'ss_cust_cr_'+key;
  const prId   = 'ss_cust_pr_'+key;
  const ppId   = 'ss_cust_pp_'+key;

  /* Insert row in correct position (sorted descending by mm) inside tbody */
  const tbody = document.getElementById('ss_tbody');
  if(!tbody) return;
  const newRow = document.createElement('tr');
  newRow.id = rowId;
  newRow.style.background='#fffde7';
  newRow.innerHTML = `<td><b>${lbl}</b> <span style="font-size:9px;color:#8B4500">(مضاف)</span></td>`+
    `<td>${mm}</td>`+
    `<td class="td-input"><input type="number" id="${inputId}" value="0" onchange="ss_calculate()"></td>`+
    `<td id="${prId}">—</td>`+
    `<td id="${ppId}" class="td-pass">—</td>`;

  /* Find position — insert before the first row whose mm < this mm */
  const rows = Array.from(tbody.querySelectorAll('tr[id^="ss_cust_row"], tr:not([id])'));
  /* get all regular rows with data-mm or just iterate */
  let inserted = false;
  const allRows = Array.from(tbody.rows);
  for(let i=0; i<allRows.length; i++){
    const tdMm = allRows[i].cells[1];
    if(!tdMm) continue;
    const rowMm = parseFloat(tdMm.textContent);
    if(!isNaN(rowMm) && rowMm < mm){
      tbody.insertBefore(newRow, allRows[i]);
      inserted=true; break;
    }
  }
  if(!inserted) tbody.insertBefore(newRow, tbody.rows[tbody.rows.length-2]); // before pan row

  _ssCustomSieves.push({mm, lbl, rowId, inputId, crId, prId, ppId, key});

  /* Add to delete dropdown */
  const delSel = document.getElementById('ss_del_select');
  if(delSel){
    const opt = document.createElement('option');
    opt.value = key;
    opt.textContent = lbl+' — '+mm+' mm';
    delSel.appendChild(opt);
  }

  /* Add to SS_SIEVES array for calculation */
  SS_SIEVES.push({id:inputId, cr:crId, pr:prId, pp:ppId, mm});
  SS_SIEVES.sort((a,b)=>b.mm-a.mm);
  sel.value='';
  ss_calculate();
}

function ss_delSieve(){
  const sel = document.getElementById('ss_del_select');
  if(!sel||!sel.value) return;
  const key = sel.value;
  const idx = _ssCustomSieves.findIndex(s=>s.key===key);
  if(idx===-1) return;
  const s = _ssCustomSieves[idx];
  /* Remove row */
  const row = document.getElementById(s.rowId);
  if(row) row.remove();
  /* Remove from SS_SIEVES */
  const si = SS_SIEVES.findIndex(x=>x.id===s.inputId);
  if(si!==-1) SS_SIEVES.splice(si,1);
  /* Remove from custom list */
  _ssCustomSieves.splice(idx,1);
  /* Remove from delete dropdown */
  const opt = sel.querySelector(`option[value="${key}"]`);
  if(opt) opt.remove();
  sel.value='';
  ss_calculate();
}
function ss_reset(){
  ['ss_total','ss_washed','ss_pan','ss_ll','ss_pl','ss_ll_od','ss_ll_nd'].forEach(id=>{
    const el=document.getElementById(id);if(el)el.value='';
  });
  SS_SIEVES.forEach(s=>{
    const inp=document.getElementById(s.id);if(inp)inp.value='0';
    [s.pr,s.pp].forEach(id=>ss_set(id,'—'));
  });
  const _spf=document.getElementById('ss_plasticityFlag'); if(_spf) _spf.value='auto';
  _resetClassExtras('ss_');
  ss_set('ss_pan_mass','—'); ss_set('ss_pan_note',''); ss_set('ss_pret_pan','—'); ss_set('ss_pp_pan','—');
  ss_set('ss_d10','—'); ss_set('ss_d30','—'); ss_set('ss_d60','—');
  ss_set('ss_cu','—');  ss_set('ss_cc','—');  ss_set('ss_gradcheck','—');
  const gradEl=document.getElementById('ss_gradcheck');if(gradEl)gradEl.style.color='';
  const box=document.getElementById('ss_classBox');
  if(box) box.innerHTML='<div style="color:#aaa;font-size:13px">أدخل البيانات واضغط احسب</div>';
  const st=document.getElementById('ss_status');if(st)st.style.display='none';
  const checkBar=document.getElementById('ss_check_bar');if(checkBar)checkBar.style.display='none';
  /* Reset custom sieves */
  _ssCustomSieves.forEach(s=>{const r=document.getElementById(s.rowId);if(r)r.remove();});
  _ssCustomSieves=[];
  SS_SIEVES.length=0;
  /* Re-init SS_SIEVES to defaults */
  const _defaultSieves=[
    {id:'ss_r75',cr:'ss_cr75',pr:'ss_pret75',pp:'ss_pp75',mm:75},
    {id:'ss_r63',cr:'ss_cr63',pr:'ss_pret63',pp:'ss_pp63',mm:63},
    {id:'ss_r50',cr:'ss_cr50',pr:'ss_pret50',pp:'ss_pp50',mm:50},
    {id:'ss_r375',cr:'ss_cr375',pr:'ss_pret375',pp:'ss_pp375',mm:37.5},
    {id:'ss_r25',cr:'ss_cr25',pr:'ss_pret25',pp:'ss_pp25',mm:25},
    {id:'ss_r19',cr:'ss_cr19',pr:'ss_pret19',pp:'ss_pp19',mm:19},
    {id:'ss_r95',cr:'ss_cr95',pr:'ss_pret95',pp:'ss_pp95',mm:9.5},
    {id:'ss_r475',cr:'ss_cr475',pr:'ss_pret475',pp:'ss_pp475',mm:4.75},
    {id:'ss_r2',cr:'ss_cr2',pr:'ss_pret2',pp:'ss_pp2',mm:2},
    {id:'ss_r0425',cr:'ss_cr0425',pr:'ss_pret0425',pp:'ss_pp0425',mm:0.425},
    {id:'ss_r015',cr:'ss_cr015',pr:'ss_pret015',pp:'ss_pp015',mm:0.15},
    {id:'ss_r0075',cr:'ss_cr0075',pr:'ss_pret0075',pp:'ss_pp0075',mm:0.075},
  ];
  _defaultSieves.forEach(s=>SS_SIEVES.push(s));
  const delSel=document.getElementById('ss_del_select');
  if(delSel){while(delSel.options.length>1)delSel.remove(1);}
  _ssGradData=[];_ssGradFull=[];
  if(_lastCalcMode==='simple'){ _lastCalcMode=null; _resetReportPanel(); }
  const div=document.getElementById('ss_chart');
  if(div){
    if(window.Plotly)try{Plotly.purge(div);}catch(e){}
    div.innerHTML='<div style="text-align:center;color:#888;padding:60px 20px;font-size:13px">أدخل البيانات واضغط احسب</div>';
  }
}

/* ═══ Init ═══ */
window.onload=()=>{
  switchMainTab('project');
  /* Defer calculate until after Plotly has a chance to load */
  setTimeout(()=>{ calculate(); }, 200);
};
