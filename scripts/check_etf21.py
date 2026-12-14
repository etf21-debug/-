# -*- coding: utf-8 -*-
"""복리 연구소(etf21) 렌더링 점검 — 로컬 http 서버 + Playwright.

사용: python3 build/gh-yeosu-umilynn/scripts/check_etf21.py [--url URL]
인자 없으면 build/gh-yeosu-umilynn/etf21 을 8765 포트로 서빙해 점검한다.
"""
import sys, threading, http.server, functools, socketserver, json, pathlib

ROOT = pathlib.Path(__file__).resolve().parents[1] / "etf21"
SHOTS = pathlib.Path(__file__).resolve().parents[1] / "scripts" / "shots"
SHOTS.mkdir(exist_ok=True)

arg_url = None
if "--url" in sys.argv:
    arg_url = sys.argv[sys.argv.index("--url") + 1]

handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(ROOT))
socketserver.TCPServer.allow_reuse_address = True
srv = socketserver.TCPServer(("127.0.0.1", 8765), handler)
threading.Thread(target=srv.serve_forever, daemon=True).start()
base = arg_url or "http://127.0.0.1:8765/"

from playwright.sync_api import sync_playwright

problems = []
with sync_playwright() as p:
    browser = p.chromium.launch()
    for label, w, h, scheme in [("m390", 390, 844, "light"), ("m390dark", 390, 844, "dark"), ("d1280", 1280, 900, "light")]:
        ctx = browser.new_context(viewport={"width": w, "height": h}, color_scheme=scheme,
                                  device_scale_factor=1, is_mobile=(w < 500), has_touch=(w < 500))
        page = ctx.new_page()
        errs = []
        page.on("console", lambda m, errs=errs: errs.append(f"[{m.type}] {m.text}") if m.type in ("error",) else None)
        page.on("pageerror", lambda e, errs=errs: errs.append(f"[pageerror] {e}"))
        page.goto(base, wait_until="load", timeout=60000)
        page.wait_for_timeout(2500)
        page.screenshot(path=str(SHOTS / f"{label}_full.png"), full_page=True)
        page.screenshot(path=str(SHOTS / f"{label}_top.png"))

        # 계산 결과 확인
        vals = page.evaluate("""() => ({
            final: document.getElementById('stFinal').textContent,
            principal: document.getElementById('stPrincipal').textContent,
            ret: document.getElementById('stRet').textContent,
            mdd: document.getElementById('stMdd').textContent,
            cta: document.getElementById('shortsCtaNow').textContent,
            rows: document.querySelectorAll('#compareBody tr').length,
            chart: document.querySelectorAll('#growthChart svg').length,
            docH: document.body.scrollHeight
        })""")
        print(label, json.dumps(vals, ensure_ascii=False))

        # 쇼츠 모달
        page.click(".qb:has-text('쇼츠 만들기')")
        page.wait_for_timeout(1200)
        vis = page.is_visible("#shortsModal")
        canvas_painted = page.evaluate("""() => { const c=document.getElementById('shortsCanvas'); if(!c) return false;
            const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data; let n=0; for(let i=3;i<d.length;i+=4000) if(d[i]>0) n++; return n>10; }""")
        page.screenshot(path=str(SHOTS / f"{label}_shorts.png"))
        print("  shorts modal visible:", vis, "canvas painted:", canvas_painted)
        if not vis: problems.append(f"{label}: shorts modal not visible")
        page.click("#shortsModal >> text=✕ 닫기")
        page.wait_for_timeout(400)

        # 삼성증권 5단계 모달
        page.click("button:has-text('📘 5단계 안내 열기')")
        page.wait_for_timeout(700)
        vis2 = page.is_visible("#samsungGuideModal")
        page.screenshot(path=str(SHOTS / f"{label}_samsung.png"))
        print("  samsung modal visible:", vis2)
        if not vis2: problems.append(f"{label}: samsung modal not visible")
        page.click("#samsungGuideModal >> text=✕ 닫기")
        page.wait_for_timeout(300)

        # ETF 맵
        page.click(".qb:has-text('ETF 맵')")
        page.wait_for_timeout(700)
        vis3 = page.is_visible("#etfMapModal")
        print("  etf map visible:", vis3)
        if not vis3: problems.append(f"{label}: etf map not visible")
        page.screenshot(path=str(SHOTS / f"{label}_etfmap.png"))
        page.keyboard.press("Escape")
        page.wait_for_timeout(300)

        # 스토리
        page.click(".qb:has-text('30년 스토리')")
        page.wait_for_timeout(600)
        vis4 = page.is_visible("#wangStoryModal")
        print("  story modal visible:", vis4)
        if not vis4: problems.append(f"{label}: story modal not visible")
        page.keyboard.press("Escape")
        page.wait_for_timeout(300)

        # 배율 모두비교
        page.select_option("#levSelect", "all")
        page.wait_for_timeout(1200)
        vals2 = page.evaluate("""() => ({rows: Array.from(document.querySelectorAll('#compareBody tr')).map(t=>t.children[0].textContent),
            cta: document.getElementById('shortsCtaNow').textContent})""")
        print("  all-lev rows:", vals2["rows"], "| cta:", vals2["cta"])

        errs = [e for e in errs if "market" not in e.lower()] if arg_url else errs
        if errs:
            problems.append(f"{label}: console errors {errs}")
            print("  CONSOLE:", errs)
        ctx.close()
    browser.close()
srv.shutdown()

print("\nPROBLEMS:", problems if problems else "none")
print("shots:", SHOTS)
