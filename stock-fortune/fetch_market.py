#!/usr/bin/env python3
"""4대국 지수 시세 수집 · 지표 계산

  · 이동평균선(5·20·60·120일) + 배열(5/20, 20/60) + 이격도(20일·60일)
  · 거래량(최근 / 20일 평균 대비 %) + 급증·증가·평균·한산 판정
  · Slow Stochastic(14,3,3) — 보조지표
  · 공포지수: VIX(^VIX) 실제 종가 + CNN Fear & Greed Index

결과는 market.json 하나에 담는다.
  { "meta": {...}, "fear": {...}, "items": [ ... ] }
"""
import json, urllib.request, urllib.parse, datetime, sys, time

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


def fetch(sym, rng="1y"):
    url = ("https://query1.finance.yahoo.com/v8/finance/chart/"
           + urllib.parse.quote(sym) + "?range=" + rng + "&interval=1d&includePrePost=false")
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


def sma_skip_none(vals, n):
    out = []
    for i in range(len(vals)):
        win = vals[max(0, i + 1 - n):i + 1]
        if len(win) < n or any(v is None for v in win):
            out.append(None)
        else:
            out.append(sum(win) / n)
    return out


def rnd(v, n=2):
    return None if v is None else round(v, n)


def pct(a, b):
    """a가 b보다 몇 % 위/아래인지"""
    if a is None or b in (None, 0):
        return None
    return (a / b - 1) * 100


def align_label(ma5, ma20, ma60):
    """5·20·60일선 배열 상태"""
    if None in (ma5, ma20, ma60):
        return "혼조"
    if ma5 > ma20 and ma20 > ma60:
        return "정배열"
    if ma5 < ma20 and ma20 < ma60:
        return "역배열"
    if ma5 > ma20 and ma20 <= ma60:
        return "단기반등"
    if ma5 < ma20 and ma20 >= ma60:
        return "단기조정"
    return "혼조"


def vol_state(ratio):
    if ratio is None:
        return "—"
    if ratio >= 150:
        return "급증"
    if ratio >= 110:
        return "증가"
    if ratio >= 75:
        return "평균"
    return "한산"


