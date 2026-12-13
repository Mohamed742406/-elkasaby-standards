# -*- coding: utf-8 -*-
import json, re, subprocess, html, sys, os
import pymupdf

# ---- data (filled by load()) -------------------------------------------
P={'items':{},'order':[]}      # items + render order
TBL={'en':{},'ar':{}}          # tables: arabic ones are re-typeset, english ones are source images
BLOCKS={}                      # per-item box split plan (see spec.md)
SUMS={}                        # per-item "الخلاصة" one-liner
SECTIONS={}                    # section number -> (english title, arabic title)
HERE=os.path.dirname(os.path.abspath(__file__))
ASSETS=os.path.join(HERE,'assets')

def load(data):
    global P,TBL,BLOCKS,SUMS,SECTIONS
    P={'items':data['items'],'order':data['order']}
    TBL=data.get('tables',{'en':{},'ar':{}})
    BLOCKS=data.get('blocks',{})
    SUMS=data.get('sums',{})
    SECTIONS=data.get('sections',{})
    return data
def esc(s): return html.escape(s, quote=False)
def clean(s):
    s=re.sub(r'\s+',' ',s).strip()
    for a,b in [('وا لسلمب','والسلمب'),('دلي ل','دليل'),('المواصف ة','المواصفة'),('ع لى','على'),('م ناسبة','مناسبة'),('ي رفضه','يرفضه'),('المص طلحات','المصطلحات')]:
        s=s.replace(a,b)
    return s

RED='#B91C1C'
import re as _r
PAT = [
 _r.compile(r'(?<![A-Za-z0-9])((?:ASTM\s+)?[A-Z]{1,2}\d{2,4}(?:/[A-Z]?\d{2,4}M?)?)(?![A-Za-z0-9])'),
 _r.compile(r'\b(\d{3}R)\b'),
 _r.compile(r'\b((?:Figure|Fig\.|شكل|الشكل)\s*[A-Z]?\d+(?:\.\d+)?)'),
 _r.compile(r'\b((?:Table|جدول|الجدول)\s*[A-Z]?\d+)'),
 _r.compile(r'\b(X\d+)\b'),
 _r.compile(r'(?<![\d.])(\d+(?:\.\d+){1,3})(?![\d.])'),
]
def hl(text, own_num=None, skip_lead=False):
    marks=[]
    for p in PAT:
        for m in p.finditer(text):
            marks.append((m.start(), m.end()))
    if skip_lead and own_num:
        m=_r.match(r'^\s*'+_r.escape(own_num), text)
        if m: marks=[(a,b) for a,b in marks if not (a<m.end() and b>m.start())]
    marks=[(a,b) for a,b in marks if not _r.match(r'\s*[%٪]', text[b:b+3])]
    marks.sort()
    merged=[]
    for a,b in marks:
        if merged and a<=merged[-1][1]: merged[-1]=(merged[-1][0], max(b,merged[-1][1]))
        else: merged.append((a,b))
    out=[]; i=0
    for a,b in merged:
        out.append(esc(text[i:a])); out.append(f'<span class="xref">{esc(text[a:b])}</span>'); i=b
    out.append(esc(text[i:]))
    return ''.join(out)


_ALLV=[]
for _s,(_en,_ar) in SECTIONS.items():
    _nm=_en.split('. ',1)[1] if '. ' in _en else _en
    for _c in (_en, _s+'.'+_nm, _s+' '+_nm):
        if _c not in _ALLV: _ALLV.append(_c)
_ALLV.sort(key=len, reverse=True)

def strip_sec(t):
    """Drop a section heading that leaked in at the start or end of an item's text."""
    ch=True
    while ch and t:
        ch=False
        for c in _ALLV:
            if t.startswith(c):
                t=t[len(c):].lstrip(' .'); ch=True; break
        if ch: continue
        for c in _ALLV:
            if t.endswith(c):
                t=t[:-len(c)].rstrip(' .'); ch=True; break
    return t


def split_num(t, num):
    """Put every clause number (4.1, 4.2.1 ...) on its own line, like the original."""
    if not t: return t
    pat=re.compile(r'(?<![\w.])(' + re.escape(num) + r'\.\d+(?:\.\d+)*)(?=\s+[A-Za-z\u0621-\u064A])')
    out=[]; i=0
    for m in pat.finditer(t):
        if m.start()>i and t[m.start()-1].isspace():
            out.append(t[i:m.start()]+'\n'); i=m.start()
    out.append(t[i:])
    return '\n'.join(x.strip() for x in ''.join(out).split('\n') if x.strip())


