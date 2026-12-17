#!/usr/bin/env python3
"""wangpro 복리 연구소 — '오늘의 시장 온도' 실시간 시세 수집

Yahoo Finance chart API(^GSPC · ^NDX · ^KS11 · KRW=X · ^TNX · ^VIX)와
CNN Fear & Greed 지수를 받아 다음 파일을 만든다.

  etf21/market-data.json      웹페이지·미니앱이 fetch 로 읽는 원본 데이터
  etf21/market-snapshot.js    같은 내용을 window.MARKET_SNAPSHOT 으로 심은 파일
                              (fetch 가 막힌 환경·오프라인 대체용)

실패한 지표는 직전 market-data.json 값을 그대로 남기고 stale 표시를 한다.
표준 라이브러리만 사용한다(의존성 없음).
"""
from __future__ import annotations

import argparse
import datetime as dt
import json
import os
import sys
import time
import urllib.parse
import urllib.request
from zoneinfo import ZoneInfo

UA = ("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36")

KST = ZoneInfo("Asia/Seoul")
WD = ["월", "화", "수", "목", "금", "토", "일"]

# key, symbol, 표시 이름, 표시 형식, 날짜 기준 시간대
SPECS = [
    dict(key="sp500", symbol="^GSPC", name="S&P 500",    fmt="index", tz="America/New_York"),
    dict(key="ndx",   symbol="^NDX",  name="나스닥 100",  fmt="index", tz="America/New_York"),
    dict(key="kospi", symbol="^KS11", name="코스피",      fmt="index", tz="Asia/Seoul"),
    dict(key="fx",    symbol="KRW=X", name="원/달러",     fmt="fx",    tz="Asia/Seoul"),
    dict(key="tnx",   symbol="^TNX",  name="미 10년물",   fmt="yield", tz="America/New_York"),
    dict(key="vix",   symbol="^VIX",  name="VIX 공포지수", fmt="vix",   tz="America/New_York"),
]

STATIC_NOTE = {
    "fx":  "달러 약세면 원화 자산에 유리",
    "tnx": "금리↓ → 장기채(TLT) 순풍",
    "vix": "20 넘으면 변동성 큰 구간",
}

FEAR_KO = {"extreme fear": "극단적 공포", "fear": "공포", "neutral": "중립",
           "greed": "탐욕", "extreme greed": "극단적 탐욕"}


def http_json(url: str, headers: dict | None = None, timeout: int = 25):
    h = {"User-Agent": UA, "Accept": "application/json"}
    if headers:
        h.update(headers)
    req = urllib.request.Request(url, headers=h)
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return json.load(r)


def fetch_chart(symbol: str, rng: str = "1y", tries: int = 3):
    url = ("https://query1.finance.yahoo.com/v8/finance/chart/"
           + urllib.parse.quote(symbol) + "?range=" + rng + "&interval=1d&includePrePost=false")
    last = None
    for i in range(tries):
        try:
            return http_json(url, timeout=30)["chart"]["result"][0]
        except Exception as e:  # noqa: BLE001 - 네트워크 오류는 재시도
            last = e
            time.sleep(2 + 2 * i)
    raise last  # type: ignore[misc]


def weekday_ko(d: dt.date) -> str:
    return WD[d.weekday()]


def label_of(when: dt.datetime, state: str) -> str:
    return "%d.%02d.%02d(%s) %s" % (when.year, when.month, when.day,
                                    weekday_ko(when.date()), "장중" if state == "open" else "종가")


def fmt_value(v: float, kind: str) -> str:
    if kind == "fx":
        return "{:,.2f}원".format(v)
    if kind == "yield":
        return "{:.3f}%".format(v)
    if kind == "vix":
        return "{:,.2f}".format(v)
    return "{:,.2f}".format(v)


def fmt_change(chg: float | None, kind: str) -> tuple[str, str]:
    if chg is None:
        return "–", "flat"
    unit = "%p" if kind == "yield" else "%"
    if abs(chg) < 0.005:
        return "– " + ("0.000" if kind == "yield" else "0.00") + unit, "flat"
    arrow = "▲" if chg > 0 else "▼"
    num = "{:+.3f}".format(chg) if kind == "yield" else "{:+.2f}".format(chg)
    return arrow + " " + num + unit, ("up" if chg > 0 else "down")