def analyze(sym, name, country, code, rng="1y"):
    d = fetch(sym, rng)
    meta = d["meta"]
    ts = d["timestamp"]
    q = d["indicators"]["quote"][0]
    rows = []
    for i, t in enumerate(ts):
        c, h, l = q["close"][i], q["high"][i], q["low"][i]
        v = q["volume"][i] if q.get("volume") else None
        if c is None or h is None or l is None:
            continue
        rows.append((t, c, h, l, v))
    closes = [r[1] for r in rows]
    highs = [r[2] for r in rows]
    lows = [r[3] for r in rows]
    vols = [r[4] for r in rows]

    # ── Slow Stochastic (14,3,3) ──
    raw = []
    for i in range(len(rows)):
        if i < 13:
            raw.append(None)
            continue
        hh = max(highs[i - 13:i + 1])
        ll = min(lows[i - 13:i + 1])
        raw.append(50.0 if hh == ll else (closes[i] - ll) / (hh - ll) * 100)
    slowk = sma_skip_none(raw, 3)
    dline = sma_skip_none(slowk, 3)

    # ── 이동평균선 ──
    ma5s, ma20s, ma60s, ma120s = sma(closes, 5), sma(closes, 20), sma(closes, 60), sma(closes, 120)
    ma5, ma20, ma60, ma120 = ma5s[-1], ma20s[-1], ma60s[-1], ma120s[-1]

    # ── 거래량 ──
    vclean = [v for v in vols if v]
    vol_last = vols[-1] if vols else None
    vol20 = sum(vclean[-20:]) / min(20, len(vclean)) if vclean else None
    vr = (vol_last / vol20 * 100) if (vol_last and vol20) else None

    last_t = rows[-1][0]
    last_date = datetime.datetime.fromtimestamp(last_t, datetime.timezone.utc).strftime("%Y-%m-%d")
    close = closes[-1]
    idx1m = max(0, len(closes) - 22)
    chg1m = (close / closes[idx1m] - 1) * 100
    hi52 = max(highs)
    lo52 = min(lows)
    pos52 = 100.0 if hi52 == lo52 else (close - lo52) / (hi52 - lo52) * 100

    return {
        "symbol": sym, "name": name, "country": country, "code": code,
        "date": last_date,
        "close": round(close, 2),
        "changePct": round(meta.get("regularMarketChangePercent", 0.0) or 0.0, 2),
        "chg1m": round(chg1m, 2),
        "pos52": round(pos52, 1),
        "hi52": round(hi52, 2), "lo52": round(lo52, 2),
        # 이동평균선 (주력 추세)
        "ma5": rnd(ma5), "ma20": rnd(ma20), "ma60": rnd(ma60), "ma120": rnd(ma120),
        "spread520": rnd(pct(ma5, ma20), 2),
        "spread2060": rnd(pct(ma20, ma60), 2),
        "align520": ("정배열" if (ma5 and ma20 and ma5 > ma20) else "역배열") if (ma5 and ma20) else "—",
        "align2060": ("정배열" if (ma20 and ma60 and ma20 > ma60) else "역배열") if (ma20 and ma60) else "—",
        "align": align_label(ma5, ma20, ma60),
        "gap20": rnd(pct(close, ma20), 2),
        "gap60": rnd(pct(close, ma60), 2),
        "gap120": rnd(pct(close, ma120), 2),
        # 거래량 (수급 에너지)
        "vol": int(vol_last) if vol_last else None,
        "vol20": int(vol20) if vol20 else None,
        "vr": rnd(vr, 1),
        "vState": vol_state(vr),
        # 스토캐스틱 (보조지표)
        "k": rnd(slowk[-1], 1), "d": rnd(dline[-1], 1),
        "kPrev": rnd(slowk[-2], 1) if len(slowk) > 1 else None,
        "dPrev": rnd(dline[-2], 1) if len(dline) > 1 else None,
        "bars": len(rows),
    }


# ── 공포지수 ─────────────────────────────────────────
KO = {"extreme fear": "극단적 공포", "fear": "공포", "neutral": "중립",
      "greed": "탐욕", "extreme greed": "극단적 탐욕"}
TIER_KO = {1: "극단적 공포", 2: "공포", 3: "중립", 4: "탐욕", 5: "극단적 탐욕"}


def tier_of(score):
    if score is None:
        return 3
    if score < 25:
        return 1
    if score < 45:
        return 2
    if score < 55:
        return 3
    if score < 75:
        return 4
    return 5


def pctile(vals, v):
    if not vals or v is None:
        return None
    n = sum(1 for x in vals if x <= v)
    return round(n / len(vals) * 100, 1)


