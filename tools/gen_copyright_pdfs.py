"""生成软件著作权申报用 PDF：源程序（前30+后30页，每页50行）与图文操作说明书。"""
import re
import pymupdf as fitz
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'douyin' / 'submit'
CJK = 'C:/Windows/Fonts/msyh.ttc'
MONO = 'C:/Windows/Fonts/consola.ttf'
FONT_CJK = 'cjk'
FONT_MONO = 'mono'
A4_W, A4_H = fitz.paper_size('a4')

SOURCES = [
    *sorted(p for p in (ROOT / 'src').rglob('*.ts')),
    ROOT / 'tools/mp-entry.ts',
    ROOT / 'miniprogram/game/renderer.js',
    ROOT / 'douyin/game.js',
    *[ROOT / f'douyin/game/{n}.js' for n in
      ['adapter', 'ads', 'audio', 'compliance', 'leaderboard', 'storage']],
]

def header_footer(page, title, page_no, total):
    page.insert_font(fontname=FONT_CJK, fontfile=CJK)
    page.insert_text((42, 26), title, fontname=FONT_CJK, fontsize=9, color=(0.15, 0.2, 0.25))
    tag = f'第 {page_no} 页 / 共 {total} 页'
    w = fitz.get_text_length(tag, fontname='china-s', fontsize=8)
    page.insert_text((A4_W - 42 - w, 26), tag, fontname=FONT_CJK, fontsize=8, color=(0.3, 0.3, 0.3))
    page.draw_line((40, 32), (A4_W - 40, 32), color=(0.7, 0.7, 0.7), width=0.6)
    foot = '著作权人：张恒源'
    fw = fitz.get_text_length(foot, fontname='china-s', fontsize=8)
    page.insert_text(((A4_W - fw) / 2, A4_H - 20), foot,
                     fontname=FONT_CJK, fontsize=8, color=(0.3, 0.3, 0.3))

def build_source_pdf():
    def wrap_code(line, max_units):
        """按显示宽度折行：ASCII 记 1 单位，中文记 2 单位，保证源码不截断。"""
        out, cur, units = [], '', 0
        for ch in line:
            u = 1 if ord(ch) < 128 else 2
            if units + u > max_units and cur:
                out.append(cur)
                cur, units = '', 0
            cur += ch
            units += u
        if cur:
            out.append(cur)
        return out or ['']

    def layout(max_units):
        out = []
        for src in SOURCES:
            rel = src.relative_to(ROOT).as_posix()
            out.append(f'// ===== 源文件：{rel} =====')
            for raw in src.read_text(encoding='utf-8').splitlines():
                out.extend(wrap_code(raw.replace('\t', '  '), max_units))
        return out

    lines = layout(76)
    per_page = 50
    total_pages = (len(lines) + per_page - 1) // per_page
    if total_pages <= 60:
        indices = list(range(total_pages))
    else:
        indices = list(range(30)) + list(range(total_pages - 30, total_pages))

    doc = fitz.open()
    for n, p in enumerate(indices, 1):
        page = doc.new_page(width=A4_W, height=A4_H)
        page.insert_font(fontname=FONT_CJK, fontfile=CJK)
        page.insert_font(fontname=FONT_MONO, fontfile=MONO)
        header_footer(page, '查岗幸存者 V1.0 — 源程序', n, len(indices))
        y = 44.0
        step = 15.35
        for line in lines[p * per_page:(p + 1) * per_page]:
            if line.isascii():
                if line.strip():
                    page.insert_text((42, y), line, fontname=FONT_MONO, fontsize=7.8, color=(0.05, 0.05, 0.05))
            elif line.strip():
                page.insert_text((42, y), line, fontname=FONT_CJK, fontsize=7.3, color=(0.05, 0.05, 0.05))
            y += step
    out = OUT / '软著_源程序.pdf'
    doc.subset_fonts()
    doc.save(out, garbage=4, deflate=True)
    doc.close()
    print(f'source PDF: {len(SOURCES)} files, {len(lines)} lines, {total_pages} total pages -> {out.name} ({len(indices)} pages)')