def summarize(spec: dict, res: dict, now: dt.datetime) -> dict:
    meta = res["meta"]
    ts = res.get("timestamp") or []
    q = res["indicators"]["quote"][0]
    closes, highs = [], []
    for i in range(len(ts)):
        c = q["close"][i]
        if c is None:
            continue
        closes.append(c)
        h = q["high"][i]
        highs.append(h if h is not None else c)

    kind = spec["fmt"]
    price = meta.get("regularMarketPrice")
    chg_pct = meta.get("regularMarketChangePercent")
    if price is None and closes:
        price = closes[-1]
    if price is None:
        raise ValueError("no price for " + spec["symbol"])

    # 직전 거래일 종가 (장중이면 마지막 봉이 당일 봉)
    prev_close = closes[-2] if len(closes) >= 2 else None
    if kind == "yield":
        # 금리는 %가 아니라 %p(금리 포인트) 변화로 보여 준다
        chg_pct = meta.get("regularMarketChange")
        if chg_pct is None and prev_close:
            chg_pct = price - prev_close
    elif chg_pct is None and prev_close:
        chg_pct = (price / prev_close - 1) * 100

    # 1개월 등락률(거래일 22일 전 종가 기준)
    chg1m = None
    if len(closes) >= 22 and closes[-22]:
        chg1m = (price / closes[-22] - 1) * 100

    # 52주 범위 내 위치 (0% = 52주 최저, 100% = 52주 최고)
    pos52 = None
    hi52 = max(highs) if highs else None
    pos_lows = [x for x in (q["low"][i] for i in range(len(ts))) if x and x > 0]
    lo52 = min(pos_lows) if pos_lows else None
    if hi52 and lo52 and hi52 > lo52:
        pos52 = max(0.0, min(100.0, (price - lo52) / (hi52 - lo52) * 100))

    # 시세 기준 시각
    rmt = meta.get("regularMarketTime")
    tz = ZoneInfo(spec["tz"])
    if rmt:
        when = dt.datetime.fromtimestamp(rmt, tz)
    elif ts:
        when = dt.datetime.fromtimestamp(ts[-1], tz)
    else:
        when = now.astimezone(tz)

    live = bool(rmt) and (now - dt.datetime.fromtimestamp(rmt, dt.timezone.utc)).total_seconds() < 20 * 60
    # 휴장일 처리: 주말이면 장중으로 보지 않는다
    if when.weekday() >= 5:
        live = False
    state = "open" if live else "closed"

    if kind == "index":
        if pos52 is None:
            note = "1개월 {:+.1f}%".format(chg1m) if chg1m is not None else ""
        elif chg1m is None:
            note = "52주 범위 {:.0f}%".format(pos52)
        else:
            note = "52주 범위 {:.0f}% · 1개월 {:+.1f}%".format(pos52, chg1m)
    elif kind == "fx":
        note = STATIC_NOTE["fx"]
    elif kind == "yield":
        note = STATIC_NOTE["tnx"]
    else:
        note = STATIC_NOTE["vix"]

    chg_text, trend = fmt_change(None if chg_pct is None else float(chg_pct), kind)
    return {
        "key": spec["key"], "name": spec["name"], "symbol": spec["symbol"],
        "value": round(float(price), 4),
        "text": fmt_value(float(price), kind),
        "change": None if chg_pct is None else round(float(chg_pct), 4),
        "changeText": chg_text, "trend": trend,
        "note": note,
        "pos52": None if pos52 is None else round(pos52, 1),
        "chg1m": None if chg1m is None else round(chg1m, 2),
        "quoteAt": when.isoformat(),
        "dateLabel": label_of(when, state),
        "state": state,
    }


