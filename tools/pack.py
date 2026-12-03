"""Build a standalone playable HTML using only Python's standard library."""
import base64
import json
import mimetypes
import re
from pathlib import Path
from urllib.parse import urlsplit


ROOT = Path(__file__).resolve().parents[1]
TYPES = {'.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.webp': 'image/webp'}


def data_uri(path):
    mime = TYPES.get(path.suffix.lower()) or mimetypes.guess_type(path.name)[0]
    if mime is None or not mime.startswith(('image/', 'audio/')):
        return None
    data = base64.b64encode(path.read_bytes()).decode('ascii')
    return 'data:' + mime + ';base64,' + data


def build():
    html = (ROOT / 'index.html').read_text(encoding='utf-8')
    assets = {}
    for area in ('assets', 'examples'):
        for file in sorted((ROOT / area).rglob('*')):
            if not file.is_file() or file.name == 'dance-preview.gif':
                continue
            encoded = data_uri(file)
            if encoded:
                assets[file.relative_to(ROOT).as_posix()] = encoded

    def inline_js(match):
        code = (ROOT / urlsplit(match[1]).path).read_text(encoding='utf-8')
        return '<script>\n' + re.sub('</script', lambda _: r'<\/script', code, flags=re.I) + '\n</script>'

    def inline_style(match):
        return '<style>\n' + (ROOT / match[1]).read_text(encoding='utf-8') + '\n</style>'

    html = re.sub(r'<script src="([^"]+)"></script>', inline_js, html)
    html = re.sub(r'<link rel="stylesheet" href="([^"]+)">', inline_style, html)
    html = html.replace('href="assets/scene/emblem.webp"', 'href="' + assets['assets/scene/emblem.webp'] + '"')
    table = json.dumps(assets, ensure_ascii=True, separators=(',', ':')).replace('<', r'\u003c')
    html = html.replace('<head>', '<head>\n<script>window.ClassroomAssets=' + table + '</script>', 1)
    target = ROOT / 'play.html'
    temporary = target.with_suffix('.tmp')
    temporary.write_text(html, encoding='utf-8')
    temporary.replace(target)
    print('已打包 play.html（' + str(target.stat().st_size) + ' 字节）')


if __name__ == '__main__':
    build()
