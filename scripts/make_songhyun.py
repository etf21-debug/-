#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""24/ 판(박성아 · 24부동산중개법인)을 오채미 대표 · 송현부동산 판(songhyun/)으로 변환."""
import os
import re
import urllib.parse

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
SRC = os.path.join(ROOT, "24", "index.html")
DST_DIR = os.path.join(ROOT, "songhyun")
DST = os.path.join(DST_DIR, "index.html")

PHONE_T = "061-691-8588"
PHONE_H = "010-2697-8588"
TEL_T = "tel:" + PHONE_T.replace("-", "")
TEL_H = "tel:" + PHONE_H.replace("-", "")
NAME = "오채미"
CORP = "송현부동산 공인중개사사무소"
SHORT = "송현부동산"
REG = "46130-2020-00030"
ADDR = "전남 여수시 웅천로 348"
SPEC = "땅·상가·아파트 · 분양권·컨설팅"

html = open(SRC, encoding="utf-8").read()

# ── 1) 푸터 법정 표기 (연락처·이메일·홈페이지·매물 링크 정리) ─────────────────
old_fbrand = '<div class="fbrand"><span class="mark" style="width:24px;height:24px;border-radius:7px;background:linear-gradient(145deg,#D4AF37,#A9822C);color:#143A31;display:grid;place-items:center;font-size:12px;font-weight:900">🏢</span> 24부동산중개법인(주) · 여수 소제지구 중흥S-클래스 우미린</div>'
new_fbrand = ('<div class="fbrand"><span class="mark" style="width:24px;height:24px;border-radius:7px;'
              'background:linear-gradient(145deg,#D4AF37,#A9822C);color:#143A31;display:grid;place-items:center;'
              'font-size:12px;font-weight:900">🏠</span> 송현부동산 공인중개사사무소 · 여수 소제지구 중흥S-클래스 우미린</div>')
assert old_fbrand in html
html = html.replace(old_fbrand, new_fbrand)

old_flines = [
    '<span class="fline">상호 : 24부동산중개법인(주) · 대표 공인중개사 : 박성아 · 등록번호 : 46130-2019-00030 · Tel : 061-682-3456 · Mobile : 010-5681-0459 · Fax : 061-682-4990 · E-mail : licj7300@naver.com · 소재지 : 전남 여수시 웅남2길 6(웅천동)</span>',
    '<span class="fline">분양 상담 : 박성아 대표 <a href="tel:01056810459">010-5681-0459</a> · 사무실 <a href="tel:0616823456">061-682-3456</a> · Fax 061-682-4990 · <a href="mailto:licj7300@naver.com">licj7300@naver.com</a></span>',
    '<span class="fline">홈페이지 : 24부동산.com</span>',
    '<span class="fline">매물 보기 : <a href="./jangmi/" style="color:#F0DC9A;text-decoration:underline">여수 아파트 매매·전세·분양권 매물 112건 (웅천·소호·학동·죽림·여서)</a></span>',
]
new_flines = (
    f'<span class="fline">상호 : {CORP} · 대표 공인중개사 : {NAME} · 등록번호 : <span class="nw">{REG}</span> · Tel : <span class="nw">{PHONE_T}</span> · Mobile : <span class="nw">{PHONE_H}</span> · 소재지 : {ADDR}</span>\n'
    f'    <span class="fline">전문분야 : {SPEC}</span>\n'
    f'    <span class="fline">분양 상담 : {NAME} 대표 <a class="nw" href="{TEL_H}">{PHONE_H}</a> · 사무실 <a class="nw" href="{TEL_T}">{PHONE_T}</a></span>'
)
for ln in old_flines:
    assert ln in html, ln[:60]
    html = html.replace(ln, new_flines if ln is old_flines[0] else "")

# ── 2) 상단바 브랜드 ─────────────────────────────────────────────────────────
old_brand = '<div class="brand"><span class="mark">🏢</span> <span class="nm">24부동산중개법인(주) <span class="bnum">061-682-3456</span></span></div>'
new_brand = '<div class="brand"><span class="mark">🏠</span> <span class="nm">송현부동산 <span class="bnum">061-691-8588</span></span></div>'
assert old_brand in html
html = html.replace(old_brand, new_brand)

# ── 3) 지명 안내 바 ─────────────────────────────────────────────────────────
old_nb = "데스크에서 <b>‘박성아 대표(24부동산중개법인)’</b>를 말씀하시면"
new_nb = "데스크에서 <b>‘오채미 대표(송현부동산)’</b>를 말씀하시면"
assert old_nb in html
html = html.replace(old_nb, new_nb)

# ── 4) 히어로 영상 카드 (24 → 송현, 전문분야 반영) ────────────────────────────
old_vid = ('<span class="vv vv-txt"><b>24</b><em>박성아<br>대표</em></span>\n'
           '        <span class="vt">\n'
           '          <b>🏢 24부동산중개법인(주)</b>\n'
           '          <span>박성아 대표 · 여수 소제지구 우미린 전담 상담 (방문예약·동·호 지정·대출)</span>')
new_vid = ('<span class="vv vv-txt"><b>송현</b><em>오채미<br>대표</em></span>\n'
           '        <span class="vt">\n'
           '          <b>🏠 송현부동산 공인중개사사무소</b>\n'
           '          <span>오채미 대표 · 땅·상가·아파트 · 분양권·컨설팅 — 여수 소제지구 우미린 전담 상담</span>')
