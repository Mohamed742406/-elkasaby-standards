# -*- coding: utf-8 -*-
"""Build an Arabic ASTM/ACI guide PDF with the approved El-Kasaby layout.

    python3 build.py example.json out/demo.pdf

Pipeline: content flow (2 columns) -> intro page -> interactive index -> page frame
and header/footer -> index links + bookmarks -> 5% logo watermark.
"""
import json, os, re, subprocess, sys
import pymupdf
import render as R

W, H = 594.96, 841.92
OFF = 2                      # intro + index pages in front of the content
FRAME = '#3B5F9E'
FINS, FW = 9.0, 1.1
HERE = os.path.dirname(os.path.abspath(__file__))
TMP = os.path.join(HERE, '.build')
os.makedirs(TMP, exist_ok=True)

# ------------------------------------------------------------ intro/index
INTRO = """<div class="intro">
  <div class="kick">مقدمة</div>
  <div class="std">{desig}</div>
  <div class="sub">{title}</div>
  <div class="rule"></div>
  <p class="lead">{lead}</p>
  <div class="h2">مفتاح قراءة الملف</div>
  <div class="key">
    <div class="krow"><span class="kb tr">الترجمة</span><span class="kd">نص البند زي ما هو في الأصل، مترجم بالعربي من غير أي زيادة أو نقص.</span></div>
    <div class="krow"><span class="kb ex">الشرح</span><span class="kd">كلام مبسط بيوضح البند خطوة خطوة وإيه المطلوب منك في الموقع.</span></div>
    <div class="krow"><span class="kb eg">مثال عملي</span><span class="kd">موقف من الشغل الحقيقي بيطبق البند، عشان تشوف الكلام على الأرض إزاي.</span></div>
    <div class="krow"><span class="kb sb">الخلاصة</span><span class="kd">أهم سطر في البند، اللي تحفظه وانت ماشي.</span></div>
  </div>
  <div class="note"><span class="red">الكلام الأحمر</span> جوه أي بند معناه إحالة لبند أو جدول أو شكل تاني في نفس الملف، وتقدر ترجع له على طول من الفهرس.</div>
  <div class="warn"><b>قبل ما تبدأ:</b> الملف ده للفهم والشرح. المواصفة الأصلية هي المرجع عند التنفيذ، وأي تعارض بين الكلام اللي هنا
  وبين الأصل يبقى الأصل هو الحاكم.</div>
  <div class="foot">{foot}</div>
</div>"""

