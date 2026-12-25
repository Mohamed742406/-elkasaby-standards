
/* ═══════════════════════════════════════════
   HEADER CONTROLS — Dark Mode | Lock | Export
   ═══════════════════════════════════════════ */

/* ── Dark Mode ── */
let _darkMode = localStorage.getItem('darkMode') === '1';
function applyDark(){
  document.body.classList.toggle('dark-mode', _darkMode);
  const btn   = document.getElementById('btn-dark');
  const ico   = document.getElementById('dark-icon');
  const lbl   = document.getElementById('dark-label');
  if(ico) ico.textContent = _darkMode ? '☀️' : '🌙';
  if(lbl) lbl.textContent = _darkMode ? 'وضع نهاري' : 'وضع ليلي';
  if(btn) btn.style.background = _darkMode ? 'rgba(249,168,37,.45)' : 'rgba(255,255,255,.15)';
}
function toggleDarkMode(){
  _darkMode = !_darkMode;
  localStorage.setItem('darkMode', _darkMode ? '1' : '0');
  applyDark();
}
document.addEventListener('DOMContentLoaded', applyDark);
applyDark();

/* ── Lock Results ── */
let _locked = false;
function toggleLock(){
  _locked = !_locked;
  const overlay = document.getElementById('lock-overlay');
  const banner  = document.getElementById('lock-banner');
  const btn     = document.getElementById('btn-lock');
  const ico     = document.getElementById('lock-icon');
  const lbl     = document.getElementById('lock-label');
  if(_locked){
    overlay.style.display = 'block';
    banner.style.display = 'block';
    if(btn) btn.style.background = 'rgba(198,40,40,.6)';
    if(ico) ico.textContent = '🔓';
    if(lbl) lbl.textContent = 'فتح القفل';
    document.querySelectorAll('input,select,textarea,button').forEach(el=>{
      if(el.closest('#lock-banner')||el.id==='btn-lock'||el.id==='btn-dark'||el.id==='btn-top') return;
      el._wasDisabled = el.disabled;
      el.disabled = true;
    });
    document.querySelectorAll('.card').forEach(c=>{c.style.opacity='.88';c.style.pointerEvents='none';});
  } else {
    overlay.style.display = 'none';
    banner.style.display = 'none';
    if(btn) btn.style.background = 'rgba(255,255,255,.15)';
    if(ico) ico.textContent = '🔒';
    if(lbl) lbl.textContent = 'قفل النتائج';
    document.querySelectorAll('input,select,textarea,button').forEach(el=>{
      if(el.closest('#lock-banner')||el.id==='btn-lock'||el.id==='btn-dark'||el.id==='btn-top') return;
      el.disabled = el._wasDisabled || false;
    });
    document.querySelectorAll('.card').forEach(c=>{c.style.opacity='';c.style.pointerEvents='';});
  }
}

/* ══════════════════════════════════════════════════════
   EXPORT TEMPLATE SYSTEM
   ══════════════════════════════════════════════════════ */
let _exportTemplate = 1;  // 1=Official, 2=Summary, 3=Compare
let _exportFormat   = 'xlsx';

function openExportModal(){
  document.getElementById('exportModal').classList.add('open');
  document.getElementById('exp-progress').classList.remove('show');
  document.getElementById('exp-go-btn').disabled = false;
}
function closeExportModal(){
  document.getElementById('exportModal').classList.remove('open');
}
function selectTemplate(n){
  _exportTemplate = n;
  [1,2,3].forEach(i => document.getElementById('tpl_'+i).classList.toggle('selected', i===n));
}
function selectFormat(f){
  _exportFormat = f;
  ['xlsx','pdf','docx','print'].forEach(k => document.getElementById('fmt_'+k).classList.toggle('selected', k===f));
}

function _setProgress(pct, label){
  const fill = document.getElementById('prog-fill');
  const lbl  = document.getElementById('prog-label');
  document.getElementById('exp-progress').classList.add('show');
  if(fill) fill.style.width = pct + '%';
  if(lbl)  lbl.textContent = label;
}

function _expToast(msg, bg){
  const t = document.createElement('div');
  t.textContent = msg;
  t.style.cssText = 'position:fixed;top:70px;left:50%;transform:translateX(-50%);background:'+(bg||'#1F6B3A')+';color:#fff;padding:10px 26px;border-radius:24px;font-size:13px;font-weight:700;z-index:99999;box-shadow:0 4px 16px rgba(0,0,0,.3)';
  document.body.appendChild(t);
  setTimeout(()=>{t.style.transition='opacity .5s';t.style.opacity='0';setTimeout(()=>t.remove(),600);}, 4000);
}

/* ── Central router ── */
function runExport(){
  const btn = document.getElementById('exp-go-btn');
  btn.disabled = true;
  _setProgress(10, 'جاري تجهيز البيانات...');

  if(_exportFormat === 'print'){
    closeExportModal();
    setTimeout(()=> window.print(), 300);
    return;
  }
  if(_exportFormat === 'pdf'){
    _exportAsPDF();
    return;
  }
  if(_exportFormat === 'docx'){
    _exportAsDocx();
    return;
  }
  /* default: xlsx */
  exportToExcel(_exportTemplate);
}

/* ══════════════════════════════════
   PDF EXPORT — uses html2canvas + jsPDF
   ══════════════════════════════════ */