def fetch_fear(now: dt.datetime) -> dict | None:
    url = "https://production.dataviz.cnn.io/index/fearandgreed/graphdata"
    try:
        g = http_json(url, {"Referer": "https://www.cnn.com/", "Accept": "application/json"}, timeout=25)
        fg = g["fear_and_greed"]
        rating = fg.get("rating")
        return {
            "score": round(float(fg["score"]), 1),
            "rating": rating,
            "label": FEAR_KO.get(rating, rating),
            "prevClose": None if fg.get("previous_close") is None else round(float(fg["previous_close"]), 1),
            "prevWeek": None if fg.get("previous_1_week") is None else round(float(fg["previous_1_week"]), 1),
            "quoteAt": fg.get("timestamp"),
            "asOfDate": (fg.get("timestamp") or "")[:10],
        }
    except Exception as e:  # noqa: BLE001
        print("WARN cnn fear&greed:", e, file=sys.stderr)
        return None


# ============ 🔥 오늘의 등락률 상위 종목 (미국 10 · 한국 10) ============
# 참고용 시세 현황입니다. 투자 권유가 아니며, 상승률 내림차순 정렬입니다.
YF_SCREENER_US = ("https://query1.finance.yahoo.com/v1/finance/screener/predefined/saved"
                  "?scrIds=day_gainers&count=25")
NAVER_MOVERS_BASE = "https://m.stock.naver.com/api/stocks/marketValue/"


def _arrow_text(pct: float) -> tuple[str, str]:
    if pct > 0:
        return "▲ " + "{:+.2f}%".format(pct), "up"
    if pct < 0:
        return "▼ " + "{:.2f}%".format(pct), "down"
    return "– 0.00%", "flat"


def movers_us(now: dt.datetime) -> dict:
    d = http_json(YF_SCREENER_US)
    qs = d["finance"]["result"][0]["quotes"]
    rows, asof = [], None
    for q in qs:
        pct = q.get("regularMarketChangePercent")
        price = q.get("regularMarketPrice")
        sym = q.get("symbol")
        if pct is None or price is None or not sym:
            continue
        rmt = q.get("regularMarketTime")
        if rmt:
            when = dt.datetime.fromtimestamp(rmt, ZoneInfo("America/New_York"))
            if asof is None or when > asof:
                asof = when
        chg_text, trend = _arrow_text(float(pct))
        rows.append({
            "symbol": sym,
            "name": (q.get("shortName") or q.get("longName") or sym).strip(),
            "price": round(float(price), 2),
            "priceText": "$" + "{:,.2f}".format(float(price)),
            "changePct": round(float(pct), 2),
            "changeText": chg_text, "trend": trend,
            "url": "https://finance.yahoo.com/quote/" + urllib.parse.quote(sym) + "/",
            "marketState": q.get("marketState") or "",
        })
    rows.sort(key=lambda r: -r["changePct"])
    rows = rows[:10]
    for i, r in enumerate(rows, 1):
        r["rank"] = i
    state = "open" if (rows and rows[0].get("marketState") == "REGULAR") else "closed"
    label = label_of(asof, state) if asof is not None else "—"
    return {"state": state, "label": label, "items": rows, "source": "Yahoo Finance Day Gainers"}


def movers_kr(now: dt.datetime) -> dict:
    rows, seen, asof_txt, state_open = [], set(), None, False
    for cat in ("KOSPI", "KOSDAQ"):
        d = http_json(NAVER_MOVERS_BASE + cat + "?page=1&pageSize=100",
                      {"Referer": "https://m.stock.naver.com/"})
        for s in d.get("stocks", []):
            code = s.get("itemCode")
            if not code or code in seen:
                continue
            seen.add(code)
            try:
                pct = float(str(s.get("fluctuationsRatio", "")).replace(",", ""))
            except Exception:  # noqa: BLE001
                continue
            price_txt = (s.get("closePrice") or "").strip()
            lta = s.get("localTradedAt") or ""
            if lta and (asof_txt is None or lta > asof_txt):
                asof_txt = lta
            if str(s.get("marketStatus") or "").upper() in ("OPEN", "REGULAR"):
                state_open = True
            chg_text, trend = _arrow_text(pct)
            rows.append({
                "symbol": s.get("reutersCode") or code,
                "code": code,
                "name": (s.get("stockName") or code).strip(),
                "priceText": (price_txt + "원") if price_txt else "-",
                "changePct": round(pct, 2),
                "changeText": chg_text, "trend": trend,
                "url": "https://finance.naver.com/item/main.naver?code=" + str(code),
            })
    rows.sort(key=lambda r: -r["changePct"])
    rows = rows[:10]
    for i, r in enumerate(rows, 1):
        r["rank"] = i
    label = "—"
    if asof_txt:
        try:
            when = dt.datetime.fromisoformat(asof_txt).astimezone(KST)
            label = label_of(when, "open" if state_open else "closed")
        except Exception:  # noqa: BLE001
            label = asof_txt[:16]
    return {"state": "open" if state_open else "closed", "label": label, "items": rows,
            "source": "Naver Finance (KOSPI·KOSDAQ 시가총액 상위 100종목)"}