BASE = """
@page {{ size:{W}pt {H}pt; margin:40pt 20pt 34pt 20pt }}
*{{box-sizing:border-box}} html,body{{margin:0;padding:0}}
body{{font-family:"Noto Sans Arabic";color:#1D293D}}
.kick{{font-size:11pt;font-weight:700;color:#009966}}
.mk{{font-size:0.4pt;color:#FFFFFF;line-height:0}}
.intro{{text-align:center;padding-top:24pt}}
.intro .std{{font-family:"Liberation Serif";font-size:26pt;font-weight:700;color:#163B8C;margin-top:2pt;direction:ltr}}
.intro .sub{{font-size:13pt;font-weight:700;color:#243244;margin-top:5pt}}
.intro .rule{{width:90pt;height:2.6pt;background:#009966;border-radius:2pt;margin:11pt auto 0 auto}}
.intro .lead{{font-size:11.5pt;line-height:1.95;color:#243244;text-align:right;margin:18pt 0 0 0}}
.intro .h2{{font-size:12.5pt;font-weight:700;color:#163B8C;text-align:right;margin:22pt 0 10pt 0}}
.key{{text-align:right}}
.krow{{display:flex;align-items:center;gap:9pt;margin-bottom:9pt}}
.kb{{flex:0 0 74pt;font-size:9pt;font-weight:700;text-align:center;padding:3pt 0;border-radius:2pt}}
.kb.tr{{background:#ECFDF3;border:0.7pt solid #009966;color:#007A55}}
.kb.ex{{background:#EFF6FF;border:0.7pt solid #1447E6;color:#1447E6}}
.kb.eg{{background:#FFFBE9;border:0.7pt solid #DC7000;color:#7B3306}}
.kb.sb{{background:#FFF1F2;border:0.7pt solid #BE123C;color:#9F1239}}
.kd{{font-size:10.5pt;line-height:1.55;color:#243244}}
.note{{margin-top:16pt;font-size:10.5pt;line-height:1.6;color:#243244;text-align:right;background:#F8FAFC;border:0.6pt solid #CBD5E1;border-radius:4pt;padding:7pt 10pt}}
.note .red{{color:#B91C1C;font-weight:700}}
.warn{{margin-top:12pt;font-size:10.5pt;line-height:1.6;color:#243244;text-align:right;background:#FFF7ED;border:0.7pt solid #DC7000;border-radius:4pt;padding:8pt 10pt}}
.warn b{{color:#7B3306}}
.intro .foot{{margin-top:18pt;font-size:9pt;color:#475569;text-align:right}}
.idx .kick{{text-align:right;font-size:13pt;color:#163B8C}}
.hint{{font-size:9pt;color:#475569;text-align:right;margin:2pt 0 6pt 0;line-height:1.35}}
.cols{{columns:2;column-gap:14pt;direction:rtl}}
.cols2{{columns:2;column-gap:14pt;direction:rtl}}
.srow{{background:#163B8C;color:#fff;border-radius:2pt;padding:2pt 6pt;margin:5pt 0 2pt 0;display:flex;
       align-items:center;gap:5pt;break-inside:avoid;font-size:8.8pt;font-weight:700;line-height:1.25}}
.srow .sn{{font-family:"Liberation Serif";direction:ltr;font-size:8.6pt}}
.srow .sa{{font-size:8.8pt;flex:1;text-align:right}}
.srow .sp{{font-size:8.8pt}}
.irow{{display:flex;align-items:baseline;gap:4pt;font-size:8.4pt;line-height:1.22;padding:0.4pt 4pt;break-inside:avoid;color:#243244}}
.irow .in{{font-weight:700;color:#163B8C;flex:0 0 auto;direction:ltr}}
.irow .il{{flex:0 0 auto;max-width:140pt;overflow:hidden;white-space:nowrap}}
.irow .ld{{flex:1 1 auto;border-bottom:0.6pt dotted #94A3B8;margin:0 2pt;transform:translateY(-2pt)}}
.irow .ip{{flex:0 0 auto;font-weight:700;color:#163B8C}}
.idx .h2{{font-size:11pt;font-weight:700;color:#163B8C;text-align:right;margin:8pt 0 4pt 0;border-top:0.7pt solid #CBD5E1;padding-top:6pt}}
"""


def _html_to_pdf(body, name, rtl=True):
    doc = f'<!doctype html><html dir="{"rtl" if rtl else "ltr"}"><head><meta charset="utf-8"><style>{BASE.format(W=W,H=H)}</style></head><body>{body}</body></html>'
    p = os.path.join(TMP, name)
    open(p + '.html', 'w', encoding='utf-8').write(doc)
    subprocess.run(['google-chrome', '--headless=new', '--disable-gpu', '--no-sandbox', '--no-pdf-header-footer',
                    f'--print-to-pdf={p}', f'file://{p}.html'], check=True, capture_output=True)
    return pymupdf.open(p)


