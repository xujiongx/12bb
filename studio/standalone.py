"""Make a portable, offline recording studio with all assets in a single HTML file."""
import argparse
import base64
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
VENDOR = ROOT / 'vendor/zipvoice'
SOURCE = ROOT / '一二布布录音棚.html'
NL = chr(10)


def script(match):
    content = (ROOT / match[1]).read_text(encoding='utf8')
    content = content.replace('</script', '<' + chr(92) + '/script')
    return '<script>' + NL + content + NL + '</script>'


def bundle(target):
    if target.resolve() == SOURCE or target.suffix.lower() != '.html':
        raise ValueError('请指定另一个 HTML 文件名，以保留开发版。')
    runtime = VENDOR / 'runtime'
    parts = sorted(runtime.glob('part-*.js'))
    if not parts or any(p.stat().st_size < 100 for p in parts):
        raise ValueError('请先运行 python3 studio/build.py --download')
    page = SOURCE.read_text(encoding='utf8')
    page = re.sub('<a id="wardrobe".*?</a>', '', page, flags=re.S)
    page = page.replace('模型缺失时请按项目 README 恢复。', '')
    css = (ROOT / 'studio/style.css').read_text(encoding='utf8')
    page = page.replace('<link rel="stylesheet" href="studio/style.css">', '<style>' + css + '</style>')
    docs = [VENDOR / 'THIRD-PARTY.md', *sorted(VENDOR.glob('*.txt'))]
    notes = (2*NL).join(doc.name + NL + doc.read_text(encoding='utf8') for doc in docs)
    data = 'data:text/plain;charset=utf-8;base64,' + base64.b64encode(notes.encode()).decode()
    page = page.replace('href="vendor/zipvoice/THIRD-PARTY.md" download', f'href="{data}" download="录音棚许可.txt"')
    page = re.sub('<script src="([^"]+)"></script>', script, page)
    # Stream the large opaque payloads so the builder never has to hold the entire page in RAM.
    with target.open('wb') as out:
        out.write(page.split('</body>')[0].encode())
        for part in parts:
            raw = part.read_bytes().split(b'"',2)[1]
            out.write(f'<script type="application/octet-stream" id="{part.name}">'.encode())
            out.write(raw)
            out.write(b'</script>')
        out.write(b'</body></html>')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('output', type=Path, help='保存单文件录音棚的路径')
    bundle(parser.parse_args().output)