def _nz(s): return re.sub(r'[\s\u0640]','',s)

def strip_ar(t, sec):
    """Drop a duplicated Arabic section heading at the start/end of a translation."""
    if not t or sec not in SECTIONS: return t
    ar=SECTIONS[sec][1]
    for cand in (ar, sec+'. '+ar, sec+'.'+ar, sec+' '+ar):
        if t.startswith(cand):
            return t[len(cand):].lstrip(' .،-:')
    if _nz(t).startswith(_nz(ar)):
        na=_nz(ar); cnt=0; idx=0
        while cnt<len(na) and idx<len(t):
            if not re.match(r'[\s\u0640]', t[idx]): cnt+=1
            idx+=1
        return t[idx:].lstrip(' .،-:')
    if t.endswith(ar): return t[:-len(ar)].rstrip(' .،-')
    return t

def en_table(num):
    t=TBL['en'].get(num)
    if not t: return ''
    return f'<div class="box en" style="padding:2pt"><img class="tblimg" src="file://{t["img"]}"></div>'

def ar_table(num, mark=''):
    t=TBL['ar'].get(num)
    if not t: return ''
    head=''.join(f'<th>{esc(c)}</th>' for c in t['head'])
    rows=''.join('<tr>'+''.join(f'<td>{hl(c)}</td>' for c in r)+'</tr>' for r in t['rows'])
    return (f'<div class="box tr artbl"><div class="bh"><span class="mk">{mark}</span>{esc(t["caption"])}</div>'
            f'<table class="t"><thead><tr>{head}</tr></thead><tbody>{rows}</tbody></table></div>')

TBLOWN_EN={v['owner']:k for k,v in TBL['en'].items()}
TBLOWN_AR={v['owner']:k for k,v in TBL['ar'].items()}


DESIG="ASTM C31/C31M − 17"
FIRST="1"
LAST="13"
CLOSING = f"""
<div class="closing">
  <div class="ttl">تابع كل الشروحات على منصة القصبي</div>
  <div class="rule"></div>
  <img class="logo" src="file://{ASSETS}/logo.png">
  <div class="thx">
    الحمد لله، تم الانتهاء من ترجمة وشرح المواصفة <b dir="ltr" style="direction:ltr;unicode-bidi:isolate;white-space:nowrap;font-family:'Liberation Serif'">{DESIG}</b>، بين إيديك كاملة شاملاً كل البنود
    من بند {FIRST} إلى بند {LAST}، مع الجداول والملاحظات. نرجو أن يعينك الملف على فهم خطوات الاختبار وتطبيقها بدقة في الموقع.
    والشرح لا يحل محل المواصفة الأصلية ومتطلبات المشروع عند التنفيذ. نسأل الله أن ينفعك به وينفع بك.
  </div>
  <div class="qrs">
    <div class="qrc"><img src="file://{ASSETS}/qr-site.png"><div class="cap">الموقع<small>elkasaby-standards</small></div></div>
    <div class="qrc"><img src="file://{ASSETS}/qr-play.png"><div class="cap">تطبيق أندرويد<small>Google Play</small></div></div>
  </div>
</div>
"""

