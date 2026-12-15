#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""📚 /tutor/ 앱 390×844 검증 — 6문항 진단·무료체험 문구·소개 링크·학부모 명단 + 콘솔 오류 수집."""
import os
import sys
from playwright.sync_api import sync_playwright

URL = sys.argv[1] if len(sys.argv) > 1 else "file:///workspace/tmpwork/wt-tutor/tutor/index.html"
TAG = sys.argv[2] if len(sys.argv) > 2 else "2026-12-16"
OUT = "/workspace/downloads"
os.makedirs(OUT, exist_ok=True)
CHROME = "/workspace/tmpwork/chrome-linux64/chrome"
LIB = "/workspace/tmpwork/libs/usr/lib/x86_64-linux-gnu:/workspace/.work/libs/usr/lib/x86_64-linux-gnu"

errors, console_msgs = [], []
res = {}

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME,
                          env={"LD_LIBRARY_PATH": LIB, "PATH": "/usr/bin:/bin"})
    ctx = b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2,
                        is_mobile=True, has_touch=True, locale="ko-KR",
                        user_agent=("Mozilla/5.0 (Linux; Android 13; SM-G991B) AppleWebKit/537.36 "
                                    "(KHTML, like Gecko) Chrome/120.0 Mobile Safari/537.36"))
    pg = ctx.new_page()
    pg.on("pageerror", lambda e: errors.append("pageerror: %s" % e))
    pg.on("console", lambda m: console_msgs.append("%s: %s" % (m.type, m.text)) if m.type in ("error", "warning") else None)

    pg.goto(URL, wait_until="load", timeout=60000)
    pg.wait_for_timeout(700)

    res["title"] = pg.title()
    res["bodyW"] = pg.evaluate("document.body.scrollWidth")
    res["viewW"] = pg.evaluate("window.innerWidth")
    res["overflow"] = pg.evaluate("document.documentElement.scrollWidth > window.innerWidth + 1")
    res["quiz_opts"] = pg.eval_on_selector_all("#quizBox .opt", "els => els.length")
    res["seed_rows"] = pg.eval_on_selector_all("#cList .prow", "els => els.length")
    res["tabs_fit"] = pg.evaluate("(()=>{const e=document.querySelector('.tabs .in');return e.scrollWidth<=e.clientWidth+1})()")
    pg.screenshot(path=os.path.join(OUT, "tutor_top_%s.png" % TAG))

    # 1) 성향 진단 — 각 문항 1번(집중형) 선택
    pg.click("[data-tab='diag']")
    pg.wait_for_timeout(300)
    for i in range(6):
        pg.click('#quizBox .q[data-q="%d"] .opt[data-o="0"]' % i)
        pg.wait_for_timeout(60)
    res["q_count"] = pg.inner_text("#qCount")
    pg.click("#qGo")
    pg.wait_for_timeout(500)
    res["diag_visible"] = pg.is_visible("#diagOut")
    res["diag_type"] = pg.inner_text("#diagOut .stamp b") if pg.is_visible("#diagOut") else "-"
    res["diag_strengths"] = pg.eval_on_selector_all("#diagOut .li", "els => els.length")
    res["crosslinks"] = pg.eval_on_selector_all("#diagOut .crosslinks a", "els => els.map(e=>e.getAttribute('href'))")
    pg.evaluate("(()=>{const el=document.querySelector('#diagOut');const y=el.getBoundingClientRect().top+window.pageYOffset-112;window.scrollTo(0,y);})()")
    pg.wait_for_timeout(400)
    pg.screenshot(path=os.path.join(OUT, "tutor_result_%s.png" % TAG))
    res["res_overflow"] = pg.evaluate("document.documentElement.scrollWidth > window.innerWidth + 1")

    # 2) 무료체험 문구
    pg.click("[data-tab='trial']")
    pg.wait_for_timeout(300)
    pg.fill("#trKid", "여수")
    pg.fill("#trParent", "이장미")
    pg.fill("#trPhone", "010-1234-5678")
    pg.fill("#trMemo", "연산이 느려서 매일 한 장씩 하고 싶어요")
    pg.click("#trGo")
    pg.wait_for_timeout(400)
    res["trial_ok"] = pg.is_visible("#trialOut pre")
    if res["trial_ok"]:
        txt = pg.inner_text("#trialOut pre")
        res["trial_head"] = txt.split("\n")[0]
        res["trial_has_diag"] = "진단 결과" in txt
        res["trial_has_free"] = "1회 무료" in txt
    pg.screenshot(path=os.path.join(OUT, "tutor_trial_%s.png" % TAG))

    # 3) 소개 링크 + 문구
    pg.click("[data-tab='ref']")
    pg.wait_for_timeout(300)
    pg.click("#rcBuild")
    pg.wait_for_timeout(350)
    res["ref_link"] = pg.inner_text("#refOut pre").strip() if pg.is_visible("#refOut pre") else "-"
    res["ref_msgs"] = pg.eval_on_selector_all("#refMsgs .msg", "els => els.length")
    # 복사 → 글상자 폴백 확인 (file:// 에서 클립보드 불가)
    pg.click("#refMsgs .copybtn")
    pg.wait_for_timeout(450)
    res["sheet_shown"] = pg.is_visible("#sheet") and not pg.is_hidden("#sheet")
    res["sheet_len"] = len(pg.inner_text("#sheetBox"))
    res["copy_toast"] = pg.inner_text("#toast")
    pg.screenshot(path=os.path.join(OUT, "tutor_ref_%s.png" % TAG))
    if pg.is_visible("#sheetClose2"):
        pg.click("#sheetClose2")
        pg.wait_for_timeout(200)

    # 4) 학부모 명단 · 다음 분 연락
    pg.click("[data-tab='call']")
    pg.wait_for_timeout(300)
    res["rows"] = pg.eval_on_selector_all("#cList .prow", "els => els.length")
    res["next_row"] = pg.eval_on_selector_all("#cList .prow.next", "els => els.length")
    pg.click(".prow.next .go")
    pg.wait_for_timeout(400)
    res["contact_sheet"] = pg.is_visible("#sheet")
    res["contact_text_has"] = "안부" in pg.inner_text("#sheetBox") and "체험 안내" in pg.inner_text("#sheetBox")
    pg.screenshot(path=os.path.join(OUT, "tutor_call_%s.png" % TAG))
    # ① 안부 복사 시도(클립보드 불가 → 글상자/toast)
    pg.click(".mm [data-m='hello']")
    pg.wait_for_timeout(400)
    res["toast"] = pg.inner_text("#toast")
    pg.click(".mm [data-m='done']")
    pg.wait_for_timeout(400)
    res["after_done_rows_done"] = pg.eval_on_selector_all("#cList .prow .st[data-s='1']", "els => els.length")

    # 5) 붙여넣기 정리
    pg.fill("#cBulk", "정하윤, 010-5555-6666, 초5, 서준 · 과학\n김민서, 010-7777-8888, 초2")
    pg.click("#cBulkGo")
    pg.wait_for_timeout(400)
    res["after_bulk_rows"] = pg.eval_on_selector_all("#cList .prow", "els => els.length")

    # 6) ?ref= 배너
    pg2 = ctx.new_page()
    pg2.on("pageerror", lambda e: errors.append("ref pageerror: %s" % e))
    pg2.goto(URL + "?ref=HANEUL1", wait_until="load", timeout=60000)
    pg2.wait_for_timeout(600)
    res["refbar"] = pg2.is_visible("#refBar")
    res["refbar_text"] = pg2.inner_text("#refWho") if res["refbar"] else "-"
    pg2.screenshot(path=os.path.join(OUT, "tutor_refbanner_%s.png" % TAG))
    pg2.close()

    # 7) 다크 모드
    ctx2 = b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2,
                         is_mobile=True, has_touch=True, color_scheme="dark", locale="ko-KR")
    pg3 = ctx2.new_page()
    pg3.on("pageerror", lambda e: errors.append("dark pageerror: %s" % e))
    pg3.goto(URL, wait_until="load")
    pg3.wait_for_timeout(600)
    res["dark_bg"] = pg3.evaluate("getComputedStyle(document.body).backgroundColor")
    res["dark_overflow"] = pg3.evaluate("document.documentElement.scrollWidth > window.innerWidth + 1")
    pg3.screenshot(path=os.path.join(OUT, "tutor_dark_%s.png" % TAG))
    ctx2.close()

    # 8) 넓은 화면
    ctx3 = b.new_context(viewport={"width": 1280, "height": 900})
    pg4 = ctx3.new_page()
    pg4.goto(URL, wait_until="load")
    pg4.wait_for_timeout(500)
    res["wide_overflow"] = pg4.evaluate("document.documentElement.scrollWidth > window.innerWidth + 1")
    pg4.screenshot(path=os.path.join(OUT, "tutor_wide_%s.png" % TAG))
    ctx3.close()

    b.close()

print("== RESULT ==")
for k, v in res.items():
    print("%-24s %s" % (k, v))
print("== CONSOLE (error/warning) ==")
print("\n".join(console_msgs) if console_msgs else "(none)")
print("== PAGE ERRORS ==")
print("\n".join(errors) if errors else "(none)")
