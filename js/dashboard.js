/* لوحة المعلومات والرسوم البيانية */
var dbInitialized = false;

var dbCharts = {};


function toggleDashboard() {
    var dv  = document.getElementById('dashboardView');
    var mv  = document.getElementById('mainView');
    var btn = document.getElementById('dashBtn');
    var isActive = dv.classList.contains('active');

    if (isActive) {
        dv.classList.remove('active');
        mv.classList.remove('hidden');
        btn.innerHTML = '📊<span>لوحة التحكم</span>';
        btn.style.background = 'rgba(255,255,255,.1)';
    } else {
        dv.classList.add('active');
        mv.classList.add('hidden');
        btn.innerHTML = '◀ <span>رجوع</span>';
        btn.style.background = 'rgba(255,255,255,.25)';
        if (!dbInitialized) { initDashboard(); dbInitialized = true; }
        window.scrollTo({top:0,behavior:'smooth'});
    }
}


function initDashboard() {
    // ── Live clock ──────────────────────────
    function dbTick(){
        var d=new Date(), pad=function(n){return String(n).padStart(2,'0');};
        var el=document.getElementById('dbLiveClock');
        if(el) el.textContent=pad(d.getHours())+':'+pad(d.getMinutes())+':'+pad(d.getSeconds());
    }
    setInterval(dbTick,1000); dbTick();

    // ── Live stats ──────────────────────────
    loadServerStats(function(d){
        if(!d) return;
        var a=document.getElementById('db-dlCount'); if(a) a.textContent=fmtN(d.downloads);
        var b=document.getElementById('db-visCount'); if(b) b.textContent=fmtN(d.visits);
    });

    // ── Auto-Counters from files ─────────
    var visibleFiles = files.filter(function(f){ return f.fileName !== '#' && !f.mergedInto; });
    var totalFiles = visibleFiles.length;
    var hotCount   = visibleFiles.filter(function(f){return f.isHot;}).length;

    // Update metric cards
    // Update metric cards
    var elTotal = document.getElementById('db-totalCount');
    if(elTotal) elTotal.textContent = totalFiles;
    var elHot = document.getElementById('db-hotCount');
    if(elHot) elHot.textContent = hotCount;

    // ── Dynamic Chart Data ──────────────────
    var isDark = document.body.classList.contains('dark');
    var gridColor = isDark ? 'rgba(255,255,255,.06)' : 'rgba(0,0,0,.05)';
    var tickColor = isDark ? '#475569' : '#9ca3af';
    var ttBg      = isDark ? 'rgba(15,22,41,.95)' : 'rgba(15,23,42,.9)';

    // Topics: calculated from files
    var topicOrder  = ['تربة','خرسانة','ركام','أسفلت','مواسير','إضافات','أسمنت','طلاءات'];
    var topicColors = ['#10b981','#3b82f6','#f59e0b','#6b7280','#8b5cf6','#06b6d4','#f43f5e','#ec4899'];
    var tCounts = topicOrder.map(function(t){
        return visibleFiles.filter(function(f){return f.topic===t;}).length;
    });

    // Orgs: calculated from files
    var orgOrder  = ['ASTM','ACI','BS','AASHTO','أخرى'];
    var orgColors = ['#3b82f6','#10b981','#f43f5e','#f59e0b','#6b7280'];
    var gCounts = orgOrder.map(function(o){
        return visibleFiles.filter(function(f){return f.group===o;}).length;
    });

    // ── Donut chart ─────────────────────────
    var tc = document.getElementById('dbTopicChart');
    if(tc){
        if(window.dbCharts && window.dbCharts.topic) window.dbCharts.topic.destroy();
        window.dbCharts = window.dbCharts || {};
        window.dbCharts.topic = new Chart(tc,{
            type:'doughnut',
            data:{
                labels:topicOrder,
                datasets:[{
                    data:tCounts,
                    backgroundColor:topicColors.map(function(c){return c+'2e';}),
                    borderColor:topicColors,
                    borderWidth:2,hoverOffset:6
                }]
            },
            options:{
                responsive:true,maintainAspectRatio:false,cutout:'68%',
                plugins:{legend:{display:false},tooltip:{
                    callbacks:{label:function(c){return ' '+c.label+': '+c.raw+' ('+Math.round(c.raw/totalFiles*100)+'%)';}},
                    backgroundColor:ttBg,titleColor:'#f1f5f9',bodyColor:'#94a3b8',
                    borderColor:'rgba(255,255,255,.1)',borderWidth:1,padding:10,rtl:true
                }}
            }
        });
    }

    // Legend
    var legEl=document.getElementById('dbTopicLegend');
    if(legEl){
        legEl.innerHTML='';
        topicOrder.forEach(function(t,i){
            legEl.innerHTML+='<div class="db-legend-item">'
                +'<div class="db-legend-dot" style="background:'+topicColors[i]+'"></div>'
                +'<span style="font-size:.78rem;color:'+(isDark?'#94a3b8':'#6b7280')+';flex:1">'+t+'</span>'
                +'<span style="font-size:.74rem;color:'+(isDark?'#475569':'#9ca3af')+';font-weight:600">'+tCounts[i]+'</span>'
                +'</div>';
        });
    }

    // ── Bar chart ───────────────────────────
    var gc = document.getElementById('dbGroupChart');
    if(gc){
        if(window.dbCharts && window.dbCharts.group) window.dbCharts.group.destroy();
        window.dbCharts.group = new Chart(gc,{
            type:'bar',
            data:{
                labels:orgOrder,
                datasets:[{
                    data:gCounts,
                    backgroundColor:orgColors.map(function(c){return c+'2e';}),
                    borderColor:orgColors,
                    borderWidth:2,borderRadius:8,borderSkipped:false
                }]
            },
            options:{
                responsive:true,maintainAspectRatio:false,
                plugins:{legend:{display:false},tooltip:{
                    callbacks:{label:function(c){return ' '+c.raw+' ملف ('+Math.round(c.raw/totalFiles*100)+'%)';}},
                    backgroundColor:ttBg,titleColor:'#f1f5f9',bodyColor:'#94a3b8',
                    borderColor:'rgba(255,255,255,.1)',borderWidth:1,padding:10,rtl:true
                }},
                scales:{
                    x:{grid:{color:gridColor},ticks:{color:tickColor,font:{size:12}}},
                    y:{grid:{color:gridColor},ticks:{color:tickColor,font:{size:11}},
                       beginAtZero:true,max:Math.ceil(Math.max.apply(null,gCounts)*1.2)}
                }
            }
        });
    }

    // ── Auto-Render: Hot Files Table ────────
    var hotFiles = visibleFiles.filter(function(f){return f.isHot;});
    var tb = document.getElementById('dbFilesBody');
    if(tb){
        tb.innerHTML = '';
        hotFiles.forEach(function(f){
            tb.innerHTML+='<tr>'
                +'<td><span class="db-code-badge">'+f.code+'</span></td>'
                +'<td style="font-weight:600">'+titleHtml(f.title)+'</td>'
                +'<td><span class="db-topic-pill dtp-'+f.topic+'">'+f.topic+'</span></td>'
                +'<td style="font-family:monospace;font-size:.78rem;color:'+(isDark?'#475569':'#9ca3af')+'">'+( f.pages||'—')+'</td>'
                +'<td><span class="db-hot-dot" title="الأكثر طلباً"></span></td>'
                +'</tr>';
        });
    }

    // ── Auto-Render: Topic Bars ─────────────
    var tbEl=document.getElementById('dbTopicBars');
    var maxT=Math.max.apply(null,tCounts);
    if(tbEl){
        tbEl.innerHTML='';
        topicOrder.forEach(function(t,i){
            tbEl.innerHTML+='<div class="db-topic-bar-row">'
                +'<div class="db-tr-name">'+t+'</div>'
                +'<div class="db-tr-track"><div class="db-tr-fill" style="width:0%;background:'+topicColors[i]+'" data-w="'+Math.round(tCounts[i]/maxT*100)+'"></div></div>'
                +'<div class="db-tr-val">'+tCounts[i]+'</div>'
                +'</div>';
        });
    }

    // ── Auto-Render: Coverage Bars ──────────
    var cbEl=document.getElementById('dbCovBars');
    if(cbEl){
        cbEl.innerHTML='';
        orgOrder.forEach(function(o,i){
            var pct = Math.round(gCounts[i]/totalFiles*100);
            cbEl.innerHTML+='<div style="display:flex;align-items:center;gap:.75rem;margin-bottom:.8rem;">'
                +'<div style="font-size:.78rem;min-width:64px;text-align:right;color:'+(isDark?'#94a3b8':'#6b7280')+';font-weight:500">'+o+'</div>'
                +'<div style="flex:1;height:5px;background:'+(isDark?'rgba(255,255,255,.07)':'#f3f4f6')+';border-radius:3px;overflow:hidden">'
                +'<div style="width:'+pct+'%;height:100%;background:'+orgColors[i]+';border-radius:3px"></div></div>'
                +'<div style="font-size:.72rem;font-weight:700;min-width:18px;color:'+(isDark?'#475569':'#9ca3af')+'">'+gCounts[i]+'</div>'
                +'</div>';
        });
    }

    // ── Dark mode separator ──────────────────
    if(isDark){
        var sep=document.querySelector('.db-coverage-sep');
        if(sep) sep.style.borderTopColor='rgba(255,255,255,.06)';
    }

    // ── Animate bars ────────────────────────
    setTimeout(function(){
        document.querySelectorAll('.db-tr-fill[data-w]').forEach(function(b){
            b.style.width=b.dataset.w+'%';
        });
    },200);
}
// Chart.js lazy load for dashboard

function loadChartJS(cb){
    if(window.Chart){ cb(); return; }
    var s=document.createElement('script');
    s.src='https://cdnjs.cloudflare.com/ajax/libs/Chart.js/4.4.1/chart.umd.js';
    s.onload=cb; document.head.appendChild(s);
}
// Override toggleDashboard to lazy-load Chart.js

var _origToggle = toggleDashboard;
toggleDashboard = function(){
    loadChartJS(_origToggle);
};

// ── Dua Modal ────────────────────────────────
