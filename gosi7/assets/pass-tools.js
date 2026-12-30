/* ============================================================================
   gosi7 수험생 5대 도구 — pass-tools.js  (2026-12-26)
   ----------------------------------------------------------------------------
   index.html · cbt.html 공용 독립 모듈 (assets/pass-tools.css 와 짝)
     ① 🌙 다크/야간 + 🔠 글자크기 3단계 — localStorage gosi7.tools.prefs.v1
     ② 🔎 전 문항 키워드 통합 검색 — 공식 기출 4,835 + 모의 250 = 5,085문항
     ③ ⭐ 별표(북마크) · 모아보기 · 바로 복습 — localStorage gosi7.tools.marks.v1
     ④ 📊 출제 · 키워드 모아보기 — 실제 탑재 5,085문항 원문에서 직접 집계
     ⑤ 🔁 유사 문제 추천 3문항 — 발문 글자 2-gram 겹침(Jaccard) + 같은 단원 가점
   · 시험지 데이터는 처음 도구를 열 때 지연 로드(fetch)해 메모리에만 둔다. 서버 전송 0.
   · 기존 app.js · cbt.js 는 건드리지 않고 DOM 추가만 한다(테마 저장키만 공유).
   · 결과·오답 화면에는 [🔁 유사 문제 추천] 버튼을 붙여 원탭으로 복습한다.
   ========================================================================== */