# ============ 👨‍🏫 왕교수 장기 적립 포트폴리오 (TQQQ · YINN · GDXU) ============
# 🌱 장기 대결 고정 참가 — 2026-12-18 1회차 출발, 매월 18일 각 10만 원 적립(월 30만 원).
# 페이지는 etf21/index.html 의 BTL_PORT(BASE_PRICES) 대비 현재가 변동률로 평가금액을 계산한다.
PORTFOLIO_SPECS = [
    dict(symbol="TQQQ", label="나스닥 100 3배 레버리지 ETF"),
    dict(symbol="YINN", label="중국 대형주(FTSE China 50) 3배 레버리지 ETF"),
    dict(symbol="GDXU", label="금광주지수 3배 레버리지 ETF"),
]


def portfolio_quotes(now: dt.datetime) -> dict:
    items, asof = [], None
    for sp in PORTFOLIO_SPECS:
        res = fetch_chart(sp["symbol"], rng="5d")
        meta = res["meta"]
        price = meta.get("regularMarketPrice")
        if price is None:
            q = res["indicators"]["quote"][0]
            closes = [c for c in q.get("close", []) if c is not None]
            price = closes[-1] if closes else None
        if price is None:
            raise ValueError("no price for " + sp["symbol"])
        prev_close = meta.get("chartPreviousClose")
        chg = meta.get("regularMarketChangePercent")
        if chg is None and prev_close and prev_close > 0:
            chg = (price / prev_close - 1) * 100
        rmt = meta.get("regularMarketTime")
        when = (dt.datetime.fromtimestamp(rmt, ZoneInfo("America/New_York"))
                if rmt else now.astimezone(ZoneInfo("America/New_York")))
        if asof is None or when > asof:
            asof = when
        chg_text, trend = _arrow_text(float(chg)) if chg is not None else ("– 0.00%", "flat")
        items.append({
            "symbol": sp["symbol"], "label": sp["label"],
            "price": round(float(price), 2),
            "priceText": "$" + "{:,.2f}".format(float(price)),
            "changePct": None if chg is None else round(float(chg), 2),
            "changeText": chg_text, "trend": trend,
            "quoteAt": when.isoformat(),
        })
        time.sleep(0.5)
    return {
        "asof": asof.isoformat() if asof else None,
        "asofText": ("%d.%02d.%02d(%s) %02d:%02d ET(미국)" % (
            asof.year, asof.month, asof.day, weekday_ko(asof.date()), asof.hour, asof.minute)) if asof else "—",
        "items": items,
        "note": "왕교수 장기 적립 포트폴리오(TQQQ · YINN · GDXU) 참고 시세 · 학습용 모의 기록 · 투자 권유 아님",
    }



