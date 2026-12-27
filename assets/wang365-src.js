/*!
 * 📊 wang365 유입 채널 자동 추적 (WANG365_SRC) — /assets/wang365-src.js · 2026-12-26 · 2026-12-27 채널 확장
 * ---------------------------------------------------------------------------
 * · 주소의 ?src=daangn|yt|band|kakao|tt|ev14|pk|qr|blog|direct (또는 ?utm_source=) 를 감지해
 *   · 별칭 → 채널 : dg·danggeun → daangn · tiktok → tt · bd → band · pickle → pk · ev-14 → ev14
 *   · ev14 = 2주 무료 이벤트(2026-12-28~2027-01-10) · tt = 틱톡 · pk = 피클 비서
 *   sessionStorage `wang365.src.s.v1` (이번 탭 세션) + localStorage `wang365.src.v1` (이 기기 · 30일 유효)에 기록
 * · localStorage 구조 : { v:1, days:30, first:{src,at}, last:{src,at}, counts:{채널:횟수}, updated:시각 }
 *   - first = 최초 유입 (30일 동안 첫 값 유지) · last = 최근 유입
 *   - counts = 채널별 접속 수 — ?src= / ?utm_source= 링크로 들어온 페이지 진입마다 그 채널 +1
 *   - updated 로부터 30일이 지나면 만료 → 다음 ?src= 접속 때 새로 시작
 * · 순수 클라이언트 JS · 외부 분석 스크립트(GA4 등) 없음 · 외부 서버 전송 0건 · 쿠키 0
 *   (설문 제출 등 기존 폼이 이미 보내는 요청에 값이 함께 실릴 때만 서버로 전달됩니다)
 * · 사용법 : <script src="/assets/wang365-src.js?v=20261227"></script>  → window.WANG365_SRC
 *   · state() 현재 기기 기록 · current() 지금 유입 채널 · groups()/line() 요약 · link(채널) 홍보 링크 · reset() 초기화
 *   · mount(카드요소, {base}) → 관리자 모달 안 카드 페인트 + 복사/초기화 버튼 연결
 *   · 관리자 카드 마크업은 각 앱이 그린다 (관리자 모달 안 · 일반 방문자 화면 미노출)
 */
