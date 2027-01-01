/*!
 * 🎯 공인중개사 1·2차 — 과목별 예측시스템 (pass/predict5.js)
 * · 5과목 × 5회 × 40문항 = 1,000문항 (감평 1차 교차 핵심 125문항 포함)
 * · 데이터: pass/predict5-data-<subject>.js → window.PASS_PREDICT5_STORE[subject] (과목별 지연 로드)
 * · 저장: 이 브라우저 localStorage 'pass.predict5.v1' 만 — 서버 전송 0 · 외부 API 0
 * · 유료 잠금(2027-01-01 · 22:30): 과목별 제1회(40문항) 무료 · 제2~5회(160문항) 예측시스템 별도 유료 상품(기본 패스와 별도 · 오픈 가격 안내 예정) — 🔒 유료 → 안내 모달 · 관리자 미리보기(source:'admin')만 열람
 * · 기능: 과목 탭 → 제1~5회 → 즉시 응시(5지선다) → 제출·즉시 채점 → 합격선 60점 대비 참고 예측 점수
 *         · 단원별 정답률 · 약점 단원 분석 · 오답노트 · 오답만 다시 풀기 · 기본서 쪽수 배지
 * · 2026-12-31 신설
 */
(function () {
  'use strict';

  var SUBJECTS = [
    { id: 'realty', num: '①', name: '부동산학개론', short: '부동산학개론', icon: '📘', exam: '1차 1교시' },
    { id: 'civil', num: '②', name: '민법 및 민사특별법', short: '민법', icon: '⚖️', exam: '1차 1교시' },
    { id: 'broker', num: '③', name: '공인중개사법령 및 중개실무', short: '중개사법', icon: '📜', exam: '2차 1교시' },
    { id: 'publiclaw', num: '④', name: '부동산공법', short: '부동산공법', icon: '🏗️', exam: '2차 1교시' },
    { id: 'registry', num: '⑤', name: '부동산공시법령 및 부동산세법', short: '공시·세법', icon: '📑', exam: '2차 2교시' }
  ];
  var SMAP = {};
  SUBJECTS.forEach(function (s) { SMAP[s.id] = s; });

  var KEY = 'pass.predict5.v1';
  var DATA_VER = '20261231a';
  var CNO = ['①', '②', '③', '④', '⑤'];
  var PASS_LINE = 60;
  var CUT_LINE = 40;
  var PER_ROUND = 40;

  /* ───────── 🔒 유료 잠금 (2027-01-01 22:30 확정) — 과목별 제1회(40문항) 무료 · 제2~5회(160문항) 예측시스템 별도 유료 상품 ─────────
     · 예측시스템 2~5회는 기본 유료 패스(1차 39,000 · 2차 69,000 · 동차 89,000)와 별도 유료 상품입니다(오픈 가격 안내 예정).
     · 따라서 기본 패스 수강 코드(pass.paid.unlock.v1 · p1/p2/all)로는 열리지 않고, 합격 캠퍼스 홈의 🔓 관리자 미리보기(source:'admin')만 이 브라우저에서 열람됩니다. */
  var FREE_ROUND = 1;
  var UNLOCK_KEY = 'pass.paid.unlock.v1';
  function readUnlock() {
    try {
      var raw = localStorage.getItem(UNLOCK_KEY);
      if (!raw) return null;
      var o = JSON.parse(raw);
      if (!o || !o.on) return null;
      if (o.until && String(o.until) < todayStr()) return null;
      return o;
    } catch (e) { return null; }
  }
  function unlockParts() {
    var u = readUnlock();
    if (u && u.source === 'admin') return { '1': true, '2': true };   /* 관리자 미리보기만 — 기본 패스 수강 코드(p1/p2/all)로는 열리지 않음(별도 유료 상품) */
    return { '1': false, '2': false };
  }
  function subjectPart(id) { return (id === 'realty' || id === 'civil') ? '1' : '2'; }
  function isRoundLocked(sub, r) {
    if (Number(r) <= FREE_ROUND) return false;
    return !unlockParts()[subjectPart(sub)];
  }

  var STORE = window.PASS_PREDICT5_STORE || (window.PASS_PREDICT5_STORE = {});
  var loadingCbs = {};

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  function pad2(n) { return n < 10 ? '0' + n : String(n); }
  function todayStr() {
    var d = new Date(Date.now() + 9 * 3600 * 1000);
    return d.toISOString().slice(0, 10);
  }

  /* ───────── 데이터 지연 로드 ───────── */
  function ensureSubject(id, cb) {
    if (STORE[id]) { cb(null, STORE[id]); return; }
    if (loadingCbs[id]) { loadingCbs[id].push(cb); return; }
    loadingCbs[id] = [cb];
    var sc = document.createElement('script');
    sc.src = 'predict5-data-' + id + '.js?v=' + DATA_VER;
    sc.async = true;
    sc.onload = function () {
      var cbs = loadingCbs[id] || []; delete loadingCbs[id];
      if (!STORE[id]) { cbs.forEach(function (f) { f(new Error('nodata')); }); return; }
      cbs.forEach(function (f) { f(null, STORE[id]); });
    };
    sc.onerror = function () {
      var cbs = loadingCbs[id] || []; delete loadingCbs[id];
      cbs.forEach(function (f) { f(new Error('load')); });
    };
    document.head.appendChild(sc);
  }

  /* ───────── 상태 저장 ───────── */
  function blankAttempt() {
    return { a: new Array(PER_ROUND).fill(0), sub: false, retrying: false, doneAt: 0, score: 0, correct: 0, startedAt: Date.now() };
  }
  function blankState() { return { v: 1, active: 'realty', attempts: {} }; }
  function loadState() {
    var raw = null, s = null;
    try { raw = localStorage.getItem(KEY); } catch (e) {}
    if (raw) { try { s = JSON.parse(raw); } catch (e) { s = null; } }
    var out = blankState();
    if (!s || typeof s !== 'object') return out;
    if (SMAP[s.active]) out.active = s.active;
    if (s.attempts && typeof s.attempts === 'object') {
      Object.keys(s.attempts).forEach(function (k) {
        var m = /^(realty|civil|broker|publiclaw|registry)-([1-5])$/.exec(k);
        if (!m) return;
        var at = s.attempts[k];
        if (!at || typeof at !== 'object' || !Array.isArray(at.a) || at.a.length !== PER_ROUND) return;
        var na = blankAttempt();
        for (var i = 0; i < PER_ROUND; i++) {
          var v = Number(at.a[i]);
          na.a[i] = (v >= 1 && v <= 5) ? v : 0;
        }
        na.sub = !!at.sub;
        na.retrying = !!at.retrying;
        na.doneAt = Number(at.doneAt) || 0;
        na.score = Number(at.score) || 0;
        na.correct = Number(at.correct) || 0;
        na.startedAt = Number(at.startedAt) || Date.now();
        out.attempts[k] = na;
      });
    }
    return out;
  }
  var state = loadState();
  function saveState() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }
  function akey(sub, r) { return sub + '-' + r; }
  function getAttempt(sub, r) { return state.attempts[akey(sub, r)] || null; }
  function answeredCount(at) {
    if (!at) return 0;
    var n = 0;
    for (var i = 0; i < PER_ROUND; i++) if (at.a[i] >= 1) n++;
    return n;
  }

  /* ───────── 토스트 ───────── */
  function toast(msg) {
    var t = $('toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('is-on');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { t.classList.remove('is-on'); }, 2300);
  }

  /* ───────── 홈 — 과목 탭 ───────── */
  function subjectDoneStats(id) {
    var done = 0, sum = 0, wrong = 0;
    for (var r = 1; r <= 5; r++) {
      var at = getAttempt(id, r);
      if (at && at.sub) { done++; sum += at.score; wrong += (at.a.filter(function (x) { return x >= 1; }).length - at.correct); }
    }
    return { done: done, avg: done ? Math.round(sum / done * 10) / 10 : 0, wrong: wrong };
  }

  function renderTabs() {
    var h = '';
    SUBJECTS.forEach(function (s) {
      var on = state.active === s.id;
      var st = subjectDoneStats(s.id);
      h += '<button type="button" role="tab" class="p5-tab' + (on ? ' is-on' : '') + '" id="tab-' + s.id + '" data-tab="' + s.id + '" aria-selected="' + (on ? 'true' : 'false') + '">' +
        '<span class="t-n">' + s.num + ' ' + esc(s.exam) + '</span>' +
        '<span class="t-nm">' + (st.done ? '<span class="t-dot" aria-hidden="true"></span>' : '') + esc(s.short) + '</span>' +
        '<span class="t-ct">1회 무료 · 2~5회 별도 유료' + (st.done ? ' · ' + st.done + '회 완료' : '') + '</span>' +
        '</button>';
    });
    $('subjectTabs').innerHTML = h;
  }

  function bookBadge(q) {
    try {
      if (window.TBRef && typeof window.TBRef.btn === 'function') {
        var b = window.TBRef.btn(q.srcId);
        if (b) return b;
      }
    } catch (e) {}
    if (q.book) return '<span class="q5-booksoon">📖 ' + esc(q.book.t) + ' p.' + esc(q.book.p) + '</span>';
    return '<span class="q5-booksoon">📖 기본서 준비 중</span>';
  }

  function roundStatus(sub, r, data) {
    var at = getAttempt(sub, r);
    var n = answeredCount(at);
    if (at && at.sub) {
      return { cls: 'is-done', html: '<span class="r-st">채점 완료 · 정답 ' + at.correct + '/40</span><span class="r-score">' + at.score + '점</span>' };
    }
    if (n > 0) {
      return { cls: 'is-doing', html: '<span class="r-st">응시 중 · ' + n + '/40 답함</span><span class="r-bar"><span style="width:' + Math.round(n / 40 * 100) + '%"></span></span>' };
    }
    return { cls: '', html: '<span class="r-st">미응시 — 눌러서 바로 응시</span>' };
  }

  function renderSubjectPanel(data) {
    var sub = data.meta.id, s = SMAP[sub];
    var wrongTotal = 0;
    for (var rr = 1; rr <= 5; rr++) {
      var at0 = getAttempt(sub, rr);
      if (at0 && at0.sub) wrongTotal += (answeredCount(at0) - at0.correct);
    }
    var h = '';
    h += '<div class="p5-subj-head">' +
      '<span class="p5-subj-ic" aria-hidden="true">' + s.icon + '</span>' +
      '<div class="p5-subj-title"><h2>' + s.num + ' ' + esc(data.meta.name) + '</h2>' +
      '<p>' + esc(data.meta.exam) + ' · 과목별 5회 × 40문항 = <b>200문항</b> · 5지선다 · <b>1회 무료 · 2~5회 별도 유료</b></p></div>' +
      '</div>';
    h += '<p class="p5-gampyeong">🎓 <b>감평 1차 교차 핵심</b> — ' + esc(data.meta.gampyeong) + '</p>';
    if (data.meta.scope && data.meta.scope.length) {
      h += '<ul class="p5-scope" aria-label="감평 교차 핵심 영역">';
      data.meta.scope.forEach(function (sc) {
        h += '<li><span class="sc-chip">교차</span><span><b>' + esc(sc.unit) + '</b> — ' + esc(sc.label) + ' · ' + esc(sc.detail) + '</span></li>';
      });
      h += '</ul>';
    }
    if (unlockParts()[subjectPart(sub)]) {
      h += '<p class="p5-unlock-on">🔓 관리자 미리보기 열림 — 이 과목 제1~5회(200문항) 모두 응시할 수 있습니다.</p>';
    }
    h += '<div class="p5-grid" role="group" aria-label="' + esc(s.short) + ' 회차 선택 — 제1회 무료, 제2~5회 별도 유료">';
    data.rounds.forEach(function (ro) {
      var locked = isRoundLocked(sub, ro.round);
      var st = locked ? { cls: 'is-locked', html: '<span class="r-st">별도 유료 상품 — 눌러서 안내 보기</span>' } : roundStatus(sub, ro.round, data);
      var badge = locked
        ? '<span class="r-lock">🔒 유료</span>'
        : ('<span class="r-badges"><span class="r-q">40문항</span>' + (ro.round === FREE_ROUND ? '<span class="r-free">무료</span>' : '') + '</span>');
      h += '<button type="button" class="p5-round ' + st.cls + '" data-act="open-round" data-sub="' + sub + '" data-round="' + ro.round + '" data-locked="' + (locked ? '1' : '0') + '" aria-label="' + esc(s.short) + ' 제' + ro.round + '회 40문항' + (locked ? ' — 🔒 별도 유료 상품, 눌러서 안내 보기' : ' 무료 응시') + '">' +
        '<span class="r-top"><span class="r-t">제' + ro.round + '회</span>' + badge + '</span>' +
        st.html +
        '</button>';
    });
    h += '</div>';
    h += '<p class="p5-grid-note"><b>제1회 40문항은 무료</b>로 바로 응시 · <b>제2~5회 160문항은 별도 유료 상품</b>(누르면 안내) · 제출하면 바로 채점 · 합격선 60점 대비 참고 예측 점수 · 단원별 정답률 · 약점 단원 분석 · 오답노트 · 감평 1차 교차 ' + data.summary.apprCount + '문항 수록</p>';
    if (wrongTotal > 0) {
      h += '<div style="margin-top:8px"><button type="button" class="p5-btn" id="openNoteBtn" data-act="open-note" data-sub="' + sub + '">📕 내 오답노트 모아보기 (' + wrongTotal + '문항)</button></div>';
    }
    $('subjectPanel').innerHTML = h;
  }

  function renderOverall() {
    var totalDone = 0, sum = 0, chips = '';
    SUBJECTS.forEach(function (s) {
      var st = subjectDoneStats(s.id);
      totalDone += st.done; sum += st.avg * st.done;
      chips += '<span class="p5-prog-chip">' + s.num + ' ' + esc(s.short) + ' <b>' + st.done + '/5회</b>' + (st.done ? ' · ' + st.avg + '점' : '') + '</span>';
    });
    var avg = totalDone ? Math.round(sum / totalDone * 10) / 10 : 0;
    $('overallPanel').innerHTML = '<h3>📊 내 학습 현황 — 완료 ' + totalDone + '/25회' + (totalDone ? ' · 평균 ' + avg + '점' : '') + '</h3>' +
      '<div class="p5-prog-row">' + chips + '</div>' +
      '<p class="p5-grid-note">과목별 제1회 40문항 무료 · 제2~5회 별도 유료 · 응시 기록은 이 브라우저(localStorage)에만 저장됩니다 · 외부 전송 0</p>';
  }

  function setActive(id) {
    if (!SMAP[id]) return;
    state.active = id;
    saveState();
    renderTabs();
    $('subjectPanel').innerHTML = '<p style="margin:4px 0;font-size:12px;color:#5f6f69;font-weight:700">📖 ' + esc(SMAP[id].name) + ' 200문항 불러오는 중…</p>';
    ensureSubject(id, function (err, data) {
      if (err || state.active !== id) {
        if (err) $('subjectPanel').innerHTML = '<p style="margin:4px 0;font-size:12px;color:#b8574f;font-weight:800">⚠️ 문항을 불러오지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.</p>';
        return;
      }
      renderSubjectPanel(data);
    });
  }

  function showHome() {
    cur = null;
    document.body.classList.remove('is-exam');
    $('examView').hidden = true;
    $('homeView').hidden = false;
    renderTabs();
    renderOverall();
    if (STORE[state.active]) renderSubjectPanel(STORE[state.active]);
    else setActive(state.active);
    window.scrollTo(0, 0);
  }

  /* ───────── 응시 뷰 ───────── */
  var cur = null; // {sub, round, meta, questions}

  function findRound(data, r) {
    for (var i = 0; i < data.rounds.length; i++) if (data.rounds[i].round === r) return data.rounds[i];
    return null;
  }

  function openRound(sub, r) {
    ensureSubject(sub, function (err, data) {
      if (err) { toast('⚠️ 문항을 불러오지 못했어요'); return; }
      var ro = findRound(data, +r);
      if (!ro) return;
      cur = { sub: sub, round: +r, meta: data.meta, scope: data.meta.scope || [], questions: ro.questions };
      $('homeView').hidden = true;
      $('examView').hidden = false;
      document.body.classList.add('is-exam');
      renderExam();
      window.scrollTo(0, 0);
    });
  }

  function starsHTML(n) {
    var s = '';
    for (var i = 0; i < 5; i++) s += (i < n ? '★' : '☆');
    return s;
  }

  function cardHTML(q, at) {
    var st = at && at.sub;
    var sel = at ? at.a[q.no - 1] : 0;
    var locked = st || !!(at && at.retrying && sel === q.answer);
    var diffCls = q.difficulty === '상' ? 'd2' : (q.difficulty === '중' ? 'd1' : 'd0');
    var h = '';
    var cls = 'q5' + (locked ? (sel === q.answer ? ' is-right' : (sel ? ' is-wrong' : ' is-wrong is-skip')) : '');
    h += '<article class="' + cls + '" id="q5-' + q.id + '" data-id="' + q.id + '" data-no="' + q.no + '" aria-labelledby="stem-' + q.id + '">';
    h += '<div class="q5-head">' +
      '<span class="q5-no">No.' + pad2(q.no) + '</span>' +
      '<span class="q5-unit">' + esc(q.unit) + '</span>' +
      '<span class="q5-diff ' + diffCls + '">난이도 ' + esc(q.difficulty) + '</span>' +
      '<span class="q5-stars" aria-label="빈출 별점 ' + q.stars + '점 (5점 만점)">' + starsHTML(q.stars) + '</span>' +
      '<span class="q5-meta-r">' +
      (q.cross ? '<span class="q5-cross ' + (q.cross.k === 'scope' ? 'scope' : '') + '" title="' + esc(q.cross.detail) + '">🎓 ' + esc(q.cross.k === 'appr' ? '감평 1차 교차' : '감평 교차') + '</span>' : '') +
      '<span class="q5-prob" title="단원 비중·빈출 반복도·출제 이력 기반 자체 분석 추정치">출제 유력도 ' + q.aiProb + '%</span>' +
      '</span></div>';
    h += '<p class="q5-stem" id="stem-' + q.id + '">' + esc(q.stem) + '</p>';
    if (q.body && q.body.length) {
      h += '<div class="q5-body">';
      q.body.forEach(function (b) { h += '<p>' + esc(b) + '</p>'; });
      h += '</div>';
    }
    h += '<p class="q5-src">출처: ' + esc(q.srcExam) + ' ' + esc(q.srcLabel) + (q.lawUpdated ? ' · ⚖️ 최신 개정 반영' : '') + '</p>';
    h += '<div class="q5-choices" role="group" aria-label="5지선다 보기 — 하나를 골라 주세요">';
    for (var c = 1; c <= 5; c++) {
      var cc = 'q5-choice';
      var dis = '';
      var aria = '';
      if (st) {
        dis = ' disabled';
        if (c === q.answer) cc += ' is-correct';
        if (c === sel && sel !== q.answer) cc += ' is-wrong';
        if (c !== q.answer && c !== sel) cc += ' is-dim';
        aria = c === q.answer ? ' aria-label="정답 ' + CNO[c - 1] + '"' : '';
      } else if (locked) {
        dis = ' disabled';
        if (c === q.answer) cc += ' is-correct is-sel';
        else cc += ' is-dim';
        aria = c === q.answer ? ' aria-pressed="true" aria-label="정답 ' + CNO[c - 1] + '"' : '';
      } else if (sel === c) {
        cc += ' is-sel';
        aria = ' aria-pressed="true"';
      } else {
        aria = ' aria-pressed="false"';
      }
      h += '<button type="button" class="' + cc + '" data-act="pick" data-choice="' + c + '"' + dis + aria + '>' +
        '<b class="cno">' + CNO[c - 1] + '</b><span>' + esc(q.choices[c - 1]) + '</span></button>';
    }
    h += '</div>';
    h += '<div class="q5-result" data-role="result"' + (locked ? '' : ' hidden') + '>' + (locked ? resultBoxHTML(q, sel) : '') + '</div>';
    h += '</article>';
    return h;
  }

  function resultBoxHTML(q, sel) {
    var ok = sel === q.answer;
    var h = '';
    if (!sel) {
      h += '<p class="q5-verdict">⬜ 미응답 … 정답은 ' + CNO[q.answer - 1] + ' <small>내 답 없음</small></p>';
    } else if (ok) {
      h += '<p class="q5-verdict">✅ 정답! <small>내 답 ' + CNO[sel - 1] + '</small></p>';
    } else {
      h += '<p class="q5-verdict">❌ 오답… 정답은 ' + CNO[q.answer - 1] + ' <small>내 답 ' + CNO[sel - 1] + '</small></p>';
    }
    h += '<span class="q5-exlabel">해설</span>';
    h += '<p class="q5-explain">' + esc(q.explain) + '</p>';
    h += '<div class="q5-reasonbox"><b>📊 출제 근거</b>' + esc(q.reasonDetail || q.reason) + '</div>';
    h += '<div class="q5-bookline">' + bookBadge(q) + '</div>';
    return h;
  }

  function examHeadHTML() {
    var sub = cur.sub, s = SMAP[sub], qs = cur.questions;
    var appr = 0;
    qs.forEach(function (q) { if (q.src === 'appr') appr++; });
    return '<span class="eh-t">' + s.num + ' ' + esc(s.name) + ' · 제' + cur.round + '회</span>' +
      '<span class="eh-meta">40문항 · 5지선다 · 합격선 60점 참고' + (appr ? ' · 감평 1차 교차 ' + appr + '문항' : '') + '</span>' +
      '<span class="eh-note">※ 공인중개사 1·2차 + 감정평가사 1차 교차 핵심 범위 · 기출 경향 기반 참고 지표이며 합격을 보장하지 않습니다.</span>';
  }

  function submitBarHTML() {
    var at = getAttempt(cur.sub, cur.round);
    var n = answeredCount(at);
    if (at && at.sub) {
      var wrong = n - at.correct;
      return '<div class="p5-submitinfo"><b>' + at.score + '점</b> · 정답 ' + at.correct + '/40 · 합격선 60점 참고</div>' +
        (wrong > 0 ? '<button type="button" class="p5-btn gold" id="retryWrongBtn" data-act="retry-wrong">🔁 오답만 다시 풀기</button>' : '') +
        '<button type="button" class="p5-btn" id="retryAllBtn" data-act="retry-all">🔄 다시 응시</button>';
    }
    if (at && at.retrying) {
      return '<div class="p5-submitinfo"><b id="barCount">' + n + '/40</b> 답함 · 오답만 다시 푸는 중</div>' +
        '<button type="button" class="p5-btn primary" id="submitBtn" data-act="submit">✅ 다시 제출하고 채점하기</button>';
    }
    return '<div class="p5-submitinfo"><b id="barCount">' + n + '/40</b> 답함 · 합격선 60점은 참고 기준</div>' +
      '<button type="button" class="p5-btn primary" id="submitBtn" data-act="submit">✅ 제출하고 채점하기</button>';
  }

  function renderExam() {
    var at = getAttempt(cur.sub, cur.round);
    var s = SMAP[cur.sub];
    $('examBarTitle').textContent = s.num + ' ' + s.short + ' · 제' + cur.round + '회 · 40문항';
    $('examHead').innerHTML = examHeadHTML();
    $('examList').innerHTML = cur.questions.map(function (q) { return cardHTML(q, at); }).join('');
    $('submitBar').innerHTML = submitBarHTML();
    var n = answeredCount(at);
    $('barTopCount').textContent = String(n);
    $('barCount') && ($('barCount').textContent = n + '/40');
    if (at && at.sub) {
      $('resultPanel').hidden = false;
      $('resultPanel').innerHTML = resultPanelHTML(at);
      mountAnonStats(at);
      $('barTopCount').textContent = String(n);
    } else {
      $('resultPanel').hidden = true;
      $('resultPanel').innerHTML = '';
    }
  }

  /* ───────── 📊 익명 오답 통계 보내기 (선택) — assets/anon-wrong-stats.js (2027-01-01) ─────────
     · 채점 완료된 예측시스템 결과 패널 안에 [📊 익명 오답 통계 보내기 (선택 · 개인정보 0건)] 카드를 붙인다.
     · 보내는 값은 { subj, round, qNo, ok, ts } 5개뿐 — 버튼을 누를 때만 동작 · 기본 ENDPOINT='' 외부 전송 0건. */
  function mountAnonStats(at) {
    if (!window.PassAnonWrongStats || !cur) return;
    var items = cur.questions.map(function (q, i) { return { qNo: Number(q.no) || (i + 1), ok: at.a[i] === q.answer ? 1 : 0 }; });
    window.PassAnonWrongStats.mount('#resultPanel', {
      exam: 'predict', subj: cur.sub, subjName: SMAP[cur.sub].name, round: 'predict-' + cur.round,
      sig: 'p-' + cur.sub + '-' + cur.round + '-' + (at.doneAt || 0), flush: true, items: items
    });
  }

  function unitStats(at) {
    var map = {};
    cur.questions.forEach(function (q, i) {
      if (!map[q.unitId]) map[q.unitId] = { id: q.unitId, unit: q.unit, total: 0, correct: 0 };
      map[q.unitId].total++;
      if (at.a[i] === q.answer) map[q.unitId].correct++;
    });
    return Object.keys(map).map(function (k) {
      var u = map[k];
      u.rate = u.total ? Math.round(u.correct / u.total * 100) : 0;
      return u;
    });
  }

  function resultPanelHTML(at) {
    var sub = cur.sub;
    var correct = at.correct;
    var score = at.score;
    var verdict, vcls, vtxt;
    if (score >= PASS_LINE) { vcls = 'pass'; vtxt = '합격선 60점 이상 — 참고 예측 점수'; }
    else if (score >= CUT_LINE) { vcls = 'mid'; vtxt = '보충 필요 — 합격선 60점까지 ' + Math.round((PASS_LINE - score) * 10) / 10 + '점'; }
    else { vcls = 'fail'; vtxt = '과목 과락 주의 — 40점 미만'; }
    var gap = Math.round((score - PASS_LINE) * 10) / 10;
    var gapTxt = gap >= 0 ? ('+' + gap + '점') : (gap + '점');

    var stats = unitStats(at);
    var sorted = stats.slice().sort(function (a, b) { return a.rate - b.rate || b.total - a.total; });
    var weak = sorted.filter(function (u) { return u.rate < 60; });
    if (!weak.length) weak = sorted.slice(0, 1);

    var h = '';
    h += '<div class="p5-res-top">' +
      '<div class="p5-res-score"><b>' + score + '</b><small>100점 환산</small></div>' +
      '<div class="p5-res-sum">' +
      '<span class="p5-res-verdict ' + vcls + '">' + vtxt + '</span>' +
      '<div class="p5-res-line">정답 <b>' + correct + '</b>/40 · 합격선 60점 대비 <b>' + gapTxt + '</b></div>' +
      '<div class="p5-res-line">' + esc(SMAP[sub].name) + ' · 제' + cur.round + '회 · ' + todayStr() + ' 채점</div>' +
      '</div></div>';
    h += '<div class="p5-gauge" role="img" aria-label="참고 예측 점수 ' + score + '점, 합격선 60점 기준"><span style="width:' + Math.min(100, score) + '%"></span><i></i></div>' +
      '<div class="p5-gauge-labels"><span>0점</span><span><b>│ 합격선 60점 참고 기준</b></span><span>100점</span></div>';
    h += '<p class="p5-res-line" style="font-size:10.5px;color:#5f6f69">※ 회차 40문항 정답 수를 100점으로 환산한 <b>참고 예측 점수</b>입니다. 실제 시험 합격을 보장하지 않습니다.</p>';

    h += '<h3 class="p5-res-h">📊 단원별 정답률</h3>';
    stats.slice().sort(function (a, b) { return a.rate - b.rate; }).forEach(function (u) {
      var scope = null;
      cur.scope.forEach(function (s) { if (s.unitId === u.id) scope = s; });
      h += '<div class="p5-unit-row" title="' + (scope ? esc(scope.label) : '') + '">' +
        '<span class="p5-unit-nm">' + esc(u.unit) + '</span>' +
        '<span class="p5-unit-bar"><span class="' + (u.rate < 60 ? 'low' : '') + '" style="width:' + u.rate + '%"></span></span>' +
        '<span class="p5-unit-rt">' + u.rate + '% (' + u.correct + '/' + u.total + ')</span></div>';
    });

    h += '<div class="p5-weak">⚠️ <b>약점 단원 분석</b> — ' +
      weak.slice(0, 3).map(function (u) { return esc(u.unit) + ' ' + u.rate + '%(' + u.correct + '/' + u.total + ')'; }).join(' · ') +
      '<br>가장 정답률이 낮은 단원부터 해설을 복습하고, 아래 오답노트로 틀린 문항을 다시 확인하세요.</div>';

    var wrongs = [];
    cur.questions.forEach(function (q, i) { if (at.a[i] !== q.answer) wrongs.push(q); });
    h += '<h3 class="p5-res-h">📕 오답노트 (' + wrongs.length + '문항)</h3>';
    if (wrongs.length) {
      h += '<div class="p5-wrong-list">';
      wrongs.forEach(function (q) {
        var my = at.a[q.no - 1];
        h += '<a class="p5-wrong-chip" href="#q5-' + q.id + '" data-act="jump" data-target="q5-' + q.id + '" aria-label="오답 No.' + q.no + ' 로 이동">No.' + q.no + (my ? ' (' + CNO[my - 1] + '→' + CNO[q.answer - 1] + ')' : ' (미응답)') + '</a>';
      });
      h += '</div>';
    } else {
      h += '<p class="p5-res-line">🎉 오답이 없습니다 — 40문항 모두 정답!</p>';
    }

    h += '<div class="p5-res-btns">' +
      (wrongs.length ? '<button type="button" class="p5-btn gold" data-act="retry-wrong">🔁 오답만 다시 풀기</button>' : '') +
      '<button type="button" class="p5-btn" data-act="retry-all">🔄 다시 응시</button>' +
      '<button type="button" class="p5-btn primary" data-act="go-home">← 과목·회차</button>' +
      '</div>';
    return h;
  }

  /* ───────── 동작: 보기 선택 ───────── */
  function pick(qid, c) {
    if (!cur) return;
    var q = null;
    for (var i = 0; i < cur.questions.length; i++) if (cur.questions[i].id === qid) { q = cur.questions[i]; break; }
    if (!q) return;
    var key = akey(cur.sub, cur.round);
    var at = state.attempts[key];
    if (at && at.sub) return;
    if (!at) { at = blankAttempt(); state.attempts[key] = at; }
    if (!(c >= 1 && c <= 5)) return;
    if (at.retrying && at.a[q.no - 1] === q.answer) return;   // 다시 풀기 중 이미 맞힌 문항은 잠금
    at.a[q.no - 1] = c;
    saveState();
    var card = document.getElementById('q5-' + qid);
    if (card) {
      var btns = card.querySelectorAll('.q5-choice');
      for (var k = 0; k < btns.length; k++) {
        var cn = Number(btns[k].getAttribute('data-choice'));
        btns[k].classList.toggle('is-sel', cn === c);
        btns[k].setAttribute('aria-pressed', cn === c ? 'true' : 'false');
      }
    }
    var n = answeredCount(at);
    $('barTopCount').textContent = String(n);
    if ($('barCount')) $('barCount').textContent = n + '/40';
  }

  /* ───────── 동작: 제출·채점 ───────── */
  function computeResult(at) {
    var correct = 0;
    cur.questions.forEach(function (q, i) { if (at.a[i] === q.answer) correct++; });
    return { correct: correct, score: Math.round(correct / PER_ROUND * 1000) / 10 };
  }

  function submit() {
    if (!cur) return;
    var key = akey(cur.sub, cur.round);
    var at = state.attempts[key] || (state.attempts[key] = blankAttempt());
    if (at.sub) return;
    var n = answeredCount(at);
    if (n === 0) { toast('먼저 보기를 골라 문제를 풀어 주세요'); return; }
    if (n < PER_ROUND) {
      if (!window.confirm('아직 ' + (PER_ROUND - n) + '문항이 비어 있어요. 그래도 제출하고 채점할까요?')) return;
    }
    var res = computeResult(at);
    at.sub = true;
    at.retrying = false;
    at.doneAt = Date.now();
    at.correct = res.correct;
    at.score = res.score;
    saveState();
    renderExam();
    try { $('resultPanel').scrollIntoView({ block: 'start', behavior: 'smooth' }); } catch (e) { try { $('resultPanel').scrollIntoView(); } catch (e2) {} }
    toast('✅ 채점 완료 — ' + at.score + '점 (정답 ' + at.correct + '/40)');
  }

  function retryWrong() {
    if (!cur) return;
    var at = getAttempt(cur.sub, cur.round);
    if (!at || !at.sub) return;
    var cleared = 0, first = null;
    cur.questions.forEach(function (q, i) {
      if (at.a[i] !== q.answer) {
        if (at.a[i] >= 1) {
          if (!first) first = q;
          cleared++;
          at.a[i] = 0;
        }
      }
    });
    at.sub = false; at.doneAt = 0; at.score = 0; at.correct = 0;
    at.retrying = (40 - cleared) > 0;
    saveState();
    renderExam();
    toast(cleared ? ('🔁 오답 ' + cleared + '문항을 비웠어요 — 다시 풀고 제출하세요') : '미응답 문항을 이어서 풀어 주세요');
    if (first) {
      var el = document.getElementById('q5-' + first.id);
      if (el) { try { el.scrollIntoView({ block: 'start', behavior: 'smooth' }); } catch (e) { try { el.scrollIntoView(); } catch (e2) {} } }
    }
  }

  function retryAll() {
    if (!cur) return;
    var key = akey(cur.sub, cur.round);
    state.attempts[key] = blankAttempt();
    saveState();
    renderExam();
    window.scrollTo(0, 0);
    toast('🔄 제' + cur.round + '회를 처음부터 다시 시작합니다');
  }

  /* ───────── 오답노트 모아보기 ───────── */
  function openNote(sub) {
    ensureSubject(sub, function (err, data) {
      if (err) { toast('⚠️ 문항을 불러오지 못했어요'); return; }
      var items = [];
      data.rounds.forEach(function (ro) {
        var at = getAttempt(sub, ro.round);
        if (!at || !at.sub) return;
        ro.questions.forEach(function (q, i) {
          if (at.a[i] !== q.answer) items.push({ q: q, round: ro.round, my: at.a[i] });
        });
      });
      var h = '';
      if (!items.length) h = '<p class="p5-res-line">아직 저장된 오답이 없어요.</p>';
      items.forEach(function (it) {
        var q = it.q;
        h += '<div class="p5-note-item">' +
          '<div class="ni-top"><span>제' + it.round + '회 · No.' + q.no + '</span><span class="q5-unit">' + esc(q.unit) + '</span><span class="q5-diff ' + (q.difficulty === '상' ? 'd2' : (q.difficulty === '중' ? 'd1' : 'd0')) + '">난이도 ' + esc(q.difficulty) + '</span><span class="q5-stars">' + starsHTML(q.stars) + '</span></div>' +
          '<p class="ni-stem">' + esc(q.stem) + '</p>' +
          '<p class="ni-ans">내 답 ' + (it.my ? CNO[it.my - 1] : '미응답') + ' · 정답 ' + CNO[q.answer - 1] + ' — ' + esc(q.choices[q.answer - 1]) + '</p>' +
          '<p class="ni-exp">' + esc(q.explain) + '</p>' +
          '<div class="ni-top" style="margin-top:5px">' + esc(q.reasonDetail || q.reason) + '</div>' +
          '</div>';
      });
      $('noteBody').innerHTML = h;
      $('noteTitle').textContent = '📕 내 오답노트 — ' + SMAP[sub].short + ' (' + items.length + '문항)';
      $('noteModal').hidden = false;
    });
  }
  function closeNote() { $('noteModal').hidden = true; }

  /* ───────── 🔒 별도 유료 잠금 안내 모달 (제2~5회 클릭 시) ───────── */
  function openLockModal(sub, round) {
    var m = $('lockModal'); if (!m) return;
    var s = SMAP[sub];
    var tt = $('lockTitle');
    if (tt) tt.textContent = '🔒 ' + (s ? s.num + ' ' + s.short + ' · ' : '') + '제' + round + '회 40문항 — 예측시스템 별도 유료 상품';
    var rt = $('lockRoundTxt'); if (rt) rt.textContent = '제' + round + '회(40문항)';
    m.hidden = false;
    try { var b = $('lockClose'); if (b) b.focus({ preventScroll: true }); } catch (e) {}
  }
  function closeLockModal() { var m = $('lockModal'); if (m) m.hidden = true; }
  function fallbackCopy(text, cb) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.left = '-9999px';
      document.body.appendChild(ta); ta.select(); ta.setSelectionRange(0, text.length);
      document.execCommand('copy'); document.body.removeChild(ta); cb();
    } catch (e) { toast('계좌번호를 길게 눌러 복사해 주세요 : ' + text); }
  }
  function copyAccount(btn) {
    var num = '110-554-361994';
    function done() {
      if (!btn) return;
      var o = btn.getAttribute('data-label') || btn.textContent;
      btn.setAttribute('data-label', o);
      btn.textContent = '✅ 복사됨';
      toast('📋 신한은행 110-554-361994 (예금주 유옥) 계좌번호를 복사했어요!');
      setTimeout(function () { if (btn) btn.textContent = o; }, 1800);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(num).then(done).catch(function () { fallbackCopy(num, done); });
    } else fallbackCopy(num, done);
  }

  /* ───────── 클릭 위임 ───────── */
  function onClick(e) {
    var t = e.target && e.target.closest ? e.target.closest('[data-act],[data-tab]') : null;
    if (!t) return;
    var tab = t.getAttribute('data-tab');
    if (tab) { setActive(tab); return; }
    var act = t.getAttribute('data-act');
    if (act === 'open-round') {
      var os = t.getAttribute('data-sub'), or = Number(t.getAttribute('data-round'));
      if (isRoundLocked(os, or)) { openLockModal(os, or); return; }
      openRound(os, or);
    }
    else if (act === 'pick') {
      var card = t.closest('.q5');
      if (!card) return;
      pick(card.getAttribute('data-id'), Number(t.getAttribute('data-choice')));
    }
    else if (act === 'submit') submit();
    else if (act === 'retry-wrong') retryWrong();
    else if (act === 'retry-all') retryAll();
    else if (act === 'go-home') showHome();
    else if (act === 'open-note') openNote(t.getAttribute('data-sub'));
    else if (act === 'jump') {
      e.preventDefault();
      var tid = t.getAttribute('data-target');
      var el = document.getElementById(tid);
      if (el) el.scrollIntoView({ block: 'start', behavior: 'smooth' });
    }
  }

  function subjectFromHash() {
    var h = String(location.hash || '').replace(/^#/, '').toLowerCase();
    if (SMAP[h]) return h;
    try { var q = new URLSearchParams(location.search).get('subject'); if (q && SMAP[q]) return q; } catch (e) {}
    return null;
  }

  function init() {
    document.addEventListener('click', onClick);
    $('examBack').addEventListener('click', showHome);
    $('noteClose').addEventListener('click', closeNote);
    $('noteModal').addEventListener('click', function (e) { if (e.target === $('noteModal')) closeNote(); });
    if ($('lockClose')) $('lockClose').addEventListener('click', closeLockModal);
    if ($('lockClose2')) $('lockClose2').addEventListener('click', closeLockModal);
    if ($('lockCopy')) $('lockCopy').addEventListener('click', function () { copyAccount($('lockCopy')); });
    if ($('lockModal')) $('lockModal').addEventListener('click', function (e) { if (e.target === $('lockModal')) closeLockModal(); });
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      if ($('lockModal') && !$('lockModal').hidden) { closeLockModal(); return; }
      if (!$('noteModal').hidden) closeNote();
    });
    showHome();
    /* 합격기본서 표지 카드의 「과목별 예측시스템 바로 풀기」 → predict.html#<과목> · predict.html?subject=<과목> */
    var hs = subjectFromHash();
    if (hs && hs !== state.active) setActive(hs);
    window.addEventListener('hashchange', function () { var h2 = subjectFromHash(); if (h2 && h2 !== state.active) setActive(h2); });
  }

  /* 검증용 읽기 전용 API (외부 전송 없음 · 로컬 계산만) */
  window.PASS_PREDICT5_APP = {
    subjects: SUBJECTS,
    store: STORE,
    state: function () { return JSON.parse(JSON.stringify(state)); },
    current: function () { return cur ? { sub: cur.sub, round: cur.round } : null; },
    loadSubject: function (id, cb) { ensureSubject(id, cb); },
    setActive: setActive,
    openRound: openRound,
    showHome: showHome,
    pick: pick,
    submit: submit,
    retryWrong: retryWrong,
    retryAll: retryAll,
    openNote: openNote,
    isRoundLocked: isRoundLocked,
    lockModalOpen: function () { var m = $('lockModal'); return !!(m && !m.hidden); },
    closeLockModal: closeLockModal,
    stats: function () {
      var done = 0, total = 0, scoreSum = 0, wrong = 0;
      Object.keys(state.attempts).forEach(function (k) {
        var at = state.attempts[k];
        if (at.sub) { done++; scoreSum += at.score; wrong += (answeredCount(at) - at.correct); }
        total += answeredCount(at);
      });
      return { doneRounds: done, avgScore: done ? Math.round(scoreSum / done * 10) / 10 : 0, answered: total, wrong: wrong };
    }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
