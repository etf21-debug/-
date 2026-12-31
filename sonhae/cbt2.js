/* =====================================================================
   손해평가사 2차 온라인 CBT 시험장 — sonhae/cbt2.js (2026-12-26)
   · 트랙 1: 실전 모의고사 20회 400문항 (루브릭·키워드·계산값 자동 채점 + 자가 조정)
   · 트랙 2: 큐넷 공개 기출 12회 240문항 (공식 문제지 원문 · 자가 채점)
   · 120분 타이머 · 과목별 40점 과락 · 평균 60점 합격 · 오답노트 sonhae.cbt2.wrong.v1
   ===================================================================== */
(function () {
  'use strict';

  var WRONG_KEY = 'sonhae.cbt2.wrong.v1';
  var DATA = { mock: null, past: null };
  var IDX = { mock: { q: {}, rounds: [] }, past: { q: {}, rounds: [] } };
  var sel = { track: null, round: null, scope: 'full' };
  var S = null;   // 진행 중 시험 세션
  var R = null;   // 채점 결과
  var prevScreen = 'setup';
  var timerId = null;
  var toastTimer = null;

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function toast(msg) {
    var t = $('toast');
    t.textContent = msg; t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.hidden = true; }, 2400);
  }

  /* =========================================================
     1) 데이터 로드
     ========================================================= */
  function loadJson(url) {
    return fetch(url, { cache: 'no-cache' }).then(function (r) {
      if (!r.ok) throw new Error(url + ' ' + r.status);
      return r.json();
    });
  }

  function loadAll() {
    $('loadError').hidden = true;
    Promise.all([loadJson('data/cbt2_mock.json'), loadJson('data/cbt2_past.json')]).then(function (arr) {
      DATA.mock = arr[0]; DATA.past = arr[1];
      ['mock', 'past'].forEach(function (t) {
        IDX[t].rounds = DATA[t].rounds;
        IDX[t].q = {};
        DATA[t].questions.forEach(function (q) { q._track = t; IDX[t].q[q.id] = q; });
      });
      var total = DATA.mock.meta.totalQuestions + DATA.past.meta.totalQuestions;
      $('setupSource').textContent = '실전 모의고사 20회 400문항 + 큐넷 공개 기출 12회 240문항 = 총 ' + total + '문항 · 100% 무료 · 로그인 없음 · 기기(브라우저)에만 저장';
      $('step1Note').textContent = '모의 20회 · 기출 12회';
      updateWrongCount();
      applyUrlParams();
      document.documentElement.setAttribute('data-cbt2-ready', '1');
    }).catch(function (e) {
      $('loadError').hidden = false;
      $('loadErrorMsg').textContent = '데이터 파일(cbt2_mock.json · cbt2_past.json)을 불러오지 못했어요. (' + (e && e.message ? e.message : e) + ')';
    });
  }

  /* =========================================================
     2) 화면 전환
     ========================================================= */
  var SCREENS = { setup: 'screenSetup', exam: 'screenExam', result: 'screenResult', wrong: 'screenWrong' };
  function showScreen(name) {
    Object.keys(SCREENS).forEach(function (k) {
      var el = $(SCREENS[k]);
      el.hidden = (k !== name);
      el.classList.toggle('is-active', k === name);
    });
    document.body.classList.toggle('exam-mode', name === 'exam');
    if (name !== 'wrong') prevScreen = name;
    window.scrollTo(0, 0);
  }

  /* =========================================================
     3) 설정 화면
     ========================================================= */
  function trackLabel(t) { return t === 'mock' ? '실전 모의고사' : '큐넷 공개 기출'; }
  function roundMeta(t, r) {
    return IDX[t].rounds.filter(function (x) { return x.round === r; })[0] || null;
  }
  function roundLabel(t, r) {
    var m = roundMeta(t, r);
    if (!m) return '';
    return t === 'mock' ? ('제' + r + '회 실전 모의고사') : ('제' + r + '회 (' + m.year + ')');
  }
  function scopeLabel(sc) {
    return sc === 'full' ? '전체 20문항' : (sc === '1' ? '제1과목만 10문항' : '제2과목만 10문항');
  }
  function scopeTime(sc) { return sc === 'full' ? 7200 : 3600; }

  function updateSummary() {
    var ok = sel.track && sel.round;
    $('startBtn').disabled = !ok;
    if (!ok) {
      $('pickSummary').textContent = '트랙과 회차를 고르면 여기에 응시 정보가 나타나요.';
      $('startSummary').textContent = '트랙과 회차를 선택해 주세요.';
      return;
    }
    var m = roundMeta(sel.track, sel.round);
    var mins = scopeTime(sel.scope) / 60;
    var n = sel.scope === 'full' ? 20 : 10;
    var pts = sel.scope === 'full' ? 200 : 100;
    var extra = sel.track === 'mock'
      ? '루브릭·키워드·계산값 자동 채점 + 자가 조정'
      : '큐넷 공식 문제지 원문 · 정답 없음(제출 후 자가 채점)';
    $('pickSummary').innerHTML = '📌 <b>' + esc(roundLabel(sel.track, sel.round)) + '</b> · ' + esc(scopeLabel(sel.scope)) +
      ' · ' + mins + '분 · ' + pts + '점<br><span style="color:#64726c">' + esc(extra) + '</span>';
    $('startSummary').textContent = roundLabel(sel.track, sel.round) + ' · ' + scopeLabel(sel.scope) + ' · ' + mins + '분 · ' + pts + '점';
  }

  function renderRounds() {
    var grid = $('roundGrid');
    grid.innerHTML = '';
    if (!sel.track) return;
    grid.classList.toggle('past', sel.track === 'past');
    var rounds = IDX[sel.track].rounds;
    rounds.forEach(function (rm) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'round-btn';
      b.setAttribute('data-round', String(rm.round));
      b.setAttribute('aria-pressed', sel.round === rm.round ? 'true' : 'false');
      if (sel.track === 'past') {
        b.innerHTML = '<b>제' + rm.round + '회</b><small>' + rm.year + '</small>';
        b.setAttribute('aria-label', '제' + rm.round + '회 ' + rm.year + '년 큐넷 2차 문제지');
      } else {
        b.innerHTML = '<b>' + rm.round + '회</b><small>20문항</small>';
        b.setAttribute('aria-label', '제' + rm.round + '회 실전 모의고사');
      }
      b.addEventListener('click', function () {
        sel.round = rm.round;
        renderRounds(); updateSummary();
      });
      grid.appendChild(b);
    });
    $('step2Note').textContent = sel.track === 'mock' ? '20회 중 선택 · 회차당 20문항 200점' : '제1회(2015)~제12회(2026) · 회차당 20문항 200점';
  }

  /* 📝 목차에서 회차를 누르면 바로 응시 — ?track=mock&round=N&autostart=1 (2026-12-31) */
  function applyUrlParams() {
    try {
      var p = new URLSearchParams(location.search);
      var tr = p.get('track');
      if (tr !== 'mock' && tr !== 'past') return;
      var rd = parseInt(p.get('round') || '', 10);
      sel.track = tr;
      Array.prototype.forEach.call(document.querySelectorAll('#trackGrid [data-track]'), function (b) {
        b.setAttribute('aria-pressed', b.getAttribute('data-track') === tr ? 'true' : 'false');
      });
      var exists = IDX[tr].rounds.some(function (x) { return x.round === rd; });
      sel.round = exists ? rd : null;
      sel.scope = 'full';
      Array.prototype.forEach.call(document.querySelectorAll('#scopeGrid [data-scope]'), function (b) {
        b.setAttribute('aria-pressed', b.getAttribute('data-scope') === 'full' ? 'true' : 'false');
      });
      renderRounds();
      updateSummary();
      if (p.get('autostart') === '1' && exists) startExam({ track: tr, round: rd, scope: 'full', mode: 'exam' });
    } catch (e) { /* 구형 브라우저·파라미터 오류는 무시하고 설정 화면 유지 */ }
  }

  function bindSetup() {
    Array.prototype.forEach.call(document.querySelectorAll('#trackGrid [data-track]'), function (b) {
      b.addEventListener('click', function () {
        var t = b.getAttribute('data-track');
        sel.track = t; sel.round = null;
        Array.prototype.forEach.call(document.querySelectorAll('#trackGrid [data-track]'), function (x) {
          x.setAttribute('aria-pressed', x === b ? 'true' : 'false');
        });
        renderRounds(); updateSummary();
      });
    });
    Array.prototype.forEach.call(document.querySelectorAll('#scopeGrid [data-scope]'), function (b) {
      b.addEventListener('click', function () {
        sel.scope = b.getAttribute('data-scope');
        Array.prototype.forEach.call(document.querySelectorAll('#scopeGrid [data-scope]'), function (x) {
          x.setAttribute('aria-pressed', x === b ? 'true' : 'false');
        });
        updateSummary();
      });
    });
    $('startBtn').addEventListener('click', function () { startExam({ track: sel.track, round: sel.round, scope: sel.scope, mode: 'exam' }); });
    $('loadRetryBtn').addEventListener('click', loadAll);
    $('openWrongBtn').addEventListener('click', function () { renderWrong(); showScreen('wrong'); });
    $('goWrongBtn').addEventListener('click', function () { renderWrong(); showScreen('wrong'); });
    $('wrongBack').addEventListener('click', function () { showScreen(prevScreen === 'wrong' ? 'setup' : prevScreen); });
    $('backSetupBtn').addEventListener('click', function () { showScreen('setup'); updateWrongCount(); });
  }

  /* =========================================================
     4) 시험 세션
     ========================================================= */
  function qById(id) {
    var q = IDX.mock.q[id] || IDX.past.q[id];
    return q || null;
  }

  function qidsFor(track, round, scope) {
    var rm = roundMeta(track, round);
    if (!rm) return [];
    if (scope === 'full') return rm.qids.slice();
    return rm.qids.filter(function (id) { var q = IDX[track].q[id]; return String(q.subjectNo) === scope; });
  }

  function startExam(opts) {
    var qids, timer;
    if (opts.mode === 'wrong') {
      qids = opts.qids.slice();
      timer = Math.max(360, qids.length * 360);
    } else {
      qids = qidsFor(opts.track, opts.round, opts.scope);
      timer = scopeTime(opts.scope);
    }
    var answers = {};
    qids.forEach(function (id) { answers[id] = { a1: '', a2: '', a3: '' }; });
    S = {
      track: opts.track, round: opts.round, scope: opts.scope, mode: opts.mode || 'exam',
      qids: qids, answers: answers, flags: {}, idx: 0,
      timeLeft: timer, timeTotal: timer, paused: false, started: false
    };
    R = null;
    showScreen('exam');
    $('exbarTitle').textContent = roundLabel(S.track, S.round) || '오답 재풀이';
    $('exbarSub').textContent = S.mode === 'wrong' ? ('오답 재풀이 · ' + qids.length + '문항') : (trackLabel(S.track) + ' · ' + scopeLabel(S.scope));
    $('qMetaTitle').textContent = (roundLabel(S.track, S.round) || '오답 재풀이') + ' · ' + (S.mode === 'wrong' ? '오답 재풀이' : scopeLabel(S.scope));
    buildNav();
    renderQuestion();
    startTimer();
    updateTimerUI();
  }

  function buildNav() {
    var grid = $('navGrid');
    grid.innerHTML = '';
    S.qids.forEach(function (id, i) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'nav-btn'; b.textContent = String(i + 1);
      b.setAttribute('data-i', String(i));
      b.setAttribute('aria-label', (i + 1) + '번 문항으로 이동');
      b.addEventListener('click', function () { goTo(i); });
      grid.appendChild(b);
    });
    updateNav();
  }

  function hasAnswer(id) {
    var a = S.answers[id];
    return !!(a && ((a.a1 && a.a1.trim()) || (a.a2 && a.a2.trim()) || (a.a3 && a.a3.trim())));
  }

  function updateNav() {
    var done = 0, flag = 0;
    Array.prototype.forEach.call($('navGrid').children, function (b, i) {
      var id = S.qids[i];
      var d = hasAnswer(id), f = !!S.flags[id];
      if (d) done++; if (f) flag++;
      b.classList.toggle('done', d);
      b.classList.toggle('flag', f);
      b.classList.toggle('cur', i === S.idx);
    });
    var n = S.qids.length;
    $('navStat').textContent = '작성 ' + done + ' · 체크 ' + flag + ' · 남음 ' + (n - done);
    $('progressText').textContent = '작성 ' + done + ' / ' + n;
    $('progressFill').style.width = n ? Math.round(done / n * 100) + '%' : '0%';
    $('qPos').textContent = (S.idx + 1) + ' / ' + n;
  }

  function goTo(i) {
    if (i < 0 || i >= S.qids.length) return;
    S.idx = i;
    renderQuestion();
  }

  function renderQuestion() {
    var id = S.qids[S.idx];
    var q = qById(id);
    var ans = S.answers[id];
    $('qNo').textContent = String(S.idx + 1);
    $('qMetaPos').textContent = (S.idx + 1) + ' / ' + S.qids.length + ' · ' + q.type + ' ' + q.points + '점';

    var badges = '<span class="qb' + (q.subjectNo === 2 ? ' s2' : '') + '">' + (q.subjectNo === 1 ? '제1과목' : '제2과목') + '</span>' +
      '<span class="qb type">' + esc(q.type) + '</span>' +
      '<span class="qb pt">' + q.points + '점</span>';
    if (S.track === 'mock') {
      badges += '<span class="qb' + (q.subjectNo === 2 ? ' s2' : '') + '">[S2-' + esc(String(q.summaryCode).replace(/^S2-/, '')) + '] p.' + (q.summaryPage < 10 ? '0' + q.summaryPage : q.summaryPage) + '</span>';
    } else {
      badges += '<span class="qb">공식 기출</span>';
    }
    $('qBadges').innerHTML = badges;

    var ref = $('qRef');
    ref.classList.toggle('past', S.track === 'past');
    if (S.track === 'mock') {
      ref.textContent = '📗 2차 합격요약집 [' + q.summaryCode + '] p.' + (q.summaryPage < 10 ? '0' + q.summaryPage : q.summaryPage) +
        (q.codeTitle ? ' · ' + q.codeTitle : '') + (q.unitTitle ? ' · 단원: ' + q.unitTitle : '') + (q.crop && q.crop !== '공통' ? ' · 품목: ' + q.crop : '');
    } else {
      ref.textContent = '📚 한국산업인력공단(Q-Net) 제' + q.round + '회(' + q.year + ') 손해평가사 2차 시험 문제지 원문 · 제' + q.subjectNo + '과목 · ' + q.type + ' ' + q.points + '점 · 공식 확정답안 미공개(제출 후 자가 채점)';
    }

    $('qStem').textContent = S.track === 'mock' ? q.question : q.text;

    var box = $('ansBox');
    box.innerHTML = '';
    if (S.track === 'mock' && q.type === '계산') {
      addField(box, id, 'a1', '① 계산식', '적용한 계산식(공식)을 적어 주세요', ans.a1, false);
      addField(box, id, 'a2', '② 대입값·계산 과정', '숫자를 대입해 계산 과정을 적어 주세요', ans.a2, false);
      addField(box, id, 'a3', '③ 최종 답·단위', '최종 답과 단위를 적어 주세요 (예: 1,420,000원)', ans.a3, false);
      addHint(box, '채점: 계산식(①) · 대입값(②) · 최종값·단위(③) 3단계 루브릭으로 자동 채점되고, 제출 후 체크로 직접 조정할 수 있어요.');
    } else if (S.track === 'mock') {
      addField(box, id, 'a1', '✍️ 답안 작성', q.type === '단답' ? '답을 적어 주세요' : '핵심 용어를 포함해 서술해 주세요', ans.a1, true);
      addHint(box, '채점: 저장된 핵심 키워드와 채점요소로 자동 채점되고, 제출 후 루브릭 체크로 직접 조정할 수 있어요.');
    } else {
      addField(box, id, 'a1', '✍️ 답안 작성', '계산 문제는 계산식·과정·답을 함께 적어 주세요', ans.a1, true);
      addHint(box, '📌 큐넷은 2차 확정답안·채점기준을 공개하지 않아요. 제출 후 문항별 배점(0~' + q.points + '점)으로 자가 채점합니다.');
    }

    var fb = $('flagBtn');
    var on = !!S.flags[id];
    fb.setAttribute('aria-pressed', on ? 'true' : 'false');
    fb.textContent = on ? '★ 체크됨' : '☆ 체크';

    $('prevBtn').disabled = S.idx === 0;
    $('nextBtn').disabled = S.idx === S.qids.length - 1;
    updateNav();
  }

  function addField(box, id, key, label, placeholder, value, big) {
    var wrap = document.createElement('div');
    wrap.className = 'ans-f' + (big ? ' big' : '');
    var lab = document.createElement('label');
    lab.setAttribute('for', 'ans_' + key);
    lab.textContent = label;
    var ta = document.createElement('textarea');
    ta.id = 'ans_' + key;
    ta.setAttribute('data-field', key);
    ta.setAttribute('aria-label', label);
    ta.placeholder = placeholder;
    ta.value = value || '';
    ta.rows = big ? 5 : 2;
    ta.addEventListener('input', function () {
      S.answers[id][key] = ta.value;
      updateNav();
    });
    wrap.appendChild(lab); wrap.appendChild(ta); box.appendChild(wrap);
  }
  function addHint(box, text) {
    var p = document.createElement('p');
    p.className = 'ans-hint'; p.textContent = text; box.appendChild(p);
  }

  function bindExam() {
    $('prevBtn').addEventListener('click', function () { goTo(S ? S.idx - 1 : 0); });
    $('nextBtn').addEventListener('click', function () { goTo(S ? S.idx + 1 : 0); });
    $('flagBtn').addEventListener('click', function () {
      if (!S) return;
      var id = S.qids[S.idx];
      S.flags[id] = !S.flags[id];
      var fb = $('flagBtn');
      fb.setAttribute('aria-pressed', S.flags[id] ? 'true' : 'false');
      fb.textContent = S.flags[id] ? '★ 체크됨' : '☆ 체크';
      updateNav();
    });
    $('navToggle').addEventListener('click', function () {
      var b = $('navBody'), t = $('navToggle');
      var collapse = !b.hidden;
      b.hidden = collapse;
      t.textContent = collapse ? '펼치기' : '접기';
      t.setAttribute('aria-expanded', collapse ? 'false' : 'true');
    });
    $('pauseBtn').addEventListener('click', function () { if (S && !S.paused) pauseExam(); });
    $('pauseResumeBtn').addEventListener('click', resumeExam);
    $('pauseBack').addEventListener('click', resumeExam);
    $('pauseSubmitBtn').addEventListener('click', function () { closePause(); askSubmit(); });
    $('pauseQuitBtn').addEventListener('click', quitExam);
    $('quitBtn').addEventListener('click', quitExam);
    $('submitBtn').addEventListener('click', askSubmit);
    $('submitBtn2').addEventListener('click', askSubmit);
    $('confirmCancelBtn').addEventListener('click', function () { $('confirmModal').hidden = true; });
    $('confirmBack').addEventListener('click', function () { $('confirmModal').hidden = true; });
    $('confirmSubmitBtn').addEventListener('click', function () { $('confirmModal').hidden = true; doSubmit(); });
  }

  /* ---------- 타이머 ---------- */
  function fmt(sec) {
    if (sec < 0) sec = 0;
    var m = Math.floor(sec / 60), s = sec % 60;
    return (m < 10 ? '0' + m : String(m)) + ':' + (s < 10 ? '0' + s : String(s));
  }
  function updateTimerUI() {
    if (!S) return;
    $('timerNum').textContent = fmt(S.timeLeft);
    $('timerWrap').classList.toggle('low', S.timeLeft <= 300 && !S.paused);
    $('timerWrap').classList.toggle('paused', S.paused);
    $('pauseTime').textContent = fmt(S.timeLeft);
  }
  function startTimer() {
    stopTimer();
    S.timeLeft = Math.max(S.timeLeft, 0);
    timerId = setInterval(function () {
      if (!S || S.paused) return;
      S.timeLeft--;
      updateTimerUI();
      if (S.timeLeft <= 0) {
        stopTimer();
        toast('⏰ 시험 시간이 종료되어 자동으로 채점합니다.');
        doSubmit(true);
      }
    }, 1000);
  }
  function stopTimer() { if (timerId) { clearInterval(timerId); timerId = null; } }
  function pauseExam() {
    if (!S) return;
    S.paused = true;
    updateTimerUI();
    $('pauseBtn').setAttribute('aria-pressed', 'true');
    $('pauseBtn').textContent = '계속하기';
    $('pauseModal').hidden = false;
  }
  function resumeExam() {
    if (!S) return;
    S.paused = false;
    updateTimerUI();
    $('pauseModal').hidden = true;
    $('pauseBtn').setAttribute('aria-pressed', 'false');
    $('pauseBtn').textContent = '일시정지';
  }
  function closePause() {
    if (S) S.paused = false;
    $('pauseModal').hidden = true;
    $('pauseBtn').setAttribute('aria-pressed', 'false');
    $('pauseBtn').textContent = '일시정지';
    updateTimerUI();
  }
  function quitExam() {
    $('pauseModal').hidden = true;
    if (S) S.paused = false;
    stopTimer();
    S = null;
    showScreen('setup');
    toast('시험을 그만뒀어요. 기록은 저장되지 않아요.');
  }

  function askSubmit() {
    if (!S) return;
    var un = S.qids.filter(function (id) { return !hasAnswer(id); }).length;
    var note = un > 0 ? ('아직 ' + un + '문항이 비어 있어요. 그래도 제출하고 채점할까요?') : '전부 작성했어요. 제출하고 채점할까요?';
    if (S.track === 'past') note += ' 큐넷 기출은 제출 후 문항별 배점으로 자가 채점해요.';
    $('confirmNote').textContent = note;
    $('confirmModal').hidden = false;
  }

  /* =========================================================
     5) 채점 엔진
     ========================================================= */
  function norm(s) {
    return String(s == null ? '' : s).toLowerCase()
      .replace(/[\s\u00a0]+/g, '')
      .replace(/[.,()\[\]{}'"“”‘’·:;~\-–—_\/\\]/g, '');
  }
  function nums(s) {
    var out = [], m, re = /(\d{1,3}(?:,\d{3})+|\d+)(?:\.(\d+))?/g;
    while ((m = re.exec(String(s || '')))) {
      var v = parseFloat(m[0].replace(/,/g, ''));
      if (isFinite(v)) out.push(v);
    }
    return out;
  }
  function close(a, b, rd) {
    var tol = (rd != null && isFinite(rd)) ? (0.5 * Math.pow(10, -rd) + 1e-9) : Math.max(Math.abs(b) * 0.005, 0.05);
    return Math.abs(a - b) <= tol + 1e-9;
  }
  var STOP = {};
  ('정확히 기재 서술 포함 경우 것을 것은 등을 등의 모두 각각 대한 관한 에서 으로 한다 하시오 쓰시오 정도 이상 이하 기준 내용 내외 그리고 또는 및 있는 없는 해당 부분 '
    + '순서대로 나열 설명 번호 함께 안에 넣어 작성 답안 점수 배점 답하시오 구하시오 기재하시오').split(' ').forEach(function (w) { STOP[w] = 1; });
  var GEN = {};
  '사유 항목 방법 명칭 특징 요소 특성 요건 종류 보완 나머지 구분'.split(' ').forEach(function (w) { GEN[w] = 1; });

  function coreTokens(detail) {
    var raw = String(detail || '').match(/[가-힣A-Za-z0-9]+/g) || [];
    var out = [];
    raw.forEach(function (w) {
      if (STOP[w]) return;
      var t = w.replace(/(에서는|에게서|으로서|으로써|에서의|까지|부터|에게|한테|처럼|보다|으로|에서|에는|에도|와는|과는|이다|한다|된다|를|을|이|가|은|는|의|에|로|와|과|도|만)$/, '');
      if (t.length < 2) return;
      if (STOP[t]) return;
      t = t.toLowerCase();
      if (out.indexOf(t) < 0) out.push(t);
    });
    return out;
  }

  function gradeMock(q, ans) {
    var full = q.points;
    var a1 = (ans.a1 || ''), a2 = (ans.a2 || ''), a3 = (ans.a3 || '');
    var allText = [a1, a2, a3].filter(Boolean).join('\n');
    var normAll = norm(allText);
    var numList = nums(allText);
    var stages = q.rubric.map(function (st) { return { stage: st.stage, detail: st.detail, points: st.points, on: false }; });
    var kws = (q.keywords || []).map(function (k) { return { k: k, hit: norm(k).length >= 2 && normAll.indexOf(norm(k)) >= 0 }; });
    var kwHits = kws.filter(function (x) { return x.hit; }).length;

    if (q.type === '계산' && stages.length === 3) {
      // ① 계산식
      stages[0].on = (a1.trim().length >= 4) || /[×÷*\/+\-]/.test(a1) || kwHits >= 2;
      // ② 대입값
      var cc = q.calcCheck || {};
      var primary = cc.primary || null;
      var all = cc.all || [];
      var inter = all.filter(function (v) {
        return !(primary && v.label === primary.label && Math.abs(v.value - primary.value) < 1e-9);
      });
      var interHit = inter.filter(function (v) { return numList.some(function (n) { return close(n, v.value, v.roundDigits); }); }).length;
      stages[1].on = inter.length ? (interHit >= 1) : stages[0].on;
      // ③ 최종값·단위
      stages[2].on = !!(primary && numList.some(function (n) { return close(n, primary.value, primary.roundDigits); }));
    } else {
      var ansText = String(a1 || '');
      var ctx = {
        normAll: normAll, numList: numList, ansLen: normAll.length,
        items: ansText.split(/[,、·\/\n]|및|[−–—\-]/).filter(function (x) { return x.trim(); }).length,
        circled: (ansText.match(/[①-⑳]/g) || []).length,
        kwRatio: kws.length ? kwHits / kws.length : 0
      };
      stages.forEach(function (st) {
        var toks = coreTokens(st.detail);
        var hit = toks.some(function (t) { return normAll.indexOf(t) >= 0; });
        if (!hit && normAll) {
          // ① 숫자 채점요소(예: 5% · 10% · 520 − 20 = 400주) → 답의 숫자와 대조
          var dn = nums(st.detail);
          if (dn.length && dn.some(function (x) { return numList.some(function (y) { return close(x, y, 1); }); })) hit = true;
          // ② 개수형 채점요소(예: 7종 중 5종 이상) → 답의 항목 수와 대조
          var cm = /(\d+)\s*(?:종|가지|개)\s*(?:중|의)?\s*(?:(\d+)\s*(?:종|가지|개)\s*이상)?/.exec(String(st.detail));
          if (!hit && cm) {
            var need = parseInt(cm[2] || cm[1], 10);
            if (Math.max(ctx.items, ctx.circled) >= need) hit = true;
          }
          // ③ 핵심어 없는 일반 채점요소 → 키워드 적중률 50% 이상이면 충족으로 간주
          var dom = toks.filter(function (t) { return !GEN[t]; });
          if (!hit && !dom.length && ctx.kwRatio >= 0.5 && ctx.ansLen >= 12) hit = true;
        }
        st.on = hit;
      });
    }
    var score = stages.reduce(function (s, st) { return s + (st.on ? st.points : 0); }, 0);
    return { stages: stages, score: score, full: full, kws: kws };
  }

  /* =========================================================
     6) 제출 · 결과
     ========================================================= */
  function doSubmit(auto) {
    if (!S) return;
    stopTimer();
    arrBackupPause();
    R = { items: {}, qids: S.qids.slice(), track: S.track, round: S.round, scope: S.scope, mode: S.mode, auto: !!auto };
    S.qids.forEach(function (id) {
      var q = qById(id);
      var ans = S.answers[id] || { a1: '', a2: '', a3: '' };
      if (R.track === 'mock') {
        R.items[id] = gradeMock(q, ans);
      } else {
        R.items[id] = { stages: [], score: 0, full: q.points, kws: [], self: 0 };
      }
    });
    // 오답노트 — 모의고사는 자동 누적
    if (R.track === 'mock') {
      S.qids.forEach(function (id) {
        var q = qById(id), it = R.items[id];
        syncWrong(id, it.score, true);
      });
    }
    renderResult();
    showScreen('result');
  }
  function arrBackupPause() {
    if (S) S.paused = false;
    $('pauseModal').hidden = true;
  }

  function subjTotals() {
    var max = { 1: 0, 2: 0 }, got = { 1: 0, 2: 0 };
    R.qids.forEach(function (id) {
      var q = qById(id);
      max[q.subjectNo] += q.points;
      got[q.subjectNo] += R.items[id].score;
    });
    return { max: max, got: got };
  }

  function verdict() {
    var st = subjTotals();
    var total = st.got[1] + st.got[2], mx = st.max[1] + st.max[2];
    var avg = mx ? total / mx * 100 : 0;
    if (R.track === 'past' && !R.qids.some(function (id) { return R.items[id].self > 0; })) {
      return { kind: 'practice', label: '🖊️ 자가 채점 대기 — 아래 문항별 점수를 입력하면 과락·합격 판정이 계산돼요', avg: null, total: 0, mx: mx, st: st };
    }
    if (R.mode === 'wrong') {
      return { kind: 'practice', label: '🔁 오답 재풀이 — ' + total + ' / ' + mx + '점 (합격 판정 없음)', avg: null, total: total, mx: mx, st: st };
    }
    if (R.scope === 'full' && st.max[1] === 100 && st.max[2] === 100) {
      var failSubs = [];
      if (st.got[1] < 40) failSubs.push('제1과목');
      if (st.got[2] < 40) failSubs.push('제2과목');
      if (failSubs.length) {
        return { kind: 'fail', label: '❌ 불합격 — 과락(' + failSubs.map(function (s) { return s + ' ' + st.got[s === '제1과목' ? 1 : 2] + '점'; }).join(' · ') + ')', avg: avg, total: total, mx: mx, st: st };
      }
      if (avg < 60) {
        return { kind: 'fail', label: '❌ 불합격 — 평균 ' + avg.toFixed(1) + '점 (60점 미만)', avg: avg, total: total, mx: mx, st: st };
      }
      return { kind: 'pass', label: '🎉 합격 — 과목별 40점 이상 · 평균 ' + avg.toFixed(1) + '점', avg: avg, total: total, mx: mx, st: st };
    }
    // 단일 과목 응시
    var sc = R.scope === '1' ? 1 : 2;
    if (st.max[sc] > 0) {
      var g = st.got[sc];
      return { kind: 'practice', label: (g >= 40 ? '✅ ' : '❌ ') + '제' + sc + '과목 ' + g + '점 · ' + (g >= 40 ? '과락 없음' : '과락(40점 미만)') + ' — 합격 판정은 전체 20문항 응시 시', avg: null, total: total, mx: mx, st: st };
    }
    return { kind: 'practice', label: total + ' / ' + mx + '점', avg: null, total: total, mx: mx, st: st };
  }

  function renderResult() {
    var v = verdict();
    $('resTag').textContent = R.auto ? '⏰ 시간 종료 · 자동 채점' : '채점 완료';
    $('resTitle').textContent = roundLabel(R.track, R.round) || '오답 재풀이';
    $('resMeta').textContent = (R.track === 'mock' ? '📝 실전 모의고사 · 루브릭 자동 채점' : '📚 큐넷 공개 기출 · 자가 채점') +
      ' · ' + (R.mode === 'wrong' ? ('오답 재풀이 ' + R.qids.length + '문항') : scopeLabel(R.scope));
    $('resTotal').textContent = String(v.total);
    $('resMaxLabel').textContent = '/ ' + v.mx + '점';
    $('resAvg').textContent = v.avg == null ? '' : ('평균 ' + v.avg.toFixed(1) + '점');
    var vb = $('resVerdict');
    vb.className = 'res-verdict ' + v.kind;
    vb.textContent = v.label;

    var s1 = '제1과목 · 이론과 실무', s2 = '제2과목 · 손해평가의 이론과 실무';
    var html = '';
    [1, 2].forEach(function (sn) {
      if (!v.st.max[sn]) return;
      var g = v.st.got[sn], m = v.st.max[sn];
      var pct = m ? Math.round(g / m * 100) : 0;
      var fail = (m === 100 && g < 40);
      html += '<div class="subj-row"><div class="subj-top"><span>' + (sn === 1 ? s1 : s2) + '</span><b>' + g + ' / ' + m + '점</b></div>' +
        '<div class="subj-bar' + (fail ? ' fail' : '') + '"><i style="width:' + pct + '%"></i><span class="subj-cut" aria-hidden="true"></span></div>' +
        '<div class="subj-note">' + (m === 100 ? ('과락 기준 40점 · ' + (fail ? '과락' : '통과')) : '부분 응시(' + m + '점 만점)') + ' · ' + pct + '%</div></div>';
    });
    $('resSubj').innerHTML = html;

    var note = '※ 합격 기준: 매 과목 40점 이상 + 전 과목 평균 60점 이상 (총 120점 / 200점).';
    if (R.track === 'mock') note += ' 모범답안·루브릭은 100% 자체 제작한 참고 답안입니다(큐넷 2차 확정답안·채점기준 비공개).';
    else note += ' 큐넷 기출은 공식 확정답안이 없어 문항별 배점 입력으로 자가 채점합니다.';
    $('resNote').textContent = note;

    renderReview();
  }

  function tbRef2(q) { try { var id = q && q.id; return (window.TBRef && id) ? window.TBRef.btn(id) : ''; } catch (e) { return ''; } }

  function renderReview() {
    var list = $('reviewList');
    list.innerHTML = '';
    R.qids.forEach(function (id, i) {
      var q = qById(id), it = R.items[id];
      var ans = S ? (S.answers[id] || {}) : {};
      var d = document.createElement('details');
      d.className = 'rev-card';
      d.setAttribute('data-qid', id);
      var ansText = [ans.a1, ans.a2, ans.a3].filter(function (x) { return x && x.trim(); }).join('\n');
      var stem = (R.track === 'mock' ? q.question : q.text).replace(/\s+/g, ' ').slice(0, 80);
      var kind = '제' + q.subjectNo + '과목 · ' + q.type + ' ' + q.points + '점';
      d.innerHTML = '<summary>' +
        '<span class="rev-no">' + (i + 1) + '</span>' +
        '<span class="rev-main"><span class="rev-kind">' + esc(kind) + '</span><span class="rev-stem">' + esc(stem) + '</span></span>' +
        '<span class="rev-score" data-rscore="' + id + '">0 / ' + q.points + '점</span>' +
        '</summary>' +
        '<div class="rev-body">' +
        '<div class="rev-block rev-ans"><h4>내 답</h4><p class="' + (ansText ? '' : 'empty') + '">' + (ansText ? esc(ansText) : '작성하지 않음') + '</p></div>' +
        (R.track === 'mock' ? mockReviewHtml(q, it) : pastReviewHtml(q, it)) +
        '</div>';
      list.appendChild(d);
      if (window.VoiceExplain) window.VoiceExplain.setText(d, voiceTextForCbt2(q, R.track));
    });
    // 첫 문항은 펼쳐서 루브릭 조정법을 보여줌
    if (list.firstChild) list.firstChild.open = true;
    syncReviewScores();
  }

  function mockReviewHtml(q, it) {
    var h = '<div class="rev-block"><h4>🧮 루브릭 — 체크로 점수 조정 (자동 채점 결과)</h4><div class="rub-list">';
    it.stages.forEach(function (st, si) {
      h += '<label class="rub-item' + (st.on ? ' on' : '') + '" data-rub="' + q.id + '" data-si="' + si + '">' +
        '<input type="checkbox" data-rub="' + q.id + '" data-si="' + si + '"' + (st.on ? ' checked' : '') + ' aria-label="' + esc(st.stage) + ' ' + st.points + '점">' +
        '<span class="rub-tx"><span class="rub-st">' + esc(st.stage) + '</span><span class="rub-dt">' + esc(st.detail) + '</span></span>' +
        '<span class="rub-pt">' + st.points + '점</span></label>';
    });
    h += '</div></div>';
    if (it.kws && it.kws.length) {
      h += '<div class="rev-block"><h4>🔑 핵심 키워드</h4><div class="kw-row">';
      it.kws.forEach(function (k) {
        h += '<span class="kw' + (k.hit ? ' hit' : '') + '">' + (k.hit ? '✓ ' : '· ') + esc(k.k) + '</span>';
      });
      h += '</div></div>';
    }
    h += '<div class="rev-block"><h4>✅ 모범답안 <small style="font-weight:700;color:#64726c">(자체 작성 참고 답안 — 공식 확정답안 아님)</small></h4><p>' + esc(q.answer) + '</p></div>';
    h += '<div class="rev-block"><h4>📘 해설</h4><p>' + esc(q.explanation) + '</p></div>';
    if (q.summaryRef) {
      h += '<p class="qref" style="margin:0">📗 2차 합격요약집 [' + esc(q.summaryCode) + '] p.' + (q.summaryPage < 10 ? '0' + q.summaryPage : q.summaryPage) + (q.codeTitle ? ' · ' + esc(q.codeTitle) : '') + '</p>';
    }
    h += tbRef2(q);
    return h;
  }

  function pastReviewHtml(q, it) {
    var rm = roundMeta('past', q.round);
    var h = '<div class="rev-block"><div class="notice-box">📌 <b>공식 확정답안·채점기준은 비공개</b>입니다(큐넷은 손해평가사 2차 논술형 확정답안을 공개하지 않음). 아래에 자가 점수를 입력하면 총점·합격 판정에 반영돼요.' +
      (rm && rm.qnetUrl ? ' · <a href="' + esc(rm.qnetUrl) + '" target="_blank" rel="noopener noreferrer">Q-Net 공식 문제지 원문 보기 ↗</a>' : '') + '</div></div>' +
      '<div class="rev-block"><h4>🖊️ 자가 채점 (0 ~ ' + q.points + '점)</h4><div class="self-grade">' +
      '<label for="self_' + q.id + '">받을 점수</label>' +
      '<input id="self_' + q.id + '" type="number" min="0" max="' + q.points + '" step="0.5" value="' + (it.self || 0) + '" data-self="' + q.id + '" inputmode="decimal">' +
      '<small>/ ' + q.points + '점 · 부분점수는 0.5점 단위로 입력</small></div></div>';
    return h;
  }

  /* ---------- 결과 화면 이벤트 (루브릭 체크·자가 점수) ---------- */
  function bindResult() {
    var list = $('reviewList');
    list.addEventListener('change', function (e) {
      var t = e.target;
      if (!t || !t.matches) return;
      if (t.matches('input[type="checkbox"][data-rub]')) {
        var qid = t.getAttribute('data-rub'), si = parseInt(t.getAttribute('data-si'), 10);
        if (!R || !R.items[qid]) return;
        R.items[qid].stages[si].on = t.checked;
        var lab = t.closest('.rub-item');
        if (lab) lab.classList.toggle('on', t.checked);
        R.items[qid].score = R.items[qid].stages.reduce(function (s, st) { return s + (st.on ? st.points : 0); }, 0);
        syncReviewScores();
        syncWrong(qid, R.items[qid].score, true);
      } else if (t.matches('input[data-self]')) {
        var id = t.getAttribute('data-self');
        var q = qById(id);
        var v = parseFloat(t.value);
        if (!isFinite(v)) v = 0;
        v = Math.max(0, Math.min(q.points, v));
        R.items[id].self = v;
        R.items[id].score = v;
        t.value = String(v);
        syncReviewScores();
        syncWrong(id, v, false);
      }
    });
    $('retryWrongBtn').addEventListener('click', function () {
      if (!R) return;
      var wrong = R.qids.filter(function (id) { return R.items[id].score < qById(id).points && S && hasAnswer(id); });
      if (!wrong.length) { toast('틀린 문제가 없어요 🎉'); return; }
      var track = R.track, round = R.round;
      startExam({ track: track, round: round, mode: 'wrong', qids: wrong });
    });
    $('retrySameBtn').addEventListener('click', function () {
      if (!R) return;
      startExam({ track: R.track, round: R.round, scope: R.scope, mode: 'exam' });
    });
  }

  function syncReviewScores() {
    if (!R) return;
    R.qids.forEach(function (id) {
      var it = R.items[id], full = it.full, sc = it.score;
      var el = document.querySelector('[data-rscore="' + id + '"]');
      if (el) {
        el.textContent = sc + ' / ' + full + '점';
        el.className = 'rev-score ' + (sc >= full ? 'full' : (sc <= 0 ? 'zero' : 'part'));
      }
    });
    var v = verdict();
    $('resTotal').textContent = String(v.total);
    $('resMaxLabel').textContent = '/ ' + v.mx + '점';
    $('resAvg').textContent = v.avg == null ? '' : ('평균 ' + v.avg.toFixed(1) + '점');
    var vb = $('resVerdict');
    vb.className = 'res-verdict ' + v.kind;
    vb.textContent = v.label;
    var html = '';
    var s1 = '제1과목 · 이론과 실무', s2 = '제2과목 · 손해평가의 이론과 실무';
    [1, 2].forEach(function (sn) {
      if (!v.st.max[sn]) return;
      var g = v.st.got[sn], m = v.st.max[sn];
      var pct = m ? Math.round(g / m * 100) : 0;
      var fail = (m === 100 && g < 40);
      html += '<div class="subj-row"><div class="subj-top"><span>' + (sn === 1 ? s1 : s2) + '</span><b>' + g + ' / ' + m + '점</b></div>' +
        '<div class="subj-bar' + (fail ? ' fail' : '') + '"><i style="width:' + pct + '%"></i><span class="subj-cut" aria-hidden="true"></span></div>' +
        '<div class="subj-note">' + (m === 100 ? ('과락 기준 40점 · ' + (fail ? '과락' : '통과')) : '부분 응시(' + m + '점 만점)') + ' · ' + pct + '%</div></div>';
    });
    $('resSubj').innerHTML = html;
  }

  /* =========================================================
     7) 오답노트 (localStorage sonhae.cbt2.wrong.v1)
     ========================================================= */
  function loadWrong() {
    try {
      var v = JSON.parse(localStorage.getItem(WRONG_KEY) || '[]');
      return Array.isArray(v) ? v : [];
    } catch (e) { return []; }
  }
  function saveWrong(list) {
    try { localStorage.setItem(WRONG_KEY, JSON.stringify(list)); } catch (e) {}
    updateWrongCount();
  }
  function updateWrongCount() {
    var n = loadWrong().length;
    var b = $('openWrongBtn');
    if (b) b.textContent = '📝 오답노트 (' + n + ')';
  }
  function syncWrong(id, score, alwaysForMock) {
    if (!S || !R) return;
    var q = qById(id);
    var ans = S.answers[id] || { a1: '', a2: '', a3: '' };
    var answered = !!(ans.a1 && ans.a1.trim()) || !!(ans.a2 && ans.a2.trim()) || !!(ans.a3 && ans.a3.trim());
    var list = loadWrong();
    var i = -1;
    for (var k = 0; k < list.length; k++) if (list[k].id === id) { i = k; break; }
    var isWrong = R.track === 'mock' ? (score < q.points) : (answered && score < q.points);
    if (isWrong && (R.track === 'mock' || answered)) {
      var entry = {
        id: id, track: R.track, round: q.round, no: q.no, subjectNo: q.subjectNo, type: q.type,
        points: q.points, score: score, at: new Date().toISOString()
      };
      if (i >= 0) { entry.at = list[i].at; list[i] = entry; } else list.push(entry);
      saveWrong(list);
    } else if (i >= 0 && score >= q.points) {
      list.splice(i, 1); saveWrong(list);
    }
  }

  var wrongFilter = 'all';
  function renderWrong() {
    var all = loadWrong();
    var cnt = { all: all.length, 1: 0, 2: 0 };
    all.forEach(function (w) { cnt[w.subjectNo] = (cnt[w.subjectNo] || 0) + 1; });
    Array.prototype.forEach.call($('wrongFilters').children, function (b) {
      var f = b.getAttribute('data-filter');
      b.textContent = (f === 'all' ? '전체 ' : ('제' + f + '과목 ')) + cnt[f];
      b.setAttribute('aria-pressed', f === wrongFilter ? 'true' : 'false');
    });
    var list = all.filter(function (w) { return wrongFilter === 'all' || String(w.subjectNo) === wrongFilter; })
      .sort(function (a, b) { return String(b.at).localeCompare(String(a.at)); });
    var root = $('wrongList');
    root.innerHTML = '';
    if (!list.length) {
      var e = document.createElement('div');
      e.className = 'wrong-empty';
      e.textContent = wrongFilter === 'all'
        ? '아직 오답이 없어요. 시험을 제출하면 틀린 문제(점수가 배점보다 낮은 문항)가 여기에 자동으로 쌓여요.'
        : ('제' + wrongFilter + '과목 오답이 없어요.');
      root.appendChild(e);
      return;
    }
    list.forEach(function (w) {
      var q = qById(w.id);
      if (!q) return;
      var d = document.createElement('div');
      d.className = 'wrong-item';
      d.setAttribute('data-id', w.id);
      var date = String(w.at || '').slice(0, 10);
      var stem = (w.track === 'mock' ? q.question : q.text).replace(/\s+/g, ' ').slice(0, 110);
      d.innerHTML = '<div class="wrong-top"><b>' + (w.track === 'mock' ? '모의 제' + w.round + '회' : '기출 제' + w.round + '회') + ' · ' + w.no + '번</b>' +
        '<span class="wb' + (w.subjectNo === 2 ? ' s2' : '') + '">제' + w.subjectNo + '과목</span>' +
        '<span class="wb">' + esc(w.type) + ' ' + w.points + '점</span>' +
        '<span class="wb sc">' + w.score + ' / ' + w.points + '점</span>' +
        '<time>' + esc(date) + '</time></div>' +
        '<p class="wrong-tx">' + esc(stem) + '</p>' +
        (w.track === 'mock' && q ? '<details class="wrong-exp"><summary>📘 모범답안 · 해설 보기</summary><div class="wrong-exp-body">' +
          '<p><b>모범답안</b> ' + esc(q.answer || '') + '</p>' +
          '<p><b>해설</b> ' + esc(String(q.explanation || '').replace(/^참고 답안[^\n]*\n/, '')) + '</p></div></details>' : '') +
        '<div class="wrong-btns">' +
        '<button type="button" class="btn btn-primary btn-sm" data-wact="retry" data-id="' + w.id + '" data-track="' + w.track + '" data-round="' + w.round + '">🔁 이 문제만 다시 풀기</button>' +
        '<button type="button" class="btn btn-ghost btn-sm" data-wact="round" data-track="' + w.track + '" data-round="' + w.round + '">이 회차 다시 풀기</button>' +
        '<button type="button" class="btn btn-ghost btn-sm" data-wact="del" data-id="' + w.id + '">삭제</button>' +
        '</div>';
      root.appendChild(d);
      if (window.VoiceExplain) window.VoiceExplain.setText(d, voiceTextForCbt2(q, w.track));
    });
    if (window.VoiceExplain) window.VoiceExplain.refresh();
  }

  function bindWrong() {
    $('wrongFilters').addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('button[data-filter]') : null;
      if (!b) return;
      wrongFilter = b.getAttribute('data-filter');
      renderWrong();
    });
    $('wrongList').addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('button[data-wact]') : null;
      if (!b) return;
      var act = b.getAttribute('data-wact');
      if (act === 'del') {
        var id = b.getAttribute('data-id');
        saveWrong(loadWrong().filter(function (w) { return w.id !== id; }));
        renderWrong();
        toast('오답노트에서 삭제했어요.');
      } else if (act === 'retry') {
        startExam({ track: b.getAttribute('data-track'), round: parseInt(b.getAttribute('data-round'), 10), mode: 'wrong', qids: [b.getAttribute('data-id')] });
      } else if (act === 'round') {
        startExam({ track: b.getAttribute('data-track'), round: parseInt(b.getAttribute('data-round'), 10), scope: 'full', mode: 'exam' });
      }
    });
    $('wrongClear').addEventListener('click', function () {
      if (!loadWrong().length) { toast('비울 오답이 없어요.'); return; }
      saveWrong([]); renderWrong(); toast('오답노트를 비웠어요.');
    });
  }

  /* =========================================================
     🎧 음성 해설 바로 듣기 (공용 모듈 voice-explain.js · 완전 무료)
     ========================================================= */
  function voiceTextForCbt2(q, track) {
    if (!q) return null;
    var t = { stem: (track === 'mock' ? q.question : q.text) || '' };
    if (track === 'mock') {
      var ex = '';
      if (q.answer) ex += '모범답안. ' + q.answer + '. ';
      if (q.explanation) ex += '해설. ' + String(q.explanation).replace(/^참고 답안[^\n]*\n?/, ' ');
      t.explain = ex;
    } else {
      t.explain = '공식 확정답안과 채점기준은 비공개입니다. 자가 채점으로 점수를 입력해 주세요.';
    }
    return t;
  }

  function mountVoiceExplain() {
    if (!window.VoiceExplain) return;
    window.VoiceExplain.mount({
      groups: [
        { key: 'review', container: '#reviewList', item: '.rev-card', barLabel: '▶ 결과 해설 전체 연속 듣기' },
        { key: 'wrong', container: '#wrongList', item: '.wrong-item', barLabel: '▶ 오답 전체 연속 듣기', btnHost: '.wrong-top' }
      ]
    });
  }

  /* =========================================================
     8) 부팅
     ========================================================= */
  function init() {
    mountVoiceExplain();
    bindSetup(); bindExam(); bindResult(); bindWrong();
    updateSummary();
    loadAll();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  // 테스트·디버그용 최소 핸들 (읽기 전용 정보)
  window.__cbt2 = {
    state: function () { return S; },
    result: function () { return R; },
    wrong: loadWrong,
    gradeMock: gradeMock
  };
})();
