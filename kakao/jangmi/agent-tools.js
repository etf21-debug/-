/* ══════════ 🧰 장미앱 중개사 실전 도구 — 공용 모듈 (JMAT:2026-12-24)
   · 플로팅 도구: 매물함(보기 모드) · 찾기 · 야간 · 설정
   · 매물 카드마다 ⭐ 추천 · ❓ 확인 · ✅ 완료 · 📝 메모 상태 칩 → localStorage(jm_agent_marks_v1)
   · 상담·화면 설정 7종 → localStorage(jm_agent_settings_v1)
   · 매물 데이터(var DATA 암호문)와 기존 화면 기능은 건드리지 않고, 이미 그려진 카드에만 덧붙입니다.
   · 개인정보·외부 전송 없음: 표시·메모는 100% 이 브라우저(localStorage)에만 저장됩니다.
   ══════════ */
(function () {
  "use strict";
  if (window.__JMAT_ON) return;
  window.__JMAT_ON = true;

  var MK = "jm_agent_marks_v1";
  var STK = "jm_agent_settings_v1";
  var SHK = "jm_agent_shuffle_v1";

  var MARKS = {};
  var S = { mode: "all", spec: false, guest: false, top: false, compact: false, dark: false, wide: false };
  var q = "", ordSeq = 0, busy = false, selfAt = 0, openView = "", toastEl = null, toastT = 0;

  var MODES = [
    { k: "all", ico: "📋", name: "전체 매물" },
    { k: "new", ico: "🆕", name: "최신 등록순" },
    { k: "shuffle", ico: "🎲", name: "추천 셔플(브리핑용)" },
    { k: "star", ico: "⭐", name: "추천 매물" },
    { k: "q", ico: "❓", name: "확인 필요" },
    { k: "memo", ico: "📝", name: "상담 메모" },
    { k: "done", ico: "✅", name: "안내 완료" },
    { k: "todo", ico: "⬜", name: "미안내 매물" },
    { k: "hot", ico: "🔥", name: "급매·관심" },
    { k: "rent", ico: "🔑", name: "전세·월세" }
  ];
  var MODE_BY = {};
  for (var _i = 0; _i < MODES.length; _i++) MODE_BY[MODES[_i].k] = MODES[_i];

  /* ── 작은 도우미 ── */
  function stamp() {
    var d = new Date();
    function p(n) { return (n < 10 ? "0" : "") + n; }
    return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()) + " " + p(d.getHours()) + ":" + p(d.getMinutes());
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function el(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } }

  /* ── 저장 ── */
  function loadMarks() {
    var o = null;
    try { o = JSON.parse(lsGet(MK) || "null"); } catch (e) { o = null; }
    MARKS = (o && o.items && typeof o.items === "object") ? o.items : {};
  }
  function saveMarks() { lsSet(MK, JSON.stringify({ v: 1, at: stamp(), items: MARKS })); }
  function loadSet() {
    var o = null;
    try { o = JSON.parse(lsGet(STK) || "null"); } catch (e) { o = null; }
    if (o && typeof o === "object") {
      if (typeof o.mode === "string" && MODE_BY[o.mode]) S.mode = o.mode;
      ["spec", "guest", "top", "compact", "dark", "wide"].forEach(function (k) {
        if (typeof o[k] === "boolean") S[k] = o[k];
      });
    }
  }
  function saveSet() {
    lsSet(STK, JSON.stringify({
      v: 1, mode: S.mode, spec: S.spec, guest: S.guest,
      top: S.top, compact: S.compact, dark: S.dark, wide: S.wide
    }));
  }
  function shufSeed() {
    var v = parseInt(lsGet(SHK) || "0", 10);
    if (!v || isNaN(v)) { v = (Date.now() % 100000) + 7; lsSet(SHK, String(v)); }
    return v;
  }
  function mOf(k) { return MARKS[k] || null; }
  function mHas(k, f) { var m = MARKS[k]; return !!(m && m[f]); }
  function mTxt(k) { var m = MARKS[k]; return (m && m.m) ? String(m.m) : ""; }
  function mSet(k, f, on) {
    var m = MARKS[k] || {};
    if (on) m[f] = 1; else delete m[f];
    m.at = stamp();
    if (!m.s && !m.q && !m.d && !m.m) delete MARKS[k];
    else MARKS[k] = m;
    saveMarks();
  }
  function mMemo(k, text) {
    var m = MARKS[k] || {}, t = String(text == null ? "" : text).trim();
    if (t) m.m = t; else delete m.m;
    m.at = stamp();
    if (!m.s && !m.q && !m.d && !m.m) delete MARKS[k];
    else MARKS[k] = m;
    saveMarks();
  }

  /* ── 매물 접근 (기존 앱의 전역 함수·배열을 읽기만 함) ── */
  function listingArr() {
    try { if (typeof LISTINGS !== "undefined" && LISTINGS) return LISTINGS; } catch (e) { }
    return null;
  }
  function poolArr() {
    try { if (typeof publicPool === "function") { var a = publicPool(); if (a && typeof a.length === "number") return a; } } catch (e) { }
    return listingArr() || [];
  }
  function itemOf(card) {
    if (!card || !card.getAttribute) return null;
    var i = parseInt(card.getAttribute("data-jm-idx"), 10), arr = listingArr();
    if (isNaN(i) || !arr) return null;
    return arr[i] || null;
  }
  function keyOf(it, card) {
    if (it) {
      try { if (typeof jmcId === "function") { var h = jmcId(it); if (h) return "h:" + h; } } catch (e) { }
      try { if (typeof jmCodeOf === "function") { var c = jmCodeOf(it); if (c) return "c:" + c; } } catch (e) { }
      return "k:" + [it.title, it.dong, it.price].join("|");
    }
    return "t:" + (card ? String(card.textContent || "").replace(/\s+/g, " ").slice(0, 120) : "");
  }
  function hayOf(it, card, key) {
    var a = [];
    if (it) {
      a.push(it.title, it.dong, it.type, it.area, it.price, it.spec, it.fee, it.room, it.move,
        it.park, it.approve, it.reason, it.date);
      try { if (typeof jmCodeOf === "function") a.push(jmCodeOf(it)); } catch (e) { }
    } else if (card) {
      a.push(card.textContent);
    }
    var k = key || (it ? keyOf(it) : "");
    var m = k ? MARKS[k] : null;
    if (m && m.m) a.push(m.m);
    return String(a.filter(Boolean).join(" ")).toLowerCase();
  }
  function isHot(it) {
    if (!it) return false;
    var s = [it.title, it.spec, it.reason].join(" ");
    if (/급매|무피|마이너스\s*프리미엄|마피|급처/.test(s)) return true;
    var k = keyOf(it);
    return mHas(k, "s") || !!mTxt(k);
  }
  function matchMode(k, it, card, qq) {
    var key = keyOf(it, card), m = MARKS[key] || null;
    if (k === "star" && !(m && m.s)) return false;
    if (k === "q" && !(m && m.q)) return false;
    if (k === "memo" && !(m && m.m)) return false;
    if (k === "done" && !(m && m.d)) return false;
    if (k === "todo" && m && m.d) return false;
    if (k === "hot" && !isHot(it)) return false;
    if (k === "rent" && !(it && (it.type === "전세" || it.type === "월세"))) return false;
    if (qq && hayOf(it, card, key).indexOf(qq) < 0) return false;
    return true;
  }
  function counts() {
    var p = poolArr(), c = { all: p.length, "new": p.length, shuffle: p.length, star: 0, q: 0, memo: 0, done: 0, todo: p.length, hot: 0, rent: 0 };
    for (var i = 0; i < p.length; i++) {
      var it = p[i], m = MARKS[keyOf(it)] || null;
      if (m && m.s) c.star++;
      if (m && m.q) c.q++;
      if (m && m.m) c.memo++;
      if (m && m.d) { c.done++; c.todo--; }
      if (isHot(it)) c.hot++;
      if (it && (it.type === "전세" || it.type === "월세")) c.rent++;
    }
    return c;
  }
  function searchCount() {
    if (!q) return 0;
    var p = poolArr(), n = 0;
    for (var i = 0; i < p.length; i++) { if (hayOf(p[i], null, keyOf(p[i])).indexOf(q) >= 0) n++; }
    return n;
  }

  /* ── 안내 토스트 ── */
  function toast(msg) {
    if (!toastEl) {
      toastEl = el("div");
      toastEl.id = "jmatToast";
      toastEl.style.cssText = "position:fixed;left:50%;bottom:calc(104px + env(safe-area-inset-bottom));transform:translateX(-50%);" +
        "z-index:20095;background:rgba(8,41,35,.96);color:#F0DC9A;font:800 11.5px/1.45 Pretendard,-apple-system,'Malgun Gothic',sans-serif;" +
        "padding:9px 14px;border-radius:11px;border:1px solid rgba(212,175,55,.5);max-width:86vw;text-align:center;pointer-events:none;" +
        "box-shadow:0 10px 26px rgba(3,14,12,.4);opacity:0;transition:opacity .18s";
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = msg;
    toastEl.style.opacity = "1";
    clearTimeout(toastT);
    toastT = setTimeout(function () { toastEl.style.opacity = "0"; }, 1900);
  }

  /* ── 화면(본문) 클래스 ── */
  function applyBody() {
    var b = document.body;
    if (!b) return;
    b.classList.toggle("jmat-dark", !!S.dark);
    b.classList.toggle("jmat-guest", !!S.guest);
    b.classList.toggle("jmat-compact", !!S.compact);
    b.classList.toggle("jmat-wide", !!S.wide);
    var d = document.getElementById("jmatDock");
    if (d) d.classList.toggle("jmat-guest", !!S.guest);
  }

  /* ── 카드 상태 칩 ── */
  function chipHtml(f, ico, label, on) {
    return '<button type="button" class="jmat-chip' + (on ? " on" : "") + '" data-jmat-f="' + f + '" aria-pressed="' + (on ? "true" : "false") + '">' +
      '<span>' + ico + '</span>' + label + '</button>';
  }
  function specHtml(it) {
    if (!it) return "";
    var out = [];
    function add(label, v) {
      v = String(v == null ? "" : v).trim();
      if (v) out.push("<span>" + label + " <b>" + esc(v) + "</b></span>");
    }
    add("면적", it.area);
    add("동", it.dong);
    add("방/욕실", it.room);
    add("입주", it.move);
    add("관리비", it.fee);
    if (it.reason) out.push('<span class="w">특징 <b>' + esc(it.reason) + '</b></span>');
    return out.join("");
  }
  function decorateCard(card) {
    var it = itemOf(card), key = keyOf(it, card), m = MARKS[key] || null;
    if (!card.hasAttribute("data-jmat-ord")) card.setAttribute("data-jmat-ord", String(++ordSeq));
    card.setAttribute("data-jmat-key", key);
    card.setAttribute("data-jmat-dec", "1");
    card.classList.toggle("jmat-star", !!(m && m.s));
    card.classList.toggle("jmat-done", !!(m && m.d));

    var box = card.firstElementChild || card;
    var mark = null, kids = box.children, i;
    for (i = 0; i < kids.length; i++) { if (kids[i].className && String(kids[i].className).indexOf("jmat-mark") >= 0) { mark = kids[i]; break; } }
    if (!mark) {
      mark = el("div", "jmat-mark");
      mark.innerHTML = chipHtml("s", "⭐", "추천", !!(m && m.s)) + chipHtml("q", "❓", "확인", !!(m && m.q)) +
        chipHtml("d", "✅", "완료", !!(m && m.d)) + chipHtml("m", "📝", "메모", !!(m && m.m));
      var top = box.querySelector(".ltop");
      if (top && top.parentNode === box) box.insertBefore(mark, top);
      else box.insertBefore(mark, box.firstChild);
    } else {
      ["s", "q", "d", "m"].forEach(function (f) {
        var b = mark.querySelector('[data-jmat-f="' + f + '"]');
        if (!b) return;
        var on = !!(m && m[f]);
        b.classList.toggle("on", on);
        b.setAttribute("aria-pressed", on ? "true" : "false");
      });
    }

    /* 핵심 스펙 한 줄 */
    var spec = box.querySelector(".jmat-spec");
    if (!spec) {
      spec = el("div", "jmat-spec");
      var ttl = box.querySelector(".ltitle");
      if (ttl && ttl.parentNode === box) ttl.insertAdjacentElement("afterend", spec);
      else mark.insertAdjacentElement("afterend", spec);
    }
    var sh = specHtml(it);
    if (spec.getAttribute("data-jmat-s") !== sh) { spec.innerHTML = sh; spec.setAttribute("data-jmat-s", sh); }
    spec.hidden = !S.spec;

    /* 내 상담 메모 */
    var mem = box.querySelector(".jmat-memo");
    if (!mem) {
      mem = el("div", "jmat-memo");
      mem.setAttribute("data-jmat-edit", "1");
      var sp = box.querySelector(".jmat-spec");
      if (sp && sp.parentNode === box) sp.insertAdjacentElement("afterend", mem);
      else mark.insertAdjacentElement("afterend", mem);
    }
    var txt = (m && m.m) ? String(m.m) : "";
    mem.hidden = !txt;
    if (txt && mem.getAttribute("data-jmat-m") !== txt) {
      mem.innerHTML = "<b>📝 상담 메모</b> " + esc(txt);
      mem.setAttribute("data-jmat-m", txt);
    } else if (!txt) {
      mem.innerHTML = "";
      mem.removeAttribute("data-jmat-m");
    }
  }
  function decorateAll() {
    var g = document.getElementById("listingGrid");
    if (!g) return;
    var cards = g.querySelectorAll(".lcard");
    for (var i = 0; i < cards.length; i++) decorateCard(cards[i]);
  }
  function filterCards() {
    var g = document.getElementById("listingGrid");
    if (!g) return 0;
    var cards = g.querySelectorAll(".lcard"), n = 0;
    for (var i = 0; i < cards.length; i++) {
      var ok = matchMode(mode(), itemOf(cards[i]), cards[i], q);
      cards[i].classList.toggle("jmat-hide", !ok);
      if (ok) n++;
    }
    return n;
  }
  function mode() { return MODE_BY[S.mode] ? S.mode : "all"; }
  function cardList(g) {
    var out = [], kids = g.children;
    for (var i = 0; i < kids.length; i++) { if (kids[i].classList && kids[i].classList.contains("lcard")) out.push(kids[i]); }
    return out;
  }
  function orderCards() {
    var g = document.getElementById("listingGrid");
    if (!g) return;
    var cards = cardList(g);
    if (cards.length < 2) return;
    function ord(c) { return parseInt(c.getAttribute("data-jmat-ord") || "0", 10); }
    function starOf(c) { var k = c.getAttribute("data-jmat-key") || ""; return mHas(k, "s") ? 1 : 0; }
    function dateOf(c) { var it = itemOf(c); return (it && it.date) ? String(it.date) : ""; }
    var seed = shufSeed();
    function shufOf(c) {
      var k = c.getAttribute("data-jmat-key") || "", h = 5381;
      for (var i = 0; i < k.length; i++) h = ((h * 33) ^ k.charCodeAt(i)) >>> 0;
      return (h ^ seed) >>> 0;
    }
    var md = mode();
    var arr = cards.slice();
    arr.sort(function (a, b) {
      if (S.top) { var sa = starOf(a), sb = starOf(b); if (sa !== sb) return sb - sa; }
      if (md === "new") { var d = dateOf(b).localeCompare(dateOf(a)); if (d) return d; return ord(a) - ord(b); }
      if (md === "shuffle") { var x = shufOf(a), y = shufOf(b); if (x !== y) return x - y; return ord(a) - ord(b); }
      return ord(a) - ord(b);
    });
    var same = true;
    for (var i = 0; i < arr.length; i++) { if (cards[i] !== arr[i]) { same = false; break; } }
    if (same) return;
    var frag = document.createDocumentFragment();
    for (i = 0; i < arr.length; i++) frag.appendChild(arr[i]);
    g.appendChild(frag);
    var note = document.getElementById("jmatEmpty");
    if (note && note.parentNode === g) g.appendChild(note);
  }
  function emptyNote(n) {
    var g = document.getElementById("listingGrid");
    if (!g) return;
    var note = document.getElementById("jmatEmpty");
    if (!note) { note = el("div", "jmat-empty"); note.id = "jmatEmpty"; note.hidden = true; }
    if (note.parentNode !== g) g.appendChild(note);
    else if (g.lastElementChild !== note) g.appendChild(note);
    var cards = cardList(g);
    if (cards.length && n === 0) {
      var m = MODE_BY[mode()] || MODE_BY.all;
      note.hidden = false;
      note.innerHTML = "<b>" + (q ? "“" + esc(q) + "” · " : "") + esc(m.name) + "에 맞는 매물이 지금 없습니다</b>" +
        "<span>다른 보기 모드를 고르거나, 카드의 ⭐·❓·✅·📝 표시를 새로 달아 보세요.</span>" +
        "<br><button type=\"button\" data-jmat-act=\"all\">📋 전체 매물 보기</button>";
    } else {
      note.hidden = true;
      note.innerHTML = "";
    }
  }
  function hasMore() { return !!document.querySelector("#jmPager .jm-more"); }
  function more() {
    try { if (typeof jmMore === "function") { jmMore(); return true; } } catch (e) { }
    var b = document.querySelector("#jmPager .jm-more");
    if (b) { b.click(); return true; }
    return false;
  }
  function refresh(opts) {
    opts = opts || {};
    if (busy) return;
    busy = true;
    try {
      decorateAll();
      var n = filterCards();
      var cap = Math.max(0, Math.min(opts.cap == null ? 20 : opts.cap, 30));
      var t = 0;
      while (opts.load && n === 0 && cap > 0 && t < cap && hasMore()) {
        t++;
        if (!more()) break;
        decorateAll();
        n = filterCards();
      }
      orderCards();
      emptyNote(n);
      paintDock();
    } catch (e) { }
    busy = false;
    selfAt = Date.now();
  }

  /* ── 플로팅 도구 ── */
  function buildDock() {
    if (document.getElementById("jmatDock")) return;
    var d = el("div");
    d.id = "jmatDock";
    d.innerHTML = '<div id="jmatMenu" hidden>' +
      '<button type="button" class="jmat-mbtn" data-jmat-dock="modes"><span>📂</span> 매물함</button>' +
      '<button type="button" class="jmat-mbtn" data-jmat-dock="find"><span>🔎</span> 찾기</button>' +
      '<button type="button" class="jmat-mbtn" data-jmat-dock="night"><span>🌙</span> 야간</button>' +
      '<button type="button" class="jmat-mbtn" data-jmat-dock="set"><span>⚙️</span> 설정</button>' +
      '</div>' +
      '<button type="button" class="jmat-launch" id="jmatLaunch" aria-expanded="false" aria-haspopup="dialog">' +
      '<span>🧰</span><b>중개사 도구</b><em id="jmatState" hidden></em></button>';
    document.body.appendChild(d);
    var launch = document.getElementById("jmatLaunch");
    launch.addEventListener("click", function (e) {
      e.preventDefault();
      e.stopPropagation();
      if (S.guest) { openSheet("guest"); return; }
      var menu = document.getElementById("jmatMenu");
      var willOpen = menu.hidden;
      menu.hidden = !willOpen;
      launch.setAttribute("aria-expanded", willOpen ? "true" : "false");
    });
    var btns = d.querySelectorAll("[data-jmat-dock]");
    for (var i = 0; i < btns.length; i++) {
      btns[i].addEventListener("click", function (e) {
        e.preventDefault();
        e.stopPropagation();
        var v = this.getAttribute("data-jmat-dock");
        document.getElementById("jmatMenu").hidden = true;
        document.getElementById("jmatLaunch").setAttribute("aria-expanded", "false");
        if (v === "night") { toggleSet("dark"); return; }
        openSheet(v === "modes" ? "modes" : (v === "find" ? "find" : "set"));
      });
    }
  }
  function stateText() {
    if (S.guest) return "손님 화면";
    if (q) return "찾기 " + searchCount();
    if (mode() === "all") return "";
    var m = MODE_BY[mode()];
    return m.ico + " " + (counts()[m.k] || 0);
  }
  function paintDock() {
    var st = document.getElementById("jmatState");
    if (st) { var t = stateText(); st.hidden = !t; st.textContent = t; }
    var l = document.getElementById("jmatLaunch");
    if (l) {
      var b = l.querySelector("b");
      if (b) b.textContent = S.guest ? "손님 화면" : "중개사 도구";
    }
    var m = document.getElementById("jmatMenu");
    if (!m) return;
    function on(sel, v) { var e = m.querySelector(sel); if (e) e.classList.toggle("on", !!v); }
    on('[data-jmat-dock="modes"]', mode() !== "all" || !!q);
    on('[data-jmat-dock="find"]', !!q);
    on('[data-jmat-dock="night"]', !!S.dark);
    var ov = document.getElementById("jmatOv");
    on('[data-jmat-dock="set"]', openView === "set" && ov && !ov.hidden);
  }

  /* ── 시트(모달) ── */
  function buildSheet() {
    if (document.getElementById("jmatOv")) return;
    var ov = el("div");
    ov.id = "jmatOv";
    ov.hidden = true;
    ov.innerHTML = '<div class="jmat-sheet" role="dialog" aria-modal="true" aria-labelledby="jmatHdT">' +
      '<div class="jmat-hd"><span class="ico" id="jmatHdIco">🧰</span>' +
      '<div><b id="jmatHdT">중개사 도구</b><small id="jmatHdS">매물함 · 찾기 · 설정</small></div>' +
      '<button type="button" class="jmat-x" id="jmatClose" aria-label="닫기">✕</button></div>' +
      '<div class="jmat-body" id="jmatBody"></div></div>';
    document.body.appendChild(ov);
    ov.addEventListener("click", function (e) { if (e.target === ov) closeSheet(); });
    document.getElementById("jmatClose").addEventListener("click", function (e) { e.preventDefault(); closeSheet(); });
  }
  var HEAD = {
    modes: ["📂", "매물함", "중개사 실전 보기 모드 · 건수는 공개 매물 기준"],
    find: ["🔎", "매물 찾기", "동 · 층 · 단지 · 타입 · 내 상담 메모까지"],
    set: ["⚙️", "상담·화면 설정", "이 기기 브라우저에만 저장됩니다"],
    guest: ["👁", "손님 화면 모드", "손님께 화면을 보여줄 때 쓰는 모드입니다"]
  };
  function openSheet(view) {
    openView = view;
    buildSheet();
    renderSheet();
    var ov = document.getElementById("jmatOv");
    ov.hidden = false;
    paintDock();
    if (view === "find") {
      var inp = document.getElementById("jmatQ");
      if (inp) setTimeout(function () { try { inp.focus(); } catch (e) { } }, 80);
    }
  }
  function closeSheet() {
    var ov = document.getElementById("jmatOv");
    if (ov) ov.hidden = true;
    openView = "";
    paintDock();
  }
  function renderSheet() {
    var h = HEAD[openView] || HEAD.modes;
    var ico = document.getElementById("jmatHdIco"), tt = document.getElementById("jmatHdT"), sb = document.getElementById("jmatHdS");
    var body = document.getElementById("jmatBody");
    if (!body) return;
    if (ico) ico.textContent = h[0];
    if (tt) tt.textContent = h[1];
    if (sb) sb.textContent = h[2];
    if (openView === "modes") body.innerHTML = viewModes();
    else if (openView === "find") { body.innerHTML = viewFind(); bindQ(); }
    else if (openView === "set") { body.innerHTML = viewSet(); bindFile(); }
    else body.innerHTML = viewGuest();
  }
  function viewModes() {
    var c = counts(), h = '<div class="jmat-modes">';
    MODES.forEach(function (m) {
      h += '<button type="button" class="jmat-mode' + (mode() === m.k ? " on" : "") + '" data-jmat-mode="' + m.k + '">' +
        '<span class="mi">' + m.ico + '</span><span class="mt">' + esc(m.name) + '</span>' +
        '<span class="mn">' + (c[m.k] || 0) + '</span></button>';
    });
    h += '</div>';
    h += '<div class="jmat-row">' +
      '<button type="button" class="jmat-btn" data-jmat-act="reshuffle">🎲 셔플 다시 섞기</button>' +
      '<button type="button" class="jmat-btn dark" data-jmat-act="all">📋 전체 매물로</button></div>';
    h += '<p class="jmat-note">건수는 지금 공개 중인 매물 <b>' + c.all + '건</b> 기준입니다. ⭐·❓·✅·📝 표시와 메모는 이 기기 브라우저에만 저장됩니다.</p>';
    return h;
  }
  function resHtml() {
    if (!q) return '<div class="none">검색어를 넣어 주세요.</div>';
    var p = poolArr(), out = [];
    for (var i = 0; i < p.length && out.length < 40; i++) {
      if (hayOf(p[i], null, keyOf(p[i])).indexOf(q) >= 0) out.push(p[i]);
    }
    if (!out.length) return '<div class="none">맞는 매물이 없습니다.</div>';
    return out.map(function (it) {
      var k = keyOf(it), memo = mTxt(k);
      return '<button type="button" class="r" data-jmat-go="' + esc(k) + '">' +
        '<b>' + esc(it.title) + ' · ' + esc(it.dong) + '</b>' +
        '<i>' + esc(it.type) + ' · ' + esc(it.price) + (it.area ? ' · ' + esc(it.area) : '') + (it.spec ? ' · ' + esc(it.spec) : '') + '</i>' +
        (memo ? '<em>📝 ' + esc(memo) + '</em>' : '') + '</button>';
    }).join("");
  }
  function viewFind() {
    var h = '<div class="jmat-find">' +
      '<input id="jmatQ" type="search" inputmode="search" autocomplete="off" placeholder="동 · 층 · 단지 · 타입 · 내 메모" value="' + esc(q) + '">' +
      '<button type="button" class="go" data-jmat-act="qgo">찾기</button></div>';
    h += '<p class="jmat-hint" id="jmatHint">내가 적은 상담 메모까지 한 번에 찾습니다. <b>' +
      (q ? '“' + esc(q) + '” ' + searchCount() + '건' : '검색어를 넣으면 바로 걸립니다') + '</b></p>';
    h += '<div class="jmat-res" id="jmatRes">' + resHtml() + '</div>';
    h += '<p class="jmat-note">결과를 누르면 그 매물 카드로 이동합니다.</p>';
    return h;
  }
  function viewSet() {
    var rows = [
      ["spec", "핵심 스펙 한눈에 펼치기", "카드마다 면적·방/욕실·입주·관리비·특징을 바로 보여 줍니다"],
      ["guest", "손님 화면 모드 (내 메모 숨김)", "손님께 화면을 보여줄 때 내 메모·체크 표시를 숨깁니다"],
      ["top", "추천 매물 맨 위 고정", "⭐ 추천 매물을 목록 맨 위로 올립니다"],
      ["compact", "한 화면 많이 보기 (좁은 줄간격)", "카드 여백과 줄간격을 줄여 한 화면에 더 많이 봅니다"],
      ["dark", "야간 상담 모드 (다크)", "밤 운전·현장 상담 때 눈 피로를 줄입니다"],
      ["wide", "태블릿·가로 2열 보기", "태블릿·가로 화면에서 카드를 두 줄로 배치합니다"]
    ];
    var h = '<div class="jmat-set">';
    rows.forEach(function (r) {
      var on = !!S[r[0]];
      h += '<button type="button" class="jmat-srow' + (on ? " on" : "") + '" data-jmat-set="' + r[0] + '" role="switch" aria-checked="' + (on ? "true" : "false") + '">' +
        '<span class="st"><b>' + esc(r[1]) + '</b><i>' + esc(r[2]) + '</i></span><span class="jmat-sw"></span></button>';
    });
    h += '</div>';
    h += backupHtml();
    return h;
  }
  function exportJson() {
    return JSON.stringify({
      app: "jangmi", kind: "agent_marks", v: 1, at: stamp(),
      count: Object.keys(MARKS).length, items: MARKS
    });
  }
  function backupHtml() {
    var n = Object.keys(MARKS).length;
    return '<div class="jmat-bk"><h4>💾 상담 메모 백업·복원</h4>' +
      '<p>내 메모·체크 <b>' + n + '건</b>을 JSON으로 내려받아 다른 폰·컴퓨터로 옮깁니다. 100% 브라우저 저장입니다.</p>' +
      '<textarea id="jmatBak" spellcheck="false">' + esc(exportJson()) + '</textarea>' +
      '<div class="grid2">' +
      '<button type="button" class="jmat-btn gold" data-jmat-bak="dl">📤 파일로 내려받기</button>' +
      '<button type="button" class="jmat-btn" data-jmat-bak="cp">📋 복사</button>' +
      '<label class="jmat-btn jmat-file">📁 파일에서 복원<input type="file" id="jmatFile" accept=".json,application/json"></label>' +
      '<button type="button" class="jmat-btn dark" data-jmat-bak="im">📥 위 내용으로 복원</button>' +
      '</div></div>';
  }
  function viewGuest() {
    return '<p class="jmat-hint" style="margin:0 0 10px">지금 <b>손님 화면 모드</b>가 켜져 있습니다. 카드의 ⭐·❓·✅·📝 표시와 내 상담 메모가 모두 숨겨져 손님께 그대로 보여 줄 수 있습니다.</p>' +
      '<div class="jmat-row"><button type="button" class="jmat-btn dark" data-jmat-act="guestoff">👁 손님 화면 모드 끄기</button></div>' +
      '<p class="jmat-note">끄면 내 표시와 메모가 다시 보입니다. 저장된 내용은 사라지지 않습니다.</p>';
  }
  function bindQ() {
    var inp = document.getElementById("jmatQ");
    if (!inp) return;
    inp.addEventListener("input", function () {
      q = String(inp.value || "").trim().toLowerCase();
      var hint = document.getElementById("jmatHint");
      if (hint) hint.innerHTML = '내가 적은 상담 메모까지 한 번에 찾습니다. <b>' +
        (q ? '“' + esc(q) + '” ' + searchCount() + '건' : '검색어를 넣으면 바로 걸립니다') + '</b>';
      var res = document.getElementById("jmatRes");
      if (res) res.innerHTML = resHtml();
      refresh({ load: true, cap: 4 });
    });
  }
  function bindFile() {
    var f = document.getElementById("jmatFile");
    if (!f) return;
    f.addEventListener("change", function () {
      var file = f.files && f.files[0];
      if (!file) return;
      try {
        var rd = new FileReader();
        rd.onload = function () {
          var n = importJson(String(rd.result || ""));
          if (n) { renderSheet(); refresh({ load: false }); }
        };
        rd.readAsText(file);
      } catch (e) { toast("파일을 읽지 못했습니다."); }
    });
  }
  function importJson(text) {
    var o = null;
    try { o = JSON.parse(text); } catch (e) { toast("JSON 형식이 아닙니다."); return 0; }
    var items = (o && o.items && typeof o.items === "object") ? o.items : (o && typeof o === "object" ? o : null);
    if (!items) { toast("복원할 메모를 찾지 못했습니다."); return 0; }
    var n = 0;
    Object.keys(items).forEach(function (k) {
      var v = items[k];
      if (!v || typeof v !== "object") return;
      var m = MARKS[k] || {};
      if (v.s) m.s = 1;
      if (v.q) m.q = 1;
      if (v.d) m.d = 1;
      if (typeof v.m === "string" && v.m.trim()) m.m = v.m.trim();
      if (v.at) m.at = String(v.at);
      if (m.s || m.q || m.d || m.m) { MARKS[k] = m; n++; }
    });
    if (n) { saveMarks(); toast("메모 " + n + "건을 복원했습니다."); }
    else toast("복원할 내용이 없습니다.");
    return n;
  }

  /* ── 동작 ── */
  function setMode(k) {
    S.mode = MODE_BY[k] ? k : "all";
    saveSet();
    closeSheet();
    refresh({ load: true });
    var m = MODE_BY[S.mode];
    toast(m.ico + " " + m.name + " · " + (counts()[m.k] || 0) + "건");
  }
  function toggleSet(k) {
    if (k === "guest" && S.guest) { S.guest = false; }
    else S[k] = !S[k];
    saveSet();
    applyBody();
    refresh({ load: false });
    if (openView === "set") renderSheet();
    if (k === "dark") toast(S.dark ? "🌙 야간 상담 모드 켜짐" : "☀️ 낮 모드로 돌아왔습니다");
    if (k === "guest") toast(S.guest ? "👁 손님 화면 모드 — 내 메모·표시를 숨겼습니다" : "손님 화면 모드를 껐습니다");
    if (k === "top") paintDock();
  }
  function clearSearch() {
    q = "";
    var inp = document.getElementById("qInput");
    if (inp && String(inp.value || "").toLowerCase() === q) { /* 페이지 검색은 그대로 둡니다 */ }
  }
  function doAct(a) {
    if (a === "all") {
      q = "";
      S.mode = "all";
      saveSet();
      closeSheet();
      refresh({ load: false });
      toast("📋 전체 매물 · " + counts().all + "건");
      return;
    }
    if (a === "reshuffle") {
      lsSet(SHK, String((Date.now() % 1000000) + 13));
      S.mode = "shuffle";
      saveSet();
      refresh({ load: false });
      toast("🎲 셔플을 다시 섞었습니다");
      if (openView === "modes") renderSheet();
      return;
    }
    if (a === "qgo") {
      var inp = document.getElementById("jmatQ");
      if (inp) q = String(inp.value || "").trim().toLowerCase();
      refresh({ load: true, cap: 8 });
      var res = document.getElementById("jmatRes");
      if (res) res.innerHTML = resHtml();
      return;
    }
    if (a === "guestoff") { toggleSet("guest"); closeSheet(); return; }
  }
  function toggleFlag(card, f) {
    var it = itemOf(card), k = keyOf(it, card);
    if (f === "m") { openEditor(card); return; }
    var cur = mHas(k, f);
    mSet(k, f, !cur);
    refresh({ load: false });
    var label = f === "s" ? "⭐ 추천" : (f === "q" ? "❓ 확인" : "✅ 완료");
    toast(label + (cur ? " 해제" : " 표시") + " · 이 기기에 저장");
  }
  function openEditor(card) {
    var it = itemOf(card), k = keyOf(it, card);
    var box = card.firstElementChild || card;
    var old = box.querySelector(".jmat-edit");
    if (old && old.parentNode) old.parentNode.removeChild(old);
    var ed = el("div", "jmat-edit");
    ed.innerHTML = '<textarea placeholder="예) 김○○ · 3층 희망 · 2시 통화 · 주차 2대 확인" spellcheck="false"></textarea>' +
      '<div class="row"><button type="button" class="pri" data-jmat-save="1">저장</button>' +
      '<button type="button" data-jmat-del="1">지우기</button>' +
      '<button type="button" data-jmat-cancel="1">닫기</button></div>';
    var mem = box.querySelector(".jmat-memo");
    if (mem && mem.parentNode === box) mem.insertAdjacentElement("afterend", ed);
    else {
      var mk = box.querySelector(".jmat-mark");
      if (mk && mk.parentNode === box) mk.insertAdjacentElement("afterend", ed);
      else box.insertBefore(ed, box.firstChild);
    }
    var ta = ed.querySelector("textarea");
    if (ta) { ta.value = mTxt(k); try { ta.focus(); } catch (e) { } }
    card.setAttribute("data-jmat-editing", "1");
  }
  function closeEditor(node) {
    var ed = node ? node.closest(".jmat-edit") : null;
    if (ed && ed.parentNode) ed.parentNode.removeChild(ed);
    var card = node ? node.closest(".lcard") : null;
    if (card) card.removeAttribute("data-jmat-editing");
  }
  function saveEdit(node) {
    var ed = node.closest(".jmat-edit"), card = node.closest(".lcard");
    if (!ed || !card) return;
    var ta = ed.querySelector("textarea");
    var k = keyOf(itemOf(card), card);
    mMemo(k, ta ? ta.value : "");
    closeEditor(node);
    refresh({ load: false });
    toast(mTxt(k) ? "📝 상담 메모를 저장했습니다" : "메모를 지웠습니다");
  }
  function findCard(k) {
    var cards = document.querySelectorAll("#listingGrid .lcard");
    for (var i = 0; i < cards.length; i++) { if (cards[i].getAttribute("data-jmat-key") === k) return cards[i]; }
    return null;
  }
  function gotoKey(k) {
    var p = poolArr(), it = null;
    for (var i = 0; i < p.length; i++) { if (keyOf(p[i]) === k) { it = p[i]; break; } }
    if (!it) { toast("매물을 찾지 못했습니다."); return; }
    S.mode = "all";
    saveSet();
    q = String(it.title || "").trim().toLowerCase();
    closeSheet();
    refresh({ load: true });
    var card = findCard(k), t = 0;
    while (!card && hasMore() && t < 25) { t++; if (!more()) break; decorateAll(); filterCards(); card = findCard(k); }
    emptyNote(cardList(document.getElementById("listingGrid")).length);
    if (card) {
      try { card.scrollIntoView({ behavior: "smooth", block: "center" }); } catch (e) { }
      card.classList.add("jmat-flash");
      setTimeout(function () { card.classList.remove("jmat-flash"); }, 1800);
      toast("이 매물로 이동했습니다");
    } else {
      toast("이 매물은 지금 목록에 없습니다");
    }
  }
  function backupAct(kind) {
    var ta = document.getElementById("jmatBak");
    var txt = ta ? ta.value : exportJson();
    if (kind === "dl") {
      try {
        var blob = new Blob([txt], { type: "application/json;charset=utf-8" });
        var url = URL.createObjectURL(blob);
        var a = document.createElement("a");
        a.href = url;
        a.download = "jangmi_상담메모_" + stamp().slice(0, 10).replace(/-/g, "") + ".json";
        document.body.appendChild(a);
        a.click();
        setTimeout(function () { document.body.removeChild(a); URL.revokeObjectURL(url); }, 1200);
        toast("📤 메모 파일을 내려받습니다");
      } catch (e) { toast("내려받기를 지원하지 않는 화면입니다"); }
      return;
    }
    if (kind === "cp") {
      var done = false;
      try { if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(txt); done = true; } } catch (e) { done = false; }
      if (!done && ta) {
        try { ta.removeAttribute("readonly"); ta.focus(); ta.select(); done = document.execCommand("copy"); } catch (e2) { done = false; }
      }
      toast(done ? "📋 복사했습니다" : "복사가 막혀 있습니다 — 내려받기를 써 주세요");
      return;
    }
    if (kind === "im") {
      var n = importJson(txt);
      if (n) { renderSheet(); refresh({ load: false }); }
    }
  }

  /* ── 클릭 처리 (캡처 단계: 카드 열기·페이지 기능보다 먼저) ── */
  function onDocClick(e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var chip = t.closest("[data-jmat-f]");
    if (chip) {
      e.preventDefault(); e.stopPropagation();
      var card = chip.closest(".lcard");
      if (card) toggleFlag(card, chip.getAttribute("data-jmat-f"));
      return;
    }
    var save = t.closest("[data-jmat-save]");
    if (save) { e.preventDefault(); e.stopPropagation(); saveEdit(save); return; }
    var del = t.closest("[data-jmat-del]");
    if (del) { e.preventDefault(); e.stopPropagation(); var c1 = del.closest(".lcard"); if (c1) { mMemo(keyOf(itemOf(c1), c1), ""); closeEditor(del); refresh({ load: false }); toast("메모를 지웠습니다"); } return; }
    var cancel = t.closest("[data-jmat-cancel]");
    if (cancel) { e.preventDefault(); e.stopPropagation(); closeEditor(cancel); return; }
    var memo = t.closest("[data-jmat-edit]");
    if (memo) {
      e.preventDefault(); e.stopPropagation();
      var c2 = memo.closest(".lcard");
      if (c2) openEditor(c2);
      return;
    }
    var md = t.closest("[data-jmat-mode]");
    if (md) { e.preventDefault(); e.stopPropagation(); setMode(md.getAttribute("data-jmat-mode")); return; }
    var act = t.closest("[data-jmat-act]");
    if (act) { e.preventDefault(); e.stopPropagation(); doAct(act.getAttribute("data-jmat-act")); return; }
    var sr = t.closest("[data-jmat-set]");
    if (sr) { e.preventDefault(); e.stopPropagation(); toggleSet(sr.getAttribute("data-jmat-set")); return; }
    var bk = t.closest("[data-jmat-bak]");
    if (bk) { e.preventDefault(); e.stopPropagation(); backupAct(bk.getAttribute("data-jmat-bak")); return; }
    var go = t.closest("[data-jmat-go]");
    if (go) { e.preventDefault(); e.stopPropagation(); gotoKey(go.getAttribute("data-jmat-go")); return; }
  }

  /* ── 자동 갱신 (페이지가 카드를 다시 그리면 그 위에 얹는다) ── */
  var obs = null, schedT = 0;
  function schedule() {
    if (schedT) return;
    schedT = setTimeout(function () { schedT = 0; refresh({ load: false }); }, 60);
  }
  function onMut() {
    if (busy) return;
    schedule();
  }
  function observe() {
    var g = document.getElementById("listingGrid");
    if (!g || !window.MutationObserver) return false;
    if (obs) obs.disconnect();
    obs = new MutationObserver(onMut);
    obs.observe(g, { childList: true, subtree: false });
    return true;
  }

  /* ── 시작 ── */
  function init() {
    loadMarks();
    loadSet();
    buildDock();
    buildSheet();
    applyBody();
    paintDock();
    document.addEventListener("click", onDocClick, true);
    var tries = 0;
    (function wait() {
      var g = document.getElementById("listingGrid");
      if (g) {
        observe();
        refresh({ load: true });
        return;
      }
      if (tries++ < 60) setTimeout(wait, 150);
    })();
    try {
      window.addEventListener("storage", function (e) {
        if (e && e.key === MK) { loadMarks(); refresh({ load: false }); if (openView === "modes") renderSheet(); }
      });
    } catch (e) { }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();

  /* 바깥에서 상태를 확인할 수 있게 (검증용 · 개인정보 없음) */
  window.JMAT = {
    version: "2026-12-24",
    mode: function () { return mode(); },
    settings: function () { return JSON.parse(JSON.stringify(S)); },
    marks: function () { return JSON.parse(JSON.stringify(MARKS)); },
    counts: function () { return counts(); },
    refresh: function () { refresh({ load: false }); },
    open: function (v) { openSheet(v || "modes"); },
    close: closeSheet
  };
})();