(function () {
  'use strict';
  if (window.G7PassTools) return;
  window.G7PassTools = true;

  var PREFS_KEY = 'gosi7.tools.prefs.v1';
  var MARKS_KEY = 'gosi7.tools.marks.v1';
  var CIRCLED = ['①', '②', '③', '④', '⑤', '⑥', '⑦', '⑧', '⑨', '⑩'];
  var SUBJECTS = [
    { key: 'adminlaw', name: '행정법', icon: '⚖️', file: 'data/adminlaw.json', type: 'official' },
    { key: 'econ', name: '경제학', icon: '💹', file: 'data/econ.json', type: 'official' },
    { key: 'adminsci', name: '행정학', icon: '📊', file: 'data/admin_science.json', type: 'official' },
    { key: 'const', name: '헌법', icon: '📜', file: 'data/constitution.json', type: 'official' },
    { key: 'mock', name: '모의고사', icon: '📝', file: 'data/mock.json', type: 'mock' }
  ];
  var SUBJ = {};
  SUBJECTS.forEach(function (s) { SUBJ[s.key] = s; });
  var SUBJ_NAME_TO_KEY = { '행정법': 'adminlaw', '경제학': 'econ', '행정학': 'adminsci', '헌법': 'const', '모의고사': 'mock' };
  var EXAM_ORDER = ['국가직 7급', '지방직 7급', '국회 8급', '국가직 9급', '지방직 9급', '모의고사'];
  var FONT_LABEL = { base: '기본', lg: '크게', xl: '아주' };
  var FONT_LONG = { base: '기본', lg: '크게', xl: '아주 크게' };
  var FONT_NEXT = { base: 'lg', lg: 'xl', xl: 'base' };
  var TERM_SUGGEST = ['취소소송', '탄력성', '위헌', '동기부여', '신뢰보호', '행정심판', '기회비용', '헌법재판소'];

  /* ---------- 유틸 ---------- */
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function escBr(s) { return esc(s).replace(/\n/g, '<br>'); }
  function loadJSON(k, d) {
    try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; }
  }
  function saveJSON(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode 등 */ } }
  function fmtNum(n) { return Number(n || 0).toLocaleString('ko-KR'); }
  function collapse(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }
  function normStem(s) { return collapse(s).replace(/[?？.。]+$/, ''); }
  function pad2(n) { return String(n).padStart(2, '0'); }

  var toastTimer = null;
  function toast(msg, ms) {
    var t = document.getElementById('g7tToast');
    if (!t) { t = document.createElement('div'); t.id = 'g7tToast'; t.setAttribute('role', 'status'); t.setAttribute('aria-live', 'polite'); document.body.appendChild(t); }
    t.textContent = msg;
    t.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('show'); }, ms || 1900);
  }

  /* ================= 1) 환경설정 — 다크 · 글자크기 ================= */
  var PREFS = loadJSON(PREFS_KEY, null);
  if (!PREFS || typeof PREFS !== 'object') PREFS = {};
  PREFS.dark = !!PREFS.dark;
  PREFS.font = (PREFS.font === 'lg' || PREFS.font === 'xl') ? PREFS.font : 'base';
  var LIGHT_META = null;

  function savePrefs() {
    PREFS.v = 1;
    saveJSON(PREFS_KEY, PREFS);
  }
  function applyPrefs() {
    var root = document.documentElement;
    root.setAttribute('data-theme', PREFS.dark ? 'dark' : 'light');
    root.setAttribute('data-g7font', PREFS.font);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      if (LIGHT_META == null) LIGHT_META = meta.getAttribute('content') || '#f8f3ea';
      meta.setAttribute('content', PREFS.dark ? '#171d21' : LIGHT_META);
    }
    /* 도구 바 버튼 상태 */
    $$('[data-g7t-bar="dark"]').forEach(function (b) {
      b.setAttribute('aria-pressed', String(PREFS.dark));
      b.setAttribute('aria-label', PREFS.dark ? '라이트 모드로 바꾸기' : '다크(야간) 모드 켜기');
      var ic = b.querySelector('[data-g7t-dark-ico]'); if (ic) ic.textContent = PREFS.dark ? '☀️' : '🌙';
      var tx = b.querySelector('[data-g7t-dark-tx]'); if (tx) tx.textContent = PREFS.dark ? '밝게' : '다크';
    });
    $$('[data-g7t-bar="font"]').forEach(function (b) {
      b.setAttribute('aria-label', '글자크기 조절 — 현재 ' + FONT_LONG[PREFS.font] + ' (누르면 다음 단계)');
      b.title = '글자크기: ' + FONT_LONG[PREFS.font];
      var tx = b.querySelector('[data-g7t-font-tx]'); if (tx) tx.textContent = FONT_LABEL[PREFS.font];
    });
    /* cbt.html 머리글의 자체 🌙 버튼과 상태 동기화 */
    var tt = document.getElementById('themeToggle');
    if (tt) {
      tt.setAttribute('aria-pressed', String(PREFS.dark));
      tt.setAttribute('aria-label', PREFS.dark ? '라이트 모드로 바꾸기' : '다크 모드 켜기');
      tt.title = PREFS.dark ? '라이트 모드' : '다크 모드';
      var ti = document.getElementById('themeIcon'); if (ti) ti.textContent = PREFS.dark ? '☀️' : '🌙';
    }
  }
  function toggleDark() {
    PREFS.dark = !PREFS.dark;
    savePrefs();
    applyPrefs();
    toast(PREFS.dark ? '🌙 다크(야간) 모드 — 밤에도 눈이 편해요' : '☀️ 라이트 모드');
  }
  function cycleFont() {
    PREFS.font = FONT_NEXT[PREFS.font] || 'base';
    savePrefs();
    applyPrefs();
    toast('🔠 글자크기 — ' + FONT_LONG[PREFS.font] + ' (' + ({ base: '100%', lg: '112%', xl: '124%' }[PREFS.font]) + ')');
  }

  /* ================= 2) 별표 저장소 ================= */
  var MARKS = loadJSON(MARKS_KEY, null);
  if (!MARKS || typeof MARKS !== 'object' || !MARKS.items || typeof MARKS.items !== 'object') MARKS = { v: 1, items: {}, updatedAt: 0 };
  function markCount() { return Object.keys(MARKS.items).length; }
  function isMarked(k) { return !!MARKS.items[k]; }
  function updateMarkCounts() {
    var n = markCount();
    $$('[data-g7t-mark-count]').forEach(function (el) { el.textContent = String(n); });
  }
  function toggleMark(k) {
    if (MARKS.items[k]) { delete MARKS.items[k]; toast('⭐ 별표를 풀었어요'); }
    else { MARKS.items[k] = Date.now(); toast('⭐ 별표로 저장했어요 — 별표 모아보기에서 바로 복습'); }
    MARKS.updatedAt = Date.now();
    saveJSON(MARKS_KEY, MARKS);
    updateMarkCounts();
    if (SHEET.open) {
      if (SHEET.mode === 'search') renderSearchOut();
      else if (SHEET.mode === 'marks' && !SHEET.quiz) paintBody();
      else if (SHEET.mode === 'marks' && SHEET.quiz) renderQuiz();
      else if (SHEET.mode === 'similar') paintBody();
    }
  }

  /* ================= 3) 데이터 — 5,085문항 지연 로드 ================= */
  var ITEMS = [], BY_KEY = Object.create(null), BY_SUBJ = Object.create(null);
  var LOADED = {}, LOAD_PROMISE = null, LOAD_DONE = false, LOAD_ERR = '';
  var STATS = null, STEM_MAP = null, BY_ID = Object.create(null);

  function originText(it) {
    if (it.s === 'mock') return '모의고사 ' + (it.round || '') + '회 ' + (it.no || '') + '번';
    if (it.year) return it.year + ' ' + (it.exam || '') + (it.book ? ' ' + it.book + '책형' : '') + ' · ' + (it.no || 0) + '번';
    return (it.exam || '기출') + ' · ' + (it.no || 0) + '번';
  }
  function buildHay(it) {
    return [it.name, it.year ? it.year + '년' : '', it.exam, it.book, it.no, it.unit, it.field, it.topic, it.diff,
      it.stem, it.choices.join(' '), it.ax, it.ar, it.an, it.ln, it.ex, (it.sol || []).join(' '), it.sr, it.pc].join(' ');
  }
  function ingest(sub, data) {
    var qs = [];
    if (sub.type === 'mock') {
      (data.rounds || []).forEach(function (r) {
        (r.questions || []).forEach(function (q) {
          var c = Object.assign({}, q);
          if (!c.r) c.r = r.round;
          qs.push(c);
        });
      });
    } else {
      qs = (data.questions || []).slice();
    }
    var added = 0;
    qs.forEach(function (q) {
      if (!q || !q.i) return;
      var it = {
        k: sub.key + ':' + q.i, s: sub.key, name: sub.name, icon: sub.icon,
        id: q.i, year: q.y || null, exam: q.e || (sub.type === 'mock' ? '모의고사' : ''), book: q.b ? String(q.b) : '', no: q.n || 0,
        round: q.r || null, unit: q.u || '', field: q.f || '', topic: q.t || '', diff: q.d || '',
        stem: q.s || '', choices: Array.isArray(q.c) ? q.c.slice() : [],
        a: q.a == null ? null : q.a, at: q.at || 'single',
        ar: q.ar != null ? String(q.ar) : '', an: q.an || '', ln: q.ln || '', ax: q.ax || '',
        img: q.img || '', sol: Array.isArray(q.sol) ? q.sol.slice() : null, ex: q.ex || '', sr: q.sr || '', pc: q.pc || '',
        hay: ''
      };
      it.hay = buildHay(it).toLowerCase();
      ITEMS.push(it);
      BY_KEY[it.k] = it;
      if (!BY_SUBJ[it.s]) BY_SUBJ[it.s] = [];
      BY_SUBJ[it.s].push(it);
      if (!BY_ID[it.id]) BY_ID[it.id] = [];
      BY_ID[it.id].push(it);
      added++;
    });
    STATS = null; STEM_MAP = null;
    return added;
  }
  function loadedNames() {
    return SUBJECTS.filter(function (s) { return LOADED[s.key]; }).length;
  }
  function loadAll() {
    if (LOAD_DONE) return Promise.resolve(true);
    if (LOAD_PROMISE) return LOAD_PROMISE;
    LOAD_ERR = '';
    var todo = SUBJECTS.filter(function (s) { return !LOADED[s.key]; });
    function fetchOne(sub, attempt) {
      return fetch(sub.file, { cache: 'force-cache' }).then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      }).then(function (d) {
        ingest(sub, d);
        LOADED[sub.key] = true;
        onDataProgress();
      }).catch(function (err) {
        if (attempt < 1) {
          return new Promise(function (res) { setTimeout(res, 700); }).then(function () { return fetchOne(sub, attempt + 1); });
        }
        LOAD_ERR += sub.name + ' ' + ((err && err.message) || err) + ' · ';
        throw err;
      });
    }
    var jobs = todo.map(function (sub) { return fetchOne(sub, 0); });
    LOAD_PROMISE = Promise.all(jobs).then(function () {
      LOAD_DONE = true; LOAD_PROMISE = null; onDataProgress(); return true;
    }).catch(function () {
      LOAD_PROMISE = null; onDataProgress(); return false;
    });
    return LOAD_PROMISE;
  }
  function loadHTML() {
    var n = loadedNames();
    if (LOAD_ERR) {
      return '<div class="g7t-empty"><b>문항 데이터를 불러오지 못했어요.</b><br>' + esc(LOAD_ERR) +
        '<br>인터넷 연결을 확인한 뒤 다시 시도해 주세요.<br><button type="button" class="g7t-abtn is-go" data-g7t-reload>🔄 다시 불러오기</button></div>';
    }
    var pct = Math.round(n / SUBJECTS.length * 100);
    return '<div class="g7t-empty"><b>5,085문항을 불러오는 중이에요…</b><br>' + n + ' / ' + SUBJECTS.length + '개 과목 · 잠시만요' +
      '<div class="g7t-loadbar"><i style="width:' + pct + '%"></i></div></div>';
  }
  function onDataProgress() {
    updateMarkCounts();
    if (!SHEET.open) return;
    if (SHEET.mode === 'search') { if ($('#g7tSearchInput')) renderSearchOut(); else paintBody(); }
    else if (SHEET.mode === 'marks' || SHEET.mode === 'stats' || SHEET.mode === 'similar') paintBody();
  }
  function ensureLoadedInSheet() {
    if (!LOAD_DONE && !LOAD_PROMISE) {
      loadAll().then(function () { /* onDataProgress 가 화면 갱신 */ });
    }
  }

  /* ================= 4) 문항 표시 헬퍼 ================= */
  function correctIdx(it) {
    var out = [];
    if (it.at === 'none') return out;
    var raw = it.at === 'multiple' ? String(it.ar != null && it.ar !== '' ? it.ar : (it.a == null ? '' : it.a)) : (Array.isArray(it.a) ? it.a.join(',') : String(it.a == null ? '' : it.a));
    raw.replace(/[0-9]+/g, function (d) {
      var n = parseInt(d, 10);
      if (n >= 1 && n <= it.choices.length && out.indexOf(n - 1) < 0) out.push(n - 1);
      return d;
    });
    return out.sort(function (a, b) { return a - b; });
  }
  function answerLabel(it) {
    var idx = correctIdx(it);
    if (it.at === 'none' || !idx.length) return '정답 없음';
    return idx.map(function (i) { return CIRCLED[i] || String(i + 1); }).join('');
  }
  function badgesHTML(it) {
    var h = '<span class="g7t-bdg subj">' + it.icon + ' ' + esc(it.name) + '</span>';
    h += '<span class="g7t-bdg">' + esc(originText(it)) + '</span>';
    if (it.unit) h += '<span class="g7t-bdg">단원 · ' + esc(it.unit) + '</span>';
    if (it.img) h += '<span class="g7t-bdg">🖼 이미지</span>';
    if (it.topic) h += '<span class="g7t-bdg">🎯 ' + esc(it.topic) + '</span>';
    return h;
  }
  function stemHTML(it) {
    var h = '';
    if (it.img) {
      h += '<img class="g7t-qimg" src="data/' + esc(it.img) + '" alt="문제 원본 이미지 (수식·그림 포함)" loading="lazy" decoding="async">';
      h += '<p class="g7t-qimg-note">수식·그림이 포함된 문제의 원본 이미지예요. 이미지가 발문과 보기를 모두 담고 있어요.</p>';
    } else if (it.stem) {
      h += '<p class="g7t-stem-full">' + escBr(it.stem) + '</p>';
    }
    return h;
  }
  function choicesHTML(it) {
    var idx = correctIdx(it);
    var h = '';
    it.choices.forEach(function (c, i) {
      var ans = idx.indexOf(i) >= 0;
      h += '<div class="g7t-choice' + (ans ? ' is-ans' : '') + '">' +
        '<span class="g7t-choice-n">' + (CIRCLED[i] || (i + 1)) + '</span>' +
        '<span class="g7t-choice-txt">' + escBr(c) + '</span>' +
        (ans ? '<span class="g7t-choice-tag">정답</span>' : '') + '</div>';
    });
    return h;
  }
  function notesHTML(it) {
    var h = '<p class="g7t-ansline">정답 <b>' + esc(answerLabel(it)) + '</b>';
    if (it.at === 'multiple') h += ' <span class="g7t-bdg">복수정답</span>';
    if (it.at === 'none') h += ' <span class="g7t-bdg">공식 최종정답표 · 정답 없음</span>';
    if (it.ar && it.at !== 'none') h += ' · 공식 표기 ' + esc(it.ar);
    if (it.ax) h += ' · 정답 보기 ' + esc(it.ax);
    h += '</p>';
    if (it.an) h += '<div class="g7t-note"><b>📌 정답 비고 (공식 최종정답표)</b>' + escBr(it.an) + '</div>';
    if (it.ln) h += '<div class="g7t-note is-law"><b>⚠️ 현행 법령 개정 주의</b>' + escBr(it.ln) + '</div>';
    if (it.ex) h += '<div class="g7t-note is-ex"><b>📘 해설</b>' + escBr(it.ex) + '</div>';
    if (it.sol && it.sol.length) h += '<div class="g7t-note is-ex is-sol"><b>📘 풀이</b><ol>' + it.sol.map(function (s) { return '<li>' + escBr(s) + '</li>'; }).join('') + '</ol></div>';
    if (it.sr) h += '<p class="g7t-src">근거: ' + esc(it.sr) + '</p>';
    if (it.pc) h += '<p class="g7t-src">판례: ' + esc(it.pc) + '</p>';
    return h;
  }
  function detailHTML(it, opts) {
    opts = opts || {};
    var star = isMarked(it.k);
    var h = '<div class="g7t-detail" data-g7t-detail="' + esc(it.k) + '">';
    h += stemHTML(it) + choicesHTML(it) + notesHTML(it);
    h += '<div class="g7t-act">' +
      '<button type="button" class="g7t-abtn is-star" data-g7t-star="' + esc(it.k) + '" aria-pressed="' + star + '" aria-label="별표 ' + (star ? '해제' : '저장') + '">⭐ ' + (star ? '별표 해제' : '별표 저장') + '</button>';
    if (!opts.noSim) h += '<button type="button" class="g7t-abtn is-sim" data-g7t-similar="' + esc(it.k) + '">🔁 유사 문제 추천</button>';
    h += '</div></div>';
    return h;
  }
  function previewStem(it, n) {
    var s = collapse(it.stem);
    if (!s) s = '(이미지 문항 — 열어서 원본 이미지 보기)';
    n = n || 118;
    return s.length > n ? s.slice(0, n - 1) + '…' : s;
  }
  function markStem(text, toks) {
    var s = esc(text);
    if (!toks || !toks.length) return s;
    toks.forEach(function (t) {
      if (!t) return;
      var et = esc(t).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      if (!et) return;
      try {
        var re = new RegExp(et, 'gi');
        s = s.replace(re, function (m) { return '<mark>' + m + '</mark>'; });
      } catch (e) { /* 무시 */ }
    });
    return s;
  }

  /* ================= 5) 검색 ================= */
  function searchMatches(q, filter) {
    var toks = String(q || '').trim().toLowerCase().split(/\s+/).filter(Boolean);
    var out = [];
    for (var i = 0; i < ITEMS.length; i++) {
      var it = ITEMS[i];
      if (filter && filter !== 'all' && it.s !== filter) continue;
      if (toks.length) {
        var ok = true;
        for (var j = 0; j < toks.length; j++) { if (it.hay.indexOf(toks[j]) < 0) { ok = false; break; } }
        if (!ok) continue;
      }
      out.push(it);
    }
    if (toks.length) {
      var low = {};
      out.forEach(function (it) {
        var st = it.stem.toLowerCase(), sc = 0;
        toks.forEach(function (t) {
          var p = 0, c = 0;
          while ((p = st.indexOf(t, p)) >= 0) { c++; p += t.length; }
          sc += c;
        });
        low[it.k] = sc;
      });
      var order = {};
      SUBJECTS.forEach(function (s, i) { order[s.key] = i; });
      out.sort(function (a, b) {
        return (low[b.k] - low[a.k]) || ((b.year || 0) - (a.year || 0)) || (order[a.s] - order[b.s]) || ((a.no || 0) - (b.no || 0));
      });
    } else {
      out.sort(function (a, b) { return ((b.year || 0) - (a.year || 0)) || ((b.round || 0) - (a.round || 0)) || ((a.no || 0) - (b.no || 0)); });
    }
    return out;
  }
  function cardHTML(it, toks, extraBadge) {
    var open = SHEET.openKey === it.k;
    var star = isMarked(it.k);
    var h = '<div class="g7t-item' + (open ? ' is-open' : '') + '" data-g7t-item="' + esc(it.k) + '">';
    h += '<button type="button" class="g7t-item-btn" data-g7t-open="' + esc(it.k) + '" aria-expanded="' + open + '">' +
      '<span class="g7t-item-top">' + badgesHTML(it) + (star ? '<span class="g7t-bdg star">⭐ 별표</span>' : '') + (extraBadge || '') + '</span>' +
      '<span class="g7t-item-stem">' + markStem(previewStem(it), toks) + '</span>' +
      '<span class="g7t-item-more">' + (open ? '접기 ▲' : '문항 · 정답 · 해설 보기 ▼') + '</span>' +
      '</button>';
    if (open) h += detailHTML(it);
    h += '</div>';
    return h;
  }
  function paintSearch() {
    var chips = [['all', '전체'], ['adminlaw', '행정법'], ['econ', '경제학'], ['adminsci', '행정학'], ['const', '헌법'], ['mock', '모의고사']];
    var h = '<div class="g7t-search-box">' +
      '<input type="search" id="g7tSearchInput" placeholder="예: 취소소송, 탄력성, 위헌, 동기부여" value="' + esc(SHEET.q) + '" autocomplete="off" enterkeyhint="search" aria-label="전 문항 키워드 검색">' +
      '<button type="button" class="g7t-search-go" data-g7t-go aria-label="검색 실행">🔎</button></div>' +
      '<div class="g7t-chips" role="group" aria-label="과목 필터">' +
      chips.map(function (c) {
        return '<button type="button" class="g7t-chip' + (SHEET.filter === c[0] ? ' is-on' : '') + '" data-g7t-sf="' + c[0] + '" aria-pressed="' + (SHEET.filter === c[0]) + '">' + c[1] + '</button>';
      }).join('') +
      '</div><div id="g7tResults" aria-live="polite"></div>';
    $('#g7tBody').innerHTML = h;
    var inp = $('#g7tSearchInput');
    if (inp) {
      inp.addEventListener('input', function () { SHEET.q = inp.value; scheduleSearch(); });
      inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); SHEET.q = inp.value; renderSearchOut(); } });
    }
    renderSearchOut();
  }
  var searchTimer = null;
  function scheduleSearch() {
    if (searchTimer) clearTimeout(searchTimer);
    searchTimer = setTimeout(function () { if (SHEET.open && SHEET.mode === 'search') renderSearchOut(); }, 110);
  }
  function renderSearchOut() {
    var out = $('#g7tResults');
    if (!out) return;
    if (!LOAD_DONE && !ITEMS.length) { out.innerHTML = loadHTML(); return; }
    var q = String(SHEET.q || '').trim();
    var filter = SHEET.filter || 'all';
    var toks = q.toLowerCase().split(/\s+/).filter(Boolean);
    var loadingNote = LOAD_DONE ? '' : ' · 문항 불러오는 중 ' + loadedNames() + '/' + SUBJECTS.length;
    if (!q && filter === 'all') {
      out.innerHTML = '<div class="g7t-res-info">총 <b>' + fmtNum(ITEMS.length) + '</b>문항 탑재 — 검색어를 입력하세요' + loadingNote + '</div>' +
        '<div class="g7t-empty"><b>5,085문항 전체에서 바로 찾아줘요.</b><br>발문 · 보기 · 단원 · 해설 · 연도까지 한 번에 검색해요.<br>' +
        '<div class="g7t-kw" style="justify-content:center;margin-top:8px">' +
        TERM_SUGGEST.map(function (t) { return '<button type="button" data-g7t-term="' + esc(t) + '">' + esc(t) + '</button>'; }).join('') +
        '</div></div>';
      return;
    }
    var list = searchMatches(q, filter);
    var shown = list.slice(0, 40);
    var h = '<div class="g7t-res-info">' + (q ? '“' + esc(q) + '” ' : '') + '결과 <b>' + fmtNum(list.length) + '</b>문항' +
      (list.length > shown.length ? ' · 상위 ' + shown.length + '문항 표시(검색어를 좁혀 보세요)' : '') + loadingNote + '</div>';
    if (!list.length) {
      out.innerHTML = h + '<div class="g7t-empty"><b>검색 결과가 없어요.</b><br>짧은 낱말(예: 취소소송, 탄력성, 위헌, 동기부여)로 다시 찾아보세요.</div>';
      return;
    }
    h += shown.map(function (it) { return cardHTML(it, toks, ''); }).join('');
    if (list.length > shown.length) h += '<div class="g7t-empty">상위 ' + shown.length + '문항만 보여요 · 검색어를 더 좁히면 정확히 찾아요</div>';
    out.innerHTML = h;
  }

  /* ================= 6) 유사 문제 (2-gram Jaccard 경량 이식) ================= */
  var STOP_RE = /(다음\s*설명으로|설명으로\s*옳지\s*않은\s*것은|옳지\s*않은\s*것은|옳은\s*것은|관한\s*설명으로|대한\s*설명으로|다음\s*중|가장\s*적절한\s*것은|해당하지\s*않는\s*것은|틀린\s*것은|것만을\s*모두\s*고르면|모두\s*고르면|고르시오)/g;
  function simTokens(text) {
    var t = String(text || '').replace(STOP_RE, ' ').toLowerCase();
    var words = t.match(/[0-9a-z가-힣]+/g) || [];
    var set = Object.create(null), keys = [];
    for (var i = 0; i < words.length; i++) {
      var w = words[i];
      if (w.length < 2) continue;
      if (w.length <= 8 && !set[w]) { set[w] = 1; keys.push(w); }
      var max = Math.min(w.length - 1, 40);
      for (var j = 0; j < max; j++) {
        var bg = w.slice(j, j + 2);
        if (!set[bg]) { set[bg] = 1; keys.push(bg); }
      }
    }
    return { set: set, keys: keys, size: keys.length };
  }
  function ensureSim(item) {
    if (!item._sim) item._sim = simTokens(item.stem);
    return item._sim;
  }
  function simScore(a, b) {
    if (!a.size || !b.size) return 0;
    var small = a.size < b.size ? a : b, big = a.size < b.size ? b : a;
    var inter = 0;
    for (var i = 0; i < small.keys.length; i++) { if (big.set[small.keys[i]]) inter++; }
    if (!inter) return 0;
    return inter / (a.size + b.size - inter);
  }
  function similarTo(origin, limit) {
    limit = limit || 3;
    var a = ensureSim(origin);
    var okey = origin.k || '';
    var onorm = normStem(origin.stem);
    var sameSubj = origin.s === 'adminlaw' ? { adminlaw: 1, mock: 1 } : (origin.s === 'mock' ? { mock: 1, adminlaw: 1 } : null);
    var primary = [], others = [];
    for (var i = 0; i < ITEMS.length; i++) {
      var it = ITEMS[i];
      if (okey && it.k === okey) continue;
      if (onorm && normStem(it.stem) === onorm && (!origin.choices || !origin.choices.length || it.choices.length === origin.choices.length)) continue;
      var b = ensureSim(it);
      var jac = simScore(a, b);
      if (!jac) continue;
      var sc = jac + ((origin.unit && it.unit && origin.unit === it.unit) ? 0.06 : 0) + ((origin.topic && it.topic && origin.topic === it.topic) ? 0.03 : 0);
      var rec = { it: it, score: sc, jac: jac };
      if (sameSubj ? sameSubj[it.s] : (it.s === origin.s)) primary.push(rec);
      else others.push(rec);
    }
    function byScore(x, y) { return y.score - x.score; }
    primary.sort(byScore); others.sort(byScore);
    var out = primary.filter(function (r) { return r.jac >= 0.045; }).slice(0, limit);
    if (out.length < limit) {
      var have = {};
      out.forEach(function (r) { have[r.it.k] = 1; });
      others.filter(function (r) { return r.jac >= 0.10 && !have[r.it.k]; }).slice(0, limit - out.length).forEach(function (r) { out.push(r); });
    }
    if (out.length < 2 && primary.length > out.length) {
      primary.forEach(function (r) { if (out.length < limit && out.indexOf(r) < 0 && r.jac >= 0.02) out.push(r); });
    }
    return out;
  }

  /* ================= 7) 별표 모아보기 · 바로 복습 ================= */
  function paintMarks() {
    var body = $('#g7tBody');
    if (SHEET.quiz) { renderQuiz(); return; }
    if (!LOAD_DONE && !ITEMS.length) { body.innerHTML = loadHTML(); return; }
    var keys = Object.keys(MARKS.items).sort(function (a, b) { return (MARKS.items[b] || 0) - (MARKS.items[a] || 0); });
    var list = keys.map(function (k) { return BY_KEY[k]; }).filter(Boolean);
    if (!list.length) {
      body.innerHTML = '<div class="g7t-empty"><b>아직 별표한 문항이 없어요.</b><br>검색 결과나 유사 문제에서 <b>⭐ 별표 저장</b>을 누르면 여기에 모여요.<br>' +
        '<div class="g7t-kw" style="justify-content:center;margin-top:8px"><button type="button" data-g7t-tab="search">🔎 문항 검색하러 가기</button></div></div>';
      return;
    }
    var h = '<div class="g7t-marks-head"><div>⭐ 별표 <b>' + list.length + '</b>문항<small>이 기기에만 저장 · 최근 별표 순</small></div>' +
      '<button type="button" class="g7t-abtn is-go" data-g7t-quiz-start>▶ 바로 복습</button></div>';
    h += list.map(function (it) { return cardHTML(it, [], ''); }).join('');
    body.innerHTML = h;
  }
  function startQuiz() {
    var keys = Object.keys(MARKS.items).sort(function (a, b) { return (MARKS.items[b] || 0) - (MARKS.items[a] || 0); }).filter(function (k) { return !!BY_KEY[k]; });
    if (!keys.length) { toast('별표한 문항이 없어요'); return; }
    SHEET.quiz = { keys: keys, i: 0, picked: [], checked: false, ok: 0, done: false };
    SHEET.openKey = null;
    paintBody();
    var b = $('#g7tBody'); if (b) b.scrollTop = 0;
  }
  function renderQuiz() {
    var body = $('#g7tBody'), q = SHEET.quiz;
    if (!q) { paintBody(); return; }
    if (q.done) {
      body.innerHTML = '<div class="g7t-quiz-fb ' + (q.ok * 2 >= q.keys.length ? 'is-ok' : 'is-ng') + '" id="g7tQuiz">' +
        '<strong>🎉 별표 바로 복습 완료</strong><br>' + q.keys.length + '문항 중 <b>' + q.ok + '문항</b> 정답' +
        (q.noneCount ? ' · 정답 없음 ' + q.noneCount + '문항은 공식 정답표 확인' : '') + '</div>' +
        '<div class="g7t-act"><button type="button" class="g7t-abtn is-go" data-g7t-quiz-restart>🔄 다시 복습</button>' +
        '<button type="button" class="g7t-abtn" data-g7t-quiz-exit>← 별표 목록으로</button></div>';
      return;
    }
    var it = BY_KEY[q.keys[q.i]];
    if (!it) { q.i++; if (q.i >= q.keys.length) q.done = true; return renderQuiz(); }
    var idx = correctIdx(it);
    var multiple = it.at === 'multiple';
    var none = it.at === 'none';
    var total = q.keys.length;
    var h = '<div class="g7t-quiz-top" id="g7tQuiz"><span>⭐ 별표 바로 복습 · ' + (q.i + 1) + ' / ' + total + '</span>' +
      '<button type="button" class="g7t-abtn" data-g7t-quiz-exit>그만하기</button></div>' +
      '<div class="g7t-quiz-prog"><i style="width:' + Math.round((q.i) / total * 100) + '%"></i></div>';
    h += '<div class="g7t-item is-open"><div class="g7t-item-top">' + badgesHTML(it) + '</div>';
    h += stemHTML(it);
    if (none) {
      h += '<p class="g7t-stem-full" style="font-size:12px;color:var(--ink-2)">이 문항은 공식 최종정답표에 ‘정답 없음’으로 표기된 문항이에요. ①~⑤를 모두 검토한 뒤 정답 확인을 눌러요.</p>';
    }
    if (it.img) {
      /* 이미지 문항은 선택지만 버튼으로 */
    }
    it.choices.forEach(function (c, i) {
      var cls = 'g7t-quiz-choice';
      var answered = q.checked;
      if (answered) {
        if (idx.indexOf(i) >= 0) cls += ' is-ans';
        else if (q.picked.indexOf(i) >= 0) cls += ' is-wrong';
      } else if (q.picked.indexOf(i) >= 0) cls += ' is-pick';
      h += '<button type="button" class="' + cls + '" data-g7t-pick="' + i + '"' + (answered || none ? ' disabled' : '') + '>' +
        '<span class="g7t-choice-n">' + (CIRCLED[i] || (i + 1)) + '</span><span class="g7t-choice-txt">' + escBr(c) + '</span></button>';
    });
    if (multiple && !q.checked) {
      h += '<div class="g7t-act"><button type="button" class="g7t-abtn is-go" data-g7t-quiz-check' + (q.picked.length ? '' : ' disabled') + '>복수정답 — 채점하기</button></div>';
    }
    if (none && !q.checked) {
      h += '<div class="g7t-act"><button type="button" class="g7t-abtn is-go" data-g7t-quiz-check>정답 확인</button></div>';
    }
    if (q.checked) {
      var ok = q.lastOk;
      h += '<div class="g7t-quiz-fb ' + (ok ? 'is-ok' : 'is-ng') + '"><strong>' + (none ? '📌 공식 정답표상 ‘정답 없음’ 문항이에요.' : (ok ? '✅ 정답이에요!' : '❌ 아쉬워요 — 정답은 ' + esc(answerLabel(it)) + '예요.')) + '</strong></div>';
      h += notesHTML(it);
      h += '<div class="g7t-act"><button type="button" class="g7t-abtn is-go" data-g7t-quiz-next>' + (q.i + 1 >= total ? '복습 결과 보기 →' : '다음 문항 →') + '</button>' +
        '<button type="button" class="g7t-abtn is-star" data-g7t-star="' + esc(it.k) + '" aria-pressed="' + isMarked(it.k) + '">⭐ ' + (isMarked(it.k) ? '별표 해제' : '별표 저장') + '</button></div>';
    }
    h += '</div>';
    body.innerHTML = h;
  }

  /* ================= 8) 출제 · 키워드 모아보기 ================= */
  function computeStats() {
    var st = {
      total: 0, bySubj: {}, byExam: {}, byYear: {}, units: {}, laws: {}, pairs: {}, mockCount: 0, official: 0
    };
    var order = {};
    SUBJECTS.forEach(function (s, i) { order[s.key] = i; });
    var quoteRe = /[｢「『]([^｣」』]{1,30})[｣」』]/g;
    var pairRe = /([가-힣]{2,16}법)\s*제\s*(\d+)\s*조/g;
    var pairStop = { '보호법': 1, '직무집행법': 1 };
    ITEMS.forEach(function (it) {
      st.total++;
      st.bySubj[it.s] = (st.bySubj[it.s] || 0) + 1;
      if (it.s === 'mock') { st.mockCount++; st.byExam['모의고사'] = (st.byExam['모의고사'] || 0) + 1; }
      else {
        st.official++;
        var ex = it.exam || '기타';
        st.byExam[ex] = (st.byExam[ex] || 0) + 1;
        if (it.year) st.byYear[it.year] = (st.byYear[it.year] || 0) + 1;
      }
      if (!st.units[it.s]) st.units[it.s] = {};
      var u = it.unit || '미분류';
      st.units[it.s][u] = (st.units[it.s][u] || 0) + 1;

      /* 발문·보기 + 해설(ex)·풀이(sol)·근거 조문(sr) 원문까지 함께 집계 */
      var txt = it.stem + ' ' + it.choices.join(' ') + ' ' + (it.ex || '') + ' ' + (it.sol ? it.sol.join(' ') : '') + ' ' + (it.sr || '');
      var seen = {};
      var m;
      quoteRe.lastIndex = 0;
      while ((m = quoteRe.exec(txt))) {
        var nm = collapse(m[1]);
        if (nm.length < 2 || nm.length > 30) continue;
        if (!/(법|법률|령|규칙|조약)$/.test(nm) && nm.indexOf('법') < 0) continue;
        if (seen['q:' + nm]) continue;
        seen['q:' + nm] = 1;
        st.laws[nm] = (st.laws[nm] || 0) + 1;
      }
      pairRe.lastIndex = 0;
      while ((m = pairRe.exec(txt))) {
        var ln = m[1];
        if (pairStop[ln]) continue;
        var key = ln + ' 제' + m[2] + '조';
        if (seen['p:' + key]) continue;
        seen['p:' + key] = 1;
        st.pairs[key] = (st.pairs[key] || 0) + 1;
      }
    });
    function topObj(o, n) {
      return Object.keys(o).map(function (k) { return { name: k, n: o[k] }; })
        .sort(function (a, b) { return b.n - a.n || a.name.localeCompare(b.name, 'ko'); }).slice(0, n);
    }
    st.lawTop = topObj(st.laws, 14);
    st.pairTop = topObj(st.pairs, 8);
    st.subjList = SUBJECTS.map(function (s) { return { key: s.key, name: s.name, icon: s.icon, n: st.bySubj[s.key] || 0 }; }).sort(function (a, b) { return order[a.key] - order[b.key]; });
    st.examList = EXAM_ORDER.filter(function (e) { return st.byExam[e]; }).map(function (e) { return { name: e, n: st.byExam[e] }; });
    Object.keys(st.byExam).forEach(function (e) { if (EXAM_ORDER.indexOf(e) < 0) st.examList.push({ name: e, n: st.byExam[e] }); });
    st.yearList = Object.keys(st.byYear).map(function (y) { return { name: y, n: st.byYear[y] }; }).sort(function (a, b) { return b.name - a.name; });
    st.unitTop = {};
    SUBJECTS.forEach(function (s) {
      st.unitTop[s.key] = topObj(st.units[s.key] || {}, 6);
    });
    return st;
  }
  function barsHTML(rows, cls) {
    var max = 1;
    rows.forEach(function (r) { if (r.n > max) max = r.n; });
    return rows.map(function (r) {
      var w = Math.max(3, Math.round(r.n / max * 100));
      return '<div class="g7t-bar-row"><span>' + esc(r.label || r.name) + '</span>' +
        '<span class="g7t-bar ' + (cls || '') + '"><i style="width:' + w + '%"></i></span>' +
        '<b>' + fmtNum(r.n) + '</b></div>';
    }).join('');
  }
  function paintStats() {
    var body = $('#g7tBody');
    if (!LOAD_DONE && !ITEMS.length) { body.innerHTML = loadHTML(); return; }
    if (!STATS) STATS = computeStats();
    var st = STATS;
    var h = '<div class="g7t-stat-hero" id="g7tStats">총 <b>' + fmtNum(st.total) + '</b>문항 실제 탑재 데이터 집계' +
      '<small>공식 기출 ' + fmtNum(st.official) + ' + 자체 모의 ' + fmtNum(st.mockCount) + ' · 2026-12-26 탑재본 원문에서 직접 계산 · 추정치 0</small></div>';

    h += '<section class="g7t-stat-sec"><h3>📚 과목별 문항 수<small>과목 칩을 누르면 그 과목만 검색</small></h3>' +
      barsHTML(st.subjList.map(function (s) { return { name: s.icon + ' ' + s.name, n: s.n, key: s.key }; }), '') + '</section>';

    h += '<section class="g7t-stat-sec"><h3>🏛️ 시행별 분포<small>공식 기출 + 자체 모의</small></h3>' +
      barsHTML(st.examList, 'is-gold') + '</section>';

    h += '<section class="g7t-stat-sec"><h3>📅 연도별 출제 문항<small>공식 기출 ' + fmtNum(st.official) + '문항</small></h3>' +
      barsHTML(st.yearList.map(function (y) { return { name: y.name + '년', n: y.n }; }), 'is-lav') + '</section>';

    h += '<section class="g7t-stat-sec"><h3>🧭 단원별 출제 Top<small>과목마다 많이 나온 단원 Top 6</small></h3>';
    SUBJECTS.forEach(function (s) {
      var rows = st.unitTop[s.key] || [];
      h += '<div class="g7t-unit-sub">' + s.icon + ' ' + s.name + '</div><ol class="g7t-unit-list">';
      rows.forEach(function (r, i) {
        h += '<li><span>' + (i + 1) + '. ' + esc(r.name) + '</span><b>' + fmtNum(r.n) + '문항</b></li>';
      });
      h += '</ol>';
    });
    h += '</section>';

    h += '<section class="g7t-stat-sec"><h3>📜 자주 나오는 핵심 법령 Top ' + st.lawTop.length + '<small>발문·보기·해설에서 ｢법령명｣으로 인용된 문항 수 · 누르면 검색</small></h3>' +
      '<div class="g7t-kw">' + st.lawTop.map(function (l) {
        return '<button type="button" data-g7t-term="' + esc(l.name) + '">' + esc(l.name) + ' <b>' + fmtNum(l.n) + '</b></button>';
      }).join('') + '</div></section>';

    h += '<section class="g7t-stat-sec"><h3>⚖️ 법령·조문 함께 인용 Top ' + st.pairTop.length + '<small>“○○법 제N조” 형태로 원문에 나온 문항 수 · 누르면 검색</small></h3>' +
      '<div class="g7t-kw">' + st.pairTop.map(function (p) {
        var law = p.name.split(' 제')[0];
        return '<button type="button" data-g7t-term="' + esc(law) + '">' + esc(p.name) + ' <b>' + fmtNum(p.n) + '</b></button>';
      }).join('') + '</div></section>';

    h += '<p class="g7t-src" style="margin-top:8px">※ 모든 수치는 wangpro.kr/gosi7/data 의 탑재 JSON 5,085문항을 브라우저에서 직접 세어 표시합니다. 서버 전송 0건.</p>';
    body.innerHTML = h;
  }

  /* ================= 9) 시트(모달) 엔진 ================= */
  var MASK = null;
  var SHEET = {
    open: false, mode: 'search', q: '', filter: 'all', openKey: null,
    simOrigin: null, simBack: null, quiz: null
  };
  function ensureMask() {
    if (MASK) return MASK;
    MASK = document.createElement('div');
    MASK.className = 'g7t-mask';
    MASK.id = 'g7tMask';
    MASK.innerHTML = '<div class="g7t-sheet" id="g7tSheet" role="dialog" aria-modal="true" aria-labelledby="g7tTitle">' +
      '<div class="g7t-head">' +
      '<button type="button" class="g7t-x" data-g7t-close aria-label="닫기">✕</button>' +
      '<span class="g7t-kicker">🧰 수험생 도구</span>' +
      '<h2 class="g7t-title" id="g7tTitle"></h2>' +
      '<p class="g7t-sub" id="g7tSub"></p>' +
      '<div class="g7t-tabs" role="tablist" aria-label="수험생 도구 탭">' +
      '<button type="button" class="g7t-tab" role="tab" data-g7t-tab="search">🔎 검색</button>' +
      '<button type="button" class="g7t-tab" role="tab" data-g7t-tab="marks">⭐ 별표 <b data-g7t-mark-count>0</b></button>' +
      '<button type="button" class="g7t-tab" role="tab" data-g7t-tab="stats">📊 출제·키워드</button>' +
      '</div></div>' +
      '<div class="g7t-body" id="g7tBody"></div>' +
      '<div class="g7t-foot" id="g7tFoot"><button type="button" data-g7t-close>닫기</button>' +
      '<button type="button" class="primary" data-g7t-close>공부 이어하기</button></div>' +
      '</div>';
    document.body.appendChild(MASK);
    MASK.addEventListener('click', function (e) { if (e.target === MASK) closeSheet(); });
    return MASK;
  }
  function paintHeader() {
    var title = '', sub = '';
    if (SHEET.mode === 'search') {
      title = '🔎 <em>전 문항 키워드 검색</em>';
      sub = '공식 기출 4,835 + 모의 250 = 5,085문항 — 발문·보기·단원·해설·연도까지 한 번에 찾아요';
    } else if (SHEET.mode === 'marks') {
      title = '⭐ <em>별표 문항 모아보기</em>';
      sub = '내가 별표한 문항만 모아서 바로 복습 — 이 기기에만 저장돼요';
    } else if (SHEET.mode === 'stats') {
      title = '📊 <em>출제 · 키워드 모아보기</em>';
      sub = '실제 탑재 5,085문항 원문에서 직접 집계 — 추정·허위 수치 0';
    } else {
      title = '🔁 <em>유사 문제 추천</em>';
      sub = '발문 키워드가 겹치는 기출 문항을 원탭으로 열어 바로 복습';
    }
    var t = $('#g7tTitle'), s = $('#g7tSub');
    if (t) t.innerHTML = title;
    if (s) s.textContent = sub;
    $$('.g7t-tab', MASK).forEach(function (b) {
      var on = b.getAttribute('data-g7t-tab') === SHEET.mode;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-selected', String(on));
    });
    updateMarkCounts();
  }
  function paintBody() {
    if (!SHEET.open) return;
    if (SHEET.mode === 'search') { if ($('#g7tSearchInput')) renderSearchOut(); else paintSearch(); }
    else if (SHEET.mode === 'marks') paintMarks();
    else if (SHEET.mode === 'stats') paintStats();
    else if (SHEET.mode === 'similar') paintSimilar();
    var body = $('#g7tBody'); if (body) body.scrollTop = 0;
  }
  function openSheet(mode, opts) {
    ensureMask();
    opts = opts || {};
    SHEET.open = true;
    SHEET.mode = mode;
    SHEET.quiz = null;
    SHEET.openKey = null;
    if (opts.q != null) SHEET.q = opts.q;
    if (opts.filter) SHEET.filter = opts.filter;
    if (mode === 'similar') { SHEET.simOrigin = opts.origin || null; SHEET.simBack = opts.back || null; SHEET.simResolve = opts.resolver || null; }
    MASK.classList.add('open');
    document.documentElement.classList.add('g7t-lock');
    paintHeader();
    paintBody();
    if (mode === 'search') {
      setTimeout(function () { var i = $('#g7tSearchInput'); if (i) { try { i.focus({ preventScroll: true }); } catch (e) {} } }, 30);
    }
    ensureLoadedInSheet();
  }
  function closeSheet() {
    if (!MASK) return;
    SHEET.open = false;
    SHEET.quiz = null;
    SHEET.openKey = null;
    SHEET.simResolve = null;
    MASK.classList.remove('open');
    document.documentElement.classList.remove('g7t-lock');
  }
  function switchMode(mode, opts) {
    SHEET.mode = mode;
    SHEET.quiz = null;
    SHEET.openKey = null;
    SHEET.simResolve = null;
    if (opts && opts.q != null) SHEET.q = opts.q;
    paintHeader();
    paintBody();
    if (mode === 'search') setTimeout(function () { var i = $('#g7tSearchInput'); if (i) { try { i.focus({ preventScroll: true }); } catch (e) {} } }, 30);
    ensureLoadedInSheet();
  }

  /* ================= 10) 유사 문제 시트 ================= */
  function paintSimilar() {
    var body = $('#g7tBody');
    var origin = SHEET.simOrigin;
    if (!origin) { body.innerHTML = '<div class="g7t-empty">유사 문제를 찾을 원문이 없어요.</div>'; return; }
    if (!LOAD_DONE && !ITEMS.length) { body.innerHTML = loadHTML(); return; }
    /* 결과·오답 화면에서 넘어온 원문은 데이터 로드 뒤 다시 정확히 찾아 연결한다 */
    if (SHEET.simResolve && ITEMS.length) {
      try {
        var rr = SHEET.simResolve();
        if (rr && rr.k) { SHEET.simOrigin = rr; origin = rr; SHEET.simResolve = null; }
      } catch (e) { /* 무시 */ }
    }
    var list = similarTo(origin, 3);
    var backLabel = SHEET.simBack === 'search' ? '← 검색 결과로' : (SHEET.simBack === 'marks' ? '← 별표 목록으로' : '✕ 닫기');
    var h = '<div class="g7t-act" style="margin:0 0 8px"><button type="button" class="g7t-abtn is-go" data-g7t-back>' + backLabel + '</button></div>';
    h += '<div class="g7t-origin-card"><b>🔎 원문 문항</b>' +
      (origin.name ? '<span class="g7t-bdg subj">' + (origin.icon || '') + ' ' + esc(origin.name) + '</span> ' : '') +
      (origin.k ? '<span class="g7t-bdg">' + esc(originText(origin)) + '</span> ' : '') +
      (origin.unit ? '<span class="g7t-bdg">단원 · ' + esc(origin.unit) + '</span>' : '') +
      '<div style="margin-top:5px">' + escBr(collapse(origin.stem).slice(0, 150) + (collapse(origin.stem).length > 150 ? '…' : '') || '(이미지 문항)') + '</div></div>';
    h += '<div class="g7t-sim-head"><span>🔁 비슷한 기출 ' + list.length + '문항</span><small>발문 키워드 겹침 순 · 누르면 정답·해설</small></div>';
    if (!list.length) {
      h += '<div class="g7t-empty"><b>비슷한 문항을 찾지 못했어요.</b><br>문항이 짧거나 이미지 전용인 경우일 수 있어요.</div>';
    } else {
      h += list.map(function (r) {
        var it = r.it;
        var pct = Math.max(1, Math.round(r.jac * 100));
        return cardHTML(it, [], '<span class="g7t-bdg sim">🔁 겹침 ' + pct + '%</span>');
      }).join('');
    }
    body.innerHTML = h;
  }

  /* ================= 11) CBT 결과 · 오답 화면에 [유사 문제 추천] 붙이기 ================= */
  function buildStemMap() {
    if (STEM_MAP) return STEM_MAP;
    STEM_MAP = Object.create(null);
    ITEMS.forEach(function (it) {
      var k = normStem(it.stem);
      if (k && !STEM_MAP[k]) STEM_MAP[k] = it;
    });
    return STEM_MAP;
  }
  function findByOriginTxt(subjName, originTxt) {
    var sKey = SUBJ_NAME_TO_KEY[subjName] || null;
    var m = /^모의고사\s*(\d+)회\s*(\d+)번/.exec(originTxt || '');
    if (m) {
      var r = Number(m[1]), no = Number(m[2]);
      var pool = BY_SUBJ.mock || [];
      for (var i = 0; i < pool.length; i++) if (pool[i].round === r && pool[i].no === no) return pool[i];
      return null;
    }
    var m2 = /^(\d{4})\s+(.*?)\s*·\s*(\d+)번/.exec(originTxt || '');
    if (m2) {
      var year = Number(m2[1]), rest = m2[2], qno = Number(m2[3]);
      var book = '';
      var bm = /([A-Za-z가-힣])\s*책형\s*$/.exec(rest);
      if (bm) { book = bm[1]; rest = rest.replace(/\s*[A-Za-z가-힣]\s*책형\s*$/, ''); }
      var pools = sKey ? [BY_SUBJ[sKey] || []] : [];
      if (sKey === 'adminlaw') pools.push(BY_SUBJ.mock || []);
      if (!sKey) pools = SUBJECTS.map(function (s) { return BY_SUBJ[s.key] || []; });
      for (var p = 0; p < pools.length; p++) {
        for (var j = 0; j < pools[p].length; j++) {
          var it = pools[p][j];
          if (it.year === year && it.no === qno && (!rest || it.exam === rest) && (!book || it.book === book)) return it;
        }
      }
    }
    return null;
  }
  function originFromReviewItem(el) {
    var stemEl = el.querySelector('.cbt-rv-stem');
    var stem = stemEl ? stemEl.textContent : '';
    var subjName = '', originTxt = '', unit = '';
    $$('.cbt-rv-meta .cbt-meta-chip', el).forEach(function (c) {
      var t = c.textContent.trim();
      if (c.classList.contains('is-emerald')) subjName = t;
      else if (c.classList.contains('is-gold')) originTxt = t;
      else if (t.indexOf('단원') === 0) unit = t.replace(/^단원\s*·\s*/, '');
    });
    /* 출처 칩(연도·직렬·책형·번호 / 모의고사 회차·번호)으로 먼저 정확히 찾고, 실패하면 발문으로 찾는다 */
    var it2 = findByOriginTxt(subjName, originTxt);
    if (it2) return it2;
    if (stem) {
      var hit = buildStemMap()[normStem(stem)];
      if (hit) return hit;
    }
    return { k: null, s: SUBJ_NAME_TO_KEY[subjName] || null, name: subjName || '기출', icon: '🔎', stem: stem || originTxt, choices: [], unit: unit || '' };
  }
  function originFromWrongItem(el) {
    var wkey = el.getAttribute('data-wkey') || '';
    if (wkey && BY_KEY[wkey]) return BY_KEY[wkey];
    var id = wkey.indexOf(':') >= 0 ? wkey.slice(wkey.indexOf(':') + 1) : wkey;
    if (id && BY_ID[id]) {
      if (BY_ID[id].length === 1) return BY_ID[id][0];
      var pref = wkey.split(':')[0];
      for (var i = 0; i < BY_ID[id].length; i++) if (BY_ID[id][i].s === pref) return BY_ID[id][i];
      if (BY_ID[id].some(function (x) { return x.s === 'mock'; })) return BY_ID[id].filter(function (x) { return x.s === 'mock'; })[0];
      return BY_ID[id][0];
    }
    var stem = (el.querySelector('.cbt-wrong-stem') || {}).textContent || '';
    if (stem) {
      var ns = normStem(stem).replace(/…$/, '');
      var map = buildStemMap();
      var keys = Object.keys(map);
      for (var k = 0; k < keys.length; k++) { if (keys[k].indexOf(ns) === 0) return map[keys[k]]; }
    }
    var subjBadge = (el.querySelector('.cbt-wrong-unit') || {}).textContent || '';
    var unit = subjBadge.replace(/^단원\s*·\s*/, '');
    return { k: null, s: null, name: '기출', icon: '🔎', stem: stem || '(이미지 문항)', choices: [], unit: unit };
  }
  function openSimilarFromItem(origin, back, resolver) {
    if (!origin) return;
    openSheet('similar', { origin: origin, back: back || null, resolver: resolver || null });
  }
  function augmentReviewList() {
    var items = $$('#resReviewList .cbt-review-item');
    if (!items.length) return;
    items.forEach(function (el) {
      if (el.querySelector('.g7t-inline-actions')) return;
      var body = el.querySelector('.cbt-review-body');
      if (!body) return;
      var wrap = document.createElement('div');
      wrap.className = 'g7t-inline-actions';
      var qid0 = el.getAttribute('data-qid') || '';
      var tbHtml = (qid0 && window.TBRef && window.TBRef.btn) ? window.TBRef.btn(qid0) : '';
      wrap.innerHTML = tbHtml + '<button type="button" class="g7t-sim-btn" data-g7t="sim-cbt">🔁 유사 문제 추천 — 비슷한 기출 바로 복습</button>';
      var anchor = body.querySelector('.cbt-rv-ansline');
      if (anchor && anchor.nextSibling) body.insertBefore(wrap, anchor.nextSibling);
      else body.appendChild(wrap);
    });
  }
  function augmentWrongList() {
    var items = $$('#cbtWrongList .cbt-wrong-item');
    if (!items.length) return;
    items.forEach(function (el) {
      if (el.querySelector('.g7t-inline-actions')) return;
      var wrap = document.createElement('div');
      wrap.className = 'g7t-inline-actions';
      wrap.innerHTML = '<button type="button" class="g7t-sim-btn" data-g7t="sim-wrong">🔁 유사 문제 추천 — 비슷한 기출 바로 복습</button>';
      el.appendChild(wrap);
    });
  }
  var augTimer = null;
  function scheduleAugment() {
    if (augTimer) clearTimeout(augTimer);
    augTimer = setTimeout(function () { augmentReviewList(); augmentWrongList(); }, 30);
  }
  function watchLists() {
    var targets = [$('#resReviewList'), $('#cbtWrongList')].filter(Boolean);
    if (window.MutationObserver) {
      var mo = new MutationObserver(function () { scheduleAugment(); });
      targets.forEach(function (t) { mo.observe(t, { childList: true }); });
    }
    scheduleAugment();
    /* 화면 전환·모드 변경 뒤에도 다시 한 번 */
    document.addEventListener('click', function (e) {
      if (e.target && e.target.closest && e.target.closest('#cbtStartBtn, #resBackSetup, #cbtSubmitBtn, #cbtSubmitBtn2, [data-cbtw], [data-wfilter], #dvBack, .foot-link')) scheduleAugment();
    }, true);
  }

  /* ================= 12) 클릭 · 키보드 위임 ================= */
  function syncPrefsFromStorage() {
    var p = loadJSON(PREFS_KEY, null) || {};
    PREFS.dark = !!p.dark;
    PREFS.font = (p.font === 'lg' || p.font === 'xl') ? p.font : 'base';
    applyPrefs();
  }
  function onDocClick(e) {
    var el = e.target;
    if (!el || !el.closest) return;
    var t;

    /* cbt.html 머리글의 자체 🌙 버튼: cbt.js 가 먼저 처리한 뒤(버블 단계) 저장값을 다시 읽어 동기화 */
    if (el.closest('#themeToggle')) { syncPrefsFromStorage(); return; }

    /* 도구 바 */
    if ((t = el.closest('[data-g7t-bar]'))) {
      var act = t.getAttribute('data-g7t-bar');
      if (act === 'search') openSheet('search');
      else if (act === 'marks') openSheet('marks');
      else if (act === 'stats') openSheet('stats');
      else if (act === 'dark') toggleDark();
      else if (act === 'font') cycleFont();
      return;
    }
    /* 결과·오답 화면의 유사 문제 버튼 */
    if ((t = el.closest('[data-g7t="sim-cbt"]'))) {
      var rv = t.closest('.cbt-review-item');
      if (rv) { openSimilarFromItem(originFromReviewItem(rv), null, function () { return originFromReviewItem(rv); }); ensureLoadedInSheet(); }
      return;
    }
    if ((t = el.closest('[data-g7t="sim-wrong"]'))) {
      var wi = t.closest('.cbt-wrong-item');
      if (wi) { openSimilarFromItem(originFromWrongItem(wi), null, function () { return originFromWrongItem(wi); }); ensureLoadedInSheet(); }
      return;
    }
    /* 시트 밖 요소 */
    if ((t = el.closest('[data-g7t-close]'))) { closeSheet(); return; }
    if ((t = el.closest('[data-g7t-tab]'))) { switchMode(t.getAttribute('data-g7t-tab')); return; }
    if ((t = el.closest('[data-g7t-reload]'))) { LOAD_ERR = ''; paintBody(); loadAll(); return; }
    if ((t = el.closest('[data-g7t-sf]'))) { SHEET.filter = t.getAttribute('data-g7t-sf'); SHEET.openKey = null; paintSearch(); return; }
    if ((t = el.closest('[data-g7t-go]'))) { var i0 = $('#g7tSearchInput'); if (i0) SHEET.q = i0.value; renderSearchOut(); return; }
    if ((t = el.closest('[data-g7t-term]'))) {
      var term = t.getAttribute('data-g7t-term');
      if (SHEET.mode !== 'search') { switchMode('search', { q: term }); }
      else {
        SHEET.q = term; SHEET.filter = 'all'; SHEET.openKey = null;
        var inp = $('#g7tSearchInput'); if (inp) inp.value = term; else paintSearch();
        renderSearchOut();
        var bd = $('#g7tBody'); if (bd) bd.scrollTop = 0;
      }
      return;
    }
    if ((t = el.closest('[data-g7t-back]'))) {
      if (SHEET.simBack === 'search' || SHEET.simBack === 'marks') switchMode(SHEET.simBack);
      else closeSheet();
      return;
    }
    if ((t = el.closest('[data-g7t-open]'))) {
      var k = t.getAttribute('data-g7t-open');
      SHEET.openKey = (SHEET.openKey === k) ? null : k;
      if (SHEET.mode === 'search') renderSearchOut();
      else if (SHEET.mode === 'marks') paintMarks();
      else if (SHEET.mode === 'similar') paintSimilar();
      return;
    }
    if ((t = el.closest('[data-g7t-star]'))) { toggleMark(t.getAttribute('data-g7t-star')); return; }
    if ((t = el.closest('[data-g7t-similar]'))) {
      var sk = t.getAttribute('data-g7t-similar');
      var it = BY_KEY[sk];
      if (!it) return;
      var from = SHEET.mode === 'search' ? 'search' : (SHEET.mode === 'marks' && !SHEET.quiz ? 'marks' : SHEET.simBack);
      SHEET.simOrigin = it; SHEET.simBack = from || null; SHEET.mode = 'similar'; SHEET.openKey = null; SHEET.simResolve = null;
      paintHeader(); paintBody();
      ensureLoadedInSheet();
      return;
    }
    if ((t = el.closest('[data-g7t-quiz-start]'))) { startQuiz(); return; }
    if ((t = el.closest('[data-g7t-quiz-exit]'))) { SHEET.quiz = null; SHEET.openKey = null; paintMarks(); return; }
    if ((t = el.closest('[data-g7t-quiz-restart]'))) { startQuiz(); return; }
    if ((t = el.closest('[data-g7t-pick]'))) {
      var q = SHEET.quiz; if (!q || q.checked) return;
      var itq = BY_KEY[q.keys[q.i]]; if (!itq) return;
      var ci = Number(t.getAttribute('data-g7t-pick'));
      var multiple = itq.at === 'multiple';
      if (multiple) {
        var pos = q.picked.indexOf(ci);
        if (pos >= 0) q.picked.splice(pos, 1); else q.picked.push(ci);
        renderQuiz();
      } else {
        q.picked = [ci];
        var idx = correctIdx(itq);
        q.checked = true;
        q.lastOk = idx.length === 1 && idx[0] === ci;
        if (q.lastOk) q.ok++;
        renderQuiz();
      }
      return;
    }
    if ((t = el.closest('[data-g7t-quiz-check]'))) {
      var q2 = SHEET.quiz; if (!q2 || q2.checked) return;
      var it2 = BY_KEY[q2.keys[q2.i]]; if (!it2) return;
      var idx2 = correctIdx(it2);
      if (it2.at === 'none') { q2.checked = true; q2.lastOk = false; q2.noneCount = (q2.noneCount || 0) + 1; }
      else {
        var pick = q2.picked.slice().sort(function (a, b) { return a - b; });
        var ok = pick.length === idx2.length && pick.every(function (v, i) { return v === idx2[i]; });
        q2.checked = true; q2.lastOk = ok; if (ok) q2.ok++;
      }
      renderQuiz();
      return;
    }
    if ((t = el.closest('[data-g7t-quiz-next]'))) {
      var q3 = SHEET.quiz; if (!q3) return;
      q3.i++; q3.picked = []; q3.checked = false; q3.lastOk = false;
      if (q3.i >= q3.keys.length) q3.done = true;
      renderQuiz();
      var bd2 = $('#g7tBody'); if (bd2) bd2.scrollTop = 0;
      return;
    }
  }
  document.addEventListener('click', onDocClick);
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && SHEET.open) closeSheet();
  });

  /* ================= 13) 초기화 ================= */
  /* 홈 인플로우 바가 화면 하단 고정 설치 바(#wang365PwaInstall)와 겹치면 그 아래로 비켜 준다(겹침 0px) */
  function clearPwaOverlap() {
    var bar = document.getElementById('g7ToolsBar');
    if (!bar) return;
    if (bar.getAttribute('style') && bar.style.marginTop) bar.style.marginTop = '';
    var pwa = document.getElementById('wang365PwaInstall');
    if (!pwa) return;
    var cs = window.getComputedStyle(pwa);
    if (cs.display === 'none' || cs.visibility === 'hidden') return;
    var rb = bar.getBoundingClientRect(), rp = pwa.getBoundingClientRect();
    if (rp.height <= 0 || rb.height <= 0) return;
    if (rb.bottom > rp.top && rb.top < rp.bottom) {
      /* 고정 설치 바 아래로 완전히 비켜 준다: 새 top = 설치 바 bottom + 6 */
      var shift = Math.round(rp.bottom + 6 - rb.top);
      var cur = parseFloat(window.getComputedStyle(bar).marginTop) || 0;
      bar.style.marginTop = (cur + shift) + 'px';
    }
  }
  function init() {
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta && LIGHT_META == null) LIGHT_META = meta.getAttribute('content') || '#f8f3ea';
    applyPrefs();
    updateMarkCounts();
    watchLists();
    /* 설치 바는 다른 defer 스크립트가 늦게 붙이고 1.2초 뒤 'show' 클래스를 붙인다 — 몇 번 다시 확인 + 폴링 */
    [0, 120, 400, 900, 1300, 1700, 2300, 3200].forEach(function (ms) { setTimeout(clearPwaOverlap, ms); });
    var pwaTick = 0;
    var pwaPoll = setInterval(function () {
      clearPwaOverlap();
      var pp = document.getElementById('wang365PwaInstall');
      if ((pp && pp.classList.contains('show')) || ++pwaTick > 40) clearInterval(pwaPoll);
    }, 150);
    window.addEventListener('load', function () { clearPwaOverlap(); });
    window.addEventListener('resize', function () { clearPwaOverlap(); });
    if (window.MutationObserver) {
      var mo2 = new MutationObserver(function () {
        clearPwaOverlap();
        var p = document.getElementById('wang365PwaInstall');
        if (p && !p.__g7tWatch) {
          p.__g7tWatch = true;
          new MutationObserver(function () { clearPwaOverlap(); }).observe(p, { attributes: true, attributeFilter: ['class', 'style'] });
        }
      });
      mo2.observe(document.body, { childList: true });
    }
    /* 다른 탭에서 설정·별표가 바뀌면 동기화 */
    window.addEventListener('storage', function (e) {
      if (e.key === PREFS_KEY) {
        var p = loadJSON(PREFS_KEY, null) || {};
        PREFS.dark = !!p.dark; PREFS.font = (p.font === 'lg' || p.font === 'xl') ? p.font : 'base';
        applyPrefs();
      } else if (e.key === MARKS_KEY) {
        var m = loadJSON(MARKS_KEY, null);
        if (m && m.items && typeof m.items === 'object') { MARKS = m; updateMarkCounts(); }
      }
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  /* 테스트·다른 모듈 확인용(읽기 전용) */
  window.G7PassTools = {
    version: 'g7tools1226a',
    open: openSheet,
    close: closeSheet,
    prefs: function () { return { dark: PREFS.dark, font: PREFS.font }; },
    marks: function () { return Object.keys(MARKS.items); },
    items: function () { return ITEMS.length; },
    similar: function (k) { var it = BY_KEY[k]; return it ? similarTo(it, 3).map(function (r) { return { k: r.it.k, jac: Math.round(r.jac * 100) / 100 }; }) : []; },
    search: function (q, f) { return searchMatches(q, f).length; }
  };
})();
