/* wangpro 복리 연구소 — '오늘의 시장 온도' + 📊 레버리지 vs 인버스 ETF 시세 실시간 갱신 (2026-12-18)
 *
 * 1) 페이지를 열면 곧바로 market-data.json 을 받아 카드를 최신 값으로 바꾼다.
 * 2) 그다음 60초마다 조용히 다시 받아 온다(화면이 보일 때만).
 * 3) [↻ 새로고침] 을 누르면 바로 다시 받는다.
 * 4) 통신이 막힌 곳(앱 미니앱 등)에서는 market-snapshot.js 에 심어 둔 값으로 보여 준다.
 *
 * 값은 scripts/update_market.py 가 30분마다(GitHub Actions) 새로 만든다.
 */
(function () {
  "use strict";

  var DATA_URL = "market-data.json";  /* 같은 폴더의 시세 파일 — etf21 · 미니앱 사본 · 검증 폴더 공통 */
  var REFRESH_MS = 60 * 1000;
  var lastOk = 0;
  var busy = false;
  var fails = 0;

  function $(id) { return document.getElementById(id); }

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function trendCls(t) {
    return t === "up" ? "mk-up" : (t === "down" ? "mk-down" : "mk-flat");
  }

  function tileHTML(t) {
    return '<div class="mk-tile" data-k="' + esc(t.key) + '">' +
      '<div class="n">' + esc(t.name) + "</div>" +
      '<div class="v">' + esc(t.text) + "</div>" +
      '<div class="c ' + trendCls(t.trend) + '">' + esc(t.changeText) + "</div>" +
      '<div class="p">' + esc(t.note || "") + "</div>" +
      "</div>";
  }

  /* 📊 레버리지 vs 인버스 ETF 시세 카드 (지수가 오르면 레버리지 · 내리면 인버스) */
  function etfItemHTML(t) {
    return '<button type="button" class="ivq-i" data-sym="' + esc(t.symbol) + '" data-name="' + esc(t.name) + '" data-idx="' + esc(t.idx || "") +
      '" data-lev="' + esc(t.lev == null ? "" : t.lev) + '">' +
      '<span class="ivq-h"><b class="ivq-t">' + esc(t.name) + '</b><i class="ivq-lv">' + esc(t.levText || "") + '</i></span>' +
      '<span class="ivq-d">' + esc(t.idxName || t.desc || "") + '</span>' +
      '<span class="ivq-b"><span class="ivq-v">' + esc(t.priceText) + '</span>' +
      '<span class="ivq-c ' + trendCls(t.trend) + '">' + esc(t.changeText) + '</span></span>' +
      '<span class="ivq-go">계산 →</span></button>';
  }

  function renderEtfQuotes(d) {
    var levBox = $("ivqGridLev"), invBox = $("ivqGridInv");
    var ok = false, any = false, stamp = "";
    var lv = d && d.leverage;
    if (levBox && lv && lv.items && lv.items.length) {
      levBox.innerHTML = lv.items.map(etfItemHTML).join("");
      ok = true; any = true; stamp = lv.asofText || stamp;
    }
    var inv = d && d.inverse;
    if (invBox && inv && inv.items && inv.items.length) {
      invBox.innerHTML = inv.items.map(etfItemHTML).join("");
      ok = true; any = true; stamp = inv.asofText || stamp;
    }
    if (!any) return false;
    var asof = $("ivqAsOf");
    if (asof) asof.textContent = (d.updated_at_kst_text || stamp || "") + " 기준";
    return ok;
  }
  var renderInverse = renderEtfQuotes;  /* 이전 이름 호환 */

  function setLive(kind, text) {
    var dot = $("mkLiveDot"), el = $("mkLiveText");
    if (dot) dot.className = "mk-live-dot" + (kind ? " " + kind : "");
    if (el) el.textContent = text;
  }

  function render(d) {
    if (!d || !d.tiles || !d.tiles.length) return false;
    var asof = $("mkAsOf");
    if (asof && d.headline) asof.textContent = d.headline;

    var fg = d.fearGreed;
    if (fg && typeof fg.score === "number") {
      var sc = $("mkFearScore"), lb = $("mkFearLabel");
      if (sc) sc.textContent = fg.score.toFixed(1);
      if (lb) lb.textContent = fg.label || "";
    }
    var grid = $("mkGrid");
    if (grid) grid.innerHTML = d.tiles.map(tileHTML).join("");
    renderEtfQuotes(d);
    return true;
  }

  function stampOf(d) {
    return (d && (d.updated_at_kst_text || d.headline)) || "";
  }

  function showLive(d) {
    setLive("live", "실시간 시세 · " + stampOf(d) + " 갱신");
  }

  function showSnapshot(d, why) {
    var snap = d || window.MARKET_SNAPSHOT;
    var text = snap
      ? "저장된 시세 · " + stampOf(snap) + " 기준" + (why ? " (" + why + ")" : "")
      : "시세를 불러오지 못했어요 · [↻ 새로고침]을 눌러 주세요";
    setLive("stale", text);
  }

  function snapshotRender() {
    if (window.MARKET_SNAPSHOT) {
      render(window.MARKET_SNAPSHOT);
      showSnapshot(window.MARKET_SNAPSHOT, "");
    }
  }

  function fetchData() {
    if (busy) return Promise.resolve(null);
    busy = true;
    var btn = $("mkRefresh");
    if (btn) btn.classList.add("spin");

    var url = DATA_URL + "?t=" + Date.now();
    var ctrl = ("AbortController" in window) ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 8000) : null;

    return fetch(url, { cache: "no-store", signal: ctrl ? ctrl.signal : undefined })
      .then(function (r) {
        if (!r.ok) throw new Error("HTTP " + r.status);
        return r.json();
      })
      .then(function (d) {
        if (timer) clearTimeout(timer);
        if (render(d)) { showLive(d); lastOk = Date.now(); fails = 0; }
        return d;
      })
      .catch(function (err) {
        if (timer) clearTimeout(timer);
        fails += 1;
        if (!lastOk) showSnapshot(null, "");
        return null;
      })
      .then(function (d) {
        busy = false;
        if (btn) btn.classList.remove("spin");
        return d;
      });
  }

  function start() {
    snapshotRender();          // 네트워크가 막혀도 화면은 최신 저장값으로
    fetchData();               // 곧바로 한 번
    setInterval(function () {
      if (fails >= 2) return;   // 통신이 막힌 곳(앱 미니앱 등)에서는 자동 재시도를 멈춘다
      if (document.visibilityState === "visible") fetchData();
    }, REFRESH_MS);
    document.addEventListener("visibilitychange", function () {
      if (document.visibilityState === "visible" && fails < 2 && Date.now() - lastOk > REFRESH_MS) fetchData();
    });
    var btn = $("mkRefresh");
    if (btn) btn.addEventListener("click", function (e) { e.preventDefault(); fails = 0; fetchData(); });
  }

  window.MarketPulse = { refresh: fetchData, render: render, renderEtfQuotes: renderEtfQuotes, renderInverse: renderEtfQuotes };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();
