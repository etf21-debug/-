# -*- coding: utf-8 -*-
"""복리 연구소 — 접힘/다크/버튼 동작 추가 점검 (로컬 http 서버)."""
import threading, http.server, functools, socketserver, pathlib

ROOT = pathlib.Path(__file__).resolve().parents[1] / "etf21"
SHOTS = pathlib.Path(__file__).resolve().parents[1] / "scripts" / "shots"
SHOTS.mkdir(exist_ok=True)
handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(ROOT))
socketserver.TCPServer.allow_reuse_address = True
srv = socketserver.TCPServer(("127.0.0.1", 8766), handler)
threading.Thread(target=srv.serve_forever, daemon=True).start()

from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch()
    for label, scheme in [("light", "light"), ("dark", "dark")]:
        ctx = b.new_context(viewport={"width": 390, "height": 844}, color_scheme=scheme, is_mobile=True, has_touch=True)
        pg = ctx.new_page()
        errs = []
        pg.on("console", lambda m, e=errs: e.append(m.text) if m.type == "error" else None)
        pg.on("pageerror", lambda x, e=errs: e.append(str(x)))
        pg.goto("http://127.0.0.1:8766/", wait_until="load")
        pg.wait_for_timeout(2000)

        # 1) 종목 접힘 열기 → NVDA 선택
        pg.click(".pick-more > summary")
        pg.wait_for_timeout(400)
        pg.click("[data-idx='NVDA']")
        pg.wait_for_timeout(1200)
        print(label, "NVDA:", pg.evaluate("() => [document.getElementById('idxDesc').textContent, document.getElementById('stFinal').textContent, document.getElementById('shortsCtaNow').textContent]"))
        pg.screenshot(path=str(SHOTS / f"detail_{label}_stock.png"))

        # 2) 고급 설정(배당) 열기
        pg.click(".adv-box > summary")
        pg.wait_for_timeout(300)
        pg.screenshot(path=str(SHOTS / f"detail_{label}_adv.png"))

        # 3) 더 깊이 계산하기 열기
        pg.click("#moreCalc > summary")
        pg.wait_for_timeout(800)
        print(label, "moreCalc tc:", pg.evaluate("() => document.getElementById('tcRateTxt').textContent"))
        pg.screenshot(path=str(SHOTS / f"detail_{label}_more.png"), full_page=False)
        # 4) 1v3 카드 내용
        print(label, "pcmp:", pg.evaluate("() => (document.querySelector('.pcmp-gap')||{}).textContent"))

        # 5) 롤링 백테스트
        pg.click("[data-bbt='rolling']")
        pg.wait_for_timeout(1500)
        print(label, "rolling:", pg.evaluate("() => document.getElementById('rollTitle').textContent"))
        pg.click("[data-bbt='single']")
        pg.wait_for_timeout(500)

        # 6) 달러 전환
        pg.click("#curUSD")
        pg.wait_for_timeout(1200)
        print(label, "USD:", pg.evaluate("() => [document.getElementById('stFinal').textContent, document.getElementById('stFinalKrw').textContent, document.getElementById('shortsCtaNow').textContent]"))
        # 7) 공유 문구
        print(label, "share:", pg.evaluate("() => buildShareText().slice(0,120)"))

        if errs:
            print(label, "ERRORS:", errs[:5])
        ctx.close()
    b.close()
srv.shutdown()
print("done")
