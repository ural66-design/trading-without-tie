#!/usr/bin/env python3
"""Reject accidental return of height-triggered layout jumps and stale inline headers."""
from pathlib import Path
import re

root = Path(__file__).resolve().parent.parent
site = root / 'site'
languages = ('ru','en','es','pt-BR','tr','fil','id','ms','th','vi','hi')
modal_paths = ('fast-money-bot','fast-money-bot/instruction','t-capital','t-capital/instruction')
header = (root/'tools/legal-compact-header.js').read_text(encoding='utf-8').strip()
css = (site/'src/site.css').read_text(encoding='utf-8')
assert '100svh' in css and 'const layouts = new WeakMap()' in header
for match in re.finditer(r'@media\s*([^{}]+)\{', css):
    if not re.search(r'(?<!device-)(?:min|max)-height\s*:', match[1]):
        continue
    depth, end = 1, match.end()
    while depth and end < len(css):
        depth += (css[end] == '{') - (css[end] == '}')
        end += 1
    assert '.home' not in css[match.end():end], f'Height-triggered homepage layout: {match[1]}'
versions = set()
count = 0
for lang in languages:
    for dest in modal_paths:
        path = site/lang/dest/'index.html'
        data = path.read_text(encoding='utf-8')
        assert header in data, f'Stale generated legal header: {path}'
        count += 1
    for path in (site/lang).rglob('index.html'):
        data = path.read_text(encoding='utf-8')
        refs = re.findall(r'/src/site\.css(?:\?v=([^"\s>]+))?(?=["\s>])', data)
        versions.update(refs)
assert len(versions) == 1 and '' not in versions, f'Inconsistent shared CSS versions: {versions}'
print(f'Layout stability: {count} legal headers; one shared CSS revision; no height-switching homepage.')
