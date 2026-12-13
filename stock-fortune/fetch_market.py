#!/usr/bin/env python3
"""4대국 지수 일간 시세 조회 + Slow Stochastic(14,3,3) 계산."""
import json, urllib.request, datetime, sys, time

SYMBOLS = [
    ("^GSPC", "S&P 500", "미국", "US"),
    ("^NDX", "나스닥 100", "미국", "US"),
    ("QQQ", "QQQ ETF", "미국", "US"),
    ("SOXX", "반도체 SOXX", "미국", "US"),
    ("000001.SS", "상하이종합", "중국", "CN"),
    ("^HSI", "항셍", "중국", "CN"),
    ("^KS11", "코스피", "한국", "KR"),
    ("^KQ11", "코스닥", "한국", "KR"),
    ("^STOXX50E", "유로스톡스50", "유럽", "EU"),
    ("^GDAXI", "독일 DAX", "유럽", "EU"),
]

UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36"


def fetch(sym):
    url = ("https://query1.finance.yahoo.com/v8/finance/chart/"
           + urllib.parse.quote(sym) + "?range=1y&interval=1d&includePrePost=false")
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.load(r)["chart"]["result"][0]


def sma(vals, n):
    out = []
    for i in range(len(vals)):
        if i + 1 < n:
            out.append(None)
        else:
            out.append(sum(vals[i + 1 - n:i + 1]) / n)
    return out


def analyze(sym, name, country, code):
    d = fetch(sym)
    meta = d["meta"]
    ts = d["timestamp"]
    q = d["indicators"]["quote"][0]
    rows = []
    for i, t in enumerate(ts):
        c = q["close"][i]
        h = q["high"][i]
        l = q["low"][i]
        if c is None or h is None or l is None:
            continue
        rows.append((t, c, h, l))
    closes = [r[1] for r in rows]
    highs = [r[2] for r in rows]
    lows = [r[3] for r in rows]

    # fast %K (14)
    raw = []
    for i in range(len(rows)):
        if i < 13:
            raw.append(None)
            continue
        hh = max(highs[i - 13:i + 1])
        ll = min(lows[i - 13:i + 1])
        raw.append(50.0 if hh == ll else (closes[i] - ll) / (hh - ll) * 100)

    # slow %K = SMA3(raw), %D = SMA3(slowK)
    def sma_skip_none(vals, n):
        out = []
        for i in range(len(vals)):
            win = vals[max(0, i + 1 - n):i + 1]
            if len(win) < n or any(v is None for v in win):
                out.append(None)
            else:
                out.append(sum(win) / n)
        return out

    slowk = sma_skip_none(raw, 3)
    dline = sma_skip_none(slowk, 3)

    last_t = rows[-1][0]
    last_date = datetime.datetime.utcfromtimestamp(last_t).strftime("%Y-%m-%d")
    close = closes[-1]
    # 1개월 등락률 (약 21거래일 전 종가)
    idx1m = max(0, len(closes) - 22)
    chg1m = (close / closes[idx1m] - 1) * 100
    # 52주 고저
    hi52 = max(highs)
    lo52 = min(lows)
    pos52 = 100.0 if hi52 == lo52 else (close - lo52) / (hi52 - lo52) * 100

    def rnd(v, n=2):
        return None if v is None else round(v, n)

    return {
        "symbol": sym, "name": name, "country": country, "code": code,
        "date": last_date,
        "close": round(close, 2),
        "changePct": round(meta.get("regularMarketChangePercent", 0.0) or 0.0, 2),
        "chg1m": round(chg1m, 2),
        "pos52": round(pos52, 1),
        "hi52": round(hi52, 2), "lo52": round(lo52, 2),
        "k": rnd(slowk[-1], 1), "d": rnd(dline[-1], 1),
        "kPrev": rnd(slowk[-2], 1) if len(slowk) > 1 else None,
        "dPrev": rnd(dline[-2], 1) if len(dline) > 1 else None,
        "bars": len(rows),
    }


def main():
    out = []
    for sym, name, country, code in SYMBOLS:
        try:
            out.append(analyze(sym, name, country, code))
            print("ok", sym, out[-1]["date"], out[-1]["close"], out[-1]["k"], out[-1]["d"], file=sys.stderr)
        except Exception as e:
            print("FAIL", sym, e, file=sys.stderr)
        time.sleep(1)
    json.dump(out, open("market.json", "w"), ensure_ascii=False, indent=1)


if __name__ == "__main__":
    import urllib.parse
    main()
