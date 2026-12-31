/*!
 * 🎯 손해평가사 1차 — 과목별 합격 예측시스템 (sonhae/predict5.js)
 * · wangpro.kr/sonhae/ #tab-predict (dv-predict) 전용 · predict5.css 와 한 쌍
 * · 3과목 × 5회 × 25문항 = 375문항 — 클릭 즉시 25문항 응시 → 정답·해설 →
 *   과목 40점 과락선 · 평균 60점 합격선 대비 참고 예측 점수 · 약점 단원 자동 집계
 * · 데이터: data/predict1_5r.json (100% 자체 제작 1차 실전모의고사 제11~20회에서 선정)
 * · 기록: localStorage sonhae.predict1.v1 (이 브라우저에만 · 외부 전송 0)
 * · 2차 예측문제는 2027년 농금원 업무방법서(업방) 공개 후 구성 — 안내 카드 → 기존 업방 알림 모달
 * · 2026-12-31 신설
 */
(function () {
  'use strict';

  var DATA_URL = 'data/predict1_5r.json?v=20261231a';
  var KEY = 'sonhae.predict1.v1';
  var CIRC = ['①', '②', '③', '④'];
  var DIFF_CLASS = { '하': 'is-diff-low', '중': 'is-diff-mid', '상': 'is-diff-high' };
  var DIFF_TXT = { '하': '난이도 하', '중': '난이도 중', '상': '난이도 상' };
  var UNIT_SHORT = {
    '농어업재해보험법': '농해법',
    '농어업재해보험법 시행령': '시행령',
    '농업재해보험 손해평가요령': '손해평가요령'
  };

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function starsStr(n) {
    n = Math.max(0, Math.min(5, parseInt(n, 10) || 0));
    return '★★★★★'.slice(0, n) + '☆☆☆☆☆'.slice(0, 5 - n);
  }
  function unitShort(u) { return UNIT_SHORT[u] || u; }
  function cleanExplain(ex) {
    return String(ex || '').replace(/\s*【기본서 참조】\s*p\.\s*\d+\s*$/, '').replace(/\s+$/, '');
  }
  function mean(arr) {
    if (!arr.length) return null;
    var s = 0; for (var i = 0; i < arr.length; i++) s += arr[i];
    return s / arr.length;
  }
  function pct(a, b) { return b ? Math.round((a / b) * 100) : 0; }

  /* ---------- state ---------- */
  var D = null;
  var loadState = 'idle';   /* idle | loading | ok | error */
  var store = { v: 1, results: {} };
  var sub = null;           /* 선택 과목 id */
  var quiz = null;          /* 진행 중 회차 */
  var screenMode = 'list';  /* list | quiz | result */

  /* ---------- 저장소 ---------- */
  function loadStore() {
    try {
      var d = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (d && typeof d === 'object' && d.results && typeof d.results === 'object') {
        store.results = {};
        Object.keys(d.results).forEach(function (k) {
          var r = d.results[k];
          if (r && typeof r === 'object' && typeof r.correct === 'number') {
            var sc = Math.max(0, Math.min(100, Math.round(r.correct) * 4));
            store.results[k] = {
              correct: Math.max(0, Math.min(25, Math.round(r.correct))),
              score: sc,
              best: Math.max(sc, typeof r.best === 'number' ? Math.max(0, Math.min(100, Math.round(r.best))) : 0),
              tries: Math.max(1, Math.round(r.tries || 1)),
              at: r.at || 0
            };
          }
        });
      }
    } catch (e) { store.results = {}; }
  }
  function saveStore() {
    try { localStorage.setItem(KEY, JSON.stringify({ v: 1, results: store.results })); } catch (e) {}
  }
  function rkey(sid, round) { return sid + ':' + round; }
  function getResult(sid, round) { return store.results[rkey(sid, round)] || null; }

  /* ---------- 데이터 ---------- */
  function getSubject(sid) {
    if (!D) return null;
    for (var i = 0; i < D.subjects.length; i++) if (D.subjects[i].id === sid) return D.subjects[i];
    return D.subjects[0];
  }
  function ensureData() {
    if (loadState === 'ok' || loadState === 'loading') return;
    loadState = 'loading';
    showMsg('🎯 1차 과목별 예측 375문항을 불러오는 중…');
    fetch(DATA_URL, { cache: 'no-cache' })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (json) {
        if (!json || !json.subjects || json.subjects.length !== 3) throw new Error('bad data');
        D = json;
        loadState = 'ok';
        if (!sub) sub = D.subjects[0].id;
        hideMsg();
        var body = $('p5Body');
        if (body) body.hidden = false;
        renderAll();
      })
      .catch(function () {
        loadState = 'error';
        showMsg('⚠️ 예측 문제를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.' +
          '<br><button type="button" class="btn btn-ghost" data-p5-act="retry">다시 불러오기</button>');
      });
  }
  function showMsg(html) {
    var m = $('p5Msg');
    if (!m) return;
    m.innerHTML = html;
    m.hidden = false;
    var body = $('p5Body');
    if (body) body.hidden = true;
  }
  function hideMsg() {
    var m = $('p5Msg');
    if (m) { m.hidden = true; m.innerHTML = ''; }
  }

  /* ---------- 목록 화면 ---------- */
  function subjectStats(s) {
    var scores = [];
    s.rounds.forEach(function (r) {
      var res = getResult(s.id, r.round);
      if (res) scores.push(res.best);
    });
    return {
      n: scores.length,
      avg: scores.length ? mean(scores) : null,
      best: scores.length ? Math.max.apply(null, scores) : null
    };
  }

  function renderSubjBar() {
    var host = $('p5SubjBar');
    if (!host) return;
    var html = '';
    D.subjects.forEach(function (s) {
      var st = subjectStats(s);
      var on = s.id === sub;
      html += '<button type="button" class="p5-subj' + (on ? ' is-on' : '') + '" role="tab" aria-selected="' + (on ? 'true' : 'false') + '" data-p5-sub="' + esc(s.id) + '">' +
        '<span class="p5-subj-ico" aria-hidden="true">' + s.icon + '</span>' +
        '<span class="p5-subj-nm">' + esc(s.short) + '</span>' +
        '<span class="p5-subj-sub">' + (st.n ? ('응시 ' + st.n + '/5회') : '5회 · 125문항') + '</span>' +
        '</button>';
    });
    host.innerHTML = html;
  }

  function renderSubjCap() {
    var host = $('p5SubjCap');
    if (!host || !D) return;
    var s = getSubject(sub);
    var r0 = s.rounds[0];
    var parts = [];
    Object.keys(r0.unitCount).forEach(function (u) { parts.push(unitShort(u) + ' ' + r0.unitCount[u]); });
    var st = subjectStats(s);
    host.innerHTML = '<b>' + esc(s.no) + ' ' + esc(s.name) + '</b> — 5회 × 25문항 = 125문항' +
      '<small>회차마다 ' + esc(parts.join(' · ')) + ' · 난이도(하·중·상) · 빈출 별점(★1~5) · 기본서 쪽수 배지</small>' +
      (st.n ? '<small>내 참고 예측 점수 <b>' + Math.round(st.avg) + '점</b> (응시 ' + st.n + '/5회 · 회차 최고점 평균)</small>' : '');
  }

  function renderRounds() {
    var host = $('p5Rounds');
    if (!host || !D) return;
    var s = getSubject(sub);
    var html = '';
    s.rounds.forEach(function (r) {
      var res = getResult(s.id, r.round);
      var cls = 'p5-round';
      var state = '미응시';
      var aria;
      if (res) {
        cls += res.best < 40 ? ' is-fail' : ' is-done';
        state = res.best < 40 ? (res.best + '점 · 과락 위험') : (res.best + '점');
        aria = r.label + ' — 내 최고 ' + res.best + '점 (' + res.tries + '회 응시) · 다시 풀기';
      } else {
        aria = r.label + ' — ' + r.count + '문항 응시하기';
      }
      var dc = r.diffCount || {};
      var uc = [];
      Object.keys(r.unitCount).forEach(function (u) { uc.push(unitShort(u) + ' ' + r.unitCount[u]); });
      html += '<button type="button" class="' + cls + '" data-p5-round="' + r.round + '" role="listitem" aria-label="' + esc(aria) + '">' +
        '<span class="p5-round-top"><span class="p5-round-name">' + esc(r.label) + '</span><span class="p5-round-state">' + esc(state) + '</span></span>' +
        '<span class="p5-round-meta">' + r.count + '문항 · ★' + Number(r.starAvg).toFixed(1) + ' · 상' + (dc['상'] || 0) + ' 중' + (dc['중'] || 0) + ' 하' + (dc['하'] || 0) + '</span>' +
        '<span class="p5-round-units">' + esc(uc.join(' · ')) + '</span>' +
        '<span class="p5-round-cta">' + (res ? '다시 풀기 →' : '응시하기 →') + '</span>' +
        '</button>';
    });
    host.innerHTML = html;
  }

  /* 3과목 참고 예측 점수 — 목록의 #p5Total 과 결과 화면 공용 */
  function totalInnerHTML() {
    var attempted = 0, totalRounds = 0, att = [], cells = '';
    D.subjects.forEach(function (s) {
      var st = subjectStats(s);
      totalRounds += s.rounds.length;
      if (st.n) { attempted += st.n; att.push({ s: s, st: st }); }
      cells += '<div class="p5-total-cell' + (st.n && st.avg < 40 ? ' is-fail' : '') + '">' +
        '<b>' + esc(s.short) + '</b>' +
        (st.n ? '<strong>' + Math.round(st.avg) + '<small>점</small></strong>' : '<strong class="is-none">—</strong>') +
        '<em>' + (st.n ? ('응시 ' + st.n + '/5회') : '미응시') + '</em></div>';
    });
    var html = '<p class="p5-total-h">🎯 3과목 참고 예측 점수 <span>응시 ' + attempted + '/' + totalRounds + '회</span></p>';
    html += '<div class="p5-total-grid">' + cells + '</div>';
    if (!att.length) {
      html += '<p class="p5-total-empty">아직 응시 기록이 없습니다 — 위에서 과목을 고르고 <b>예측 제1회</b>를 누르면 25문항이 바로 시작됩니다.</p>';
    } else {
      var avg = mean(att.map(function (x) { return x.st.avg; }));
      var verdict;
      if (att.length < D.subjects.length) {
        verdict = '1차 3과목 중 <b>' + att.length + '과목</b> 응시 완료 — 남은 ' + (D.subjects.length - att.length) + '과목까지 응시하면 3과목 참고 예측 평균이 나옵니다. (현재 ' + att.length + '과목 평균 <b>' + avg.toFixed(1) + '점</b>)';
      } else {
        var fails = att.filter(function (x) { return x.st.avg < 40; });
        if (fails.length) {
          verdict = '⚠️ <b>과락 위험</b> — ' + fails.map(function (x) { return x.s.short + ' ' + Math.round(x.st.avg) + '점'; }).join(', ') +
            ' (과락선 40점 미만) · 3과목 평균 <b>' + avg.toFixed(1) + '점</b>';
        } else if (avg < 60) {
          verdict = '합격선 60점까지 <b>' + (60 - avg).toFixed(1) + '점</b> 부족 — 3과목 평균 <b>' + avg.toFixed(1) + '점</b> (과락 없음)';
        } else {
          verdict = '✅ <b>합격선 충족</b> — 3과목 평균 <b>' + avg.toFixed(1) + '점</b> (합격선 60점 이상 · 3과목 모두 40점 이상)';
        }
      }
      html += '<p class="p5-total-verdict">' + verdict + '</p>';
    }
    html += '<p class="p5-total-note">※ 기출·자체 문항 데이터 기반 참고 지표이며 합격을 보장하지 않습니다. · 25문항 × 4점 = 100점 환산 · 과락선 40점 · 합격선 60점(3과목 평균)</p>';
    return html;
  }

  function renderTotal() {
    var host = $('p5Total');
    if (!host || !D) return;
    host.innerHTML = totalInnerHTML();
  }

  function renderAll() {
    if (!D) return;
    if (!sub) sub = D.subjects[0].id;
    renderSubjBar();
    renderSubjCap();
    renderRounds();
    renderTotal();
  }

  /* ---------- 응시 화면 ---------- */
  function focusQuizTop() {
    var qz = $('p5Quiz');
    if (qz && qz.scrollIntoView) {
      try { qz.scrollIntoView({ block: 'start' }); return; } catch (e) {}
    }
    try { window.scrollTo(0, 0); } catch (e) {}
  }

  function startRound(round) {
    if (!D) return;
    var s = getSubject(sub);
    var r = s.rounds[round - 1];
    if (!r) return;
    quiz = { sid: s.id, round: round, idx: 0, answers: [], revealed: false, correct: 0 };
    screenMode = 'quiz';
    $('p5Home').hidden = true;
    $('p5Quiz').hidden = false;
    renderQuiz();
    focusQuizTop();
  }

  function renderQuiz() {
    var host = $('p5Quiz');
    if (!host || !quiz) return;
    var s = getSubject(quiz.sid);
    var r = s.rounds[quiz.round - 1];
    var total = r.qs.length;
    var q = r.qs[quiz.idx];
    var chosen = quiz.answers[quiz.idx];
    var revealed = !!quiz.revealed;
    var wrongSoFar = quiz.idx - quiz.correct;

    var h = '';
    h += '<div class="p5q-top">' +
      '<button type="button" class="p5q-back" data-p5-act="back">← 회차 목록</button>' +
      '<span class="p5q-title">' + esc(s.no) + ' ' + esc(s.short) + ' · ' + esc(r.label) + '</span>' +
      '</div>';
    h += '<div class="p5q-prog">' +
      '<span class="p5q-prog-tx">문 <b>' + (quiz.idx + 1) + '</b> / ' + total + '</span>' +
      '<div class="p5q-meter" role="progressbar" aria-label="진행률" aria-valuemin="0" aria-valuemax="' + total + '" aria-valuenow="' + quiz.idx + '"><i style="width:' + Math.round((quiz.idx / total) * 100) + '%"></i></div>' +
      '<span class="p5q-prog-sc"><b class="ok">✓ ' + quiz.correct + '</b> <b class="bad">✗ ' + wrongSoFar + '</b></span>' +
      '</div>';

    h += '<article class="p5q-card">';
    h += '<div class="p5q-badges">' +
      '<span class="p5b is-unit">' + esc(q.unit) + '</span>' +
      '<span class="p5b ' + DIFF_CLASS[q.diff] + '">' + DIFF_TXT[q.diff] + '</span>' +
      '<span class="p5b is-star" aria-label="빈출 별점 5점 만점에 ' + q.stars + '점">' + starsStr(q.stars) + '</span>' +
      '<span class="p5b is-page">📖 기본서 p.' + q.page + '</span>' +
      '</div>';
    h += '<p class="p5q-topic">' + esc(q.topic) + '</p>';
    h += '<h3 class="p5q-stem">' + esc(q.stem) + '</h3>';
    h += '<div class="p5q-choices" role="group" aria-label="보기 선택 — 누르면 즉시 채점">';
    for (var i = 0; i < q.choices.length; i++) {
      var cls = 'p5c';
      if (revealed) {
        if (i === q.answer - 1) cls += ' is-correct';
        else if (i === chosen) cls += ' is-wrong';
        else cls += ' is-dim';
      }
      h += '<button type="button" class="' + cls + '" data-p5-choice="' + i + '"' + (revealed ? ' disabled' : '') + '>' +
        '<span class="p5c-no" aria-hidden="true">' + CIRC[i] + '</span>' +
        '<span class="p5c-tx">' + esc(q.choices[i]) + '</span>' +
        '</button>';
    }
    h += '</div>';

    if (revealed) {
      var ok = chosen === q.answer - 1;
      h += '<div class="p5q-fb ' + (ok ? 'is-ok' : 'is-bad') + '">' +
        '<p class="p5q-verdict">' + (ok ? '✅ 정답입니다!' : '❌ 오답 — 정답 ' + CIRC[q.answer - 1]) + '</p>' +
        '<p class="p5q-ansline">내 답 ' + CIRC[chosen] + ' · 정답 ' + CIRC[q.answer - 1] + '</p>' +
        '<p class="p5q-ex">' + esc(cleanExplain(q.explain)) + '</p>' +
        '<ul class="p5q-notes">' + q.notes.map(function (n) { return '<li>' + esc(n) + '</li>'; }).join('') + '</ul>' +
        '<p class="p5q-law">📚 근거 ' + esc(q.law) + ' · 📖 기본서 p.' + q.page + '</p>' +
        '</div>';
      h += '<button type="button" class="p5q-next" data-p5-act="next">' + (quiz.idx === total - 1 ? '결과 보기 →' : '다음 문제 →') + '</button>';
    }
    h += '</article>';

    host.innerHTML = h;
    if (revealed) {
      var fb = host.querySelector('.p5q-fb');
      if (fb && fb.scrollIntoView) {
        try { fb.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) {}
      }
    }
  }

  function answerChoice(i) {
    if (!quiz || quiz.revealed) return;
    var s = getSubject(quiz.sid);
    var r = s.rounds[quiz.round - 1];
    var q = r.qs[quiz.idx];
    if (i < 0 || i > q.choices.length - 1) return;
    quiz.answers[quiz.idx] = i;
    quiz.revealed = true;
    if (i === q.answer - 1) quiz.correct++;
    renderQuiz();
  }

  function nextQuestion() {
    if (!quiz || !quiz.revealed) return;
    var s = getSubject(quiz.sid);
    var r = s.rounds[quiz.round - 1];
    if (quiz.idx < r.qs.length - 1) {
      quiz.idx++;
      quiz.revealed = false;
      renderQuiz();
      focusQuizTop();
    } else {
      finishRound();
    }
  }

  /* ---------- 결과 화면 ---------- */
  function finishRound() {
    var s = getSubject(quiz.sid);
    var r = s.rounds[quiz.round - 1];
    var correct = quiz.correct;
    var score = correct * 4;
    var key = rkey(quiz.sid, quiz.round);
    var prev = store.results[key] || null;
    store.results[key] = {
      correct: correct,
      score: score,
      best: Math.max(score, prev ? prev.best : 0),
      tries: (prev ? (prev.tries || 1) : 0) + 1,
      at: Date.now()
    };
    saveStore();
    screenMode = 'result';
    renderResult(correct, score);
    focusQuizTop();
  }

  function renderResult(correct, score) {
    var host = $('p5Quiz');
    if (!host || !quiz) return;
    var s = getSubject(quiz.sid);
    var r = s.rounds[quiz.round - 1];
    var total = r.qs.length;
    var passCut = score >= 40;
    var avgLine = score >= 60;
    var wrongIdx = [];
    r.qs.forEach(function (q, i) { if (quiz.answers[i] !== q.answer - 1) wrongIdx.push(i); });

    var h = '';
    h += '<div class="p5q-top">' +
      '<button type="button" class="p5q-back" data-p5-act="back">← 회차 목록</button>' +
      '<span class="p5q-title">' + esc(s.no) + ' ' + esc(s.short) + ' · ' + esc(r.label) + ' 결과</span>' +
      '</div>';

    h += '<section class="p5r-hero' + (passCut ? '' : ' is-fail') + '" aria-label="회차 채점 결과">' +
      '<p class="p5r-k">' + esc(s.no) + ' ' + esc(s.name) + ' · ' + esc(r.label) + '</p>' +
      '<p class="p5r-score">' + score + '<span>점</span></p>' +
      '<p class="p5r-sub">정답 ' + correct + ' / ' + total + ' · 오답 ' + wrongIdx.length + '</p>' +
      '<div class="p5r-lines">' +
      '<span class="p5r-line ' + (passCut ? 'is-ok' : 'is-bad') + '">과락선 40점 ' + (passCut ? ('✓ 통과 (+' + (score - 40) + '점)') : ('✗ 미달 (' + (40 - score) + '점 부족)')) + '</span>' +
      '<span class="p5r-line ' + (avgLine ? 'is-ok' : 'is-bad') + '">합격선 60점(3과목 평균 기준) ' + (avgLine ? ('✓ 이상 (+' + (score - 60) + '점)') : ('아래 (' + (60 - score) + '점 부족)')) + '</span>' +
      '</div>' +
      '</section>';

    /* 약점 단원 자동 집계 */
    var unitOrder = s.units || [];
    var us = {};
    r.qs.forEach(function (q, i) {
      if (!us[q.unit]) us[q.unit] = { n: 0, c: 0 };
      us[q.unit].n++;
      if (quiz.answers[i] === q.answer - 1) us[q.unit].c++;
    });
    var units = Object.keys(us).sort(function (a, b) { return unitOrder.indexOf(a) - unitOrder.indexOf(b); });
    var uhtml = '';
    var weak = [];
    units.forEach(function (u) {
      var x = us[u];
      var p = pct(x.c, x.n);
      if (p < 80) weak.push({ u: u, c: x.c, n: x.n, p: p });
      uhtml += '<div class="p5r-unit">' +
        '<div class="p5r-unit-top"><b>' + esc(u) + '</b><span' + (p < 80 ? ' class="is-low"' : '') + '>' + x.c + ' / ' + x.n + ' · ' + p + '%</span></div>' +
        '<div class="p5r-bar' + (p < 80 ? ' is-low' : '') + '"><i style="width:' + p + '%"></i></div>' +
        '</div>';
    });
    weak.sort(function (a, b) { return a.p - b.p; });
    var weakLine;
    if (!weak.length) {
      weakLine = '<p class="p5r-weak is-good">🎉 모든 단원 정답률 80% 이상 — 이번 회차 약점 단원이 없습니다.</p>';
    } else {
      weakLine = '<p class="p5r-weak">🔥 약점 단원 — ' + weak.map(function (w) {
        return '<b>' + esc(w.u) + '</b> (' + w.c + '/' + w.n + ' · ' + w.p + '%)';
      }).join(' · ') + ' → 먼저 복습하세요!</p>';
    }
    h += '<section class="p5r-card" aria-label="약점 단원 자동 집계">' +
      '<h3 class="p5r-h">🧩 약점 단원 자동 집계 <span>' + units.length + '개 단원</span></h3>' +
      '<div class="p5r-units">' + uhtml + '</div>' + weakLine +
      '</section>';

    /* 3과목 참고 예측 점수 */
    h += '<section class="p5-total" aria-label="3과목 참고 예측 점수">' + totalInnerHTML() + '</section>';

    /* 오답 다시 보기 */
    h += '<section class="p5r-card" aria-label="오답 다시 보기">' +
      '<h3 class="p5r-h">❌ 오답 다시 보기 <span>' + wrongIdx.length + '문항</span></h3>';
    if (!wrongIdx.length) {
      h += '<p class="p5r-weak is-good">💯 전 문항 정답! 오답이 없습니다.</p>';
    } else {
      wrongIdx.forEach(function (qi) {
        var q = r.qs[qi];
        var my = quiz.answers[qi];
        h += '<details class="p5r-wrong"><summary>' +
          '<span class="p5r-wq-no">문 ' + (qi + 1) + '</span>' +
          '<span class="p5r-wq-tx">' + esc(q.topic) + ' · ' + esc(q.unit) + '</span>' +
          '</summary><div class="p5r-wbody">' +
          '<p class="p5r-wstem">' + esc(q.stem) + '</p>' +
          '<ul class="p5r-wch">' +
          q.choices.map(function (c, ci) {
            var cls = ci === q.answer - 1 ? 'is-correct' : (ci === my ? 'is-wrong' : '');
            return '<li' + (cls ? ' class="' + cls + '"' : '') + '>' + CIRC[ci] + ' ' + esc(c) + (ci === q.answer - 1 ? ' ✓' : (ci === my ? ' ✗ 내 답' : '')) + '</li>';
          }).join('') +
          '</ul>' +
          '<p class="p5r-wex"><b>해설</b> ' + esc(cleanExplain(q.explain)) + '</p>' +
          '<p class="p5q-law">📚 근거 ' + esc(q.law) + ' · 📖 기본서 p.' + q.page + ' · 빈출 ' + starsStr(q.stars) + ' · 난이도 ' + esc(q.diff) + '</p>' +
          '</div></details>';
      });
    }
    h += '</section>';

    /* 다음 행동 */
    var nextBtn = '';
    if (quiz.round < s.rounds.length) {
      nextBtn = '<button type="button" class="p5r-next" data-p5-act="next-round" data-round="' + (quiz.round + 1) + '">' + esc(s.short) + ' 예측 제' + (quiz.round + 1) + '회 도전 →</button>';
    } else {
      var cur = D.subjects.indexOf(s);
      var ns = D.subjects[(cur + 1) % D.subjects.length];
      nextBtn = '<button type="button" class="p5r-next" data-p5-act="next-sub" data-sub="' + esc(ns.id) + '">' + esc(ns.short) + ' 제1회 도전 →</button>';
    }
    h += '<div class="p5r-cta">' + nextBtn +
      '<button type="button" class="p5r-back" data-p5-act="back">← 회차 목록으로</button>' +
      '</div>';

    host.innerHTML = h;
  }

  /* ---------- 화면 전환 ---------- */
  function backToList() {
    quiz = null;
    screenMode = 'list';
    var qh = $('p5Quiz');
    if (qh) { qh.hidden = true; qh.innerHTML = ''; }
    var home = $('p5Home');
    if (home) home.hidden = false;
    renderAll();
    try { window.scrollTo(0, 0); } catch (e) {}
  }

  function setSubject(sid) {
    if (!D || sid === sub) return;
    sub = sid;
    renderSubjBar();
    renderSubjCap();
    renderRounds();
    try {
      var cap = $('p5SubjCap');
      if (cap && cap.scrollIntoView) cap.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    } catch (e) {}
  }

  /* ---------- 이벤트 ---------- */
  function bind() {
    var bar = $('p5SubjBar');
    if (bar) bar.addEventListener('click', function (ev) {
      var b = ev.target && ev.target.closest ? ev.target.closest('[data-p5-sub]') : null;
      if (b) setSubject(b.getAttribute('data-p5-sub'));
    });
    var rounds = $('p5Rounds');
    if (rounds) rounds.addEventListener('click', function (ev) {
      var b = ev.target && ev.target.closest ? ev.target.closest('[data-p5-round]') : null;
      if (b) startRound(parseInt(b.getAttribute('data-p5-round'), 10));
    });
    var qz = $('p5Quiz');
    if (qz) qz.addEventListener('click', function (ev) {
      var t = ev.target;
      if (!t || !t.closest) return;
      var ch = t.closest('[data-p5-choice]');
      if (ch) { answerChoice(parseInt(ch.getAttribute('data-p5-choice'), 10)); return; }
      var act = t.closest('[data-p5-act]');
      if (!act) return;
      var a = act.getAttribute('data-p5-act');
      if (a === 'next') { nextQuestion(); return; }
      if (a === 'back') { backToList(); return; }
      if (a === 'next-round') {
        var rd = parseInt(act.getAttribute('data-round'), 10);
        startRound(rd);
        return;
      }
      if (a === 'next-sub') {
        var ns = act.getAttribute('data-sub');
        sub = ns;
        backToList();
        startRound(1);
        return;
      }
    });
    var msg = $('p5Msg');
    if (msg) msg.addEventListener('click', function (ev) {
      var b = ev.target && ev.target.closest ? ev.target.closest('[data-p5-act="retry"]') : null;
      if (b) { loadState = 'idle'; ensureData(); }
    });
    var ub = $('p5UpbangBtn');
    if (ub) ub.addEventListener('click', function () {
      var nb = $('ubbangNotifyBtn');
      if (nb) { nb.click(); return; }
      /* 알림 모달 스크립트가 없을 때 대체: 홈의 업방 배너로 이동 */
      try { location.hash = ''; } catch (e) {}
      var bn = $('ubbangBn');
      if (bn && bn.scrollIntoView) bn.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  }

  /* ---------- 시작 ---------- */
  function isPredictHash() {
    var h = (location.hash || '').replace('#', '').toLowerCase();
    return h === 'tab-predict' || h === 'panel-predict' || h === 'predict';
  }
  function boot() {
    var host = $('panel-predict');
    if (!host || host.getAttribute('data-p5-boot') === '1') return;
    host.setAttribute('data-p5-boot', '1');
    loadStore();
    bind();
    var dv = $('dv-predict');
    var kick = function () { if (dv && !dv.hidden) ensureData(); };
    if (!dv || !dv.hidden || isPredictHash()) ensureData();
    if (dv && window.MutationObserver) {
      try {
        new MutationObserver(function () { if (!dv.hidden) ensureData(); }).observe(dv, { attributes: true, attributeFilter: ['hidden'] });
      } catch (e) {}
    }
    window.addEventListener('hashchange', function () { if (isPredictHash()) ensureData(); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
