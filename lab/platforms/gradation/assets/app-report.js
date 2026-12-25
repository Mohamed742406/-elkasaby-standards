
/* ══════════════════════════════════════════
   INLINE REPORT ENGINE
   ══════════════════════════════════════════ */

let _reportStyle = 1;

function _buildReportByStyle(n, mode){
  return n===4 ? _buildA4HTML_v4(mode)
       : n===3 ? _buildA4HTML_v3(mode)
       : n===2 ? _buildA4HTML_v2(mode) : _buildA4HTML(mode);
}

function setReportStyle(n){
  _reportStyle = n;
  const btn1 = document.getElementById('rpt_style_btn_1');
  const btn2 = document.getElementById('rpt_style_btn_2');
  const btn3 = document.getElementById('rpt_style_btn_3');
  const btn4 = document.getElementById('rpt_style_btn_4');
  const activeStyle  = 'background:#fff;color:#1A3A6B;border:none;padding:5px 14px;border-radius:6px;font-size:12px;font-weight:700;cursor:pointer;box-shadow:0 2px 6px rgba(0,0,0,.2)';
  const inactiveStyle= 'background:rgba(255,255,255,.12);color:rgba(255,255,255,.8);border:none;padding:5px 14px;border-radius:6px;font-size:12px;font-weight:600;cursor:pointer';
  if(btn1) btn1.style.cssText = n===1 ? activeStyle : inactiveStyle;
  if(btn2) btn2.style.cssText = n===2 ? activeStyle : inactiveStyle;
  if(btn3) btn3.style.cssText = n===3 ? activeStyle : inactiveStyle;
  if(btn4) btn4.style.cssText = n===4 ? activeStyle : inactiveStyle;
  /* use _getExportMode so it works even without pressing "calculate" */
  const mode = (typeof _getExportMode==='function') ? _getExportMode() : (_lastCalcMode||'double');
  const a4 = document.getElementById('irm_a4');
  if(a4){
    a4.innerHTML = _buildReportByStyle(n, mode);
    setTimeout(()=>_renderIRMChart(mode), 150);
  }
}

function openInlineReport(mode){
  /* force-calculate if needed */
  if(mode==='double') { calculate(); _lastCalcMode='double'; }
  else if(mode==='single') { s1_calculate(); _lastCalcMode='single'; }
  else if(mode==='simple') { ss_calculate(); _lastCalcMode='simple'; }

  const modal  = document.getElementById('inlineReportModal');
  const titleEl= document.getElementById('irm_title');
  const subEl  = document.getElementById('irm_subtitle');

  const titles = {
    double : '🔗 تقرير النخل المركب — فصلين (Double Separation)',
    single : '🔩 تقرير النخل المركب — فصل واحد (Single Separation)',
    simple : '📐 تقرير النخل المفرد (Simple Sieve Analysis)'
  };
  const subsLabels = {
    double : 'ASTM D6913-17 — Composite Sieving / Double Separation',
    single : 'ASTM D6913-17 — Composite Sieving / Single Separation',
    simple : 'ASTM C136 / D6913 — Simple Sieve Analysis'
  };

  titleEl.textContent = titles[mode]||'تقرير';
  subEl.textContent   = subsLabels[mode]||'';

  /* Build A4 content respecting chosen style */
  const a4 = document.getElementById('irm_a4');
  a4.innerHTML = _buildReportByStyle(_reportStyle, mode);

  /* Sync style button highlight */
  setReportStyle(_reportStyle);

  modal.style.display='flex';
  setTimeout(()=>_renderIRMChart(mode), 150);
}

function _getProjectInfo(){
  return {
    client    : document.getElementById('clientName')?.value    || '—',
    project   : document.getElementById('projectName')?.value   || '—',
    location  : document.getElementById('siteLocation')?.value  || '—',
    sampleNo  : document.getElementById('sampleNo')?.value      || '—',
    sampleDate: document.getElementById('sampleDate')?.value    || '—',
    testDate  : document.getElementById('testDate')?.value      || '—',
    tech      : document.getElementById('technicianName')?.value|| '—',
    env       : document.getElementById('envConditions')?.value || '—',
    method    : document.getElementById('methodUsed')?.value    || 'ASTM D6913-17',
  };
}

/* ── _getAtterberg: read LL/PL/PI/OD ratio from correct tab ── */
function _getAtterberg(mode){
  let llId,plId,llOdId,llNdId;
  if(mode==='double'){ llId='ll'; plId='pl'; llOdId='ll_od'; llNdId='ll_nd'; }
  else if(mode==='single'){ llId='s1_ll'; plId='s1_pl'; llOdId='s1_ll_od'; llNdId='s1_ll_nd'; }
  else { llId='ss_ll'; plId='ss_pl'; llOdId='ss_ll_od'; llNdId='ss_ll_nd'; }
  const ll=parseFloat(document.getElementById(llId)?.value);
  const pl=parseFloat(document.getElementById(plId)?.value);
  const llOD=parseFloat(document.getElementById(llOdId)?.value);
  const llND=parseFloat(document.getElementById(llNdId)?.value);
  const pi=(!isNaN(ll)&&!isNaN(pl)&&pl<ll)?(ll-pl):NaN;
  const odRatio=(!isNaN(llOD)&&!isNaN(llND)&&llND>0)?(llOD/llND):NaN;
  const flagId=(mode==='double')?'plasticityFlag':(mode==='single')?'s1_plasticityFlag':'ss_plasticityFlag';
  if((document.getElementById(flagId)?.value||'auto')==='no'){
    return {
      ll : !isNaN(ll) ? ll.toFixed(1) : 'NP',
      pl : 'NP',
      pi : 'NP',
      odRatio: !isNaN(odRatio) ? odRatio.toFixed(2) : '—'
    };
  }
  return {
    ll : !isNaN(ll) ? ll.toFixed(1) : '—',
    pl : !isNaN(pl) ? pl.toFixed(1) : '—',
    pi : !isNaN(pi) ? pi.toFixed(1) : (!isNaN(ll)&&isNaN(pl)?'NP':'—'),
    odRatio: !isNaN(odRatio) ? odRatio.toFixed(2) : '—'
  };
}

