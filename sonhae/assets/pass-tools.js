/* ============================================================================
   손해평가사 합격 캠퍼스 — 🧰 수험생 5대 도구 (2026-12-26 · ?v=shtools1226a)
   ---------------------------------------------------------------------------
   공용 모듈: index.html · cbt.html  (한 쌍: assets/pass-tools.css)
     <link rel="stylesheet" href="assets/pass-tools.css?v=shtools1226a">
     <script src="assets/pass-tools.js?v=shtools1226a" defer></script>

   ① 🌙 다크/야간 모드 + 🔠 글자크기 3단계(기본/크게/아주 크게)
        · localStorage sonhae.tools.prefs.v1 영구 저장 · 첫 화면·CBT 시험·결과 화면 즉시 반영
   ② 🔎 전 문항 키워드 통합 검색 — 지연 로드(공식 기출 900 + 실전 모의고사 1,500 = 2,400문항)
        · 과목 필터(전체/상법/농해법/농학) · 결과에서 문항 즉시 보기(정답·해설)
   ③ ⭐ 별표(북마크) · 모아보기 · 바로 풀기 — localStorage sonhae.tools.marks.v1
   ④ 📊 출제·키워드 모아보기 — 수록 2,400문항에서 실시간 집계(과목별 문항 수·핵심 출제어 Top·단원별 문항 수)
   ⑤ 🔁 유사 문제 추천 2~3문항 — 같은 과목 TF-IDF 코사인 유사도(핵심 용어 겹침)
        · 검색 결과 문항 아래, cbt 오답노트·틀린 문항 아래에 표시 → 원탭으로 바로 복습

   · 기존 cbt.js / cbt2.js / app.js 는 건드리지 않고 DOM 에만 붙습니다(MutationObserver).
   · 문항 원문은 공개 기출(Q-Net·공공누리 제1유형)·자체 제작 모의고사 데이터 그대로이며,
     수치·키워드·유사도는 모두 이 기기에서 원문 데이터로 즉시 계산합니다(추정·허위 0).
   ========================================================================== */
