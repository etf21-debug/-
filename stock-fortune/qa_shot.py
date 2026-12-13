import sys, json
from playwright.sync_api import sync_playwright

URL = "https://etf21-debug.github.io/-/stock-fortune/"
OUT = "build/gh-yeosu-umilynn/stock-fortune/qa"

with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2,
                        locale="ko-KR", timezone_id="Asia/Seoul")
    pg = ctx.new_page()
    errors = []
    pg.on("console", lambda m: errors.append(f"{m.type}: {m.text}") if m.type in ("error", "warning") else None)
    pg.on("pageerror", lambda e: errors.append(f"pageerror: {e}"))
    pg.goto(URL, wait_until="networkidle")
    pg.wait_for_timeout(800)
    pg.screenshot(path=f"{OUT}/m1_top.png", full_page=False)

    # 신호판 전체
    pg.locator("#signals").screenshot(path=f"{OUT}/m2_signals.png")
    # 시뮬레이터
    pg.locator("#sim").screenshot(path=f"{OUT}/m3_sim.png")
    # 폼 + 산업
    pg.locator("#fortune").screenshot(path=f"{OUT}/m4_form.png")

    # 시뮬레이터 조작: 30 이하 + K 18 + D 15
    pg.click("button[data-th='30']")
    pg.fill("#simK", "18")
    pg.dispatch_event("#simK", "input")
    pg.fill("#simD", "15")
    pg.dispatch_event("#simD", "input")
    pg.wait_for_timeout(300)
    pg.locator("#sim").screenshot(path=f"{OUT}/m5_sim_bottom.png")
    sim_text = pg.locator("#simVerdict").inner_text()

    # 과열 테스트
    pg.fill("#simK", "86")
    pg.dispatch_event("#simK", "input")
    pg.wait_for_timeout(200)
    sim_hot = pg.locator("#simVerdict").inner_text()

    # 다시 20 이하 기준
    pg.click("button[data-th='20']")
    pg.fill("#simK", "28"); pg.dispatch_event("#simK", "input")

    # 운세 실행
    pg.fill("#fName", "왕교수")
    pg.fill("#fBirth", "1967-12-25")
    pg.select_option("#fCountry", "전체")
    pg.click("#fRun")
    pg.wait_for_timeout(900)
    pg.locator("#fortune").screenshot(path=f"{OUT}/m6_fortune.png")
    pg.locator("#industry").screenshot(path=f"{OUT}/m7_industry.png")
    pg.locator("#contact").screenshot(path=f"{OUT}/m8_contact.png")

    fortune_text = pg.locator("#fortuneResult").inner_text()
    ind_text = pg.locator("#industry").inner_text()
    pg.screenshot(path=f"{OUT}/m9_full.png", full_page=True)

    # 데스크톱
    ctx2 = b.new_context(viewport={"width": 1280, "height": 900}, device_scale_factor=1,
                         locale="ko-KR", timezone_id="Asia/Seoul")
    pg2 = ctx2.new_page()
    pg2.goto(URL, wait_until="networkidle")
    pg2.wait_for_timeout(600)
    pg2.screenshot(path=f"{OUT}/d1_top.png")
    pg2.fill("#fName", "왕교수")
    pg2.fill("#fBirth", "1967-12-25")
    pg2.click("#fRun")
    pg2.wait_for_timeout(800)
    pg2.locator("#signals").screenshot(path=f"{OUT}/d2_signals.png")
    pg2.locator("#fortuneResult").screenshot(path=f"{OUT}/d3_fortune.png")
    sf = pg2.evaluate("()=>({w:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth})")

    # 검증: 값 존재, NaN/undefined 없음
    body = pg.evaluate("()=>document.body.innerText")
    checks = {
        "errors": errors,
        "sim_green": sim_text,
        "sim_hot": sim_hot,
        "has_NaN": ("NaN" in body) or ("undefined" in body),
        "scroll_w_mobile": pg.evaluate("()=>({w:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth})"),
        "scroll_w_desktop": sf,
        "fortune_rows": fortune_text,
        "industry": ind_text,
    }
    print(json.dumps(checks, ensure_ascii=False, indent=1))
    b.close()
