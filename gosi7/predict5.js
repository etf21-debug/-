/*!
 * 🎯 기출 PASS 공무원(gosi7) — 과목별 예측시스템 (gosi7/predict5.js)
 * · 4과목(행정법·경제학·행정학·헌법) × 5회 × 20문항 = 400문항
 * · 데이터: gosi7/predict5-data-<subject>.js → window.GOSI7_PREDICT5_STORE[subject] (과목별 지연 로드)
 * · 원천: gosi7/data 공개 기출 4,835문항 중 선별 · 문항 원문 그대로 (없는 문항 지어내기 0)
 * · 저장: 이 브라우저 localStorage 'gosi7.predict5.v1' 만 — 서버 전송 0 · 외부 API 0
 * · 기능: 과목 탭 → 제1~5회 → 즉시 응시(4·5지선다) → 제출·즉시 채점 → 합격선 60점·과락 40점 대비 참고 예측 점수
 *         · 실시간/결과 HUD(진행·정답률·참고 예측 점수) · 단원별 정답률 · 약점 단원 TOP 3 · 오답노트
 *         · 오답만 다시 풀기 · ⚡ 즉시 채점 토글 · localStorage 자동 저장 · 경제학 원본 이미지 · 행정법 기본서 p.XX 배지
 * · 2026-12-31 신설 (pass/predict5.js 표준)
 */