(function(){
  "use strict";
  if (window.WANG365_SRC && window.WANG365_SRC.__v === 1) return;   /* 두 번 불러와도 두 번 세지 않음 */
  var KEY = "wang365.src.v1";
  var SKEY = "wang365.src.s.v1";
  var DAYS = 30;
  var TTL = DAYS * 24 * 60 * 60 * 1000;
  var CH = [
    { id: "daangn", label: "당근",   ico: "🥕" },
    { id: "yt",     label: "유튜브", ico: "▶️" },
    { id: "band",   label: "밴드",   ico: "🟢" },
    { id: "kakao",  label: "카톡",   ico: "💬" },
    { id: "qr",     label: "QR",     ico: "📱" },
    { id: "blog",   label: "블로그", ico: "📝" },
    { id: "direct", label: "직접",   ico: "🔗" },
    { id: "tt",     label: "틱톡",   ico: "🎵" },
    { id: "ev14",   label: "2주 무료 이벤트", ico: "🎁" },
    { id: "pk",     label: "피클 비서", ico: "🥒" },
    { id: "etc",    label: "기타",   ico: "🔗" }
  ];
  var GROUP_IDS = ["daangn", "yt", "band", "kakao", "tt", "ev14", "pk"];
  var CHID = {};
  for (var ci = 0; ci < CH.length; ci++) CHID[CH[ci].id] = CH[ci];

  function has(o, k){ return Object.prototype.hasOwnProperty.call(o, k); }
  function nowMs(){ return (new Date()).getTime(); }
  function pad(n){ return n < 10 ? "0" + n : "" + n; }
  function num(x){ x = Number(x); return (isFinite(x) && x > 0) ? Math.floor(x) : 0; }

  /* ── 채널 이름 정규화 : ?src= · ?utm_source= 값 → daangn | yt | band | kakao | tt | ev14 | pk | qr | blog | direct | etc ── */
  function norm(v){
    var s = String(v == null ? "" : v).trim().toLowerCase();
    if (!s) return "";
    if (s === "dg" || /daangn|danggeun|karrot|carrot|당근/.test(s)) return "daangn";
    if (s === "tt" || /tiktok|틱톡/.test(s)) return "tt";
    if (s === "yt" || /youtube|youtu\.be|유튜브/.test(s)) return "yt";
    if (s === "bd" || /band|밴드/.test(s)) return "band";
    if (/kakao|카톡|카카오/.test(s)) return "kakao";
    if (s === "pk" || /pickle|피클/.test(s)) return "pk";
    if (/^ev[-_]?14$|^event[-_]?14$|2주\s*무료|무료\s*이벤트|free[-_ ]?event/.test(s)) return "ev14";
    if (s === "qr" || /qrcode|qr[-_ ]?code|큐알/.test(s)) return "qr";
    if (/blog|블로그|^naver/.test(s)) return "blog";
    if (/^(direct|directly|직접)/.test(s)) return "direct";
    return "etc";     /* 목록에 없는 값도 버리지 않고 ‘기타’로 집계 */
  }

  /* ── 이 기기 기록 (localStorage · 30일 유효) ── */
  function fresh(){ return { v: 1, days: DAYS, first: null, last: null, counts: {}, updated: 0 }; }
  function readLS(){
    var o = null;
    try { o = JSON.parse(localStorage.getItem(KEY) || "null"); } catch(e){ o = null; }
    return (o && typeof o === "object") ? o : null;
  }
  function state(){
    var o = readLS();
    if (!o) return fresh();
    var up = Number(o.updated) || 0;
    if (!up || (nowMs() - up) > TTL) return fresh();      /* 30일 지나면 만료 */
    var s = fresh();
    s.updated = up;
    if (o.first && o.first.src){ var f = norm(o.first.src); if (f) s.first = { src: f, at: Number(o.first.at) || up }; }
    if (o.last && o.last.src){ var l = norm(o.last.src); if (l) s.last = { src: l, at: Number(o.last.at) || up }; }
    if (o.counts && typeof o.counts === "object"){
      for (var k in o.counts){
        if (!has(o.counts, k)) continue;
        var id = norm(k), n = Number(o.counts[k]);
        if (id && isFinite(n) && n > 0) s.counts[id] = (s.counts[id] || 0) + Math.floor(n);
      }
    }
    return s;
  }
  function save(s){ try { localStorage.setItem(KEY, JSON.stringify(s)); } catch(e){} }

  /* ── 이번 탭 세션 (sessionStorage) ── */
  function sState(){
    var o = null;
    try { o = JSON.parse(sessionStorage.getItem(SKEY) || "null"); } catch(e){ o = null; }
    if (o && typeof o === "object" && o.src){ var id = norm(o.src); if (id) return { src: id, at: Number(o.at) || 0 }; }
    return null;
  }
  function sSave(id, at){ try { sessionStorage.setItem(SKEY, JSON.stringify({ src: id, at: at || nowMs() })); } catch(e){} }

  function paramSrc(){
    try {
      var q = new URLSearchParams(String(location.search || ""));
      var id = norm(q.get("src"));
      if (!id) id = norm(q.get("utm_source"));
      return id;
    } catch(e){
      try {
        var m = String(location.search || "").match(/[?&](?:src|utm_source)=([^&#]*)/);
        return m ? norm(decodeURIComponent(String(m[1]).replace(/\+/g, " "))) : "";
      } catch(e2){ return ""; }
    }
  }
  function refSrc(){
    try {
      if (!document.referrer) return "";
      var h = (new URL(document.referrer)).hostname.toLowerCase().replace(/^www\./, "");
      var mine = String(location.hostname || "").toLowerCase().replace(/^www\./, "");
      if (!h || h === mine) return "";
      if (/daangn|karrot/.test(h)) return "daangn";
      if (/(^|\.)tiktok\.com$|tiktok/.test(h)) return "tt";
      if (/(^|\.)band\.us$|bandapp/.test(h)) return "band";
      if (/(^|\.)youtube\.com$|(^|\.)youtu\.be$/.test(h)) return "yt";
      if (/(^|\.)kakao\.com$|kakaotalk/.test(h)) return "kakao";
      if (/blog\.naver\.com$|blog\.me$/.test(h)) return "blog";
      return "";
    } catch(e){ return ""; }
  }

  /* ── 페이지 진입 시 1회 : ?src= 감지 → 저장 + 그 채널 +1 ── */
  function capture(){
    var p = paramSrc();
    var now = nowMs();
    if (p){
      var s = state();
      if (!s.first) s.first = { src: p, at: now };
      s.last = { src: p, at: now };
      s.counts[p] = num(s.counts[p]) + 1;
      s.updated = now;
      save(s);
      sSave(p, now);
      return p;
    }
    var ses = sState();
    if (ses) return ses.src;                  /* 이번 탭에서 이미 들어온 채널은 그대로 유지 */
    var st = state();
    if (st.last && st.last.src){ sSave(st.last.src, now); return st.last.src; }
    var r = refSrc();
    if (r){ sSave(r, now); return r; }
    return "direct";
  }

  function current(){
    var ses = sState();
    if (ses) return ses.src;
    var st = state();
    if (st.last && st.last.src) return st.last.src;
    var r = refSrc();
    if (r) return r;
    return "direct";
  }

  function reset(){
    try { localStorage.removeItem(KEY); } catch(e){}
    try { sessionStorage.removeItem(SKEY); } catch(e){}
  }

  /* ── 관리자 카드용 요약 (당근 · 유튜브 · 밴드 · 카톡 · 틱톡 · 2주 무료 이벤트 · 피클 비서 · 기타) ── */
  function groups(st){
    st = st || state();
    var c = st.counts || {}, other = 0, k, out = [], i;
    for (i = 0; i < GROUP_IDS.length; i++){
      var gid = GROUP_IDS[i], gch = CHID[gid];
      out.push({ id: gid, label: gch.label, ico: gch.ico, n: num(c[gid]) });
    }
    for (k in c){ if (has(c, k) && GROUP_IDS.indexOf(k) === -1) other += num(c[k]); }
    out.push({ id: "other", label: "기타", ico: "🔗", n: other });
    return out;
  }
  function line(st){
    var g = groups(st), a = [];
    for (var i = 0; i < g.length; i++) a.push(g[i].ico + " " + g[i].label + " " + g[i].n);
    return a.join(" · ");
  }
  function labelOf(id){
    var c = CHID[id];
    return c ? (c.ico + " " + c.label) : (id || "");
  }
  function koOf(id){
    var c = CHID[id];
    return c ? c.label : "";
  }
  function fmtDate(ms){
    if (!ms) return "";
    var d = new Date(Number(ms));
    if (isNaN(d.getTime())) return "";
    return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  }

  /* ── 홍보 링크 : 지금 이 페이지의 주소 + ?src=채널 ── */
  function pageBase(){
    var p = String(location.pathname || "/").replace(/index\.html?$/i, "");
    if (p.charAt(p.length - 1) !== "/") p += "/";
    return String(location.origin || "") + p;
  }
  function link(id, base){
    var b = String(base || pageBase());
    if (b.charAt(b.length - 1) !== "/") b += "/";
    return b + "?src=" + encodeURIComponent(id);
  }

  /* ── 클립보드 복사 (실패 시 false) ── */
  function copy(text){
    return new Promise(function(resolve){
      function fallback(){
        var ok = false;
        try {
          var ta = document.createElement("textarea");
          ta.value = text;
          ta.setAttribute("readonly", "");
          ta.style.position = "fixed"; ta.style.top = "-1000px"; ta.style.left = "0"; ta.style.opacity = "0";
          document.body.appendChild(ta);
          ta.focus(); ta.select();
          try { if (ta.setSelectionRange) ta.setSelectionRange(0, text.length); } catch(e){}
          ok = !!(document.execCommand && document.execCommand("copy"));
          document.body.removeChild(ta);
        } catch(e){ ok = false; }
        resolve(ok);
      }
      try {
        if (navigator.clipboard && navigator.clipboard.writeText && window.isSecureContext !== false){
          navigator.clipboard.writeText(text).then(function(){ resolve(true); }, fallback);
          return;
        }
      } catch(e){}
      fallback();
    });
  }

  /* ── 관리자 모달 안 카드 페인트 + 버튼 연결 ──
       root 안의 .wsrc-nums · .wsrc-info · .wsrc-msg · [data-wsrc-copy] · [data-wsrc-reset] 를 사용 */
  function mount(root, opts){
    if (!root) return null;
    opts = opts || {};
    var base = opts.base || "";
    var msgEl = root.querySelector(".wsrc-msg");
    var numsEl = root.querySelector(".wsrc-nums");
    var infoEl = root.querySelector(".wsrc-info");
    var cps = root.querySelectorAll("[data-wsrc-copy]");
    for (var j = 0; j < cps.length; j++){
      if (!cps[j].getAttribute("data-wsrc-lbl")) cps[j].setAttribute("data-wsrc-lbl", cps[j].textContent);
    }
    function setMsg(t, err){
      if (!msgEl) return;
      msgEl.textContent = t || "";
      msgEl.className = "wsrc-msg" + (err ? " err" : "");
    }
    function paint(){
      var st = state();
      if (numsEl){
        var g = groups(st), h = "";
        for (var i = 0; i < g.length; i++){
          h += '<span class="wsrc-chip" data-wsrc-chip="' + g[i].id + '"><i>' + g[i].ico + '</i>' + g[i].label + ' <b>' + g[i].n + '</b></span>';
        }
        numsEl.innerHTML = h;
      }
      if (infoEl){
        if (st.first || st.last){
          var f = st.first || st.last, l = st.last || st.first;
          infoEl.textContent = "최초 유입 " + labelOf(f.src) + " " + fmtDate(f.at) + " · 최근 유입 " + labelOf(l.src) + " " + fmtDate(l.at);
        } else {
          infoEl.textContent = "아직 기록 없음 — 아래 채널 링크로 들어온 접속이 이 기기에 자동으로 쌓입니다.";
        }
      }
      return st;
    }
    if (!root.__wsrcMounted){
      root.__wsrcMounted = true;
      root.addEventListener("click", function(e){
        var t = e.target && e.target.closest ? e.target.closest("[data-wsrc-reset],[data-wsrc-copy]") : null;
        if (!t || !root.contains(t)) return;
        if (t.hasAttribute("data-wsrc-reset")){
          if (opts.confirmReset && !window.confirm(opts.confirmReset)) return;
          reset(); paint();
          setMsg("초기화했습니다 — 이 기기의 유입 채널 기록을 지웠습니다.", false);
          return;
        }
        var id = t.getAttribute("data-wsrc-copy");
        if (!CHID[id]) return;
        var url = link(id, base);
        copy(url).then(function(ok){
          var old = t.getAttribute("data-wsrc-lbl") || t.textContent;
          t.classList.toggle("done", !!ok);
          t.textContent = ok ? "✅ 복사됨!" : "☝ 길게 눌러 복사";
          if (!ok) setMsg("자동 복사가 막혔습니다 — " + url, true);
          else setMsg(CHID[id].ico + " " + CHID[id].label + " 링크를 복사했습니다 · " + url, false);
          setTimeout(function(){ t.classList.remove("done"); t.textContent = old; }, 2600);
        });
      });
    }
    paint();
    return { paint: paint, root: root };
  }

  window.WANG365_SRC = {
    __v: 1,
    KEY: KEY, SKEY: SKEY, DAYS: DAYS, CHANNELS: CH,
    norm: norm, normalize: norm,
    capture: capture, current: current, state: state, reset: reset,
    groups: groups, line: line, labelOf: labelOf, koOf: koOf, fmtDate: fmtDate,
    pageBase: pageBase, link: link, copy: copy, mount: mount
  };

  try { capture(); } catch(e){}
})();