# ============ 📊 레버리지 vs 인버스 ETF 시세 ============
# 레버리지(지수가 오르면 더 오르는 구조)와 인버스(지수가 내리면 오르는 구조) 상품의
# 최신 시세를 함께 실어 보낸다. 페이지는 이 값으로 '레버리지 vs 인버스 ETF 시세' 카드를
# 그리고, 종목을 누르면 계산기를 그 지수·배율(+2·+3 / -1·-2·-3배)로 세팅한다.
LEVERAGE_SPECS = [
    dict(symbol="TQQQ", name="TQQQ", desc="나스닥100 +3배", lev=3, levText="+3배", idx="IXIC", idxName="나스닥100", market="us"),
    dict(symbol="SOXL", name="SOXL", desc="반도체 +3배", lev=3, levText="+3배", idx="SOX", idxName="반도체", market="us"),
    dict(symbol="UPRO", name="UPRO", desc="S&P500 +3배", lev=3, levText="+3배", idx="GSPC", idxName="S&P500", market="us"),
    dict(symbol="QLD", name="QLD", desc="나스닥100 +2배", lev=2, levText="+2배", idx="IXIC", idxName="나스닥100", market="us"),
    dict(symbol="SSO", name="SSO", desc="S&P500 +2배", lev=2, levText="+2배", idx="GSPC", idxName="S&P500", market="us"),
    dict(symbol="YINN", name="YINN", desc="중국 H지수 +3배", lev=3, levText="+3배", idx="HSCE", idxName="중국 H지수", market="us"),
    dict(symbol="GDXU", name="GDXU", desc="금광 +3배", lev=3, levText="+3배", idx="GDX", idxName="금광", market="us"),
    dict(symbol="122630.KS", name="KODEX 레버리지", desc="코스피200 +2배", lev=2, levText="+2배", idx="EWY", idxName="한국(근사)", market="kr"),
]

INVERSE_SPECS = [
    dict(symbol="SQQQ", name="SQQQ", desc="나스닥100 -3배", lev=-3, levText="-3배", idx="IXIC", idxName="나스닥100", market="us"),
    dict(symbol="SOXS", name="SOXS", desc="반도체 -3배", lev=-3, levText="-3배", idx="SOX", idxName="반도체", market="us"),
    dict(symbol="SPXS", name="SPXS", desc="S&P500 -3배", lev=-3, levText="-3배", idx="GSPC", idxName="S&P500", market="us"),
    dict(symbol="PSQ", name="PSQ", desc="나스닥100 -1배", lev=-1, levText="-1배", idx="IXIC", idxName="나스닥100", market="us"),
    dict(symbol="SH", name="SH", desc="S&P500 -1배", lev=-1, levText="-1배", idx="GSPC", idxName="S&P500", market="us"),
    dict(symbol="YANG", name="YANG", desc="중국 -3배", lev=-3, levText="-3배", idx="HSCE", idxName="중국 H지수", market="us"),
    dict(symbol="114800.KS", name="KODEX 인버스", desc="코스피200 -1배", lev=-1, levText="-1배", idx="EWY", idxName="한국(근사)", market="kr"),
    dict(symbol="252670.KS", name="KODEX 200선물인버스2X", desc="코스피200 -2배", lev=-2, levText="-2배", idx="EWY", idxName="한국(근사)", market="kr"),
]


def etf_quotes(specs: list[dict], kind: str, note: str, now: dt.datetime) -> dict:
    items, asof_us = [], None
    for sp in specs:
        try:
            res = fetch_chart(sp["symbol"], rng="5d")
        except Exception as e:  # noqa: BLE001
            print("FAIL", kind, sp["symbol"], e, file=sys.stderr)
            continue
        meta = res["meta"]
        price = meta.get("regularMarketPrice")
        if price is None:
            q = res["indicators"]["quote"][0]
            closes = [c for c in q.get("close", []) if c is not None]
            price = closes[-1] if closes else None
        if price is None:
            print("FAIL", kind, "(no price)", sp["symbol"], file=sys.stderr)
            continue
        prev = meta.get("chartPreviousClose")
        chg = meta.get("regularMarketChangePercent")
        if chg is None and prev and prev > 0:
            chg = (price / prev - 1) * 100
        cur = meta.get("currency") or "USD"
        if cur == "KRW":
            price_text = "{:,.0f}원".format(float(price))
        else:
            price_text = "${:,.2f}".format(float(price))
        chg_text, trend = _arrow_text(float(chg)) if chg is not None else ("– 0.00%", "flat")
        tz = ZoneInfo("Asia/Seoul") if sp.get("market") == "kr" else ZoneInfo("America/New_York")
        rmt = meta.get("regularMarketTime")
        when = dt.datetime.fromtimestamp(rmt, tz) if rmt else now.astimezone(tz)
        if sp.get("market") == "us" and (asof_us is None or when > asof_us):
            asof_us = when
        items.append({
            "symbol": sp["symbol"], "name": sp["name"], "desc": sp["desc"],
            "lev": sp["lev"], "levText": sp["levText"],
            "idx": sp["idx"], "idxName": sp["idxName"], "market": sp["market"],
            "currency": cur,
            "price": round(float(price), 2), "priceText": price_text,
            "changePct": None if chg is None else round(float(chg), 2),
            "changeText": chg_text, "trend": trend,
            "state": meta.get("marketState") or "",
            "quoteAt": when.isoformat(),
        })
        time.sleep(0.4)
    return {
        "asof": asof_us.isoformat() if asof_us else None,
        "asofText": ("%d.%02d.%02d(%s) %02d:%02d ET" % (
            asof_us.year, asof_us.month, asof_us.day, weekday_ko(asof_us.date()),
            asof_us.hour, asof_us.minute)) if asof_us else "—",
        "items": items,
        "note": note,
    }