def items_html(order):
    parts=[]; last_sec=None
    for num in order:
        it=P['items'][num]
        sec=num.split('.')[0]
        if sec!=last_sec and sec in SECTIONS:
            en,ar=SECTIONS[sec]
            parts.append(f'<div class="secbar"><span class="sen">{esc(en)}</span><span class="sar">{esc(ar)}</span></div>')
            last_sec=sec
        en_t=clean(' '.join(it['en']))
        en_t=strip_sec(en_t)
        if num=='2' and en_t:
            import re as _re
            body=_re.sub(r'\s*(2\.2\s+American)', r'\n\1', en_t)
            body=_re.sub(r'\s*((?:C\d{3,4}(?:/C\d{3,4}M)?|\d{3}R))\s', lambda m: '\n'+m.group(1)+' ', body)
            lines=[x.strip() for x in body.split('\n') if x.strip()]
            parts.append('<div class="box en">'+''.join(f'<div class="ref">{esc(x)}</div>' for x in lines)+'</div>')
        elif en_t:
            _lines=split_num(en_t, num).split('\n')
            if len(_lines)>1:
                parts.append('<div class="box en">'+''.join(f'<div class="cl">{hl(x, num, True)}</div>' for x in _lines)+'</div>')
            else:
                parts.append(f'<div class="box en">{hl(en_t, num, True)}</div>')
        if num in TBLOWN_EN: parts.append(en_table(TBLOWN_EN[num]))
        tr=clean(' '.join(it['tr']))
        if tr:
            tr=strip_ar(tr, sec)
            _tl=split_num(tr, num).split('\n')
            _body=''.join(f'<div class="cl">{hl(x)}</div>' for x in _tl) if len(_tl)>1 else hl(tr)
            parts.append(f'<div class="box tr"><div class="bh"><span class="mk">@@{num}@@</span>الترجمة {esc(num)}</div>{_body}</div>')
        if num in TBLOWN_AR: parts.append(ar_table(TBLOWN_AR[num], mark=f'@@TB{num}@@'))
        ex=clean(' '.join(it['ex']))
        if ex: parts.append(f'<div class="box ex"><div class="bh">الشرح {esc(num)}</div>{hl(ex)}</div>')
        eg=clean(' '.join(it['eg'])); sm=SUMS.get(num)
        if num in BLOCKS:
            _first=True
            for _b in BLOCKS[num]:
                _t=clean(_b['text'])
                if not _t: continue
                _lab=_b['label'] or ''
                _lab=re.sub(r'(ملاحظ[ةه]|ملحوظ[ةه])\s*(\d)', r'\1 \2', _lab)
                if _lab in ('الترجمة','الشرح'): _lab=_lab+' '+num
                elif _lab.startswith('مثال عملي') and num not in _lab: _lab=_lab+' '+num
                if _b['kind']=='tr':
                    parts.append(f'<div class="box tr"><div class="bh">{esc(_lab)}</div>{hl(_t)}</div>')
                elif _b['kind']=='ex':
                    parts.append(f'<div class="box ex"><div class="bh">{esc(_lab)}</div>{hl(_t)}</div>')
                else:
                    _body=f'<div class="bh">{esc(_lab)}</div>'+hl(_t)
                    if _first and sm: _body+=f'<div class="sum"><b>الخلاصة:</b> {hl(sm)}</div>'
                    _first=False
                    parts.append(f'<div class="box eg">{_body}</div>')
        elif eg:
            body=f'<div class="bh">مثال عملي {esc(num)}</div>'+hl(eg)
            if sm: body+=f'<div class="sum"><b>الخلاصة:</b> {hl(sm)}</div>'
            parts.append(f'<div class="box eg">{body}</div>')
        elif sm:
            parts.append(f'<div class="box sb"><div class="bh">الخلاصة</div>{hl(sm)}</div>')
    return ''.join(parts)