def build_front(data, content, out):
    items = {}
    for i, page in enumerate(content):
        for m in re.finditer(r'@@(TB)?([\d.]+)@@', page.get_text()):
            if not m.group(1):
                items[m.group(2)] = i + 1
    order, S = data['order'], data.get('sections', {})

    def fp(n):
        return items[n] + OFF

    def label(n):
        t = re.sub(r'\s+', ' ', ' '.join(data['items'][n].get('tr') or [])).strip()
        t = re.sub(r'^[\s\d.]+', '', t)
        s = ' '.join(t.split(' ')[:5])
        if len(s) > 38:
            s = s[:38].rsplit(' ', 1)[0]
        return s or S.get(n.split('.')[0], ['', ''])[1]

    rows, prev = [], None
    for n in order:
        sec = n.split('.')[0]
        if prev != sec and sec in S:
            en, ar = S[sec]
            rows.append(f'<div class="srow"><span class="mk">@@S{sec}@@</span><span class="sn">{en}</span>'
                        f'<span class="sa">{ar}</span><span class="sp">{fp(n)}</span></div>')
        prev = sec
        rows.append(f'<div class="irow"><span class="mk">@@I{n}@@</span><span class="in">{n}</span>'
                    f'<span class="il">{label(n)}</span><span class="ld"></span><span class="ip">{fp(n)}</span></div>')
    index = f"""<div class="idx">
  <div class="kick">الفهرس</div>
  <div class="hint">دوس على أي بند في الفهرس يوديك على صفحته على طول. ونفس البنود موجودة في شريط التنقل في أي قارئ PDF.</div>
  <div class="cols">{''.join(rows)}</div>
  <div class="h2">الجداول</div>
  <div class="cols2"><div class="irow"><span class="mk">@@E1@@</span><span class="in">الختام</span>
  <span class="il">صفحة الختام — اللوجو والروابط</span><span class="ld"></span><span class="ip">{len(content)+OFF}</span></div></div>
</div>"""
    intro = INTRO.format(desig=data['designation'], title=data['title'], lead=data['lead'],
                         foot=data.get('foot', ''))
    out_doc = pymupdf.open()
    out_doc.insert_pdf(_html_to_pdf(intro, 'intro', rtl=False))
    out_doc.insert_pdf(_html_to_pdf(index, 'index'))
    out_doc.insert_pdf(content)
    out_doc.save(out, garbage=3, deflate=True)
    return pymupdf.open(out), items


# --------------------------------------------------------------- chrome
CHROME = """<div class="pg">
<div class="top"><span class="l">ASTM &nbsp;&middot;&nbsp; ACI &nbsp;&middot;&nbsp; BS &nbsp;&middot;&nbsp; AASHTO &nbsp;&middot;&nbsp; ISO &nbsp;&middot;&nbsp; EN</span><span class="r">منصة القصبي للمواصفات الهندسية وشرح الأكواد</span></div>
<div class="bot"><span class="l">صفحة {i} من {n}</span><span class="r">{desig}</span></div>
</div>"""

CHROME_CSS = """
@page { size: {W}pt {H}pt; margin:0 }
*{box-sizing:border-box} html,body{margin:0;padding:0}
.pg{width:{W}pt;height:{H}pt;position:relative;page-break-after:always;font-family:"Noto Sans Arabic"}
.pg:last-child{page-break-after:auto}
.top{position:absolute;top:14pt;left:20pt;right:20pt;display:flex;justify-content:space-between;
     border-bottom:0.5pt solid #CBD5E1;padding-bottom:5pt}
.top .l{font-family:"Liberation Serif";font-weight:700;font-size:7.5pt;color:#163B8C;letter-spacing:0.3pt}
.top .r{font-size:7.5pt;color:#1D293D;direction:rtl}
.bot{position:absolute;bottom:14pt;left:20pt;right:20pt;display:flex;justify-content:space-between;
     border-top:0.5pt solid #CBD5E1;padding-top:4pt}
.bot .l{font-size:7.5pt;color:#475569;direction:rtl}
.bot .r{font-family:"Liberation Serif";font-size:7.5pt;color:#475569}
"""


def add_chrome(src, desig, out):
    src_doc = pymupdf.open(src)
    n = len(src_doc)
    pages = ''.join(CHROME.format(i=i + 1, n=n, desig=desig) for i in range(n))
    css = CHROME_CSS.replace('{W}', str(W)).replace('{H}', str(H))
    doc = f'<!doctype html><html dir="ltr"><head><meta charset="utf-8"><style>{css}</style></head><body>{pages}</body></html>'
    p = os.path.join(TMP, 'chrome')
    open(p + '.html', 'w', encoding='utf-8').write(doc)
    subprocess.run(['google-chrome', '--headless=new', '--disable-gpu', '--no-sandbox', '--no-pdf-header-footer',
                    f'--print-to-pdf={p}.pdf', f'file://{p}.html'], check=True, capture_output=True)
    ch = pymupdf.open(p + '.pdf')
    for i in range(min(n, len(ch))):
        src_doc[i].show_pdf_page(src_doc[i].rect, ch, i)
    rgb = tuple(int(FRAME[j:j + 2], 16) / 255 for j in (1, 3, 5))
    for pg in src_doc:
        pg.draw_rect(pymupdf.Rect(FINS, FINS, pg.rect.width - FINS, pg.rect.height - FINS),
                     color=rgb, width=FW, fill=None, overlay=True)
    src_doc.save(out, garbage=3, deflate=True)
    return pymupdf.open(out)