def leverage_quotes(now: dt.datetime) -> dict:
    return etf_quotes(
        LEVERAGE_SPECS, "leverage",
        "레버리지 ETF는 지수가 오를 때 하루 수익률의 +2·+3배를 따릅니다. 여러 날 쌓이면 변동성 손실(음의 복리)로 지수의 배율만큼 정확히 오르지 않으며, 하루에 지수가 크게 내리면 그날 크게 잃습니다. 참고용 시세 · 투자 권유 아님",
        now)


def inverse_quotes(now: dt.datetime) -> dict:
    return etf_quotes(
        INVERSE_SPECS, "inverse",
        "인버스 ETF는 지수가 내릴 때 오르는 구조입니다. 하루 수익률의 -1·-2·-3배를 따르며, 여러 날 쌓이면 음의 복리(변동성 손실)로 지수와 정확히 반대가 되지 않습니다. 참고용 시세 · 투자 권유 아님",
        now)

def build(root: str) -> dict:
    now = dt.datetime.now(dt.timezone.utc)
    now_kst = now.astimezone(KST)
    out_path = os.path.join(root, "etf21", "market-data.json")

    old = {}
    if os.path.exists(out_path):
        try:
            old = json.load(open(out_path, encoding="utf-8"))
        except Exception:  # noqa: BLE001
            old = {}
    old_tiles = {t.get("key"): t for t in (old.get("tiles") or []) if isinstance(t, dict)}

    tiles, stale = [], []
    for spec in SPECS:
        try:
            tiles.append(summarize(spec, fetch_chart(spec["symbol"]), now))
            print("ok", spec["symbol"], tiles[-1]["text"], tiles[-1]["changeText"], file=sys.stderr)
        except Exception as e:  # noqa: BLE001
            print("FAIL", spec["symbol"], e, file=sys.stderr)
            old_tile = old_tiles.get(spec["key"])
            if old_tile:
                keep = dict(old_tile)
                keep["stale"] = True
                tiles.append(keep)
                stale.append(spec["key"])
        time.sleep(0.8)

    us_tiles = [t for t in tiles if t["key"] in ("sp500", "ndx")]
    kr_tiles = [t for t in tiles if t["key"] == "kospi"]
    us_state = "open" if any(t.get("state") == "open" and not t.get("stale") for t in us_tiles) else "closed"
    kr_state = "open" if any(t.get("state") == "open" and not t.get("stale") for t in kr_tiles) else "closed"
    us_label = us_tiles[0]["dateLabel"] if us_tiles else "—"
    kr_label = kr_tiles[0]["dateLabel"] if kr_tiles else "—"

    if us_state == "open":
        headline = us_label + " 실시간"
        status = "미국 정규장 진행 중"
        status_note = "미국 장중에는 30분마다 자동 갱신 · 한국시간 23:30~06:00"
    elif kr_state == "open":
        headline = kr_label + " 실시간"
        status = "한국 정규장 진행 중"
        status_note = "한국 장중에는 30분마다 자동 갱신 · 한국시간 09:00~15:30"
    else:
        headline = us_label
        status = "장 마감 · 최근 종가 기준"
        status_note = "다음 자동 갱신은 다음 장 시작 30분 전후"

    fear = fetch_fear(now) or old.get("fearGreed")

    # 🔥 오늘의 등락률 상위 종목 (미국 10 · 한국 10) — 실패하면 직전 값을 그대로 남긴다
    old_movers = old.get("movers") or {}
    movers = {"note": "참고용 시세 현황 · 투자 권유 아님"}
    try:
        movers["us"] = movers_us(now)
        print("ok movers us", len(movers["us"]["items"]), file=sys.stderr)
    except Exception as e:  # noqa: BLE001
        print("FAIL movers us", e, file=sys.stderr)
        movers["us"] = old_movers.get("us") or {"state": "closed", "label": "—", "items": []}
        movers["us"]["stale"] = True
    try:
        movers["kr"] = movers_kr(now)
        print("ok movers kr", len(movers["kr"]["items"]), file=sys.stderr)
    except Exception as e:  # noqa: BLE001
        print("FAIL movers kr", e, file=sys.stderr)
        movers["kr"] = old_movers.get("kr") or {"state": "closed", "label": "—", "items": []}
        movers["kr"]["stale"] = True

    # 👨‍🏫 왕교수 장기 적립 포트폴리오 시세 — 실패하면 직전 값을 남긴다
    try:
        portfolio = portfolio_quotes(now)
        print("ok portfolio", [(i["symbol"], i["price"]) for i in portfolio["items"]], file=sys.stderr)
    except Exception as e:  # noqa: BLE001
        print("FAIL portfolio", e, file=sys.stderr)
        portfolio = old.get("portfolio") or {"items": []}
        portfolio["stale"] = True

    # 📈 레버리지 ETF 시세 — 실패하면 직전 값을 남긴다
    try:
        leverage = leverage_quotes(now)
        print("ok leverage", [(i["symbol"], i["changeText"]) for i in leverage["items"]], file=sys.stderr)
    except Exception as e:  # noqa: BLE001
        print("FAIL leverage", e, file=sys.stderr)
        leverage = old.get("leverage") or {"items": []}
        leverage["stale"] = True

    # 📉 인버스 ETF 시세 — 실패하면 직전 값을 남긴다
    try:
        inverse = inverse_quotes(now)
        print("ok inverse", [(i["symbol"], i["changeText"]) for i in inverse["items"]], file=sys.stderr)
    except Exception as e:  # noqa: BLE001
        print("FAIL inverse", e, file=sys.stderr)
        inverse = old.get("inverse") or {"items": []}
        inverse["stale"] = True

    doc = {
        "schema": 1,
        "updated_at_kst": now_kst.isoformat(timespec="seconds"),
        "updated_at_kst_text": "%d.%02d.%02d(%s) %02d:%02d KST" % (
            now_kst.year, now_kst.month, now_kst.day, weekday_ko(now_kst.date()),
            now_kst.hour, now_kst.minute),
        "updated_at_utc": now.astimezone(dt.timezone.utc).isoformat(timespec="seconds"),
        "headline": headline,
        "session": {
            "us": {"state": us_state, "label": us_label},
            "kr": {"state": kr_state, "label": kr_label},
            "status": status,
            "note": status_note,
        },
        "fearGreed": fear,
        "tiles": tiles,
        "staleKeys": stale,
        "movers": movers,
        "portfolio": portfolio,
        "leverage": leverage,
        "inverse": inverse,
        "source": "Yahoo Finance (지수·환율·금리·VIX) · CNN Fear & Greed · 네이버 금융(한국 등락률)",
        "note": "교육·참고용 시세입니다. 투자 권유가 아니며 지연·오류가 있을 수 있습니다.",
    }
    return doc


