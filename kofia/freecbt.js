/*! kofia 제1회 무료 체험 CBT (2026-12-31) — 4지선다 실전 CBT + 기본서 해당 페이지 열기
 *  · #mockToc '제1회 무료 체험' → 제1회 100문항 실제 4지선다 CBT (자격증별 data/free_cbt_r1_{cert}.json)
 *  · 문항·해설마다 「📖 기본서 [제N권] p.YY · [CODE]」 배지 + 「해당 페이지 열기」 버튼 → 기본서 핵심 페이지 뷰어 모달
 *    (해당 코드의 핵심 요약·암기 팁 + 이 문항의 출제 포인트 + 관련 동영상 강의 바로가기 + 전체 기본서(PDF)·수강 코드 CTA)
 *  · 진행률 · 타이머(120분) · 보기 선택 · 정답/해설 확인 · OMR 점프 · 채점 · 과목별 결과 · 오답 자동 저장(localStorage)
 *  · 외부 요청 0 · 같은 출처(data/)만 fetch · 제1회만 수록(제2회~ 유료 회차 원문 미포함) */
(function () {
  'use strict';

  var KEY = 'kofia.fcbt.v1';
  var DATA_URL = 'data/free_cbt_r1_';
  var CIRC = ['①', '②', '③', '④'];
  var DATA = {};       /* cert → data */
  var loading = {};    /* cert → Promise */
  var cur = null;      /* current cert */
  var state = null;    /* localStorage state */
  var timerId = null;
  var saveTick = 0;
  var els = {};
  var lastFocus = null;
  var pageQ = null;    /* 현재 페이지 모달을 연 문항 */

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  function readState() {
    try {
      var o = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (o && typeof o === 'object') return o;
    } catch (e) {}
    return { v: 1 };
  }
  function saveState() {
    if (!state) return;
    state.v = 1; state.updated = new Date().toISOString();
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}
  }

  function certState(cert, data) {
    var s = state[cert];
    if (!s || typeof s !== 'object') {
      s = state[cert] = { idx: 0, answers: {}, revealed: {}, wrong: [], graded: false, result: null, left: data.timeMin * 60, started: false };
    }
    if (typeof s.idx !== 'number' || s.idx < 0 || s.idx >= data.questions.length) s.idx = 0;
    if (!s.answers || typeof s.answers !== 'object') s.answers = {};
    if (!s.revealed || typeof s.revealed !== 'object') s.revealed = {};
    if (!Array.isArray(s.wrong)) s.wrong = [];
    if (typeof s.left !== 'number' || s.left < 0) s.left = data.timeMin * 60;
    if (typeof s.started !== 'boolean') s.started = false;
    if (typeof s.graded !== 'boolean') s.graded = false;
    return s;
  }

  /* =====================================================================
     DOM (1회 생성)
     ===================================================================== */
  function ensureDom() {
    if (els.ov) return;
    var ov = document.createElement('div');
    ov.id = 'fcbtOv';
    ov.className = 'fcbt';
    ov.hidden = true;
    ov.setAttribute('role', 'dialog');
    ov.setAttribute('aria-modal', 'true');
    ov.setAttribute('aria-labelledby', 'fcbtTitle');
    ov.innerHTML =
      '<div class="fcbt-shell">' +
        '<header class="fcbt-head">' +
          '<button type="button" class="fcbt-x" id="fcbtExit" aria-label="무료 체험 CBT 닫기 — 진행은 자동 저장됩니다">✕</button>' +
          '<div class="fcbt-headtx">' +
            '<span class="fcbt-eyebrow" id="fcbtEyebrow">💰 펀드 · 합격 실전모의고사</span>' +
            '<h2 class="fcbt-title" id="fcbtTitle">제1회 무료 체험 CBT</h2>' +
          '</div>' +
          '<div class="fcbt-timer" id="fcbtTimer" role="timer" aria-label="남은 시험 시간">⏱ 120:00</div>' +
        '</header>' +
        '<div class="fcbt-prog">' +
          '<div class="fcbt-progtx"><b id="fcbtPos">문항 1 / 100</b><span id="fcbtStat">답변 0 · 오답 0</span></div>' +
          '<div class="fcbt-bar" id="fcbtBar" role="progressbar" aria-label="풀이 진행률" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i id="fcbtBarFill"></i></div>' +
        '</div>' +
        '<div class="fcbt-scroll" id="fcbtScroll">' +
          '<div class="fcbt-loading" id="fcbtLoading" hidden role="status">📝 제1회 무료 체험 CBT 100문항을 불러오는 중…</div>' +
          '<div class="fcbt-exam" id="fcbtExam"></div>' +
          '<div class="fcbt-result" id="fcbtResult" hidden></div>' +
        '</div>' +
        '<footer class="fcbt-foot" id="fcbtFoot">' +
          '<button type="button" class="fcbt-nv" id="fcbtPrev">◀ 이전</button>' +
          '<button type="button" class="fcbt-nv fcbt-omrbtn" id="fcbtOmrBtn">▦ OMR</button>' +
          '<button type="button" class="fcbt-nv fcbt-nextbtn" id="fcbtNext">다음 ▶</button>' +
          '<button type="button" class="fcbt-gradebtn" id="fcbtGradeBtn">📝 채점하기</button>' +
        '</footer>' +
      '</div>' +
      /* OMR 답안지 */
      '<div class="fcbt-sheetov" id="fcbtOmrOv" hidden role="dialog" aria-modal="true" aria-labelledby="fcbtOmrTitle">' +
        '<div class="fcbt-sheet">' +
          '<div class="fcbt-sheethead">' +
            '<div><b class="fcbt-sheettitle" id="fcbtOmrTitle">▦ 답안지 OMR</b><small class="fcbt-sheetsub" id="fcbtOmrSub">번호를 누르면 바로 이동합니다</small></div>' +
            '<button type="button" class="fcbt-sheetx" id="fcbtOmrClose" aria-label="답안지 닫기">✕</button>' +
          '</div>' +
          '<div class="fcbt-omrlegend"><span class="fcbt-lg is-ans"></span>답변 <span class="fcbt-lg is-ok"></span>정답 확인 <span class="fcbt-lg is-no"></span>오답 확인 <span class="fcbt-lg is-cur"></span>현재</div>' +
          '<div class="fcbt-omrgrid" id="fcbtOmrGrid"></div>' +
          '<button type="button" class="fcbt-sheetclose" id="fcbtOmrClose2">답안지 닫기</button>' +
        '</div>' +
      '</div>' +
      /* 기본서 핵심 페이지 뷰어 모달 */
      '<div class="fcbt-pageov" id="fcbtPageOv" hidden role="dialog" aria-modal="true" aria-labelledby="fcbtPageTitle">' +
        '<div class="fcbt-pagecard">' +
          '<div class="fcbt-pagehead">' +
            '<div class="fcbt-pageheadtx"><span class="fcbt-pagekick" id="fcbtPageKick">📖 합격 요약집</span><h3 class="fcbt-pagetitle" id="fcbtPageTitle"></h3></div>' +
            '<button type="button" class="fcbt-pagex" id="fcbtPageX" aria-label="기본서 페이지 닫기">✕</button>' +
          '</div>' +
          '<div class="fcbt-pagebody" id="fcbtPageBody"></div>' +
        '</div>' +
      '</div>';

    document.body.appendChild(ov);

    els.ov = ov;
    els.eyebrow = $('fcbtEyebrow'); els.title = $('fcbtTitle'); els.timer = $('fcbtTimer');
    els.pos = $('fcbtPos'); els.stat = $('fcbtStat'); els.bar = $('fcbtBar'); els.barFill = $('fcbtBarFill');
    els.scroll = $('fcbtScroll'); els.loading = $('fcbtLoading'); els.exam = $('fcbtExam'); els.result = $('fcbtResult');
    els.foot = $('fcbtFoot'); els.prev = $('fcbtPrev'); els.next = $('fcbtNext'); els.omrBtn = $('fcbtOmrBtn'); els.gradeBtn = $('fcbtGradeBtn');
    els.omrOv = $('fcbtOmrOv'); els.omrGrid = $('fcbtOmrGrid'); els.omrSub = $('fcbtOmrSub');
    els.pageOv = $('fcbtPageOv'); els.pageKick = $('fcbtPageKick'); els.pageTitle = $('fcbtPageTitle'); els.pageBody = $('fcbtPageBody');

    ov.addEventListener('click', onClick);
    document.addEventListener('keydown', onKey, true);
  }

  /* =====================================================================
     열기 / 닫기
     ===================================================================== */
  function open(cert) {
    if (!cert || !/^(fund|cim|sec|der)$/.test(cert)) return;
    ensureDom();
    state = state || readState();
    cur = cert;
    lastFocus = document.activeElement;

    els.ov.hidden = false;
    document.documentElement.classList.add('fcbt-lock');
    els.title.textContent = '제1회 무료 체험 CBT';

    if (DATA[cert]) { ready(); return; }
    /* 로딩 */
    els.exam.innerHTML = ''; els.result.hidden = true; els.loading.hidden = false;
    els.eyebrow.textContent = '📝 합격 실전모의고사';
    els.pos.textContent = '문항 1 / 100'; els.stat.textContent = '불러오는 중…';
    els.bar.setAttribute('aria-valuenow', '0'); els.barFill.style.width = '0%';
    els.timer.textContent = '⏱ --:--';
    els.foot.hidden = true;
    try { $('fcbtExit').focus({ preventScroll: true }); } catch (e) {}

    if (!loading[cert]) {
      loading[cert] = fetch(DATA_URL + cert + '.json', { credentials: 'same-origin' })
        .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
        .then(function (d) { DATA[cert] = d; delete loading[cert]; return d; })
        .catch(function (err) { delete loading[cert]; throw err; });
    }
    loading[cert].then(function () {
      if (cur === cert && !els.ov.hidden) { ready(); }
    }).catch(function () {
      if (cur !== cert) return;
      els.loading.hidden = true;
      els.exam.innerHTML = '<div class="fcbt-err" role="alert"><b>⚠️ 제1회 무료 체험 CBT를 불러오지 못했습니다.</b><p>네트워크 상태를 확인한 뒤 다시 시도해 주세요.</p><button type="button" class="fcbt-retry" id="fcbtRetry">다시 불러오기</button></div>';
      els.stat.textContent = '불러오기 실패';
      els.exam.addEventListener('click', function retryH(e) {
        if (e.target && e.target.id === 'fcbtRetry') { els.exam.removeEventListener('click', retryH); open(cert); }
      });
    });
  }

  function ready() {
    var D = DATA[cur];
    var s = certState(cur, D);
    if (!s.started) { s.started = true; s.left = D.timeMin * 60; saveState(); }
    els.loading.hidden = true;
    els.foot.hidden = false;
    els.eyebrow.textContent = D.icon + ' ' + D.full + ' · 합격 실전모의고사';
    els.title.textContent = '제1회 무료 체험 CBT · ' + D.short;
    startTimer();
    if (s.graded && s.result) showResult(); else { els.result.hidden = true; els.exam.hidden = false; renderQ(); }
  }

  function close() {
    if (!els.ov || els.ov.hidden) return;
    stopTimer();
    if (cur && DATA[cur] && state) saveState();
    closePage();
    if (els.omrOv) els.omrOv.hidden = true;
    els.ov.hidden = true;
    document.documentElement.classList.remove('fcbt-lock');
    cur = null;
    if (lastFocus && lastFocus.focus) { try { lastFocus.focus({ preventScroll: true }); } catch (e) {} }
  }

  /* =====================================================================
     타이머 (120분 카운트다운 · 1초마다 · 10초마다 저장)
     ===================================================================== */
  function fmtTime(sec) {
    if (sec < 0) sec = 0;
    var m = Math.floor(sec / 60), s = sec % 60;
    return (m < 100 ? (m < 10 ? '0' : '') : '') + m + ':' + (s < 10 ? '0' : '') + s;
  }
  function paintTimer() {
    var s = cur && state ? state[cur] : null;
    if (!s) return;
    els.timer.textContent = '⏱ ' + fmtTime(s.left);
    els.timer.classList.toggle('is-low', s.left <= 600);
  }
  function startTimer() {
    stopTimer();
    paintTimer();
    timerId = setInterval(function () {
      if (!cur || !state || els.ov.hidden) return;
      var s = state[cur], D = DATA[cur];
      if (!s || !D || s.graded) return;
      s.left--;
      if (s.left <= 0) {
        s.left = 0; paintTimer(); saveState();
        grade(true);
        return;
      }
      paintTimer();
      if (++saveTick >= 10) { saveTick = 0; saveState(); }
    }, 1000);
  }
  function stopTimer() {
    if (timerId) { clearInterval(timerId); timerId = null; }
  }

  /* =====================================================================
     문항 렌더
     ===================================================================== */
  function pageBadge(q) {
    return '📖 기본서' + (q.vol ? ' 제' + q.vol + '권' : '') + ' p.' + q.page + ' · [' + q.code + ']';
  }
  function answerStats(s, D) {
    var answered = 0, ok = 0, bad = 0, revealed = 0;
    for (var i = 0; i < D.questions.length; i++) {
      var q = D.questions[i], a = s.answers[q.no];
      if (a) answered++;
      if (s.revealed[q.no]) { revealed++; if (a === q.answer) ok++; else bad++; }
    }
    return { answered: answered, ok: ok, bad: bad, revealed: revealed };
  }
  function renderProgress() {
    var D = DATA[cur], s = state[cur];
    var st = answerStats(s, D);
    els.pos.textContent = '문항 ' + (s.idx + 1) + ' / ' + D.questions.length;
    els.stat.textContent = '답변 ' + st.answered + ' · 정답 ' + st.ok + ' · 오답 ' + st.bad;
    var pct = Math.round(st.answered / D.questions.length * 100);
    els.bar.setAttribute('aria-valuenow', String(pct));
    els.barFill.style.width = pct + '%';
    els.prev.disabled = s.idx <= 0;
    els.next.disabled = s.idx >= D.questions.length - 1;
    els.gradeBtn.textContent = s.graded ? '📊 채점 결과 보기' : '📝 채점하기';
  }

  function renderQ() {
    var D = DATA[cur], s = state[cur];
    var q = D.questions[s.idx];
    var sel = s.answers[q.no] || 0;
    var rev = !!s.revealed[q.no];
    var h = '';
    h += '<article class="fcbt-qcard" data-qno="' + q.no + '">';
    h += '<div class="fcbt-qtags">';
    h += '<span class="fcbt-tag fcbt-tag-no">제1회 · ' + q.no + '번</span>';
    h += '<span class="fcbt-tag fcbt-tag-subj">' + esc(q.subject) + '</span>';
    if (q.area) h += '<span class="fcbt-tag">' + esc(q.area) + '</span>';
    h += '<span class="fcbt-tag">난이도 ' + esc(q.diff) + '</span>';
    h += '<span class="fcbt-tag fcbt-tag-star">빈출 ' + esc(q.freq) + '</span>';
    h += '</div>';

    h += '<div class="fcbt-pagerow">' +
      '<span class="fcbt-pgbadge">' + esc(pageBadge(q)) + '</span>' +
      '<button type="button" class="fcbt-pgopen" data-fcbt-page="' + esc(q.code) + '" aria-label="' + esc(pageBadge(q)) + ' 기본서 해당 페이지 열기">해당 페이지 열기 ›</button>' +
      '</div>';

    h += '<div class="fcbt-stem" id="fcbtStem">' + q.stem + '</div>';
    if (q.fig) h += '<div class="fcbt-fig">' + q.fig + '</div>';

    h += '<div class="fcbt-choices" role="group" aria-label="보기 선택">';
    for (var i = 0; i < 4; i++) {
      var n = i + 1, cls = 'fcbt-ch';
      if (sel === n) cls += ' is-sel';
      if (rev) { if (n === q.answer) cls += ' is-correct'; else if (sel === n) cls += ' is-wrong'; }
      h += '<button type="button" class="' + cls + '" data-fcbt-choice="' + n + '"' + (rev ? ' disabled' : '') +
        ' aria-pressed="' + (sel === n ? 'true' : 'false') + '">' +
        '<span class="fcbt-chno">' + CIRC[i] + '</span><span class="fcbt-chtx">' + q.choices[i] + '</span>' +
        (rev && n === q.answer ? '<span class="fcbt-chmark">정답</span>' : '') +
        (rev && sel === n && n !== q.answer ? '<span class="fcbt-chmark fcbt-chmark-no">내 답</span>' : '') +
        '</button>';
    }
    h += '</div>';

    if (!rev) {
      h += '<div class="fcbt-actions">' +
        '<button type="button" class="fcbt-revealbtn" id="fcbtRevealBtn"' + (sel ? '' : ' disabled') + '>🔎 정답·해설 확인</button>' +
        '<p class="fcbt-revealhint">' + (sel ? '선택한 답으로 채점합니다. 언제든 다시 고를 수 있습니다.' : '보기를 선택하면 정답과 해설을 확인할 수 있습니다.') + '</p>' +
        '</div>';
    } else {
      var ok = sel === q.answer;
      h += '<section class="fcbt-expl" id="fcbtExpl" aria-label="정답과 해설">' +
        '<div class="fcbt-verdict ' + (ok ? 'is-ok' : 'is-no') + '">' + (ok ? '⭕ 정답입니다' : '❌ 오답입니다') + ' · 정답 ' + CIRC[q.answer - 1] +
        (sel ? ' · 내 답 ' + CIRC[sel - 1] : ' · 미응답') + '</div>' +
        '<div class="fcbt-explab">📝 해설</div>' +
        '<div class="fcbt-exptx">' + q.explanation + '</div>' +
        '<div class="fcbt-pagerow fcbt-pagerow-exp">' +
        '<span class="fcbt-pgbadge">' + esc(pageBadge(q)) + '</span>' +
        '<button type="button" class="fcbt-pgopen" data-fcbt-page="' + esc(q.code) + '" aria-label="' + esc(pageBadge(q)) + ' 기본서 해당 페이지 열기">해당 페이지 열기 ›</button>' +
        '</div>' +
        '</section>';
    }
    h += '</article>';
    els.exam.innerHTML = h;
    els.exam.hidden = false;
    renderProgress();
    try { els.scroll.scrollTop = 0; } catch (e) {}
  }

  /* =====================================================================
     답안 · 해설 확인
     ===================================================================== */
  function choose(n) {
    var D = DATA[cur], s = state[cur], q = D.questions[s.idx];
    if (s.revealed[q.no] || s.graded) return;
    if (n < 1 || n > 4) return;
    s.answers[q.no] = n;
    saveState();
    renderQ();
  }
  function reveal() {
    var D = DATA[cur], s = state[cur], q = D.questions[s.idx];
    var a = s.answers[q.no];
    if (!a || s.revealed[q.no]) return;
    s.revealed[q.no] = true;
    if (a === q.answer) {
      s.wrong = s.wrong.filter(function (x) { return x !== q.no; });
    } else if (s.wrong.indexOf(q.no) < 0) {
      s.wrong.push(q.no);
    }
    saveState();
    renderQ();
    try { var e = $('fcbtExpl'); if (e && e.scrollIntoView) e.scrollIntoView({ block: 'nearest' }); } catch (e2) {}
  }

  function gotoIdx(i) {
    var D = DATA[cur], s = state[cur];
    if (i < 0 || i >= D.questions.length) return;
    s.idx = i; saveState(); renderQ();
  }

  /* =====================================================================
     OMR 답안지
     ===================================================================== */
  function openOmr() {
    var D = DATA[cur], s = state[cur];
    var st = answerStats(s, D);
    var h = '';
    for (var i = 0; i < D.questions.length; i++) {
      var q = D.questions[i], a = s.answers[q.no], rev = !!s.revealed[q.no];
      var cls = 'fcbt-omrcell';
      if (i === s.idx) cls += ' is-cur';
      if (rev) cls += (a === q.answer ? ' is-ok' : ' is-no');
      else if (a) cls += ' is-ans';
      h += '<button type="button" class="' + cls + '" data-omr-jump="' + q.no + '" aria-label="' + q.no + '번 문항으로 이동' + (a ? ' (선택 ' + CIRC[a - 1] + ')' : ' (미응답)') + '">' +
        '<b>' + q.no + '</b><i>' + (a ? CIRC[a - 1] : '·') + '</i></button>';
    }
    els.omrGrid.innerHTML = h;
    els.omrSub.textContent = '답변 ' + st.answered + ' / ' + D.questions.length + ' · 번호를 누르면 바로 이동합니다';
    els.omrOv.hidden = false;
    try { $('fcbtOmrClose').focus({ preventScroll: true }); } catch (e) {}
  }
  function closeOmr() { if (els.omrOv) els.omrOv.hidden = true; }

  /* =====================================================================
     채점 · 결과
     ===================================================================== */
  function calcResult(D, s) {
    var bySub = [], subIdx = {};
    for (var i = 0; i < D.subjects.length; i++) {
      subIdx[D.subjects[i].name] = bySub.length;
      bySub.push({ name: D.subjects[i].name, total: 0, correct: 0 });
    }
    var total = 0, correct = 0, right = 0, wrong = [];
    for (var k = 0; k < D.questions.length; k++) {
      var q = D.questions[k], a = s.answers[q.no] || 0;
      total++;
      var si = subIdx[q.subject]; if (si == null) { si = bySub.length; subIdx[q.subject] = si; bySub.push({ name: q.subject, total: 0, correct: 0 }); }
      bySub[si].total++;
      if (a && a === q.answer) { correct++; bySub[si].correct++; right++; }
      else wrong.push(q.no);
    }
    var subPass = true, cut = D.pass.cut;
    for (var m = 0; m < bySub.length; m++) {
      var gr = bySub[m];
      gr.pct = gr.total ? Math.round(gr.correct / gr.total * 1000) / 10 : 0;
      gr.pass = gr.pct >= cut;
      if (!gr.pass) subPass = false;
    }
    var pct = total ? Math.round(correct / total * 1000) / 10 : 0;
    var passTotal = pct >= D.pass.total;
    return { total: total, correct: correct, wrong: wrong, bySub: bySub, pct: pct, passTotal: passTotal, subPass: subPass, passed: passTotal && subPass, at: new Date().toISOString() };
  }

  function grade(auto) {
    var D = DATA[cur], s = state[cur];
    if (!auto) {
      var st = answerStats(s, D);
      var left = D.questions.length - st.answered;
      if (left > 0 && !window.confirm('아직 풀지 않은 문항이 ' + left + '개 있습니다.\n미응답은 오답으로 처리됩니다. 그대로 채점할까요?')) return;
    }
    var r = calcResult(D, s);
    s.graded = true; s.result = r; s.wrong = r.wrong.slice();
    saveState();
    showResult();
  }

  function wrongStem(D, no) {
    var q = D.questions[no - 1];
    var t = String(q.stem || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
    return t.length > 62 ? t.slice(0, 61) + '…' : t;
  }

  function renderResult() {
    var D = DATA[cur], s = state[cur], r = s.result;
    if (!r) return;
    var h = '';
    h += '<div class="fcbt-rescard">';
    h += '<div class="fcbt-reshead"><span class="fcbt-resicon" aria-hidden="true">🎉</span><div><div class="fcbt-reseyebrow">' + esc(D.icon + ' ' + D.full) + ' · 제1회 무료 체험 CBT</div><h3 class="fcbt-restitle">채점 완료</h3></div></div>';
    h += '<div class="fcbt-scorebox ' + (r.passed ? 'is-pass' : 'is-fail') + '">' +
      '<div class="fcbt-score"><b>' + r.correct + '</b><span> / ' + r.total + '문항</span></div>' +
      '<div class="fcbt-scoretx"><b>' + (r.pct) + '점</b><span>' + (r.passed ? '✅ 참고 합격선 통과' : '⚠️ 참고 합격선 미달') + '</span></div>' +
      '</div>';
    h += '<p class="fcbt-resline">참고 합격선 — ' + esc(D.passLabel) + ' · 미응답은 오답 처리 · <b>학습용 참고 결과</b>입니다.</p>';

    h += '<div class="fcbt-ressub"><div class="fcbt-ressubh">📊 과목별 결과</div>';
    for (var i = 0; i < r.bySub.length; i++) {
      var g = r.bySub[i];
      h += '<div class="fcbt-subrow ' + (g.pass ? 'is-ok' : 'is-no') + '">' +
        '<div class="fcbt-subtx"><b>' + esc(g.name) + '</b><small>' + g.correct + ' / ' + g.total + '문항 · ' + g.pct + '점 · ' + (g.pass ? '과락 없음' : '과락 기준 미달') + '</small></div>' +
        '<div class="fcbt-subbar"><i style="width:' + g.pct + '%"></i></div>' +
        '</div>';
    }
    h += '</div>';

    h += '<div class="fcbt-reswrong">';
    h += '<div class="fcbt-reswrongh">❌ 오답 ' + r.wrong.length + '문항 <small>이 기기에 자동 저장됐습니다 · 문항을 누르면 해설을 바로 엽니다</small></div>';
    if (r.wrong.length === 0) {
      h += '<p class="fcbt-allright">🎯 100문항 전부 정답입니다! 완벽합니다.</p>';
    } else {
      h += '<div class="fcbt-wronglist">';
      for (var k = 0; k < r.wrong.length; k++) {
        var no = r.wrong[k], q = D.questions[no - 1], a = s.answers[no] || 0;
        h += '<button type="button" class="fcbt-wrongitem" data-jump-q="' + no + '">' +
          '<span class="fcbt-wrongno">' + no + '</span>' +
          '<span class="fcbt-wrongtx"><b>' + esc(wrongStem(D, no)) + '</b><small>[' + esc(q.code) + '] p.' + q.page + ' · 정답 ' + CIRC[q.answer - 1] + (a ? ' · 내 답 ' + CIRC[a - 1] : ' · 미응답') + '</small></span>' +
          '<span class="fcbt-wronggo" aria-hidden="true">›</span></button>';
      }
      h += '</div>';
    }
    h += '</div>';

    h += '<div class="fcbt-resact">' +
      '<button type="button" class="fcbt-redo-wrong" id="fcbtRedoWrong"' + (r.wrong.length ? '' : ' disabled') + '>🔁 오답만 다시 풀기 (' + r.wrong.length + '문항)</button>' +
      '<button type="button" class="fcbt-redo-all" id="fcbtRedoAll">🔄 처음부터 다시 풀기</button>' +
      '<button type="button" class="fcbt-resclose" id="fcbtResultClose">✕ 닫기</button>' +
      '</div>';
    h += '<p class="fcbt-resnote">' + esc(D.notice) + '</p>';
    h += '</div>';
    els.result.innerHTML = h;
  }

  function showResult() {
    renderResult();
    els.exam.hidden = true;
    els.result.hidden = false;
    renderProgress();
    var r = state[cur] && state[cur].result;
    if (r) {
      els.pos.textContent = '채점 완료 · 정답 ' + r.correct + ' / ' + r.total;
      els.stat.textContent = '오답 ' + r.wrong.length + ' · ' + r.pct + '점';
      els.bar.setAttribute('aria-valuenow', '100');
      els.barFill.style.width = '100%';
    }
    try { els.scroll.scrollTop = 0; } catch (e) {}
  }
  function showExamFromResult() {
    els.result.hidden = true;
    els.exam.hidden = false;
    renderQ();
  }

  function redoWrong() {
    var D = DATA[cur], s = state[cur];
    if (!s.result || !s.result.wrong.length) return;
    var w = s.result.wrong.slice();
    for (var i = 0; i < w.length; i++) { delete s.answers[w[i]]; delete s.revealed[w[i]]; }
    s.wrong = []; s.graded = false; s.result = null; s.idx = w[0] - 1;
    saveState();
    showExamFromResult();
  }
  function redoAll() {
    var D = DATA[cur];
    if (!window.confirm('제1회 무료 체험 CBT의 답안·해설 확인 기록을 지우고 처음부터 다시 풀까요?')) return;
    state[cur] = { idx: 0, answers: {}, revealed: {}, wrong: [], graded: false, result: null, left: D.timeMin * 60, started: true };
    saveState();
    showExamFromResult();
    paintTimer();
  }

  /* =====================================================================
     기본서 핵심 페이지 뷰어 모달
     ===================================================================== */
  function openPage(code) {
    var D = DATA[cur], s = state[cur];
    if (!D || !code) return;
    var p = D.pages[code];
    var q = D.questions[s.idx];
    pageQ = q;
    if (!p) {
      p = { vol: q.vol, page: q.page, title: q.codeTitle, part: q.area || q.subject, keywords: [], points: [], tip: '', lec: null };
    }
    var volTxt = p.vol ? (' 제' + p.vol + '권') : '';
    els.pageKick.textContent = '📖 ' + D.book + volTxt;
    els.pageTitle.innerHTML = '<span class="fcbt-pgnum">p.' + p.page + '</span> <span class="fcbt-pgcode">[' + esc(code) + ']</span> ' + esc(p.title || q.codeTitle);

    var h = '';
    if (p.part) h += '<p class="fcbt-pgpart">' + esc(p.part) + '</p>';
    if (p.keywords && p.keywords.length) {
      h += '<div class="fcbt-pgkw"><b>🔑 핵심 키워드</b><span>' +
        p.keywords.slice(0, 10).map(function (k) { return '<i>' + esc(k) + '</i>'; }).join('') + '</span></div>';
    }
    h += '<section class="fcbt-pgsec">' +
      '<div class="fcbt-pgsech">📌 기본서 핵심 정리 <small>이 코드[' + esc(code) + '] · p.' + p.page + '</small></div>';
    if (p.points && p.points.length) {
      h += '<ul class="fcbt-pgpoints">';
      for (var i = 0; i < p.points.length; i++) {
        var pt = p.points[i];
        h += '<li><p>' + esc(pt.q) + '</p>' + (pt.ex ? '<small>' + esc(pt.ex) + '</small>' : '') + '</li>';
      }
      h += '</ul>';
    } else {
      h += '<p class="fcbt-pgnone">이 코드의 핵심 요약은 기본서 p.' + p.page + '에서 확인하세요.</p>';
    }
    if (p.tip) h += '<p class="fcbt-pgtip"><b>🧠 암기 팁</b> ' + esc(p.tip) + '</p>';
    h += '</section>';

    h += '<section class="fcbt-pgsec fcbt-pgqsec">' +
      '<div class="fcbt-pgsech">⚖️ 이 문항의 출제 포인트 <small>' + q.no + '번 · [' + esc(q.code) + '] · 난이도 ' + esc(q.diff) + ' · 빈출 ' + esc(q.freq) + '</small></div>' +
      '<p class="fcbt-pgqex">' + q.explanation + '</p>' +
      '</section>';

    if (p.lec) {
      h += '<button type="button" class="fcbt-lecbtn" data-fcbt-lec="' + p.lec.ep + '" data-fcbt-lec-cert="' + esc(D.cert) + '">' +
        '<span class="fcbt-lecico" aria-hidden="true">🎬</span><span class="fcbt-lectx"><b>관련 동영상 강의 바로가기 — ' + esc(D.short) + ' ' + p.lec.ep + '강 (' + esc(p.lec.code) + ')</b><small>' + esc(p.lec.title) + ' · ' + esc(p.lec.dur) + '</small></span><span class="fcbt-lecgo" aria-hidden="true">▶</span></button>';
    } else {
      h += '<p class="fcbt-pgnolect">🎬 관련 동영상 강의 — 순차 공개 예정</p>';
    }

    h += '<button type="button" class="fcbt-pgpaid" id="fcbtPagePaid">📘 전체 기본서(PDF) 보기 · 수강 코드 입력 →</button>';
    h += '<p class="fcbt-pglaw">※ 이 카드는 문항과 연결된 기본서 해당 페이지의 <b>핵심 요약 카드</b>입니다. 기본서·요약집 PDF 원문은 유료 구독 상품이며, 수강 코드(KF-XXXX-XXXX)를 입력하면 열립니다.</p>';

    els.pageBody.innerHTML = h;
    els.pageOv.hidden = false;
    try { $('fcbtPageX').focus({ preventScroll: true }); } catch (e) {}
  }
  function closePage() { if (els.pageOv) els.pageOv.hidden = true; }

  function goPaid() {
    closePage();
    var hook = window.KofiaHook || {};
    if (typeof hook.closeCbt === 'function') hook.closeCbt();
    if (typeof hook.paidUnlock === 'function') hook.paidUnlock();
    else { close(); location.hash = '#paidPlans'; }
  }
  function openLecture(ep, cert) {
    var hook = window.KofiaHook || {};
    if (!ep) return;
    closePage();
    if (cert === 'fund' && typeof hook.fundLecture === 'function') hook.fundLecture(ep);
    else if (cert === 'cim' && typeof hook.invmgrLecture === 'function') hook.invmgrLecture(ep);
  }

  /* =====================================================================
     이벤트
     ===================================================================== */
  function onClick(e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var el;
    if ((el = t.closest('#fcbtExit'))) { close(); return; }
    if ((el = t.closest('#fcbtPrev'))) { var s0 = state[cur]; if (s0) gotoIdx(s0.idx - 1); return; }
    if ((el = t.closest('#fcbtNext'))) { var s1 = state[cur]; if (s1) gotoIdx(s1.idx + 1); return; }
    if ((el = t.closest('#fcbtOmrBtn'))) { openOmr(); return; }
    if ((el = t.closest('#fcbtGradeBtn'))) {
      var D = DATA[cur], s = state[cur];
      if (!D || !s) return;
      if (s.graded && s.result) showResult(); else grade(false);
      return;
    }
    if ((el = t.closest('[data-fcbt-choice]'))) { choose(parseInt(el.getAttribute('data-fcbt-choice'), 10)); return; }
    if ((el = t.closest('#fcbtRevealBtn'))) { reveal(); return; }
    if ((el = t.closest('[data-fcbt-page]'))) { openPage(el.getAttribute('data-fcbt-page')); return; }
    if ((el = t.closest('#fcbtPageX'))) { closePage(); return; }
    if ((el = t.closest('#fcbtPagePaid'))) { goPaid(); return; }
    if ((el = t.closest('[data-fcbt-lec]'))) { openLecture(parseInt(el.getAttribute('data-fcbt-lec'), 10), el.getAttribute('data-fcbt-lec-cert')); return; }
    if ((el = t.closest('[data-omr-jump]'))) {
      closeOmr();
      if (state[cur] && state[cur].graded) { showExamFromResult(); }
      gotoIdx(parseInt(el.getAttribute('data-omr-jump'), 10) - 1);
      return;
    }
    if ((el = t.closest('#fcbtOmrClose')) || ((el = t.closest('#fcbtOmrClose2')))) { closeOmr(); return; }
    if ((el = t.closest('#fcbtOmrOv')) && el.id === 'fcbtOmrOv' && e.target === el) { closeOmr(); return; }
    if ((el = t.closest('#fcbtPageOv')) && e.target === el) { closePage(); return; }
    if ((el = t.closest('#fcbtRedoWrong'))) { redoWrong(); return; }
    if ((el = t.closest('#fcbtRedoAll'))) { redoAll(); return; }
    if ((el = t.closest('#fcbtResultClose'))) { close(); return; }
    if ((el = t.closest('[data-jump-q]'))) {
      var no = parseInt(el.getAttribute('data-jump-q'), 10);
      if (!no) return;
      var ss = state[cur];
      if (!ss.revealed[no]) ss.revealed[no] = true;
      ss.idx = no - 1;
      saveState();
      els.result.hidden = true; els.exam.hidden = false;
      renderQ();
      return;
    }
  }

  function onKey(e) {
    if (!els.ov || els.ov.hidden) return;
    if (e.key === 'Escape') {
      if (els.pageOv && !els.pageOv.hidden) { e.preventDefault(); closePage(); return; }
      if (els.omrOv && !els.omrOv.hidden) { e.preventDefault(); closeOmr(); return; }
      e.preventDefault(); close();
    }
  }

  window.FreeCBT = { open: open, close: close, grade: grade, state: function () { return state; } };
})();