CSS = """
@page { size: 594.96pt 841.92pt; margin: 40pt 20pt 34pt 20pt }
*{box-sizing:border-box}
html,body{margin:0;padding:0}
body{font-family:"Noto Sans Arabic";color:#1D293D}
.flow{columns:2;column-gap:14pt;direction:ltr}
.secbar{background:#163B8C;color:#fff;border-radius:2pt;padding:3pt 8pt;margin:0 0 6pt 0;
        display:flex;justify-content:space-between;align-items:center;break-inside:avoid;break-after:avoid}
.secbar .sen{font-family:"Liberation Serif";font-weight:700;font-size:12pt;direction:ltr}
.secbar .sar{font-family:"Noto Sans Arabic";font-weight:700;font-size:12pt;direction:rtl}
.box{font-size:11.3pt;line-height:1.42;padding:4pt 7pt;border-radius:2pt;margin-bottom:5.5pt;break-inside:avoid;page-break-inside:avoid}
.bh{font-size:9pt;font-weight:700;margin:0 0 3pt 0;text-align:right;direction:rtl;break-after:avoid}
.en{break-inside:auto;page-break-inside:auto;background:#fff;border:0.5pt solid #CBD5E1;direction:ltr;text-align:left;
    font-family:"Liberation Serif";font-size:10.3pt;line-height:1.42;color:#1D293D}
.tr{background:#ECFDF3;border:0.7pt solid #009966;direction:rtl;text-align:justify}
.tr .bh{color:#007A55}
.ex{background:#EFF6FF;border:0.7pt solid #1447E6;direction:rtl;text-align:justify}
.ex .bh{color:#1447E6}
.eg{background:#FFFBE9;border:0.7pt solid #DC7000;direction:rtl;text-align:justify}
.eg .bh{color:#7B3306}
.sum{margin-top:6pt;padding:4pt 5pt;border:0.7pt solid #BE123C;color:#9F1239;background:#FFE4E6;border-radius:2pt}
.sum b{font-weight:700;background:#BE123C;color:#FFFFFF;padding:0.8pt 4pt;border-radius:2pt;margin-left:4pt}
.xref{color:#B91C1C}
.sb{background:#FFF1F2;border:0.7pt solid #BE123C;direction:rtl;text-align:justify}
.sb .bh{color:#9F1239;background:#FECDD3;border-radius:2pt;padding:1.2pt 4pt;margin:-1pt -2pt 2.5pt -2pt}
.en .ref{margin:0 0 1.5pt 0;padding-left:10pt;text-indent:-10pt}
.cl{margin:0}
.mk{font-size:0.4pt;color:#FFFFFF;line-height:0}
.closing{column-span:all;break-before:page;page-break-before:always;text-align:center;padding-top:112pt}
.closing .ttl{color:#163B8C;font-size:20pt;font-weight:700;margin:0 0 4pt 0}
.closing .rule{width:90pt;height:2.6pt;background:#009966;border-radius:2pt;margin:0 auto 16pt auto}
.closing .logo{width:170pt;margin:0 auto 16pt auto;display:block}
.closing .thx{background:#F5F8FC;border:0.8pt solid #CBD5E1;border-radius:6pt;padding:12pt 16pt;
  font-size:11pt;line-height:1.9;color:#243244;margin:0 12pt 18pt 12pt;direction:rtl;unicode-bidi:isolate;text-align:center}
.closing .thx b{color:#163B8C}
.closing .qrs{display:flex;justify-content:center;gap:60pt;margin-top:6pt}
.closing .qrc{text-align:center}
.closing .qrc img{width:104pt;height:104pt;display:block}
.closing .qrc .cap{margin-top:7pt;font-size:10pt;font-weight:700;color:#163B8C}
.closing .qrc .cap small{display:block;font-size:7.6pt;font-weight:400;color:#475569;direction:ltr}

.tblimg{width:100%;display:block}
.artbl .bh{background:#163B8C;color:#fff;border-radius:2pt;padding:1.5pt 5pt;margin:-1pt -2pt 3pt -2pt;text-align:right}
table.t{border-collapse:collapse;width:100%;font-size:9.4pt;line-height:1.3}
table.t th{background:#163B8C;color:#FFFFFF;font-weight:700;border:0.5pt solid #163B8C;padding:2pt 4pt;text-align:center}
table.t td{border:0.5pt solid #CBD5E1;padding:2pt 4pt;text-align:center;color:#1D293D}
table.t tr:nth-child(even) td{background:#F1F5F9}
table.t td:first-child{text-align:right}
"""
def render(order, out):
    body=items_html(order)+CLOSING
    doc=f'<!doctype html><html dir="ltr"><head><meta charset="utf-8"><style>{CSS}</style></head><body><div class="flow">{body}</div></body></html>'
    open(out+'.html','w',encoding='utf-8').write(doc)
    subprocess.run(['google-chrome','--headless=new','--disable-gpu','--no-sandbox','--no-pdf-header-footer',
                    f'--print-to-pdf={out}',f'file://{out}.html'],check=True,capture_output=True)
    d=pymupdf.open(out); print('rendered',out,len(d),'pages')
    for i,p in enumerate(d):
        bl=[b for b in p.get_text('blocks') if b[4].strip()]
        L=[b for b in bl if b[0]<295]; R=[b for b in bl if b[0]>=295]
        print('  p%d L=%.0f R=%.0f'%(i+1,max([b[3] for b in L] or [0]),max([b[3] for b in R] or [0])))
    return d


def render_body(out):
    body=items_html(P['order'])+CLOSING
    doc=f'<!doctype html><html dir="ltr"><head><meta charset="utf-8"><style>{CSS}</style></head><body><div class="flow">{body}</div></body></html>'
    open(out+'.html','w',encoding='utf-8').write(doc)
    subprocess.run(['google-chrome','--headless=new','--disable-gpu','--no-sandbox','--no-pdf-header-footer',
                    f'--print-to-pdf={out}',f'file://{out}.html'],check=True,capture_output=True)
    return pymupdf.open(out)