# ============ index.html 인라인 스냅샷 ============
# etf21/index.html 은 market-snapshot.js 를 <script> 안에 그대로 심어 둔다(통신이 막힌
# 앱·미니앱에서도 화면이 뜨도록). 자동 갱신 때 이 줄도 함께 바꿔 준다.
SNAP_MARKER = "/* inlined: market-snapshot.js */"
SNAP_PREFIX = "window.MARKET_SNAPSHOT = "


def snapshot_line(doc: dict) -> str:
    return SNAP_PREFIX + json.dumps(doc, ensure_ascii=False, separators=(",", ":")) + ";"


def read_inline_line(path: str) -> str | None:
    """HTML 안에 심어 둔 window.MARKET_SNAPSHOT 줄을 꺼낸다(없으면 None)."""
    try:
        with open(path, encoding="utf-8") as f:
            lines = f.readlines()
    except OSError:
        return None
    for i, ln in enumerate(lines):
        if ln.startswith(SNAP_PREFIX):
            return ln.rstrip("\r\n")
        _ = i
    return None


def replace_inline(path: str, line: str) -> bool:
    """마커(/* inlined: market-snapshot.js */) 뒤의 스냅샷 줄만 바꾼다.

    같은 파일의 다른 코드는 건드리지 않는다. 바뀌면 True.
    """
    if not os.path.exists(path):
        return False
    with open(path, encoding="utf-8") as f:
        lines = f.readlines()
    marker_at = None
    for i, ln in enumerate(lines):
        if SNAP_MARKER in ln:
            marker_at = i
            break
    if marker_at is None:
        print("skip inline (마커 없음)", path, file=sys.stderr)
        return False
    for j in range(marker_at + 1, min(marker_at + 20, len(lines))):
        if lines[j].startswith(SNAP_PREFIX):
            if lines[j].rstrip("\r\n") == line:
                return False
            lines[j] = line + "\n"
            with open(path, "w", encoding="utf-8") as f:
                f.writelines(lines)
            print("inlined", path, file=sys.stderr)
            return True
    print("skip inline (스냅샷 줄 없음)", path, file=sys.stderr)
    return False


