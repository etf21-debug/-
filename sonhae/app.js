/*!
 * 기출 PASS · 손해평가사 — wangpro.kr/sonhae/ (2026-12-25)
 * 매일 1서술형 챌린지(D-232) 0원 체험 MVP
 * · 2차 서술형 3문항(drills.json) · 15분 타이머 · 당일 인증코드 · 답안 localStorage 자동 저장
 * · 키워드 자가 채점 루브릭 · 모범답안 토글 · Streak · 복붙/탭 이탈/초고속 제출 감지
 * · 사용자 입력을 innerHTML 로 넣지 않음 — 모든 값은 textContent 로만 출력
 */
(function () {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };
  var KEY_ANS = 'sonhae.v1.answers';
  var KEY_PROG = 'sonhae.v1.progress';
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
  function limitSec() { var d = currentDay(); return (d ? d.limitMin : 15) * 60; }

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
  }
  function saveAnswers() { try { localStorage.setItem(KEY_ANS, JSON.stringify(state.answers)); } catch (e) {} }
  function saveProgress() { try { localStorage.setItem(KEY_PROG, JSON.stringify(state.progress)); } catch (e) {} }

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
    state.data.days.forEach(function (day) {
      var b = h('button', 'daychip' + (day.day === state.day ? ' is-active' : ''));
      b.type = 'button';
      b.setAttribute('role', 'tab');
      b.setAttribute('aria-selected', day.day === state.day ? 'true' : 'false');
      var top = h('div', 'dc-top', 'DAY ' + day.day);
      if (day.day === tn) top.appendChild(h('span', 'dc-today', '오늘의 추천'));
      b.appendChild(top);
      b.appendChild(h('div', 'dc-title', day.title));
      var best = state.progress.best && state.progress.best[day.day];
      if (typeof best === 'number') b.appendChild(h('div', 'dc-best', '내 최고 ' + best + '점'));
      b.addEventListener('click', function () { switchDay(day.day); });
      host.appendChild(b);
    });
  }

  function renderDayCard() {
    var day = currentDay();
    if (!day) return;
    $('drillSubject').textContent = day.subject;
    $('drillTitle').textContent = 'Day ' + day.day + '. ' + day.title;
    $('drillMeta').textContent = '배점 ' + day.points + '점 · 제한시간 ' + day.limitMin + '분 · 단답형·서술형 · ' + day.topic;
    $('drillQuestion').textContent = day.question;
    var ol = $('drillAsks');
    ol.textContent = '';
    (day.asks || []).forEach(function (a) {
      var li = document.createElement('li');
      li.appendChild(h('span', 'ask-no', a.no));
      li.appendChild(h('span', 'ask-tx', a.text));
      li.appendChild(h('span', 'ask-pts', a.pts + '점'));
      ol.appendChild(li);
    });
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
    $('btnModel').textContent = '모범답안 펼치기';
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
  function renderResult(day, g) {
    $('scoreNum').textContent = String(g.got);
    $('matchCount').textContent = '필수 키워드 ' + g.matched + ' / ' + g.items.length + ' 매칭';
    var verdict = g.got >= 80 ? '합격권 답안 — 핵심 키워드를 거의 다 잡았습니다!'
      : g.got >= 60 ? '조금만 더 — 빠진 키워드를 모범답안에서 확인하세요.'
      : g.got >= 40 ? '기본 골격은 잡힘 — 빠진 키워드를 채워 넣으세요.'
      : '처음이면 정상 — 모범답안을 펼쳐 핵심 용어부터 익히세요.';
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

    var ul = $('rubricList');
    ul.textContent = '';
    g.items.forEach(function (it) {
      var li = h('li', it.hit ? 'hit' : 'miss');
      li.appendChild(h('span', 'rub-mark', it.hit ? '✓' : '–'));
      var tx = h('span', 'rub-text');
      tx.appendChild(h('b', '', it.k));
      tx.appendChild(h('small', '', it.hint));
      li.appendChild(tx);
      li.appendChild(h('span', 'rub-pts', it.hit ? '+' + it.pts + '점' : '0 / ' + it.pts + '점'));
      ul.appendChild(li);
    });

    $('modelText').textContent = day.model;
    $('tipText').textContent = day.tip;
    $('modelBox').hidden = true;
    $('btnModel').textContent = '모범답안 펼치기';
    $('btnModel').setAttribute('aria-expanded', 'false');
  }

  function submit() {
    var day = currentDay();
    if (!day) return;
    var text = $('answer').value;
    if (!text.trim()) {
      $('submitMsg').textContent = '답안을 먼저 작성해 주세요.';
      try { $('answer').focus(); } catch (e) {}
      return;
    }
    $('submitMsg').textContent = '';
    markStarted();
    if (!state.session.submitted) {
      state.session.submitElapsed = Math.floor((Date.now() - state.session.startAt) / 1000);
      if (state.session.submitElapsed < FAST_SUBMIT_SEC) flag('fast');
      state.session.submitted = true;
    }
    var g = grade(text, day.rubric);
    renderResult(day, g);
    recordCompletion(day.day, g.got);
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
      var tabsEl = document.querySelector('.tabs');
      var top = tabsEl ? tabsEl.offsetTop - (window.innerWidth <= 520 ? 57 : 63) - 6 : 0;
      if (window.scrollY > top) {
        try { window.scrollTo({ top: top, behavior: 'smooth' }); } catch (e) { window.scrollTo(0, top); }
      }
    }
  }

  /* ---------- bindings ---------- */
  function bind() {
    var ans = $('answer');
    var saveTimer = null;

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

    $('btnModel').addEventListener('click', function () {
      var box = $('modelBox');
      var open = box.hidden;
      box.hidden = !open;
      $('btnModel').textContent = open ? '모범답안 가리기' : '모범답안 펼치기';
      $('btnModel').setAttribute('aria-expanded', open ? 'true' : 'false');
    });

    var tabs = document.querySelectorAll('.tab');
    for (var i = 0; i < tabs.length; i++) {
      (function (t) {
        t.addEventListener('click', function () { activateTab(t.getAttribute('data-tab'), true); });
      })(tabs[i]);
    }
  }

  /* ---------- init ---------- */
  function init() {
    loadStore();
    bind();
    renderHeroDates();
    setInterval(renderHeroDates, 500);
    setInterval(function () { if (!state.timer.running) renderElapsed(); }, 500);

    var hash = (location.hash || '').replace('#', '');
    if (hash === 'exam1' || hash === 'schedule' || hash === 'drill') activateTab(hash);

    fetch('drills.json', { cache: 'no-cache' })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (data) {
        state.data = data;
        state.day = 1;
        renderDayChips();
        switchDay(1);
        renderStreak();
      })
      .catch(function () {
        $('drillQuestion').textContent = '연습문제를 불러오지 못했습니다. 잠시 후 새로고침해 주세요.';
      });

    // 검증·디버그용 (읽기 전용 노출)
    window.SONHAE = {
      state: state, grade: grade, norm: norm, dailyCode: dailyCode,
      computeStreak: computeStreak, todayDayNum: todayDayNum
    };
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
