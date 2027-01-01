/*!
 * 🏠 중흥앱(/umilynn/) · 소제앱(/soje/) 초단순 첫 화면 + 브리핑북 모달 + 1분 설문 접수 현황 — /assets/usim.js · 2026-12-28
 * ---------------------------------------------------------------------------
 * 1) 초단순 홈 : [📖 전체 분양 안내 · 모든 도구 펼쳐 보기] ↔ 접기 · 타일 클릭 시 기존 상세 섹션 자동 펼침 + 이동
 *    · #reserve 같은 기존 딥링크(주소 뒤 #해시)로 들어와도 상세가 자동으로 펼쳐져 그 위치로 이동한다.
 *    · 첫 화면 맨 아래 상호를 2.5초 안에 5회 연속 탭 → 관리자 PIN (기존과 동일한 숨은 진입)
 * 2) 🎬 브리핑북 모달 : <section id="usim" data-brief-video="..."> 값이 있으면 그 영상(유튜브/MP4)을 재생,
 *    비어 있으면 14쪽 마스터 브리핑북 핵심 요약을 보여 준다. (URL은 HTML의 data-brief-video 한 곳만 교체)
 * 3) 📋 1분 설문 접수 현황 (관리자 PIN 인증 후에만 보이는 관리자 모달 안):
 *    구글 설문 응답 시트에서 복사한 TSV/CSV를 붙여넣으면 1분 설문([1분설문]) 행만 골라 분석 →
 *    같은 연락처·이름 2회 이상 재접수 고객을 맨 위 🔥 배지로 강조 · 오늘/최근 7일/동의 Y 집계.
 *    ※ 붙여넣은 내용은 이 화면 메모리에만 있다. 서버 전송 0 · localStorage 저장 0 · 잠금 시 즉시 삭제.
 *    ※ 공개 HTML/JS 파일에는 응답자 실명·전화번호 등 어떤 설문 데이터도 넣지 않는다.
 */
