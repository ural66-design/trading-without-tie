#!/usr/bin/env python3
"""Refresh the first-frame legal fragments after editing a standalone document."""
import argparse
from html import escape, unescape
from pathlib import Path
import re
from urllib.parse import urljoin

HERE = Path(__file__).resolve().parent
SITE = HERE.parent / 'site'
LANGUAGES = ('ru', 'en', 'es', 'pt-BR', 'tr', 'fil', 'id', 'ms', 'th', 'vi', 'hi')
DOCS = ('legal', 'privacy', 'risks')
MODAL_PATHS = ('fast-money-bot/', 'fast-money-bot/instruction/', 't-capital/', 't-capital/instruction/')
HEAD_JS = (HERE / 'legal-first-frame-head.js').read_text(encoding='utf-8').strip()
BODY_JS = (HERE / 'legal-first-frame-body.js').read_text(encoding='utf-8').strip()
COMPACT_JS = (HERE / 'legal-compact-header.js').read_text(encoding='utf-8').strip()
COMPACT_CSS = (HERE / 'legal-compact-header.css').read_text(encoding='utf-8').strip()
HEAD_START, HEAD_END = '<!-- legal-first-frame-head -->', '<!-- /legal-first-frame-head -->'
BODY_START, BODY_END = '<!-- legal-first-frame-body -->', '<!-- /legal-first-frame-body -->'


def raw(file):
    return file.read_bytes().decode('utf-8')


def extract(file, url):
    # The standalone documents share one agreed structure. Fail instead of
    # silently publishing an incomplete fragment if that structure changes.
    main = re.search(r'<main class="panel legal-copy">(.*?)</main>', raw(file), re.S)
    if not main:
        raise ValueError(f'Missing legal document: {file}')
    strip = re.fullmatch(r'\s*(?:<nav\b[^>]*>.*?</nav>|<a\b[^>]*\bclass="back"[^>]*>.*?</a>)\s*<h1\b[^>]*>.*?</h1>(.*)', main[1], re.S)
    if not strip or not re.search(r'<h2\b', strip[1]):
        raise ValueError(f'Unexpected legal document structure: {file}')

    def link(match):
        return match[1] + escape(urljoin(url, unescape(match[2])), quote=True) + match[3]

    return re.sub(r'(<a\b[^>]*?\bhref=")([^"]+)(")', link, strip[1])


def replace_generated(old, head, body):
    for start, end in ((HEAD_START, HEAD_END), (BODY_START, BODY_END)):
        old = re.sub(re.escape(start) + r'.*?' + re.escape(end), '', old, flags=re.S)
    assert '</head>' in old and '</body>' in old
    # Near the top of head so a streamed response cannot paint the wrong view.
    insertion = re.search(r'<meta charset="utf-8">', old, re.I)
    assert insertion
    old = old[:insertion.end()] + HEAD_START + head + HEAD_END + old[insertion.end():]
    return old.replace('</body>', BODY_START + body + BODY_END + '</body>', 1)


def generate(check):
    changed = []
    for lang in LANGUAGES:
        source = {
            doc: extract(SITE / lang / doc / 'index.html', f'https://www.vladimir1.com/{lang}/{doc}/')
            for doc in DOCS
        }
        templates = ''.join(f'<template id="legal-initial-{doc}">{content}</template>' for doc, content in source.items())
        for dest in (*DOCS, *MODAL_PATHS):
            modal = dest in MODAL_PATHS
            file = SITE / lang / dest / 'index.html'
            old = raw(file)
            css = '<style>html[data-legal-preparing] body{visibility:hidden}' + ('\n' + COMPACT_CSS if modal else '') + '</style>'
            script = HEAD_JS.replace("root.dataset.legalFirstFrame === 'dialog'", 'true' if modal else 'false')
            body_script = BODY_JS
            if modal:
                anchor = '''    dialog.showModal();\n    dialog.querySelector('[data-legal-tab][aria-selected="true"]')?.focus({preventScroll: true});'''
                boot = ('    dialog.showModal();\n'
                        "    const compact = document[Symbol.for('vladimir1.compact-legal-header')]?.(dialog);\n"
                        '''    (compact ?? dialog.querySelector('[data-legal-tab][aria-selected="true"]'))?.focus({preventScroll: true});''')
                if body_script.count(anchor) != 1:
                    raise RuntimeError('Expected exactly one direct legal modal focus anchor')
                body_script = COMPACT_JS + '\n' + body_script.replace(anchor, boot)
            new = replace_generated(old, css + '<script>\n' + script + '\n</script>',
                                    (templates if modal else '') + '<script>\n' + body_script + '\n</script>')
            if dest.endswith('/instruction/'):
                revision = 'static-center-guide-1'
            else:
                revision = 'static-center-legal-1' if modal else 'static-center-doc-1'
            new = re.sub(r'(/src/app\.js\?v=)[^"]+', r'\g<1>' + revision, new)
            if new != old:
                changed.append(str(file.relative_to(SITE)))
                if not check:
                    file.write_bytes(new.encode('utf-8'))
    return changed


if __name__ == '__main__':
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument('--check', action='store_true', help='fail if generated documents are out of date')
    check = args.parse_args().check
    changes = generate(check)
    print(f'{len(changes)} legal first-frame files to update' if check else f'{len(changes)} updated files')
    if check and changes:
        raise SystemExit('\n'.join(changes))