function _buildA4HTML(mode){
  const D = _getReportData(mode);
  const p = D.p; const today = D.today;

  /* ── Sieve rows ── */
  const sieveRows = D.sieveRows;
  let sieveHTML = sieveRows.length ? sieveRows.map((r,i)=>`
    <tr style="background:${i%2===0?'#f8fbff':'#fff'}">
      <td style="border:0.4px solid #c5d5e8;padding:1mm 1.5mm;font-weight:600;color:#1A3A6B">${r[0]}</td>
      <td style="border:0.4px solid #c5d5e8;padding:1mm 1.5mm;text-align:center">${r[1]}</td>
      <td style="border:0.4px solid #c5d5e8;padding:1mm 1.5mm;text-align:center">${r[2]}</td>
      <td style="border:0.4px solid #c5d5e8;padding:1mm 1.5mm;text-align:center;font-weight:800;color:#1A3A6B;background:${i%2===0?'#eef5ff':'#f5f8ff'}">${r[3]}</td>
    </tr>`).join('')
  : '<tr><td colspan="4" style="text-align:center;color:#bbb;padding:3mm;font-size:7pt">لا توجد بيانات — نفّذ الحساب أولاً</td></tr>';

  const cls = D.cls;
  const att = D.att;
  const grd = D.grd;

  const secH = (txt,bg,fg='fff') =>
    `<div style="background:#${bg};color:#${fg};font-size:7pt;font-weight:700;padding:1.2mm 3mm;letter-spacing:.6px;margin-bottom:0">${txt}</div>`;

  const attSection = att.ll !== '—' ? `
    ${secH('▌ ATTERBERG LIMITS &nbsp;<span style="font-weight:400;font-size:6pt;opacity:.8">(ASTM D4318)</span>','8B4500')}
    <table style="width:100%;border-collapse:collapse;font-size:7pt;margin-bottom:1.5mm">
      <tr>
        <td style="border:0.4px solid #e0c88a;padding:1.5mm;text-align:center;background:#fffde7">
          <div style="font-size:6pt;color:#999;margin-bottom:0.5mm">Liquid Limit / LL</div>
          <div style="font-size:12pt;font-weight:900;color:#8B4500">${att.ll}<span style="font-size:7pt;font-weight:400">%</span></div>
        </td>
        <td style="border:0.4px solid #e0c88a;padding:1.5mm;text-align:center;background:#f3e5ff">
          <div style="font-size:6pt;color:#999;margin-bottom:0.5mm">Plastic Limit / PL</div>
          <div style="font-size:12pt;font-weight:900;color:#5B2D8E">${att.pl}<span style="font-size:7pt;font-weight:400">%</span></div>
        </td>
        <td style="border:0.4px solid #e0c88a;padding:1.5mm;text-align:center;background:#e8f5e9">
          <div style="font-size:6pt;color:#999;margin-bottom:0.5mm">Plasticity Index / PI</div>
          <div style="font-size:12pt;font-weight:900;color:#1F6B3A">${att.pi}<span style="font-size:7pt;font-weight:400">%</span></div>
        </td>
      </tr>
      ${att.odRatio!=='—'?`<tr><td colspan="3" style="border:0.4px solid #e0c88a;padding:0.8mm 2mm;font-size:6pt;color:#8B4500;text-align:center;background:#fff9c4">OD Ratio = <b>${att.odRatio}</b> &nbsp;→&nbsp; ${parseFloat(att.odRatio)<0.75?'⚠️ Organic Soil':'✅ Inorganic Soil'}</td></tr>`:''}
    </table>` : '';

  return `<div style="direction:ltr;font-family:Segoe UI,Tahoma,Arial,sans-serif;color:#111;font-size:8pt">

  <!-- ══ HEADER BANNER ══ -->
  <div style="background:linear-gradient(135deg,#0f2957,#1A3A6B,#2E5FA3);border-radius:3px;padding:3mm 5mm;margin-bottom:2mm;display:flex;justify-content:space-between;align-items:center">
    <div>
      <div style="font-size:7pt;color:rgba(255,255,255,.7);letter-spacing:.5px;text-transform:uppercase">Materials Testing Laboratory</div>
      <div style="font-size:13pt;font-weight:900;color:#fff;letter-spacing:.5px;margin:0.5mm 0">SOIL GRADATION REPORT</div>
      <div style="font-size:7pt;color:#90caf9;font-weight:600">${D.sieveTypeStr}</div>
    </div>
    <div style="text-align:right">
      <div style="font-size:7pt;color:rgba(255,255,255,.65)">Report Date</div>
      <div style="font-size:10pt;font-weight:800;color:#fff">${today}</div>
      <div style="font-size:6.5pt;color:rgba(255,255,255,.5);margin-top:1mm">ASTM D6913-17</div>
    </div>
  </div>

  <!-- ══ PROJECT INFO ══ -->
  ${secH('▌ 1 — PROJECT INFORMATION','1A3A6B')}
  <table style="width:100%;border-collapse:collapse;font-size:7pt;margin-bottom:2mm;border:0.4px solid #c5d5e8">
    <tr>
      <td style="background:#e8f0fa;font-weight:700;color:#1A3A6B;padding:1.2mm 2mm;width:13%;border:0.4px solid #c5d5e8">Client</td>
      <td style="padding:1.2mm 2mm;width:36%;border:0.4px solid #c5d5e8">${p.client}</td>
      <td style="background:#e8f0fa;font-weight:700;color:#1A3A6B;padding:1.2mm 2mm;width:13%;border:0.4px solid #c5d5e8">Sample No.</td>
      <td style="padding:1.2mm 2mm;font-weight:700;color:#1A3A6B;width:36%;border:0.4px solid #c5d5e8">${p.sampleNo}</td>
    </tr>
    <tr style="background:#f5f8ff">
      <td style="background:#e8f0fa;font-weight:700;color:#1A3A6B;padding:1.2mm 2mm;border:0.4px solid #c5d5e8">Project</td>
      <td style="padding:1.2mm 2mm;border:0.4px solid #c5d5e8">${p.project}</td>
      <td style="background:#e8f0fa;font-weight:700;color:#1A3A6B;padding:1.2mm 2mm;border:0.4px solid #c5d5e8">Test Date</td>
      <td style="padding:1.2mm 2mm;border:0.4px solid #c5d5e8">${p.testDate}</td>
    </tr>
    <tr>
      <td style="background:#e8f0fa;font-weight:700;color:#1A3A6B;padding:1.2mm 2mm;border:0.4px solid #c5d5e8">Location</td>
      <td style="padding:1.2mm 2mm;border:0.4px solid #c5d5e8">${p.location}</td>
      <td style="background:#e8f0fa;font-weight:700;color:#1A3A6B;padding:1.2mm 2mm;border:0.4px solid #c5d5e8">Technician</td>
      <td style="padding:1.2mm 2mm;border:0.4px solid #c5d5e8">${p.tech}</td>
    </tr>
    <tr style="background:#f5f8ff">
      <td style="background:#e8f0fa;font-weight:700;color:#1A3A6B;padding:1.2mm 2mm;border:0.4px solid #c5d5e8">Standard</td>
      <td style="padding:1.2mm 2mm;border:0.4px solid #c5d5e8">${p.method||'ASTM D6913-17'}</td>
      <td style="background:#e8f0fa;font-weight:700;color:#1A3A6B;padding:1.2mm 2mm;border:0.4px solid #c5d5e8">Environment</td>
      <td style="padding:1.2mm 2mm;border:0.4px solid #c5d5e8">${p.env}</td>
    </tr>
    ${mode!=='simple'?`<tr>
      <td style="background:#e8f0fa;font-weight:700;color:#1A3A6B;padding:1.2mm 2mm;border:0.4px solid #c5d5e8">Separation 1</td>
      <td style="padding:1.2mm 2mm;border:0.4px solid #c5d5e8">${D.sep1Str}</td>
      <td style="background:#e8f0fa;font-weight:700;color:#1A3A6B;padding:1.2mm 2mm;border:0.4px solid #c5d5e8">S, Md</td>
      <td style="padding:1.2mm 2mm;font-weight:700;border:0.4px solid #c5d5e8">${D.smdStr}</td>
    </tr>
    ${mode==='double'?`<tr style="background:#f5f8ff">
      <td style="background:#e8f0fa;font-weight:700;color:#1A3A6B;padding:1.2mm 2mm;border:0.4px solid #c5d5e8">Separation 2</td>
      <td style="padding:1.2mm 2mm;border:0.4px solid #c5d5e8">${D.sep2Str}</td>
      <td style="background:#e8f0fa;font-weight:700;color:#1A3A6B;padding:1.2mm 2mm;border:0.4px solid #c5d5e8">1st CSCF</td>
      <td style="padding:1.2mm 2mm;font-weight:700;color:#5B2D8E;border:0.4px solid #c5d5e8">${D.cscf1Str}</td>
    </tr>`:''}` : ''}
  </table>

  <!-- ══ TWO-COLUMN: TABLE + CHART ══ -->
  <div style="display:flex;gap:3mm;margin-bottom:2mm">

    <!-- LEFT: Sieve Table -->
    <div style="flex:1;min-width:0">
      ${secH('▌ 2 — SIEVE ANALYSIS DATA TABLE','1A3A6B')}
      <table style="width:100%;border-collapse:collapse;font-size:7pt">
        <thead>
          <tr style="background:#d0dff0">
            <th style="border:0.4px solid #aac;padding:1.2mm;text-align:center;font-weight:700;color:#1A3A6B">Sieve</th>
            <th style="border:0.4px solid #aac;padding:1.2mm;text-align:center;font-weight:700;color:#1A3A6B">mm</th>
            <th style="border:0.4px solid #aac;padding:1.2mm;text-align:center;font-weight:700;color:#1A3A6B">CMR (g)</th>
            <th style="border:0.4px solid #aac;padding:1.2mm;text-align:center;font-weight:700;color:#1A3A6B">% Pass</th>
          </tr>
        </thead>
        <tbody>${sieveHTML}</tbody>
      </table>
    </div>

    <!-- RIGHT: Chart -->
    <div style="flex:1.4;min-width:0">
      ${secH('▌ 3 — GRAIN SIZE DISTRIBUTION CURVE','1A3A6B')}
      <div style="border:0.4px solid #c5d5e8;background:#fafcff">
        <div id="irm_chartDiv" style="width:100%;height:68mm"></div>
      </div>
    </div>

  </div>

  <!-- ══ RESULTS ROW: COEFFICIENTS | FRACTIONS | ATTERBERG ══ -->
  <div style="display:flex;gap:2mm;margin-bottom:2mm">

    <!-- Gradation Coefficients -->
    <div style="flex:1.3;min-width:0">
      ${secH('▌ 4 — GRADATION COEFFICIENTS','1F6B3A')}
      <table style="width:100%;border-collapse:collapse;font-size:7pt">
        <tr style="background:#e8f5f0">
          ${['D₁₀','D₃₀','D₆₀','Cᵤ','Cc'].map(h=>`<th style="border:0.4px solid #b0d8c0;padding:1mm;text-align:center;color:#1F6B3A">${h}</th>`).join('')}
        </tr>
        <tr>
          ${[grd.d10,grd.d30,grd.d60,grd.cu,grd.cc].map(v=>`<td style="border:0.4px solid #b0d8c0;padding:1.5mm;text-align:center;font-weight:800;color:#1A3A6B;background:#f6fcf8">${v}</td>`).join('')}
        </tr>
        <tr>
          <td colspan="5" style="border:0.4px solid #b0d8c0;padding:1.2mm;text-align:center;font-size:6.5pt;font-weight:700;background:#e8faf0;color:${grd.chk.includes('Well')?'#1F6B3A':'#c62828'}">${grd.chk.replace(/[✅❌⚠️]/g,'').trim()||'—'}</td>
        </tr>
      </table>
    </div>

    <!-- Particle Fractions -->
    <div style="flex:1;min-width:0">
      ${secH('▌ 5 — PARTICLE FRACTIONS','8B4500')}
      <table style="width:100%;border-collapse:collapse;font-size:7pt;height:90%">
        <tr>
          <td style="border:0.4px solid #e0c080;padding:1.5mm;text-align:center;background:#fffde7">
            <div style="font-size:6pt;color:#aaa">Gravel %</div>
            <div style="font-size:11pt;font-weight:900;color:#1A3A6B">${grd.gravel}</div>
          </td>
        </tr>
        <tr>
          <td style="border:0.4px solid #e0c080;padding:1.5mm;text-align:center;background:#f0fff4">
            <div style="font-size:6pt;color:#aaa">Sand %</div>
            <div style="font-size:11pt;font-weight:900;color:#1F6B3A">${grd.sand}</div>
          </td>
        </tr>
        <tr>
          <td style="border:0.4px solid #e0c080;padding:1.5mm;text-align:center;background:#fff8f0">
            <div style="font-size:6pt;color:#aaa">Fines %</div>
            <div style="font-size:11pt;font-weight:900;color:#8B4500">${grd.fines}</div>
          </td>
        </tr>
      </table>
    </div>

    <!-- Atterberg (if available) -->
    ${att.ll !== '—' ? `<div style="flex:1.2;min-width:0">${attSection}</div>` : ''}

  </div>

  <!-- ══ SOIL CLASSIFICATION ══ -->
  ${secH('▌ 6 — SOIL CLASSIFICATION','5B2D8E')}
  <table style="width:100%;border-collapse:collapse;font-size:7.5pt;margin-bottom:2mm">
    <thead>
      <tr style="background:#ede0ff">
        <th style="border:0.4px solid #c8b0e8;padding:1.2mm 2mm;color:#5B2D8E;width:30%">Classification System</th>
        <th style="border:0.4px solid #c8b0e8;padding:1.2mm 2mm;color:#5B2D8E;width:12%;text-align:center">Symbol</th>
        <th style="border:0.4px solid #c8b0e8;padding:1.2mm 2mm;color:#5B2D8E">Group Description</th>
      </tr>
    </thead>
    <tbody>
      <tr style="background:#faf5ff">
        <td style="border:0.4px solid #c8b0e8;padding:1.5mm 2mm;font-weight:700;color:#5B2D8E">USCS &nbsp;<span style="font-weight:400;font-size:6pt;color:#999">(ASTM D2487)</span></td>
        <td style="border:0.4px solid #c8b0e8;padding:1mm;text-align:center"><span style="background:#5B2D8E;color:#fff;font-size:11pt;font-weight:900;padding:2px 8px;border-radius:4px">${cls.uscsSymbol}</span></td>
        <td style="border:0.4px solid #c8b0e8;padding:1.5mm 2mm">${cls.uscsName}</td>
      </tr>
      <tr style="background:#fff8f0">
        <td style="border:0.4px solid #c8b0e8;padding:1.5mm 2mm;font-weight:700;color:#8B4500">AASHTO &nbsp;<span style="font-weight:400;font-size:6pt;color:#999">(M145)</span></td>
        <td style="border:0.4px solid #c8b0e8;padding:1mm;text-align:center"><span style="background:#8B4500;color:#fff;font-size:11pt;font-weight:900;padding:2px 8px;border-radius:4px">${cls.aashtoSymbol}</span></td>
        <td style="border:0.4px solid #c8b0e8;padding:1.5mm 2mm">${cls.aashtoName}</td>
      </tr>
    </tbody>
  </table>

  <!-- ══ AUTHORIZATION ══ -->
  ${secH('▌ 7 — AUTHORIZATION','1A3A6B')}
  <table style="width:100%;border-collapse:collapse;font-size:7.5pt;margin-bottom:1mm">
    <tr>
      ${[['Quality Manager','1A3A6B'],['Technical Manager','1F6B3A'],['Independent Reviewer (ISO 17025)','5B2D8E']].map(([title,col])=>`
      <td style="width:33%;border:0.4px solid #c5d5e8;padding:1.5mm 2mm;vertical-align:top">
        <div style="font-weight:700;color:#${col};text-align:center;border-bottom:0.4px solid #dde;padding-bottom:1mm;margin-bottom:1.5mm;font-size:8pt">${title}</div>
        <div style="font-size:7pt;color:#555;margin-top:1mm">Name: <span style="border-bottom:0.4px solid #999;display:inline-block;width:28mm">&nbsp;</span></div>
        <div style="font-size:7pt;color:#555;margin-top:1.5mm">Signature: <span style="border-bottom:0.4px solid #999;display:inline-block;width:22mm">&nbsp;</span></div>
        <div style="font-size:7pt;color:#555;margin-top:1.5mm">Date: <span style="border-bottom:0.4px solid #999;display:inline-block;width:28mm">&nbsp;</span></div>
      </td>`).join('')}
    </tr>
  </table>
  <div style="font-size:6pt;color:#aaa;text-align:center;padding-top:1mm;border-top:0.4px solid #eee">
    Generated by ASTM D6913-17 Calculator &nbsp;|&nbsp; ${D.sieveTypeStr} &nbsp;|&nbsp; ${today}
  </div>

  </div>`;
}


/* ══════════════════════════════════════════════
   _getReportData — shared data collector for all modes
   ══════════════════════════════════════════════ */
