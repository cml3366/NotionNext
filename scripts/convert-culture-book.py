"""Convert the author's DOCX to escaped, chaptered web content without changing prose."""
import hashlib
import html
import json
import re
import sys
import zipfile
from pathlib import Path
from xml.etree import ElementTree as ET

sys.stdout.reconfigure(encoding='utf-8')
W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main'
M = 'http://schemas.openxmlformats.org/officeDocument/2006/math'
R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'
NS = {'w': W, 'm': M}
def q(name): return '{%s}%s' % (W, name)
def text_of(el):
    return ''.join(n.text or '' for n in el.iter() if n.tag in (q('t'), '{%s}t' % M))

source, target = Path(sys.argv[1]), Path(sys.argv[2])
metadata = json.loads(Path(sys.argv[3]).read_text(encoding='utf-8-sig')) if len(sys.argv) > 3 else {}
target.mkdir(parents=True, exist_ok=True)
with zipfile.ZipFile(source) as z:
    root = ET.fromstring(z.read('word/document.xml'))
    styles = {}
    for s in ET.fromstring(z.read('word/styles.xml')).findall('w:style', NS):
        name = s.find('w:name', NS)
        styles[s.get(q('styleId'))] = name.get(q('val'), '') if name is not None else ''
    rels = {}
    if 'word/_rels/document.xml.rels' in z.namelist():
        for r in ET.fromstring(z.read('word/_rels/document.xml.rels')):
            rels[r.get('Id')] = r.get('Target', '')
    notes = {}
    for kind in ('footnote', 'endnote'):
        filename = 'word/%ss.xml' % kind
        if filename in z.namelist():
            for n in ET.fromstring(z.read(filename)):
                ident = n.get(q('id'), '')
                if ident.startswith('-') or ident == '0': continue
                notes[kind + ident] = text_of(n)

    def inline(el):
        tag = el.tag.split('}')[-1]
        if tag in ('t', 'delText'): return html.escape(el.text or '') if tag == 't' else ''
        if tag in ('br', 'cr'): return '<br/>'
        if tag == 'tab': return '　'
        if tag in ('footnoteReference', 'endnoteReference'):
            kind = tag.replace('Reference', '')
            ident = el.get(q('id'), '')
            key = kind + ident
            return '<sup><a href="#note-%s" aria-label="注释%s">[%s]</a></sup>' % (key, ident, ident)
        if tag in ('del', 'instrText', 'pPr', 'rPr', 'oMathParaPr', 'oMathPr'): return ''
        content = ''.join(inline(c) for c in el)
        if tag == 'r':
            pr = el.find('w:rPr', NS)
            if pr is not None:
                if pr.find('w:b', NS) is not None: content = '<strong>' + content + '</strong>'
                if pr.find('w:i', NS) is not None: content = '<em>' + content + '</em>'
                vert = pr.find('w:vertAlign', NS)
                if vert is not None:
                    v = vert.get(q('val'))
                    if v == 'superscript': content = '<sup>' + content + '</sup>'
                    elif v == 'subscript': content = '<sub>' + content + '</sub>'
        if tag == 'hyperlink':
            href = rels.get(el.get('{%s}id' % R), '')
            if href.startswith(('https://', 'http://')):
                content = '<a href="%s" target="_blank" rel="noopener noreferrer">%s</a>' % (html.escape(href, quote=True), content)
        if el.tag == '{%s}f' % M:
            num = el.find('m:num', NS); den = el.find('m:den', NS)
            return '<span class="book-fraction"><span>%s</span><span>%s</span></span>' % (inline(num) if num is not None else '', inline(den) if den is not None else '')
        if el.tag in ('{%s}sSup' % M, '{%s}sSub' % M):
            base = el.find('m:e', NS); exp = el.find('m:sup', NS)
            if exp is None: exp = el.find('m:sub', NS)
            mark = 'sup' if tag == 'sSup' else 'sub'
            return (inline(base) if base is not None else '') + '<%s>%s</%s>' % (mark, inline(exp) if exp is not None else '', mark)
        return content

    chapters = []
    current = None
    volume = ''
    started = False
    body_text = []
    used_notes = set()
    table_count = 0
    headings = []

    def new_chapter(title, section):
        global current
        current = {'id': 'c%03d' % (len(chapters) + 1), 'title': title, 'volume': section, 'blocks': []}
        chapters.append(current)

    for el in root.find('w:body', NS):
        if el.tag == q('p'):
            style_node = el.find('w:pPr/w:pStyle', NS)
            style = styles.get(style_node.get(q('val')), '') if style_node is not None else ''
            plain = text_of(el)
            if not started:
                if style.lower() != 'heading 1': continue
                started = True
            if style.lower().startswith('toc '): continue
            if not plain.strip() and not el.findall('.//w:footnoteReference', NS): continue
            if style.lower() == 'heading 1':
                volume = plain.strip()
                new_chapter(volume, volume)
                headings.append(volume)
                body_text.append(plain)
                continue
            if style.lower() == 'heading 2':
                new_chapter(plain.strip(), volume)
                body_text.append(plain)
                continue
            if current is None: continue
            typ = 'h3' if style.lower().startswith('heading ') else 'p'
            cl = 'book-note' if '注' in style else 'book-quote' if '引文' in style else 'book-paragraph'
            current['blocks'].append({'type': typ, 'html': inline(el), 'text': plain, 'className': cl})
            body_text.append(plain)
            for n in el.iter():
                t = n.tag.split('}')[-1]
                if t in ('footnoteReference', 'endnoteReference'):
                    used_notes.add(t.replace('Reference', '') + n.get(q('id'), ''))
        elif el.tag == q('tbl') and started and current is not None:
            table_count += 1
            rows = []
            for row in el.findall('w:tr', NS):
                cells = []
                for cell in row.findall('w:tc', NS):
                    span_node = cell.find('w:tcPr/w:gridSpan', NS)
                    span = int(span_node.get(q('val'), '1')) if span_node is not None else 1
                    vmerge = cell.find('w:tcPr/w:vMerge', NS)
                    # Preserve continuing cells rather than silently discard merged content.
                    cell_content = ''.join('<p>%s</p>' % inline(p) for p in cell.findall('w:p', NS))
                    cells.append('<td colspan="%d">%s</td>' % (span, cell_content))
                rows.append('<tr>' + ''.join(cells) + '</tr>')
            plain = text_of(el)
            current['blocks'].append({'type': 'table', 'html': '<div class="book-table-wrap" tabindex="0" aria-label="可横向滚动的表格"><table><tbody>' + ''.join(rows) + '</tbody></table></div>', 'text': plain})
            body_text.append(plain)

    for chapter in chapters:
        # Some manuscripts contain Markdown tables as ordinary Word paragraphs.
        # Render those rows as accessible tables, retaining their exact source text.
        if metadata.get('markdownTables'):
            rendered = []
            i = 0
            blocks = chapter['blocks']
            while i < len(blocks):
                if blocks[i]['text'].strip().startswith('|'):
                    group = []
                    while i < len(blocks) and blocks[i]['text'].strip().startswith('|'):
                        group.append(blocks[i]); i += 1
                    rows = []
                    for b in group:
                        cells = b['text'].strip().strip('|').split('|')
                        if all(re.fullmatch(r'\s*:?-+:?\s*', c) for c in cells): continue
                        rows.append('<tr>' + ''.join('<td><p>%s</p></td>' % html.escape(c.strip()) for c in cells) + '</tr>')
                    rendered.append({'type':'table','html':'<div class="book-table-wrap" tabindex="0" aria-label="可横向滚动的表格"><table><tbody>'+''.join(rows)+'</tbody></table></div>','text':''.join(b['text'] for b in group)})
                    table_count += 1
                else:
                    rendered.append(blocks[i]); i += 1
            chapter['blocks'] = rendered
        chapter_notes = set(re.findall(r'#note-([a-z]+\d+)', ''.join(b['html'] for b in chapter['blocks'])))
        for key in sorted(chapter_notes):
            note = notes.get(key, '')
            chapter['blocks'].append({'type': 'note', 'id': 'note-' + key, 'html': html.escape(note), 'text': note})
        chapter['characters'] = sum(len(b['text']) for b in chapter['blocks'])
        (target / (chapter['id'] + '.json')).write_text(json.dumps(chapter, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')

    manifest = {
        'slug': 'yingxu', 'title': '盈虚赋', 'subtitle': '权力、阶层与财赋之周期', 'author': '陈茂林',
        'access': 'free', 'edition': '排版修订版', 'sourceSha256': hashlib.sha256(source.read_bytes()).hexdigest(),
        'characters': sum(len(t) for t in body_text), 'tableCount': table_count,
        'volumes': headings,
        'chapters': [{k: c[k] for k in ('id', 'title', 'volume', 'characters')} for c in chapters]
    }
    manifest.update({k:v for k,v in metadata.items() if k != 'markdownTables'})
    (target / 'manifest.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding='utf-8')
    print(json.dumps({'chapters': len(chapters), 'characters': manifest['characters'], 'tables': table_count, 'notes': len(notes), 'volumes': headings}, ensure_ascii=False, indent=2))