(function () {
  "use strict";

  function $(id) { return document.getElementById(id); }
  function ready(fn) { if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", fn); else fn(); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  /* ══════════════════════════════════════════════════════════════
     1) 초단순 홈 — 접힘/펼침 · 타일 이동 · 해시 딥링크 · 관리자 5회 탭
     ══════════════════════════════════════════════════════════════ */
  function initSimple() {
    var sec = $("usim");
    if (!sec) return;
    var app = sec.getAttribute("data-app") || "umilynn";
    var more = $("usimMoreBtn");
    var moreTx = more ? more.querySelector(".usim-more-tx") : null;
    var TX_OPEN = "📖 전체 분양 안내 · 모든 도구 펼쳐 보기";
    var TX_CLOSE = "📖 전체 분양 안내 접기";

    function isOpen() { return !document.body.classList.contains("usim-home"); }
    function setOpen(open) {
      document.body.classList.toggle("usim-home", !open);
      if (more) {
        more.setAttribute("aria-expanded", open ? "true" : "false");
        if (moreTx) moreTx.textContent = open ? TX_CLOSE : TX_OPEN;
      }
    }
    function goTo(id) {
      if (!id) return;
      if (!isOpen()) setOpen(true);
      setTimeout(function () {
        var t = document.getElementById(id);
        if (!t) return;
        try { t.scrollIntoView({ behavior: "smooth", block: "start" }); }
        catch (e) { location.hash = id; }
      }, 60);
    }

    if (more) more.addEventListener("click", function () {
      if (isOpen()) {
        setOpen(false);
        try { window.scrollTo({ top: 0, behavior: "smooth" }); } catch (e) { window.scrollTo(0, 0); }
      } else {
        setOpen(true);
      }
    });

    /* 타일 → 기존 상세 섹션 (접혀 있으면 먼저 펼치고 이동) */
    var tiles = sec.querySelectorAll("a[data-usim-target]");
    for (var i = 0; i < tiles.length; i++) {
      tiles[i].addEventListener("click", function (e) {
        var id = this.getAttribute("data-usim-target");
        if (!id) return;
        e.preventDefault();
        try { if (history.replaceState) history.replaceState(null, "", "#" + id); } catch (er) {}
        goTo(id);
      });
    }

    /* 기존 딥링크(/umilynn/#reserve 등)로 들어오면 상세를 자동으로 펼쳐 그 위치로 */
    function openByHash() {
      var h = String(location.hash || "").replace(/^#/, "");
      if (!h || h === "usim") return;
      var t = document.getElementById(h);
      if (!t) return;
      if (t.closest && t.closest(".usim-legacy")) {
        setOpen(true);
        setTimeout(function () { try { t.scrollIntoView({ block: "start" }); } catch (e) {} }, 80);
      }
    }
    window.addEventListener("hashchange", openByHash);
    openByHash();

    /* 첫 화면 맨 아래 상호 5회 연속 탭(2.5초) → 관리자 PIN (기존 푸터 5회 탭과 같은 숨은 진입)
       · 5회를 채운 뒤 탭이 350ms 멈추면 연다 — 6~7회 계속 빠르게 탭해도 방금 열린 PIN 창이
         이어지는 탭의 배경 클릭으로 곧바로 닫히지 않게 한다(2.5초 창·5회 기준은 그대로). */
    var tapEl = $("usimAdmTap");
    if (tapEl) {
      var taps = [], NEED = 5, MS = 2500, settle = null;
      tapEl.addEventListener("click", function () {
        var t = Date.now();
        taps.push(t);
        taps = taps.filter(function (x) { return t - x <= MS; });
        if (taps.length >= NEED) {
          clearTimeout(settle);
          settle = setTimeout(function () {
            taps = []; settle = null;
            var fn = app === "soje" ? window.SOJE_ADMIN_OPEN_PIN : window.UMI_ADMIN_OPEN_PIN;
            if (typeof fn === "function") { try { fn(); } catch (e) {} }
          }, 350);
        }
      });
    }
  }

  /* ══════════════════════════════════════════════════════════════
     2) 🎬 브리핑북 영상·핵심 요약 모달
     ══════════════════════════════════════════════════════════════ */
  function initBrief() {
    var sec = $("usim"), ov = $("usimBriefOv"), btn = $("usimBriefBtn");
    if (!ov) return;
    var url = sec ? String(sec.getAttribute("data-brief-video") || "").trim() : "";
    var vbox = $("usimBriefVideo");

    function buildVideo() {
      if (!url || !vbox || vbox.getAttribute("data-built") === "1") return;
      vbox.setAttribute("data-built", "1");
      var yt = url.match(/(?:youtube\.com\/(?:watch\?[^#]*v=|shorts\/|embed\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/);
      if (yt) {
        var f = document.createElement("iframe");
        f.setAttribute("data-src", "https://www.youtube.com/embed/" + yt[1] + "?autoplay=1&rel=0&playsinline=1");
        f.title = "여수 소제지구 우미린 마스터 브리핑북 영상";
        f.setAttribute("allow", "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share");
        f.setAttribute("allowfullscreen", "");
        vbox.appendChild(f);
        vbox.hidden = false;
      } else if (/\.(mp4|webm|m4v)(\?|#|$)/i.test(url) || url.indexOf("/downloads/") >= 0) {
        var v = document.createElement("video");
        v.controls = true; v.preload = "metadata"; v.setAttribute("playsinline", "");
        v.src = url;
        vbox.classList.add("mp4");
        vbox.appendChild(v);
        vbox.hidden = false;
      }
    }
    function open() {
      buildVideo();
      ov.hidden = false;
      document.body.style.overflow = "hidden";
      var ifr = vbox ? vbox.querySelector("iframe") : null;
      if (ifr) { try { ifr.src = ifr.getAttribute("data-src") || ifr.src; } catch (e) {} }
      var v = vbox ? vbox.querySelector("video") : null;
      if (v) { try { v.play(); } catch (e) {} }
      var x = $("usimBriefClose");
      if (x) setTimeout(function () { try { x.focus({ preventScroll: true }); } catch (e) {} }, 30);
    }
    function close() {
      ov.hidden = true;
      if (document.body.classList.contains("usim-home")) document.body.style.overflow = "";
      else document.body.style.overflow = "";
      var ifr = vbox ? vbox.querySelector("iframe") : null;
      if (ifr) { try { ifr.src = "about:blank"; } catch (e) {} }
      var v = vbox ? vbox.querySelector("video") : null;
      if (v) { try { v.pause(); } catch (e) {} }
    }
    if (btn) btn.addEventListener("click", open);
    var x = $("usimBriefClose");
    if (x) x.addEventListener("click", close);
    ov.addEventListener("click", function (e) { if (e.target === ov) close(); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !ov.hidden) close();
    });
  }

  /* ══════════════════════════════════════════════════════════════
     3) 📋 1분 설문 접수 현황 (관리자 모달 전용 · 붙여넣기 분석)
     ══════════════════════════════════════════════════════════════ */
  var SURVEY = { s: null, prefix: "", filter: "all", subs: [], others: 0, groups: [], parsed: false, saved: false };

  function digits(s) { return String(s == null ? "" : s).replace(/\D/g, ""); }
  function normPhone(s) {
    var d = digits(s);
    if (d.length === 12 && d.indexOf("82") === 0) d = "0" + d.slice(2);
    if (d.length === 10 && d.charAt(0) === "1") d = "0" + d;
    return d;
  }
  function pad2(n) { return n < 10 ? "0" + n : "" + n; }
  function kstYmd(d) {
    var k = new Date(d.getTime() + 9 * 3600 * 1000);
    return k.getUTCFullYear() + "-" + pad2(k.getUTCMonth() + 1) + "-" + pad2(k.getUTCDate());
  }
  function fmtDt(d) {
    var k = new Date(d.getTime() + 9 * 3600 * 1000);
    return pad2(k.getUTCMonth() + 1) + "-" + pad2(k.getUTCDate()) + " " + pad2(k.getUTCHours()) + ":" + pad2(k.getUTCMinutes());
  }
  function parseTs(s) {
    s = String(s || "").trim();
    var m = s.match(/(\d{4})\s*[.\-\/]\s*(\d{1,2})\s*[.\-\/]\s*(\d{1,2})\.?/);
    if (!m) return null;
    var y = +m[1], mo = +m[2], d = +m[3], hh = 0, mm = 0, ss = 0;
    var t = s.match(/(오전|오후)\s*(\d{1,2}):(\d{2})(?::(\d{2}))?/);
    if (t) {
      hh = +t[2];
      if (t[1] === "오후" && hh < 12) hh += 12;
      if (t[1] === "오전" && hh === 12) hh = 0;
      mm = +t[3]; ss = t[4] ? +t[4] : 0;
    } else {
      var t2 = s.match(/(\d{1,2}):(\d{2})(?::(\d{2}))?/);
      if (t2) { hh = +t2[1]; mm = +t2[2]; ss = t2[3] ? +t2[3] : 0; }
    }
    var dt = new Date(y, mo - 1, d, hh, mm, ss);
    return isNaN(dt.getTime()) ? null : dt;
  }
  function splitDelimited(text) {
    text = String(text || "").replace(/^\uFEFF/, "");
    var firstLine = text.split(/\r?\n/).filter(function (l) { return l.trim(); })[0] || "";
    var delim = firstLine.indexOf("\t") >= 0 ? "\t" : ",";
    var rows = [], row = [], cur = "", q = false, i, ch;
    for (i = 0; i < text.length; i++) {
      ch = text[i];
      if (q) {
        if (ch === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; }
        else cur += ch;
      } else if (ch === '"' && cur === "") { q = true; }
      else if (ch === delim) { row.push(cur); cur = ""; }
      else if (ch === "\n") { row.push(cur); cur = ""; rows.push(row); row = []; }
      else if (ch === "\r") { /* skip */ }
      else cur += ch;
    }
    if (cur !== "" || row.length) { row.push(cur); rows.push(row); }
    return rows;
  }
  var PHONE_RE = /(0\d{1,2})[\s.\-]?(\d{3,4})[\s.\-]?(\d{4})/;

  function parseRows(text) {
    var rows = splitDelimited(text);
    var subs = [], others = 0, skipped = 0;
    for (var r = 0; r < rows.length; r++) {
      var cells = rows[r].map(function (c) { return String(c == null ? "" : c).trim(); });
      if (!cells.length || cells.every(function (c) { return !c; })) continue;
      var joined = cells.join(" ");
      if (/(타임스탬프|시간\s*스탬프)/.test(joined) && /(성함|연락처)/.test(joined)) continue; /* 헤더 줄 */
      var ts = null, tsIdx = -1, phone = "", phoneIdx = -1, memo = "", visit = "", agree = "", name = "";
      for (var c = 0; c < cells.length; c++) {
        var v = cells[c];
        if (!v) continue;
        if (!ts && /^\d{4}\s*[.\-\/]\s*\d{1,2}\s*[.\-\/]\s*\d{1,2}/.test(v)) { ts = parseTs(v); tsIdx = c; }
        if (!phone) { var pm = v.match(PHONE_RE); if (pm && (!ts || v !== cells[tsIdx])) { phone = v; phoneIdx = c; } }
      }
      if (phoneIdx > 0) {
        var cand = cells[phoneIdx - 1] || "";
        if (cand && !PHONE_RE.test(cand) && !/^\d{4}\s*[.\-\/]/.test(cand) && !/동의|타임스탬프/.test(cand)) name = cand;
      }
      var isSurvey = false;
      for (var k = 0; k < cells.length; k++) {
        var v2 = cells[k];
        if (v2.indexOf("[1분설문]") >= 0) {
          isSurvey = true;
          if (/접수번호|평형\s*:|시기\s*:/.test(v2)) { if (v2.length > memo.length) memo = v2; }
          else if (!visit) visit = v2.replace(/^\s*\[1분설문\]\s*/, "").trim();
        }
      }
      if (!isSurvey) {
        if (phone || name) others++;
        continue;
      }
      if (!name && !phone) { skipped++; continue; }
      for (var a = cells.length - 1; a >= 0; a--) {
        if (/^(동의합니다|동의|Y|N|예|아니오)$/i.test(cells[a])) { agree = cells[a]; break; }
      }
      function grab(label) {
        var mm2 = memo.match(new RegExp(label + "\\s*:\\s*([^|]+)"));
        return mm2 ? mm2[1].trim() : "";
      }
      var mAgree = memo.match(/마케팅\s*동의\s*:\s*([YN])/i);
      var refM = memo.match(/접수번호\s*([A-Za-z0-9\-]+)/);
      var sr = {
        ts: ts, tsTxt: ts ? fmtDt(ts) : (tsIdx >= 0 ? cells[tsIdx] : ""),
        name: name || "(이름 없음)", phone: phone,
        pd: normPhone(phone),
        ref: refM ? refM[1] : "",
        unit: grab("평형"), when: grab("시기"), wants: grab("궁금"),
        visit: grab("방문") || visit || "",
        agreeY: mAgree ? mAgree[1].toUpperCase() === "Y" : /동의합니다/.test(agree),
        agreeRaw: agree,
        src: grab("유입채널") || grab("유입")
      };
      subs.push(sr);
    }
    return { subs: subs, others: others, skipped: skipped };
  }

  function groupSubs(subs) {
    var map = {}, list = [];
    subs.forEach(function (s) {
      var key = s.pd ? ("p:" + s.pd) : ("n:" + s.name);
      if (!map[key]) { map[key] = { key: key, name: s.name, phone: s.phone, pd: s.pd, subs: [] }; list.push(map[key]); }
      map[key].subs.push(s);
      if (!map[key].phone && s.phone) map[key].phone = s.phone;
    });
    var nameCount = {};
    subs.forEach(function (s) { if (s.name && s.name !== "(이름 없음)") nameCount[s.name] = (nameCount[s.name] || 0) + 1; });
    list.forEach(function (g) {
      g.subs.sort(function (a, b) { return (b.ts ? b.ts.getTime() : 0) - (a.ts ? a.ts.getTime() : 0); });
      g.count = g.subs.length;
      g.nameDup = g.count < 2 && !!(g.name && nameCount[g.name] >= 2);
      g.again = g.count >= 2 || g.nameDup;
      g.lastTs = g.subs[0].ts ? g.subs[0].ts.getTime() : 0;
      g.firstTs = g.subs[g.subs.length - 1].ts ? g.subs[g.subs.length - 1].ts.getTime() : 0;
      g.agreeY = g.subs.some(function (s) { return s.agreeY; });
      g.visit = g.subs[0].visit || "";
    });
    list.sort(function (a, b) {
      if (a.again !== b.again) return a.again ? -1 : 1;
      if (a.again && b.again && a.count !== b.count) return b.count - a.count;
      return b.lastTs - a.lastTs;
    });
    return list;
  }

  function svEl(id) { return document.getElementById(SURVEY.prefix + id); }
  function svMsg(t, err) {
    var el = svEl("SvMsg"); if (!el) return;
    el.textContent = t || "";
    el.className = "obk-msg" + (err ? " err" : "");
  }

  function svRender() {
    var sumEl = svEl("SvSum"), listEl = svEl("SvList"), chips = svEl("SvChips"), copyBtn = svEl("SvCopy");
    if (!listEl || !sumEl) return;
    var subs = SURVEY.subs, groups = SURVEY.groups;
    if (!SURVEY.parsed) {
      sumEl.innerHTML = "";
      listEl.innerHTML = '<p class="usvs-empty">아직 표시할 설문이 없습니다.<br>관리자 PIN 인증 직후 <b>저장된 실제 접수(암호문)</b>가 자동으로 복호화되어 여기에 표시됩니다. 또는 구글 설문 응답 시트에서 응답 범위를 복사해 위 칸에 붙여넣고 [🔎 분석]을 눌러 주세요.</p>';
      if (chips) chips.hidden = true;
      if (copyBtn) copyBtn.disabled = true;
      return;
    }
    var now = new Date();
    var today = kstYmd(now);
    var weekAgo = now.getTime() - 7 * 86400000;
    var total = subs.length;
    var subjects = groups.length;
    var againCnt = groups.filter(function (g) { return g.again; }).length;
    var todayCnt = subs.filter(function (s) { return s.ts && kstYmd(s.ts) === today; }).length;
    var weekCnt = subs.filter(function (s) { return s.ts && s.ts.getTime() >= weekAgo; }).length;
    var agreeCnt = subs.filter(function (s) { return s.agreeY; }).length;

    sumEl.innerHTML = (SURVEY.saved ? "<b>🔐 실제 접수(암호문 복호화)</b> · " : "") + "📋 1분 설문 <b>" + total + "건</b> · 응답자 <b>" + subjects + "명</b>"
      + " · <span class=\"hot\">🔥 재접수 " + againCnt + "명</span>"
      + " · 오늘 <b>" + todayCnt + "건</b> · 최근 7일 <b>" + weekCnt + "건</b>"
      + " · 마케팅 동의 <b>Y " + agreeCnt + "건</b>"
      + (SURVEY.others ? " <span style=\"opacity:.8\">(시트의 다른 접수 " + SURVEY.others + "건 제외)</span>" : "");
    if (chips) chips.hidden = false;
    if (copyBtn) copyBtn.disabled = false;

    var flt = SURVEY.filter;
    var cs = chips ? chips.querySelectorAll("button") : [];
    for (var c = 0; c < cs.length; c++) cs[c].classList.toggle("on", cs[c].getAttribute("data-usvs-filter") === flt);

    var show = groups.filter(function (g) {
      if (flt === "again") return g.again;
      if (flt === "agree") return g.agreeY;
      return true;
    });
    if (!show.length) {
      listEl.innerHTML = '<p class="usvs-empty">' + (flt === "again" ? "재접수 고객은 아직 없습니다." : flt === "agree" ? "마케팅 동의 Y 고객은 아직 없습니다." : "조건에 맞는 접수가 없습니다.") + "</p>";
      return;
    }
    var html = "";
    show.forEach(function (g) {
      var cls = "usvs-group" + (g.again ? " again" : "");
      html += '<div class="' + cls + '">';
      html += '<div class="usvs-gtop">';
      if (g.again) {
        html += '<span class="usvs-fire cnt">🔥 ' + (g.count >= 2 ? "재접수 ×" + g.count : "이름 중복 " + g.count + "회") + " · 상담 가능성↑</span>";
      }
      html += '<span class="usvs-name">' + esc(g.name) + "</span>";
      if (g.phone) {
        var tel = digits(g.phone);
        html += '<a class="usvs-phone" href="tel:' + esc(tel) + '">' + esc(g.phone) + "</a>";
      }
      html += '<span class="usvs-ct ' + (g.agreeY ? "y" : "n") + '">' + (g.agreeY ? "마케팅 동의 Y" : "마케팅 N") + "</span>";
      html += "</div>";
      if (g.again && g.count >= 2) {
        html += '<div class="usvs-kv" style="margin-top:4px">' + g.count + "회 접수 · 최초 " + (g.subs[g.subs.length - 1].tsTxt || "-") + " → 최근 <b>" + (g.subs[0].tsTxt || "-") + "</b></div>";
      }
      g.subs.forEach(function (s, idx) {
        html += '<div class="usvs-sub">';
        html += '<div class="when">' + (g.subs.length > 1 ? (idx === 0 ? "<b>최근</b> " : "이전 ") : "") + (s.tsTxt || "-") + (s.ref ? " · 접수번호 " + esc(s.ref) : "") + "</div>";
        html += '<div class="usvs-kv">';
        if (s.unit) html += "<span>평형 <b>" + esc(s.unit) + "</b></span>";
        if (s.when) html += "<span>시기 <b>" + esc(s.when) + "</b></span>";
        if (s.visit) html += "<span>방문 <b>" + esc(s.visit) + "</b></span>";
        html += '<span class="' + (s.agreeY ? "hot" : "") + '">마케팅 <b>' + (s.agreeY ? "Y" : "N") + "</b></span>";
        if (s.src) html += "<span>유입 <b>" + esc(s.src) + "</b></span>";
        html += "</div>";
        if (s.wants) html += '<div class="usvs-kv">궁금: ' + esc(s.wants) + "</div>";
        if (!s.agreeY) html += '<div class="usvs-warn" role="note">⚠️ 마케팅 동의 N — 요청 자료·설문 결과 안내 전용 (분양 권유·홍보 연락 금지)</div>';
        html += "</div>";
      });
      html += "</div>";
    });
    listEl.innerHTML = html;
  }

  function svAnalyze(text, fromClipboard) {
    text = String(text == null ? "" : text);
    if (!text.trim()) { svMsg("붙여넣은 내용이 비어 있습니다. 구글 시트에서 응답 범위를 복사해 주세요.", true); return false; }
    var res = parseRows(text);
    SURVEY.subs = res.subs;
    SURVEY.others = res.others;
    SURVEY.groups = groupSubs(res.subs);
    SURVEY.parsed = true;
    SURVEY.saved = false;
    SURVEY.filter = "all";
    svRender();
    if (!res.subs.length) {
      svMsg("⚠️ [1분설문] 행을 찾지 못했습니다. (다른 접수 " + res.others + "건" + (res.skipped ? " · 판별 불가 " + res.skipped + "건" : "") + ") — 1분 설문 응답 행의 관심사항 칸에 [1분설문] 문구가 들어 있어야 합니다.", true);
      return false;
    }
    var again = SURVEY.groups.filter(function (g) { return g.again; }).length;
    svMsg((fromClipboard ? "📋 클립보드에서 붙여넣어 분석했습니다. " : "✅ 분석 완료 — ") + "1분 설문 " + res.subs.length + "건 · 응답자 " + SURVEY.groups.length + "명 · 🔥 재접수 " + again + "명" + (res.others ? " (다른 접수 " + res.others + "건 제외)" : ""));
    return true;
  }

  /* 🔐 저장된 실제 접수(암호문 복호화본 · UMISVS 가 PIN 인증 직후 호출) — 입력칸은 건드리지 않는다 */
  function svShowSaved(text) {
    text = String(text == null ? "" : text);
    if (!text.trim()) return false;
    var res = parseRows(text);
    if (!res.subs.length) return false;
    SURVEY.subs = res.subs;
    SURVEY.others = res.others;
    SURVEY.groups = groupSubs(res.subs);
    SURVEY.parsed = true;
    SURVEY.saved = true;
    SURVEY.filter = "all";
    svRender();
    var again = SURVEY.groups.filter(function (g) { return g.again; }).length;
    svMsg("🔐 저장된 실제 설문 접수 " + res.subs.length + "건 · 응답자 " + SURVEY.groups.length + "명 · 🔥 재접수 " + again + "명 — 시트 응답을 암호문에서 복호화해 바로 표시했습니다. (관리자 잠금 시 즉시 삭제)", false);
    return true;
  }

  function svCopyText() {
    if (!SURVEY.parsed || !SURVEY.subs.length) return "";
    var now = new Date();
    var k = new Date(now.getTime() + 9 * 3600 * 1000);
    var stamp = k.getUTCFullYear() + "-" + pad2(k.getUTCMonth() + 1) + "-" + pad2(k.getUTCDate()) + " " + pad2(k.getUTCHours()) + ":" + pad2(k.getUTCMinutes());
    var again = SURVEY.groups.filter(function (g) { return g.again; });
    var normal = SURVEY.groups.filter(function (g) { return !g.again; });
    var out = [];
    out.push("[1분 설문 접수 현황 · " + stamp + " KST]");
    out.push("총 " + SURVEY.subs.length + "건 · 응답자 " + SURVEY.groups.length + "명 · 🔥 재접수 " + again.length + "명 · 마케팅 동의 Y " + SURVEY.subs.filter(function (s) { return s.agreeY; }).length + "건");
    function line(g, no) {
      var s = g.subs[0];
      var t = (no ? no + ". " : "") + g.name + (g.phone ? " " + g.phone : "") + (g.count >= 2 ? " — " + g.count + "회 (최초 " + (g.subs[g.subs.length - 1].tsTxt || "-") + " → 최근 " + (s.tsTxt || "-") + ")" : " — " + (s.tsTxt || "-"));
      var t2 = "   평형 " + (s.unit || "-") + " · 시기 " + (s.when || "-") + " · 방문 " + (s.visit || "-") + " · 마케팅 " + (s.agreeY ? "Y" : "N") + (s.wants ? " · 궁금: " + s.wants : "");
      return t + "\n" + t2;
    }
    if (again.length) {
      out.push("");
      out.push("🔥 재접수 고객 (" + again.length + "명) — 먼저 연락");
      again.forEach(function (g, i) { out.push(line(g, i + 1)); });
    }
    if (normal.length) {
      out.push("");
      out.push("그 외 접수 (" + normal.length + "명)");
      normal.forEach(function (g, i) { out.push(line(g, i + 1)); });
    }
    return out.join("\n");
  }

  function copyToClipboard(txt) {
    function legacy() {
      try {
        var ta = document.createElement("textarea");
        ta.value = txt; ta.setAttribute("readonly", "");
        ta.style.position = "fixed"; ta.style.top = "-1000px"; ta.style.opacity = "0";
        document.body.appendChild(ta); ta.focus(); ta.select();
        var ok = false; try { ok = document.execCommand("copy"); } catch (e) {}
        ta.remove(); return ok;
      } catch (e) { return false; }
    }
    return new Promise(function (resolve) {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt).then(function () { resolve(true); }, function () { resolve(legacy()); });
      } else resolve(legacy());
    });
  }

  var DEMO_TSV = [
    "타임스탬프\t성함\t연락처 (휴대폰 번호)\t방문 희망일 및 시간대\t관심 타입 및 문의사항\t개인정보 수집·이용 동의",
    "2026. 12. 24 오후 2:10:05\t홍길동(예시)\t010-0000-0001\t[1분설문] 이번 주 가능\t[1분설문] 접수번호 SV-20261224-1410-001 | 평형:84㎡ | 시기:6개월 이내 | 궁금:계약금·실입주금, 중도금 무이자 | 방문:이번 주 가능 | 마케팅동의:Y | 유입채널:daangn(당근)\t동의합니다",
    "2026. 12. 25 오전 9:30:00\t김테스트(예시)\t010-0000-0002\t[1분설문] 주말 상담\t[1분설문] 접수번호 SV-20261225-0930-002 | 평형:109㎡ | 시기:1년 이내 | 궁금:분양가·평당가 | 방문:주말 상담 | 마케팅동의:N | 유입채널:direct(직접)\t동의합니다",
    "2026. 12. 26 오후 7:45:12\t홍길동(예시)\t010-0000-0001\t[1분설문] 우선 자료만 받기\t[1분설문] 접수번호 SV-20261226-1945-003 | 평형:84㎡ | 시기:6개월 이내 | 궁금:학군·출퇴근 | 방문:우선 자료만 받기 | 마케팅동의:Y | 유입채널:band(밴드)\t동의합니다",
    "2026. 12. 27 오전 11:02:30\t박예시\t010-0000-0003\t[방문예약] 12/28 토요일 오전\t우미린 모델하우스 방문 희망합니다.\t동의합니다"
  ].join("\n");

  function svPurge() {
    SURVEY.subs = []; SURVEY.groups = []; SURVEY.others = 0; SURVEY.parsed = false; SURVEY.saved = false; SURVEY.filter = "all";
    var ta = svEl("SvTa"); if (ta) ta.value = "";
    svMsg("");
    svRender();
  }

  function initSurveyAdmin() {
    var card = document.querySelector("section[data-usvs]");
    if (!card) return;
    SURVEY.prefix = card.getAttribute("data-usvs") || "umi";
    SURVEY.s = card;
    var ta = svEl("SvTa"), run = svEl("SvRun"), paste = svEl("SvPaste"), clear = svEl("SvClear"),
      demo = svEl("SvDemo"), chips = svEl("SvChips"), copyBtn = svEl("SvCopy");

    if (run) run.addEventListener("click", function () { svAnalyze(ta ? ta.value : "", false); });
    if (ta) ta.addEventListener("keydown", function (e) {
      if ((e.ctrlKey || e.metaKey) && e.key === "Enter") { e.preventDefault(); svAnalyze(ta.value, false); }
    });
    if (paste) paste.addEventListener("click", function () {
      if (navigator.clipboard && navigator.clipboard.readText) {
        navigator.clipboard.readText().then(function (txt) {
          if (ta) ta.value = txt || "";
          svAnalyze(txt || "", true);
        }, function () {
          svMsg("클립보드 읽기가 허용되지 않았습니다. 시트에서 복사한 뒤 입력칸을 길게 눌러 붙여넣고 [🔎 분석]을 눌러 주세요.", true);
          if (ta) ta.focus();
        });
      } else {
        svMsg("이 브라우저는 클립보드 읽기를 지원하지 않습니다. 입력칸에 직접 붙여넣고 [🔎 분석]을 눌러 주세요.", true);
        if (ta) ta.focus();
      }
    });
    if (clear) clear.addEventListener("click", function () { svPurge(); svMsg("지웠습니다. 붙여넣은 내용과 분석 결과가 메모리에서 사라졌습니다."); });
    if (demo) demo.addEventListener("click", function () {
      if (ta) ta.value = DEMO_TSV;
      svAnalyze(DEMO_TSV, false);
      svMsg("🧪 예시(가짜) 데이터로 분석했습니다 — 🔥 재접수 배지와 필터가 이렇게 보입니다. 실제 데이터는 시트에서 복사해 붙여넣으세요.", false);
    });
    if (chips) chips.addEventListener("click", function (e) {
      var b = e.target && e.target.closest ? e.target.closest("button[data-usvs-filter]") : null;
      if (!b) return;
      SURVEY.filter = b.getAttribute("data-usvs-filter") || "all";
      svRender();
    });
    if (copyBtn) copyBtn.addEventListener("click", function () {
      var txt = svCopyText();
      if (!txt) { svMsg("복사할 분석 결과가 없습니다. 먼저 붙여넣고 [🔎 분석]을 눌러 주세요.", true); return; }
      copyToClipboard(txt).then(function (ok) {
        svMsg(ok ? "📋 요약을 복사했습니다 (🔥 재접수 고객 먼저). 문자·카톡에 바로 붙여넣으세요." : "복사가 막혀 있습니다. 입력칸에서 Ctrl+C로 복사해 주세요.", !ok);
      });
    });

    svRender();
  }

  window.USIM_SURVEY = { purge: svPurge, showSaved: svShowSaved,
    notice: function (t, err) { svMsg(t, err); } };

  ready(function () {
    initSimple();
    initBrief();
    initSurveyAdmin();
  });
})();
