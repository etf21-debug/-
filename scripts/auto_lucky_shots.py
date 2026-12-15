#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""🚗 /auto/ 행운 색·출고 길일 카드 + 시승·출고 감사 소개 연계 검증 (390×844)."""
import os
import sys
from playwright.sync_api import sync_playwright

URL = sys.argv[1] if len(sys.argv) > 1 else "file:///workspace/tmpwork/wt-tutor/auto/index.html"
TAG = sys.argv[2] if len(sys.argv) > 2 else "2026-12-16"
OUT = "/workspace/downloads"
os.makedirs(OUT, exist_ok=True)
CHROME = "/workspace/tmpwork/chrome-linux64/chrome"
LIB = "/workspace/tmpwork/libs/usr/lib/x86_64-linux-gnu:/workspace/.work/libs/usr/lib/x86_64-linux-gnu"

errors, console_msgs, res = [], [], {}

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
    pg.wait_for_timeout(800)

    res["title"] = pg.title()
    res["overflow_390"] = pg.evaluate("document.documentElement.scrollWidth > window.innerWidth + 1")
    res["card_present"] = pg.is_visible("#luckyCard")
    res["idx_seq"] = pg.eval_on_selector_all("#pane-home .card-h .idx", "els => els.map(e=>e.textContent)")

    # 행운 색 · 길일
    pg.fill("#luckBirth", "1985-03-07")
    pg.click("#luckGo")
    pg.wait_for_timeout(500)
    res["luck_visible"] = pg.is_visible("#luckOut")
    res["luck_hero"] = pg.inner_text("#luckOut .taste-hero .v")
    res["luck_swatches"] = pg.eval_on_selector_all("#luckOut .swatch-row .sw", "els => els.map(e=>e.textContent.trim())")
    res["luck_days"] = pg.eval_on_selector_all("#luckOut .day", "els => els.map(e=>e.innerText.replace(/\\n/g,' | '))")
    res["luck_tags"] = pg.eval_on_selector_all("#luckOut .day .tag", "els => els.map(e=>e.textContent)")
    pg.evaluate("(()=>{const el=document.querySelector('#luckyCard');window.scrollTo(0,el.getBoundingClientRect().top+window.pageYOffset-108);})()")
    pg.wait_for_timeout(400)
    pg.screenshot(path=os.path.join(OUT, "auto_lucky_%s.png" % TAG))
    res["overflow_luck"] = pg.evaluate("document.documentElement.scrollWidth > window.innerWidth + 1")

    # 요약 복사
    pg.click("#luckCopy")
    pg.wait_for_timeout(300)
    res["copy_toast"] = pg.inner_text("#toast")

    # 감사 인사 복사 → 클립보드 or 토스트
    pg.click("#luckThanks")
    pg.wait_for_timeout(300)
    res["thanks_toast"] = pg.inner_text("#toast")

    # 소개 링크 만들기 → 모달 + 감사 문구 2종
    pg.click("#luckRef")
    pg.wait_for_timeout(700)
    pg.fill("#rfName", "김철수")
    pg.fill("#rfTel", "5678")
    pg.wait_for_timeout(500)
    res["modal_on"] = "on" in (pg.get_attribute("#rfModal", "class") or "")
    res["extra_msgs"] = pg.eval_on_selector_all("#rfExtra .rf-msg", "els => els.length")
    res["extra_heads"] = pg.eval_on_selector_all("#rfExtra .rf-msg .h b", "els => els.map(e=>e.textContent)")
    res["extra_has_ref"] = "?ref=" in pg.inner_text("#rfExtra")
    res["rf_link"] = pg.inner_text("#rfLink")
    pg.screenshot(path=os.path.join(OUT, "auto_ref_%s.png" % TAG))
    pg.click("#rfExtra [data-x='0']")
    pg.wait_for_timeout(300)
    res["extra_copy_toast"] = pg.inner_text("#rfToast") or pg.inner_text("#toast")
    pg.click("#rfClose")
    pg.wait_for_timeout(300)

    # 기존 기능 회귀: 할부 계산·쇼츠·상담
    pg.click("[data-tab='calc']")
    pg.wait_for_timeout(300)
    res["calc_pay"] = pg.inner_text("#calcPay")
    pg.click("[data-tab='shorts']")
    pg.wait_for_timeout(300)
    res["shorts_blocks"] = pg.eval_on_selector_all("#shortOut .out", "els => els.length")
    pg.click("[data-tab='home']")
    pg.wait_for_timeout(250)
    pg.evaluate("window.scrollTo(0,0)")
    pg.wait_for_timeout(200)
    pg.screenshot(path=os.path.join(OUT, "auto_top_%s.png" % TAG))

    # 다크 모드
    ctx2 = b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2,
                         is_mobile=True, has_touch=True, color_scheme="dark", locale="ko-KR")
    pg2 = ctx2.new_page()
    pg2.on("pageerror", lambda e: errors.append("dark pageerror: %s" % e))
    pg2.goto(URL, wait_until="load")
    pg2.wait_for_timeout(700)
    pg2.fill("#luckBirth", "1985-03-07")
    pg2.click("#luckGo")
    pg2.wait_for_timeout(500)
    pg2.evaluate("(()=>{const el=document.querySelector('#luckyCard');window.scrollTo(0,el.getBoundingClientRect().top+window.pageYOffset-108);})()")
    pg2.wait_for_timeout(350)
    pg2.screenshot(path=os.path.join(OUT, "auto_lucky_dark_%s.png" % TAG))
    res["dark_overflow"] = pg2.evaluate("document.documentElement.scrollWidth > window.innerWidth + 1")
    ctx2.close()

    # 넓은 화면
    ctx3 = b.new_context(viewport={"width": 1280, "height": 900})
    pg3 = ctx3.new_page()
    pg3.on("pageerror", lambda e: errors.append("wide pageerror: %s" % e))
    pg3.goto(URL, wait_until="load")
    pg3.wait_for_timeout(600)
    pg3.click("#luckGo")
    pg3.wait_for_timeout(400)
    res["wide_overflow"] = pg3.evaluate("document.documentElement.scrollWidth > window.innerWidth + 1")
    ctx3.close()

    b.close()

print("== RESULT ==")
for k, v in res.items():
    print("%-22s %s" % (k, v))
print("== CONSOLE (error/warning) ==")
print("\n".join(console_msgs) if console_msgs else "(none)")
print("== PAGE ERRORS ==")
print("\n".join(errors) if errors else "(none)")
