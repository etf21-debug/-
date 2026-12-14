#!/usr/bin/env python3
"""복리 계산기 페이지의 '오늘의 시장 온도' 카드를 실시간 갱신형으로 바꾼다.

  python3 scripts/patch_market_card.py <index.html> [<index.html> ...]

· 제목 옆 기준 시각 / 공포·탐욕 배지 / 6개 지표 타일에 id 를 붙인다
· 상태줄(● 실시간 · 갱신 시각 · [↻ 새로고침]) 을 넣는다
· </body> 앞에 market-snapshot.js(market-live.js 가 읽는 저장값) 와 market-live.js 를 붙인다

여러 번 실행해도 결과가 같다(이미 바뀐 파일은 건너뛴다).
"""
import re
import sys

CSS_ANCHOR = "  /* 👔 하단 단일 상담 CTA */"
CSS_ADD = """  /* 🌐 시장 온도 실시간 갱신 (2026-12-15) */
  .mk-live { display: flex; align-items: center; gap: 7px; margin: -2px 0 10px; font-size: 10.6px; font-weight: 700; color: var(--text-muted); }
  .mk-live-dot { width: 7px; height: 7px; border-radius: 50%; background: var(--text-muted); flex-shrink: 0; }
  .mk-live-dot.live { background: #22C55E; box-shadow: 0 0 0 3px rgba(34,197,94,.16); }
  .mk-live-dot.stale { background: #F59E0B; }
  #mkLiveText { flex: 1 1 auto; min-width: 0; word-break: keep-all; }
  #mkRefresh { flex: 0 0 auto; border: 1px solid var(--border); background: var(--surface-2); color: var(--text); font-size: 10.5px; font-weight: 800; border-radius: 999px; padding: 3px 9px; cursor: pointer; font-family: inherit; white-space: nowrap; }
  #mkRefresh:active { transform: scale(.96); }
  #mkRefresh.spin { opacity: .5; }

"""

HEAD_OLD = """        <div class="mk-title" id="mkTitle">🌐 오늘의 시장 온도 <span class="mk-asof">2026.12.11(금) 종가</span></div>
        <div class="mk-sub">계산 전에 지금 시장 위치를 20초로 확인하세요.</div>
      </div>
      <span class="mk-fear">공포·탐욕 <b>24.5</b> · 극단적 공포</span>
    </div>"""

HEAD_NEW = """        <div class="mk-title" id="mkTitle">🌐 오늘의 시장 온도 <span class="mk-asof" id="mkAsOf">불러오는 중…</span></div>
        <div class="mk-sub">계산 전에 지금 시장 위치를 20초로 확인하세요.</div>
      </div>
      <span class="mk-fear" id="mkFear">공포·탐욕 <b id="mkFearScore">–</b> · <span id="mkFearLabel">–</span></span>
    </div>
    <div class="mk-live"><span class="mk-live-dot" id="mkLiveDot"></span><span id="mkLiveText">시세 불러오는 중…</span><button type="button" id="mkRefresh" aria-label="시세 새로고침">↻ 새로고침</button></div>"""

TILES = [
    ("sp500", "S&amp;P 500"),
    ("ndx", "나스닥 100"),
    ("kospi", "코스피"),
    ("fx", "원/달러"),
    ("tnx", "미 10년물"),
    ("vix", "VIX 공포지수"),
]

GRID_OLD = """    <div class="mk-grid">
      <div class="mk-tile"><div class="n">S&amp;P 500</div><div class="v">7,066.17</div><div class="c mk-up">▲ +0.28%</div><div class="p">52주 고점 49%</div></div>
      <div class="mk-tile"><div class="n">나스닥 100</div><div class="v">26,312.85</div><div class="c mk-up">▲ +1.28%</div><div class="p">52주 41% · 1개월 -7.3%</div></div>
      <div class="mk-tile"><div class="n">코스피</div><div class="v">5,064.32</div><div class="c mk-down">▼ -5.36%</div><div class="p">52주 20% · 1개월 -5.2%</div></div>
      <div class="mk-tile"><div class="n">원/달러</div><div class="v">1,323.70원</div><div class="c mk-down">▼ -0.49%</div><div class="p">달러 약세면 원화 자산에 유리</div></div>
      <div class="mk-tile"><div class="n">미 10년물</div><div class="v">4.883%</div><div class="c mk-down">▼ -0.05%p</div><div class="p">금리↓ → 장기채(TLT) 순풍</div></div>
      <div class="mk-tile"><div class="n">VIX 공포지수</div><div class="v">23.25</div><div class="c mk-down">▼ -11.36%</div><div class="p">20 넘으면 변동성 큰 구간</div></div>
    </div>"""

GRID_NEW = '    <div class="mk-grid" id="mkGrid">' + "".join(
    '\n      <div class="mk-tile" data-k="%s"><div class="n">%s</div><div class="v">–</div>'
    '<div class="c mk-flat">–</div><div class="p"></div></div>' % (k, n) for k, n in TILES
) + "\n    </div>"

SCRIPTS = """<script src="market-snapshot.js"></script>
<script src="market-live.js?v=20261215"></script>
</body>"""

CADENCE_OLD = """    </details>
  </section>

  <div class="layout">"""
CADENCE_NEW = """    </details>
    <div class="mk-foot" style="margin-top:8px;">🔄 한국·미국 장중에는 30분마다 새 시세를 자동으로 받아 두고, 이 화면은 열 때마다 · 60초마다 다시 받아옵니다. (장 마감 뒤에는 최근 종가 기준)</div>
  </section>

  <div class="layout">"""


def patch(path: str) -> None:
    src = open(path, encoding="utf-8").read()
    before = src
    notes = []

    if "mk-live-dot" not in src:
        if CSS_ANCHOR not in src:
            raise SystemExit("CSS anchor not found in " + path)
        src = src.replace(CSS_ANCHOR, CSS_ADD + CSS_ANCHOR, 1)
        notes.append("css")

    if 'id="mkAsOf"' not in src:
        if HEAD_OLD not in src:
            raise SystemExit("market head block not found in " + path)
        src = src.replace(HEAD_OLD, HEAD_NEW, 1)
        notes.append("head")
    else:
        # 이미 바뀐 파일: 타일의 임시값만 채워 둔다(다음 실행에서 JS가 덮어쓴다)
        pass

    if 'id="mkGrid"' not in src:
        if GRID_OLD not in src:
            raise SystemExit("market grid block not found in " + path)
        src = src.replace(GRID_OLD, GRID_NEW, 1)
        notes.append("grid")

    if 'src="market-live.js"' not in src:
        src = re.sub(r"</body>", SCRIPTS, src, count=1)
        notes.append("scripts")

    if "30분마다 새 시세를 자동으로" not in src and src.count(CADENCE_OLD) == 1:
        src = src.replace(CADENCE_OLD, CADENCE_NEW, 1)
        notes.append("cadence-note")

    if src != before:
        open(path, "w", encoding="utf-8").write(src)
        print("patched", path, notes)
    else:
        print("already patched", path)


if __name__ == "__main__":
    if len(sys.argv) < 2:
        raise SystemExit(__doc__)
    for p in sys.argv[1:]:
        patch(p)