def write_outputs(doc: dict, root: str, extra_dirs: list[str]) -> None:
    body = json.dumps(doc, ensure_ascii=False, indent=1)
    targets = [os.path.join(root, "etf21")]
    for d in extra_dirs:
        if d and os.path.isdir(d):
            targets.append(d)

    for d in targets:
        os.makedirs(d, exist_ok=True)
        with open(os.path.join(d, "market-data.json"), "w", encoding="utf-8") as f:
            f.write(body + "\n")
        snap = json.dumps(doc, ensure_ascii=False, separators=(",", ":"))
        with open(os.path.join(d, "market-snapshot.js"), "w", encoding="utf-8") as f:
            f.write("/* 자동 생성 — scripts/update_market.py (수정하지 마세요) */\n")
            f.write("window.MARKET_SNAPSHOT = " + snap + ";\n")
        print("wrote", d, file=sys.stderr)


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--root", default=os.path.dirname(os.path.dirname(os.path.abspath(__file__))),
                    help="저장소 루트 (etf21/ 이 있는 곳)")
    ap.add_argument("--extra-dir", action="append", default=[],
                    help="같은 파일을 함께 쓸 추가 폴더 (예: 미니앱 폴더)")
    ap.add_argument("--no-inline", action="store_true",
                    help="etf21/index.html 인라인 스냅샷은 건드리지 않는다")
    ap.add_argument("--inline-html", action="append", default=[],
                    help="같은 스냅샷을 심을 추가 HTML (예: gh-pages 체크아웃의 etf21/index.html)")
    ap.add_argument("--copy-inline-from", default=None,
                    help="시세를 새로 받지 않고, 이 HTML 의 스냅샷 줄을 --inline-html 들에 그대로 복사")
    args = ap.parse_args()

    # gh-pages 쪽 HTML 은 시세를 새로 받지 않고 main 의 스냅샷 줄만 옮긴다.
    if args.copy_inline_from:
        line = read_inline_line(args.copy_inline_from)
        if line is None:
            print("FAIL inline 원본에 스냅샷 줄이 없음:", args.copy_inline_from, file=sys.stderr)
            return 1
        for p in args.inline_html:
            replace_inline(p, line)
        return 0

    doc = build(args.root)
    write_outputs(doc, args.root, args.extra_dir)
    if not args.no_inline:
        replace_inline(os.path.join(args.root, "etf21", "index.html"), snapshot_line(doc))
    for p in args.inline_html:
        replace_inline(p, snapshot_line(doc))
    print(doc["updated_at_kst_text"], "|", doc["headline"], "|",
          (doc.get("fearGreed") or {}).get("score"), (doc.get("fearGreed") or {}).get("label"))
    return 0


if __name__ == "__main__":
    sys.exit(main())