function _getReportData(mode){
  const p   = _getProjectInfo();
  const today = new Date().toLocaleDateString('en-GB');
  const gt  = id => (document.getElementById(id)?.textContent||'').trim()||'—';
  const gv  = id => (document.getElementById(id)?.value||'').trim();

  /* ── Sieving type & params ── */
  let sieveTypeStr='Simple Sieve Analysis', sep1Str='N/A', sep2Str='N/A';
  let smdStr='—', subsStr='—', cscf1Str='—', cscf2Str='N/A';
  if(mode==='double'){
    sieveTypeStr='Composite Sieving — Double Separation';
    const e1=document.getElementById('sep1'), e2=document.getElementById('sep2');
    sep1Str=e1?e1.options[e1.selectedIndex]?.text||'—':'—';
    sep2Str=e2?e2.options[e2.selectedIndex]?.text||'—':'—';
    smdStr=gt('smd_disp'); subsStr=gt('subs1md_disp');
    cscf1Str=gt('cscf1_val'); cscf2Str=gt('cscf2_val');
  } else if(mode==='single'){
    sieveTypeStr='Composite Sieving — Single Separation';
    const e1=document.getElementById('s1_sep');
    sep1Str=e1?e1.options[e1.selectedIndex]?.text||'—':'—';
    smdStr=gt('s1_smd_disp'); subsStr=gt('s1_fpmd_disp');
    cscf1Str=gt('s1_cscf_val');
  } else {
    smdStr=(gv('ss_total')||'—')+' g';
    const w=gv('ss_washed'); subsStr=w?w+' g':'N/A';
  }

  /* ── Sieve rows ── */
  const lblMap={75:'3"',63:'2½"',50:'2"',37.5:'1½"',25:'1"',19:'¾"',9.5:'⅜"',4.75:'No.4',2:'No.10',0.425:'No.40',0.15:'No.100',0.075:'No.200'};
  let sieveRows=[];
  if(mode==='simple'){
    SS_SIEVES.forEach(s=>{
      if(_trimOn('chkTrim_ss') && s.mm>_ssTopMm()) return;
      const ppEl=document.getElementById(s.pp);
      const inpEl=document.getElementById(s.id);
      const ppV=ppEl?.textContent||'—';
      const raw=parseFloat(inpEl?.value);
      const crV=(!isNaN(raw)&&raw>0)?raw.toFixed(1)+' g':'—';
      if(ppV==='—'&&crV==='—') return;
      sieveRows.push([lblMap[s.mm]||s.mm, s.mm, crV, ppV]);
    });
    const _ssPanV = parseFloat(document.getElementById('ss_pan')?.value);
    const _ssTotV = parseFloat(document.getElementById('ss_total')?.value);
    if(!isNaN(_ssPanV) && _ssPanV > 0 && !isNaN(_ssTotV) && _ssTotV > 0){
      sieveRows.push(['Pan', '-', _ssPanV.toFixed(1)+' g', Math.max(0, 100 - (_ssPanV/_ssTotV)*100).toFixed(1)+'%']);
    }
  } else {
    const bodyId=mode==='double'?'summaryBody':'s1_summaryBody';
    const body=document.getElementById(bodyId);
    if(body) body.querySelectorAll('tr').forEach(tr=>{
      const tds=tr.querySelectorAll('td');
      if(tds.length>=4) sieveRows.push([tds[0].innerText.trim(),tds[1].innerText.trim(),tds[2].innerText.trim(),tds[3].innerText.trim()]);
    });
  }

  /* ── Classification ── */
  const cls = _collectClassification(mode);

  /* ── Atterberg ── */
  const att = _getAtterberg(mode);

  /* ── D-values & fractions ── */
  const dIds = mode==='double'?['d10_val','d30_val','d60_val','cu_val','cc_val','cucc_check']:
               mode==='single'?['s1_d10_val','s1_d30_val','s1_d60_val','s1_cu_val','s1_cc_val','s1_cucc_check']:
               ['ss_d10','ss_d30','ss_d60','ss_cu','ss_cc','ss_gradcheck'];
  const [d10,d30,d60,cu,cc,chk] = dIds.map(id=>gt(id));
  const GFn = mode==='double'?getCombinedPassing:mode==='single'?s1_getCombinedPassing:ss_getPass;
  const p475=GFn(4.75), p075=GFn(0.075);
  const gravel=(!isNaN(p475)&&!isNaN(p075))?(100-p475).toFixed(1)+'%':'—';
  const sand  =(!isNaN(p475)&&!isNaN(p075))?(p475-p075).toFixed(1)+'%':'—';
  const fines =!isNaN(p075)?p075.toFixed(1)+'%':'—';

  return {p, today, sieveTypeStr, sep1Str, sep2Str, smdStr, subsStr, cscf1Str, cscf2Str,
          sieveRows, cls, att, grd:{d10,d30,d60,cu,cc,chk,gravel,sand,fines}};
}



/* ── Report style helpers (LTR) ── */
function _tdSt(){ return 'border:0.5px solid #ccc;padding:0.8mm 1.5mm;text-align:left;direction:ltr'; }
function _thSt(col){ return `font-weight:700;color:#${col};padding:0.8mm 1.5mm;border:0.5px solid #ccc;background:#f0f4ff;text-align:left;direction:ltr;white-space:nowrap`; }
function _thC(col){ return `font-weight:700;color:#${col};padding:0.8mm 1.5mm;border:0.5px solid #ccc;background:#f0f4ff;text-align:center;direction:ltr`; }
function _tdC(extra){ return `border:0.5px solid #ccc;padding:0.8mm 1.5mm;text-align:center;direction:ltr;${extra||''}`; }

function _extractClassHTML(uscsBox, aashtoBox, mode){
  /* ── Read symbol + name from DOM ── */
  let uscsSymbol='—', uscsName='—', aashtoSymbol='—', aashtoName='—';
  if(uscsBox){
    const badge=uscsBox.querySelector('.class-badge');
    const name=uscsBox.querySelector('.class-name');
    if(badge) uscsSymbol=badge.textContent.trim();
    if(name)  uscsName=name.textContent.trim();
    else if(!badge) uscsName=uscsBox.textContent.trim();
  }
  if(aashtoBox){
    const ab=aashtoBox.querySelector('.class-badge');
    const an=aashtoBox.querySelector('.class-name');
    if(ab) aashtoSymbol=ab.textContent.trim();
    if(an) aashtoName=an.textContent.trim();
  }

  /* ── Get full USCS group name via getUSCSGroupName ── */
  /* Determine which getFn and LL/PL to use based on mode */
  const _mode = mode || _lastCalcMode || 'double';
  let _getFn, _ll, _pl;
  if(_mode==='double'){
    _getFn = getCombinedPassing;
    _ll = parseFloat(document.getElementById('ll')?.value);
    _pl = parseFloat(document.getElementById('pl')?.value);
  } else if(_mode==='single'){
    _getFn = s1_getCombinedPassing;
    _ll = parseFloat(document.getElementById('s1_ll')?.value);
    _pl = parseFloat(document.getElementById('s1_pl')?.value);
  } else {
    _getFn = ss_getPass;
    _ll = parseFloat(document.getElementById('ss_ll')?.value);
    _pl = parseFloat(document.getElementById('ss_pl')?.value);
  }

  /* Full group name computed by uscsClassify (ASTM D2487) */
  { const _f=_uscsPendingFix(uscsSymbol,uscsName); uscsSymbol=_f.sym; uscsName=_f.name; }
  let uscsFullDesc = uscsName;
  if(_uscsLast[_mode] && _uscsLast[_mode].symbol===uscsSymbol && _uscsLast[_mode].name) uscsFullDesc=_uscsLast[_mode].name;

  /* ── AASHTO description ── */
  const AASHTO_DESC = {
    'A-1-a':'Well-graded gravel / stone',
    'A-1-b':'Coarse sand / gravel',
    'A-2-4':'Silty or clayey gravel & sand (LL≤40, PI≤10)',
    'A-2-5':'Silty or clayey gravel & sand (LL>40, PI≤10)',
    'A-2-6':'Silty or clayey gravel & sand (LL≤40, PI>10)',
    'A-2-7':'Silty or clayey gravel & sand (LL>40, PI>10)',
    'A-3' :'Fine sand (non-plastic)',
    'A-4' :'Silty soil (LL≤40, PI≤10)',
    'A-5' :'Silty soil (LL>40, PI≤10)',
    'A-6' :'Clayey soil (LL≤40, PI>10)',
    'A-7-5':'Clayey soil (elastic)',
    'A-7-6':'Clayey soil (plastic)',
  };
  function resolveDual(sym, map, domName){
    if(!sym||sym==='—') return domName||'—';
    if(map[sym]) return map[sym];
    if(sym.includes('/')){
      return sym.split('/').map(p=>map[p.trim()]||p.trim()).join(' / ');
    }
    return domName||sym;
  }
  const aashtoFullDesc = resolveDual(aashtoSymbol, AASHTO_DESC, aashtoName);

  const symStyle=`font-size:13pt;font-weight:900;padding:2px 10px;border-radius:5px;display:inline-block;letter-spacing:1px`;
  return `
  <table style="width:100%;border-collapse:collapse;font-size:7.5pt;direction:ltr">
    <thead>
      <tr style="background:#e8d5f5">
        <th style="${_thC('5B2D8E')};width:35%">Classification System</th>
        <th style="${_thC('5B2D8E')};width:15%">Symbol</th>
        <th style="${_thC('5B2D8E')}">Description</th>
      </tr>
    </thead>
    <tbody>
      <tr style="background:#faf5ff">
        <td style="${_tdSt()};font-weight:700;color:#5B2D8E">USCS &nbsp;<span style="font-weight:400;font-size:6.5pt;color:#888">(ASTM D2487)</span></td>
        <td style="${_tdC()};padding:1.5mm 2mm"><span style="${symStyle};background:#5B2D8E;color:#fff">${uscsSymbol}</span></td>
        <td style="${_tdSt()}">${uscsFullDesc}</td>
      </tr>
      <tr style="background:#fff8f0">
        <td style="${_tdSt()};font-weight:700;color:#8B4500">AASHTO &nbsp;<span style="font-weight:400;font-size:6.5pt;color:#888">(M145)</span></td>
        <td style="${_tdC()};padding:1.5mm 2mm"><span style="${symStyle};background:#8B4500;color:#fff">${aashtoSymbol}</span></td>
        <td style="${_tdSt()}">${aashtoFullDesc}</td>
      </tr>
    </tbody>
  </table>`;
}

function _dRow(d10id,d30id,d60id,cuid,ccid,chkid){
  const g=id=>document.getElementById(id)?.textContent||'—';
  const d10=g(d10id), d30=g(d30id), d60=g(d60id), cu=g(cuid), cc=g(ccid), chk=g(chkid);
  const gradColor = chk.includes('Well')?'#1F6B3A':'#c62828';
  return `
  <tr style="background:#f0f4ff">
    <th style="${_thC('1F6B3A')}">D₁₀ (mm)</th>
    <th style="${_thC('1F6B3A')}">D₃₀ (mm)</th>
    <th style="${_thC('1F6B3A')}">D₆₀ (mm)</th>
    <th style="${_thC('8B4500')}">Cᵤ</th>
    <th style="${_thC('8B4500')}">Cc</th>
    <th style="${_thC('1A3A6B')}">Gradation</th>
  </tr>
  <tr style="background:#fafffe">
    <td style="${_tdC('font-weight:700')}">${d10}</td>
    <td style="${_tdC('font-weight:700')}">${d30}</td>
    <td style="${_tdC('font-weight:700')}">${d60}</td>
    <td style="${_tdC('font-weight:700')}">${cu}</td>
    <td style="${_tdC('font-weight:700')}">${cc}</td>
    <td style="${_tdC('font-weight:700;font-size:6.5pt')};color:${gradColor}">${chk}</td>
  </tr>`;
}