function _exportAsPDF(){
  _setProgress(20, 'جاري تحضير PDF...');

  function _loadScript(src, cb){
    if(document.querySelector('script[src="'+src+'"]')||/html2canvas|jspdf|docx/.test(src)){ cb(); return; }
    const s = document.createElement('script'); s.src = src;
    s.onload = cb; s.onerror = ()=>{ _expToast('❌ فشل تحميل مكتبة PDF','#c0392b'); };
    document.head.appendChild(s);
  }

  _loadScript('https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js', ()=>{
    _loadScript('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js', ()=>{
      _setProgress(40, 'جاري بناء التقرير...');
      const mode = _getExportMode();
      const p    = _getProjectInfo ? _getProjectInfo() : {};
      const today= new Date().toLocaleDateString('en-GB').replace(/\//g,'-');
      const sNo  = (p.sampleNo||'Sample').replace(/[^\w\u0600-\u06FF_-]/g,'_');

      /* ── Build a hidden off-screen container with full report HTML ── */
      openInlineReport(mode);   // fills irm_a4 content

      /* Clone irm_a4 into a positioned-offscreen div so html2canvas can render it */
      setTimeout(async ()=>{
        /* Style 4 (lab sheet): render the chart to a PNG first — a cloned
           Plotly SVG does not survive html2canvas and would come out blank. */
        let _r4Chart=null;
        if(typeof _reportStyle!=='undefined' && _reportStyle===4 && window.Plotly){
          const cd0=document.getElementById('irm_chartDiv');
          if(cd0 && cd0.querySelector('.plotly')){
            const hmm=parseFloat(cd0.style.height)||108;   /* chart box height in mm */
            const wpx=699, hpx=Math.round(wpx*hmm/185);     /* 185 mm printed width at 96 dpi */
            try{ _r4Chart=await Plotly.toImage(cd0,{format:'png',width:wpx,height:hpx,scale:3}); }catch(e){ _r4Chart=null; }
          }
        }
        const src = document.getElementById('irm_a4');
        if(!src || !src.innerHTML.trim()){
          _expToast('❌ التقرير فارغ — احسب البيانات أولاً','#e74c3c'); return;
        }

        /* Create off-screen wrapper */
        const wrapper = document.createElement('div');
        wrapper.style.cssText = [
          'position:fixed','top:0','left:-9999px',
          'width:794px','background:#fff','z-index:-1',
          'font-family:Segoe UI,Tahoma,Arial,sans-serif',
          'font-size:8pt','color:#111','line-height:1.3',
          'padding:10mm 12mm','box-sizing:border-box'
        ].join(';');
        wrapper.innerHTML = src.innerHTML;
        wrapper.querySelectorAll('.r4-narrow').forEach(el=>el.classList.remove('r4-narrow'));
        if(_r4Chart){
          const cd=wrapper.querySelector('#irm_chartDiv');
          if(cd){
            const im=document.createElement('img');
            im.src=_r4Chart;
            im.style.cssText='width:100%;height:auto;display:block';
            cd.replaceWith(im);
          }
        }
        document.body.appendChild(wrapper);
        if(typeof _reportStyle!=='undefined' && _reportStyle===4){
          /* the lab sheet is laid out for a fixed A4 content width — do not rescale it */
          wrapper.style.width='790px';
          wrapper.style.minHeight='1117px';
        } else {
          (function(){let lo=480,hi=1100;for(let i=0;i<14;i++){const w=(lo+hi)/2;wrapper.style.width=w+'px';const r=wrapper.offsetHeight/w;if(r>1.4142)lo=w;else hi=w;}wrapper.style.width=Math.round(hi)+'px';wrapper.style.minHeight=Math.round(hi*1.4142)+'px';})();
        }

        _setProgress(60, 'جاري تحويل إلى صورة...');

        html2canvas(wrapper, {
          scale: 2,
          useCORS: true,
          backgroundColor: '#ffffff',
          width: wrapper.offsetWidth,
          windowWidth: wrapper.offsetWidth,
          logging: false
        }).then(canvas => {
          document.body.removeChild(wrapper);
          /* close inline report modal */
          const rm = document.getElementById('inlineReportModal');
          if(rm) rm.style.display = 'none';

          _setProgress(80, 'جاري إنشاء ملف PDF...');
          const {jsPDF} = window.jspdf;
          const pdf  = new jsPDF({orientation:'portrait', unit:'mm', format:'a4'});
          const imgW = 210;
          let imgH = canvas.height * imgW / canvas.width; if(Math.abs(imgH-297)<2) imgH=297;
          const pageH = 297;
          let yOffset = 0;

          while(yOffset < imgH){
            if(yOffset > 0) pdf.addPage();
            /* draw the full image shifted up by yOffset */
            pdf.addImage(canvas.toDataURL('image/jpeg', 0.95), 'JPEG', 0, -yOffset, imgW, imgH);
            yOffset += pageH;
          }

          pdf.save('Sieve_Report_'+sNo+'_'+today+'.pdf');
          _setProgress(100, '✅ تم تصدير PDF');
          setTimeout(()=>closeExportModal(), 1200);
          _expToast('✅ تم تصدير PDF بنجاح');
        }).catch(e=>{
          document.body.removeChild(wrapper);
          console.error('PDF error:', e);
          _expToast('❌ خطأ في PDF: '+e.message, '#c0392b');
        });
      }, 800);  // wait for openInlineReport to finish rendering
    });
  });
}

/* ══════════════════════════════════
   WORD (DOCX) EXPORT — uses docx.js
   ══════════════════════════════════ */
function _exportAsDocx(){
  _setProgress(20, 'جاري تحضير Word...');
  function _loadScript(src, cb){
    if(document.querySelector('script[src="'+src+'"]')||/html2canvas|jspdf|docx/.test(src)){ cb(); return; }
    const s = document.createElement('script'); s.src = src;
    s.onload = cb; s.onerror = ()=>{ _expToast('❌ فشل تحميل مكتبة Word','#c0392b'); };
    document.head.appendChild(s);
  }
  _loadScript('https://cdn.jsdelivr.net/npm/docx@8.5.0/build/index.umd.js', ()=>{
    _setProgress(40, 'جاري بناء المستند...');
    const mode = _getExportMode();
    const p    = _getProjectInfo ? _getProjectInfo() : {};
    const ab   = _getAtterberg ? _getAtterberg(mode) : {ll:'—',pl:'—',pi:'—'};
    const today= new Date().toLocaleDateString('en-GB');
    const {Document, Paragraph, TextRun, Table, TableRow, TableCell, WidthType,
           AlignmentType, HeadingLevel, BorderStyle, ShadingType, Packer} = docx;

    /* ── Helper: styled paragraph ── */
    const P = (text, opts={}) => new Paragraph({
      children:[new TextRun({text:String(text), bold:opts.bold||false, size:opts.size||22,
        color:opts.color||'000000', font:'Calibri'})],
      alignment: opts.align || AlignmentType.LEFT,
      spacing:{after: opts.after||120}
    });

    /* ── Helper: table row ── */
    const TR = (cells, bg) => new TableRow({ children: cells.map((c,i)=> new TableCell({
      children:[new Paragraph({children:[new TextRun({text:String(c||'—'),bold:i===0,size:20,font:'Calibri'})],
        alignment:AlignmentType.CENTER})],
      shading: bg ? {type:ShadingType.CLEAR,fill:bg} : undefined,
      width:{size:16,type:WidthType.PERCENTAGE}
    }))});

    /* ── Collect sieve data ── */
    const sieveRows = _collectSieveRows(mode);
    const cls       = _collectClassification(mode);

    const children = [
      /* Title */
      P('SOIL PARTICLE-SIZE DISTRIBUTION — ASTM D6913', {bold:true, size:28, align:AlignmentType.CENTER, color:'4a1a8a', after:200}),
      P('Test Report — '+today, {size:20, align:AlignmentType.CENTER, color:'666666', after:300}),

      /* Project Info */
      P('1 — PROJECT INFORMATION', {bold:true, size:24, color:'FFFFFF', after:160}),
      new Table({ width:{size:100,type:WidthType.PERCENTAGE}, rows:[
        TR(['Client / العميل', p.client, 'Sample No.', p.sampleNo], 'EDE7F6'),
        TR(['Project / المشروع', p.project, 'Test Date', p.testDate], 'F3E5FF'),
        TR(['Location / الموقع', p.location, 'Technician', p.tech], 'EDE7F6'),
        TR(['Method', p.method||'ASTM D6913-17', 'Standard', 'ASTM D6913-17'], 'F3E5FF'),
      ]}),
      P(''),

      /* Atterberg */
      P('2 — ATTERBERG LIMITS (ASTM D4318)', {bold:true, size:22, color:'4a1a8a', after:120}),
      new Table({ width:{size:100,type:WidthType.PERCENTAGE}, rows:[
        TR(['LL (%)', ab.ll, 'PL (%)', ab.pl, 'PI (%)', ab.pi], 'FFF9C4'),
      ]}),
      P(''),

      /* Sieve table */
      P('3 — SIEVE ANALYSIS DATA', {bold:true, size:22, color:'4a1a8a', after:120}),
      new Table({ width:{size:100,type:WidthType.PERCENTAGE}, rows:[
        TR(['Sieve', 'Size (mm)', 'Cum. Ret. (g)', '% Passing'], 'D1C4E9'),
        ...sieveRows.map((r,i) => TR(r, i%2===0?'F5F5F5':null))
      ]}),
      P(''),

      /* Classification */
      P('4 — SOIL CLASSIFICATION', {bold:true, size:22, color:'4a1a8a', after:120}),
      new Table({ width:{size:100,type:WidthType.PERCENTAGE}, rows:[
        TR(['System','Symbol','Group Name','Application'], 'D1C4E9'),
        TR(['USCS (ASTM D2487)', cls.uscsSymbol, cls.uscsName, cls.uscsUse], 'EDE7F6'),
        TR(['AASHTO (M 145)', cls.aashtoSymbol+(cls.aashtoGI!=='—'?' ('+cls.aashtoGI+')':''), cls.aashtoName, cls.aashtoUse], 'FFF3E0'),
      ]}),
      P(''),

      /* Signatures — only for template 1 */
      ...(_exportTemplate===1 ? [
        P('5 — AUTHORIZATION', {bold:true, size:22, color:'4a1a8a', after:120}),
        new Table({ width:{size:100,type:WidthType.PERCENTAGE}, rows:[
          TR(['Quality Manager','Technical Manager','Independent Reviewer'], 'E8F5E9'),
          TR(['Name: ___________','Name: ___________','Name: ___________']),
          TR(['Signature: _______','Signature: _______','Signature: _______']),
          TR(['Date: ___________','Date: ___________','Date: ___________']),
        ]}),
      ] : []),
    ];

    _setProgress(80, 'جاري حفظ الملف...');
    const doc = new Document({ sections:[{children}] });
    Packer.toBlob(doc).then(blob=>{
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const sNo = (p.sampleNo||'Sample').replace(/[^\w\u0600-\u06FF_-]/g,'_');
      const dt  = today.replace(/\//g,'-');
      a.href=url; a.download='Sieve_Report_'+sNo+'_'+dt+'.docx';
      document.body.appendChild(a); a.click();
      setTimeout(()=>{ URL.revokeObjectURL(url); a.remove(); }, 1000);
      _setProgress(100, '✅ تم تصدير Word');
      setTimeout(()=>closeExportModal(), 1200);
      _expToast('✅ تم تصدير Word بنجاح');
    }).catch(e=>{ console.error(e); _expToast('❌ خطأ في Word','#c0392b'); });
  });
}

/* ══════════════════════════════════
   SHARED HELPERS
   ══════════════════════════════════ */
function _getExportMode(){
  if(_lastCalcMode) return _lastCalcMode;
  if(document.getElementById('tab_simp')?.classList.contains('active'))   return 'simple';
  if(document.getElementById('tab_single')?.classList.contains('active')) return 'single';
  if(document.getElementById('tab_test')?.classList.contains('active'))   return 'double';
  if(document.getElementById('ss_total')?.value)  return 'simple';
  if(document.getElementById('s1_cpmm')?.value)   return 'single';
  return 'double';
}

function _collectSieveRows(mode){
  const rows = [];
  if(mode === 'simple'){
    const LBL={75:'3"',63:'2½"',50:'2"',37.5:'1½"',25:'1"',19:'¾"',9.5:'⅜"',4.75:'No.4',2:'No.10',0.425:'No.40',0.15:'No.100',0.075:'No.200'};
    (typeof SS_SIEVES !== 'undefined' ? SS_SIEVES : []).forEach(s=>{
      if(_trimOn('chkTrim_ss') && s.mm>_ssTopMm()) return;
      const pp = (document.getElementById(s.pp)?.textContent||'').trim();
      const raw= parseFloat(document.getElementById(s.id)?.value);
      const cr = (!isNaN(raw)&&raw>0) ? raw.toFixed(1) : '';
      if(pp||cr) rows.push([LBL[s.mm]||String(s.mm), s.mm, cr||'—', pp||'—']);
    });
    const _ssPanV = parseFloat(document.getElementById('ss_pan')?.value);
    const _ssTotV = parseFloat(document.getElementById('ss_total')?.value);
    if(!isNaN(_ssPanV) && _ssPanV > 0 && !isNaN(_ssTotV) && _ssTotV > 0){
      rows.push(['Pan', '-', _ssPanV.toFixed(1)+' g', Math.max(0, 100 - (_ssPanV/_ssTotV)*100).toFixed(1)+'%']);
    }
  } else {
    const srcId = mode==='single' ? 's1_summaryBody' : 'summaryBody';
    (document.getElementById(srcId)||{querySelectorAll:()=>[]}).querySelectorAll('tr').forEach(tr=>{
      const tds = tr.querySelectorAll('td');
      if(tds.length>=4) rows.push([tds[0].innerText.trim(), tds[1].innerText.trim(), tds[2].innerText.trim(), tds[3].innerText.trim()]);
    });
  }
  return rows;
}

function _collectClassification(mode){
  let uscsSymbol='—', uscsName='—', uscsUse='—', aashtoSymbol='—', aashtoName='—', aashtoGI='—', aashtoUse='—';
  if(mode==='simple'){
    const cb = document.getElementById('ss_classBox');
    if(cb){
      const spanEl = cb.querySelector('span[style*="background"]');
      if(spanEl) uscsSymbol = spanEl.textContent.trim();
      cb.querySelectorAll('div').forEach(d=>{
        const t = d.textContent.trim();
        if(t.startsWith('AASHTO:')){
          const m = t.match(/AASHTO:\s*([^\s—–]+(?:\s*[-–]\s*\w+)?)\s*[—–-]+\s*(.+?)\s*\(GI\s*=\s*([\d.]+)\)/);
          if(m){ aashtoSymbol=m[1].trim(); aashtoName=m[2].trim(); aashtoGI='GI = '+m[3]; }
          else { const raw=t.replace('AASHTO:','').trim(); const pts=raw.split(/[—–]/); if(pts[0])aashtoSymbol=pts[0].trim(); if(pts[1])aashtoName=pts[1].replace(/\(GI=.*\)/,'').trim(); }
        } else if(uscsName==='—' && uscsSymbol!=='—' && t.includes(uscsSymbol) && t.length>uscsSymbol.length+2){ uscsName=t; }
      });
      if(uscsName==='—'){ const nd=cb.querySelector('div[style*="font-weight"]'); if(nd) uscsName=nd.textContent.trim(); }
    }
  } else {
    const tbodyId = mode==='double' ? 'classTableBody' : 's1_classTableBody';
    const tbody = document.getElementById(tbodyId);
    if(tbody){ tbody.querySelectorAll('tr').forEach(tr=>{
      const tds = tr.querySelectorAll('td'); if(tds.length<3) return;
      const sys = tds[0].textContent.trim();
      const symSpan = tds[1].querySelector('span');
      const sym = symSpan ? symSpan.textContent.trim() : tds[1].textContent.trim().split('\n')[0].trim();
      const name = tds[2].textContent.trim();
      const use  = tds[4] ? tds[4].textContent.trim() : '—';
      if(sys.includes('USCS')){ uscsSymbol=sym; uscsName=name; uscsUse=use; }
      else if(sys.includes('AASHTO')){
        aashtoSymbol=sym;
        const spans=tds[1].querySelectorAll('span');
        aashtoGI = spans.length>1 ? spans[1].textContent.trim() : '—';
        aashtoName=name; aashtoUse=use;
      }
    });}
    const abEl = document.getElementById(mode==='double'?'aashtoResultBox':'s1_aashtoResultBox');
    if(abEl && aashtoSymbol==='—'){
      const ba=abEl.querySelector('.class-badge'); const nm=abEl.querySelector('.class-name');
      if(ba) aashtoSymbol=ba.textContent.trim(); if(nm) aashtoName=nm.textContent.trim();
    }
  }
  { const _f=_uscsPendingFix(uscsSymbol,uscsName); uscsSymbol=_f.sym; uscsName=_f.name; }
  return {uscsSymbol, uscsName, uscsUse, aashtoSymbol, aashtoName, aashtoGI, aashtoUse};
}

/* ══════════════════════════════════
   TEMPLATE 3 — COMPARE (Excel only)
   Exports all 3 modes side by side
   ══════════════════════════════════ */
function _exportCompareExcel(wb){
  const ws = wb.addWorksheet('Comparison', {views:[{showGridLines:false}]});
  ws.columns=[{width:28},{width:18},{width:18},{width:18}];
  const font=(bold,sz,color='000000')=>({name:'Calibri',bold,size:sz,color:{argb:'FF'+color}});
  const fill=hex=>({type:'pattern',pattern:'solid',fgColor:{argb:'FF'+hex}});
  const bdr=()=>({top:{style:'thin'},left:{style:'thin'},bottom:{style:'thin'},right:{style:'thin'}});
  const aln=(h,v)=>({horizontal:h,vertical:v||'middle',wrapText:true});

  let R=1;
  const modes = ['double','single','simple'];
  const labels= ['Double Sep. (2-Sep)','Single Sep. (1-Sep)','Simple Sieve'];

  /* Title */
  ws.mergeCells(R,1,R,4);
  const th=ws.getRow(R).getCell(1);
  th.value='SIEVE ANALYSIS — COMPARISON REPORT';
  th.font=font(true,16,'FFFFFF'); th.fill=fill('4a1a8a');
  th.alignment=aln('center'); th.border=bdr(); ws.getRow(R).height=32; R++;

  /* Date */
  ws.mergeCells(R,1,R,4);
  const td2=ws.getRow(R).getCell(1);
  td2.value='Report Date: '+new Date().toLocaleDateString('en-GB');
  td2.font=font(false,11,'FFFFFF'); td2.fill=fill('7b3db5');
  td2.alignment=aln('center'); td2.border=bdr(); ws.getRow(R).height=20; R++;
  R++; // blank

  /* Header row */
  const hrow=ws.getRow(R); hrow.height=24;
  ['Parameter / البيان',...labels].forEach((lbl,i)=>{
    const c=hrow.getCell(i+1); c.value=lbl;
    c.font=font(true,11,'FFFFFF'); c.fill=fill('5B2D8E');
    c.alignment=aln('center'); c.border=bdr();
  }); R++;

  /* Collect data for each mode */
  const getData = m => {
    const p  = _getProjectInfo ? _getProjectInfo() : {};
    const ab = _getAtterberg  ? _getAtterberg(m)  : {ll:'—',pl:'—',pi:'—'};
    const cl = _collectClassification(m);
    const dIds = m==='double'?['d10_val','d30_val','d60_val','cu_val','cc_val']:
                 m==='single'?['s1_d10_val','s1_d30_val','s1_d60_val','s1_cu_val','s1_cc_val']:
                 ['ss_d10','ss_d30','ss_d60','ss_cu','ss_cc'];
    const gt2 = id=>(document.getElementById(id)?.textContent||'').trim()||'—';
    const GFn = m==='double'?getCombinedPassing:m==='single'?s1_getCombinedPassing:ss_getPass;
    const p475=GFn(4.75), p075=GFn(0.075);
    return {
      ll:ab.ll, pl:ab.pl, pi:ab.pi,
      d10:gt2(dIds[0]), d30:gt2(dIds[1]), d60:gt2(dIds[2]), cu:gt2(dIds[3]), cc:gt2(dIds[4]),
      gravel:(!isNaN(p475)&&!isNaN(p075))?(100-p475).toFixed(1)+'%':'—',
      sand:(!isNaN(p475)&&!isNaN(p075))?(p475-p075).toFixed(1)+'%':'—',
      fines:!isNaN(p075)?p075.toFixed(1)+'%':'—',
      uscs:cl.uscsSymbol, uscsName:cl.uscsName,
      aashto:cl.aashtoSymbol, aashtoName:cl.aashtoName,
    };
  };
  const data = modes.map(getData);

  const params = [
    ['── ATTERBERG LIMITS ──', null],
    ['Liquid Limit — LL (%)', d=>d.ll],
    ['Plastic Limit — PL (%)', d=>d.pl],
    ['Plasticity Index — PI (%)', d=>d.pi],
    ['── GRADATION COEFFICIENTS ──', null],
    ['D₁₀ (mm)', d=>d.d10],
    ['D₃₀ (mm)', d=>d.d30],
    ['D₆₀ (mm)', d=>d.d60],
    ['Cᵤ (Uniformity)', d=>d.cu],
    ['Cc (Curvature)', d=>d.cc],
    ['── PARTICLE SIZE FRACTIONS ──', null],
    ['% Gravel (>4.75 mm)', d=>d.gravel],
    ['% Sand (4.75–0.075 mm)', d=>d.sand],
    ['% Fines (<0.075 mm)', d=>d.fines],
    ['── SOIL CLASSIFICATION ──', null],
    ['USCS Symbol', d=>d.uscs],
    ['USCS Group Name', d=>d.uscsName],
    ['AASHTO Symbol', d=>d.aashto],
    ['AASHTO Group Name', d=>d.aashtoName],
  ];

  params.forEach(([lbl, fn], idx)=>{
    const row=ws.getRow(R); row.height=20;
    const isHdr = fn===null;
    const bgHdr='D4C5F9'; const bgEven='F5F5F5'; const bgOdd='FFFFFF';
    const bg = isHdr ? bgHdr : idx%2===0 ? bgEven : bgOdd;
    const c1=row.getCell(1); c1.value=lbl;
    c1.font=font(isHdr,isHdr?10:10,'000000'); c1.fill=fill(bg);
    c1.alignment=aln('right'); c1.border=bdr();
    data.forEach((d,i)=>{
      const cv=row.getCell(i+2);
      cv.value = isHdr ? '' : (fn(d)||'—');
      cv.font=font(!isHdr&&fn(d)&&fn(d)!=='—',11,isHdr?'000000':'1A3A6B');
      cv.fill=fill(bg); cv.alignment=aln('center'); cv.border=bdr();
    });
    row.commit(); R++;
  });
  return ws;
}

/* ── Export to Excel (ExcelJS - Full Styling) ── */
function exportToExcel(template){
  const tpl = template || _exportTemplate || 1;

  function _toast(msg,bg){
    const t=document.createElement('div');t.textContent=msg;
    t.style.cssText='position:fixed;top:70px;left:50%;transform:translateX(-50%);background:'+(bg||'#1F6B3A')+';color:#fff;padding:10px 26px;border-radius:24px;font-size:13px;font-weight:700;z-index:99999;box-shadow:0 4px 16px rgba(0,0,0,.3)';
    document.body.appendChild(t);setTimeout(()=>{t.style.transition='opacity .5s';t.style.opacity='0';setTimeout(()=>t.remove(),600);},4000);
  }

  if(typeof ExcelJS==='undefined'){
    _toast('⏳ جاري تحميل المكتبة... / Loading library...','#1F4E79');
    const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/exceljs@4.4.0/dist/exceljs.min.js';
    s.onload=()=>exportToExcel(tpl);s.onerror=()=>_toast('❌ فشل تحميل المكتبة','#c0392b');
    document.head.appendChild(s);return;
  }

  _setProgress(30, 'جاري بناء ملف Excel...');

  /* ══ COLLECT DATA ══ */
  function _getActiveMode(){
    if(_lastCalcMode) return _lastCalcMode;
    if(document.getElementById('tab_simp')?.classList.contains('active'))   return 'simple';
    if(document.getElementById('tab_single')?.classList.contains('active')) return 'single';
    if(document.getElementById('tab_test')?.classList.contains('active'))   return 'double';
    if(document.getElementById('ss_total')?.value)   return 'simple';
    if(document.getElementById('s1_cpmm')?.value)    return 'single';
    if(document.getElementById('cp1mm')?.value)      return 'double';
    return 'double';
  }
  const mode=_getActiveMode();
  const p=_getProjectInfo?_getProjectInfo():{};
  const today=new Date().toLocaleDateString('en-GB');
  const gv=id=>(document.getElementById(id)?.value||'').trim();
  const gt=id=>(document.getElementById(id)?.textContent||'').trim()||'—';
  const gn=id=>{const v=parseFloat(document.getElementById(id)?.value);return isNaN(v)?'—':v;};

  /* ── Template 3: Compare — separate workbook sheet ── */
  if(tpl===3){
    const wb3=new ExcelJS.Workbook();
    wb3.creator='Elkasaby Lab'; wb3.created=new Date();
    _exportCompareExcel(wb3);
    wb3.xlsx.writeBuffer().then(buf=>{
      const blob=new Blob([buf],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
      const url=URL.createObjectURL(blob);
      const a=document.createElement('a');
      a.href=url; a.download='Sieve_Comparison_'+today.replace(/\//g,'-')+'.xlsx';
      document.body.appendChild(a); a.click();
      setTimeout(()=>{URL.revokeObjectURL(url);a.remove();},1000);
      _setProgress(100,'✅ تم تصدير المقارنة');
      setTimeout(()=>closeExportModal(),1200);
      _toast('✅ تم تصدير جدول المقارنة بنجاح');
    }).catch(e=>{console.error(e);_toast('❌ خطأ في التصدير','#c0392b');});
    return;
  }

  /* ── Atterberg Limits ── */
  const ab=_getAtterberg?_getAtterberg(mode):{ll:'—',pl:'—',pi:'—',odRatio:'—'};
  const llOdId=mode==='double'?'ll_od':mode==='single'?'s1_ll_od':'ss_ll_od';
  const llNdId=mode==='double'?'ll_nd':mode==='single'?'s1_ll_nd':'ss_ll_nd';
  const llOdVal=gv(llOdId)||'—'; const llNdVal=gv(llNdId)||'—';
  const pfId=mode==='double'?'plasticityFlag':mode==='single'?'s1_plasticityFlag':'ss_isPeat';
  const isPeat=mode==='simple'?!!(document.getElementById('ss_isPeat')?.checked):false;

  /* ── Sample mass data ── */
  let totalMassStr='—', washedMassStr='—', sep1Str='—', sep2Str='N/A';
  let cscf1='—', cscf2='N/A', smdStr='—', subsStr='—', cuCcCheck='—';
  if(mode==='double'){
    const sep1El=document.getElementById('sep1');
    const sep2El=document.getElementById('sep2');
    sep1Str=sep1El?sep1El.options[sep1El.selectedIndex]?.text||'—':'—';
    sep2Str=sep2El?sep2El.options[sep2El.selectedIndex]?.text||'—':'—';
    smdStr=gt('smd_disp'); subsStr=gt('subs1md_disp');
    cscf1=gt('cscf1_val'); cscf2=gt('cscf2_val');
    cuCcCheck=gt('cucc_check');
  }else if(mode==='single'){
    const sepEl=document.getElementById('s1_sep');
    sep1Str=sepEl?sepEl.options[sepEl.selectedIndex]?.text||'—':'—';
    sep2Str='N/A — Single Separation';
    smdStr=gt('s1_smd_disp'); subsStr=gt('s1_fpmd_disp');
    cscf1=gt('s1_cscf_val'); cuCcCheck=gt('s1_cucc_check');
  }else{
    totalMassStr=(gv('ss_total')||'—')+' g';
    washedMassStr=gv('ss_washed')?gv('ss_washed')+' g':'—';
    smdStr=totalMassStr; cuCcCheck=gt('ss_cucc_check')||'—';
  }

  /* ── Sieve rows ── */
  let sieveRows=[];
  if(mode==='simple'){
    const LBL={75:'3"',63:'2½"',50:'2"',37.5:'1½"',25:'1"',19:'¾"',9.5:'⅜"',4.75:'No.4',2:'No.10',0.425:'No.40',0.15:'No.100',0.075:'No.200'};
    (SS_SIEVES||[]).forEach(s=>{
      if(_trimOn('chkTrim_ss') && s.mm>_ssTopMm()) return;
      const pp=(document.getElementById(s.pp)?.textContent||'').trim();
      const raw=parseFloat(document.getElementById(s.id)?.value);
      const cr=(!isNaN(raw)&&raw>0)?raw.toFixed(1):'';
      if(!pp&&!cr)return;
      sieveRows.push([LBL[s.mm]||String(s.mm),s.mm,cr||'—',pp||'—']);
    });
    const _ssPanV = parseFloat(document.getElementById('ss_pan')?.value);
    const _ssTotV = parseFloat(document.getElementById('ss_total')?.value);
    if(!isNaN(_ssPanV) && _ssPanV > 0 && !isNaN(_ssTotV) && _ssTotV > 0){
      sieveRows.push(['Pan', '-', _ssPanV.toFixed(1)+' g', Math.max(0, 100 - (_ssPanV/_ssTotV)*100).toFixed(1)+'%']);
    }
  }else{
    const srcId=mode==='single'?'s1_summaryBody':'summaryBody';
    (document.getElementById(srcId)||{querySelectorAll:()=>[]}).querySelectorAll('tr').forEach(tr=>{
      const tds=tr.querySelectorAll('td');
      if(tds.length>=4)sieveRows.push([tds[0].innerText.trim(),tds[1].innerText.trim(),tds[2].innerText.trim(),tds[3].innerText.trim()]);
    });
  }

  /* ── D-values ── */
  const dIds=mode==='double'?['d10_val','d30_val','d60_val','cu_val','cc_val']:
             mode==='single'?['s1_d10_val','s1_d30_val','s1_d60_val','s1_cu_val','s1_cc_val']:
             ['ss_d10','ss_d30','ss_d60','ss_cu','ss_cc'];
  const [d10,d30,d60,cu,cc]=dIds.map(id=>gt(id));

  /* ── Fractions ── */
  const GFn=mode==='double'?getCombinedPassing:mode==='single'?s1_getCombinedPassing:ss_getPass;
  const p475=GFn(4.75),p075=GFn(0.075);
  const pGravel=(!isNaN(p475)&&!isNaN(p075))?(100-p475).toFixed(1)+'%':'—';
  const pSand=(!isNaN(p475)&&!isNaN(p075))?(p475-p075).toFixed(1)+'%':'—';
  const pFines=(!isNaN(p075))?p075.toFixed(1)+'%':'—';

  /* ── USCS Classification from classTableBody (double / single) ── */
  let uscsSymbol='—',uscsName='—',uscsUse='—',aashtoSymbol='—',aashtoName='—',aashtoGI='—',aashtoUse='—';
  const tbodyId=mode==='double'?'classTableBody':mode==='single'?'s1_classTableBody':null;
  const tbody=tbodyId?document.getElementById(tbodyId):null;
  if(tbody){
    const rows=tbody.querySelectorAll('tr');
    rows.forEach((tr)=>{
      const tds=tr.querySelectorAll('td');
      if(tds.length>=3){
        const sys=tds[0].textContent.trim();
        /* symbol: read only the first <span> text to avoid appending GI text */
        const symSpan=tds[1].querySelector('span');
        const sym=symSpan?symSpan.textContent.trim():tds[1].textContent.trim().split('\n')[0].trim();
        const name=tds[2].textContent.trim();
        const use=tds[4]?tds[4].textContent.trim():'—';
        if(sys.includes('USCS')){uscsSymbol=sym;uscsName=name;uscsUse=use;}
        else if(sys.includes('AASHTO')){
          aashtoSymbol=sym;
          /* GI lives in second <span> or second line of td[1] */
          const spans=tds[1].querySelectorAll('span');
          const giRaw=spans.length>1?spans[1].textContent.trim():
                       tds[1].textContent.replace(sym,'').trim();
          aashtoGI=giRaw||'—';
          aashtoName=name;aashtoUse=use;
        }
      }
    });
  }
  /* ── Simple sieve: read classification from ss_classBox HTML ── */
  if(mode==='simple'){
    const cb=document.getElementById('ss_classBox');
    if(cb){
      /* USCS symbol — first <span> with inline background color */
      const spanEl=cb.querySelector('span[style*="background"]');
      if(spanEl) uscsSymbol=spanEl.textContent.trim();
      /* USCS group name — first <div> after the badge span */
      const divs=cb.querySelectorAll('div');
      divs.forEach(d=>{
        const t=d.textContent.trim();
        /* AASHTO line looks like: "AASHTO: A-1-b — Coarse sand / gravel (GI=0)" */
        if(t.startsWith('AASHTO:')){
          const m=t.match(/AASHTO:\s*([^\s—–-]+(?:\s*[-–]\s*\w+)?)\s*[—–-]+\s*(.+?)\s*\(GI\s*=\s*([\d.]+)\)/);
          if(m){aashtoSymbol=m[1].trim();aashtoName=m[2].trim();aashtoGI='GI = '+m[3];}
          else{
            /* fallback: grab everything after "AASHTO: " */
            const raw=t.replace('AASHTO:','').trim();
            const parts=raw.split(/[—–]/);
            if(parts[0]) aashtoSymbol=parts[0].trim();
            if(parts[1]) aashtoName=parts[1].replace(/\(GI=.*\)/,'').trim();
          }
        } else if(uscsName==='—' && uscsSymbol!=='—' && t.includes(uscsSymbol) && t.length>uscsSymbol.length+2){
          uscsName=t;
        }
      });
      /* uscsName: look for the colored div right below the badge */
      if(uscsName==='—'){
        const nameDiv=cb.querySelector('div[style*="font-weight:700"],div[style*="font-weight: 700"]');
        if(nameDiv) uscsName=nameDiv.textContent.trim();
      }
    }
  }
  /* also try aashtoResultBox directly for double/single */
  const abEl=document.getElementById(mode==='double'?'aashtoResultBox':mode==='single'?'s1_aashtoResultBox':null);
  if(abEl&&aashtoSymbol==='—'){
    const ba=abEl.querySelector('.class-badge');const nm=abEl.querySelector('.class-name');
    if(ba)aashtoSymbol=ba.textContent.trim();if(nm)aashtoName=nm.textContent.trim();
  }

  { const _f=_uscsPendingFix(uscsSymbol,uscsName); uscsSymbol=_f.sym; uscsName=_f.name; }
  const modeLabel=mode==='double'?'Double Separation (2-Sep)':mode==='single'?'Single Separation (1-Sep)':'Simple Sieve Analysis';
  const tplLabel = tpl===2 ? ' — Quick Summary' : tpl===1 ? ' — Official Report' : '';

  /* ══ BUILD WORKBOOK ══ */
  const wb=new ExcelJS.Workbook();
  wb.creator='Elkasaby Lab — ASTM D6913';wb.created=new Date();

  /* ── Template 2: Quick Summary sheet (all vars available here) ── */
  if(tpl===2){
    const wsSum=wb.addWorksheet('Quick Summary',{views:[{showGridLines:false}]});
    wsSum.columns=[{width:32},{width:22},{width:32},{width:22}];
    const fS=(bold,sz,color)=>({name:'Calibri',bold,size:sz||11,color:{argb:'FF'+(color||'000000')}});
    const fillS=hex=>({type:'pattern',pattern:'solid',fgColor:{argb:'FF'+hex}});
    const bdrS=()=>({top:{style:'thin'},left:{style:'thin'},bottom:{style:'thin'},right:{style:'thin'}});
    const alnS=(h)=>({horizontal:h||'center',vertical:'middle',wrapText:true});
    let RS=1;
    const addSRow=(cells,bg,bold,sz)=>{
      const row=wsSum.getRow(RS);row.height=22;
      cells.forEach((v,i)=>{const c=row.getCell(i+1);c.value=String(v||'—');
        c.font=fS(!!bold,sz||11);c.fill=fillS(bg||'FFFFFF');c.alignment=alnS('center');c.border=bdrS();});
      row.commit();RS++;
    };
    const hdrS=(txt,bg)=>{wsSum.mergeCells(RS,1,RS,4);
      const c=wsSum.getRow(RS).getCell(1);c.value=txt;
      c.font=fS(true,13,'FFFFFF');c.fill=fillS(bg||'1F4E79');
      c.alignment=alnS('center');c.border=bdrS();wsSum.getRow(RS).height=28;RS++;};

    hdrS('QUICK SUMMARY — '+modeLabel,'1F4E79');
    hdrS('Project: '+(p.project||'—')+'   |   Sample No: '+(p.sampleNo||'—'),'2E75B6');
    RS++;
    hdrS('SOIL CLASSIFICATION','1F6B3A');
    addSRow(['USCS Symbol',uscsSymbol,'AASHTO Symbol',aashtoSymbol],'EDE7F6',true,12);
    addSRow(['USCS Group Name',uscsName,'AASHTO Group Name',aashtoName],'F3E5FF',false,10);
    RS++;
    hdrS('PARTICLE SIZE FRACTIONS','8B4500');
    addSRow(['% Gravel (>4.75 mm)',pGravel,'% Sand (4.75–0.075 mm)',pSand],'FFF3E0',true);
    addSRow(['% Fines (<0.075 mm)',pFines,'D₆₀ (mm)',d60],'FFF9C4',false);
    RS++;
    hdrS('ATTERBERG LIMITS','1A3A6B');
    addSRow(['Liquid Limit LL (%)',ab.ll,'Plastic Limit PL (%)',ab.pl],'E3F2FD',false);
    addSRow(['Plasticity Index PI (%)',ab.pi,'OD Ratio',ab.odRatio||'—'],'E8F5E9',false);
    RS++;
    hdrS('TEST INFO','5B2D8E');
    addSRow(['Sieve Analysis Type',modeLabel,'Test Date',p.testDate||'—'],'F3E5FF',false);
    addSRow(['Technician / الفني',p.tech||'—','Standard',p.method||'ASTM D6913-17'],'EDE7F6',false);
    addSRow(['Client / العميل',p.client||'—','Project / المشروع',p.project||'—'],'F3E5FF',false);
    addSRow(['Report Date',today,'Location / الموقع',p.location||'—'],'EDE7F6',false);
  }

  const ws=wb.addWorksheet('Gradation Report'+tplLabel,{
    pageSetup:{paperSize:9,orientation:'portrait',fitToPage:true,fitToWidth:1},
    views:[{showGridLines:false}]
  });
  ws.columns=[{width:36},{width:14},{width:38},{width:26},{width:16},{width:14}];

  /* ── Color palette ── */
  const C={
    titleBg:'1F4E79',titleFg:'FFFFFF',
    engBg:'2E75B6',engFg:'FFFFFF',
    modeBg:'D6E4F0',modeFg:'1F4E79',
    secBg:'1F6B3A',secFg:'FFFFFF',
    colHdrBg:'154360',colHdrFg:'FFFFFF',
    labelBg:'EBF5FB',valueBg:'FFFFFF',
    row1:'EBF5FB',row2:'FFFFFF',
    warnBg:'FFF3CD',warnFg:'856404',
    chartBg:'F0F7FF',border:'AAAAAA',
    uscsBg:'F3E5FF',aashtoBg:'FFF3E0',
  };

  /* ── Helpers ── */
  const font=(bold,sz,fg,italic)=>({bold:!!bold,size:sz||11,color:{argb:'FF'+(fg||'000000')},name:'Calibri',italic:!!italic});
  const fill=hex=>({type:'pattern',pattern:'solid',fgColor:{argb:'FF'+hex}});
  const aln=(h,v,wrap)=>({horizontal:h||'left',vertical:v||'middle',wrapText:!!wrap});
  const bdr=(col,st)=>{const b={style:st||'thin',color:{argb:'FF'+(col||'AAAAAA')}};return{top:b,bottom:b,left:b,right:b};};

  let R=1;

  /* ── helper: add section header ── */
  function secHdr(label,height){
    const row=ws.getRow(R);row.height=height||22;
    ws.mergeCells(R,1,R,6);
    const c=row.getCell(1);c.value=label;
    c.font=font(true,12,C.secFg);c.fill=fill(C.secBg);c.alignment=aln('left','middle');
    row.commit();R++;
  }

  /* ── helper: add col header row ── */
  function colHdr(labels,heights,merges){
    const row=ws.getRow(R);row.height=heights||36;
    labels.forEach((lbl,i)=>{
      const cell=row.getCell(i+1);cell.value=lbl;
      cell.font=font(true,10,C.colHdrFg);cell.fill=fill(C.colHdrBg);
      cell.alignment=aln('center','middle',true);cell.border=bdr(C.border);
    });
    if(merges)merges.forEach(([c1,c2])=>ws.mergeCells(R,c1,R,c2));
    row.commit();R++;
  }

  /* ── helper: key-value row ── */
  function kvRow(pairs,bg1,bg2,height){
    /* pairs: [{k,v}, {k,v}] up to 3 pairs filling 6 cols */
    const row=ws.getRow(R);row.height=height||18;
    pairs.forEach(({k,v},i)=>{
      const ci=i*2+1;
      const ck=row.getCell(ci);ck.value=k;ck.font=font(true,10,'000000');ck.fill=fill(bg1||C.labelBg);ck.alignment=aln('left','middle');ck.border=bdr(C.border);
      const cv=row.getCell(ci+1);cv.value=(v===undefined||v===null)?'—':String(v);cv.font=font(false,10,'000000');cv.fill=fill(bg2||C.valueBg);cv.alignment=aln('left','middle');cv.border=bdr(C.border);
    });
    if(pairs.length===1)ws.mergeCells(R,2,R,6);
    else if(pairs.length===2)ws.mergeCells(R,5,R,6);
    row.commit();R++;
  }

  /* ── helper: blank spacer ── */
  function blank(h){ws.getRow(R).height=h||5;R++;}

  /* ══════════════════════════════════
     TITLE BLOCK
  ══════════════════════════════════ */
  /* R1: Main Title */
  {const row=ws.getRow(R);row.height=34;ws.mergeCells(R,1,R,6);
  const c=row.getCell(1);c.value='SOIL PARTICLE-SIZE DISTRIBUTION — ASTM D6913';
  c.font=font(true,15,C.titleFg);c.fill=fill(C.titleBg);c.alignment=aln('center','middle');row.commit();R++;}

  /* R2: Engineer */
  {const row=ws.getRow(R);row.height=20;ws.mergeCells(R,1,R,6);
  const c=row.getCell(1);c.value='م/ محمد أحمد القصبي   |   Eng. Mohamed Ahmed Elkasaby';
  c.font=font(false,11,C.engFg);c.fill=fill(C.engBg);c.alignment=aln('center','middle');row.commit();R++;}

  /* R3: Mode + Date */
  {const row=ws.getRow(R);row.height=18;ws.mergeCells(R,1,R,3);ws.mergeCells(R,4,R,6);
  const c1=row.getCell(1);c1.value='Analysis Mode: '+modeLabel;c1.font=font(false,10,C.modeFg);c1.fill=fill(C.modeBg);c1.alignment=aln('left','middle');
  const c4=row.getCell(4);c4.value='Report Date: '+today;c4.font=font(false,10,C.modeFg);c4.fill=fill(C.modeBg);c4.alignment=aln('right','middle');
  row.commit();R++;}

  blank(5);

  /* ══════════════════════════════════
     1. PROJECT INFORMATION
  ══════════════════════════════════ */
  secHdr('1 — PROJECT INFORMATION');
  kvRow([{k:'Client / العميل',v:p.client||'—'},{k:'Sample No.',v:p.sampleNo||'—'},{k:'Standard',v:'ASTM D6913-17'}]);
  kvRow([{k:'Project / المشروع',v:p.project||'—'},{k:'Received Date',v:p.sampleDate||'—'},{k:'Test Date',v:p.testDate||'—'}]);
  kvRow([{k:'Location / الموقع',v:p.location||'—'},{k:'Technician / الفني',v:p.tech||'—'},{k:'Method',v:p.method||'ASTM D6913-17'}]);
  blank();

  /* ══════════════════════════════════
     2. TEST PARAMETERS
  ══════════════════════════════════ */
  secHdr('2 — TEST PARAMETERS');
  kvRow([{k:'Sieve Analysis Type',v:modeLabel},{k:'Separation 1',v:sep1Str}]);
  if(mode!=='simple') kvRow([{k:'Separation 2',v:sep2Str},{k:'Coarse Correction Factor 1',v:cscf1}]);
  if(mode==='double') kvRow([{k:'Coarse Correction Factor 2',v:cscf2},{k:'Sample Mass (Dry)',v:smdStr}]);
  if(mode!=='double') kvRow([{k:'Total Dry Mass',v:smdStr},{k:'Washed Mass (Sub-200)',v:subsStr||washedMassStr}]);
  blank();

  /* ══════════════════════════════════
     3. ATTERBERG LIMITS
  ══════════════════════════════════ */
  secHdr('3 — ATTERBERG LIMITS  (ASTM D4318)');
  colHdr(['Parameter','Value (%)','','Parameter','Value (%)',''],28,[[2,3],[5,6]]);
  /* LL */
  {const row=ws.getRow(R);row.height=18;ws.mergeCells(R,2,R,3);ws.mergeCells(R,5,R,6);
  [{c:1,v:'Liquid Limit (LL)',bold:true,bg:C.labelBg},{c:2,v:ab.ll,bold:false,bg:C.valueBg},
   {c:4,v:'Plastic Limit (PL)',bold:true,bg:C.labelBg},{c:5,v:ab.pl,bold:false,bg:C.valueBg}].forEach(({c,v,bold,bg})=>{
    const cell=row.getCell(c);cell.value=v;cell.font=font(bold,10,'000000');cell.fill=fill(bg);cell.alignment=aln('center','middle');cell.border=bdr(C.border);
  });row.commit();R++;}
  /* PI */
  {const row=ws.getRow(R);row.height=18;ws.mergeCells(R,2,R,3);ws.mergeCells(R,5,R,6);
  const piIsNP=ab.pi==='NP'||ab.pi==='—';
  [{c:1,v:'Plasticity Index (PI)',bold:true,bg:C.labelBg},{c:2,v:ab.pi,bold:true,bg:piIsNP?C.valueBg:'E8F5E9'},
   {c:4,v:'OD Ratio (LL_od/LL_nd)',bold:true,bg:C.labelBg},{c:5,v:ab.odRatio,bold:false,bg:C.valueBg}].forEach(({c,v,bold,bg})=>{
    const cell=row.getCell(c);cell.value=v;cell.font=font(bold,10,'000000');cell.fill=fill(bg);cell.alignment=aln('center','middle');cell.border=bdr(C.border);
  });row.commit();R++;}
  /* OD values */
  if(llOdVal!=='—'||llNdVal!=='—'){
    kvRow([{k:'LL (Oven-Dried)',v:llOdVal},{k:'LL (Not Dried)',v:llNdVal}]);
  }
  const piNote=isPeat?'⚠️ Peat (PT) — Highly Organic':ab.pi==='NP'?'Non-Plastic (NP) soil':Number(ab.pi)>7?'Plastic soil (PI > 7)':'Low plasticity or NP';
  {const row=ws.getRow(R);row.height=18;ws.mergeCells(R,1,R,6);
  const c=row.getCell(1);c.value='Note: '+piNote;c.font=font(false,9,'555555',true);c.fill=fill('FFFDE7');c.alignment=aln('left','middle');row.commit();R++;}
  blank();

  /* ══════════════════════════════════
     4. SIEVE ANALYSIS DATA
  ══════════════════════════════════ */
  secHdr('4 — SIEVE ANALYSIS DATA TABLE  (ASTM D6913)');
  colHdr(['Sieve / فتحة المنخل','Size (mm)','Cumul. Retained (g)','% Passing / نسبة المرور','',''],38,[[4,6]]);

  if(sieveRows.length===0){
    const row=ws.getRow(R);row.height=22;ws.mergeCells(R,1,R,6);
    const c=row.getCell(1);c.value='— No sieve data entered —';c.font=font(false,10,'888888');c.fill=fill(C.row2);c.alignment=aln('center','middle');c.border=bdr(C.border);
    row.commit();R++;
  }else{
    sieveRows.forEach((sr,idx)=>{
      const bg=idx%2===0?C.row1:C.row2;
      const row=ws.getRow(R);row.height=18;ws.mergeCells(R,4,R,6);
      /* sieve label */
      {const c=row.getCell(1);c.value=sr[0];c.font=font(false,10,'000000');c.fill=fill(bg);c.alignment=aln('left','middle');c.border=bdr(C.border);}
      /* size mm */
      {const c=row.getCell(2);const n=parseFloat(sr[1]);c.value=!isNaN(n)?n:sr[1];if(!isNaN(n))c.numFmt='0.000';c.font=font(false,10,'000000');c.fill=fill(bg);c.alignment=aln('center','middle');c.border=bdr(C.border);}
      /* cumulative retained */
      {const c=row.getCell(3);const n=parseFloat(sr[2]);c.value=!isNaN(n)?n:sr[2];if(!isNaN(n))c.numFmt='0.0';c.font=font(false,10,'000000');c.fill=fill(bg);c.alignment=aln('center','middle');c.border=bdr(C.border);}
      /* % passing */
      {const c=row.getCell(4);const n=parseFloat(sr[3]);c.value=!isNaN(n)?n:sr[3];if(!isNaN(n))c.numFmt='0.0';c.font=font(true,10,'1F4E79');c.fill=fill(bg);c.alignment=aln('center','middle');c.border=bdr(C.border);}
      row.commit();R++;
    });
  }
  blank();

  /* ══════════════════════════════════
     5. GRADATION COEFFICIENTS
  ══════════════════════════════════ */
  secHdr('5 — GRADATION COEFFICIENTS');
  colHdr(['Parameter','Value','Parameter','Value','Parameter','Value'],24);
  {const row=ws.getRow(R);row.height=20;
  [['D₁₀ (mm)',d10],['D₃₀ (mm)',d30],['D₆₀ (mm)',d60]].forEach(([lbl,val],i)=>{
    const ci=i*2+1;
    const ck=row.getCell(ci);ck.value=lbl;ck.font=font(true,10,'000000');ck.fill=fill(C.labelBg);ck.alignment=aln('left','middle');ck.border=bdr(C.border);
    const cv=row.getCell(ci+1);cv.value=val;cv.font=font(true,11,'1F4E79');cv.fill=fill(C.valueBg);cv.alignment=aln('center','middle');cv.border=bdr(C.border);
  });row.commit();R++;}
  {const row=ws.getRow(R);row.height=20;ws.mergeCells(R,5,R,6);
  [['Cᵤ (Uniformity)',cu],['Cc (Curvature)',cc],['GW/SW Check',cuCcCheck]].forEach(([lbl,val],i)=>{
    const ci=i*2+1;if(i===2&&ci>5)return;
    const ck=row.getCell(ci);ck.value=lbl;ck.font=font(true,10,'000000');ck.fill=fill(C.labelBg);ck.alignment=aln('left','middle');ck.border=bdr(C.border);
    const cv=row.getCell(ci+1);cv.value=val;cv.font=font(true,11,i<2?'8B4500':'155724');cv.fill=fill(i<2?'FFF9C4':C.valueBg);cv.alignment=aln('center','middle');cv.border=bdr(C.border);
  });
  /* GW/SW check spans cols 5-6 (already merged above — do NOT re-merge) */
  {const ck=row.getCell(5);ck.value='GW/SW Check';ck.font=font(true,10,'000000');ck.fill=fill(C.labelBg);ck.alignment=aln('left','middle');ck.border=bdr(C.border);}
  {const cv=row.getCell(6);cv.value=cuCcCheck;cv.font=font(false,9,'155724');cv.fill=fill(C.valueBg);cv.alignment=aln('center','middle',true);cv.border=bdr(C.border);}
  row.commit();R++;}
  blank();

  /* ══════════════════════════════════
     6. PARTICLE SIZE FRACTIONS
  ══════════════════════════════════ */
  secHdr('6 — PARTICLE SIZE FRACTIONS');
  colHdr(['Fraction / الفصيلة','% of Total','','','',''],24,[[2,6]]);
  [
    ['Gravel  (> 4.75 mm)',pGravel,'1F4E79'],
    ['Sand  (4.75 – 0.075 mm)',pSand,'1F6B3A'],
    ['Fines  (< 0.075 mm)',pFines,'8B4500'],
  ].forEach(([label,val,fg],idx)=>{
    const bg=idx%2===0?C.row1:C.row2;
    const row=ws.getRow(R);row.height=20;ws.mergeCells(R,2,R,6);
    const c1=row.getCell(1);c1.value=label;c1.font=font(false,10,'000000');c1.fill=fill(bg);c1.alignment=aln('left','middle');c1.border=bdr(C.border);
    const c2=row.getCell(2);c2.value=val;c2.font=font(true,12,fg);c2.fill=fill(bg);c2.alignment=aln('center','middle');c2.border=bdr(C.border);
    row.commit();R++;
  });
  blank();

  /* ══════════════════════════════════
     7. SOIL CLASSIFICATION
  ══════════════════════════════════ */
  secHdr('7 — SOIL CLASSIFICATION');
  colHdr(['System','Symbol','Group Name','','Application / Use',''],28,[[3,4]]);

  /* USCS row */
  {const row=ws.getRow(R);row.height=24;ws.mergeCells(R,3,R,4);
  [{c:1,v:'USCS (ASTM D2487)',bold:true,fg:'5B2D8E',bg:C.uscsBg},
   {c:2,v:uscsSymbol,bold:true,fg:'FFFFFF',bg:'5B2D8E'},
   {c:3,v:uscsName,bold:false,fg:'000000',bg:C.uscsBg},
   {c:5,v:uscsUse,bold:false,fg:'333333',bg:C.uscsBg},
  ].forEach(({c,v,bold,fg,bg})=>{
    const cell=row.getCell(c);cell.value=v;cell.font=font(bold,10,fg);cell.fill=fill(bg);cell.alignment=aln('center','middle',true);cell.border=bdr(C.border);
  });
  ws.mergeCells(R,5,R,6);row.commit();R++;}

  /* AASHTO row */
  {const row=ws.getRow(R);row.height=24;ws.mergeCells(R,3,R,4);
  [{c:1,v:'AASHTO (M 145)',bold:true,fg:'8B4500',bg:C.aashtoBg},
   {c:2,v:aashtoSymbol+(aashtoGI!=='—'?'\n'+aashtoGI:''),bold:true,fg:'FFFFFF',bg:'8B4500'},
   {c:3,v:aashtoName,bold:false,fg:'000000',bg:C.aashtoBg},
   {c:5,v:aashtoUse||'—',bold:false,fg:'333333',bg:C.aashtoBg},
  ].forEach(({c,v,bold,fg,bg})=>{
    const cell=row.getCell(c);cell.value=v;cell.font=font(bold,10,fg);cell.fill=fill(bg);cell.alignment=aln('center','middle',true);cell.border=bdr(C.border);
  });
  ws.mergeCells(R,5,R,6);row.commit();R++;}

  blank();

  /* ══════════════════════════════════
     8. GRADATION CURVE
  ══════════════════════════════════ */
  secHdr('8 — GRADATION CURVE / منحنى التدرج الحبيبي');
  const rChartStart=R;
  for(let i=0;i<24;i++){ws.getRow(R).height=18;R++;}
  ws.mergeCells(rChartStart,1,R-1,6);
  {const c=ws.getRow(rChartStart).getCell(1);c.fill=fill(C.chartBg);c.alignment=aln('center','middle');}

  /* ══════════════════════════════════
     9. AUTHORIZATION (Template 1 only)
  ══════════════════════════════════ */
  if(tpl===1){
    blank();
    secHdr('9 — AUTHORIZATION / التوقيعات والاعتماد');
    /* Column headers */
    {const row=ws.getRow(R);row.height=26;
    [['Quality Manager\nمدير الجودة',1,2],['Technical Manager\nالمدير الفني',3,4],['Independent Reviewer\nالمراجع المستقل',5,6]].forEach(([lbl,c1,c2])=>{
      ws.mergeCells(R,c1,R,c2);
      const c=row.getCell(c1);c.value=lbl;c.font=font(true,10,'FFFFFF');
      c.fill=fill('1A3A6B');c.alignment=aln('center','middle',true);c.border=bdr(C.border);
    });row.commit();R++;}
    /* Rows */
    ['Name: ___________________','Signature: _______________','Date: ___________________'].forEach((lbl,ri)=>{
      const row=ws.getRow(R);row.height=22;
      [[1,2],[3,4],[5,6]].forEach(([c1,c2])=>{
        ws.mergeCells(R,c1,R,c2);
        const c=row.getCell(c1);c.value=lbl;
        c.font=font(false,10,'000000');c.fill=fill(ri%2===0?'EBF5FB':'FFFFFF');
        c.alignment=aln('center','middle');c.border=bdr(C.border);
      });row.commit();R++;
    });
    blank();
    /* ISO note */
    ws.mergeCells(R,1,R,6);
    const isoRow=ws.getRow(R);isoRow.height=20;
    const isoC=isoRow.getCell(1);
    isoC.value='This report complies with ISO/IEC 17025 requirements. Results are valid only for the tested sample.';
    isoC.font=font(false,9,'888888');isoC.alignment=aln('center','middle',true);
    isoC.border=bdr(C.border);isoRow.commit();R++;
  }

  /* ══════════════════════════════════
     GENERATE FILE
  ══════════════════════════════════ */
  function _buildAndDownload(chartBase64){
    if(chartBase64){
      try{
        const b64=chartBase64.replace(/^data:image\/png;base64,/,'');
        const imgId=wb.addImage({base64:b64,extension:'png'});
        ws.addImage(imgId,{tl:{col:0,row:rChartStart-1},br:{col:6,row:R-1},editAs:'oneCell'});
      }catch(e){console.warn('Chart embed:',e);}
    }
    wb.xlsx.writeBuffer().then(buf=>{
      const blob=new Blob([buf],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
      const url=URL.createObjectURL(blob);
      const a=document.createElement('a');
      const sNo=(p.sampleNo||'Sample').replace(/[^\w\u0600-\u06FF_-]/g,'_');
      const suffix = tpl===2 ? '_Summary' : tpl===1 ? '_Official' : '';
      a.href=url;a.download='Sieve_Report_'+sNo+suffix+'_'+today.replace(/\//g,'-')+'.xlsx';
      document.body.appendChild(a);a.click();
      setTimeout(()=>{URL.revokeObjectURL(url);a.remove();},1000);
      _setProgress(100,'✅ تم التصدير بنجاح');
      setTimeout(()=>closeExportModal(),1200);
      _toast('✅ تم تصدير ملف Excel بنجاح / Excel exported successfully');
    }).catch(e=>{console.error(e);_toast('❌ خطأ في التصدير','#c0392b');});
  }

  const chartDivId=mode==='double'?'gradChart':mode==='single'?'s1_gradChart':'ss_chart';
  const chartEl=document.getElementById(chartDivId);
  if(window.Plotly&&chartEl&&chartEl.querySelector('.plotly')){
    Plotly.toImage(chartEl,{format:'png',width:960,height:450})
      .then(img=>_buildAndDownload(img)).catch(()=>_buildAndDownload(null));
  }else{
    _buildAndDownload(null);
  }
}

/* ── PI Auto-Calculate ── */
function _updatePI(llId, plId, dispId){
  var ll=parseFloat(document.getElementById(llId)?.value);
  var pl=parseFloat(document.getElementById(plId)?.value);
  var el=document.getElementById(dispId);
  if(!el) return;
  var _flag=document.getElementById(llId.replace(/ll$/,'plasticityFlag'));
  if(_flag && _flag.value==='no'){
    el.textContent='NP';
    el.style.color='#555';
    el.style.background='#f5f5f5';
    el.style.border='1.5px solid #888';
    return;
  }
  if(!isNaN(ll)&&!isNaN(pl)&&pl<ll){
    var pi=(ll-pl).toFixed(1);
    el.textContent=pi+'%';
    el.style.color='#1F6B3A';
    el.style.background='#e8f5e9';
    el.style.border='1.5px solid #1F6B3A';
  } else if(!isNaN(ll)&&isNaN(pl)){
    el.textContent='NP';
    el.style.color='#888';
    el.style.background='#f5f5f5';
    el.style.border='1.5px solid #bbb';
  } else if(!isNaN(pl)&&!isNaN(ll)&&pl>=ll){
    el.textContent='⚠️ PL\u2265LL';
    el.style.color='#c62828';
    el.style.background='#fff0f0';
    el.style.border='1.5px solid #c62828';
  } else {
    el.textContent='—';
    el.style.color='#1F6B3A';
    el.style.background='#e8f5e9';
    el.style.border='1.5px solid #1F6B3A';
  }
}

/* ── Scroll-to-Top visibility ── */
window.addEventListener('scroll',function(){
  var btn=document.getElementById('btn-top');
  if(btn) btn.classList.toggle('visible', window.scrollY>280);
},{passive:true});
