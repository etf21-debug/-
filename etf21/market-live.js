/* 왕교수 복리 연구소 — '오늘의 시장 온도' 실시간 갱신 (2026-12-15)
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

  var DATA_URL = "https://etf21-debug.github.io/-/etf21/market-data.json";
  var REFRESH_MS = 60 * 1000;
  var lastOk = 0;
  var busy = false;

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
    return true;
  }

  function stampOf(d) {
    return (d && (d.updated_at_kst_text || d.headline)) || "";
  }

  function showLive(d) {
    var extra = "";
    if (d.session && d.session.us && d.session.us.state === "open") extra = " · 미국 장중";
    else if (d.session && d.session.kr && d.session.kr.state === "open") extra = " · 한국 장중";
    setLive("live", "실시간 시세 · " + stampOf(d) + " 갱신" + extra + " · 60초마다 자동");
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
        if (render(d)) { showLive(d); lastOk = Date.now(); }
        return d;
      })
      .catch(function (err) {
        if (timer) clearTimeout(timer);
        if (!lastOk) showSnapshot(null, "통신 차단");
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
      if (document.visibilityState === "visible") fetchData();
    }, REFRESH_MS);
    document.addEventListener("visibilitychange", function () {
      if (document.visibilityState === "visible" && Date.now() - lastOk > REFRESH_MS) fetchData();
    });
    var btn = $("mkRefresh");
    if (btn) btn.addEventListener("click", function (e) { e.preventDefault(); fetchData(); });
  }

  window.MarketPulse = { refresh: fetchData, render: render };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();