# --------------------------------------------------------- links + toc
def add_links_and_toc(doc, items, order, sections, out):
    idx = doc[1]
    cols = [(20, 292), (303, 575)]
    rows = {}
    for b in idx.get_text('dict')['blocks']:
        if b['type']:
            continue
        for l in b['lines']:
            txt = ''.join(s['text'] for s in l['spans'])
            m = re.search(r'@@(S|I|T|E)?([\d.]+)?@@', txt)
            if not m:
                continue
            bb = pymupdf.Rect(l['bbox'])
            c = cols[0] if bb.x1 <= 297 else cols[1]
            rows[(m.group(1) or 'I', m.group(2) or '')] = pymupdf.Rect(c[0], bb.y0 - 1.2, c[1], bb.y1 + 1.2)
    for (kind, key), rect in rows.items():
        if kind == 'I':
            target = items[key] + OFF - 1
        elif kind == 'S':
            target = items[[x for x in order if x.split('.')[0] == key][0]] + OFF - 1
        else:
            target = len(doc) - 1
        idx.insert_link({"kind": pymupdf.LINK_GOTO, "from": rect, "page": target, "to": pymupdf.Point(0, 0)})
    toc, prev = [[1, 'المقدمة', 1], [1, 'الفهرس', 2]], None
    for num in order:
        sec = num.split('.')[0]
        if prev != sec and sec in sections:
            toc.append([1, f'{sections[sec][0]} — {sections[sec][1]}', items[num] + OFF])
        prev = sec
        toc.append([2, num, items[num] + OFF])
    toc.append([1, 'صفحة الختام', len(doc)])
    doc.set_toc(toc)
    doc.save(out, garbage=3, deflate=True)
    return pymupdf.open(out)


# ------------------------------------------------------------ watermark
def add_watermark(src, out, opacity=0.05, size=520.0):
    logo = os.path.join(R.ASSETS, 'logo.png')
    pix = pymupdf.Pixmap(logo)
    wm = pymupdf.Pixmap(pymupdf.csRGB, pymupdf.IRect(0, 0, pix.width, pix.height), True)
    for y in range(pix.height):
        for x in range(pix.width):
            r, g, b = pix.pixel(x, y)[:3]
            lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255.0
            wm.set_pixel(x, y, (r, g, b, int((1.0 - lum) * 255 * opacity)))
    doc = pymupdf.open(src)
    x0 = None
    for i, pg in enumerate(doc):
        if i == len(doc) - 1:      # closing page already carries the logo
            continue
        cx, cy = pg.rect.width / 2, pg.rect.height / 2
        rect = pymupdf.Rect(cx - size / 2, cy - size / 2, cx + size / 2, cy + size / 2)
        if x0 is None:
            x0 = pg.insert_image(rect, pixmap=wm, overlay=True)
        else:
            pg.insert_image(rect, xref=x0, overlay=True)
    doc.save(out, garbage=3, deflate=True)
    return pymupdf.open(out)


# ---------------------------------------------------------------- main
def build(data_path, out_path):
    data = json.load(open(data_path, encoding='utf-8'))
    R.DESIG, R.FIRST, R.LAST = data['designation'], data.get('first', '1'), data.get('last', '13')
    R.load(data)
    content = R.render_body(os.path.join(TMP, 'content.pdf'))
    print('content pages', len(content))
    assembled, items = build_front(data, content, os.path.join(TMP, 'assembled.pdf'))
    print('assembled', len(assembled))
    stamped = add_chrome(os.path.join(TMP, 'assembled.pdf'), data['designation'], os.path.join(TMP, 'stamped.pdf'))
    linked = add_links_and_toc(stamped, items, data['order'], data.get('sections', {}), os.path.join(TMP, 'final.pdf'))
    print('links', sum(1 for p in linked for l in p.get_links() if l.get('kind') == pymupdf.LINK_GOTO),
          'bookmarks', len(linked.get_toc()))
    os.makedirs(os.path.dirname(os.path.abspath(out_path)) or '.', exist_ok=True)
    add_watermark(os.path.join(TMP, 'final.pdf'), out_path)
    print('written', out_path)


if __name__ == '__main__':
    build(sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else 'out/demo.pdf')