def fetch_fear():
    d = fetch("^VIX", "1y")
    q = d["indicators"]["quote"][0]
    ts = d["timestamp"]
    rows = []
    for i, t in enumerate(ts):
        c = q["close"][i]
        if c is None:
            continue
        rows.append((t, c))
    cs = [r[1] for r in rows]
    ma5, ma20, ma60 = sma(cs, 5)[-1], sma(cs, 20)[-1], sma(cs, 60)[-1]
    v = {
        "symbol": "^VIX",
        "date": datetime.datetime.fromtimestamp(rows[-1][0], datetime.timezone.utc).strftime("%Y-%m-%d"),
        "close": round(cs[-1], 2),
        "prev": round(cs[-2], 2) if len(cs) > 1 else None,
        "chg": round(cs[-1] - cs[-2], 2) if len(cs) > 1 else None,
        "chgPct": round((cs[-1] / cs[-2] - 1) * 100, 2) if len(cs) > 1 and cs[-2] else None,
        "chg1m": round((cs[-1] / cs[max(0, len(cs) - 22)] - 1) * 100, 1) if len(cs) > 22 else None,
        "ma5": rnd(ma5), "ma20": rnd(ma20), "ma60": rnd(ma60),
        "gap20": rnd(pct(cs[-1], ma20), 1),
        "above20": (cs[-1] > ma20) if ma20 else None,
        "hi52": round(max(cs), 2), "lo52": round(min(cs), 2),
        "pctile1y": pctile(cs, cs[-1]),
    }
    out = {"vix": v}
    # CNN Fear & Greed
    cnn = None
    try:
        u = "https://production.dataviz.cnn.io/index/fearandgreed/graphdata"
        req = urllib.request.Request(u, headers={
            "User-Agent": UA, "Accept": "application/json", "Referer": "https://www.cnn.com/"})
        with urllib.request.urlopen(req, timeout=25) as r:
            g = json.load(r)
        fg = g["fear_and_greed"]
        hist = [p["y"] for p in g["fear_and_greed_historical"]["data"] if p.get("y") is not None]
        cnn = {
            "score": round(fg["score"], 1),
            "rating": fg.get("rating"),
            "ratingKo": KO.get(fg.get("rating"), fg.get("rating")),
            "prevClose": round(fg["previous_close"], 1) if fg.get("previous_close") is not None else None,
            "prevWeek": round(fg["previous_1_week"], 1) if fg.get("previous_1_week") is not None else None,
            "prevMonth": round(fg["previous_1_month"], 1) if fg.get("previous_1_month") is not None else None,
            "prevYear": round(fg["previous_1_year"], 1) if fg.get("previous_1_year") is not None else None,
            "asOf": fg.get("timestamp"),
            "pctile1y": pctile(hist, fg["score"]),
        }
        sub = g.get("market_volatility_vix") or {}
        if sub:
            cnn["vixScore"] = round(sub.get("score"), 1) if sub.get("score") is not None else None
            cnn["vixRatingKo"] = KO.get(sub.get("rating"), sub.get("rating"))
    except Exception as e:
        print("FAIL cnn fear&greed", e, file=sys.stderr)

    out["cnn"] = cnn

    # 종합 심리: CNN 점수 + VIX 1년 백분위(반전) 평균 — 없는 값은 있는 쪽만 사용
    parts = []
    if cnn:
        parts.append(cnn["score"])
    if out["vix"].get("pctile1y") is not None:
        parts.append(100 - out["vix"]["pctile1y"])
    if parts:
        sc = round(sum(parts) / len(parts), 1)
        t = tier_of(sc)
        out["sentiment"] = {
            "score": sc, "tier": t, "label": TIER_KO[t],
            "basis": ("CNN 공포·탐욕 " + str(cnn["score"]) + " + VIX 1년 백분위 "
                      + str(out["vix"]["pctile1y"]) + "% 반전") if cnn else "VIX 1년 백분위 반전",
        }
    else:
        out["sentiment"] = None
    return out


def main():
    items = []
    for sym, name, country, code in SYMBOLS:
        try:
            x = analyze(sym, name, country, code)
            items.append(x)
            print("ok", sym, x["date"], x["close"], x["align"], x["vr"], x["vState"], x["k"], file=sys.stderr)
        except Exception as e:
            print("FAIL", sym, e, file=sys.stderr)
        time.sleep(1)

    try:
        fear = fetch_fear()
        print("ok fear vix", fear["vix"]["close"], "cnn", (fear.get("cnn") or {}).get("score"),
              "=>", (fear.get("sentiment") or {}).get("label"), file=sys.stderr)
    except Exception as e:
        print("FAIL fear", e, file=sys.stderr)
        fear = None

    latest = max([x["date"] for x in items]) if items else None
    now = datetime.datetime.now()
    doc = {
        "meta": {
            "asOf": latest,
            "source": "Yahoo Finance 일간 OHLC · CNN Fear & Greed",
            "indicators": "이동평균선 5·20·60·120일 · 거래량 20일 평균 대비 · Slow Stochastic(14,3,3, 보조) · VIX · CNN F&G",
            "calcAt": now.strftime("%Y-%m-%d %H:%M KST"),
        },
        "fear": fear,
        "items": items,
    }
    json.dump(doc, open("market.json", "w"), ensure_ascii=False, indent=1)
    print("wrote market.json", len(items), "items", file=sys.stderr)


if __name__ == "__main__":
    main()