(function () {
  'use strict';
  if (window.SonhaeTools) return;

  var PKEY = 'sonhae.tools.prefs.v1';
  var MKEY = 'sonhae.tools.marks.v1';
  var DATA_VER = '20261226a'; /* cbt.js DATA_VER 와 동일 — 같은 데이터 파일을 캐시에서 재사용 */
  var CIRC = ['①', '②', '③', '④', '⑤', '⑥'];

  var SUBS = [
    { id: 'sangbeop', short: '상법', name: '「상법」 보험편', icon: '⚖️' },
    { id: 'nongbeop', short: '농해법', name: '농어업재해보험법령', icon: '🌾' },
    { id: 'nonghak', short: '농학', name: '농학개론', icon: '🌱' }
  ];
  var SUB = {};
  SUBS.forEach(function (s) { SUB[s.id] = s; });

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function loadJSON(k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function saveJSON(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function fmt(n) { return Number(n || 0).toLocaleString('ko-KR'); }

  var IS_CBT = !!(document.getElementById('screenSetup') && document.getElementById('cbtMain'));
  var IS_HOME = !!(document.getElementById('homeTiles') && document.getElementById('homeView'));

  /* ========================================================================
     0) 토스트
     ======================================================================== */
  var toastTimer = null;
  function toast(msg, ms) {
    var t = document.getElementById('shToast');
    if (!t) {
      t = document.createElement('div');
      t.id = 'shToast'; t.className = 'sh-toast'; t.setAttribute('role', 'status'); t.setAttribute('aria-live', 'polite');
      document.body.appendChild(t);
    }
    t.textContent = msg;
    t.classList.add('on');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('on'); }, ms || 1800);
  }

  /* ========================================================================
     1) 환경 설정 — 다크 · 글자크기 (sonhae.tools.prefs.v1)
     ======================================================================== */
  var PREF = loadJSON(PKEY, {});
  if (!PREF || typeof PREF !== 'object') PREF = {};
  if (typeof PREF.dark !== 'boolean') PREF.dark = false;
  if (['base', 'lg', 'xl'].indexOf(PREF.font) < 0) PREF.font = 'base';
  var FONT_LABEL = { base: '기본', lg: '크게', xl: '아주 크게' };
  var FONT_NEXT = { base: 'lg', lg: 'xl', xl: 'base' };

  function savePref() { saveJSON(PKEY, { v: 1, dark: !!PREF.dark, font: PREF.font }); }

  var THEME_META = document.querySelector('meta[name="theme-color"]');
  var THEME_ORIG = THEME_META ? THEME_META.getAttribute('content') : '';

  function applyPref() {
    var de = document.documentElement;
    de.setAttribute('data-sh-dark', PREF.dark ? '1' : '0');
    de.setAttribute('data-sh-font', PREF.font || 'base');
    if (THEME_META) THEME_META.setAttribute('content', PREF.dark ? '#0A1512' : (THEME_ORIG || '#0f3b2e'));
    paintBarState();
  }
  function setDark(v, silent) {
    PREF.dark = !!v; savePref(); applyPref();
    if (!silent) toast(PREF.dark ? '🌙 다크 모드 — 눈 편한 나이트 테마' : '☀️ 밝은 테마로 돌아왔어요');
  }
  function toggleDark() { setDark(!PREF.dark); }
  function setFont(v, silent) {
    if (['base', 'lg', 'xl'].indexOf(v) < 0) v = 'base';
    PREF.font = v; savePref(); applyPref();
    if (SHEET === 'font') paintSheet();
    if (!silent) toast('🔠 글자 크기 — ' + FONT_LABEL[v] + (v === 'base' ? '' : ' (글씨가 ' + (v === 'lg' ? '1.12배' : '1.26배') + ')'));
  }
  function cycleFont() { setFont(FONT_NEXT[PREF.font] || 'base'); }

  /* ========================================================================
     2) ⭐ 별표(북마크) — sonhae.tools.marks.v1
     ======================================================================== */
  var MRAW = loadJSON(MKEY, {});
  var MARKS = (MRAW && MRAW.items && typeof MRAW.items === 'object' && !Array.isArray(MRAW.items)) ? MRAW.items : {};
  function saveMarks() { saveJSON(MKEY, { v: 1, items: MARKS }); }
  function isMarked(id) { return !!MARKS[id]; }
  function markCount() { return Object.keys(MARKS).length; }
  function toggleMark(id) {
    if (!id) return false;
    if (MARKS[id]) delete MARKS[id]; else MARKS[id] = Date.now();
    saveMarks();
    paintMarkState();
    if (SHEET === 'marks') renderMarksOut();
    if (SHEET === 'search') { /* 결과 목록 별표 아이콘은 paintMarkState 가 갱신 */ }
    return !!MARKS[id];
  }

  function paintMarkState() {
    var n = markCount();
    var cnt = document.getElementById('shBarMarkCnt');
    if (cnt) { cnt.textContent = String(n); cnt.hidden = n <= 0; }
    $$('[data-sh-star]').forEach(function (b) {
      var id = b.getAttribute('data-sh-star');
      var on = isMarked(id);
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      if (b.classList.contains('sh-star-btn')) b.textContent = on ? '★' : '☆';
      else if (b.classList.contains('sh-qv-star')) b.textContent = on ? '★ 별표됨' : '⭐ 별표';
      else if (b.classList.contains('sh-rv-star-chip')) b.textContent = on ? '★ 별표됨' : '⭐ 별표';
    });
    var go = document.getElementById('shQuizGo');
    if (go) go.disabled = markCount() === 0;
  }

  /* ========================================================================
     3) 데이터 — 지연 로드(공식 기출 900 + 실전 모의고사 1,500 = 2,400문항)
     ======================================================================== */
  var DATA = {
    ready: false, loading: null, err: null, Q: [], byId: {}, byOrigin: {}, byStem: {},
    subj: {}, units: [], kwAll: [], kwSub: {}, N: 0, gN: 0, mN: 0, gRounds: 0, mRounds: 0
  };

  var PART = ['에서는', '으로는', '에는', '에도', '에게', '으로', '에서', '까지', '부터', '보다', '처럼', '라고', '라는', '이란', '이나', '이며', '이고', '지만', '하면서', '하여서', '은', '는', '이', '가', '을', '를', '의', '에', '도', '와', '과', '로', '만', '란', '나'];
  var BADEND = ['하는', '한다', '된다', '이다', '있다', '없다', '않는다', '옳다', '틀리다', '아니다', '아닌', '위해', '통해', '대해', '관해', '따라', '인한', '대한', '관한', '위한', '따른', '같은', '다른', '모든', '어떤', '어느', '매우', '가장', '주로', '반드시', '항상', '결국', '예를', '들면', '하지', '하여', '습니다', '합니다', '입니다', '이며', '이고', '이면', '면서', '하므로', '므로', '는데', '기에', '길래', '더라도', '이라도', '라도', '야만', '정한', '받은', '있는', '없는', '되는', '않은', '하며', '되며', '해도', '하면', '하자', '싶다', '나타', '따라', '통하', '할'];
  var STOP = {};
  ('있다 없다 관한 설명으로 옳은 옳지 않은 한다 경우 또는 때에는 않는다 다른 따른 하는 모두 인하여 위하여 대하여 따라 정한 받은 발생한 발생 필요한 아니한 없는 된다 것으로 사실을 아닌 정하는 경우에도 경우에는 내에 일부를 위한 고른 다음 해당 이상 관계없다 좋다 방법 옳다 틀리다 맞다 아니다 이다 것이다 것이 수 하다 되다 것은 것을 있는 않는 않은 같은 가장 매우 주로 반드시 항상 결국 예를 들어 또한 그리고 그러나 따라서 하지만 즉 등 기타 그 외 이 그 저 매 각 두 세 네 한 몇 여기 저기 어디 이것 그것 무엇 누구 언제 얼마 어떤 무슨 어느 사람 내용 사항 대상').split(' ').forEach(function (w) { STOP[w] = 1; });

  function normStem(s) { return String(s || '').replace(/\s+/g, ' ').trim(); }
  function originLabel(q) {
    if (q.track === 'mock') return '실전 모의고사 제' + q.rd + '회 · 문 ' + q.no;
    return '공식 기출 제' + q.rd + '회(' + (q.year || '') + ') · 문 ' + q.no;
  }
  function trackBadge(q) {
    if (q.track === 'mock') return '<span class="sh-bdg trk-mock">📝 모의 제' + q.rd + '회</span>';
    return '<span class="sh-bdg trk">🏛️ 기출 제' + q.rd + '회' + (q.year ? '(' + q.year + ')' : '') + '</span>';
  }
  function subjBadge(q) { var s = SUB[q.sc] || { icon: '', short: q.sc }; return '<span class="sh-bdg subj">' + esc(s.icon) + ' ' + esc(s.short) + '</span>'; }
  function ansLabels(q) { return (q.ans || []).map(function (n) { return CIRC[n - 1] || String(n); }).join(''); }

  function normG(x) {
    var a = (Array.isArray(x.a) ? x.a : [x.a]).map(Number).filter(function (n) { return n >= 1 && n <= 6; });
    return {
      id: x.i, track: 'gichul', rd: Number(x.rd) || 0, no: Number(x.n) || 0, year: x.y || null,
      sc: x.sc, unit: '', topic: '', diff: '', stars: 0,
      stem: x.s || '', passage: x.p || '', choices: (x.c || []).slice(), ans: a.length ? a : [1],
      multi: x.at === 'multiple' || a.length > 1, ex: x.ex || '', on: [],
      lr: x.lr || '', pr: x.pr || '', fg: !!x.fg
    };
  }
  function normM(x) {
    return {
      id: x.i, track: 'mock', rd: Number(x.rd) || 0, no: Number(x.n) || 0, year: null,
      sc: x.sc, unit: x.u || '', topic: x.t || '', diff: x.d || '', stars: Number(x.fs) || 0,
      stem: x.s || '', passage: x.p || '', choices: (x.c || []).slice(), ans: [Number(x.a) || 1],
      multi: false, ex: x.ex || '', on: (x.on || []).slice(),
      lr: x.lr || '', pr: x.pr || '', fg: false
    };
  }

  var RE_WORD = /[가-힣A-Za-z0-9]{2,}/g;
  function rawTokens(text) {
    var out = [], m; RE_WORD.lastIndex = 0;
    while ((m = RE_WORD.exec(text))) out.push(m[0]);
    return out;
  }
  function endsWithAny(w, list) { for (var i = 0; i < list.length; i++) { var e = list[i]; if (w.length >= e.length && w.slice(-e.length) === e) return true; } return false; }
  function canon(tok, rawFreq) {
    if (endsWithAny(tok, BADEND)) return null;
    for (var i = 0; i < PART.length; i++) {
      var p = PART[i];
      if (tok.length > p.length + 1 && tok.slice(-p.length) === p) {
        var b = tok.slice(0, tok.length - p.length);
        if ((rawFreq[b] || 0) >= 2) return b;
        break;
      }
    }
    return tok;
  }
  function topTerms(map, n, minCount) {
    var arr = [];
    Object.keys(map).forEach(function (k) { if (map[k] >= (minCount || 1)) arr.push([k, map[k]]); });
    arr.sort(function (a, b) { return (b[1] - a[1]) || (b[0].length - a[0].length) || (a[0] < b[0] ? -1 : 1); });
    return arr.slice(0, n);
  }

  function buildIndex(gtrack, mtrack) {
    var Q = [], byId = {}, byOrigin = {}, byStem = {};
    function push(q) {
      Q.push(q); byId[q.id] = q;
      byOrigin[(q.track === 'gichul' ? 'g' : 'm') + '|' + q.rd + '|' + q.no] = q.id;
      var sk = normStem(q.stem); if (sk && !byStem[sk]) byStem[sk] = q.id;
      var sb = SUB[q.sc] || { short: q.sc, name: q.sc };
      q.hay = (q.stem + ' ' + q.choices.join(' ') + ' ' + q.unit + ' ' + q.topic + ' ' + q.lr + ' ' +
        sb.short + ' ' + sb.name + ' ' + originLabel(q) + ' ' + (q.track === 'mock' ? '실전 모의고사 모의고사' : '공식 기출 기출')).toLowerCase();
      q.stemLow = String(q.stem || '').toLowerCase();
    }
    (gtrack.rounds || []).forEach(function (r) { (r.qs || []).forEach(function (x) { push(normG(x)); }); });
    (mtrack.rounds || []).forEach(function (r) { (r.qs || []).forEach(function (x) { push(normM(x)); }); });

    /* ---- 어휘(핵심 출제어) — 실제 문항 원문에서 집계 ---- */
    var rawFreq = {};
    function textOf(q) { return q.stem + ' ' + q.choices.join(' ') + ' ' + q.unit + ' ' + q.topic; }
    Q.forEach(function (q) {
      var seen = {}, ws = rawTokens(textOf(q));
      for (var i = 0; i < ws.length; i++) { var w = ws[i]; if (seen[w]) continue; seen[w] = 1; rawFreq[w] = (rawFreq[w] || 0) + 1; }
    });
    var df = {};
    Q.forEach(function (q) {
      var seen = {}, arr = [], ws = rawTokens(textOf(q));
      for (var i = 0; i < ws.length; i++) {
        var w = ws[i]; if (STOP[w]) continue;
        var c = canon(w, rawFreq);
        if (!c || c.length < 2 || STOP[c] || seen[c]) continue;
        seen[c] = 1; arr.push(c); df[c] = (df[c] || 0) + 1;
      }
      q.tokArr = arr;
    });
    var N = Q.length, idf = {};
    Object.keys(df).forEach(function (t) { idf[t] = Math.log((N + 1) / (df[t] + 1)) + 1; });
    Q.forEach(function (q) {
      var map = {}, norm = 0;
      for (var i = 0; i < q.tokArr.length; i++) { var t = q.tokArr[i], w = idf[t]; map[t] = w; norm += w * w; }
      q.tokMap = map; q.tokNorm = Math.sqrt(norm) || 1;
    });

    /* ---- 과목별 문항 수 · 핵심 출제어 ---- */
    var subj = {}, kwAll = {}, kwSub = {};
    SUBS.forEach(function (s) { subj[s.id] = { id: s.id, short: s.short, name: s.name, icon: s.icon, g: 0, m: 0, total: 0 }; kwSub[s.id] = {}; });
    var unitMap = {};
    var gN = 0, mN = 0;
    Q.forEach(function (q) {
      var s = subj[q.sc];
      if (s) { if (q.track === 'gichul') { s.g++; gN++; } else { s.m++; mN++; } s.total++; }
      for (var i = 0; i < q.tokArr.length; i++) {
        kwAll[q.tokArr[i]] = (kwAll[q.tokArr[i]] || 0) + 1;
        if (kwSub[q.sc]) kwSub[q.sc][q.tokArr[i]] = (kwSub[q.sc][q.tokArr[i]] || 0) + 1;
      }
      if (q.track === 'mock' && q.unit) {
        var k = q.sc + '|' + q.unit;
        if (!unitMap[k]) unitMap[k] = { sc: q.sc, name: q.unit, count: 0 };
        unitMap[k].count++;
      }
    });
    var units = Object.keys(unitMap).map(function (k) { return unitMap[k]; })
      .sort(function (a, b) { return (SUBS.map(function (s) { return s.id; }).indexOf(a.sc) - SUBS.map(function (s) { return s.id; }).indexOf(b.sc)) || (b.count - a.count); });

    DATA.Q = Q; DATA.byId = byId; DATA.byOrigin = byOrigin; DATA.byStem = byStem;
    DATA.subj = subj; DATA.units = units;
    DATA.kwAll = topTerms(kwAll, 14, 3);
    DATA.kwSub = {};
    SUBS.forEach(function (s) { DATA.kwSub[s.id] = topTerms(kwSub[s.id], 12, 3); });
    DATA.N = N; DATA.gN = gN; DATA.mN = mN;
    DATA.gRounds = (gtrack.rounds || []).length; DATA.mRounds = (mtrack.rounds || []).length;
    DATA.ready = true;
  }

  function fetchJSON(url) {
    return fetch(url + '?v=' + DATA_VER, { credentials: 'same-origin' }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status); return r.json();
    });
  }
  function loadData() {
    if (DATA.ready) return Promise.resolve(DATA);
    if (DATA.loading) return DATA.loading;
    DATA.err = null;
    DATA.loading = Promise.all([fetchJSON('data/gichul12.json'), fetchJSON('data/mock20.json')])
      .then(function (res) { buildIndex(res[0], res[1]); DATA.loading = null; paintMarkState(); if (IS_CBT && typeof scheduleCbtDecorate === 'function') scheduleCbtDecorate(); return DATA; })
      .catch(function (e) { DATA.err = String((e && e.message) || e); DATA.loading = null; throw e; });
    return DATA.loading;
  }

  /* ---- 검색 ---- */
  function searchQuestions(qstr, subj) {
    var toks = String(qstr || '').trim().toLowerCase().split(/\s+/).filter(Boolean);
    var out = [];
    for (var i = 0; i < DATA.Q.length; i++) {
      var q = DATA.Q[i];
      if (subj && subj !== 'all' && q.sc !== subj) continue;
      if (toks.length) {
        var ok = true;
        for (var j = 0; j < toks.length; j++) { if (q.hay.indexOf(toks[j]) < 0) { ok = false; break; } }
        if (!ok) continue;
      }
      var rank = 1;
      if (toks.length) {
        var sh = 0, ch = 0;
        for (var k = 0; k < toks.length; k++) {
          if (q.stemLow.indexOf(toks[k]) >= 0) sh++;
          if (q.choices.join(' ').toLowerCase().indexOf(toks[k]) >= 0) ch++;
        }
        if (sh === toks.length) rank = 3; else if (sh > 0) rank = 2; else if (ch > 0) rank = 1.5;
      }
      out.push({ q: q, rank: rank });
    }
    out.sort(function (a, b) {
      return (b.rank - a.rank) || ((a.q.track === 'gichul' ? 0 : 1) - (b.q.track === 'gichul' ? 0 : 1)) || (b.q.rd - a.q.rd) || (a.q.no - b.q.no);
    });
    return out.map(function (x) { return x.q; });
  }

  /* ---- 🔁 유사 문제 추천 (같은 과목 · TF-IDF 코사인 유사도) ---- */
  function similarTo(qid, k) {
    k = k || 3;
    var me = DATA.byId[qid];
    if (!me || !me.tokArr) return [];
    var smallIsMe = true, scored = [];
    for (var i = 0; i < DATA.Q.length; i++) {
      var o = DATA.Q[i];
      if (o.id === qid || o.sc !== me.sc || !o.tokArr) continue;
      var small = me.tokArr.length <= o.tokArr.length ? me.tokArr : o.tokArr;
      var otherMap = small === me.tokArr ? o.tokMap : me.tokMap;
      var dot = 0;
      for (var j = 0; j < small.length; j++) { var t = small[j]; if (otherMap[t]) dot += t * t; }
      var cos = dot / (me.tokNorm * o.tokNorm);
      var score = cos + ((me.unit && me.unit === o.unit) ? 0.12 : 0) + ((me.topic && me.topic === o.topic) ? 0.1 : 0);
      scored.push({ q: o, score: score, cos: cos });
    }
    scored.sort(function (a, b) { return (b.score - a.score) || (a.q.id < b.q.id ? -1 : 1); });
    return scored.slice(0, k);
  }

  /* ========================================================================
     4) 🧰 수험생 도구 바 (인플로우)
     ======================================================================== */
  var BAR = null;
  function buildBar() {
    if (BAR) return BAR;
    var b = document.createElement('div');
    b.id = 'shBar'; b.className = 'sh-bar'; b.setAttribute('role', 'toolbar');
    b.setAttribute('aria-label', '수험생 도구 — 키워드 검색 · 별표 모아보기 · 출제어 · 다크 모드 · 글자크기');
    b.innerHTML =
      '<span class="sh-bar-k">🧰 수험생 도구</span>' +
      '<button type="button" class="sh-bar-btn" data-sh-open="search" aria-label="키워드 통합 검색"><span>🔎</span><i class="sh-bar-lb">검색</i></button>' +
      '<button type="button" class="sh-bar-btn" data-sh-open="marks" aria-label="별표 모아보기"><span>⭐</span><i class="sh-bar-lb">별표<i class="sh-bar-cnt" id="shBarMarkCnt" hidden>0</i></i></button>' +
      '<button type="button" class="sh-bar-btn" data-sh-open="kw" aria-label="출제·키워드 모아보기"><span>📊</span><i class="sh-bar-lb">출제어</i></button>' +
      '<button type="button" class="sh-bar-btn" data-sh-act="dark" data-sh-dark-btn="1" aria-pressed="false" aria-label="다크 모드 전환"><span>🌙</span><i class="sh-bar-lb">다크</i></button>' +
      '<button type="button" class="sh-bar-btn" data-sh-open="font" aria-label="글자크기 조절"><span>🔠</span><i class="sh-bar-lb">글자</i></button>';
    BAR = b;
    return b;
  }
  function paintBarState() {
    if (!BAR) return;
    var dk = $('[data-sh-act="dark"]', BAR);
    if (dk) { dk.classList.toggle('on', !!PREF.dark); dk.setAttribute('aria-pressed', PREF.dark ? 'true' : 'false'); }
    var ft = $('[data-sh-open="font"]', BAR);
    if (ft) ft.classList.toggle('on', (PREF.font || 'base') !== 'base');
    var cnt = document.getElementById('shBarMarkCnt');
    if (cnt) { cnt.textContent = String(markCount()); cnt.hidden = markCount() <= 0; }
    $$('.sh-exam-tools [data-sh-act="dark"]').forEach(function (b) {
      b.classList.toggle('on', !!PREF.dark); b.setAttribute('aria-pressed', PREF.dark ? 'true' : 'false');
    });
    $$('.sh-exam-tools [data-sh-act="font"]').forEach(function (b) { b.classList.toggle('on', PREF.font !== 'base'); });
  }

  function placeBar() {
    var b = buildBar();
    if (IS_HOME) {
      var tiles = document.getElementById('homeTiles');
      if (tiles && tiles.nextElementSibling !== b && b.parentNode !== tiles.parentNode) tiles.insertAdjacentElement('afterend', b);
      else if (tiles && tiles.nextElementSibling !== b) tiles.insertAdjacentElement('afterend', b);
      return;
    }
    if (IS_CBT) placeCbtBar();
  }
  function cbtScreenName() {
    var ex = document.getElementById('screenExam'), rs = document.getElementById('screenResult'), nt = document.getElementById('screenNotes'), su = document.getElementById('screenSetup');
    if (ex && !ex.hidden) return 'exam';
    if (rs && !rs.hidden) return 'result';
    if (nt && !nt.hidden) return 'notes';
    if (su && !su.hidden) return 'setup';
    return '';
  }
  function placeCbtBar() {
    var b = BAR; if (!b) return;
    var sc = cbtScreenName();
    if (sc === 'exam' || sc === '') { if (!b.hidden) b.hidden = true; return; }
    b.hidden = false;
    if (sc === 'setup') {
      var hero = $('#screenSetup .cbt-hero');
      if (hero && b.previousElementSibling !== hero) hero.insertAdjacentElement('afterend', b);
    } else if (sc === 'result') {
      var rs = $('#screenResult');
      if (rs && b.parentNode !== rs) rs.insertBefore(b, rs.firstChild);
    } else if (sc === 'notes') {
      var nh = $('#screenNotes .cbt-notes-head');
      if (nh && b.previousElementSibling !== nh) nh.insertAdjacentElement('afterend', b);
    }
  }
  function ensureExamTools() {
    if (!IS_CBT) return;
    var prog = $('#cbtExambar .cbt-progress');
    if (!prog || $('.sh-exam-tools', prog)) return;
    var box = document.createElement('span');
    box.className = 'sh-exam-tools';
    box.innerHTML = '<button type="button" data-sh-act="dark" aria-pressed="false" aria-label="다크 모드 전환" title="다크 모드">🌙</button>' +
      '<button type="button" data-sh-act="font" aria-label="글자 크기 전환" title="글자 크기">🔠</button>';
    prog.appendChild(box);
    paintBarState();
  }

  /* ========================================================================
     5) 시트(모달) — 검색 · 별표 · 출제어 · 글자크기
     ======================================================================== */
  var MASK = null, SHEET = null;
  var SQ = '', SF = 'all', MF = 'all', KWF = 'all';
  var searchTimer = null;

  function ensureSheet() {
    if (MASK) return MASK;
    var m = document.createElement('div');
    m.id = 'shMask'; m.className = 'sh-mask';
    m.innerHTML =
      '<div class="sh-sheet" role="dialog" aria-modal="true" aria-labelledby="shSheetTitle">' +
        '<div class="sh-head">' +
          '<button type="button" class="sh-head-x" data-sh-close="1" aria-label="닫기">✕</button>' +
          '<div class="sh-kicker" id="shKicker">🧰 수험생 도구 · 손해평가사 합격 캠퍼스</div>' +
          '<h2 class="sh-title" id="shSheetTitle"></h2>' +
          '<p class="sh-sub" id="shSheetSub"></p>' +
          '<div class="sh-tabs" id="shTabs" role="tablist" aria-label="수험생 도구 탭">' +
            '<button type="button" class="sh-tab" role="tab" data-sh-tab="search">🔎 검색</button>' +
            '<button type="button" class="sh-tab" role="tab" data-sh-tab="marks">⭐ 별표</button>' +
            '<button type="button" class="sh-tab" role="tab" data-sh-tab="kw">📊 출제어</button>' +
          '</div>' +
        '</div>' +
        '<div class="sh-body" id="shBody"></div>' +
        '<div class="sh-foot" id="shFoot"></div>' +
      '</div>';
    document.body.appendChild(m);
    m.addEventListener('click', function (e) { if (e.target === m) closeSheet(); });
    MASK = m;
    return m;
  }
  function lockScroll() {
    var anyOpen = (MASK && MASK.classList.contains('open')) || (QV && QV.open);
    document.body.style.overflow = anyOpen ? 'hidden' : '';
  }
  function openSheet(kind) {
    ensureSheet();
    SHEET = kind || 'search';
    MASK.classList.add('open');
    lockScroll();
    paintSheet();
    if (SHEET === 'search' || SHEET === 'marks' || SHEET === 'kw') ensureDataThen(paintSheet);
  }
  function closeSheet() {
    if (!MASK) return;
    MASK.classList.remove('open');
    SHEET = null;
    lockScroll();
  }
  function switchTab(kind) {
    if (kind !== 'search' && kind !== 'marks' && kind !== 'kw') return;
    SHEET = kind; paintSheet();
    if (!DATA.ready) ensureDataThen(paintSheet);
  }
  function ensureDataThen(cb) {
    if (DATA.ready || DATA.loading) {
      if (DATA.loading) DATA.loading.then(function () { if (cb) cb(); }).catch(function () { if (cb) cb(); });
      return;
    }
    loadData().then(function () { if (cb) cb(); }).catch(function () { if (cb) cb(); });
  }

  function paintSheet() {
    if (!MASK || !SHEET) return;
    var tabs = $('#shTabs', MASK);
    if (tabs) {
      tabs.hidden = (SHEET === 'font');
      $$('.sh-tab', tabs).forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-sh-tab') === SHEET); });
    }
    if (SHEET === 'search') paintSearch();
    else if (SHEET === 'marks') paintMarks();
    else if (SHEET === 'kw') paintKw();
    else if (SHEET === 'font') paintFont();
  }
  function setHead(title, sub) {
    var t = $('#shSheetTitle', MASK), s = $('#shSheetSub', MASK);
    if (t) t.innerHTML = title;
    if (s) s.textContent = sub || '';
  }

  /* ---------- 5-a) 🔎 검색 ---------- */
  function paintSearch() {
    setHead('🔎 <em>키워드 통합 검색</em>', '공식 기출 900 + 실전 모의고사 1,500 = 2,400문항 — 지문·보기·단원·법조로 찾습니다');
    var h = '<div class="sh-search-box"><input type="search" id="shSearchInput" placeholder="예: 보험가액, 과수, 자기부담" value="' + esc(SQ) + '" autocomplete="off" enterkeyhint="search" aria-label="손해평가사 1차 문항 키워드 검색"><button type="button" data-sh-act="searchgo" aria-label="검색 실행">🔎</button></div>' +
      '<div class="sh-chips" role="group" aria-label="과목 필터">' +
      '<button type="button" class="sh-chip' + (SF === 'all' ? ' on' : '') + '" data-sh-subj="all">전체</button>' +
      SUBS.map(function (s) { return '<button type="button" class="sh-chip' + (SF === s.id ? ' on' : '') + '" data-sh-subj="' + s.id + '">' + s.icon + ' ' + s.short + '</button>'; }).join('') +
      '</div><div id="shSearchOut"></div>';
    $('#shBody', MASK).innerHTML = h;
    $('#shFoot', MASK).innerHTML = '<div class="sh-foot-info">⭐ 별표 <b>' + markCount() + '</b>문항<small>문항 오른쪽 ☆ 를 누르면 별표로 저장됩니다</small></div>' +
      '<button type="button" class="sh-foot-btn primary" data-sh-close="1">닫기</button>';
    renderSearchOut();
  }
  function markText(s, toks) {
    var h = esc(s);
    for (var i = 0; i < toks.length; i++) {
      var t = toks[i]; if (!t) continue;
      try {
        var re = new RegExp(t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
        h = h.replace(re, function (m) { return '<mark>' + m + '</mark>'; });
      } catch (e) {}
    }
    return h;
  }
  function renderSearchOut() {
    var out = $('#shSearchOut'); if (!out) return;
    if (DATA.err) {
      out.innerHTML = '<div class="sh-empty">⚠️ 검색 데이터를 불러오지 못했어요.<br>' + esc(DATA.err) + '<br><button type="button" class="sh-foot-btn" data-sh-retry="1" style="margin-top:8px;flex:0 0 auto;padding:8px 14px">다시 불러오기</button></div>';
      return;
    }
    if (!DATA.ready) {
      out.innerHTML = '<div class="sh-loading"><span class="sh-spin">⏳</span>검색 인덱스를 불러오는 중…<br>공식 기출 900 + 실전 모의고사 1,500 = 2,400문항</div>';
      return;
    }
    var q = String(SQ || '').trim();
    var toks = q ? q.toLowerCase().split(/\s+/).filter(Boolean) : [];
    var list = searchQuestions(SQ, SF);
    var shown = list.slice(0, 60);
    var subjTxt = SF === 'all' ? '전체' : (SUB[SF] ? SUB[SF].short : SF);
    var h = '<div class="sh-res-info">' + (q ? '“<b>' + esc(q) + '</b>” ' : '') + '<b>' + fmt(list.length) + '</b>문항 · ' + esc(subjTxt) + (list.length > shown.length ? ' · 상위 ' + shown.length + '문항 표시' : '') + '</div>';
    if (!shown.length) {
      out.innerHTML = h + '<div class="sh-empty">검색 결과가 없어요.<br>짧은 낱말(예: 보험가액, 과수, 자기부담)로 다시 찾아보세요.</div>';
      return;
    }
    h += '<div class="sh-res-list">';
    shown.forEach(function (x) {
      var on = isMarked(x.id);
      h += '<div class="sh-res">' +
        '<button type="button" class="sh-res-main" data-sh-q="' + esc(x.id) + '">' +
          '<span class="sh-res-top">' + trackBadge(x) + subjBadge(x) + (x.unit ? '<span class="sh-bdg unit">' + esc(x.unit) + '</span>' : '') + '</span>' +
          '<span class="sh-res-stem">' + x.no + '번 · ' + markText(x.stem, toks) + '</span>' +
        '</button>' +
        '<button type="button" class="sh-star-btn' + (on ? ' on' : '') + '" data-sh-star="' + esc(x.id) + '" aria-pressed="' + on + '" aria-label="별표 저장">' + (on ? '★' : '☆') + '</button>' +
      '</div>';
    });
    h += '</div>';
    out.innerHTML = h;
  }

  /* ---------- 5-b) ⭐ 별표 모아보기 ---------- */
  function paintMarks() {
    setHead('⭐ <em>별표</em> 모아보기', '내가 별표로 저장한 문항 — 이 기기에만 저장됩니다 (sonhae.tools.marks.v1)');
    var h = '<div class="sh-chips" role="group" aria-label="과목 필터">' +
      '<button type="button" class="sh-chip' + (MF === 'all' ? ' on' : '') + '" data-sh-mf="all">전체</button>' +
      SUBS.map(function (s) { return '<button type="button" class="sh-chip' + (MF === s.id ? ' on' : '') + '" data-sh-mf="' + s.id + '">' + s.icon + ' ' + s.short + '</button>'; }).join('') +
      '</div><div id="shMarksOut"></div>';
    $('#shBody', MASK).innerHTML = h;
    $('#shFoot', MASK).innerHTML =
      '<button type="button" class="sh-foot-btn gold" id="shQuizGo" data-sh-act="quizgo"' + (markCount() ? '' : ' disabled') + '>⭐ 별표 모아 바로 풀기</button>' +
      '<button type="button" class="sh-foot-btn" data-sh-close="1">닫기</button>';
    renderMarksOut();
  }
  function markedList() {
    return Object.keys(MARKS).sort(function (a, b) { return (MARKS[b] || 0) - (MARKS[a] || 0); });
  }
  function renderMarksOut() {
    var out = $('#shMarksOut'); if (!out) return;
    if (!DATA.ready) {
      out.innerHTML = '<div class="sh-loading"><span class="sh-spin">⏳</span>별표 문항 정보를 불러오는 중…</div>';
      return;
    }
    var ids = markedList();
    var list = [];
    ids.forEach(function (id) { var x = DATA.byId[id]; if (x && (MF === 'all' || x.sc === MF)) list.push(x); });
    var h = '<div class="sh-res-info">⭐ 별표 <b>' + fmt(list.length) + '</b>문항' + (MF !== 'all' ? ' · ' + esc(SUB[MF] ? SUB[MF].short : MF) : '') + (ids.length !== list.length ? ' / 전체 ' + ids.length + '문항' : '') + '</div>';
    if (!list.length) {
      out.innerHTML = h + '<div class="sh-empty">아직 별표로 저장한 문항이 없어요.<br>🔎 검색 결과·오답노트·결과 화면에서 <b>☆</b> 를 눌러 저장해 보세요.</div>';
      return;
    }
    h += '<div class="sh-res-list">';
    list.forEach(function (x) {
      h += '<div class="sh-res">' +
        '<button type="button" class="sh-res-main" data-sh-q="' + esc(x.id) + '">' +
          '<span class="sh-res-top">' + trackBadge(x) + subjBadge(x) + (x.unit ? '<span class="sh-bdg unit">' + esc(x.unit) + '</span>' : '') + '</span>' +
          '<span class="sh-res-stem">' + x.no + '번 · ' + esc(x.stem) + '</span>' +
        '</button>' +
        '<button type="button" class="sh-star-btn on" data-sh-star="' + esc(x.id) + '" aria-pressed="true" aria-label="별표 해제">★</button>' +
      '</div>';
    });
    h += '</div>';
    out.innerHTML = h;
  }

  /* ---------- 5-c) 📊 출제·키워드 모아보기 ---------- */
  function paintKw() {
    setHead('📊 <em>출제·키워드</em> 모아보기', '수록 2,400문항 원문에서 실시간 집계 — 과목별 문항 수 · 핵심 출제어 Top · 단원별 문항 수');
    if (!DATA.ready) {
      $('#shBody', MASK).innerHTML = DATA.err
        ? '<div class="sh-empty">⚠️ 데이터를 불러오지 못했어요.<br>' + esc(DATA.err) + '</div>'
        : '<div class="sh-loading"><span class="sh-spin">⏳</span>출제 통계를 집계하는 중…<br>공식 기출 900 + 실전 모의고사 1,500문항</div>';
      $('#shFoot', MASK).innerHTML = '<button type="button" class="sh-foot-btn primary" data-sh-close="1">닫기</button>';
      return;
    }
    var h = '<div class="sh-kw-sum"><span>🏛️ 공식 기출 ' + fmt(DATA.gN) + '문항 · ' + DATA.gRounds + '회</span><span>📝 실전 모의고사 ' + fmt(DATA.mN) + '문항 · ' + DATA.mRounds + '회</span><span>Σ ' + fmt(DATA.N) + '문항</span></div>';
    h += '<div class="sh-kw-grid">' + SUBS.map(function (s) {
      var x = DATA.subj[s.id];
      return '<div class="sh-kw-card"><b>' + s.icon + ' ' + esc(s.short) + '</b><strong>' + fmt(x.total) + '</strong><small>기출 ' + fmt(x.g) + ' · 모의 ' + fmt(x.m) + '</small></div>';
    }).join('') + '</div>';
    h += '<div class="sh-kw-h">🔑 핵심 출제어 Top <small>문항 지문·보기에 실제로 나온 횟수(문항 수)</small></div>';
    h += '<div class="sh-chips" role="group" aria-label="출제어 과목 필터">' +
      '<button type="button" class="sh-chip' + (KWF === 'all' ? ' on' : '') + '" data-sh-kwf="all">전체</button>' +
      SUBS.map(function (s) { return '<button type="button" class="sh-chip' + (KWF === s.id ? ' on' : '') + '" data-sh-kwf="' + s.id + '">' + s.icon + ' ' + s.short + '</button>'; }).join('') +
      '</div>';
    var terms = KWF === 'all' ? DATA.kwAll : (DATA.kwSub[KWF] || []);
    h += '<div class="sh-kw-terms">' + terms.map(function (t) {
      return '<button type="button" class="sh-kw-term" data-sh-kwterm="' + esc(t[0]) + '">' + esc(t[0]) + '<b>' + fmt(t[1]) + '</b></button>';
    }).join('') + '</div>';
    h += '<div class="sh-kw-h">📚 단원별 문항 수 <small>실전 모의고사 ' + fmt(DATA.mN) + '문항 기준</small></div><div class="sh-kw-units">';
    var maxU = DATA.units.reduce(function (m, u) { return Math.max(m, u.count); }, 1);
    DATA.units.forEach(function (u) {
      var s = SUB[u.sc] || { short: u.sc, icon: '' };
      h += '<div class="sh-kw-unit"><span class="sh-kw-un">' + esc(s.icon) + ' ' + esc(u.name) + '</span>' +
        '<span class="sh-kw-ub"><i style="width:' + Math.round(u.count / maxU * 100) + '%"></i></span>' +
        '<span class="sh-kw-uc">' + fmt(u.count) + '</span></div>';
    });
    h += '</div>';
    h += '<p class="sh-kw-note">📌 모든 수치는 위 2,400문항(공식 기출 12회 900 + 실전 모의고사 20회 1,500) 원문을 이 기기에서 직접 집계한 값입니다 — 추정·허위 수치 없음. 출제어를 누르면 그 낱말로 바로 검색됩니다.</p>';
    $('#shBody', MASK).innerHTML = h;
    $('#shFoot', MASK).innerHTML = '<button type="button" class="sh-foot-btn primary" data-sh-close="1">닫기</button>';
  }

  /* ---------- 5-d) 🔠 글자크기 · 다크 설정 ---------- */
  function paintFont() {
    setHead('🔠 <em>글자크기</em> · 🌙 다크 모드', '이 기기에 자동 저장(sonhae.tools.prefs.v1) — 첫 화면·CBT 시험·결과 화면 모두 즉시 반영');
    var h = '<div class="sh-set-list" role="group" aria-label="글자크기 3단계">';
    [['base', '기본', '지금 크기 그대로', '가'], ['lg', '크게', '글씨를 1.12배로 키웁니다', '가'], ['xl', '아주 크게', '글씨를 1.26배로 키웁니다', '가']].forEach(function (o) {
      var on = (PREF.font || 'base') === o[0];
      h += '<button type="button" class="sh-set-row' + (on ? ' on' : '') + '" data-sh-fontset="' + o[0] + '" role="radio" aria-checked="' + on + '">' +
        '<span class="sh-set-sample" style="font-size:' + (o[0] === 'base' ? '15px' : (o[0] === 'lg' ? '18px' : '21px')) + '">' + o[3] + '</span>' +
        '<span class="sh-set-t"><b>' + o[1] + '</b><small>' + o[2] + '</small></span>' +
        '<span class="sh-set-cc">' + (on ? '✓' : '') + '</span></button>';
    });
    h += '</div>';
    h += '<div class="sh-set-list" style="margin-top:10px"><button type="button" class="sh-set-row' + (PREF.dark ? ' on' : '') + '" data-sh-act="dark" aria-pressed="' + !!PREF.dark + '">' +
      '<span class="sh-set-sample">🌙</span><span class="sh-set-t"><b>야간(다크) 모드</b><small>눈이 편한 딥 에메랄드 나이트 테마</small></span>' +
      '<span class="sh-set-cc">' + (PREF.dark ? '✓' : '') + '</span></button></div>';
    h += '<p class="sh-kw-note">· 글자크기는 브라우저 화면 배율(zoom) 방식이라 표·버튼·글자까지 한 번에 커지고 가로 넘침이 생기지 않습니다.<br>· CBT 시험 중에는 화면 위 진행 바 오른쪽 🌙 · 🔠 로 바로 바꿀 수 있어요.</p>';
    $('#shBody', MASK).innerHTML = h;
    $('#shFoot', MASK).innerHTML = '<button type="button" class="sh-foot-btn primary" data-sh-close="1">확인</button>';
  }

  /* ========================================================================
     6) 문항 보기 · 바로 풀기 오버레이 (#shQv)
     ======================================================================== */
  var QV = null;
  var QVS = { open: false, mode: 'review', ids: [], idx: 0, picks: {}, done: {}, stack: [] };

  function ensureQv() {
    if (QV) return QV;
    var el = document.createElement('div');
    el.id = 'shQv'; el.className = 'sh-qv';
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'shQvTitle');
    el.innerHTML =
      '<div class="sh-qv-sheet">' +
        '<div class="sh-qv-head">' +
          '<div class="sh-qv-head-row">' +
            '<button type="button" class="sh-qv-back" data-sh-qv="back" hidden>← 이전</button>' +
            '<div class="sh-qv-kicker" id="shQvKicker"></div>' +
            '<button type="button" class="sh-qv-star" data-sh-star="" id="shQvStar">⭐ 별표</button>' +
            '<button type="button" class="sh-qv-x" data-sh-qv="close" aria-label="닫기">✕</button>' +
          '</div>' +
          '<h2 class="sh-qv-title" id="shQvTitle"></h2>' +
        '</div>' +
        '<div class="sh-qv-prog"><i id="shQvProg"></i></div>' +
        '<div class="sh-qv-body" id="shQvBody"></div>' +
        '<div class="sh-qv-foot" id="shQvFoot"></div>' +
      '</div>';
    document.body.appendChild(el);
    QV = el;
    return el;
  }
  function qvLock() { lockScroll(); }

  function openQuestion(qid) {
    if (!DATA.ready || !DATA.byId[qid]) return;
    ensureQv();
    QVS.open = true; QVS.mode = 'review'; QVS.ids = [qid]; QVS.idx = 0; QVS.picks = {}; QVS.done = {}; QVS.stack = [];
    QV.classList.add('open'); qvLock(); renderQv();
    var body = $('#shQvBody'); if (body) body.scrollTop = 0;
  }
  function openQuiz(ids) {
    if (!DATA.ready) return;
    var list = (ids || []).filter(function (id) { return !!DATA.byId[id]; });
    if (!list.length) { toast('별표로 저장한 문항이 없어요.'); return; }
    ensureQv();
    QVS.open = true; QVS.mode = 'quiz'; QVS.ids = list; QVS.idx = 0; QVS.picks = {}; QVS.done = {}; QVS.stack = [];
    QV.classList.add('open'); qvLock(); renderQv();
  }
  function closeQv() {
    if (!QV) return;
    QV.classList.remove('open');
    QVS.open = false;
    lockScroll();
  }
  function qvGo(qid, push) {
    if (push) QVS.stack.push(QVS.ids[QVS.idx]);
    QVS.ids = [qid]; QVS.idx = 0;
    renderQv();
    var body = $('#shQvBody'); if (body) body.scrollTop = 0;
  }

  function optHTML(q, n, review, picked) {
    var i = n - 1, c = q.choices[i] == null ? '' : q.choices[i];
    var isAns = q.ans.indexOf(n) >= 0;
    var cls = 'sh-opt', tag = '', num = CIRC[i] || String(n);
    if (review) {
      if (isAns) { cls += ' right'; tag = '<span class="sh-otag">정답</span>'; num = '✓'; }
      else if (picked === n) { cls += ' wrong'; num = '✕'; }
    } else if (picked === n) cls += ' sel';
    var inner = '<span class="sh-om">' + num + '</span><span class="sh-ot">' + esc(c) + '</span>' + tag;
    if (review) return '<div class="' + cls + '">' + inner + '</div>';
    return '<button type="button" class="' + cls + '" data-sh-pick="' + n + '" aria-pressed="' + (picked === n) + '">' + inner + '</button>';
  }
  function questionCardHTML(q, review, picked) {
    var h = '<article class="sh-qc">';
    h += '<div class="sh-qc-meta">' + trackBadge(q) + subjBadge(q) +
      (q.unit ? '<span class="sh-bdg unit">단원 · ' + esc(q.unit) + '</span>' : '') +
      (q.topic ? '<span class="sh-bdg unit">주제 · ' + esc(q.topic) + '</span>' : '') +
      (q.diff ? '<span class="sh-bdg unit">난이도 ' + esc(q.diff) + '</span>' : '') +
      (q.stars ? '<span class="sh-bdg star">' + '★'.repeat(Math.min(5, q.stars)) + '</span>' : '') +
      (q.multi ? '<span class="sh-bdg star">복수정답</span>' : '') +
      (q.fg ? '<span class="sh-bdg unit">그림·표 글 변환</span>' : '') +
      (q.pr ? '<span class="sh-bdg subj">' + esc(q.pr) + '</span>' : '') + '</div>';
    h += '<div class="sh-qc-b"><p class="sh-stem">' + esc(q.stem) + '</p>';
    if (q.passage) h += '<div class="sh-passage">' + esc(q.passage) + '</div>';
    h += '</div><div class="sh-opts">';
    for (var n = 1; n <= q.choices.length; n++) h += optHTML(q, n, review, picked || 0);
    h += '</div>';
    if (review) {
      var ok = picked && q.ans.indexOf(picked) >= 0;
      h += '<div class="sh-exp"><div class="sh-eh">' +
        (picked ? (ok ? '<span class="sh-ok">✓ 정답</span> · ' : '<span class="sh-bad">✕ 오답</span> · ') : '') +
        '정답 <b>' + ansLabels(q) + '</b>' + (picked ? ' · 내 답 ' + (CIRC[picked - 1] || picked) : '') + '</div>' +
        esc(q.ex || '해설이 없습니다.') + '</div>';
      if (q.on && q.on.length) {
        h += '<ul class="sh-onotes">' + q.on.map(function (t, i) {
          return '<li class="' + (q.ans.indexOf(i + 1) >= 0 ? 'is-ans' : '') + '">' + esc(t) + '</li>';
        }).join('') + '</ul>';
      }
      if (q.lr) h += '<div class="sh-law"><b>⚖️ 근거 법조</b> · ' + esc(q.lr) + '</div>';
      h += '<p class="sh-src">' + (q.track === 'mock'
        ? '출처: 손해평가사 1차 실전 모의고사 20회(100% 자체 제작) · ' + esc(originLabel(q))
        : '출처: 한국산업인력공단(Q-Net) 손해평가사 공개 기출(공공누리 제1유형 출처표시) · ' + esc(originLabel(q))) +
        (q.pr ? ' · 기본서 ' + esc(q.pr) : '') + '</p>';
    }
    h += '</article>';
    return h;
  }
  function simBoxHTML(qid) {
    var list = similarTo(qid, 3);
    if (!list.length) return '';
    var h = '<section class="sh-sim" data-sh-sim="' + esc(qid) + '" aria-label="유사 문제 추천">' +
      '<div class="sh-sim-h">🔁 유사 문제 추천 <small>같은 과목 · 핵심 용어 유사도 상위 ' + list.length + '문항</small></div><div class="sh-sim-list">';
    list.forEach(function (it) {
      var x = it.q;
      h += '<button type="button" class="sh-sim-item" data-sh-q="' + esc(x.id) + '" data-sh-simclick="1">' +
        '<span class="sh-sim-top">' + trackBadge(x) + subjBadge(x) + (x.unit ? '<span class="sh-bdg unit">' + esc(x.unit) + '</span>' : '') + '</span>' +
        '<span class="sh-sim-stem">' + x.no + '번 · ' + esc(x.stem) + '</span></button>';
    });
    h += '</div><p class="sh-sim-note">누르면 그 문항의 정답·해설을 바로 볼 수 있어요.</p></section>';
    return h;
  }

  function renderQv() {
    if (!QV || !QVS.open) return;
    var qid = QVS.ids[QVS.idx];
    var q = DATA.byId[qid];
    if (!q) { closeQv(); return; }
    var kicker = $('#shQvKicker', QV), title = $('#shQvTitle', QV), body = $('#shQvBody', QV), foot = $('#shQvFoot', QV);
    var back = $('[data-sh-qv="back"]', QV), star = $('#shQvStar', QV), prog = $('#shQvProg', QV);
    var s = SUB[q.sc] || { icon: '', short: q.sc, name: q.sc };
    star.setAttribute('data-sh-star', qid);

    if (QVS.mode === 'review') {
      if (back) back.hidden = !QVS.stack.length;
      kicker.textContent = '🔎 문항 보기 · ' + originLabel(q);
      title.textContent = s.icon + ' ' + s.name + ' · ' + q.no + '번';
      if (prog) prog.style.width = '100%';
      body.innerHTML = questionCardHTML(q, true, 0) + simBoxHTML(qid);
      foot.innerHTML = '<button type="button" class="sh-qv-foot-btn" data-sh-qv="close">닫기</button>';
      foot.firstChild.className = 'primary';
    } else {
      var done = !!QVS.done[qid];
      var picked = QVS.picks[qid] || 0;
      if (back) back.hidden = true;
      kicker.textContent = '⭐ 별표 바로 풀기 · ' + (QVS.idx + 1) + ' / ' + QVS.ids.length;
      title.textContent = s.icon + ' ' + originLabel(q);
      if (prog) prog.style.width = Math.round((QVS.idx + 1) / QVS.ids.length * 100) + '%';
      body.innerHTML = questionCardHTML(q, done, picked) + (done ? simBoxHTML(qid) : '');
      var last = QVS.idx >= QVS.ids.length - 1;
      foot.innerHTML =
        '<button type="button" class="sh-qv-foot-btn" data-sh-qv="prev"' + (QVS.idx === 0 ? ' disabled' : '') + '>← 이전</button>' +
        (done
          ? '<button type="button" class="sh-qv-foot-btn gold" data-sh-qv="next">' + (last ? '마치기 ✓' : '다음 문항 →') + '</button>'
          : '<button type="button" class="sh-qv-foot-btn gold" data-sh-qv="check"' + (picked ? '' : ' disabled') + '>정답 확인</button>');
    }
    if (star) { star.classList.toggle('on', isMarked(qid)); star.textContent = isMarked(qid) ? '★ 별표됨' : '⭐ 별표'; }
  }
  function qvPick(n) {
    if (QVS.mode !== 'quiz') return;
    var qid = QVS.ids[QVS.idx];
    if (QVS.done[qid]) return;
    QVS.picks[qid] = n;
    $$('#shQvBody .sh-opt[data-sh-pick]').forEach(function (b) {
      var on = Number(b.getAttribute('data-sh-pick')) === n;
      b.classList.toggle('sel', on); b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    var chk = $('#shQvFoot [data-sh-qv="check"]');
    if (chk) chk.disabled = false;
  }
  function qvCheck() {
    var qid = QVS.ids[QVS.idx];
    if (!QVS.picks[qid]) return;
    QVS.done[qid] = true;
    renderQv();
    var body = $('#shQvBody'); var exp = body && $('.sh-exp', body);
    if (body && exp) {
      var top = exp.getBoundingClientRect().top - body.getBoundingClientRect().top + body.scrollTop - 12;
      body.scrollTop = Math.max(0, top);
    }
  }
  function qvNav(dir) {
    if (QVS.mode === 'quiz') {
      if (dir > 0) {
        if (QVS.idx >= QVS.ids.length - 1) { qvFinish(); return; }
        QVS.idx++; renderQv(); var b = $('#shQvBody'); if (b) b.scrollTop = 0;
      } else if (QVS.idx > 0) { QVS.idx--; renderQv(); var b2 = $('#shQvBody'); if (b2) b2.scrollTop = 0; }
    }
  }
  function qvFinish() {
    var total = QVS.ids.length, ok = 0, done = 0;
    QVS.ids.forEach(function (id) {
      if (QVS.done[id]) { done++; var q = DATA.byId[id]; if (q && q.ans.indexOf(QVS.picks[id]) >= 0) ok++; }
    });
    closeQv();
    toast('⭐ 별표 모아 풀기 — ' + done + '문항 중 ' + ok + '문항 정답', 2400);
  }

  /* ========================================================================
     7) cbt.html 연결 — 오답노트·결과 화면에 ⭐ 별표 · 🔁 유사 문제 추천
     ======================================================================== */
  function qidFromKey(key) {
    if (!key) return null;
    var p = String(key).split(':');
    return p.length > 1 ? p.slice(1).join(':') : key;
  }
  function qidFromMetaText(txt) {
    if (!txt) return null;
    var m = /공식\s*기출\s*제\s*(\d+)\s*회[^·]*·\s*문\s*(\d+)/.exec(txt);
    if (m) return DATA.byOrigin['g|' + m[1] + '|' + m[2]] || null;
    m = /실전\s*모의고사\s*제\s*(\d+)\s*회\s*·\s*문\s*(\d+)/.exec(txt);
    if (m) return DATA.byOrigin['m|' + m[1] + '|' + m[2]] || null;
    return null;
  }
  function addMetaStar(body, qid) {
    var meta = body.querySelector('.cbt-rv-meta');
    if (!meta || meta.querySelector('[data-sh-star="' + qid + '"]')) return;
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'sh-rv-star-chip' + (isMarked(qid) ? ' on' : '');
    b.setAttribute('data-sh-star', qid);
    b.setAttribute('aria-pressed', isMarked(qid) ? 'true' : 'false');
    b.setAttribute('aria-label', '별표 저장');
    b.textContent = isMarked(qid) ? '★ 별표됨' : '⭐ 별표';
    meta.appendChild(b);
  }
  function addCbtSim(body, qid) {
    if (!body || !qid) return;
    if (body.querySelector('.sh-cbt-sim[data-sh-simq="' + qid + '"]')) return;
    var box = document.createElement('div');
    box.className = 'sh-cbt-sim';
    box.setAttribute('data-sh-simq', qid);
    box.innerHTML = '<div class="sh-cbt-sim-h">🔁 유사 문제 추천 <small>같은 과목 · 핵심 용어 유사도</small></div><div class="sh-cbt-sim-list" data-sh-simlist="1"><div class="sh-cbt-sim-empty">유사 문제를 찾는 중…</div></div>';
    var anchor = body.querySelector('.cbt-note-actions') || null;
    if (anchor) body.insertBefore(box, anchor); else body.appendChild(box);
    fillSimBox(box);
  }
  function fillSimBox(box) {
    var qid = box.getAttribute('data-sh-simq');
    var listEl = box.querySelector('[data-sh-simlist]');
    if (!listEl || listEl.getAttribute('data-sh-filled') === '1') return;
    if (!DATA.ready) {
      if (DATA.err) { listEl.innerHTML = '<div class="sh-cbt-sim-empty">⚠️ 유사 문제 데이터를 불러오지 못했어요</div>'; listEl.setAttribute('data-sh-filled', '1'); }
      return;
    }
    var list = similarTo(qid, 3);
    listEl.setAttribute('data-sh-filled', '1');
    if (!list.length) { listEl.innerHTML = '<div class="sh-cbt-sim-empty">유사한 문항을 찾지 못했어요.</div>'; return; }
    listEl.innerHTML = list.map(function (it) {
      var x = it.q; var s = SUB[x.sc] || { icon: '', short: x.sc };
      return '<button type="button" class="sh-cbt-sim-item" data-sh-q="' + esc(x.id) + '">' +
        '<span class="sh-cbt-sim-top">' + trackBadge(x) + '<span class="sh-bdg subj">' + esc(s.icon) + ' ' + esc(s.short) + '</span>' +
        (x.unit ? '<span class="sh-bdg unit">' + esc(x.unit) + '</span>' : '') + '</span>' +
        '<span class="sh-cbt-sim-stem">' + x.no + '번 · ' + esc(x.stem) + '</span></button>';
    }).join('');
  }
  function fillSimBoxes() {
    $$('.sh-cbt-sim[data-sh-simq]').forEach(fillSimBox);
  }
  function decorateCbt() {
    if (!IS_CBT) return;
    ensureExamTools();
    fillSimBoxes();
    var needData = false;
    /* 오답노트 */
    $$('#notesList details.cbt-note-item').forEach(function (det) {
      if (det.getAttribute('data-sh-deco') === '1') return;
      var qid = qidFromKey(det.getAttribute('data-key'));
      var body = det.querySelector('.cbt-review-body');
      if (!qid || !body) return;
      det.setAttribute('data-sh-deco', '1');
      addMetaStar(body, qid);
      addCbtSim(body, qid);
      if (!DATA.ready) needData = true;
    });
    /* 채점 결과 — 문항별 정답·해설 */
    $$('#resReviewList details.cbt-review-item').forEach(function (det) {
      if (det.getAttribute('data-sh-deco') === '1') return;
      var body = det.querySelector('.cbt-review-body'); if (!body) return;
      var meta = body.querySelector('.cbt-rv-meta'); if (!meta) return;
      if (!DATA.ready) { needData = true; return; } /* 데이터 준비 후 다시 장식 */
      var qid = qidFromMetaText(meta.textContent);
      if (!qid || !DATA.byId[qid]) return;
      det.setAttribute('data-sh-deco', '1');
      addMetaStar(body, qid);
      var rv = det.querySelector('summary .cbt-rv-res');
      var lab = rv ? (rv.getAttribute('aria-label') || '') : '';
      if (lab === '오답' || lab === '미응답') addCbtSim(body, qid);
    });
    if (needData && !DATA.loading && !DATA.ready) {
      loadData().then(function () { scheduleCbtDecorate(); }).catch(function () { scheduleCbtDecorate(); });
    }
  }
  var decoTimer = null;
  function scheduleCbtDecorate() {
    if (!IS_CBT || decoTimer) return;
    decoTimer = requestAnimationFrame(function () { decoTimer = null; try { decorateCbt(); } catch (e) {} });
  }
  function watchCbt() {
    if (!IS_CBT) return;
    try {
      var mo = new MutationObserver(function () { placeCbtBar(); scheduleCbtDecorate(); });
      mo.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'class'] });
    } catch (e) {}
  }

  /* ========================================================================
     8) 이벤트
     ======================================================================== */
  document.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target.closest(
      '[data-sh-open],[data-sh-act],[data-sh-tab],[data-sh-close],[data-sh-subj],[data-sh-kwf],[data-sh-mf],[data-sh-q],[data-sh-star],[data-sh-pick],[data-sh-qv],[data-sh-fontset],[data-sh-retry],[data-sh-kwterm]') : null;
    if (!t) return;

    /* 별표 토글 — 모든 화면 공통 */
    if (t.hasAttribute('data-sh-star')) {
      var id = t.getAttribute('data-sh-star');
      if (!id) return;
      var on = toggleMark(id);
      toast(on ? '⭐ 별표로 저장했어요' : '☆ 별표를 풀었어요', 1300);
      return;
    }
    /* 도구 바 · 시험 바 동작 */
    if (t.hasAttribute('data-sh-act')) {
      var act = t.getAttribute('data-sh-act');
      if (act === 'dark') { toggleDark(); if (SHEET === 'font') paintSheet(); return; }
      if (act === 'font') { cycleFont(); return; }
      if (act === 'searchgo') { SQ = ($('#shSearchInput') || {}).value || ''; renderSearchOut(); return; }
      if (act === 'quizgo') { openQuiz(markedList()); return; }
      return;
    }
    if (t.hasAttribute('data-sh-open')) { openSheet(t.getAttribute('data-sh-open')); return; }
    if (t.hasAttribute('data-sh-tab')) { switchTab(t.getAttribute('data-sh-tab')); return; }
    if (t.hasAttribute('data-sh-close')) { closeSheet(); return; }
    if (t.hasAttribute('data-sh-subj')) { SF = t.getAttribute('data-sh-subj'); paintSearch(); return; }
    if (t.hasAttribute('data-sh-mf')) { MF = t.getAttribute('data-sh-mf'); paintMarks(); return; }
    if (t.hasAttribute('data-sh-kwf')) { KWF = t.getAttribute('data-sh-kwf'); paintKw(); return; }
    if (t.hasAttribute('data-sh-fontset')) { setFont(t.getAttribute('data-sh-fontset')); return; }
    if (t.hasAttribute('data-sh-retry')) { DATA.err = null; DATA.loading = null; loadData().then(function () { paintSheet(); }).catch(function () { paintSheet(); }); return; }
    if (t.hasAttribute('data-sh-kwterm')) { SQ = t.getAttribute('data-sh-kwterm'); SF = KWF; switchTab('search'); return; }
    if (t.hasAttribute('data-sh-q')) {
      var shq = t.getAttribute('data-sh-q');
      if (QVS.open && QVS.mode === 'review') qvGo(shq, true);
      else openQuestion(shq);
      return;
    }
    if (t.hasAttribute('data-sh-pick')) { qvPick(Number(t.getAttribute('data-sh-pick'))); return; }
    if (t.hasAttribute('data-sh-qv')) {
      var qvAct = t.getAttribute('data-sh-qv');
      if (qvAct === 'close') closeQv();
      else if (qvAct === 'check') qvCheck();
      else if (qvAct === 'next') qvNav(1);
      else if (qvAct === 'prev') qvNav(-1);
      else if (qvAct === 'back') {
        if (QVS.stack.length) { QVS.ids = [QVS.stack.pop()]; QVS.idx = 0; renderQv(); var b = $('#shQvBody'); if (b) b.scrollTop = 0; }
      }
      return;
    }
  }, false);

  document.addEventListener('input', function (e) {
    if (e.target && e.target.id === 'shSearchInput') {
      SQ = e.target.value || '';
      if (searchTimer) clearTimeout(searchTimer);
      searchTimer = setTimeout(function () { renderSearchOut(); }, 120);
    }
  }, false);

  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (QVS.open) { closeQv(); return; }
    if (MASK && MASK.classList.contains('open')) closeSheet();
  });

  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter') return;
    if (e.target && e.target.id === 'shSearchInput') { e.preventDefault(); SQ = e.target.value || ''; renderSearchOut(); }
  });

  /* ========================================================================
     9) 부팅
     ======================================================================== */
  function boot() {
    try { applyPref(); } catch (e) {}
    try { buildBar(); placeBar(); } catch (e) {}
    try { paintMarkState(); } catch (e) {}
    if (IS_CBT) { try { ensureExamTools(); watchCbt(); scheduleCbtDecorate(); } catch (e) {} }
  }

  window.SonhaeTools = {
    openSheet: openSheet, closeSheet: closeSheet, switchTab: switchTab,
    openQuestion: openQuestion, closeQuestion: closeQv, openQuiz: openQuiz,
    toggleDark: toggleDark, setDark: setDark, setFont: setFont, cycleFont: cycleFont,
    toggleMark: toggleMark, loadData: loadData,
    search: function (q, s) { return searchQuestions(q, s || 'all').map(function (x) { return x.id; }); },
    similar: function (qid, k) { return similarTo(qid, k || 3).map(function (it) { return { id: it.q.id, score: Math.round(it.score * 1000) / 1000, stem: it.q.stem }; }); },
    stats: function () { return { N: DATA.N, gN: DATA.gN, mN: DATA.mN, subj: DATA.subj, units: DATA.units, kwAll: DATA.kwAll, kwSub: DATA.kwSub }; },
    prefs: function () { return JSON.parse(JSON.stringify(PREF)); },
    marks: function () { return Object.keys(MARKS); },
    _debug: { data: DATA, state: QVS }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
