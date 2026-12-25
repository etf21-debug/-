/*!
 * 기출 PASS · 손해평가사 — wangpro.kr/sonhae/ (2026-12-25)
 * 매일 1서술형 챌린지(D-232) 0원 체험 MVP
 * · 2차 서술형 3문항(drills.json) · 15분 타이머 · 당일 인증코드 · 답안 localStorage 자동 저장
 * · 키워드 자가 채점 루브릭 · 참고 답안 토글 · Streak · 복붙/탭 이탈/초고속 제출 감지
 * · 농금원(APFS) 2차 기본서 배너 · 구독 학습 설정(대상 과목·단답형5·서술형1/2) · 빈출 5품목 필터
 * · 계산형 3칸 작성 보조(산식·대입값·최종값·단위) · AI 질문 복사
 * · 사용자 입력을 innerHTML 로 넣지 않음 — 모든 값은 textContent 로만 출력
 */
(function () {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };
  var KEY_ANS = 'sonhae.v1.answers';
  var KEY_PROG = 'sonhae.v1.progress';
  var KEY_PREF = 'sonhae.v1.prefs';
  var KEY_STEP = 'sonhae.v1.steps';
  var CROPS = { all: '전체', '벼': 22, '사과': 18, '마늘': 15, '감자': 13, '소': 12 };
  var START = { y: 2026, m: 12, d: 25 };
  var EXAM1 = { y: 2027, m: 5, d: 8 };
  var EXAM2 = { y: 2027, m: 8, d: 14 };
  var WEEK = ['일', '월', '화', '수', '목', '금', '토'];
  var FAST_SUBMIT_SEC = 20;

  var state = {
    data: null,
    day: 1,
    answers: {},
    progress: { completedDates: [], best: {} },
    timer: { remain: 900, running: false, tickId: null, endAt: 0 },
    prefs: { scope: '2', type: 'essay1', crop: 'all' },
    steps: {},
    stepsOpen: false,
    session: freshSession()
  };

  function freshSession() {
    return { startAt: 0, hasStarted: false, pasted: 0, tabLeave: 0, submitted: false, submitElapsed: 0, flagged: false, flags: [] };
  }

  /* ---------- helpers ---------- */
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function h(tag, cls, text) {
    var el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text !== undefined && text !== null) el.textContent = String(text);
    return el;
  }
  function kstParts(date) {
    var k = new Date((date ? date.getTime() : Date.now()) + 9 * 3600 * 1000);
    return {
      y: k.getUTCFullYear(), m: k.getUTCMonth() + 1, d: k.getUTCDate(),
      hh: k.getUTCHours(), mm: k.getUTCMinutes(), ss: k.getUTCSeconds(), wd: k.getUTCDay()
    };
  }
  function ymdStr(p) { return p.y + '-' + pad(p.m) + '-' + pad(p.d); }
  function dayDiff(y, m, d) {
    var p = kstParts();
    return Math.round((Date.UTC(y, m - 1, d) - Date.UTC(p.y, p.m - 1, p.d)) / 86400000);
  }
  function ddayText(diff) {
    if (diff > 0) return 'D-' + diff;
    if (diff === 0) return 'D-DAY';
    return '종료';
  }
  function dateKeyOffset(daysAgo) {
    var k = new Date(Date.now() + 9 * 3600 * 1000 - daysAgo * 86400000);
    return k.getUTCFullYear() + '-' + pad(k.getUTCMonth() + 1) + '-' + pad(k.getUTCDate());
  }

  /* ---------- auth code (MMDD-XX, deterministic per KST date) ---------- */
  function dailyCode(p) {
    var mmdd = pad(p.m) + pad(p.d);
    var seed = 'sonhae-' + mmdd + '-' + p.y;
    var hv = 2166136261;
    for (var i = 0; i < seed.length; i++) {
      hv ^= seed.charCodeAt(i);
      hv = Math.imul(hv, 16777619) >>> 0;
    }
    var L = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
    return mmdd + '-' + L.charAt(hv % L.length) + String((hv >>> 8) % 10);
  }

  /* ---------- rubric grading ---------- */
  function norm(s) {
    return String(s === undefined || s === null ? '' : s).toLowerCase()
      .replace(/\s+/g, '')
      .replace(/[\u2212\u2013\u2014\uff0d]/g, '-')
      .replace(/[xX×＊*]/g, '×');
  }
  function grade(answer, rubric) {
    var a = norm(answer);
    var total = 0, got = 0, matched = 0, items = [];
    for (var i = 0; i < rubric.length; i++) {
      var r = rubric[i], hit = false;
      for (var j = 0; j < r.any.length; j++) {
        if (a.indexOf(norm(r.any[j])) !== -1) { hit = true; break; }
      }
      total += r.pts;
      if (hit) { got += r.pts; matched++; }
      items.push({ k: r.k, hint: r.hint, pts: r.pts, hit: hit });
    }
    return { total: total, got: got, matched: matched, items: items };
  }

  function currentDay() {
    var days = (state.data && state.data.days) || [];
    for (var i = 0; i < days.length; i++) if (days[i].day === state.day) return days[i];
    return days[0] || null;
  }
  function essayCount() { return state.prefs.type === 'essay2' ? 2 : 1; }
  function poolDays() {
    var days = (state.data && state.data.days) || [];
    var c = state.prefs.crop || 'all';
    if (c === 'all') return days;
    return days.filter(function (d) { return d.crop === c; });
  }
  function pairDays() {
    var days = poolDays();
    if (!days.length) return [];
    var idx = 0;
    for (var i = 0; i < days.length; i++) if (days[i].day === state.day) idx = i;
    var out = [], n = Math.min(essayCount(), days.length);
    for (var k = 0; k < n; k++) out.push(days[(idx + k) % days.length]);
    return out;
  }
  function limitSec() {
    var p = pairDays(), m = 0;
    for (var i = 0; i < p.length; i++) m += (p[i].limitMin || 15);
    return (m || 15) * 60;
  }

  /* ---------- storage ---------- */
  function loadStore() {
    try { state.answers = JSON.parse(localStorage.getItem(KEY_ANS) || '{}') || {}; } catch (e) { state.answers = {}; }
    try {
      var p = JSON.parse(localStorage.getItem(KEY_PROG) || '{}') || {};
      state.progress = {
        completedDates: Array.isArray(p.completedDates) ? p.completedDates : [],
        best: (p.best && typeof p.best === 'object') ? p.best : {}
      };
    } catch (e) { state.progress = { completedDates: [], best: {} }; }
    try {
      var pr = JSON.parse(localStorage.getItem(KEY_PREF) || '{}') || {};
      state.prefs = {
        scope: (pr.scope === '1' || pr.scope === '2' || pr.scope === 'both') ? pr.scope : '2',
        type: (pr.type === 'short5' || pr.type === 'essay1' || pr.type === 'essay2') ? pr.type : 'essay1',
        crop: (typeof pr.crop === 'string' && CROPS.hasOwnProperty(pr.crop)) ? pr.crop : 'all'
      };
    } catch (e) { state.prefs = { scope: '2', type: 'essay1', crop: 'all' }; }
    try { state.steps = JSON.parse(localStorage.getItem(KEY_STEP) || '{}') || {}; } catch (e) { state.steps = {}; }
  }
  function saveAnswers() { try { localStorage.setItem(KEY_ANS, JSON.stringify(state.answers)); } catch (e) {} }
  function saveProgress() { try { localStorage.setItem(KEY_PROG, JSON.stringify(state.progress)); } catch (e) {} }
  function savePrefs() { try { localStorage.setItem(KEY_PREF, JSON.stringify(state.prefs)); } catch (e) {} }
  function saveSteps() { try { localStorage.setItem(KEY_STEP, JSON.stringify(state.steps)); } catch (e) {} }

  /* ---------- toast ---------- */
  var toastTimer = null;
  function showToast(msg, ms) {
    var t = $('sonhaeToast');
    if (!t) return;
    t.textContent = msg;
    t.hidden = false;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.hidden = true; }, ms || 2800);
  }

  /* ---------- D-day + clock ---------- */
  var lastDayKey = '';
  function renderHeroDates() {
    var p = kstParts();
    var key = ymdStr(p);
    if (key !== lastDayKey) {
      lastDayKey = key;
      $('dday1').textContent = ddayText(dayDiff(EXAM1.y, EXAM1.m, EXAM1.d));
      $('dday2').textContent = ddayText(dayDiff(EXAM2.y, EXAM2.m, EXAM2.d));
      $('authCode').textContent = dailyCode(p);
      renderWeekDots();
    }
    $('liveClock').textContent = key + '(' + WEEK[p.wd] + ') ' + pad(p.hh) + ':' + pad(p.mm) + ':' + pad(p.ss) + ' KST';
  }

  /* ---------- timer ---------- */
  function renderTimer() {
    var t = Math.max(0, state.timer.remain);
    var el = $('timerDisplay');
    el.textContent = pad(Math.floor(t / 60)) + ':' + pad(t % 60);
    el.classList.toggle('is-run', state.timer.running);
    el.classList.toggle('is-warn', !state.timer.running && t > 0 && t <= 180);
    el.classList.toggle('is-end', t === 0);
  }
  function timerTick() {
    state.timer.remain = Math.max(0, Math.ceil((state.timer.endAt - Date.now()) / 1000));
    renderTimer();
    renderElapsed();
    if (state.timer.remain <= 0) {
      if (state.timer.tickId) clearInterval(state.timer.tickId);
      state.timer.tickId = null;
      state.timer.running = false;
      $('btnTimerStart').textContent = '▶ 타이머 시작';
      $('timerNote').textContent = '⏰ 시간 종료 — 답안은 그대로 제출할 수 있어요.';
      renderTimer();
    }
  }
  function timerStart() {
    if (state.timer.running) return;
    if (state.timer.remain <= 0) state.timer.remain = limitSec();
    state.timer.running = true;
    state.timer.endAt = Date.now() + state.timer.remain * 1000;
    markStarted();
    $('btnTimerStart').textContent = '⏸ 일시정지';
    $('timerNote').textContent = '타이머 작동 중 — 시험처럼 제한시간 안에 답안을 완성해 보세요.';
    state.timer.tickId = setInterval(timerTick, 200);
    renderTimer();
  }
  function timerPause() {
    if (!state.timer.running) return;
    if (state.timer.tickId) clearInterval(state.timer.tickId);
    state.timer.tickId = null;
    state.timer.running = false;
    state.timer.remain = Math.max(0, Math.ceil((state.timer.endAt - Date.now()) / 1000));
    $('btnTimerStart').textContent = '▶ 계속';
    $('timerNote').textContent = '일시정지 — 다시 시작하면 남은 시간부터 이어집니다.';
    renderTimer();
    renderElapsed();
  }
  function timerReset() {
    if (state.timer.tickId) clearInterval(state.timer.tickId);
    state.timer.tickId = null;
    state.timer.running = false;
    state.timer.remain = limitSec();
    $('btnTimerStart').textContent = '▶ 타이머 시작';
    $('timerNote').textContent = '시험처럼 ' + Math.round(limitSec() / 60) + '분을 재고 손으로 먼저 쓴 뒤, 답안을 입력하세요.';
    renderTimer();
    renderElapsed();
  }

  /* ---------- session / anti-cheat ---------- */
  function markStarted() {
    if (!state.session.hasStarted) {
      state.session.hasStarted = true;
      state.session.startAt = Date.now();
    }
  }
  function elapsedSec() {
    if (!state.session.hasStarted) return 0;
    if (state.session.submitted) return state.session.submitElapsed;
    return Math.floor((Date.now() - state.session.startAt) / 1000);
  }
  function fmtElapsed(sec) { return pad(Math.floor(sec / 60)) + ':' + pad(sec % 60); }
  function renderElapsed() {
    var el = $('mElapsed');
    if (el) el.textContent = '⏱️ 경과 ' + fmtElapsed(elapsedSec());
  }
  var FLAG_LABEL = { paste: '복붙(paste)', tab: '탭 이탈', fast: '20초 미만 초고속 제출' };
  function flag(reason) {
    if (state.session.flags.indexOf(reason) === -1) state.session.flags.push(reason);
    state.session.flagged = true;
    $('flagBanner').hidden = false;
    $('cleanBanner').hidden = true;
  }
  function updateMonitor() {
    var pe = $('mPaste'), lv = $('mLeave');
    pe.textContent = '📋 복붙 ' + state.session.pasted + '회';
    pe.classList.toggle('is-on', state.session.pasted > 0);
    lv.textContent = '🚪 탭 이탈 ' + state.session.tabLeave + '회';
    lv.classList.toggle('is-on', state.session.tabLeave > 0);
    renderElapsed();
  }

  /* ---------- streak ---------- */
  function computeStreak() {
    var set = {};
    (state.progress.completedDates || []).forEach(function (d) { set[d] = 1; });
    var i = set[dateKeyOffset(0)] ? 0 : 1;
    var n = 0;
    while (set[dateKeyOffset(i)]) { n++; i++; if (i > 400) break; }
    return n;
  }
  function renderStreak() {
    var n = computeStreak();
    var todayDone = (state.progress.completedDates || []).indexOf(dateKeyOffset(0)) !== -1;
    $('streakNum').textContent = String(n);
    $('streakBig').textContent = String(n);
    $('streakToday').textContent = todayDone ? '오늘 완주 ✓ — 내일도 이어가세요!' : '오늘은 아직 제출 전';
    renderWeekDots();
  }
  function renderWeekDots() {
    var host = $('weekDots');
    if (!host) return;
    var set = {};
    (state.progress.completedDates || []).forEach(function (d) { set[d] = 1; });
    host.textContent = '';
    for (var i = 6; i >= 0; i--) {
      var key = dateKeyOffset(i), p = key.split('-');
      var wd = new Date(Date.UTC(+p[0], +p[1] - 1, +p[2])).getUTCDay();
      var d = h('div', 'wdot' + (set[key] ? ' done' : '') + (i === 0 ? ' today' : ''));
      d.appendChild(h('span', '', WEEK[wd]));
      d.appendChild(h('b', '', String(+p[2])));
      d.title = key;
      host.appendChild(d);
    }
  }
  function recordCompletion(dayNo, score) {
    var key = dateKeyOffset(0);
    if (state.progress.completedDates.indexOf(key) === -1) state.progress.completedDates.push(key);
    if (typeof state.progress.best[dayNo] !== 'number' || score > state.progress.best[dayNo]) {
      state.progress.best[dayNo] = score;
    }
    saveProgress();
    renderStreak();
    renderDayChips();
  }

  /* ---------- day chips ---------- */
  function todayDayNum() {
    var since = -dayDiff(START.y, START.m, START.d);
    if (since < 0) return 1;
    return (since % 3) + 1;
  }
  function renderDayChips() {
    var host = $('dayChips');
    if (!host || !state.data) return;
    host.textContent = '';
    var tn = todayDayNum();
    var pair = pairDays();
    var secondNo = pair.length > 1 ? pair[1].day : 0;
    poolDays().forEach(function (day) {
      var b = h('button', 'daychip' + (day.day === state.day ? ' is-active' : ''));
      b.type = 'button';
      b.setAttribute('role', 'tab');
      b.setAttribute('aria-selected', day.day === state.day ? 'true' : 'false');
      var top = h('div', 'dc-top', 'DAY ' + day.day);
      if (day.day === tn) top.appendChild(h('span', 'dc-today', '오늘의 추천'));
      if (day.day === secondNo) top.appendChild(h('span', 'dc-today dc-pair', '문항 2'));
      b.appendChild(top);
      b.appendChild(h('div', 'dc-title', day.title));
      var best = state.progress.best && state.progress.best[day.day];
      if (typeof best === 'number') b.appendChild(h('div', 'dc-best', '내 최고 ' + best + '점'));
      b.addEventListener('click', function () { switchDay(day.day); });
      host.appendChild(b);
    });
  }

  function fillAsks(ol, day) {
    ol.textContent = '';
    (day.asks || []).forEach(function (a) {
      var li = document.createElement('li');
      li.appendChild(h('span', 'ask-no', a.no));
      li.appendChild(h('span', 'ask-tx', a.text));
      li.appendChild(h('span', 'ask-pts', a.pts + '점'));
      ol.appendChild(li);
    });
  }

  function renderDayCard() {
    var day = currentDay();
    if (!day) return;
    var pair = pairDays();
    var many = pair.length > 1;
    var d2 = many ? pair[1] : null;
    var totalPts = 0, totalMin = 0;
    pair.forEach(function (d) { totalPts += d.points; totalMin += d.limitMin; });
    $('drillSubject').textContent = day.subject;
    $('drillTitle').textContent = 'Day ' + day.day + '. ' + day.title;
    $('drillMeta').textContent = (many ? '2문항 · ' : '') + '배점 ' + totalPts + '점 · 제한시간 ' + totalMin + '분 · 단답형·서술형 · ' + day.topic;
    $('drillQuestion').textContent = day.question;
    fillAsks($('drillAsks'), day);
    $('qHead1').hidden = !many;
    if (many) $('qHead1').textContent = '문항 1 / 2 · Day ' + day.day + ' · ' + day.title;
    $('qItem2').hidden = !many;
    $('answerExtra').hidden = !many;
    if (many && d2) {
      $('qHead2').textContent = '문항 2 / 2 · Day ' + d2.day + ' · ' + d2.title;
      $('drillQuestion2').textContent = d2.question;
      fillAsks($('drillAsks2'), d2);
      var v2 = state.answers[d2.day] || '';
      $('answer2').value = v2;
      $('charCount2').textContent = v2.length + '자';
      $('saveState2').textContent = v2 ? '자동 저장된 답안 있음' : '아직 작성 전';
      $('answerLabelMain').textContent = '문항 1 답안';
      $('answer2LabelMain').textContent = '문항 2 답안 (Day ' + d2.day + ')';
    } else {
      $('answerLabelMain').textContent = '내 답안';
    }
    $('timerLimit').textContent = totalMin + ':00';
    var st1 = state.steps[day.day] || {};
    $('stepFormula').value = st1.f || '';
    $('stepSubst').value = st1.s || '';
    $('stepUnit').value = st1.u || '';
    if (many && d2) {
      var st2 = state.steps[d2.day] || {};
      $('stepFormula2').value = st2.f || '';
      $('stepSubst2').value = st2.s || '';
      $('stepUnit2').value = st2.u || '';
      $('stepGrid2K').textContent = '문항 2 · Day ' + d2.day + ' · 3칸';
    }
    renderStepUI();
  }

  function resetSessionForDay() {
    if (state.timer.tickId) clearInterval(state.timer.tickId);
    state.timer = { remain: limitSec(), running: false, tickId: null, endAt: 0 };
    state.session = freshSession();
    $('btnTimerStart').textContent = '▶ 타이머 시작';
    $('timerNote').textContent = '시험처럼 ' + Math.round(limitSec() / 60) + '분을 재고 손으로 먼저 쓴 뒤, 답안을 입력하세요.';
    renderTimer();
    $('flagBanner').hidden = true;
    $('cleanBanner').hidden = true;
    $('resultCard').hidden = true;
    $('resultFlags').textContent = '';
    $('submitMsg').textContent = '';
    $('modelBox').hidden = true;
    $('btnModel').textContent = '참고 답안 펼치기';
    $('btnModel').setAttribute('aria-expanded', 'false');
    $('btnSubmit').disabled = false;
  }

  function switchDay(dayNo) {
    state.day = dayNo;
    resetSessionForDay();
    var text = state.answers[dayNo] || '';
    $('answer').value = text;
    $('charCount').textContent = text.length + '자';
    $('saveState').textContent = text ? '자동 저장된 답안 있음' : '아직 작성 전';
    renderDayCard();
    renderDayChips();
    updateMonitor();
  }

  /* ---------- result ---------- */
  function renderResult(list) {
    var many = list.length > 1;
    var sum = 0;
    list.forEach(function (it) { sum += it.g.got; });
    var score = Math.round(sum / list.length);
    $('scoreNum').textContent = String(score);
    if (many) {
      $('matchCount').textContent = list.map(function (it, i) {
        return '문항 ' + (i + 1) + ' ' + it.g.matched + '/' + it.g.items.length;
      }).join(' · ') + ' 매칭 (2문항 평균 ' + score + '점)';
    } else {
      $('matchCount').textContent = '필수 키워드 ' + list[0].g.matched + ' / ' + list[0].g.items.length + ' 매칭';
    }
    var verdict = score >= 80 ? '합격권 답안 — 핵심 키워드를 거의 다 잡았습니다!'
      : score >= 60 ? '조금만 더 — 빠진 키워드를 참고 답안에서 확인하세요.'
      : score >= 40 ? '기본 골격은 잡힘 — 빠진 키워드를 채워 넣으세요.'
      : '처음이면 정상 — 참고 답안을 펼쳐 핵심 용어부터 익히세요.';
    $('verdict').textContent = verdict;

    var fl = $('resultFlags');
    fl.textContent = '';
    fl.appendChild(h('span', 'rflag', '⏱️ 경과 ' + fmtElapsed(state.session.submitElapsed)));
    if (state.session.flagged) {
      state.session.flags.forEach(function (r) {
        var label = FLAG_LABEL[r] || r;
        if (r === 'paste') label += ' ' + state.session.pasted + '회';
        if (r === 'tab') label += ' ' + state.session.tabLeave + '회';
        if (r === 'fast') label += '(' + state.session.submitElapsed + '초)';
        fl.appendChild(h('span', 'rflag warn', '⚠️ ' + label));
      });
      fl.appendChild(h('span', 'rflag warn', '이벤트 순위 보류 · 학습 계속 가능'));
    } else {
      fl.appendChild(h('span', 'rflag ok', '✅ 클린 제출'));
    }
    list.forEach(function (it, i) {
      if (!it.chk) return;
      var lab = many ? '문항 ' + (i + 1) + ' ' : '';
      fl.appendChild(h('span', it.chk.f ? 'rflag ok' : 'rflag warn', (it.chk.f ? '✅ ' : '⚠️ ') + lab + '산식 ' + (it.chk.f ? '확인' : '미확인')));
      fl.appendChild(h('span', it.chk.u ? 'rflag ok' : 'rflag warn', (it.chk.u ? '✅ ' : '⚠️ ') + lab + '단위 ' + (it.chk.u ? '확인' : '미확인')));
    });

    var ul = $('rubricList');
    ul.textContent = '';
    list.forEach(function (it, idx) {
      if (many) ul.appendChild(h('li', 'rub-head', '문항 ' + (idx + 1) + ' · Day ' + it.day.day + ' — ' + it.day.title));
      it.g.items.forEach(function (item) {
        var li = h('li', item.hit ? 'hit' : 'miss');
        li.appendChild(h('span', 'rub-mark', item.hit ? '✓' : '–'));
        var tx = h('span', 'rub-text');
        tx.appendChild(h('b', '', item.k));
        tx.appendChild(h('small', '', item.hint));
        li.appendChild(tx);
        li.appendChild(h('span', 'rub-pts', item.hit ? '+' + item.pts + '점' : '0 / ' + item.pts + '점'));
        ul.appendChild(li);
      });
    });

    $('modelText').textContent = many
      ? list.map(function (it, i) { return '문항 ' + (i + 1) + ' · Day ' + it.day.day + ' — ' + it.day.title + '\n' + it.day.model; }).join('\n\n────────────\n\n')
      : list[0].day.model;
    $('tipText').textContent = many
      ? list.map(function (it, i) { return '문항 ' + (i + 1) + ': ' + it.day.tip; }).join('  /  ')
      : list[0].day.tip;
    $('modelBox').hidden = true;
    $('btnModel').textContent = '참고 답안 펼치기';
    $('btnModel').setAttribute('aria-expanded', 'false');
  }

  function submit() {
    var pair = pairDays();
    if (!pair.length) return;
    var many = pair.length > 1;
    var t1 = $('answer').value;
    var t2 = many ? $('answer2').value : '';
    if (!t1.trim()) {
      $('submitMsg').textContent = many ? '문항 1 답안을 먼저 작성해 주세요.' : '답안을 먼저 작성해 주세요.';
      try { $('answer').focus(); } catch (e) {}
      return;
    }
    if (many && !t2.trim()) {
      $('submitMsg').textContent = '문항 2 답안도 작성해 주세요.';
      try { $('answer2').focus(); } catch (e) {}
      return;
    }
    $('submitMsg').textContent = '';
    markStarted();
    if (!state.session.submitted) {
      state.session.submitElapsed = Math.floor((Date.now() - state.session.startAt) / 1000);
      if (state.session.submitElapsed < FAST_SUBMIT_SEC) flag('fast');
      state.session.submitted = true;
    }
    var raw = many ? [t1, t2] : [t1];
    var texts = pair.map(function (d, i) { return combinedAnswer(d.day, raw[i]); });
    var list = pair.map(function (d, i) { return { day: d, g: grade(texts[i], d.rubric), chk: unitChecks(texts[i]) }; });
    renderResult(list);
    list.forEach(function (it) { recordCompletion(it.day.day, it.g.got); });
    updateMonitor();
    $('resultCard').hidden = false;
    $('flagBanner').hidden = !state.session.flagged;
    $('cleanBanner').hidden = state.session.flagged;
    $('btnSubmit').disabled = true;
    showToast(state.session.flagged
      ? '⚠️ 이벤트 순위 보류 — 학습과 자가 채점은 그대로 계속됩니다'
      : '✅ 클린 제출 — 키워드 자가 채점 완료!');
    try { $('resultCard').scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) {}
  }

  /* ---------- tabs ---------- */
  function tabFromHash() {
    var raw = (location.hash || '').replace('#', '').toLowerCase();
    if (raw === 'exam1' || raw === 'tab-exam1' || raw === 'panel-exam1') return 'exam1';
    if (raw === 'schedule' || raw === 'tab-schedule' || raw === 'panel-schedule') return 'schedule';
    if (raw === 'drill' || raw === 'practice' || raw === 'tab-practice' || raw === 'tab-drill' || raw === 'panel-drill') return 'drill';
    return '';
  }
  function activateTab(name, fromClick) {
    var tabs = document.querySelectorAll('.tab');
    for (var i = 0; i < tabs.length; i++) {
      var on = tabs[i].getAttribute('data-tab') === name;
      tabs[i].classList.toggle('is-active', on);
      tabs[i].setAttribute('aria-selected', on ? 'true' : 'false');
    }
    ['drill', 'exam1', 'schedule'].forEach(function (n) {
      var el = $('panel-' + n);
      if (!el) return;
      var show = n === name;
      el.classList.toggle('is-active', show);
      el.hidden = !show;
    });
    if (fromClick) {
      var pane = $('panel-' + name);
      if (pane && pane.scrollIntoView) {
        try { pane.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) { pane.scrollIntoView(); }
      }
    }
  }

  /* ---------- 빈출 5품목 필터 ---------- */
  function renderCropChips() {
    var chips = document.querySelectorAll('.crop-chip');
    var cur = state.prefs.crop || 'all';
    for (var i = 0; i < chips.length; i++) {
      var on = chips[i].getAttribute('data-crop') === cur;
      chips[i].classList.toggle('is-on', on);
      chips[i].setAttribute('aria-pressed', on ? 'true' : 'false');
    }
  }
  function applyCrop() {
    renderCropChips();
    var pool = poolDays();
    var empty = $('cropEmpty'), card = $('drillCard');
    if (!pool.length) {
      var c = state.prefs.crop;
      $('cropEmptyTitle').textContent = c + ' 문항은 아직 준비 중입니다';
      $('cropEmptyCount').textContent = '출제 횟수 참고 — ' + c + ' ' + (CROPS[c] || 0) + '회 · 빈출 5품목: 벼 22 · 사과 18 · 마늘 15 · 감자 13 · 소 12';
      if (empty) empty.hidden = false;
      if (card) card.hidden = true;
      $('resultCard').hidden = true;
      $('dayChips').textContent = '';
      return false;
    }
    if (empty) empty.hidden = true;
    if (card) card.hidden = false;
    return true;
  }
  function setCrop(c) {
    if (state.prefs.crop === c) return;
    if (!CROPS.hasOwnProperty(c)) return;
    state.prefs.crop = c;
    savePrefs();
    var ok = applyCrop();
    if (!ok) { showToast('🌱 ' + c + ' 문항은 제1~12회 기출 탑재 시 자동 연결됩니다', 3000); return; }
    var pool = poolDays(), inPool = false;
    for (var i = 0; i < pool.length; i++) if (pool[i].day === state.day) inPool = true;
    if (!inPool) state.day = pool[0].day;
    switchDay(state.day);
    showToast('🌾 ' + (c === 'all' ? '전체 품목' : c) + ' — ' + pool.length + '문항');
  }

  /* ---------- 계산형 3칸 작성 보조 ---------- */
  function stepVals(dayNo) {
    var s = state.steps[dayNo] || {};
    return { f: s.f || '', s: s.s || '', u: s.u || '' };
  }
  function stepTextFor(dayNo) {
    var v = stepVals(dayNo), parts = [];
    if (v.f) parts.push('산식: ' + v.f);
    if (v.s) parts.push('대입값: ' + v.s);
    if (v.u) parts.push('최종값·단위: ' + v.u);
    return parts.join(' ');
  }
  function combinedAnswer(dayNo, text) {
    var st = stepTextFor(dayNo);
    return st ? (String(text || '') + '\n' + st) : String(text || '');
  }
  function unitChecks(text) {
    var t = String(text || '');
    return {
      f: /[=×÷]|산식|피해율\s*[-−]\s*자기부담비율/.test(t),
      u: /%|원|kg|㎡|마리|영업일|톤|포기|그루|평|ha|명|두|일/.test(t)
    };
  }
  function renderStepUI() {
    var open = !!state.stepsOpen;
    var pair = pairDays();
    $('stepGrid').hidden = !open;
    $('stepGrid2').hidden = !(open && pair.length > 1);
    $('stepToggle').classList.toggle('is-on', open);
    $('stepToggle').setAttribute('aria-pressed', open ? 'true' : 'false');
    $('stepToggle').textContent = open ? '3칸 쓰기 끄기' : '3칸 쓰기 켜기';
  }

  /* ---------- 외부 AI 질문 복사 ---------- */
  function aiPromptText() {
    var pair = pairDays(), lines = [];
    lines.push('[손해평가사 2차 주관식 연습문제 · 자체 제작 오리지널]');
    pair.forEach(function (d, i) {
      lines.push('');
      lines.push('문항 ' + (i + 1) + ' · Day ' + d.day + ' — ' + d.title);
      lines.push('과목: ' + d.subject);
      lines.push(d.question);
      (d.asks || []).forEach(function (a) { lines.push(a.no + ' ' + a.text + ' (' + a.pts + '점)'); });
    });
    lines.push('');
    lines.push('위 문제의 답안을 손해평가사 2차 시험 답안 형식((1)(2)(3) 번호)으로 작성하고, 핵심 채점 키워드와 산식·대입값·최종값(단위)을 함께 짚어 주세요.');
    lines.push('※ 참고: 큐넷은 손해평가사 2차 확정답안을 공개하지 않습니다. 농금원 이론서·법령은 연도별로 개정될 수 있으니 구기준 주의 — 최신 개정판·현행 법령 기준으로 확인해 주세요.');
    return lines.join('\n');
  }
  function fallbackCopy(text, done) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-1000px';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      var ok = document.execCommand('copy');
      document.body.removeChild(ta);
      done(!!ok);
    } catch (e) { done(false); }
  }
  function copyAiPrompt() {
    var text = aiPromptText();
    var done = function (ok) {
      showToast(ok ? '🤖 AI 질문 복사 완료 — GPT·제미나이·클로드에 붙여넣으세요' : '복사 실패 — 길게 눌러 직접 복사해 주세요', 3200);
    };
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        navigator.clipboard.writeText(text).then(function () { done(true); }, function () { fallbackCopy(text, done); });
        return;
      }
    } catch (e) {}
    fallbackCopy(text, done);
  }

  /* ---------- ☕ 커피 한 잔 자율 후원 계좌번호 복사 ---------- */
  function copySupAcct() {
    var btn = $('supAcctCopy');
    var shown = btn ? (btn.getAttribute('data-sup-copy') || '') : '';
    var acct = shown.replace(/[^0-9]/g, '');
    if (!acct) return;
    var done = function (ok) {
      if (ok && btn) {
        btn.textContent = '✅ 복사 완료!';
        setTimeout(function () { btn.textContent = '📋 계좌번호 복사'; }, 2200);
      }
      showToast(ok ? '☕ 계좌번호 복사 완료! (신한은행 ' + shown + ' · 예금주 유옥)' : '⚠️ 복사가 막혔습니다 — 계좌번호를 길게 눌러 복사하세요', 3200);
    };
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        navigator.clipboard.writeText(acct).then(function () { done(true); }, function () { fallbackCopy(acct, done); });
        return;
      }
    } catch (e) {}
    fallbackCopy(acct, done);
  }

  /* ---------- 구독 학습 설정 ---------- */
  function applyPrefsUI() {
    var btns = document.querySelectorAll('.pref-btn');
    for (var i = 0; i < btns.length; i++) {
      var b = btns[i], kind = b.getAttribute('data-pref'), val = b.getAttribute('data-val');
      var on = (kind === 'scope') ? (state.prefs.scope === val) : (state.prefs.type === val);
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    }
    var msg = '';
    if (state.prefs.type === 'short5') {
      msg = '📝 단답형 5문항 — 용어·핵심 수치·산식 짧은 답안 집중 훈련 (정식 오픈 시 자동 활성화). 지금은 서술형 1문항으로 학습합니다.';
    }
    if (state.prefs.scope === '1') {
      msg = (msg ? msg + ' ' : '') + '📘 1차 과목(객관식 3과목 75문항) — 큐넷 제1~12회(900문항) 순차 탑재 예정, 오픈 시 자동 활성화.';
    } else if (state.prefs.scope === 'both') {
      msg = (msg ? msg + ' ' : '') + '1·2차 둘 다 — 1차 객관식은 큐넷 제1~12회(900문항) 순차 탑재 예정(오픈 시 자동 활성화). 지금은 2차 서술형으로 학습합니다.';
    }
    var note = $('prefNote');
    if (note) { note.textContent = msg; note.hidden = !msg; }
    var scopeTxt = state.prefs.scope === '1' ? '1차 과목' : state.prefs.scope === 'both' ? '1·2차 둘 다' : '2차 과목';
    var typeTxt = state.prefs.type === 'short5' ? '단답형 5문항(오픈 예정) + 서술형 1문항 · 15분'
      : state.prefs.type === 'essay2' ? '서술형 2문항 · 30분' : '서술형 1문항 · 15분';
    var sum = $('prefSummary');
    if (sum) sum.textContent = '오늘 배정: ' + scopeTxt + ' · ' + typeTxt;
  }

  function setPref(kind, val) {
    if (kind === 'scope') {
      if (state.prefs.scope === val) return;
      state.prefs.scope = val;
      savePrefs();
      applyPrefsUI();
      showToast('📋 대상 과목: ' + (val === '1' ? '1차 과목' : val === 'both' ? '1·2차 둘 다' : '2차 과목') + ' — 저장됨');
      return;
    }
    if (state.prefs.type === val) return;
    state.prefs.type = val;
    savePrefs();
    applyPrefsUI();
    resetSessionForDay();
    renderDayChips();
    renderDayCard();
    updateMonitor();
    showToast(val === 'essay2' ? '📋 서술형 2문항 · 30분 — 저장됨'
      : val === 'short5' ? '📝 단답형 5문항 — 정식 오픈 시 자동 활성화'
      : '📋 서술형 1문항 · 15분 — 저장됨');
  }

  /* ---------- bindings ---------- */
  function bind() {
    var ans = $('answer');
    var saveTimer = null;
    var saveTimer2 = null;

    ans.addEventListener('input', function () {
      markStarted();
      var text = ans.value;
      state.answers[state.day] = text;
      $('charCount').textContent = text.length + '자';
      $('saveState').textContent = '저장 중…';
      if (saveTimer) clearTimeout(saveTimer);
      saveTimer = setTimeout(function () {
        saveAnswers();
        var p = kstParts();
        $('saveState').textContent = '자동 저장됨 ' + pad(p.hh) + ':' + pad(p.mm) + ':' + pad(p.ss);
      }, 350);
      renderElapsed();
    });

    ans.addEventListener('paste', function () {
      markStarted();
      state.session.pasted++;
      updateMonitor();
      flag('paste');
      showToast('📋 붙여넣기(paste) 감지 — 이벤트 순위 보류 대상입니다. 학습은 계속 가능!');
    });

    document.addEventListener('visibilitychange', function () {
      if (document.hidden && state.session.hasStarted && !state.session.submitted) {
        state.session.tabLeave++;
        updateMonitor();
        flag('tab');
      }
    });

    $('btnTimerStart').addEventListener('click', function () {
      if (state.timer.running) timerPause(); else timerStart();
    });
    $('btnTimerReset').addEventListener('click', timerReset);
    $('btnSubmit').addEventListener('click', submit);

    var ans2 = $('answer2');
    if (ans2) {
      ans2.addEventListener('input', function () {
        markStarted();
        var pair = pairDays();
        var d2 = pair.length > 1 ? pair[1] : null;
        if (!d2) return;
        state.answers[d2.day] = ans2.value;
        $('charCount2').textContent = ans2.value.length + '자';
        $('saveState2').textContent = '저장 중…';
        if (saveTimer2) clearTimeout(saveTimer2);
        saveTimer2 = setTimeout(function () {
          saveAnswers();
          var p = kstParts();
          $('saveState2').textContent = '자동 저장됨 ' + pad(p.hh) + ':' + pad(p.mm) + ':' + pad(p.ss);
        }, 350);
        renderElapsed();
      });
      ans2.addEventListener('paste', function () {
        markStarted();
        state.session.pasted++;
        updateMonitor();
        flag('paste');
        showToast('📋 붙여넣기(paste) 감지 — 이벤트 순위 보류 대상입니다. 학습은 계속 가능!');
      });
    }

    var pbtns = document.querySelectorAll('.pref-btn');
    for (var j = 0; j < pbtns.length; j++) {
      (function (b) {
        b.addEventListener('click', function () { setPref(b.getAttribute('data-pref'), b.getAttribute('data-val')); });
      })(pbtns[j]);
    }

    var cchips = document.querySelectorAll('.crop-chip');
    for (var k = 0; k < cchips.length; k++) {
      (function (b) {
        b.addEventListener('click', function () { setCrop(b.getAttribute('data-crop')); });
      })(cchips[k]);
    }

    $('stepToggle').addEventListener('click', function () {
      state.stepsOpen = !state.stepsOpen;
      renderStepUI();
    });

    var stepTimer = null;
    var stepBind = function (id, idx, key) {
      var el = $(id);
      if (!el) return;
      el.addEventListener('input', function () {
        var pair = pairDays();
        var d = pair[idx];
        if (!d) return;
        if (!state.steps[d.day]) state.steps[d.day] = { f: '', s: '', u: '' };
        state.steps[d.day][key] = el.value;
        if (stepTimer) clearTimeout(stepTimer);
        stepTimer = setTimeout(saveSteps, 300);
        markStarted();
      });
    };
    stepBind('stepFormula', 0, 'f'); stepBind('stepSubst', 0, 's'); stepBind('stepUnit', 0, 'u');
    stepBind('stepFormula2', 1, 'f'); stepBind('stepSubst2', 1, 's'); stepBind('stepUnit2', 1, 'u');

    $('btnAiCopy').addEventListener('click', copyAiPrompt);
    if ($('supAcctCopy')) $('supAcctCopy').addEventListener('click', copySupAcct);

    $('btnModel').addEventListener('click', function () {
      var box = $('modelBox');
      var open = box.hidden;
      box.hidden = !open;
      $('btnModel').textContent = open ? '참고 답안 가리기' : '참고 답안 펼치기';
      $('btnModel').setAttribute('aria-expanded', open ? 'true' : 'false');
    });

    var tabs = document.querySelectorAll('.tab');
    for (var i = 0; i < tabs.length; i++) {
      (function (t) {
        t.addEventListener('click', function () {
          var name = t.getAttribute('data-tab');
          activateTab(name, true);
          /* 탭을 직접 눌렀을 때도 주소의 #해시를 맞춰 둠(새로고침·공유 링크가 같은 탭으로 열림) */
          if (window.history && history.replaceState) {
            var hh = name === 'drill' ? '#tab-practice' : (name === 'exam1' ? '#tab-exam1' : '#tab-schedule');
            try { history.replaceState(null, '', location.pathname + location.search + hh); } catch (e) {}
          }
        });
      })(tabs[i]);
    }

    /* 상단 3종 배너 — 1차 기출문제(#tab-exam1) · 2차 기출문제(#tab-practice) 탭 즉시 전환 */
    var jumpers = document.querySelectorAll('[data-goto-tab]');
    for (var ji = 0; ji < jumpers.length; ji++) {
      (function (a) {
        a.addEventListener('click', function (ev) {
          var target = a.getAttribute('data-goto-tab');
          if (!target || !document.getElementById('panel-' + target)) return;
          if (ev && ev.preventDefault) ev.preventDefault();
          var h = a.getAttribute('href') || '';
          if (h.charAt(0) === '#' && window.history && history.replaceState) {
            try { history.replaceState(null, '', h); } catch (e) {}
          }
          activateTab(target, true);
        });
      })(jumpers[ji]);
    }
  }

  /* ---------- init ---------- */
  function init() {
    loadStore();
    bind();
    applyPrefsUI();
    renderHeroDates();
    setInterval(renderHeroDates, 500);
    setInterval(function () { if (!state.timer.running) renderElapsed(); }, 500);

    var htab = tabFromHash();
    if (htab) {
      activateTab(htab);
      setTimeout(function () { activateTab(htab, true); }, 60);
      /* 직접 링크(#tab-exam1 · #tab-practice)로 열었을 때 브라우저의 앵커 스크롤이 뒤늦게 덮어쓰는 것까지 막기 위해 load 뒤 한 번 더 맞춘다 */
      window.addEventListener('load', function () { setTimeout(function () { activateTab(htab, true); }, 80); });
    }
    window.addEventListener('hashchange', function () {
      var t = tabFromHash();
      if (t) activateTab(t, true);
    });

    fetch('drills.json', { cache: 'no-cache' })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (data) {
        state.data = data;
        state.day = 1;
        var ok = applyCrop();
        if (ok) {
          var pool = poolDays(), inPool = false;
          for (var i = 0; i < pool.length; i++) if (pool[i].day === state.day) inPool = true;
          if (!inPool && pool.length) state.day = pool[0].day;
          renderDayChips();
          switchDay(state.day);
        }
        renderStreak();
        if (htab) setTimeout(function () { activateTab(htab, true); }, 80);
      })
      .catch(function () {
        $('drillQuestion').textContent = '연습문제를 불러오지 못했습니다. 잠시 후 새로고침해 주세요.';
      });

    // 검증·디버그용 (읽기 전용 노출)
    window.SONHAE = {
      state: state, grade: grade, norm: norm, dailyCode: dailyCode,
      computeStreak: computeStreak, todayDayNum: todayDayNum,
      pairDays: pairDays, poolDays: poolDays, essayCount: essayCount,
      combinedAnswer: combinedAnswer, unitChecks: unitChecks, aiPromptText: aiPromptText
    };
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
