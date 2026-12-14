#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""각 사이트 index.html <head> 에 PWA manifest / 아이콘 / 테마 메타를 넣는다 (idempotent)."""
import os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, "..", "gh-yeosu-umilynn"))
ROOT = os.path.abspath(os.path.join(HERE, "..", "gh-root"))

JOBS = [
    (os.path.join(REPO, "index.html"), "#0B3B2E", "우미린 분양"),
    (os.path.join(REPO, "deck", "index.html"), "#064E3B", "우미린 브리핑"),
    (os.path.join(REPO, "jangmi", "index.html"), "#881337", "장미부동산"),
    (os.path.join(REPO, "etf21", "index.html"), "#0F172A", "복리 연구소"),
    (os.path.join(REPO, "stock-fortune", "index.html"), "#0A2E24", "주역 운세"),
    (os.path.join(ROOT, "index.html"), "#2C2214", "분양 포털"),
]

BLOCK = """<link rel="manifest" href="./manifest.json">
<link rel="icon" type="image/png" sizes="192x192" href="./icon-192.png">
<link rel="icon" type="image/png" sizes="512x512" href="./icon-512.png">
<link rel="shortcut icon" href="./favicon.ico">
<link rel="apple-touch-icon" sizes="180x180" href="./apple-touch-icon.png">
<meta name="theme-color" content="{theme}">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="apple-mobile-web-app-title" content="{short}">
"""


def patch(path, theme, short):
    with open(path, encoding="utf-8") as fh:
        html = fh.read()
    if 'rel="manifest"' in html:
        print("skip (already has manifest):", path)
        return False
    block = BLOCK.format(theme=theme, short=short)

    # 1) 기존 data: SVG 파비콘 줄 제거
    html = re.sub(r'^.*rel="icon" href="data:image/svg\+xml.*\n', "", html, flags=re.M)
    # 2) 기존 theme-color 메타는 새 블록으로 대체
    if re.search(r'^<meta name="theme-color"[^>]*>\n', html, flags=re.M):
        html = re.sub(r'^<meta name="theme-color"[^>]*>\n', block, html, count=1, flags=re.M)
    else:
        html = html.replace("</head>", block + "</head>", 1)
    with open(path, "w", encoding="utf-8") as fh:
        fh.write(html)
    print("patched:", path)
    return True


if __name__ == "__main__":
    changed = 0
    for p, theme, short in JOBS:
        if not os.path.isfile(p):
            print("MISSING:", p, file=sys.stderr)
            continue
        changed += bool(patch(p, theme, short))
    print("changed files:", changed)