(function () {
  'use strict';

  var SUBJECTS = [
    { id: 'adminlaw', num: '①', name: '행정법', short: '행정법', icon: '⚖️', exam: '7급 2차 · 국회 8급' },
    { id: 'econ', num: '②', name: '경제학', short: '경제학', icon: '💹', exam: '7급 2차 · 국회 8급' },
    { id: 'adminsci', num: '③', name: '행정학', short: '행정학', icon: '📊', exam: '7급 2차 · 국회 8급' },
    { id: 'const', num: '④', name: '헌법', short: '헌법', icon: '📜', exam: '7급 2차 · 국회 8급' }
  ];
  var SMAP = {};
  SUBJECTS.forEach(function (s) { SMAP[s.id] = s; });

  var KEY = 'gosi7.predict5.v1';
  var DATA_VER = '20261231a';
  var CNO = ['①', '②', '③', '④', '⑤'];
  var PASS_LINE = 60;
  var CUT_LINE = 40;
  var PER_ROUND = 20;
  var PER_Q = 5;

  var STORE = window.GOSI7_PREDICT5_STORE || (window.GOSI7_PREDICT5_STORE = {});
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
    sc.src = 'data/predict5-data-' + id + '.js?v=' + DATA_VER;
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
    return {
      a: new Array(PER_ROUND).fill(0), rv: new Array(PER_ROUND).fill(false),
      sub: false, retrying: false, doneAt: 0, score: 0, correct: 0, startedAt: Date.now()
    };
  }
  function blankState() { return { v: 1, active: 'adminlaw', instant: true, attempts: {} }; }
  function loadState() {
    var raw = null, s = null;
    try { raw = localStorage.getItem(KEY); } catch (e) {}
    if (raw) { try { s = JSON.parse(raw); } catch (e) { s = null; } }
    var out = blankState();
    if (!s || typeof s !== 'object') return out;
    if (SMAP[s.active]) out.active = s.active;
    out.instant = (typeof s.instant === 'boolean') ? s.instant : true;
    if (s.attempts && typeof s.attempts === 'object') {
      Object.keys(s.attempts).forEach(function (k) {
        var m = /^(adminlaw|econ|adminsci|const)-([1-5])$/.exec(k);
        if (!m) return;
        var at = s.attempts[k];
        if (!at || typeof at !== 'object' || !Array.isArray(at.a) || at.a.length !== PER_ROUND) return;
        var na = blankAttempt();
        for (var i = 0; i < PER_ROUND; i++) {
          var v = Number(at.a[i]);
          na.a[i] = (v >= 1 && v <= 5) ? v : 0;
          na.rv[i] = !!(Array.isArray(at.rv) && at.rv[i]);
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
  function revealedCount(at) {
    if (!at) return 0;
    var n = 0;
    for (var i = 0; i < PER_ROUND; i++) if (at.a[i] >= 1 && (at.sub || (at.rv && at.rv[i]))) n++;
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
      if (at && at.sub) { done++; sum += at.score; wrong += (answeredCount(at) - at.correct); }
    }
    return { done: done, avg: done ? Math.round(sum / done * 10) / 10 : 0, wrong: wrong };
  }

  function renderTabs() {
    var h = '';
    SUBJECTS.forEach(function (s) {
      var on = state.active === s.id;
      var st = subjectDoneStats(s.id);
      h += '<button type="button" role="tab" class="p5-tab' + (on ? ' is-on' : '') + '" id="tab-' + s.id + '" data-tab="' + s.id + '" aria-selected="' + (on ? 'true' : 'false') + '" aria-controls="subjectPanel">' +
        '<span class="t-n">' + s.num + ' ' + esc(s.exam) + '</span>' +
        '<span class="t-nm">' + (st.done ? '<span class="t-dot" aria-hidden="true"></span>' : '') + esc(s.short) + '</span>' +
        '<span class="t-ct">5회 × 20 · 100문항' + (st.done ? ' · ' + st.done + '회 완료' : '') + '</span>' +
        '</button>';
    });
    $('subjectTabs').innerHTML = h;
  }

  function bookBadge(q) {
    try {
      if (q.subject === 'adminlaw' && window.TBRef && typeof window.TBRef.btn === 'function') {
        var b = window.TBRef.btn(q.srcId);
        if (b) return b;
      }
    } catch (e) {}
    if (q.bookPage) {
      return '<span class="q5-booksoon">📖 ' + esc(q.bookName || '기본서') + ' p.' + esc(q.bookPage) + (q.bookExact ? '' : ' (단원 첫 쪽)') + '</span>';
    }
    return '';
  }

  function roundStatus(sub, r) {
    var at = getAttempt(sub, r);
    var n = answeredCount(at);
    if (at && at.sub) {
      return { cls: 'is-done', html: '<span class="r-st">채점 완료 · 정답 ' + at.correct + '/' + PER_ROUND + '</span><span class="r-score">' + at.score + '점</span>' };
    }
    if (n > 0) {
      return { cls: 'is-doing', html: '<span class="r-st">응시 중 · ' + n + '/' + PER_ROUND + ' 답함</span><span class="r-bar"><span style="width:' + Math.round(n / PER_ROUND * 100) + '%"></span></span>' };
    }
    return { cls: '', html: '<span class="r-st">미응시 — 눌러서 바로 응시</span>' };
  }

  function renderSubjectPanel(data) {
    var sub = data.meta.id, s = SMAP[sub];
    var sm = data.summary || {};
    var wrongTotal = 0;
    for (var rr = 1; rr <= 5; rr++) {
      var at0 = getAttempt(sub, rr);
      if (at0 && at0.sub) wrongTotal += (answeredCount(at0) - at0.correct);
    }
    var diff = sm.difficulty || {};
    var h = '';
    h += '<div class="p5-subj-head">' +
      '<span class="p5-subj-ic" aria-hidden="true">' + s.icon + '</span>' +
      '<div class="p5-subj-title"><h2>' + s.num + ' ' + esc(data.meta.name) + '</h2>' +
      '<p>' + esc(data.meta.exam) + ' · 과목별 5회 × 20문항 = <b>100문항</b> · 4·5지선다 원문 그대로</p></div>' +
      '</div>';
    h += '<p class="p5-gampyeong">🎓 <b>선별 기준</b> — ' + esc(data.meta.intro) + '</p>';
    h += '<p class="p5-grid-note" style="margin:0 0 8px">📊 공개 기출 ' + (data.poolSize || '') + '문항 중 100문항 선별 · 난이도 상 ' + (diff['상'] || 0) + ' / 중 ' + (diff['중'] || 0) + ' / 하 ' + (diff['하'] || 0) +
      ' · 빈출 별점 평균 ' + (sm.stars ? (Math.round(avgStars(sm.stars) * 100) / 100) : '-') + '점 · 풀이 수록 ' + (sm.solCount || 0) + '문항' + (data.meta.hasBook ? ' · 기본서 쪽수 배지 ' + (sm.bookCount || 0) + '문항' : '') + '</p>';
    h += '<div class="p5-grid" role="group" aria-label="' + esc(s.short) + ' 회차 선택 — 제1회~제5회 각 20문항">';
    data.rounds.forEach(function (ro) {
      var st = roundStatus(sub, ro.round);
      h += '<button type="button" class="p5-round ' + st.cls + '" data-act="open-round" data-sub="' + sub + '" data-round="' + ro.round + '" aria-label="' + esc(s.short) + ' 제' + ro.round + '회 20문항 응시">' +
        '<span class="r-top"><span class="r-t">제' + ro.round + '회</span><span class="r-q">20문항</span></span>' +
        st.html +
        '</button>';
    });
    h += '</div>';
    h += '<p class="p5-grid-note">회차를 누르면 즉시 응시 화면이 열립니다 · 제출하면 바로 채점 · 합격선 60점·과락 40점 대비 참고 예측 점수 · 단원별 정답률 · 약점 단원 TOP 3 · 오답노트 · ⚡ 즉시 채점 토글</p>';
    if (wrongTotal > 0) {
      h += '<div style="margin-top:8px"><button type="button" class="p5-btn" id="openNoteBtn" data-act="open-note" data-sub="' + sub + '">📕 내 오답노트 모아보기 (' + wrongTotal + '문항)</button></div>';
    }
    $('subjectPanel').innerHTML = h;
  }

  function avgStars(st) {
    var tot = 0, sum = 0;
    Object.keys(st).forEach(function (k) { tot += st[k]; sum += Number(k) * st[k]; });
    return tot ? sum / tot : 0;
  }

  function renderOverall() {
    var totalDone = 0, sum = 0, chips = '';
    SUBJECTS.forEach(function (s) {
      var st = subjectDoneStats(s.id);
      totalDone += st.done; sum += st.avg * st.done;
      chips += '<span class="p5-prog-chip">' + s.num + ' ' + esc(s.short) + ' <b>' + st.done + '/5회</b>' + (st.done ? ' · ' + st.avg + '점' : '') + '</span>';
    });
    var avg = totalDone ? Math.round(sum / totalDone * 10) / 10 : 0;
    $('overallPanel').innerHTML = '<h3>📊 내 학습 현황 — 완료 ' + totalDone + '/20회' + (totalDone ? ' · 평균 ' + avg + '점' : '') + '</h3>' +
      '<div class="p5-prog-row">' + chips + '</div>' +
      '<p class="p5-grid-note">응시 기록은 이 브라우저(localStorage)에만 저장됩니다 · 외부 전송 0 · 합격선 60점·과락 40점 대비 참고 지표(합격 여부와 무관)</p>';
  }

  function setActive(id) {
    if (!SMAP[id]) return;
    state.active = id;
    saveState();
    renderTabs();
    $('subjectPanel').innerHTML = '<p style="margin:4px 0;font-size:12px;color:#5f6f69;font-weight:700">📖 ' + esc(SMAP[id].name) + ' 100문항 불러오는 중…</p>';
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
      cur = { sub: sub, round: +r, meta: data.meta, questions: ro.qs, poolSize: data.poolSize };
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
    var rv = !!(at && at.rv && at.rv[q.no - 1]);
    var locked = st || rv || !!(at && at.retrying && sel === q.answer);
    var diffCls = q.difficulty === '상' ? 'd2' : (q.difficulty === '중' ? 'd1' : 'd0');
    var h = '';
    var cls = 'q5' + (locked ? (sel === q.answer ? ' is-right' : ' is-wrong' + (sel ? '' : ' is-skip')) : '');
    h += '<article class="' + cls + '" id="q5-' + q.id + '" data-id="' + q.id + '" data-no="' + q.no + '" aria-labelledby="stem-' + q.id + '">';
    h += '<div class="q5-head">' +
      '<span class="q5-no">No.' + pad2(q.no) + '</span>' +
      '<span class="q5-unit">' + esc(q.unit) + '</span>' +
      '<span class="q5-diff ' + diffCls + '">난이도 ' + esc(q.difficulty) + '</span>' +
      '<span class="q5-stars" aria-label="빈출 별점 ' + q.stars + '점 (5점 만점)">' + starsHTML(q.stars) + '</span>' +
      '<span class="q5-meta-r">' +
      (q.year >= 2025 ? '<span class="q5-newbadge">🔥 최신 기출</span>' : '') +
      '<span class="q5-prob">' + esc(q.exam) + '</span>' +
      '</span></div>';
    h += '<p class="q5-stem" id="stem-' + q.id + '">' + esc(q.stem) + '</p>';
    if (q.img) {
      h += '<div class="q5-imgwrap"><img class="q5-img" src="data/' + esc(q.img) + '" alt="' + esc(q.srcLabel) + ' 문제 자료 이미지" loading="lazy"></div>';
    }
    h += '<p class="q5-src">출처: ' + esc(q.srcLabel) + ' · 공개 기출 원문 그대로</p>';
    var nChoice = q.choices.length;
    h += '<div class="q5-choices" role="group" aria-label="' + (nChoice === 5 ? '5지선다' : '4지선다') + ' 보기 — 하나를 골라 주세요">';
    for (var c = 1; c <= nChoice; c++) {
      var cc = 'q5-choice';
      var dis = '';
      var aria = '';
      if (locked) {
        dis = ' disabled';
        if (c === q.answer) cc += ' is-correct' + (sel === c ? ' is-sel' : '');
        else if (c === sel) cc += ' is-wrong';
        else cc += ' is-dim';
        aria = c === q.answer ? ' aria-label="정답 ' + CNO[c - 1] + '"' : '';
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
    var sol = q.sol;
    var h = '';
    if (!sel) {
      h += '<p class="q5-verdict">⬜ 미응답 … 정답은 ' + CNO[q.answer - 1] + ' <small>내 답 없음</small></p>';
    } else if (ok) {
      h += '<p class="q5-verdict">✅ 정답! <small>내 답 ' + CNO[sel - 1] + '</small></p>';
    } else {
      h += '<p class="q5-verdict">❌ 오답… 정답은 ' + CNO[q.answer - 1] + ' <small>내 답 ' + CNO[sel - 1] + '</small></p>';
    }
    h += '<p class="q5-ansline">정답 ' + CNO[q.answer - 1] + ' — <b>' + esc(q.choices[q.answer - 1]) + '</b></p>';
    h += '<div class="q5-reschips"><span class="q5-diff ' + (q.difficulty === '상' ? 'd2' : (q.difficulty === '중' ? 'd1' : 'd0')) + '">난이도 ' + esc(q.difficulty) + '</span>' +
      '<span class="q5-stars" aria-label="빈출 별점 ' + q.stars + '점">' + starsHTML(q.stars) + '</span>' +
      '<span class="q5-prob">' + esc(q.srcLabel) + '</span></div>';
    if (sol && sol.length) {
      h += '<span class="q5-exlabel">📘 풀이</span><ol class="q5-sollist">' + sol.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol>';
    } else if (q.explain) {
      h += '<span class="q5-exlabel">해설</span><p class="q5-explain">' + esc(q.explain) + '</p>';
    } else {
      h += '<span class="q5-exlabel">해설</span><p class="q5-explain q5-noex">공개 기출 원문 문항으로 별도 해설은 제공되지 않습니다. 정답 보기와 아래 기출 분석·' + (q.subject === 'adminlaw' ? '기본서 페이지' : '단원') + '로 복습하세요.</p>';
    }
    h += '<div class="q5-reasonbox"><b>📊 기출 분석</b>' + esc(q.reasonDetail || q.reason) + '</div>';
    var bb = bookBadge(q);
    if (bb) h += '<div class="q5-bookline">' + bb + '</div>';
    else h += '<div class="q5-bookline"><span class="q5-booksoon">📖 기본서 쪽수 배지는 행정법 상·하권만 제공</span></div>';
    return h;
  }

  function examHeadHTML() {
    var s = SMAP[cur.sub];
    return '<span class="eh-row">' +
      '<span class="eh-t">' + s.num + ' ' + esc(s.name) + ' · 제' + cur.round + '회</span>' +
      '<span class="eh-meta">20문항 · 문항당 5점 · 합격선 60점 · 과락 40점 참고</span>' +
      '<button type="button" class="p5-instant" id="instantBtn" data-act="toggle-instant" aria-pressed="' + (state.instant ? 'true' : 'false') + '" aria-label="즉시 채점 ' + (state.instant ? '켜짐 — 누르면 끄기' : '꺼짐 — 누르면 켜기') + '">⚡ 즉시 채점 ' + (state.instant ? '켜짐' : '꺼짐') + '</button>' +
      '</span>' +
      '<span class="eh-note">※ 공개 기출 데이터 기반 참고 지표이며 합격을 보장하지 않습니다. · 📖 기본서 p.XX 배지는 행정법 상·하권(354쪽)만 실측 제공</span>';
  }

  function submitBarHTML() {
    var at = getAttempt(cur.sub, cur.round);
    var n = answeredCount(at);
    if (at && at.sub) {
      var wrong = n - at.correct;
      return '<div class="p5-submitinfo"><b>' + at.score + '점</b> · 정답 ' + at.correct + '/' + PER_ROUND + ' · 합격선 60점 참고</div>' +
        (wrong > 0 ? '<button type="button" class="p5-btn gold" id="retryWrongBtn" data-act="retry-wrong">🔁 오답만 다시 풀기</button>' : '') +
        '<button type="button" class="p5-btn" id="retryAllBtn" data-act="retry-all">🔄 다시 응시</button>';
    }
    if (at && at.retrying) {
      return '<div class="p5-submitinfo"><b id="barCount">' + n + '/' + PER_ROUND + '</b> 답함 · 오답만 다시 푸는 중</div>' +
        '<button type="button" class="p5-btn primary" id="submitBtn" data-act="submit">✅ 다시 제출하고 채점하기</button>';
    }
    return '<div class="p5-submitinfo"><b id="barCount">' + n + '/' + PER_ROUND + '</b> 답함 · 합격선 60점·과락 40점은 참고 기준</div>' +
      '<button type="button" class="p5-btn primary" id="submitBtn" data-act="submit">✅ 제출하고 채점하기</button>';
  }

  function updateBar() {
    if (!cur) return;
    var at = getAttempt(cur.sub, cur.round);
    var n = answeredCount(at);
    if ($('barTopCount')) $('barTopCount').textContent = String(n);
    if ($('barCount')) $('barCount').textContent = n + '/' + PER_ROUND;
  }

  function updateHud() {
    if (!cur) return;
    var at = getAttempt(cur.sub, cur.round);
    var n = answeredCount(at);
    var done = !!(at && at.sub);
    var rc = 0, rcorr = 0;
    if (at) {
      for (var i = 0; i < PER_ROUND; i++) {
        var shown = at.sub || (at.rv && at.rv[i]) || (at.retrying && at.a[i] === cur.questions[i].answer);
        if (at.a[i] >= 1 && shown) {
          rc++;
          if (at.a[i] === cur.questions[i].answer) rcorr++;
        }
      }
    }
    var rate = rc ? Math.round(rcorr / rc * 100) : null;
    var score = done ? at.score : (rc === PER_ROUND ? Math.round(rcorr * PER_Q) : null);
    var hud = $('examHud');
    if (!hud) return;
    var cls = 'p5-hud';
    if (done) cls += (at.score >= PASS_LINE ? ' is-done' : (at.score < CUT_LINE ? ' is-fail' : ''));
    var line;
    if (done) {
      var gap = Math.round((at.score - PASS_LINE) * 10) / 10;
      var cutgap = Math.round((at.score - CUT_LINE) * 10) / 10;
      line = '🎯 합격선 60점 대비 <b class="' + (gap >= 0 ? 'up' : 'down') + '">' + (gap >= 0 ? '+' : '') + gap + '점</b> · 과락 40점 대비 <b class="' + (cutgap >= 0 ? 'up' : 'down') + '">' + (cutgap >= 0 ? '+' : '') + cutgap + '점</b> · 정답 <b>' + at.correct + '/' + PER_ROUND + '</b> — ' + esc(SMAP[cur.sub].name) + ' 제' + cur.round + '회 · 참고 지표(합격 여부와 무관)';
    } else if (state.instant && rc > 0) {
      line = '⚡ 즉시 채점 중 — 지금까지 푼 <b>' + rc + '문항</b> 기준 정답률 <b>' + rate + '%</b>' + (score != null ? ' · 환산 참고 예측 점수 <b>' + score + '점</b>' : '') + ' · 20문항을 다 푼 뒤 제출하면 최종 채점됩니다.';
    } else {
      line = '합격선 <b>60점</b> · 과락 <b>40점</b> 기준 참고 지표 · 20문항을 풀고 제출하면 즉시 채점됩니다' + (state.instant ? ' (⚡ 즉시 채점 켜짐)' : '');
    }
    hud.className = cls;
    hud.innerHTML = '<div class="p5-hud-row">' +
      '<span class="p5-hud-chip">진행 <b id="hudProg">' + n + '/' + PER_ROUND + '</b></span>' +
      '<span class="p5-hud-chip">정답률 <b id="hudRate">' + (rate != null ? rate + '%' : '—') + '</b></span>' +
      '<span class="p5-hud-chip gold">참고 예측 점수 <b id="hudScore">' + (score != null ? score + '점' : '—') + '</b></span>' +
      '</div>' +
      '<div class="p5-hud-bar"><span style="width:' + Math.round(n / PER_ROUND * 100) + '%"></span></div>' +
      '<p class="p5-hud-line" id="hudLine">' + line + '</p>';
  }

  function renderExam() {
    var at = getAttempt(cur.sub, cur.round);
    var s = SMAP[cur.sub];
    $('examBarTitle').textContent = s.num + ' ' + s.short + ' · 제' + cur.round + '회 · 20문항';
    $('examHead').innerHTML = examHeadHTML();
    $('examList').innerHTML = cur.questions.map(function (q) { return cardHTML(q, at); }).join('');
    $('submitBar').innerHTML = submitBarHTML();
    updateBar();
    updateHud();
    if (at && at.sub) {
      $('resultPanel').hidden = false;
      $('resultPanel').innerHTML = resultPanelHTML(at);
    } else {
      $('resultPanel').hidden = true;
      $('resultPanel').innerHTML = '';
    }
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
    var weak = sorted.slice(0, 3);

    var h = '';
    h += '<div class="p5-res-top">' +
      '<div class="p5-res-score"><b>' + score + '</b><small>100점 환산</small></div>' +
      '<div class="p5-res-sum">' +
      '<span class="p5-res-verdict ' + vcls + '">' + vtxt + '</span>' +
      '<div class="p5-res-line">정답 <b>' + correct + '</b>/' + PER_ROUND + ' · 합격선 60점 대비 <b>' + gapTxt + '</b></div>' +
      '<div class="p5-res-line">과락선 40점 ' + (score >= CUT_LINE ? '<b>통과 (+' + Math.round((score - CUT_LINE) * 10) / 10 + '점)</b>' : '<b>미달 (' + Math.round((CUT_LINE - score) * 10) / 10 + '점 부족)</b>') + ' · 정답률 ' + Math.round(correct / PER_ROUND * 100) + '%</div>' +
      '<div class="p5-res-line">' + esc(SMAP[sub].name) + ' · 제' + cur.round + '회 · ' + todayStr() + ' 채점</div>' +
      '</div></div>';
    h += '<div class="p5-gauge" role="img" aria-label="참고 예측 점수 ' + score + '점, 합격선 60점·과락선 40점 기준"><span style="width:' + Math.min(100, score) + '%"></span><b title="과락선 40점"></b><i title="합격선 60점"></i></div>' +
      '<div class="p5-gauge-labels"><span>0점</span><span class="cut40">과락 40</span><span><b>합격선 60 참고</b></span><span>100점</span></div>';
    h += '<p class="p5-res-line" style="font-size:10.5px;color:#5f6f69">※ 회차 20문항 정답 수를 100점(문항당 5점)으로 환산한 <b>참고 예측 점수</b>입니다. 공개 기출 데이터 기반 지표이며 합격을 보장하지 않습니다.</p>';

    h += '<h3 class="p5-res-h">📊 단원별 정답률</h3>';
    stats.slice().sort(function (a, b) { return a.rate - b.rate; }).forEach(function (u) {
      h += '<div class="p5-unit-row">' +
        '<span class="p5-unit-nm" title="' + esc(u.unit) + '">' + esc(u.unit) + '</span>' +
        '<span class="p5-unit-bar"><span class="' + (u.rate < 60 ? 'low' : '') + '" style="width:' + u.rate + '%"></span></span>' +
        '<span class="p5-unit-rt">' + u.rate + '% (' + u.correct + '/' + u.total + ')</span></div>';
    });

    h += '<div class="p5-weak">⚠️ <b>약점 단원 TOP 3</b> — ' +
      weak.map(function (u, i) { return (i + 1) + '. ' + esc(u.unit) + ' ' + u.rate + '%(' + u.correct + '/' + u.total + ')'; }).join(' · ') +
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
      h += '<p class="p5-res-line">🎉 오답이 없습니다 — 20문항 모두 정답!</p>';
    }

    h += '<div class="p5-res-btns">' +
      (wrongs.length ? '<button type="button" class="p5-btn gold" data-act="retry-wrong">🔁 오답만 다시 풀기</button>' : '') +
      '<button type="button" class="p5-btn" data-act="retry-all">🔄 다시 응시</button>' +
      '<button type="button" class="p5-btn primary" data-act="go-home">← 과목·회차</button>' +
      '</div>';
    return h;
  }

  /* ───────── 동작: 보기 선택 ───────── */
  function findQ(qid) {
    if (!cur) return null;
    for (var i = 0; i < cur.questions.length; i++) if (cur.questions[i].id === qid) return cur.questions[i];
    return null;
  }

  function pick(qid, c) {
    if (!cur) return;
    var q = findQ(qid);
    if (!q) return;
    var key = akey(cur.sub, cur.round);
    var at = state.attempts[key];
    if (at && at.sub) return;
    if (!at) { at = blankAttempt(); state.attempts[key] = at; }
    if (!(c >= 1 && c <= q.choices.length)) return;
    if (at.retrying && at.a[q.no - 1] === q.answer) return;   // 다시 풀기 중 이미 맞힌 문항은 잠금
    if (at.rv && at.rv[q.no - 1]) return;                     // 즉시 채점으로 이미 공개된 문항은 잠금
    at.a[q.no - 1] = c;
    if (state.instant) at.rv[q.no - 1] = true;
    saveState();
    if (state.instant) {
      var card = document.getElementById('q5-' + qid);
      if (card) card.outerHTML = cardHTML(q, at);
    } else {
      var card2 = document.getElementById('q5-' + qid);
      if (card2) {
        var btns = card2.querySelectorAll('.q5-choice');
        for (var k = 0; k < btns.length; k++) {
          var cn = Number(btns[k].getAttribute('data-choice'));
          btns[k].classList.toggle('is-sel', cn === c);
          btns[k].setAttribute('aria-pressed', cn === c ? 'true' : 'false');
        }
      }
    }
    updateBar();
    updateHud();
  }

  /* ───────── 동작: 제출·채점 ───────── */
  function computeResult(at) {
    var correct = 0;
    cur.questions.forEach(function (q, i) { if (at.a[i] === q.answer) correct++; });
    return { correct: correct, score: Math.round(correct * PER_Q * 10) / 10 };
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
    toast('✅ 채점 완료 — ' + at.score + '점 (정답 ' + at.correct + '/' + PER_ROUND + ')');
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
          if (at.rv) at.rv[i] = false;
        }
      }
    });
    at.sub = false; at.doneAt = 0; at.score = 0; at.correct = 0;
    at.retrying = (PER_ROUND - cleared) > 0;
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

  function toggleInstant() {
    if (!cur) return;
    state.instant = !state.instant;
    saveState();
    renderExam();
    toast(state.instant ? '⚡ 즉시 채점을 켰어요 — 보기를 고르면 바로 정답·해설이 열립니다' : '즉시 채점을 껐어요 — 제출 후 한꺼번에 채점합니다');
  }

  /* ───────── 오답노트 모아보기 ───────── */
  function openNote(sub) {
    ensureSubject(sub, function (err, data) {
      if (err) { toast('⚠️ 문항을 불러오지 못했어요'); return; }
      var items = [];
      data.rounds.forEach(function (ro) {
        var at = getAttempt(sub, ro.round);
        if (!at || !at.sub) return;
        ro.qs.forEach(function (q, i) {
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
          (q.sol && q.sol.length ? '<ol class="q5-sollist">' + q.sol.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol>' : '') +
          '<p class="ni-exp">' + esc(q.reason || '') + '</p>' +
          '</div>';
      });
      $('noteBody').innerHTML = h;
      $('noteTitle').textContent = '📕 내 오답노트 — ' + SMAP[sub].short + ' (' + items.length + '문항)';
      $('noteModal').hidden = false;
    });
  }
  function closeNote() { $('noteModal').hidden = true; }

  /* ───────── 클릭 위임 ───────── */
  function onClick(e) {
    var t = e.target && e.target.closest ? e.target.closest('[data-act],[data-tab]') : null;
    if (!t) return;
    var tab = t.getAttribute('data-tab');
    if (tab) { setActive(tab); return; }
    var act = t.getAttribute('data-act');
    if (act === 'open-round') { openRound(t.getAttribute('data-sub'), Number(t.getAttribute('data-round'))); }
    else if (act === 'pick') {
      var card = t.closest('.q5');
      if (!card) return;
      pick(card.getAttribute('data-id'), Number(t.getAttribute('data-choice')));
    }
    else if (act === 'submit') submit();
    else if (act === 'retry-wrong') retryWrong();
    else if (act === 'retry-all') retryAll();
    else if (act === 'toggle-instant') toggleInstant();
    else if (act === 'go-home') showHome();
    else if (act === 'open-note') openNote(t.getAttribute('data-sub'));
    else if (act === 'jump') {
      e.preventDefault();
      var tid = t.getAttribute('data-target');
      var el = document.getElementById(tid);
      if (el) el.scrollIntoView({ block: 'start', behavior: 'smooth' });
    }
  }

  function init() {
    document.addEventListener('click', onClick);
    $('examBack').addEventListener('click', showHome);
    $('noteClose').addEventListener('click', closeNote);
    $('noteModal').addEventListener('click', function (e) { if (e.target === $('noteModal')) closeNote(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !$('noteModal').hidden) closeNote(); });
    showHome();
  }

  /* 검증용 읽기 전용 API (외부 전송 없음 · 로컬 계산만) */
  window.GOSI7_PREDICT5_APP = {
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
    toggleInstant: toggleInstant,
    openNote: openNote,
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