function _extractClassHTML_simple(ssBox){
  let uscsSymbol='--',aashtoSymbol='--',aashtoName='--';
  if(ssBox){
    const badge=ssBox.querySelector('span[style*="border-radius"]');
    if(badge) uscsSymbol=badge.textContent.trim();
    const aashtoDiv=ssBox.querySelector('div[style*="fff3e0"]');
    if(aashtoDiv){
      const txt=aashtoDiv.textContent.trim();
      const m=txt.match(/AASHTO:\s*(A-[\w-]+)/);
      if(m) aashtoSymbol=m[1];
      aashtoName=txt.replace(/^AASHTO:\s*/,'');
    }
  }
  const ll=parseFloat(document.getElementById('ss_ll')?.value);
  const pl=parseFloat(document.getElementById('ss_pl')?.value);
  let uscsFullDesc=uscsSymbol;
  if(_uscsLast.simple&&_uscsLast.simple.symbol===uscsSymbol&&_uscsLast.simple.name) uscsFullDesc=_uscsLast.simple.name;
  const AD={'A-1-a':'Well-graded gravel / stone','A-1-b':'Coarse sand / gravel','A-2-4':'Silty/clayey gravel and sand (LL<=40, PI<=10)','A-2-5':'Silty/clayey gravel and sand (LL>40, PI<=10)','A-2-6':'Silty/clayey gravel and sand (LL<=40, PI>10)','A-2-7':'Silty/clayey gravel and sand (LL>40, PI>10)','A-3':'Fine sand (non-plastic)','A-4':'Silty soil (LL<=40, PI<=10)','A-5':'Silty soil (LL>40, PI<=10)','A-6':'Clayey soil (LL<=40, PI>10)','A-7-5':'Clayey soil (elastic)','A-7-6':'Clayey soil (plastic)'};
  const aFull=AD[aashtoSymbol]||aashtoName||'--';
  const ss='font-size:13pt;font-weight:900;padding:2px 10px;border-radius:5px;display:inline-block;letter-spacing:1px';
  return '<table style="width:100%;border-collapse:collapse;font-size:7.5pt;direction:ltr"><thead><tr style="background:#e8d5f5"><th style="font-weight:700;color:#5B2D8E;padding:0.8mm 1.5mm;border:0.5px solid #ccc;background:#f0f4ff;text-align:center;direction:ltr;width:35%">Classification System</th><th style="font-weight:700;color:#5B2D8E;padding:0.8mm 1.5mm;border:0.5px solid #ccc;background:#f0f4ff;text-align:center;direction:ltr;width:15%">Symbol</th><th style="font-weight:700;color:#5B2D8E;padding:0.8mm 1.5mm;border:0.5px solid #ccc;background:#f0f4ff;text-align:center;direction:ltr">Group Name (ASTM D2487)</th></tr></thead><tbody><tr style="background:#faf5ff"><td style="border:0.5px solid #ccc;padding:0.8mm 1.5mm;text-align:left;direction:ltr;font-weight:700;color:#5B2D8E">USCS (ASTM D2487)</td><td style="border:0.5px solid #ccc;padding:0.8mm 1.5mm;text-align:center;direction:ltr;padding:1.5mm 2mm"><span style="'+ss+';background:#5B2D8E;color:#fff">'+uscsSymbol+'</span></td><td style="border:0.5px solid #ccc;padding:0.8mm 1.5mm;text-align:left;direction:ltr">'+uscsFullDesc+'</td></tr><tr style="background:#fff8f0"><td style="border:0.5px solid #ccc;padding:0.8mm 1.5mm;text-align:left;direction:ltr;font-weight:700;color:#8B4500">AASHTO (M145)</td><td style="border:0.5px solid #ccc;padding:0.8mm 1.5mm;text-align:center;direction:ltr;padding:1.5mm 2mm"><span style="'+ss+';background:#8B4500;color:#fff">'+aashtoSymbol+'</span></td><td style="border:0.5px solid #ccc;padding:0.8mm 1.5mm;text-align:left;direction:ltr">'+aFull+'</td></tr></tbody></table>';
}

function _renderIRMChart(mode){
  if(!window.Plotly) return;
  const div = document.getElementById('irm_chartDiv');
  if(!div) return;

  let data=[];
  if(mode==='double')  data=[...(_gradData||[])];
  else if(mode==='single') data=[...(_s1GradData||[])];
  else data=[...(_ssGradData||[])];

  if(!data.length){
    div.innerHTML='<div style="text-align:center;color:#aaa;padding:30px;font-size:8pt">نفّذ الحساب أولاً</div>';
    return;
  }
  data.sort((a,b)=>b.mm-a.mm);

  const sieveRefs=[{mm:75,l:'3"'},{mm:19,l:'¾"'},{mm:9.5,l:'⅜"'},{mm:4.75,l:'No.4'},{mm:2,l:'No.10'},{mm:0.425,l:'No.40'},{mm:0.075,l:'No.200'}];
  const vShapes=sieveRefs.map(s=>({type:'line',x0:s.mm,x1:s.mm,y0:0,y1:100,line:{color:'#ddd',dash:'dot',width:1}}));
  const hShapes=[10,30,60,90].map(y=>({type:'line',x0:0.04,x1:150,y0:y,y1:y,line:{color:'#e8e8e8',dash:'dot',width:1}}));
  const colors = {double:'#5B2D8E', single:'#1A3A6B', simple:'#1F6B3A'};
  if(_reportStyle===3){ _renderIRMChartClassic(mode, div, data); return; }
  if(_reportStyle===4){ _renderIRMChartLab(mode, div, data); return; }
  const trace={
    x:data.map(d=>d.mm), y:data.map(d=>d.pass),
    text:data.map(d=>_ppR(d.pass)+'%'),
    mode:'lines+markers+text', textposition:'top center',
    textfont:{size:8,color:colors[mode]||'#333'},
    line:{color:colors[mode]||'#333',width:2.5},
    marker:{size:7,color:'#1F6B3A'},
    hovertemplate:'%{x} mm<br>%{y:.1f}%<extra></extra>', name:''
  };
  let dxD10=NaN, dxD30=NaN, dxD60=NaN;
  if(mode==='double'){ dxD10=_D10; dxD30=_D30; dxD60=_D60; }
  else if(mode==='single'){ dxD10=_s1D10; dxD30=_s1D30; dxD60=_s1D60; }
  else { dxD10=(_ssDx||{}).D10||NaN; dxD30=(_ssDx||{}).D30||NaN; dxD60=(_ssDx||{}).D60||NaN; }
  const dxOvIRM = _makeDxOverlay(dxD10, dxD30, dxD60, 150, 0.04);

  const layout={
    margin:{l:45,r:10,t:15,b:50},
    paper_bgcolor:'#fff', plot_bgcolor:'#fafafa',
    xaxis:{type:'log',autorange:false,range:[2.18,-1.40],gridcolor:'#eee',zeroline:false,
      tickvals:[75,50,25,19,9.5,4.75,2,0.425,0.075],
      ticktext:['75','50','25','19','9.5','4.75','2','0.425','0.075'],
      tickangle:-45, tickfont:{size:8}, title:{text:'Particle Size (mm)',font:{size:9}}},
    yaxis:{range:[-6,110],gridcolor:'#eee',zeroline:true,tickfont:{size:8},title:{text:'% Passing',font:{size:9}}},
    shapes:[...vShapes,...hShapes,...dxOvIRM.shapes],
    annotations:[...dxOvIRM.annotations],
    showlegend:false
  };
  const paint=()=>{
    try{
      const fl=div._fullLayout;
      if(!div.isConnected || !fl || !fl._size || !(fl._size.w>40)) return;
      Plotly.relayout(div,{annotations:buildAnnotations(fl._size.w)});
    }catch(e){}
  };
  Plotly.react(div,[trace],layout,{responsive:true,displayModeBar:false})
    .then(()=>{ paint(); setTimeout(paint,350); })
    .catch(()=>{});
  if(typeof window!=='undefined'){
    if(window.__r4Paint) window.removeEventListener('resize',window.__r4Paint);
    window.__r4Paint=()=>setTimeout(paint,250);
    window.addEventListener('resize',window.__r4Paint);
  }
}


/* ── Style 3 (Classic): pure black & white gradation chart ── */
function _renderIRMChartClassic(mode, div, data){
  const K='#000000';
  /* hide repeated labels over consecutive 100% points */
  const labels=data.map((d,i)=>{
    const is100=d.pass>=99.95;
    const prev100=i>0 && data[i-1].pass>=99.95;
    return (is100&&prev100)?'':_ppR(d.pass);
  });
  const trace={
    x:data.map(d=>d.mm), y:data.map(d=>d.pass), text:labels,
    mode:'lines+markers+text', textposition:'top center', cliponaxis:false,
    textfont:{size:8,color:K,family:'Georgia, Times New Roman, serif'},
    line:{color:K,width:2.2,shape:'spline',smoothing:0.6}, marker:{size:5,color:K},
    hovertemplate:'%{x} mm<br>%{y:.1f}%<extra></extra>', name:''
  };
  let d10=NaN,d30=NaN,d60=NaN;
  if(mode==='double'){ d10=_D10; d30=_D30; d60=_D60; }
  else if(mode==='single'){ d10=_s1D10; d30=_s1D30; d60=_s1D60; }
  else { d10=(_ssDx||{}).D10||NaN; d30=(_ssDx||{}).D30||NaN; d60=(_ssDx||{}).D60||NaN; }
  const shapes=[], annotations=[];
  [[d10,10,'D10'],[d30,30,'D30'],[d60,60,'D60']].forEach(([val,pct,lbl])=>{
    if(isNaN(val)||val<=0) return;
    shapes.push({type:'line',xref:'x',yref:'y',x0:val,x1:val,y0:0,y1:pct,line:{color:K,dash:'dash',width:1.1}});
    shapes.push({type:'line',xref:'x',yref:'y',x0:150,x1:val,y0:pct,y1:pct,line:{color:K,dash:'dash',width:1.1}});
    annotations.push({x:Math.log10(val),y:0,xref:'x',yref:'y',showarrow:true,arrowhead:2,arrowsize:.9,arrowwidth:1.1,arrowcolor:K,ax:0,ay:-16,text:''});
    annotations.push({x:Math.log10(150),y:pct,xref:'x',yref:'y',showarrow:false,xanchor:'left',yshift:7,
      text:lbl,font:{size:8,color:K,family:'Georgia, Times New Roman, serif'}});
  });
  const F={family:'Georgia, Times New Roman, serif',color:K};
  const layout={
    margin:{l:42,r:10,t:10,b:48}, paper_bgcolor:'#FFFFFF', plot_bgcolor:'#FFFFFF', font:F,
    xaxis:{type:'log',autorange:false,range:[2.18,-2.1],gridcolor:'#CCCCCC',gridwidth:1,zeroline:false,
      showline:true,mirror:true,linecolor:K,linewidth:1,
      minor:{showgrid:true,gridcolor:'#DDDDDD',ticks:''},
      tickvals:[100,50,19,9.5,4.75,2,0.425,0.075,0.01],
      ticktext:['100','50','19','9.5','4.75','2','0.425','0.075','0.01'],
      tickfont:{size:8,color:K}, title:{text:'Coarse ← Particle Size (mm) → Fine',font:{size:8,color:K}}},
    yaxis:{range:[0,100],tickvals:[0,20,40,60,80,100],gridcolor:'#CCCCCC',zeroline:false,
      showline:true,mirror:true,linecolor:K,linewidth:1,tickfont:{size:8,color:K},
      title:{text:'% Passing',font:{size:8,color:K}}},
    shapes, annotations, showlegend:false
  };
  const paint=()=>{
    try{
      const fl=div._fullLayout;
      if(!div.isConnected || !fl || !fl._size || !(fl._size.w>40)) return;
      Plotly.relayout(div,{annotations:buildAnnotations(fl._size.w)});
    }catch(e){}
  };
  Plotly.react(div,[trace],layout,{responsive:true,displayModeBar:false})
    .then(()=>{ paint(); setTimeout(paint,350); })
    .catch(()=>{});
  if(typeof window!=='undefined'){
    if(window.__r4Paint) window.removeEventListener('resize',window.__r4Paint);
    window.__r4Paint=()=>setTimeout(paint,250);
    window.addEventListener('resize',window.__r4Paint);
  }
}

/* ══════════════════════════════════════════════
   REPORT STYLE 3 — Classic (black & white, double frame)
   ══════════════════════════════════════════════ */
