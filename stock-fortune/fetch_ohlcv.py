#!/usr/bin/env python3
"""wangpro AI 주역 주식운세 — 종목별 일간 OHLCV 수집

Yahoo Finance chart API에서 최근 2년 일간 시세를 받아
차트용 data-ohlcv.js 로 저장한다 (최근 400거래일 사용).

  · 이동평균선 5·20·60·120일   → 종가
  · 볼린저 밴드 20일           → 종가
  · 일목균형표 9/26/52         → 고가·저가
  · 거래량 + 20일 평균         → 거래량
  · Slow Stochastic 14,3,3     → 고가·저가·종가
"""
import json, os, sys, time, urllib.request, urllib.parse, datetime

SYMBOLS = [
    # (ticker, 한글명, 오행, 산업/성격)
    ("QQQ",       "QQQ · 나스닥100 ETF",  "화", "AI·빅테크 100종목 바스켓"),
    ("NVDA",      "엔비디아 NVDA",        "화", "AI 가속기·반도체"),
    ("TQQQ",      "TQQQ · 나스닥3배",     "화", "나스닥100 3배 레버리지"),
    ("PLTR",      "팔란티어 PLTR",        "화", "AI 소프트웨어·데이터 분석"),
    ("SPY",       "SPY · S&P500 ETF",     "토", "미국 대형주 500종목 시장 전체"),
    ("005930.KS", "삼성전자 005930",      "토", "한국 대표 제조·메모리 반도체"),
    ("AAPL",      "애플 AAPL",            "금", "대형 우량 소비자 하드웨어"),
    ("MSFT",      "마이크로소프트 MSFT",  "금", "대형 우량 클라우드·소프트웨어"),
    ("TSLA",      "테슬라 TSLA",          "금", "전기차·기계·결단의 종목"),
    ("TLT",       "TLT · 미국 20년 국채", "수", "장기 국채·금리 방어"),
    ("SCHD",      "SCHD · 배당 성장 ETF", "수", "배당·현금흐름"),
    ("IWM",       "IWM · 러셀2000 ETF",   "목", "미국 중소형 성장주"),
]

UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36"
KEEP = 400  # 최근 거래일 수


def fetch(sym, rng="2y"):
    url = ("https://query1.finance.yahoo.com/v8/finance/chart/"
           + urllib.parse.quote(sym) + "?range=" + rng + "&interval=1d&includePrePost=false")
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=40) as r:
        return json.load(r)["chart"]["result"][0]


def bars(res):
    ts = res.get("timestamp") or []
    q = res["indicators"]["quote"][0]
    out = []
    for i, t in enumerate(ts):
        o, h, l, c, v = q["open"][i], q["high"][i], q["low"][i], q["close"][i], q["volume"][i]
        if None in (o, h, l, c) or v is None:
            continue
        d = datetime.datetime.utcfromtimestamp(t + (res["meta"].get("gmtoffset") or 0))
        out.append((d.strftime("%y%m%d"), o, h, l, c, v))
    return out[-KEEP:]


def rnd(x, n):
    return round(x, n)


def main():
    data = {}
    asof = ""
    for sym, ko, el, role in SYMBOLS:
        for attempt in range(3):
            try:
                res = fetch(sym)
                break
            except Exception as e:
                print("retry", sym, e, file=sys.stderr)
                time.sleep(3)
        else:
            print("FAIL", sym, file=sys.stderr)
            continue
        bs = bars(res)
        if len(bs) < 150:
            print("SHORT", sym, len(bs), file=sys.stderr)
            continue
        # 소수 자릿수: 100 미만은 2자리, 그 이상은 1자리
        maxc = max(b[4] for b in bs)
        nd = 2 if maxc < 200 else 1
        data[sym] = {
            "name": ko, "el": el, "role": role,
            "cur": res["meta"].get("currency", "USD"),
            "d": [b[0] for b in bs],
            "o": [rnd(b[1], nd) for b in bs],
            "h": [rnd(b[2], nd) for b in bs],
            "l": [rnd(b[3], nd) for b in bs],
            "c": [rnd(b[4], nd) for b in bs],
            "v": [int(round(b[5] / 1000.0)) for b in bs],  # 천주 단위
        }
        asof = max(asof, bs[-1][0])
        print(sym, len(bs), bs[0][0], "→", bs[-1][0], "last", bs[-1][4])
        time.sleep(1.2)

    meta = {
        "asOf": "20" + asof[:2] + "-" + asof[2:4] + "-" + asof[4:],
        "source": "Yahoo Finance 일간 OHLCV",
        "bars": KEEP,
        "builtAt": datetime.datetime.now().strftime("%Y-%m-%d %H:%M KST"),
    }
    out = "window.OHLCV = " + json.dumps({"meta": meta, "symbols": data},
                                          ensure_ascii=False, separators=(",", ":")) + ";\n"
    path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "data-ohlcv.js")
    with open(path, "w", encoding="utf-8") as f:
        f.write(out)
    print("wrote", path, len(out), "bytes", meta)


if __name__ == "__main__":
    main()