def text_width(s, size, font=FONT_CJK):
    return sum(size * (0.56 if ord(ch) < 128 else 1.0) for ch in s)

def wrap(text, size, max_w):
    out, cur = [], ''
    for ch in text:
        if text_width(cur + ch, size) > max_w and cur:
            out.append(cur)
            cur = ch
        else:
            cur += ch
    if cur:
        out.append(cur)
    return out or ['']

def build_manual_pdf():
    md = (OUT / '软著_操作说明书.md').read_text(encoding='utf-8').splitlines()
    # 第八节为申请表填表参考文本，不纳入提交给版权中心的说明书
    blocks = []
    skip = False
    for raw in md:
        line = raw.strip()
        if line.startswith('## 八、'):
            skip = True
            continue
        if line.startswith('## 九、'):
            skip = False
        if skip:
            continue
        if not line or line.startswith('<!--'):
            continue
        line = line.replace('**', '')
        m = re.match(r'^\[截图:(.+)\]$', line)
        if m:
            blocks.append(('image', m.group(1)))
        elif line.startswith('### '):
            blocks.append(('h3', line[4:]))
        elif line.startswith('## '):
            blocks.append(('h2', line[3:]))
        elif line.startswith('# '):
            blocks.append(('h1', line[2:]))
        else:
            blocks.append(('p', line))

    doc = fitz.open()
    page = doc.new_page(width=A4_W, height=A4_H)
    page.insert_font(fontname=FONT_CJK, fontfile=CJK)
    y = 44.0
    left, max_w = 42.0, A4_W - 84
    bottom = A4_H - 38

    def new_page():
        nonlocal page, y
        page = doc.new_page(width=A4_W, height=A4_H)
        page.insert_font(fontname=FONT_CJK, fontfile=CJK)
        y = 44.0

    def put(text, size, bold=False, indent=0):
        nonlocal y
        step = size * 1.32
        for ln in wrap(text, size, max_w - indent):
            if y + step > bottom:
                new_page()
            color = (0.08, 0.14, 0.22) if bold else (0.12, 0.12, 0.12)
            page.insert_text((left + indent, y), ln, fontname=FONT_CJK, fontsize=size, color=color)
            y += step

    for kind, val in blocks:
        if kind == 'h1':
            put(val, 16, True)
            y += 8
        elif kind == 'h2':
            put(val, 12.5, True)
            y += 6
        elif kind == 'h3':
            put(val, 10.8, True)
            y += 4
        elif kind == 'image':
            img = ROOT / val
            if not img.exists():
                continue
            iw, ih = fitz.Pixmap(str(img)).width, fitz.Pixmap(str(img)).height
            w = min(max_w - 20, 420)
            h = w * ih / iw
            h = min(h, 145)
            w = h * iw / ih
            if y + h + 10 > bottom:
                new_page()
            rect = fitz.Rect((A4_W - w) / 2, y + 4, (A4_W + w) / 2, y + 4 + h)
            page.insert_image(rect, filename=str(img))
            y += h + 10
        else:
            indent = 10 if val.startswith('- ') or re.match(r'^\d+\. ', val) else 0
            put(val, 8.2, False, indent)
            y += 2

    total = len(doc)
    for i, pg in enumerate(doc, 1):
        header_footer(pg, '查岗幸存者 V1.0 — 操作说明书', i, total)
    out = OUT / '软著_操作说明书.pdf'
    doc.subset_fonts()
    doc.save(out, garbage=4, deflate=True)
    doc.close()
    print(f'manual PDF: {total} pages, {sum(1 for k, _ in blocks if k == "image")} screenshots -> {out.name}')

if __name__ == '__main__':
    OUT.mkdir(parents=True, exist_ok=True)
    build_source_pdf()
    build_manual_pdf()