assert old_vid in html
html = html.replace(old_vid, new_vid)
html = html.replace('aria-label="24부동산중개법인 박성아 대표 전화 상담"',
                    'aria-label="송현부동산 오채미 대표 전화 상담"')

# ── 5) 안내 카드에 전문분야 행 추가 ─────────────────────────────────────────
old_info = ('<div class="info-row">\n'
            '            <span class="ic">🏠</span>\n'
            '            <span><span class="k">견본주택(모델하우스)</span><span class="v">여수시 웅천동 1807-3번지</span></span>\n'
            '          </div>')
new_info = ('<div class="info-row">\n'
            '            <span class="ic">🔑</span>\n'
            '            <span><span class="k">전문분야</span><span class="v">땅·상가·아파트 · 분양권·컨설팅</span></span>\n'
            '          </div>\n'
            '          <div class="info-row">\n'
            '            <span class="ic">🏠</span>\n'
            '            <span><span class="k">견본주택(모델하우스)</span><span class="v">여수시 웅천동 1807-3번지</span></span>\n'
            '          </div>')
assert old_info in html
html = html.replace(old_info, new_info)

# ── 6) 문자 예약 링크 (지명 문구 교체) ───────────────────────────────────────
sms_body = ("안녕하세요. 여수 소제지구 중흥S-클래스 우미린 방문예약 문의드립니다. "
            "(오채미 대표 지명) 성함: / 방문희망일: / 관심평형: ")
m = re.search(r'href="sms:[^"]*"', html)
assert m
html = html.replace(m.group(0), 'href="sms:' + PHONE_H + '?body=' + urllib.parse.quote(sms_body) + '"')

# ── 7) 접수 태그 ────────────────────────────────────────────────────────────
old_tag = "if (noteHidden) noteHidden.value = '[24부동산중개법인 박성아 대표] ' + parts.join(' · ');"
new_tag = "if (noteHidden) noteHidden.value = '[송현부동산] 오채미 대표 · ' + parts.join(' · ');"
assert old_tag in html
html = html.replace(old_tag, new_tag)

# ── 8) 남은 상호·이름·연락처·등록번호·주소 일괄 교체 ─────────────────────────
pairs = [
    ("24부동산중개법인(주)", CORP),
    ("24부동산중개법인", CORP),
    ("24부동산.com", SHORT),
    ("24부동산", SHORT),
    ("박성아", NAME),
    ("tel:01056810459", TEL_H),
    ("010-5681-0459", PHONE_H),
    ("tel:0616823456", TEL_T),
    ("061-682-3456", PHONE_T),
    ("061-682-4990", ""),
    ("46130-2019-00030", REG),
    ("전남 여수시 웅남2길 6(웅천동)", ADDR),
    ("https://etf21-debug.github.io/-/24/", "https://etf21-debug.github.io/-/songhyun/"),
    ("og-24-umilynn-2026.png", "og-songhyun-umilynn-2026.png"),
]
for a, b in pairs:
    html = html.replace(a, b)

# ── 9) 문구 다듬기 ─────────────────────────────────────────────────────────
fixes = [
    ("<b>송현부동산 공인중개사사무소 사무실 상담</b>", "<b>송현부동산 사무실 상담</b>"),
    ("웅천동 사무실 <b>061-691-8588</b>", "웅천 사무실(웅천로 348) <b>061-691-8588</b>"),
    ('<span><span class="who">전매 매칭 · 매물 문의</span>송현부동산 공인중개사사무소</span>',
     '<span><span class="who">전매 매칭 · 매물 문의</span>송현부동산</span>'),
    ("모델하우스 방문예약, 오채미 대표, 웅천동 부동산",
     "모델하우스 방문예약, 오채미 대표, 여수 땅·상가·아파트 중개, 여수 분양권 컨설팅, 웅천로 부동산"),
    ("</span>\n    \n    \n    \n    <span class=\"fline\">견본주택", "</span>\n    <span class=\"fline\">견본주택"),
]
for a, b in fixes:
    assert a in html, a[:50]
    html = html.replace(a, b)

# 남은 "· ·" 나 " · " 중복 정리
html = html.replace(" ·  · ", " · ")

# ── 10) 아이콘·매니페스트는 songhyun/ 폴더 것으로 ────────────────────────────
icon_fixes = [
    ('href="../icon-192.png"', 'href="./icon-192.png"'),
    ('href="../icon-512.png"', 'href="./icon-512.png"'),
    ('href="../favicon.ico"', 'href="./favicon.ico"'),
    ('href="../apple-touch-icon.png"', 'href="./apple-touch-icon.png"'),
]
for a, b in icon_fixes:
    assert a in html, a
    html = html.replace(a, b)

# ── 11) 푸터 번호가 줄 중간에서 끊기지 않도록 ───────────────────────────────
html = html.replace(
    "footer .fline{display:block}",
    "footer .fline{display:block;word-break:keep-all}\n  footer .nw{white-space:nowrap}",
)

os.makedirs(DST_DIR, exist_ok=True)
open(DST, "w", encoding="utf-8").write(html)
print("written", DST, len(html))