function _buildA4HTML_v3(mode){
  const D=_getReportData(mode);
  const p=D.p, att=D.att, grd=D.grd, cls=D.cls;
  const esc=s=>String(s==null?'—':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  const B='0.5px solid #000';
  const SER="font-family:Georgia,'Times New Roman',serif;color:#000;";
  const lab=(t,extra)=>`<td style="border:${B};background:#F2F2F2;padding:1.2mm 1.8mm;font-size:7.5pt;${extra||''}">${t}</td>`;
  const val=(t,extra)=>`<td style="border:${B};padding:1.2mm 1.8mm;font-size:7.5pt;font-weight:700;${extra||''}">${esc(t)}</td>`;
  const bar=(t,cs)=>`<tr><td ${cs?'colspan="'+cs+'"':''} style="border:${B};background:#E6E6E6;text-align:center;font-weight:700;font-size:8.5pt;padding:1.2mm;letter-spacing:.3px">${t}</td></tr>`;

  /* separation / S,Md / CSCF */
  let sepTxt='N/A';
  if(mode==='double') sepTxt=esc(D.sep1Str)+' / '+esc(D.sep2Str);
  else if(mode==='single') sepTxt=esc(D.sep1Str);
  const cscfTxt=mode==='double'?(D.cscf1Str+' / '+D.cscf2Str):mode==='single'?D.cscf1Str:'N/A';

  const info=`
  <table style="width:100%;border-collapse:collapse;table-layout:fixed;margin-bottom:3mm">
    <colgroup><col style="width:16%"><col style="width:34%"><col style="width:16%"><col style="width:34%"></colgroup>
    ${bar('PROJECT &amp; TEST INFORMATION',4)}
    <tr>${lab('Client')}${val(p.client)}${lab('Sample No.')}${val(p.sampleNo)}</tr>
    <tr>${lab('Project')}${val(p.project)}${lab('Test Date')}${val(p.testDate)}</tr>
    <tr>${lab('Location')}${val(p.location)}${lab('Technician')}${val(p.tech)}</tr>
    <tr>${lab('Method')}${val(p.method)}${lab('Separation')}<td style="border:${B};padding:1.2mm 1.8mm;font-size:7.5pt;font-weight:700">${sepTxt}</td></tr>
    <tr>${lab('S,Md')}${val(D.smdStr)}${lab('CSCF')}${val(cscfTxt)}</tr>
  </table>`;

  /* sieve rows (+ Pan row if absent) */
  const rows=D.sieveRows.slice();
  if(!rows.some(r=>String(r[0]).trim().toLowerCase()==='pan')) rows.push(['Pan','-','—','—']);
  const sieveRows=rows.map(r=>{
    const isPan=String(r[0]).trim().toLowerCase()==='pan';
    const bg=isPan?'background:#E6E6E6;font-weight:700;':'';
    const td=(t,al)=>`<td style="border:${B};padding:1mm 1.5mm;text-align:${al};${bg}">${esc(t)}</td>`;
    return `<tr>${td(r[0],'left')}${td(r[1],'center')}${td(r[2],'center')}${td(r[3],'center')}</tr>`;
  }).join('');
  const th=t=>`<th style="border:${B};background:#E6E6E6;padding:1mm 1.5mm;font-size:7.5pt">${t}</th>`;
  const sieveTbl=`
  <table style="width:100%;border-collapse:collapse;font-size:7.5pt;table-layout:fixed">
    ${bar('SIEVE ANALYSIS DATA',4)}
    <tr>${th('Sieve')}${th('mm')}${th('CMR (g)')}${th('% Pass')}</tr>
    ${sieveRows}
  </table>`;
  const chartBox=`
  <table style="width:100%;border-collapse:collapse">
    ${bar('GRAIN SIZE DISTRIBUTION CURVE',1)}
    <tr><td style="border:${B};padding:0"><div id="irm_chartDiv" style="width:100%;height:82mm;background:#fff"></div></td></tr>
  </table>`;
  const middle=`
  <table style="width:100%;border-collapse:separate;border-spacing:3mm 0;margin:0 -3mm 3mm -3mm;table-layout:fixed;width:calc(100% + 6mm)">
    <tr><td style="width:44%;vertical-align:top;padding:0">${sieveTbl}</td><td style="width:56%;vertical-align:top;padding:0">${chartBox}</td></tr>
  </table>`;

  /* classification */
  let uscsDesc=cls.uscsName;
  if(typeof _uscsLast!=='undefined' && _uscsLast[mode] && _uscsLast[mode].symbol===cls.uscsSymbol && _uscsLast[mode].name) uscsDesc=_uscsLast[mode].name;
  const aashtoTxt=esc(cls.aashtoName)+((cls.aashtoGI&&cls.aashtoGI!=='—')?' ('+esc(cls.aashtoGI)+')':'');
  const sym=(s)=>`<div style="font-size:12pt;font-weight:900;letter-spacing:.5px">${esc(s)}</div>`;
  const cl=(t,cs)=>`<td colspan="${cs}" style="border:${B};background:#F2F2F2;text-align:center;padding:1.2mm;font-size:7.5pt;font-weight:700">${t}</td>`;
  const cv=(t,cs,ex)=>`<td colspan="${cs}" style="border:${B};text-align:center;padding:1.5mm;font-size:8pt;font-weight:700;${ex||''}">${t}</td>`;
  const summary=`
  <table style="width:100%;border-collapse:collapse;table-layout:fixed;margin-bottom:3mm">
    <colgroup>${'<col style="width:8.333%">'.repeat(12)}</colgroup>
    ${bar('SOIL CLASSIFICATION &amp; GRADATION SUMMARY',12)}
    <tr>${cl('USCS<br><span style="font-weight:400;font-size:6.5pt">(ASTM D2487)</span>',3)}${cl('AASHTO<br><span style="font-weight:400;font-size:6.5pt">(M 145)</span>',3)}${cl('Gravel',2)}${cl('Sand',2)}${cl('Fines',2)}</tr>
    <tr>${cv(sym(cls.uscsSymbol)+'<div style="font-weight:400;font-size:6.5pt">'+esc(uscsDesc)+'</div>',3)}${cv(sym(cls.aashtoSymbol)+'<div style="font-weight:400;font-size:6.5pt">'+aashtoTxt+'</div>',3)}${cv(esc(grd.gravel),2)}${cv(esc(grd.sand),2)}${cv(esc(grd.fines),2)}</tr>
    <tr>${['D10','D30','D60','Cu','Cc','LL','PL','PI'].map(t=>cl(t,1)).join('')}${cl('Gradation',4)}</tr>
    <tr>${[grd.d10,grd.d30,grd.d60,grd.cu,grd.cc,att.ll,att.pl,att.pi].map(t=>cv(esc(t),1)).join('')}${cv(esc(grd.chk),4,'font-size:7pt')}</tr>
  </table>`;

  const sig=t=>`<td style="border:${B};width:33.33%;padding:1.5mm 2mm 2mm 2mm;text-align:center;font-size:7.5pt;vertical-align:top;height:17mm">${t}<div style="border-bottom:0.5px solid #000;margin:9mm 8% 0 8%"></div></td>`;
  const auth=`
  <table style="width:100%;border-collapse:collapse;table-layout:fixed">
    ${bar('AUTHORIZATION',3)}
    <tr>${sig('Quality Manager')}${sig('Technical Manager')}${sig('Independent Reviewer')}</tr>
  </table>`;

  return `
  <div style="${SER}background:#fff;direction:ltr;text-align:left;border:2px solid #000;outline:1px solid #000;outline-offset:-4px;padding:5mm;font-size:7.5pt;line-height:1.25">
    <div style="border:1.5px solid #000;text-align:center;padding:2.5mm 2mm;margin-bottom:3mm">
      <div style="font-size:14pt;font-weight:900;letter-spacing:.4px">SOIL PARTICLE-SIZE DISTRIBUTION TEST REPORT</div>
      <div style="font-size:9.5pt;margin-top:.8mm">ASTM D6913-17</div>
      <div style="font-size:7pt;margin-top:.5mm">Report Date: ${esc(D.today)}</div>
    </div>
    ${info}
    ${middle}
    ${summary}
    ${auth}
  </div>`;
}


/* ══════════════════════════════════════════
   REPORT STYLE 2 — Clean Professional Layout
   Chart full-width | Data below side-by-side
   ══════════════════════════════════════════ */
/* ══════════════════════════════════════════════
   REPORT STYLE 2 — Emerald Professional
   Clean modern layout with teal/green accent
   ══════════════════════════════════════════════ */
function _buildA4HTML_v2(mode){
  const D = _getReportData(mode);
  const p = D.p; const today = D.today;
  const cls = D.cls; const att = D.att; const grd = D.grd;

  const sieveHTML = D.sieveRows.length ? D.sieveRows.map((r,i)=>`
    <tr style="background:${i%2===0?'#f4fbf7':'#fff'}">
      <td style="border:0.4px solid #a8d8b0;padding:1mm 1.5mm;font-weight:600;color:#0d5c36">${r[0]}</td>
      <td style="border:0.4px solid #a8d8b0;padding:1mm 1.5mm;text-align:center;color:#444">${r[1]}</td>
      <td style="border:0.4px solid #a8d8b0;padding:1mm 1.5mm;text-align:center;color:#444">${r[2]}</td>
      <td style="border:0.4px solid #a8d8b0;padding:1mm 1.5mm;text-align:center;font-weight:900;color:#0d5c36;font-size:8.5pt">${r[3]}</td>
    </tr>`).join('')
  : '<tr><td colspan="4" style="text-align:center;color:#bbb;padding:3mm;font-size:7pt">لا توجد بيانات</td></tr>';

  const S = (txt,bg,fg='ffffff') =>
    `<div style="background:#${bg};color:#${fg};font-size:6.5pt;font-weight:700;padding:1mm 3mm;letter-spacing:.7px;text-transform:uppercase">${txt}</div>`;

  const attBlock = att.ll!=='—' ? `
    ${S('Atterberg Limits — ASTM D4318','166534')}
    <table style="width:100%;border-collapse:collapse">
      <tr>
        <td style="border:0.4px solid #a8d8b0;padding:1.5mm;text-align:center;background:#f0faf4">
          <div style="font-size:5.5pt;color:#888;text-transform:uppercase;letter-spacing:.3px">Liquid Limit</div>
          <div style="font-size:12pt;font-weight:900;color:#166534">${att.ll}<span style="font-size:7pt">%</span></div>
        </td>
        <td style="border:0.4px solid #a8d8b0;padding:1.5mm;text-align:center;background:#f5f0ff">
          <div style="font-size:5.5pt;color:#888;text-transform:uppercase;letter-spacing:.3px">Plastic Limit</div>
          <div style="font-size:12pt;font-weight:900;color:#5B2D8E">${att.pl}<span style="font-size:7pt">%</span></div>
        </td>
        <td style="border:0.4px solid #a8d8b0;padding:1.5mm;text-align:center;background:#fafff5">
          <div style="font-size:5.5pt;color:#888;text-transform:uppercase;letter-spacing:.3px">Plasticity Index</div>
          <div style="font-size:12pt;font-weight:900;color:#0d5c36">${att.pi}<span style="font-size:7pt">%</span></div>
        </td>
      </tr>
      ${att.odRatio!=='—'?`<tr><td colspan="3" style="border:0.4px solid #a8d8b0;padding:.8mm;text-align:center;background:#fffde7;font-size:6pt;color:#8B4500">OD Ratio = <b>${att.odRatio}</b> &rarr; ${parseFloat(att.odRatio)<0.75?'⚠️ Organic':'✅ Inorganic'}</td></tr>`:''}
    </table>` : '';

  return `<div style="direction:ltr;font-family:Segoe UI,Tahoma,Arial,sans-serif;font-size:8pt;color:#222">

  <!-- ══ HEADER ══ -->
  <div style="display:flex;align-items:stretch;margin-bottom:2mm;border:0.4px solid #a8d8b0;border-radius:3px;overflow:hidden">
    <div style="background:linear-gradient(180deg,#0d5c36,#166534,#1F6B3A);padding:3mm 5mm;display:flex;flex-direction:column;justify-content:center;min-width:22mm">
      <div style="font-size:18pt;font-weight:900;color:#fff;line-height:1;letter-spacing:1px">GT</div>
      <div style="font-size:5.5pt;color:rgba(255,255,255,.7);margin-top:1mm;letter-spacing:.3px">GEO TESTING</div>
    </div>
    <div style="flex:1;padding:3mm 4mm;background:#f4fbf7">
      <div style="font-size:12pt;font-weight:900;color:#0d5c36;letter-spacing:.3px">SOIL PARTICLE-SIZE DISTRIBUTION</div>
      <div style="font-size:7.5pt;font-weight:600;color:#166534;margin-top:0.5mm">${D.sieveTypeStr}</div>
      <div style="font-size:7pt;color:#888;margin-top:0.5mm">ASTM D6913-17 &nbsp;|&nbsp; Report Date: <b>${today}</b></div>
    </div>
    <div style="background:#0d5c36;padding:3mm 4mm;display:flex;flex-direction:column;justify-content:center;text-align:right;min-width:28mm">
      <div style="font-size:7pt;color:rgba(255,255,255,.65);letter-spacing:.3px">Sample No.</div>
      <div style="font-size:11pt;font-weight:900;color:#fff">${p.sampleNo}</div>
      <div style="font-size:6pt;color:rgba(255,255,255,.5);margin-top:1mm">${p.testDate}</div>
    </div>
  </div>

  <!-- ══ PROJECT INFO (horizontal strip) ══ -->
  <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:1.5mm;margin-bottom:2mm">
    ${[['Client / العميل',p.client,'0d5c36'],['Project / المشروع',p.project,'0d5c36'],['Location / الموقع',p.location,'0d5c36'],['Technician / الفني',p.tech,'0d5c36']].map(([k,v,c])=>`
    <div style="border:0.4px solid #a8d8b0;border-radius:2px;overflow:hidden">
      <div style="background:#d1fae5;font-size:5.5pt;font-weight:700;color:#${c};padding:.5mm 1.5mm;letter-spacing:.3px">${k}</div>
      <div style="font-size:7pt;padding:1mm 1.5mm;background:#fff;min-height:5mm">${v}</div>
    </div>`).join('')}
  </div>

  ${mode!=='simple'?`
  <!-- ══ TEST PARAMS STRIP ══ -->
  <div style="display:grid;grid-template-columns:repeat(${mode==='double'?4:3},1fr);gap:1.5mm;margin-bottom:2mm">
    ${[
      ['Separation 1',D.sep1Str],
      ...(mode==='double'?[['Separation 2',D.sep2Str]]:[]),
      ['S, Md',D.smdStr],
      ['1st CSCF',D.cscf1Str]
    ].map(([k,v])=>`
    <div style="border:0.4px solid #a8d8b0;border-radius:2px;overflow:hidden">
      <div style="background:#d1fae5;font-size:5.5pt;font-weight:700;color:#0d5c36;padding:.5mm 1.5mm">${k}</div>
      <div style="font-size:7pt;padding:1mm 1.5mm;background:#fff;font-weight:600">${v}</div>
    </div>`).join('')}
  </div>`:''}

  <!-- ══ MAIN CONTENT: SIEVE TABLE | CHART ══ -->
  <div style="display:flex;gap:2.5mm;margin-bottom:2mm">

    <div style="flex:1;min-width:0">
      ${S('▌ Sieve Analysis Data Table','0d5c36')}
      <table style="width:100%;border-collapse:collapse;font-size:7pt">
        <thead><tr style="background:#bbf7d0">
          <th style="border:0.4px solid #a8d8b0;padding:1.2mm;font-weight:700;color:#0d5c36">Sieve</th>
          <th style="border:0.4px solid #a8d8b0;padding:1.2mm;text-align:center;font-weight:700;color:#0d5c36">mm</th>
          <th style="border:0.4px solid #a8d8b0;padding:1.2mm;text-align:center;font-weight:700;color:#0d5c36">CMR (g)</th>
          <th style="border:0.4px solid #a8d8b0;padding:1.2mm;text-align:center;font-weight:700;color:#0d5c36">% Pass</th>
        </tr></thead>
        <tbody>${sieveHTML}</tbody>
      </table>
    </div>

    <div style="flex:1.45;min-width:0">
      ${S('▌ Grain Size Distribution Curve','0d5c36')}
      <div style="border:0.4px solid #a8d8b0;background:#fafff8">
        <div id="irm_chartDiv" style="width:100%;height:70mm"></div>
      </div>
    </div>

  </div>

  <!-- ══ COEFFICIENTS + FRACTIONS + ATTERBERG ══ -->
  <div style="display:flex;gap:2.5mm;margin-bottom:2mm">

    <div style="flex:1.6;min-width:0">
      ${S('▌ Gradation Coefficients','166534')}
      <table style="width:100%;border-collapse:collapse;font-size:7pt">
        <tr style="background:#dcfce7">
          ${['D₁₀ (mm)','D₃₀ (mm)','D₆₀ (mm)','Cᵤ','Cc'].map(h=>`<th style="border:0.4px solid #a8d8b0;padding:1mm;text-align:center;color:#0d5c36;font-weight:700">${h}</th>`).join('')}
        </tr>
        <tr>
          ${[grd.d10,grd.d30,grd.d60,grd.cu,grd.cc].map(v=>`<td style="border:0.4px solid #a8d8b0;padding:1.5mm;text-align:center;font-weight:800;color:#0d5c36;background:#f4fbf7">${v}</td>`).join('')}
        </tr>
        <tr><td colspan="5" style="border:0.4px solid #a8d8b0;padding:1mm;text-align:center;font-size:6.5pt;font-weight:700;background:#ecfdf5;color:${grd.chk.includes('Well')?'#166534':'#dc2626'}">${grd.chk.replace(/[✅❌⚠️]/g,'').trim()||'—'}</td></tr>
      </table>
    </div>

    <div style="flex:.8;min-width:0">
      ${S('▌ Size Fractions','166534')}
      <div style="border:0.4px solid #a8d8b0;display:grid;grid-template-rows:repeat(3,1fr)">
        ${[['Gravel >4.75mm',grd.gravel,'0d5c36'],['Sand 4.75–0.075mm',grd.sand,'166534'],['Fines <0.075mm',grd.fines,'8B4500']].map(([k,v,c])=>`
        <div style="padding:1.5mm;text-align:center;border-bottom:0.4px solid #a8d8b0">
          <div style="font-size:5.5pt;color:#999;text-transform:uppercase;letter-spacing:.3px">${k}</div>
          <div style="font-size:11pt;font-weight:900;color:#${c};line-height:1.1">${v}</div>
        </div>`).join('')}
      </div>
    </div>

    ${att.ll!=='—'?`<div style="flex:1.1;min-width:0">${attBlock}</div>`:''}

  </div>

  <!-- ══ CLASSIFICATION ══ -->
  ${S('▌ Soil Classification — USCS (ASTM D2487) & AASHTO (M145)','0d5c36')}
  <table style="width:100%;border-collapse:collapse;font-size:7.5pt;margin-bottom:2mm">
    <thead><tr style="background:#bbf7d0">
      <th style="border:0.4px solid #a8d8b0;padding:1.2mm 2mm;color:#0d5c36;width:28%">Classification System</th>
      <th style="border:0.4px solid #a8d8b0;padding:1.2mm 2mm;color:#0d5c36;width:12%;text-align:center">Symbol</th>
      <th style="border:0.4px solid #a8d8b0;padding:1.2mm 2mm;color:#0d5c36">Group Description</th>
    </tr></thead>
    <tbody>
      <tr style="background:#f4fbf7">
        <td style="border:0.4px solid #a8d8b0;padding:1.5mm 2mm;font-weight:700;color:#0d5c36">USCS &nbsp;<span style="font-weight:400;font-size:6pt;color:#999">(ASTM D2487)</span></td>
        <td style="border:0.4px solid #a8d8b0;padding:1mm;text-align:center"><span style="background:#0d5c36;color:#fff;font-size:11pt;font-weight:900;padding:2px 8px;border-radius:4px">${cls.uscsSymbol}</span></td>
        <td style="border:0.4px solid #a8d8b0;padding:1.5mm 2mm">${cls.uscsName}</td>
      </tr>
      <tr style="background:#fff8f0">
        <td style="border:0.4px solid #a8d8b0;padding:1.5mm 2mm;font-weight:700;color:#8B4500">AASHTO &nbsp;<span style="font-weight:400;font-size:6pt;color:#999">(M145)</span></td>
        <td style="border:0.4px solid #a8d8b0;padding:1mm;text-align:center"><span style="background:#8B4500;color:#fff;font-size:11pt;font-weight:900;padding:2px 8px;border-radius:4px">${cls.aashtoSymbol}</span></td>
        <td style="border:0.4px solid #a8d8b0;padding:1.5mm 2mm">${cls.aashtoName}</td>
      </tr>
    </tbody>
  </table>

  <!-- ══ AUTHORIZATION ══ -->
  ${S('▌ Authorization & Approval','0d5c36')}
  <table style="width:100%;border-collapse:collapse;font-size:7.5pt;margin-bottom:1mm">
    <tr>
      ${[['Quality Manager','0d5c36'],['Technical Manager','166534'],['Independent Reviewer','5B2D8E']].map(([t,c])=>`
      <td style="width:33%;border:0.4px solid #a8d8b0;padding:1.5mm 2mm;vertical-align:top;background:${c==='0d5c36'?'#f4fbf7':c==='166534'?'#f4fbf7':'#faf5ff'}">
        <div style="font-weight:700;color:#${c};text-align:center;font-size:8pt;border-bottom:0.4px solid #a8d8b0;padding-bottom:1mm;margin-bottom:1.5mm">${t}</div>
        <div style="font-size:7pt;color:#555;margin-top:1mm">Name: <span style="border-bottom:0.4px solid #999;display:inline-block;width:27mm">&nbsp;</span></div>
        <div style="font-size:7pt;color:#555;margin-top:1.5mm">Signature: <span style="border-bottom:0.4px solid #999;display:inline-block;width:21mm">&nbsp;</span></div>
        <div style="font-size:7pt;color:#555;margin-top:1.5mm">Date: <span style="border-bottom:0.4px solid #999;display:inline-block;width:27mm">&nbsp;</span></div>
      </td>`).join('')}
    </tr>
  </table>
  <div style="font-size:6pt;color:#aaa;text-align:center;padding-top:1mm;border-top:0.4px solid #d1fae5">
    Generated by ASTM D6913-17 Calculator &nbsp;|&nbsp; ${D.sieveTypeStr} &nbsp;|&nbsp; ${today}
  </div>

  </div>`;
}


function printInlineReport(){
  const mode = _lastCalcMode||'double';
  const a4content = document.getElementById('irm_a4');
  if(!a4content) return;

  const chartDiv = document.getElementById('irm_chartDiv');

  function _doPrint(imgSrc, chartImgH){
    const clone = a4content.cloneNode(true);
    clone.querySelectorAll('.r4-narrow').forEach(el=>el.classList.remove('r4-narrow'));
    const liveCD = clone.querySelector('#irm_chartDiv');
    if(liveCD){
      if(imgSrc){
        const img=document.createElement('img');
        img.src=imgSrc;
        img.style.cssText=(_reportStyle===4)
          ? 'width:100%;height:auto;display:block;'
          : 'width:100%;height:'+(chartImgH||'80mm')+';object-fit:contain;display:block;border:0.5px solid #ccc;border-radius:2px;';
        liveCD.replaceWith(img);
      } else {
        liveCD.innerHTML='<div style="text-align:center;padding:12mm;color:#aaa;font-size:8pt">Chart not available — run calculation first</div>';
      }
    }

    const w=window.open('','_blank','width=960,height=1200');
    if(!w){alert('يرجى السماح بالنوافذ المنبثقة');return;}
    const modeLabels={double:'Double Separation',single:'Single Separation',simple:'Simple Sieve'};

    /* Smart scaling CSS:
       - نحدد عرض المحتوى بـ 197mm (صفحة A4 بعد الهامش)
       - transform-origin من أعلى يمين (RTL)
       - نستخدم JS بعد التحميل لحساب مقياس التصغير إذا كان الارتفاع أكبر من صفحة واحدة
    */
    w.document.write(`<!DOCTYPE html><html dir="rtl"><head>
<meta charset="UTF-8">
<title>ASTM D6913 Report — ${modeLabels[mode]||mode}</title>
<style>
@page { size:A4 portrait; margin:5mm 6mm 5mm 6mm; }
* { box-sizing:border-box; margin:0; padding:0; }
html,body { background:#fff; color:#111; font-family:Segoe UI,Tahoma,Arial,sans-serif; }
#rpt {
  width: 197mm;
  font-size: 7.5pt;
  padding: 0;
  transform-origin: top right;
  /* scale applied by JS */
}
table { border-collapse:collapse; }
td,th { font-size:inherit; }
img { display:block; max-width:100%; }
</style>
</head>
<body>
<div id="rpt">${clone.innerHTML}</div>
<script>
window.onload = function(){
  var rpt = document.getElementById('rpt');
  /* A4 usable height = 297mm - 10mm margins = 287mm at 96dpi */
  var pageH = 287 * 3.7795;
  var contentH = rpt.scrollHeight;
  if(contentH > pageH * 1.0){
    var scale = pageH / contentH;
    /* clamp — don't scale below 45% */
    scale = Math.max(scale, 0.45);
    rpt.style.transform = 'scale(' + scale.toFixed(4) + ')';
    rpt.style.transformOrigin = 'top left';
    /* shrink body height so print engine sees single page */
    document.body.style.height = Math.ceil(contentH * scale) + 'px';
    document.body.style.overflow = 'hidden';
  }
  setTimeout(function(){ window.print(); window.close(); }, 900);
};
<\/script>
</body></html>`);
    w.document.close();
  }

  if(window.Plotly && chartDiv && chartDiv.querySelector('.plotly')){
    let pngW = (_reportStyle===1) ? 480 : 740;
    let pngH = (_reportStyle===1) ? 330 : 220;
    if(_reportStyle===3){
      /* match the on-screen container aspect ratio so nothing is stretched */
      const cw=chartDiv.offsetWidth||1, ch=chartDiv.offsetHeight||1;
      pngW=900; pngH=Math.max(300,Math.round(900*ch/cw));
    }
    if(_reportStyle===4){
      /* A4 content width ≈185 mm ≈699 px: render at that size so the printed
         type keeps its size, then supersample for crispness */
      const hmm=parseFloat(chartDiv.style.height)||108;
      pngW=699; pngH=Math.round(699*hmm/185);
    }
    const chartImgH = chartDiv ? (chartDiv.style.height||'80mm') : '80mm';
    Plotly.toImage(chartDiv,{format:'png',width:pngW,height:pngH,scale:(_reportStyle===4?3:1)})
      .then(img=>_doPrint(img, chartImgH))
      .catch(()=>_doPrint(null, chartImgH));
  } else {
    const chartImgH = chartDiv ? (chartDiv.style.height||'80mm') : '80mm';
    _doPrint(null, chartImgH);
  }
}


/* ══════════════════════════════════════════════════════════════════
   REPORT STYLE 4 — Laboratory report form
   (Particle Size Distribution Report — the lab's own printed sheet)
   Title + grid chart with sieve columns + % distribution row +
   TEST RESULTS (ASTM D6913-17) + Material Description block + footer.
   ══════════════════════════════════════════════════════════════════ */

/* Lab identity is optional: filled from platform settings when present,
   never hard-coded. Keys: labName, logo, stamp, signature, checkedBy,
   title, remarks, material (all optional, images as data URLs). */
function _r4LabSettings(){
  try{ return JSON.parse(localStorage.getItem('d6913_lab_settings')||'{}')||{}; }
  catch(e){ return {}; }
}
function _r4Opt(id){
  const el=document.getElementById(id);
  return el ? String(el.value||'').trim() : '';
}

function _buildA4HTML_v4(mode){
  const D=_getReportData(mode);
  const p=D.p, att=D.att, cls=D.cls;
  const esc=s=>String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  const B='1px solid #000';
  const S=_r4LabSettings();

  /* ── the test's own gradation curve (full precision) ── */
  const gdata = mode==='double' ? (_gradData||[])
              : mode==='single' ? (_s1GradData||[])
              : ((typeof _ssGradFull!=='undefined'&&_ssGradFull&&_ssGradFull.length)?_ssGradFull:(_ssGradData||[]));
  const gsorted=[...gdata].filter(d=>d.mm>0).sort((a,b)=>a.mm-b.mm);
  const rawP = mm=>{
    const hit=gsorted.find(d=>Math.abs(d.mm-mm)<1e-6);
    if(hit) return hit.pass;
    if(gsorted.length && mm>gsorted[gsorted.length-1].mm) return 100;
    return NaN;
  };

  /* ── percent passing at the fraction boundaries ── */
  const GFn = mode==='double'?getCombinedPassing:mode==='single'?s1_getCombinedPassing:ss_getPass;
  const P = mm=>{ let v=rawP(mm); if(isFinite(v)) return v;
                  try{ const d=GFn(mm); return (d!==undefined&&d!==null&&isFinite(d))?d:NaN; }catch(e){ return NaN; } };
  const p75=P(75), p19=P(19), p475=P(4.75), p2=P(2), p0425=P(0.425), p0075=P(0.075);
  const one=v=>isFinite(v)?v.toFixed(1):'';
  const dmy=v=>{ const m=String(v||'').match(/^(\d{4})-(\d{2})-(\d{2})$/); return m?m[3]+'/'+m[2]+'/'+m[1]:(v||''); };

  const plus3  = isFinite(p75)?(100-p75):NaN;
  const gCoarse= (isFinite(p75)&&isFinite(p19))?(p75-p19):NaN;
  const gFine  = (isFinite(p19)&&isFinite(p475))?(p19-p475):NaN;
  const sCoarse= (isFinite(p475)&&isFinite(p2))?(p475-p2):NaN;
  const sMed   = (isFinite(p2)&&isFinite(p0425))?(p2-p0425):NaN;
  const sFine  = (isFinite(p0425)&&isFinite(p0075))?(p0425-p0075):NaN;
  const silt   = isFinite(p0075)?p0075:NaN;

  /* ── coefficients (log interpolation on the test's own curve) ── */
  const Dn = t=>{ try{ return interpolateDn(gdata,t); }catch(e){ return NaN; } };
  const d90=Dn(90), d85=Dn(85), d60=Dn(60), d50=Dn(50), d30=Dn(30), d15=Dn(15), d10=Dn(10);
  const Cu = (isFinite(d60)&&isFinite(d10)&&d10>0)?(d60/d10):NaN;
  const Cc = (isFinite(d30)&&isFinite(d60)&&isFinite(d10)&&d10>0&&d60>0)?((d30*d30)/(d60*d10)):NaN;
  const f4 = v=>isFinite(v)?v.toFixed(4):'';
  const f2 = v=>isFinite(v)?v.toFixed(2):'';

  /* ── sieve rows in the lab sheet's notation ── */
  const LBL={75:'3"',63:'2.5"',50:'2"',37.5:'1.5"',25:'1"',19:'3/4"',9.5:'3/8"',
             4.75:'#4',2:'#10',0.425:'#40',0.15:'#100',0.075:'#200'};
  let rows=(D.sieveRows||[]).filter(r=>String(r[0]).trim().toLowerCase()!=='pan');
  if(!rows.length){
    rows=Object.keys(LBL).map(mm=>[LBL[mm],Number(mm),'','']);
  }
  const num=t=>String(t==null?'':t).replace('%','').replace(',','').trim();

  /* ── material description ── */
  let uscsDesc=cls.uscsName;
  if(typeof _uscsLast!=='undefined' && _uscsLast[mode] && _uscsLast[mode].symbol===cls.uscsSymbol && _uscsLast[mode].name) uscsDesc=_uscsLast[mode].name;
  if(!uscsDesc||uscsDesc==='—') uscsDesc='';
  const descTxt=(S.material||uscsDesc||'');
  const methodLetter=(typeof method==='function'? (method()||'A') : 'A');
  const checkedBy = S.checkedBy || _r4Opt('checkedByName');
  const titleTxt  = S.title     || _r4Opt('reportTitle');
  const remarks   = S.remarks   || _r4Opt('remarksText');
  const materialTxt = S.materialLine || _r4Opt('materialName');

  /* ── stamp / signature cell ── */
  /* ── TEST RESULTS table ── */
  const thR4=(t,w)=>`<td style="border:${B};text-align:center;font-weight:700;padding:1.1mm 0.8mm;font-size:7.5pt;${w?'width:'+w:''}">${t}</td>`;
  const tdR4=(t,al,ex)=>`<td style="border:${B};text-align:${al||'center'};padding:0.9mm 1.4mm;font-size:7.5pt;height:4.6mm;${ex||''}">${esc(t)}</td>`;
  const ppOf=r=>{ const v=rawP(Number(r[1])); return isFinite(v)?v.toFixed(1):num(r[3]); };
  const resRows=rows.map(r=>`<tr>${tdR4(LBL[r[1]]||r[0],'left')}${tdR4(ppOf(r),'right')}${tdR4('','center')}${tdR4('','center')}</tr>`).join('');
  const testResults=`
  <table style="width:100%;border-collapse:collapse;table-layout:fixed">
    <tr><td colspan="4" style="border:${B};text-align:center;font-weight:700;padding:1.2mm;font-size:8pt">TEST RESULTS ( ASTM D 6913-17 )</td></tr>
    <tr>
      ${thR4('Opening<br>Size','24%')}
      ${thR4('Percent<br>Finer','22%')}
      ${thR4('Spec.*<br>(Percent)','27%')}
      ${thR4('Pass?<br>(X=Fail)','27%')}
    </tr>
    ${resRows}
  </table>`;

  /* ── Material Description block ── */
  const dcell=(lbl,val)=>`<span style="white-space:nowrap;margin-right:3mm">${lbl}= <b>${esc(val)}</b></span>`;
  const hdr=(t)=>`<div style="text-align:center;font-weight:700;font-size:8pt;margin:1.6mm 0 0.8mm">${t}</div>`;
  const matBlock=`
  <table style="width:100%;border-collapse:collapse;table-layout:fixed;height:100%">
    <tr><td style="border:${B};text-align:center;font-weight:700;padding:1.2mm;font-size:8.5pt">Material Description</td></tr>
    <tr><td style="border:${B};padding:2mm 2.5mm;vertical-align:top;font-size:8pt;height:100%">
      <div style="font-weight:700;font-size:9pt;margin-bottom:1mm;text-align:left">${esc(descTxt)}</div>
      ${hdr('Atterberg Limits (ASTM D 4318)')}
      <div style="text-align:center">${dcell('PL',att.pl)}${dcell('LL',att.ll)}${dcell('PI',att.pi)}</div>
      ${hdr('Classification')}
      <div style="text-align:center;font-size:8.5pt">USCS (D 2487)= <b>${esc(cls.uscsSymbol)}</b><span style="display:inline-block;width:10mm"></span>AASHTO (M 145)= <b>${esc(cls.aashtoSymbol)}</b></div>
      ${hdr('Coefficients')}
      <table style="width:100%;border-collapse:collapse;font-size:8.5pt;table-layout:fixed">
        <tr>
          <td style="padding:0.4mm 0;white-space:nowrap">D<sub>90</sub>= <b>${f4(d90)}</b></td>
          <td style="padding:0.4mm 0;white-space:nowrap">D<sub>85</sub>= <b>${f4(d85)}</b></td>
          <td style="padding:0.4mm 0;white-space:nowrap">D<sub>60</sub>= <b>${f4(d60)}</b></td>
        </tr>
        <tr>
          <td style="padding:0.4mm 0;white-space:nowrap">D<sub>50</sub>= <b>${f4(d50)}</b></td>
          <td style="padding:0.4mm 0;white-space:nowrap">D<sub>30</sub>= <b>${f4(d30)}</b></td>
          <td style="padding:0.4mm 0;white-space:nowrap">D<sub>15</sub>= <b>${f4(d15)}</b></td>
        </tr>
        <tr>
          <td style="padding:0.4mm 0;white-space:nowrap">D<sub>10</sub>= <b>${f4(d10)}</b></td>
          <td colspan="2"></td>
        </tr>
        <tr>
          <td style="padding:0.4mm 0;white-space:nowrap">C<sub>u</sub>= <b>${f2(Cu)}</b></td>
          <td colspan="2" style="padding:0.4mm 0;white-space:nowrap">C<sub>c</sub>= <b>${f2(Cc)}</b></td>
        </tr>
      </table>
      <div style="margin-top:1.6mm;font-size:8pt">Method ${esc(methodLetter)}</div>
      ${hdr('Remarks')}
      <div style="min-height:5mm;font-size:7.5pt">${esc(remarks)}</div>
      <table style="width:100%;border-collapse:collapse;margin-top:2mm;font-size:8.5pt">
        <tr>
          <td style="width:50%;border-bottom:0.6px solid #999;padding:1mm 0"><span>Date Received:</span> <b style="float:right">${esc(dmy(p.sampleDate))}</b></td>
          <td style="width:50%;border-bottom:0.6px solid #999;padding:1mm 0 1mm 4mm"><span>Date Tested:</span> <b style="float:right">${esc(dmy(p.testDate))}</b></td>
        </tr>
        <tr>
          <td style="border-bottom:0.6px solid #999;padding:1mm 0"><span>Tested By:</span> <b style="float:right">${esc(p.tech)}</b></td>
          <td style="border-bottom:0.6px solid #999;padding:1mm 0 1mm 4mm"><span>Checked By:</span> <b style="float:right">${esc(checkedBy)}</b></td>
        </tr>
        <tr>
          <td colspan="2" style="padding:1mm 0"><span>Title:</span> <b style="float:right">${esc(titleTxt)}</b></td>
        </tr>
      </table>
    </td></tr>
  </table>`;

  /* ── % distribution row ── */
  const frac=`
  <table style="width:100%;border-collapse:collapse;table-layout:fixed;font-size:7.5pt;margin-top:1.5mm">
    <tr style="text-align:center;font-weight:700">
      <td style="border:${B};width:9%;padding:0.8mm">% +3"</td>
      <td style="border:${B};width:25%" colspan="2">% Gravel</td>
      <td style="border:${B};width:38%" colspan="3">% Sand</td>
      <td style="border:${B};width:28%" colspan="2">% Fines</td>
    </tr>
    <tr style="text-align:center;font-weight:700">
      <td style="border:${B};padding:0.6mm"></td>
      <td style="border:${B};padding:0.6mm">Coarse</td>
      <td style="border:${B};padding:0.6mm">Fine</td>
      <td style="border:${B};padding:0.6mm">Coarse</td>
      <td style="border:${B};padding:0.6mm">Medium</td>
      <td style="border:${B};padding:0.6mm">Fine</td>
      <td style="border:${B};padding:0.6mm">Silt</td>
      <td style="border:${B};padding:0.6mm">Clay</td>
    </tr>
    <tr style="text-align:center;font-size:8pt">
      <td style="border:${B};padding:0.9mm">${one(plus3)}</td>
      <td style="border:${B};padding:0.9mm">${one(gCoarse)}</td>
      <td style="border:${B};padding:0.9mm">${one(gFine)}</td>
      <td style="border:${B};padding:0.9mm">${one(sCoarse)}</td>
      <td style="border:${B};padding:0.9mm">${one(sMed)}</td>
      <td style="border:${B};padding:0.9mm">${one(sFine)}</td>
      <td style="border:${B};padding:0.9mm">${one(silt)}</td>
      <td style="border:${B};padding:0.9mm"></td>
    </tr>
  </table>`;

  return `
  <style>
    /* narrow screens (phones): one readable column, wide tables scroll in place */
    .r4-narrow{border-width:1px!important;padding:2.5mm 2mm!important}
    .r4-narrow .r4-title{font-size:12.5pt!important}
    .r4-narrow .r4-2col,.r4-narrow .r4-2col>tbody,.r4-narrow .r4-2col>tbody>tr{display:block!important;width:100%!important}
    .r4-narrow .r4-2col>tbody>tr>td{display:block!important;width:100%!important;padding:0!important}
    .r4-narrow .r4-2col>tbody>tr>td+td{margin-top:2mm}
    .r4-narrow .r4-min{min-width:0}
    .r4-narrow .r4-min table{font-size:6.5pt!important}
    .r4-narrow .r4-min table td{padding:0.7mm 0.8mm!important;height:4.2mm!important}
    .r4-narrow .r4-frac{font-size:6.5pt!important}
    .r4-narrow .r4-frac td{padding:0.6mm!important}
    .r4-narrow .r4-foot,.r4-narrow .r4-foot>tbody,.r4-narrow .r4-foot>tbody>tr{display:block!important;width:100%!important}
    .r4-narrow .r4-foot>tbody>tr>td{display:block!important;width:100%!important}
  </style>
  <div class="r4-wrap${(typeof window!=='undefined'&&window.innerWidth<=620)?' r4-narrow':''}" style="background:#fff;direction:ltr;text-align:left;border:1.5px solid #000;padding:3mm 4mm;font-family:Arial,Helvetica,sans-serif;color:#000;font-size:8pt;line-height:1.2">
    <div class="r4-title" style="font-size:15pt;font-weight:700;text-align:center;letter-spacing:.2px;margin-bottom:1.5mm">Particle Size Distribution Report</div>
    <div style="border:${B};padding:1mm 1mm 0 1mm">
      <div id="irm_chartDiv" style="width:100%;height:${(typeof window!=='undefined'&&window.innerWidth<=620)?'92mm':'123mm'};background:#fff"></div>
    </div>
    ${frac}
    <table class="r4-2col" style="width:100%;border-collapse:collapse;table-layout:fixed;margin-top:1.5mm">
      <tr>
        <td style="width:41%;vertical-align:top;padding:0 1.5mm 0 0">
          <div class="r4-scroll"><div class="r4-min">${testResults}</div></div>
        </td>
        <td style="width:59%;vertical-align:top;padding:0">${matBlock}</td>
      </tr>
    </table>
    <table class="r4-foot" style="width:100%;border-collapse:collapse;table-layout:fixed;margin-top:1.5mm;font-size:7.5pt">
      <tr>
        <td style="border:${B};padding:1.2mm 1.6mm;width:62%">Location: <b>${esc(p.location)}</b></td>
        <td style="border:${B};padding:1.2mm 1.6mm">Date Sampled: <b>${esc(dmy(p.sampleDate))}</b></td>
      </tr>
      <tr>
        <td style="border:${B};padding:1.2mm 1.6mm;height:13mm;vertical-align:top">MATERIAL : <b>${esc(materialTxt)}</b></td>
        <td style="border:${B};padding:1mm 1.6mm">
          <div style="padding:0.5mm 0">Client: <b>${esc(p.client)}</b></div>
          <div style="padding:0.5mm 0">Project: <b>${esc(p.project)}</b></div>
          <div style="padding:0.5mm 0">Project No: <b>${esc(p.sampleNo)}</b></div>
        </td>
      </tr>
      <tr><td colspan="2" style="text-align:right;font-weight:700;padding:1mm 1mm 0 0;font-size:8pt">Figure</td></tr>
    </table>
  </div>`;
}


/* ══════════════════════════════════════════════════════════════════
   Style 4 chart — semi-log sheet with gridlines and sieve columns
   ══════════════════════════════════════════════════════════════════ */
function _renderIRMChartLab(mode, div, data){
  const K='#000000';
  const SIEVES=[{mm:75,t:'3in'},{mm:63,t:'2.5in'},{mm:50,t:'2in'},{mm:37.5,t:'1.5in'},
                {mm:25,t:'1in'},{mm:19,t:'3/4in'},{mm:9.5,t:'3/8in'},{mm:4.75,t:'#4'},
                {mm:2,t:'#10'},{mm:0.425,t:'#40'},{mm:0.15,t:'#100'},{mm:0.075,t:'#200'}];
  const pts=[...data].filter(d=>d.mm>0).sort((a,b)=>a.mm-b.mm);

  const trace={
    x:pts.map(d=>d.mm), y:pts.map(d=>d.pass),
    mode:'lines+markers',
    line:{color:K,width:2,shape:'linear'},
    marker:{size:3.5,color:K},
    hovertemplate:'%{x} mm<br>%{y:.1f}%<extra></extra>', name:''
  };

  const lx=mm=>Math.log10(mm);
  /* shapes read data values on a log axis; annotations read log10 there */
  const shapes=SIEVES.map(s=>({type:'line',xref:'x',yref:'y',x0:s.mm,x1:s.mm,y0:-6,y1:106,
    line:{color:'#b3b3b3',width:0.9,dash:'dot'}}));

  /* Sieve names sit in two rows above the plot so the type can stay big and
     readable in print. On a narrow screen, names that would still collide are
     dropped (the sieve columns and their dotted lines stay). */
  const decades=5;                        /* 100 → 0.001 */
  /* Sieve names and the y-axis caption are laid out from the plot width the
     browser actually gave us, so they never collide - on a phone the plot is
     narrow and names that would touch are dropped instead of overlapping. */
  const buildAnnotations=plotW=>{
    const fs=(plotW<320)?10:12;
    const minGap=(fs+3)/(plotW/decades);
    const last=[-99,-99], anns=[];
    SIEVES.forEach((s,i)=>{
      const x=lx(s.mm);
      const tier=(i%2===0)?0:1;           /* alternate the two rows */
      if(Math.abs(x-last[tier])<minGap) return;
      last[tier]=x;
      anns.push({x:x,y:1,xref:'x',yref:'paper',text:'<b>'+s.t+'</b>',showarrow:false,
        xshift:(x>1.72?8:(x<-2.72?-8:0)),
        yshift:(tier===0?6:46),
        textangle:90,font:{size:fs,color:K,family:'Arial, Helvetica, sans-serif'},xanchor:'center',yanchor:'bottom'});
    });
    anns.push({x:-(44/plotW),y:0.5,xref:'paper',yref:'paper',text:'PERCENT Passing',textangle:-90,
      showarrow:false,font:{size:10.5,color:K,family:'Arial, Helvetica, sans-serif'},xanchor:'center',yanchor:'middle'});
    return anns;
  };
  const annotations=buildAnnotations(Math.max(120,(div.clientWidth||600)-70));

  const layout={
    margin:{l:72,r:24,t:92,b:36},
    paper_bgcolor:'#FFFFFF', plot_bgcolor:'#FFFFFF',
    font:{family:'Arial, Helvetica, sans-serif',size:10.5,color:K},
    xaxis:{type:'log',autorange:false,range:[2,-3],
      tickvals:[100,10,1,0.1,0.01,0.001],
      ticktext:['100','10','1','0.1','0.01','0.001'],
      showgrid:true,gridcolor:'#c9c9c9',gridwidth:1,
      minor:{showgrid:true,gridcolor:'#ececec',gridwidth:0.6},
      zeroline:false,showline:true,mirror:true,linecolor:K,linewidth:1,
      ticks:'outside',ticklen:4,tickfont:{size:10.5,color:K},
      title:{text:'GRAIN SIZE - mm.',font:{size:10.5,color:K},standoff:6}},
    yaxis:{range:[-6,106],tickvals:[0,10,20,30,40,50,60,70,80,90,100],
      ticktext:['0','10','20','30','40','50','60','70','80','90','100'],
      showgrid:true,gridcolor:'#c9c9c9',gridwidth:1,
      zeroline:false,showline:true,mirror:true,linecolor:K,linewidth:1,
      ticks:'outside',ticklen:4,tickfont:{size:10.5,color:K},
      title:{text:'',font:{size:10.5,color:K}}},
    shapes, annotations, showlegend:false
  };
  const paint=()=>{
    try{
      const fl=div._fullLayout;
      if(!div.isConnected || !fl || !fl._size || !(fl._size.w>40)) return;
      Plotly.relayout(div,{annotations:buildAnnotations(fl._size.w)});
    }catch(e){}
  };
  Plotly.react(div,[trace],layout,{responsive:true,displayModeBar:false})
    .then(()=>{ paint(); setTimeout(paint,350); })
    .catch(()=>{});
  if(typeof window!=='undefined'){
    if(window.__r4Paint) window.removeEventListener('resize',window.__r4Paint);
    window.__r4Paint=()=>setTimeout(paint,250);
    window.addEventListener('resize',window.__r4Paint);
  }
}
