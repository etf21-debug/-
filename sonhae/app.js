/*!
 * 손해평가사 합격 캠퍼스 — wangpro.kr/sonhae/ (2026-12-25)
 * 매일 1서술형 챌린지(D-232) · 유료 구독 전환 (상단 가격표 배너 · 신한은행 110-554-361994 유옥)
 * · 2차 서술형 3문항(drills.json) · 15분 타이머 · 당일 인증코드 · 답안 localStorage 자동 저장
 * · 키워드 자가 채점 루브릭 · 참고 답안 토글 · Streak · 복붙/탭 이탈/초고속 제출 감지
 * · 농금원(APFS) 2차 기본서 배너 · 구독 학습 설정(대상 과목·단답형5·서술형1/2) · 빈출 5품목 필터
 * · 계산형 3칸 작성 보조(계산식·대입값·최종값·단위) · AI 질문 복사
 * · 🎯 2027 출제 확률 예측 보드(100% 무료 가상 포인트 · 환전 불가 · sonhae.predict.v1)
 * · 사용자 입력을 innerHTML 로 넣지 않음 — 모든 값은 textContent 로만 출력
 */
(function () {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };
  var KEY_ANS = 'sonhae.v1.answers';
  var KEY_PROG = 'sonhae.v1.progress';
  var KEY_PREF = 'sonhae.v1.prefs';
  var KEY_STEP = 'sonhae.v1.steps';
  var KEY_PRED = 'sonhae.predict.v1';
  var PRED_START = 1000;
  var PRED_CHEER = 50;
  var PRED_STAKES = [10, 25, 50, 100];
  var PRED_CATS = [
    { id: 'all', label: '전체', ico: '🗂️' },
    { id: 'crop', label: '빈출 5품목', ico: '🌾' },
    { id: 'second', label: '2차 이론·실무', ico: '📊' },
    { id: 'first', label: '1차 객관식', ico: '📘' },
    { id: 'reform', label: '2028 개편', ico: '🔮' },
    { id: 'mine', label: '내 예측', ico: '⭐' }
  ];
  var PRED_TIERS = [
    { n: 1, name: '🌱 입문 감각', cnt: '1건' },
    { n: 5, name: '🎯 빈출 추적자', cnt: '5건' },
    { n: 10, name: '🏆 수석 예측가', cnt: '10건' }
  ];
  var PRED_ITEMS = [
    {
      id: 'p1', cat: 'crop', catName: '🌾 빈출 5품목 · 벼', p: 86,
      q: '벼 — 종합위험 수확감소보장 계산형이 2027 2차에 또 나올까?',
      sub: '가입금액·피해율·미보상감수량 3줄 계산식 — 빈출 5품목 중 출제 1순위(22회)',
      point: '보험금 = 보험가입금액 × (피해율 − 자기부담비율), 피해율 = (평년수확량 − 수확량 − 미보상감수량) ÷ 평년수확량',
      why: '벼는 2차 서술형·계산의 최다 출제 품목이자 종합위험 수확감소보장의 대표 품목입니다. 계산식 3줄과 자기부담비율(10·15·20·30·40%)을 함께 묻는 형태가 반복됩니다.'
    },
    {
      id: 'p2', cat: 'crop', catName: '🌾 빈출 5품목 · 사과', p: 78,
      q: '사과 — 적과 후 착과수·수확감소 계산 문항이 2027 2차에 나올까?',
      sub: '적과전 종합위험(과수 4종) → 적과 후 태풍·우박·집중호우·일소·가을동상해',
      point: '사과·배·단감·떫은감은 적과전 종합위험 — 적과 전엔 자연재해 전반, 적과 후엔 열거된 특정 재해를 보상합니다.',
      why: '사과는 과수 4종(적과전 종합위험)의 대표 품목이고, 최근 과수 4종 전기간 종합위험보장(탄저병 시범)이 신규 도입되는 등 개정 이슈가 이어지고 있습니다.'
    },
    {
      id: 'p3', cat: 'crop', catName: '🌾 빈출 5품목 · 마늘', p: 74,
      q: '마늘 — 종합위험 수확감소보장(밭작물) 손해평가 문항이 2차에 나올까?',
      sub: '난지형·한지형 파종시기, 조기보장특약, 양파와 묶음 출제',
      point: '마늘·양파는 종합위험방식 수확량감소보장(밭작물) — 생육·수확 시기별 피해율 산정을 묻습니다.',
      why: '마늘은 양파와 함께 밭작물 종합위험의 대표 품목으로, 파종 시기(난지형 9~10월·한지형 10~11월)와 조기보장특약이 개정 이슈로 자주 등장합니다.'
    },
    {
      id: 'p4', cat: 'crop', catName: '🌾 빈출 5품목 · 감자·소', p: 88,
      q: '감자 또는 소(가축재해보험) 중 하나 이상이 2027 2차 20문항에 등장할까?',
      sub: '감자 — 종합위험(병충해 포함) / 소 — 가축재해보험 폐사 손해평가',
      point: '감자는 자연재해·조수해·화재에 병충해까지 종합위험 보장, 소는 가축의 질병·사고 폐사에 대한 손해평가(보험가액·잔존물).',
      why: '감자는 빈출 5품목 중 병충해 보장이 포함된 밭작물이고, 소는 2차 제2과목 ‘가축재해보험 손해평가’ 축을 담당합니다.'
    },
    {
      id: 'p5', cat: 'second', catName: '📊 2차 이론·실무 · 보장방식', p: 88,
      q: '종합위험(수확감소·생산비) 보장방식이 2차 20문항의 절반 이상을 차지할까?',
      sub: '종합위험 수확감소 · 종합위험 생산비 · 특정위험(열거 재해) · 적과전 종합위험',
      point: '보장방식 4갈래: 종합위험(수확감소·생산비) / 특정위험(약관 열거) / 적과전 종합위험(과수 4종) — 구조가 다르면 계산식도 다릅니다.',
      why: '벼·밭작물·과수 대부분이 종합위험방식이어서 2차 20문항 중 절반 이상은 종합위험 계산식·절차에서 나옵니다.'
    },
    {
      id: 'p6', cat: 'second', catName: '📊 2차 이론·실무 · 비중 변화', p: 55,
      q: '2027 2차에서 생산비보장·특정위험보장 문항 비중이 2026년보다 커질까?',
      sub: '시설작물·버섯류 생산비보장, 인삼 특정위험 — 최근 개정 흐름 반영 여부',
      point: '생산비보장 = 사고 시점까지 투입한 생산비를 피해율로 보상, 특정위험 = 약관에 열거한 재해만 보장.',
      why: '시설작물·버섯류(생산비보장)와 인삼(특정위험)은 품목 확대·개정이 이어지는 영역이지만, 출제 비중은 종합위험에 비해 작아 변동 폭이 큽니다.'
    },
    {
      id: 'p7', cat: 'first', catName: '📘 1차 객관식 · 상법 보험편', p: 80,
      q: '1차 상법 보험편(§638~§687)에서 고지의무(§651)·보험금청구권 소멸시효(§662)가 출제될까?',
      sub: '보험계약의 성립 · 고지의무 · 보험료 · 보험금청구권 소멸시효(3년)',
      point: '고지의무 위반(§651) → 계약 해지 가능, 보험금청구권 소멸시효(§662)는 3년.',
      why: '상법 보험편 통칙(§638~§687)은 매 회차 고지의무·보험금청구권 소멸시효·보험계약 해지 등을 반복 출제합니다.'
    },
    {
      id: 'p8', cat: 'first', catName: '📜 1차 객관식 · 농어업재해보험법령', p: 84,
      q: '1차 농어업재해보험법령·손해평가요령에서 손해평가반·재평가 7일 기한 숫자가 출제될까?',
      sub: '손해평가반 5인 이내 · 현지조사서 7영업일 · 재평가 요청 7일 · 50% 가지급',
      point: '현지조사서는 최종 조사일부터 7영업일 이내 제출, 재평가 요청은 통지 후 7일 이내, 추정 보험금 50% 가지급.',
      why: '손해평가 절차의 기한·인원 숫자(5인 이내, 7영업일, 7일, 50%)는 1차 법령과 2차 절차 서술형에서 모두 반복됩니다.'
    },
    {
      id: 'p9', cat: 'first', catName: '🌱 1차 객관식 · 농학개론', p: 76,
      q: '1차 농학개론(재배학·원예작물학)에서 일장·감온형·춘화처리 또는 생리장해가 출제될까?',
      sub: '재배학 — 일장·감온형·춘화처리 / 원예작물학 — 과수·채소 생리장해',
      point: '벼는 단일식물(감광형), 춘화처리는 저온 경과로 화아분화를 촉진하는 현상.',
      why: '농학개론은 재배학(일장·감온형·춘화처리)과 원예작물학(생리장해·육묘·접목)에서 매 해 고른 출제가 이어집니다.'
    },
    {
      id: 'p10', cat: 'reform', catName: '🔮 2028 개편 · 대통령령 제36555호', p: 58,
      q: '대통령령 제36555호 과목 개편 전 2027 마지막 현행 체제 — 난이도가 평년보다 높아질까?',
      sub: '2028-01-01 시행 — 1차 과목 재편(농어업재해보험법령 및 상법 보험편 / 재배학·가축사양학 / 식량작물학·원예작물학), 면제 경력 3년→5년',
      point: '2027년 제13회가 현행 과목 마지막 시험 — 대통령령 제36555호(2026-08-04 공포 · 2028-01-01 시행).',
      why: '제도 개편 직전 마지막 회차는 응시생 증가와 변별력 강화 경향이 있어, 2027년도 기출 포인트를 끝까지 붙잡는 것이 안전합니다.'
    }
  ];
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
    pred: { points: PRED_START, bets: {}, cheerDate: '', stake: 25, filter: 'all' },
    predOpen: {},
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
      fl.appendChild(h('span', it.chk.f ? 'rflag ok' : 'rflag warn', (it.chk.f ? '✅ ' : '⚠️ ') + lab + '계산식 ' + (it.chk.f ? '확인' : '미확인')));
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
    if (raw === 'predict' || raw === 'tab-predict' || raw === 'panel-predict') return 'predict';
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
    ['drill', 'exam1', 'predict', 'schedule'].forEach(function (n) {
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
    if (v.f) parts.push('계산식: ' + v.f);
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
      f: /[=×÷]|계산식|피해율\s*[-−]\s*자기부담비율/.test(t),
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
    lines.push('위 문제의 답안을 손해평가사 2차 시험 답안 형식((1)(2)(3) 번호)으로 작성하고, 핵심 채점 키워드와 계산식·대입값·최종값(단위)을 함께 짚어 주세요.');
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

  /* ---------- 💳 유료 구독 입금 계좌번호 복사 (상단 가격표 배너 + 하단 배너 공용) ---------- */
  function copySupAcct(ev) {
    var btn = (ev && ev.currentTarget && ev.currentTarget.getAttribute && ev.currentTarget.getAttribute('data-sup-copy'))
      ? ev.currentTarget : $('supAcctCopy');
    var shown = btn ? (btn.getAttribute('data-sup-copy') || '') : '';
    var acct = shown.replace(/[^0-9]/g, '');
    if (!acct) return;
    var origLabel = btn ? btn.textContent : '📋 계좌번호 복사';
    var done = function (ok) {
      if (ok && btn) {
        btn.textContent = '✅ 복사 완료!';
        setTimeout(function () { btn.textContent = origLabel; }, 2200);
      }
      showToast(ok ? '💳 계좌번호 복사 완료! (신한은행 ' + shown + ' · 예금주 유옥)' : '⚠️ 복사가 막혔습니다 — 계좌번호를 길게 눌러 복사하세요', 3200);
    };
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        navigator.clipboard.writeText(acct).then(function () { done(true); }, function () { fallbackCopy(acct, done); });
        return;
      }
    } catch (e) {}
    fallbackCopy(acct, done);
  }

  /* ---------- 📨 입금 확인 문구 복사 ---------- */
  function copyPaidConfirm() {
    var btn = $('paidConfirmCopy');
    var text = '[손해평가사 합격 캠퍼스 유료 구독 입금 확인]\n· 구독 상품: \n· 입금자명: \n· 입금일: \n· 수험생 이름: ';
    var done = function (ok) {
      if (ok && btn) {
        btn.textContent = '✅ 복사 완료!';
        setTimeout(function () { btn.textContent = '📨 입금 확인 문구 복사'; }, 2200);
      }
      showToast(ok ? '📨 입금 확인 문구가 복사되었습니다 — 상품·입금자명·입금일을 적어 보내 주세요' : '⚠️ 복사가 막혔습니다 — 직접 작성해 주세요', 3200);
    };
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        navigator.clipboard.writeText(text).then(function () { done(true); }, function () { fallbackCopy(text, done); });
        return;
      }
    } catch (e) {}
    fallbackCopy(text, done);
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
      msg = '📝 단답형 5문항 — 용어·핵심 수치·계산식 짧은 답안 집중 훈련 (정식 오픈 시 자동 활성화). 지금은 서술형 1문항으로 학습합니다.';
    }
    if (state.prefs.scope === '1') {
      msg = (msg ? msg + ' ' : '') + '📘 1차 과목(객관식 3과목 75문항) — 1차 온라인 CBT 시험장(cbt.html)에서 지금 바로 응시할 수 있어요 (공식 기출 900 · 모의 1,500).';
    } else if (state.prefs.scope === 'both') {
      msg = (msg ? msg + ' ' : '') + '1·2차 둘 다 — 1차 객관식은 1차 CBT 시험장(cbt.html)에서 바로 응시하고, 지금은 2차 서술형으로 학습합니다.';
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

  /* ---------- 🎯 2027 출제 확률 예측 보드 (100% 무료 가상 포인트 · 환전 불가 · localStorage 전용) ---------- */
  function predItemById(id) {
    for (var i = 0; i < PRED_ITEMS.length; i++) if (PRED_ITEMS[i].id === id) return PRED_ITEMS[i];
    return null;
  }
  function predBet(id) {
    var b = state.pred.bets[id];
    return (b && (b.side === 'yes' || b.side === 'no') && typeof b.amount === 'number') ? b : null;
  }
  function predShift(id) {
    var b = predBet(id);
    if (!b) return 0;
    var mag = Math.max(1, Math.round(b.amount * 0.12));
    return b.side === 'yes' ? mag : -mag;
  }
  function predProb(item) {
    var p = item.p + predShift(item.id);
    if (p < 5) p = 5;
    if (p > 95) p = 95;
    return p;
  }
  function predMineCount() {
    var n = 0;
    for (var i = 0; i < PRED_ITEMS.length; i++) if (predBet(PRED_ITEMS[i].id)) n++;
    return n;
  }
  function fmtP(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }

  function loadPredict() {
    var p = { points: PRED_START, bets: {}, cheerDate: '', stake: 25, filter: 'all' };
    var d = null;
    try { d = JSON.parse(localStorage.getItem(KEY_PRED) || 'null'); } catch (e) { d = null; }
    if (d && typeof d === 'object') {
      if (typeof d.points === 'number' && isFinite(d.points)) p.points = Math.max(0, Math.min(1000000, Math.floor(d.points)));
      if (d.bets && typeof d.bets === 'object') {
        for (var i = 0; i < PRED_ITEMS.length; i++) {
          var id = PRED_ITEMS[i].id, b = d.bets[id];
          if (b && (b.side === 'yes' || b.side === 'no') && typeof b.amount === 'number' && PRED_STAKES.indexOf(b.amount) !== -1) {
            p.bets[id] = { side: b.side, amount: b.amount, at: typeof b.at === 'number' ? b.at : 0 };
          }
        }
      }
      if (typeof d.cheerDate === 'string') p.cheerDate = d.cheerDate;
      if (PRED_STAKES.indexOf(d.stake) !== -1) p.stake = d.stake;
    }
    state.pred = p;
    savePredict();
  }
  function savePredict() {
    try {
      localStorage.setItem(KEY_PRED, JSON.stringify({
        v: 1, points: state.pred.points, bets: state.pred.bets,
        cheerDate: state.pred.cheerDate, stake: state.pred.stake
      }));
    } catch (e) {}
  }
  function visiblePredItems() {
    var f = state.pred.filter || 'all';
    if (f === 'all') return PRED_ITEMS.slice();
    if (f === 'mine') return PRED_ITEMS.filter(function (it) { return !!predBet(it.id); });
    return PRED_ITEMS.filter(function (it) { return it.cat === f; });
  }
  function predCountOf(cat) {
    if (cat === 'mine') return predMineCount();
    if (cat === 'all') return PRED_ITEMS.length;
    var n = 0;
    for (var i = 0; i < PRED_ITEMS.length; i++) if (PRED_ITEMS[i].cat === cat) n++;
    return n;
  }
  function renderPredHero() {
    var p = state.pred;
    $('predPoints').textContent = fmtP(p.points) + ' P';
    var n = predMineCount();
    var tier = '🌱 예측 시작 전', next = '첫 예측을 남기면 ‘입문 감각’ 배지!';
    if (n >= 10) { tier = '🏆 수석 예측가'; next = '모든 참여 배지 획득! 10문항 전부 예측 완료'; }
    else if (n >= 5) { tier = '🎯 빈출 추적자'; next = (10 - n) + '건 더 예측하면 ‘수석 예측가’ 배지!'; }
    else if (n >= 1) { tier = '🌱 입문 감각'; next = (5 - n) + '건 더 예측하면 ‘빈출 추적자’ 배지!'; }
    $('predTier').textContent = tier;
    $('predTierNext').textContent = next;
    var bh = $('predBadges');
    bh.textContent = '';
    for (var i = 0; i < PRED_TIERS.length; i++) {
      var t = PRED_TIERS[i], on = n >= t.n;
      bh.appendChild(h('span', 'pred-badge' + (on ? ' is-on' : ''), (on ? '✓ ' : '🔒 ') + t.name + ' · ' + t.cnt));
    }
    var cheer = $('predCheer');
    var doneToday = (p.cheerDate === dateKeyOffset(0));
    cheer.disabled = doneToday;
    cheer.textContent = doneToday ? '✅ 오늘 응원 체크 완료 (+50 P)' : '🎁 오늘의 응원 체크 +50 P';
    var sb = document.querySelectorAll('.pred-stake');
    for (var k = 0; k < sb.length; k++) {
      var onStake = (+sb[k].getAttribute('data-amount')) === p.stake;
      sb[k].classList.toggle('is-on', onStake);
      sb[k].setAttribute('aria-pressed', onStake ? 'true' : 'false');
    }
    var fh = $('predFilters');
    fh.textContent = '';
    for (var f = 0; f < PRED_CATS.length; f++) {
      (function (c) {
        var cur = (p.filter || 'all') === c.id;
        var btn = h('button', 'pred-filter' + (cur ? ' is-on' : ''));
        btn.type = 'button';
        btn.setAttribute('data-pred-filter', c.id);
        btn.setAttribute('aria-pressed', cur ? 'true' : 'false');
        btn.appendChild(document.createTextNode(c.ico + ' ' + c.label));
        btn.appendChild(h('small', '', String(predCountOf(c.id))));
        fh.appendChild(btn);
      })(PRED_CATS[f]);
    }
  }
  function buildPredCard(item) {
    var bet = predBet(item.id);
    var prob = predProb(item);
    var shift = predShift(item.id);
    var art = h('article', 'pred-card' + (bet ? ' is-mine' : ''));
    art.setAttribute('data-pred-id', item.id);

    var top = h('div', 'pred-top');
    top.appendChild(h('span', 'pred-cat', item.catName));
    top.appendChild(h('span', 'pred-base', '초기 참고 확률 ' + item.p + '%'));
    art.appendChild(top);
    art.appendChild(h('h3', 'pred-q', item.q));
    art.appendChild(h('p', 'pred-sub', item.sub));

    var gauge = h('div', 'pred-gauge');
    gauge.setAttribute('role', 'img');
    gauge.setAttribute('aria-label', 'YES ' + prob + '% NO ' + (100 - prob) + '%');
    var gy = h('div', 'pred-gauge-yes'); gy.style.width = prob + '%';
    var gn = h('div', 'pred-gauge-no'); gn.style.width = (100 - prob) + '%';
    gauge.appendChild(gy); gauge.appendChild(gn);
    art.appendChild(gauge);

    var pcts = h('div', 'pred-pcts');
    var py = h('span', 'py');
    py.appendChild(document.createTextNode('YES ')); py.appendChild(h('b', '', prob + '%'));
    var pn = h('span', 'pn');
    pn.appendChild(document.createTextNode('NO ')); pn.appendChild(h('b', '', (100 - prob) + '%'));
    pcts.appendChild(py); pcts.appendChild(pn);
    pcts.appendChild(h('span', 'pred-shift', shift ? '내 예측 반영 ' + (shift > 0 ? '+' : '') + shift + '%p' : '로컬 확률 · 초기 참고치'));
    art.appendChild(pcts);

    if (bet) {
      var mine = h('div', 'pred-mine');
      mine.appendChild(h('span', 'pred-mine-k', '내 예측'));
      mine.appendChild(h('span', 'pred-mine-v', (bet.side === 'yes' ? 'YES' : 'NO') + ' · ' + bet.amount + ' P'));
      mine.appendChild(h('span', 'pred-mine-state', '미정산'));
      var cb = h('button', 'pred-cancel', '예측 취소 · ' + bet.amount + ' P 환급');
      cb.type = 'button';
      cb.setAttribute('data-pred-cancel', item.id);
      cb.setAttribute('aria-label', item.catName + ' 예측 취소 및 ' + bet.amount + ' P 환급');
      mine.appendChild(cb);
      art.appendChild(mine);
    } else {
      var acts = h('div', 'pred-actions');
      var by = h('button', 'pred-act pred-act-yes');
      by.type = 'button';
      by.setAttribute('data-pred-side', 'yes');
      by.setAttribute('data-pred-id', item.id);
      by.appendChild(h('span', '', 'YES ' + prob + '%'));
      by.appendChild(h('small', '', state.pred.stake + ' P 걸기'));
      var bn = h('button', 'pred-act pred-act-no');
      bn.type = 'button';
      bn.setAttribute('data-pred-side', 'no');
      bn.setAttribute('data-pred-id', item.id);
      bn.appendChild(h('span', '', 'NO ' + (100 - prob) + '%'));
      bn.appendChild(h('small', '', state.pred.stake + ' P 걸기'));
      acts.appendChild(by); acts.appendChild(bn);
      art.appendChild(acts);
    }

    var open = !!state.predOpen[item.id];
    var rb = h('button', 'pred-review-btn', open ? '이 주제 복습 포인트 접기 ▴' : '이 주제 복습 포인트 →');
    rb.type = 'button';
    rb.setAttribute('aria-expanded', open ? 'true' : 'false');
    rb.setAttribute('data-pred-review', item.id);
    art.appendChild(rb);
    var rv = h('div', 'pred-review');
    rv.hidden = !open;
    rv.appendChild(h('span', 'pred-review-k', '📌 복습 포인트 — 핵심 계산식·조문 1줄'));
    rv.appendChild(h('p', 'pred-review-p', item.point));
    rv.appendChild(h('span', 'pred-review-k', '🧭 출제 근거 (초기 참고 확률 ' + item.p + '%)'));
    rv.appendChild(h('p', 'pred-review-p', item.why));
    art.appendChild(rv);
    return art;
  }
  function renderPredList() {
    var host = $('predList');
    if (!host) return;
    host.textContent = '';
    var items = visiblePredItems();
    for (var i = 0; i < items.length; i++) host.appendChild(buildPredCard(items[i]));
    var empty = $('predEmpty');
    if (empty) empty.hidden = !(state.pred.filter === 'mine' && items.length === 0);
    $('predCount').textContent = state.pred.filter === 'mine'
      ? '내 예측 ' + items.length + '건'
      : '예측 ' + items.length + '문항 · 내 예측 ' + predMineCount() + '건';
  }
  function renderPredict() {
    /* 2026-12-31: 예측시스템(#tab-predict)이 1차 과목별 5회 × 25문항(375문항)으로 개편 — 기존 10문항 YES/NO 보드 DOM 제거됨 */
    if (!$('predPoints')) return;
    renderPredHero();
    renderPredList();
  }
  function predPlace(itemId, side) {
    var item = predItemById(itemId);
    if (!item || (side !== 'yes' && side !== 'no')) return;
    if (predBet(itemId)) { showToast('이미 이 문항에 예측이 있어요 — 먼저 취소(환급)해 주세요'); return; }
    var stake = state.pred.stake;
    if (state.pred.points < stake) {
      showToast('포인트가 부족해요 — 오늘의 응원 체크(+50 P)로 채워보세요', 3000);
      return;
    }
    state.pred.points -= stake;
    state.pred.bets[itemId] = { side: side, amount: stake, at: Date.now() };
    state.predOpen[itemId] = true;
    savePredict();
    renderPredict();
    showToast('🎯 ' + (side === 'yes' ? 'YES' : 'NO') + ' 예측 완료 · ' + stake + ' P 차감 — 내 예측에서 언제든 취소·전액 환급', 3200);
  }
  function predCancel(itemId) {
    var bet = predBet(itemId);
    if (!bet) return;
    state.pred.points += bet.amount;
    delete state.pred.bets[itemId];
    savePredict();
    renderPredict();
    showToast('♻️ 예측 취소 완료 · ' + bet.amount + ' P 전액 환급', 2600);
  }
  function predCheer() {
    var today = dateKeyOffset(0);
    if (state.pred.cheerDate === today) { showToast('오늘 응원 체크는 이미 받았어요 (+50 P)'); return; }
    state.pred.cheerDate = today;
    state.pred.points += PRED_CHEER;
    savePredict();
    renderPredict();
    showToast('🎁 오늘의 응원 체크 +' + PRED_CHEER + ' P 지급!', 2600);
  }
  function predSetStake(amount) {
    if (PRED_STAKES.indexOf(amount) === -1 || state.pred.stake === amount) return;
    state.pred.stake = amount;
    savePredict();
    renderPredict();
    showToast('💰 걸 가상 포인트: ' + amount + ' P');
  }
  function predSetFilter(cat) {
    var ok = false;
    for (var i = 0; i < PRED_CATS.length; i++) if (PRED_CATS[i].id === cat) ok = true;
    if (!ok || state.pred.filter === cat) return;
    state.pred.filter = cat;
    renderPredict();
  }
  function predToggleReview(itemId) {
    state.predOpen[itemId] = !state.predOpen[itemId];
    renderPredList();
  }
  function bindPredict() {
    var list = $('predList');
    if (list) list.addEventListener('click', function (ev) {
      var t = ev.target;
      if (!t || !t.closest) return;
      var sideBtn = t.closest('[data-pred-side]');
      if (sideBtn) { predPlace(sideBtn.getAttribute('data-pred-id'), sideBtn.getAttribute('data-pred-side')); return; }
      var cancelBtn = t.closest('[data-pred-cancel]');
      if (cancelBtn) { predCancel(cancelBtn.getAttribute('data-pred-cancel')); return; }
      var revBtn = t.closest('[data-pred-review]');
      if (revBtn) { predToggleReview(revBtn.getAttribute('data-pred-review')); return; }
    });
    var fb = $('predFilters');
    if (fb) fb.addEventListener('click', function (ev) {
      var b = ev.target && ev.target.closest ? ev.target.closest('[data-pred-filter]') : null;
      if (b) predSetFilter(b.getAttribute('data-pred-filter'));
    });
    var sb = $('predStakes');
    if (sb) sb.addEventListener('click', function (ev) {
      var b = ev.target && ev.target.closest ? ev.target.closest('.pred-stake') : null;
      if (b) predSetStake(parseInt(b.getAttribute('data-amount'), 10));
    });
    if ($('predCheer')) $('predCheer').addEventListener('click', predCheer);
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
    var supCopyBtns = document.querySelectorAll('[data-sup-copy]');
    for (var sci = 0; sci < supCopyBtns.length; sci++) supCopyBtns[sci].addEventListener('click', copySupAcct);
    if ($('paidConfirmCopy')) $('paidConfirmCopy').addEventListener('click', copyPaidConfirm);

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
            var hh = name === 'drill' ? '#tab-practice' : (name === 'exam1' ? '#tab-exam1' : (name === 'predict' ? '#tab-predict' : '#tab-schedule'));
            try { history.replaceState(null, '', location.pathname + location.search + hh); } catch (e) {}
          }
        });
      })(tabs[i]);
    }

    /* 상단 3종 배너(#tab-exam1 · #tab-practice)는 첫 화면 초단순 개편 후 앵커 라우터(ANCHOR_VIEW)가 상세 화면으로 연결 */
  }

  /* =====================================================================
     ⑫ 🏠 첫 화면 초단순 뷰 전환 (2026-12-26 · kofia 표준)
        · 홈(#homeView): 1차·2차 2버튼 + 3대 강점 큰 카드 + 소형 배너 타일 8종(2×4)
        · 상세(#detailView · 상단 ← 홈으로): dv-book · dv-mock · dv-paid · dv-drill · dv-past · dv-exam1
          · dv-predict · dv-schedule · dv-flowmap · dv-envelope · dv-notice · dv-referral
        · 기존 딥링크(#paidPlans · #paidUnlockFold · #tab-exam1 · #tab-practice · #tab-predict
          · #tab-schedule 등)는 해당 상세 화면을 바로 엽니다.
     ===================================================================== */
  var VIEW_META = {
    book:     { anchor: '#bookSec',      title: '📘 합격기본서 · 요약집' },
    mock:     { anchor: '#mockSec',      title: '📝 합격 실전모의고사 — 회차 목차 · 해설 강의' },
    paid:     { anchor: '#paidPlans',    title: '💎 구독서비스 · 가격표 · 계좌' },
    drill:    { anchor: '#tab-practice', title: '✍️ 오늘의 2차 서술형' },
    exam1:    { anchor: '#tab-exam1',    title: '📘 1차 객관식 CBT (정식 오픈)' },
    past:     { anchor: '#tab-past',     title: '📚 기출문제 — 기출형 · 서술형 · 사진 채점' },
    predict:  { anchor: '#tab-predict',  title: '🎯 1차 합격 예측시스템 — 과목별 5회 × 25문항' },
    schedule: { anchor: '#tab-schedule', title: '📅 시험 안내 · D-DAY · 2027 일정' },
    flowmap:  { anchor: '#flowmapSec',   title: '🗺️ 상품별 암기 흐름도' },
    envelope: { anchor: '#envelopeSec',  title: '📦 봉투 모의고사' },
    notice:   { anchor: '#copyNotice',   title: '⚖️ 독립 제작 고지' },
    referral: { anchor: '#referralSec',  title: '🤝 친구 추천 양쪽 1만 원' }
  };
  /* 해시(기존 앵커·탭 id) → 상세 화면 매핑 */
  var ANCHOR_VIEW = {
    booksec: { view: 'book' }, mocksec: { view: 'mock' },
    paidplans: { view: 'paid' }, paidunlockfold: { view: 'paid', fold: true }, paidunlockedbox: { view: 'paid', fold: true },
    supportbanner: { view: 'paid' },
    'tab-exam1': { view: 'exam1' }, 'panel-exam1': { view: 'exam1' }, exam1: { view: 'exam1' },
    'tab-past': { view: 'past' }, 'dv-past': { view: 'past' }, 'panel-past': { view: 'past' }, past: { view: 'past' },
    'tab-practice': { view: 'drill' }, 'tab-drill': { view: 'drill' }, 'panel-drill': { view: 'drill' }, drill: { view: 'drill' }, practice: { view: 'drill' },
    'tab-predict': { view: 'predict' }, 'panel-predict': { view: 'predict' }, predict: { view: 'predict' },
    'tab-schedule': { view: 'schedule' }, 'panel-schedule': { view: 'schedule' }, schedule: { view: 'schedule' },
    flowmapsec: { view: 'flowmap' }, envelopesec: { view: 'envelope' },
    copynotice: { view: 'notice' }, noticesec: { view: 'notice' },
    referral: { view: 'referral' }, referralsec: { view: 'referral' }
  };
  var currentView = null;   /* null = 홈 | book · mock · paid · drill · past · exam1 · predict · schedule · flowmap · envelope · notice · referral */
  var examMode = null;      /* null | '1' | '2' — 1차·2차 시험 선택(강조 · 상세 필터) */
  var EXAM_KEY = 'sonhae.exam.v1';
  var EXAM_NOTE = {
    '1': '<b>📘 1차 시험 선택됨</b> — 1차 합격기본서 61쪽 · 실전모의고사 20회 1,500. 합격기본서·모의고사를 누르면 1차만 바로 열립니다 (다시 누르면 해제)',
    '2': '<b>✍️ 2차 시험 선택됨</b> — 2차 합격요약집 58코드 25쪽 · 실전모의고사 20회 400. 합격기본서·모의고사를 누르면 2차만 바로 열립니다 (다시 누르면 해제)'
  };

  function setViewHash(hash) {
    try { history.replaceState(null, '', location.pathname + location.search + (hash || '')); } catch (e) {}
  }
  function pushViewHash(hash) {
    try { history.pushState({ sv: hash || '' }, '', location.pathname + location.search + (hash || '')); }
    catch (e) { try { if (hash) location.hash = hash; } catch (e2) {} }
  }
  function scrollTopNow() { try { window.scrollTo(0, 0); } catch (e) {} }

  function openView(name, opts) {
    opts = opts || {};
    var meta = VIEW_META[name];
    var home = $('homeView'), det = $('detailView');
    if (!meta || !home || !det) return;
    currentView = name;
    home.hidden = true;
    det.hidden = false;
    var dvs = document.querySelectorAll('#detailView .dv');
    for (var i = 0; i < dvs.length; i++) dvs[i].hidden = dvs[i].getAttribute('data-dv') !== name;
    if ($('dvTitle')) $('dvTitle').textContent = opts.title || meta.title;
    syncExamScopedViews();
    var hash = opts.hash || meta.anchor;
    if (opts.push) pushViewHash(hash); else setViewHash(hash);
    if (opts.fold && $('paidUnlockFold')) $('paidUnlockFold').open = true;
    scrollTopNow();
    var back = $('dvBack');
    if (back) { try { back.focus({ preventScroll: true }); } catch (e) {} }
  }

  function goHome(opts) {
    opts = opts || {};
    var home = $('homeView'), det = $('detailView');
    if (!home || !det) return;
    currentView = null;
    det.hidden = true;
    home.hidden = false;
    if (!opts.noHash) {
      try { history.pushState({ sv: '' }, '', location.pathname + location.search); } catch (e) {}
    }
    scrollTopNow();
  }

  function routeAnchor(id) {
    var key = String(id || '').toLowerCase();
    if (!ANCHOR_VIEW[key]) return false;
    var a = ANCHOR_VIEW[key];
    openView(a.view, { push: true, fold: !!a.fold });
    return true;
  }

  /* 해시 → 화면 (로드·hashchange·popstate 공용 · 히스토리 추가 없음) */
  function routeFromHash() {
    var h = location.hash || '';
    var id = h.replace(/^#/, '').toLowerCase();
    if (id && ANCHOR_VIEW[id]) {
      var a = ANCHOR_VIEW[id];
      openView(a.view, { fold: !!a.fold });
      return;
    }
    if (currentView) goHome({ noHash: true });
  }

  /* 🎯 1차 / 2차 시험 선택 — 누르면 그 시험만 강조 · 상세 필터 (다시 누르면 해제) */
  function readExamSaved() {
    try {
      var o = JSON.parse(localStorage.getItem(EXAM_KEY) || 'null');
      return (o && (o.exam === '1' || o.exam === '2')) ? o.exam : null;
    } catch (e) { return null; }
  }
  function saveExamMode() {
    try { localStorage.setItem(EXAM_KEY, JSON.stringify({ exam: examMode || '', updated: new Date().toISOString() })); } catch (e) {}
  }
  function applyExamUI() {
    var b1 = $('examBtn1'), b2 = $('examBtn2');
    if (b1) { b1.classList.toggle('on', examMode === '1'); b1.setAttribute('aria-pressed', examMode === '1' ? 'true' : 'false'); }
    if (b2) { b2.classList.toggle('on', examMode === '2'); b2.setAttribute('aria-pressed', examMode === '2' ? 'true' : 'false'); }
    if (examMode) document.body.setAttribute('data-exam', examMode); else document.body.removeAttribute('data-exam');
    var note = $('examModeNote');
    if (note) {
      if (examMode) { note.innerHTML = EXAM_NOTE[examMode]; note.hidden = false; }
      else { note.textContent = ''; note.hidden = true; }
    }
    syncExamScopedViews();
  }
  function setExamMode(v) {
    examMode = (v === '1' || v === '2') ? v : null;
    saveExamMode();
    applyExamUI();
  }

  /* 🎯 1차·2차 선택에 맞춰 기본서·모의고사 상세를 그 시험만 바로 표시 (2026-12-31 · 누르면 바로 나오게) */
  function examScopedTitle(name) {
    if (name === 'book') {
      if (examMode === '1') return '📘 1차 합격기본서 · 동영상 강의 16강';
      if (examMode === '2') return '📗 2차 합격요약집 · 2027 업방 후 반영';
      return '📘 합격기본서 · 요약집 — 1차·2차 선택';
    }
    if (name === 'mock') {
      if (examMode === '1') return '📝 1차 실전모의고사 · 제1~20회 목차';
      if (examMode === '2') return '📝 2차 실전모의고사 · 제1~20회 목차';
      return '📝 합격 실전모의고사 — 1차·2차 선택';
    }
    return null;
  }
  function syncExamScopedViews() {
    var e = examMode;
    var bp = $('bookPick'), mp = $('mockPick');
    if (bp) bp.hidden = !!e;
    if (mp) mp.hidden = !!e;
    var b1 = $('bookDetail1'), b2 = $('bookDetail2'), m1 = $('mockDetail1'), m2 = $('mockDetail2');
    if (b1) b1.hidden = e !== '1';
    if (b2) b2.hidden = e !== '2';
    if (m1) m1.hidden = e !== '1';
    if (m2) m2.hidden = e !== '2';
    var bt = $('bookTitle'), mt = $('mockTitle'), bb = $('bookBadge'), mb = $('mockBadge');
    if (bt) bt.textContent = e === '1' ? '📘 1차 합격기본서' : (e === '2' ? '📗 2차 합격요약집 [S2 코드]' : '📘 합격기본서 · 요약집');
    if (mt) mt.textContent = e === '1' ? '📝 1차 실전모의고사' : (e === '2' ? '📝 2차 실전모의고사' : '📝 합격 실전모의고사');
    if (bb) bb.textContent = e === '1' ? '1차 61쪽 · 동영상 강의 16강' : (e === '2' ? '2차 58코드 25쪽 · 2027 업방 후 반영' : '1차 61쪽 · 2차 58코드 25쪽');
    if (mb) mb.textContent = e === '1' ? '1차 20회 1,500문항' : (e === '2' ? '2차 20회 400문항' : '1차 20회 1,500 · 2차 20회 400');
    if ($('dvTitle') && (currentView === 'book' || currentView === 'mock')) {
      var t = examScopedTitle(currentView);
      if (t) $('dvTitle').textContent = t;
    }
  }

  /* 🤝 친구 추천 양쪽 1만 원 — 카톡으로 보낼 추천 문구 (링크만 · 개인번호 없음) */
  function referralCopyText() {
    return [
      '[손해평가사 합격 캠퍼스] 🤝 친구 추천 이벤트 — 양쪽 1만 원!',
      '손해평가사 2차 합격요약집 · 실전모의고사 20회 400 · 상품별 암기 흐름도!',
      '',
      '🎟️ 1+2차 동차 올인원(159,000원) 결제 시 — 1차 + 2차 전부 + 친구 추천 양쪽 1만 원',
      '· 추천인: 10,000원 할인쿠폰 또는 모바일 기프티콘',
      '· 신규 친구: 첫 동차 올인원 10,000원 즉시 할인 (양쪽 모두 1만 원!)',
      '',
      '📝 입금 시 입금자 메모에 "추천인 이름/뒷4자리"를 적어 주세요.',
      '   (예: 홍길동/1234 — 추천인 본인 이름/뒷4자리로)',
      '※ 1차 입문 패스(9,900원) · 2차 실전 프리미엄(149,000원) 단품 결제 제외 · 1단계 추천만 인정 · 월 최대 5회 · 결제 취소·환불 시 보상 회수',
      '',
      '👉 https://wangpro.kr/sonhae/'
    ].join('\n');
  }

  function initHomeViews() {
    var back = $('dvBack');
    if (back) back.addEventListener('click', function () { goHome(); });
    var brand = $('brandHome');
    if (brand) brand.addEventListener('click', function (e) { e.preventDefault(); if (currentView) goHome(); else scrollTopNow(); });

    /* 🎯 1차 / 2차 시험 2버튼 */
    var e1 = $('examBtn1'), e2 = $('examBtn2');
    if (e1) e1.addEventListener('click', function () {
      if (examMode === '1') { setExamMode(null); showToast('↩️ 1차 선택 해제 — 1차·2차 전체 보기', 2200); }
      else { setExamMode('1'); showToast('📘 1차 시험 선택 — 1차 기본서 61쪽 · 모의고사 20회 1,500 강조', 2600); }
    });
    if (e2) e2.addEventListener('click', function () {
      if (examMode === '2') { setExamMode(null); showToast('↩️ 2차 선택 해제 — 1차·2차 전체 보기', 2200); }
      else { setExamMode('2'); showToast('✍️ 2차 시험 선택 — 2차 요약집 58코드 25쪽 · 모의고사 20회 400 강조', 2600); }
    });

    /* 🔥 3대 강점 주력 카드 */
    var bBook = $('strBtnBook'), bMock = $('strBtnMock'), bPaid = $('strBtnPaid');
    if (bBook) bBook.addEventListener('click', function () { openView('book', { push: true }); });
    if (bMock) bMock.addEventListener('click', function () { openView('mock', { push: true }); });
    if (bPaid) bPaid.addEventListener('click', function () { openView('paid', { push: true, fold: true }); });
    var bPast = $('pastBtn');
    if (bPast) bPast.addEventListener('click', function () { openView('past', { push: true }); });

    /* 📘📝 기본서·모의고사 — 시험 미선택 시 1차·2차 선택 버튼 (누르면 바로 그 시험만 표시 · 2026-12-31) */
    var picks = document.querySelectorAll('#detailView [data-exam-pick]');
    for (var pi = 0; pi < picks.length; pi++) {
      (function (b) {
        b.addEventListener('click', function () {
          var v = b.getAttribute('data-exam-pick');
          if (v !== '1' && v !== '2') return;
          setExamMode(v);
          scrollTopNow();
          showToast(v === '1' ? '📘 1차 시험 선택 — 1차 기본서 61쪽 · 모의고사 20회 1,500' : '✍️ 2차 시험 선택 — 2차 요약집 58코드 25쪽 · 모의고사 20회 400', 2400);
        });
      })(picks[pi]);
    }
    /* 📗 2차 요약집 — 2027 업방 공개 알림 모달 바로 열기 (홈의 알림 버튼 재사용) */
    var bUbbang = $('bookUbbangBtn');
    if (bUbbang) bUbbang.addEventListener('click', function () {
      var nb = $('ubbangNotifyBtn');
      if (nb) nb.click();
    });

    /* 🧩 소형 배너 타일 — 상세 화면 전환 (링크 타일 daily·blank·blankpro 는 HTML 기본 이동) */
    var tiles = document.querySelectorAll('#homeTiles .tile[data-view]');
    for (var i = 0; i < tiles.length; i++) {
      (function (t) {
        var k = t.getAttribute('data-tile');
        t.addEventListener('click', function () {
          if (!VIEW_META[k]) return;
          openView(k, { push: true });
        });
      })(tiles[i]);
    }

    /* 상세 안의 버튼형 바로가기 ([data-open-view]) */
    var openers = document.querySelectorAll('#detailView [data-open-view]');
    for (var oi = 0; oi < openers.length; oi++) {
      (function (b) {
        b.addEventListener('click', function () {
          var v = b.getAttribute('data-open-view');
          if (VIEW_META[v]) openView(v, { push: true });
        });
      })(openers[oi]);
    }

    /* 내부 앵커 클릭 → 상세 화면 전환 (href="#paidPlans" · "#tab-exam1" 등) */
    document.addEventListener('click', function (e) {
      var a = e.target && e.target.closest ? e.target.closest('a[href^="#"]') : null;
      if (!a) return;
      var href = a.getAttribute('href') || '';
      var id = href.replace(/^#/, '');
      if (!id) return;
      if (ANCHOR_VIEW[id.toLowerCase()]) {
        e.preventDefault();
        routeAnchor(id);
      }
    });

    /* 🤝 친구 추천 — 1탭 카톡 문구 복사 */
    var refCopy = $('referralCopyBtn');
    if (refCopy) refCopy.addEventListener('click', function () {
      fallbackCopyOrClipboard(referralCopyText(), function (ok) {
        var note = $('referralCopyNote');
        if (note) note.textContent = ok ? '📋 복사 완료 — 카카오톡에 붙여넣어 친구에게 보내 주세요.' : '⚠️ 복사가 막혔습니다 — 다시 눌러 주세요.';
        showToast(ok ? '📋 카톡 친구 추천 문구 복사 완료 — 카카오톡에 붙여넣기' : '⚠️ 복사가 막혔습니다 — 다시 눌러 주세요', 3000);
      });
    });

    /* 상단 고정 도크(계좌 바 + 브랜드 바) 실제 높이 → CSS 변수 */
    var syncDockH = function () {
      var tb = document.querySelector('.topbar');
      if (tb) document.documentElement.style.setProperty('--topdock-h', Math.round(tb.getBoundingClientRect().height) + 'px');
    };
    syncDockH();
    window.addEventListener('resize', syncDockH);
    window.addEventListener('load', syncDockH);

    window.addEventListener('hashchange', routeFromHash);
    window.addEventListener('popstate', routeFromHash);

    var sv = readExamSaved();
    if (sv) { examMode = sv; applyExamUI(); }

    routeFromHash();
  }

  function fallbackCopyOrClipboard(text, done) {
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        navigator.clipboard.writeText(text).then(function () { done(true); }, function () { fallbackCopy(text, done); });
        return;
      }
    } catch (e) {}
    fallbackCopy(text, done);
  }

  /* ---------- init ---------- */
  function init() {
    loadStore();
    loadPredict();
    bind();
    bindPredict();
    applyPrefsUI();
    renderPredict();
    renderHeroDates();
    setInterval(renderHeroDates, 500);
    setInterval(function () { if (!state.timer.running) renderElapsed(); }, 500);

    /* 첫 화면 초단순 뷰 전환 라우터 (해시 딥링크 #tab-exam1 · #tab-practice · #paidPlans 등 포함) */
    initHomeViews();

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
      })
      .catch(function () {
        $('drillQuestion').textContent = '연습문제를 불러오지 못했습니다. 잠시 후 새로고침해 주세요.';
      });

    // 검증·디버그용 (읽기 전용 노출)
    window.SONHAE = {
      state: state, grade: grade, norm: norm, dailyCode: dailyCode,
      computeStreak: computeStreak, todayDayNum: todayDayNum,
      pairDays: pairDays, poolDays: poolDays, essayCount: essayCount,
      combinedAnswer: combinedAnswer, unitChecks: unitChecks, aiPromptText: aiPromptText,
      predProb: predProb, predShift: predShift, predMineCount: predMineCount, PRED_ITEMS: PRED_ITEMS
    };
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

/* ===== 🔑 손해평가사 합격 캠퍼스 관리자 모드 (SONHAEADM) — 고객관리 · 유료 콘텐츠 열기/수강 코드 =====
   · PIN : /umilynn/ · /soje/ 관리자 모드와 같은 소금·해시 재사용 (평문 PIN 0 · 새 비밀번호 0)
   · 저장 : 브라우저 localStorage 전용 (sonhae.admin.customers.v1 · sonhae.admin.codes.v1 · sonhae.paid.unlock.v1)
   · 외부 전송 0 · 실제 고객 개인정보 · 시트 ID/URL 하드코딩 0 */
(function(){
  "use strict";
  var PIN_SALT = "wangpro:umilynn:adm:v1:"; /* /umilynn/ 관리자 모드와 같은 소금·해시 */
  var PIN_SHA  = "7ccfec0d089b74a0f63b477745aea5f445a8f75c76c92fa1d3c3837bfe964aa4"; /* SHA-256(소금 + 관리자 PIN) — 평문 없음 */
  var ADM_SS   = "WANGPRO_SONHAE_ADMIN";
  var KEY_CUST = "sonhae.admin.customers.v1";
  var KEY_CODE = "sonhae.admin.codes.v1";
  var KEY_OPEN = "sonhae.paid.unlock.v1";
  var SEASON_END = "2027-08-14";
  var PRODUCTS = [
    { id: "p1",  label: "1차 입문 패스 9,900",   name: "1차 입문 패스",        days: 0, fixed: "2027-05-08" },
    { id: "p2",  label: "2차 실전 프리미엄 149,000", name: "2차 실전 프리미엄",     days: 0, fixed: SEASON_END },
    { id: "p12", label: "동차 올인원 159,000",     name: "1+2차 동차 올인원",     days: 0, fixed: SEASON_END }
  ];
  var on = false, fails = 0, lockUntil = 0;
  var custExpireTouched = false, codeExpireTouched = false;

  function productOf(id){
    for (var i = 0; i < PRODUCTS.length; i++) if (PRODUCTS[i].id === id) return PRODUCTS[i];
    return PRODUCTS[0];
  }

  var sha256hex = (function(){
    var K = [
      0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
      0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
      0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
      0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
      0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
      0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
      0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
      0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
    ];
    function rotr(x, n){ return ((x >>> n) | (x << (32 - n))) >>> 0; }
    return function(str){
      var bytes = [], i, c, c2, cp;
      str = String(str == null ? "" : str);
      for (i = 0; i < str.length; i++){
        c = str.charCodeAt(i);
        if (c < 0x80) bytes.push(c);
        else if (c < 0x800) bytes.push(0xC0 | (c >> 6), 0x80 | (c & 63));
        else if (c < 0xD800 || c >= 0xE000) bytes.push(0xE0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
        else {
          i++; c2 = str.charCodeAt(i);
          cp = 0x10000 + ((c & 0x3FF) << 10) + (c2 & 0x3FF);
          bytes.push(0xF0 | (cp >> 18), 0x80 | ((cp >> 12) & 63), 0x80 | ((cp >> 6) & 63), 0x80 | (cp & 63));
        }
      }
      var len = bytes.length, bitLen = len * 8;
      var hi = Math.floor(bitLen / 4294967296), lo = (bitLen % 4294967296) >>> 0;
      bytes.push(0x80);
      while (bytes.length % 64 !== 56) bytes.push(0);
      bytes.push((hi >>> 24) & 255, (hi >>> 16) & 255, (hi >>> 8) & 255, hi & 255);
      bytes.push((lo >>> 24) & 255, (lo >>> 16) & 255, (lo >>> 8) & 255, lo & 255);
      var H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
      var W = [], t, off, s0, s1, S0, S1, ch, mj, t1, t2, a, b, cc, d, e, f, g, h;
      for (off = 0; off < bytes.length; off += 64){
        for (t = 0; t < 16; t++){
          W[t] = ((bytes[off + t * 4] << 24) | (bytes[off + t * 4 + 1] << 16) |
                  (bytes[off + t * 4 + 2] << 8) | bytes[off + t * 4 + 3]) >>> 0;
        }
        for (t = 16; t < 64; t++){
          s0 = (rotr(W[t - 15], 7) ^ rotr(W[t - 15], 18) ^ (W[t - 15] >>> 3)) >>> 0;
          s1 = (rotr(W[t - 2], 17) ^ rotr(W[t - 2], 19) ^ (W[t - 2] >>> 10)) >>> 0;
          W[t] = (W[t - 16] + s0 + W[t - 7] + s1) >>> 0;
        }
        a = H[0]; b = H[1]; cc = H[2]; d = H[3]; e = H[4]; f = H[5]; g = H[6]; h = H[7];
        for (t = 0; t < 64; t++){
          S1 = (rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)) >>> 0;
          ch = ((e & f) ^ ((~e) & g)) >>> 0;
          t1 = (h + S1 + ch + K[t] + W[t]) >>> 0;
          S0 = (rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)) >>> 0;
          mj = ((a & b) ^ (a & cc) ^ (b & cc)) >>> 0;
          t2 = (S0 + mj) >>> 0;
          h = g; g = f; f = e; e = (d + t1) >>> 0; d = cc; cc = b; b = a; a = (t1 + t2) >>> 0;
        }
        H[0] = (H[0] + a) >>> 0; H[1] = (H[1] + b) >>> 0; H[2] = (H[2] + cc) >>> 0; H[3] = (H[3] + d) >>> 0;
        H[4] = (H[4] + e) >>> 0; H[5] = (H[5] + f) >>> 0; H[6] = (H[6] + g) >>> 0; H[7] = (H[7] + h) >>> 0;
      }
      var out = "";
      for (i = 0; i < 8; i++) out += ("00000000" + H[i].toString(16)).slice(-8);
      return out;
    };
  })();

  /* ---------- 공통 유틸 ---------- */
  function $(id){ return document.getElementById(id); }
  function pad2(n){ return (n < 10 ? "0" : "") + n; }
  function kstToday(){
    var d = new Date(Date.now() + 9 * 3600 * 1000);
    return d.getUTCFullYear() + "-" + pad2(d.getUTCMonth() + 1) + "-" + pad2(d.getUTCDate());
  }
  function addDaysYmd(ymd, n){
    var p = String(ymd || "").split("-");
    if (p.length !== 3 || isNaN(+p[0])) return "";
    var d = new Date(Date.UTC(+p[0], (+p[1]) - 1, +p[2]) + n * 86400000);
    return d.getUTCFullYear() + "-" + pad2(d.getUTCMonth() + 1) + "-" + pad2(d.getUTCDate());
  }
  function daysLeft(ymd){
    var p = String(ymd || "").split("-");
    if (p.length !== 3 || isNaN(+p[0])) return null;
    var t = Date.UTC(+p[0], (+p[1]) - 1, +p[2]);
    var d = new Date(Date.now() + 9 * 3600 * 1000);
    var today = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
    return Math.round((t - today) / 86400000);
  }
  function readJSON(key, def){
    try { var o = JSON.parse(localStorage.getItem(key) || "null"); if (o && typeof o === "object") return o; } catch (e){}
    return def;
  }
  function writeJSON(key, o){
    o.v = 1; o.updated = new Date().toISOString();
    try { localStorage.setItem(key, JSON.stringify(o)); } catch (e){}
  }
  function readList(key){
    var o = readJSON(key, null);
    return (o && Array.isArray(o.items)) ? o : { v: 1, items: [] };
  }
  function el(tag, cls, text){
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  var adToastTimer = null;
  function toast(msg, ms){
    var t = $("sonhaeToast");
    if (!t) return;
    t.textContent = msg; t.hidden = false;
    if (adToastTimer) clearTimeout(adToastTimer);
    adToastTimer = setTimeout(function(){ t.hidden = true; }, ms || 2800);
  }
  function fallbackCopy(text, done){
    try {
      var ta = document.createElement("textarea");
      ta.value = text; ta.setAttribute("readonly", "");
      ta.style.position = "fixed"; ta.style.top = "-1000px"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      var ok = document.execCommand("copy");
      document.body.removeChild(ta); done(!!ok);
    } catch (e){ done(false); }
  }
  function copyText(text, done){
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === "function"){
        navigator.clipboard.writeText(text).then(function(){ done(true); }, function(){ fallbackCopy(text, done); });
        return;
      }
    } catch (e){}
    fallbackCopy(text, done);
  }

  /* ---------- 🔓 유료 콘텐츠 열림 상태 (sonhae.paid.unlock.v1) ---------- */
  function readOpen(){
    var o = readJSON(KEY_OPEN, null);
    return (o && o.on) ? o : null;
  }
  function activeOpen(){
    var o = readOpen();
    if (!o) return null;
    if (o.until){ var dl = daysLeft(o.until); if (dl != null && dl < 0){ try { localStorage.removeItem(KEY_OPEN); } catch (e){} return null; } }
    return o;
  }
  function setOpen(o){ writeJSON(KEY_OPEN, o); }
  function clearOpen(){ try { localStorage.removeItem(KEY_OPEN); } catch (e){} }

  /* ---------- 상태 계산 ---------- */
  function statusOf(expire){
    var dl = daysLeft(expire);
    if (dl == null) return { key: "ok", label: "이용중", dl: null };
    if (dl < 0) return { key: "bad", label: "만료", dl: dl };
    if (dl <= 7) return { key: "warn", label: "만료임박", dl: dl };
    return { key: "ok", label: "이용중", dl: dl };
  }

  /* ---------- 고객 측 · 관리자 미리보기 공용 렌더 ---------- */
  function renderPaidUI(){
    var u = activeOpen();
    var bar = $("paidOpenBar"), box = $("paidUnlockedBox"), txt = $("paidOpenTxt"), until = $("paidUnlockUntil");
    if (u){
      if (bar) bar.hidden = false;
      if (box) box.hidden = false;
      var suffix = u.source === "admin" ? " · 관리자 미리보기" : "";
      if (txt) txt.textContent = "✅ 유료 콘텐츠 열림 · 만료 " + u.until + suffix;
      if (until) until.textContent = "만료 " + u.until + suffix;
    } else {
      if (bar) bar.hidden = true;
      if (box) box.hidden = true;
    }
    var sw = $("sonhaeAdmPreview"), swTxt = $("sonhaeAdmPreviewTxt");
    if (sw){
      sw.classList.toggle("on", !!u);
      sw.setAttribute("aria-checked", u ? "true" : "false");
    }
    if (swTxt) swTxt.textContent = u ? "열림" : "잠금";
  }

  /* ---------- ① 고객·구독 관리 ---------- */
  function renderCust(){
    var st = readList(KEY_CUST);
    var items = st.items.slice().sort(function(a, b){
      return String(a.expire || "9999-99-99").localeCompare(String(b.expire || "9999-99-99")) ||
             String(b.createdAt || "").localeCompare(String(a.createdAt || ""));
    });
    var total = items.length, active = 0, soon = 0, i;
    for (i = 0; i < items.length; i++){
      var s0 = statusOf(items[i].expire);
      if (s0.key !== "bad") active++;
      if (s0.key === "warn") soon++;
    }
    var sum = $("sonhaeCustSum");
    if (sum) sum.textContent = "전체 " + total + "명 · 이용중 " + active + "명 · 만료임박(7일내) " + soon + "명";
    var list = $("sonhaeCustList");
    if (!list) return;
    while (list.firstChild) list.removeChild(list.firstChild);
    if (!items.length){
      list.appendChild(el("p", "adm-empty", "등록된 고객이 없습니다. 위 [➕ 고객 등록]으로 첫 고객을 추가하세요. (입금 확인 후 이름 · 상품 · 만료일만 적으면 됩니다)"));
      return;
    }
    for (i = 0; i < items.length; i++){
      var c = items[i], s = statusOf(c.expire);
      var row = el("div", "adm-row" + (s.key === "bad" ? " exp" : ""));
      var main = el("div", "adm-rowmain");
      var top = el("div", "adm-rowtop");
      top.appendChild(el("b", "adm-name", c.name || "(이름 없음)"));
      top.appendChild(el("span", "adm-badge " + s.key, s.label));
      if (c.productLabel) top.appendChild(el("span", "adm-prod", c.productLabel));
      main.appendChild(top);
      var meta = [];
      if (c.contact) meta.push("연락처 " + c.contact);
      if (c.paid) meta.push("입금 " + c.paid);
      if (c.expire) meta.push("만료 " + c.expire + (s.dl == null ? "" : (s.dl >= 0 ? " (D-" + s.dl + ")" : " (" + Math.abs(s.dl) + "일 경과)")));
      main.appendChild(el("div", "adm-meta", meta.join(" · ") || "—"));
      if (c.memo) main.appendChild(el("div", "adm-memo", "메모 · " + c.memo));
      row.appendChild(main);
      var btns = el("div", "adm-rowbtns");
      var b1 = el("button", "uadm-btn sm gold", "🔓 코드 발급");
      b1.type = "button"; b1.setAttribute("data-cust-code", c.id);
      var b2 = el("button", "uadm-btn sm danger", "🗑 삭제");
      b2.type = "button"; b2.setAttribute("data-cust-del", c.id);
      btns.appendChild(b1); btns.appendChild(b2);
      row.appendChild(btns);
      list.appendChild(row);
    }
  }

  /* ---------- ② 수강 코드 목록 ---------- */
  function renderCodes(){
    var st = readList(KEY_CODE);
    var list = $("sonhaeCodeList");
    if (!list) return;
    while (list.firstChild) list.removeChild(list.firstChild);
    if (!st.items.length){
      list.appendChild(el("p", "adm-empty", "발급한 수강 코드가 없습니다. 위 [🎲 코드 발급]으로 코드를 만들면 여기에 표시됩니다."));
      return;
    }
    for (var i = st.items.length - 1; i >= 0; i--){
      var cd = st.items[i];
      var dl = daysLeft(cd.expire);
      var expired = dl != null && dl < 0;
      var bcls = expired ? "bad" : (dl != null && dl <= 7 ? "warn" : "ok");
      var blbl = expired ? "만료" : (dl != null && dl <= 7 ? "만료임박" : "사용 가능");
      var row = el("div", "adm-row" + (expired ? " exp" : ""));
      var main = el("div", "adm-rowmain");
      var top = el("div", "adm-rowtop");
      top.appendChild(el("span", "adm-code", cd.code));
      top.appendChild(el("span", "adm-badge " + bcls, blbl));
      if (cd.productLabel) top.appendChild(el("span", "adm-prod", cd.productLabel));
      main.appendChild(top);
      main.appendChild(el("div", "adm-meta", "만료 " + cd.expire + " · 발급 " + String(cd.createdAt || "").slice(0, 10) + (cd.holder ? " · 대상 " + cd.holder : "")));
      row.appendChild(main);
      var btns = el("div", "adm-rowbtns");
      var b1 = el("button", "uadm-btn sm dark", "📋 고객 안내 문자 복사");
      b1.type = "button"; b1.setAttribute("data-code-copy", cd.code);
      var b2 = el("button", "uadm-btn sm danger", "🗑 폐기");
      b2.type = "button"; b2.setAttribute("data-code-del", cd.code);
      btns.appendChild(b1); btns.appendChild(b2);
      row.appendChild(btns);
      list.appendChild(row);
    }
  }

  function guideText(cd){
    var lines = [];
    lines.push("[손해평가사 합격 캠퍼스] 유료 콘텐츠 수강 코드 안내");
    lines.push("");
    lines.push("· 수강 코드 : " + cd.code);
    if (cd.productLabel) lines.push("· 상품 : " + cd.productLabel);
    lines.push("· 이용 만료일 : " + cd.expire + "까지");
    lines.push("");
    lines.push("사용 방법");
    lines.push("1) https://wangpro.kr/sonhae/#paidPlans 접속");
    lines.push("2) '🔓 이미 결제하셨나요? 수강 코드 입력' 칸에 위 코드 입력");
    lines.push("3) 이 브라우저에서 유료 콘텐츠가 열립니다");
    lines.push("");
    lines.push("※ 코드는 본인만 사용해 주세요. 문의는 안내드린 채널로 답장 주세요.");
    return lines.join("\n");
  }

  /* ---------- 코드 발급 ---------- */
  var ALPHA = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  function randChars(n){
    var out = "", arr = new Uint32Array(n), i;
    try { window.crypto.getRandomValues(arr); } catch (e){ for (i = 0; i < n; i++) arr[i] = Math.floor(Math.random() * 4294967296); }
    for (i = 0; i < n; i++) out += ALPHA.charAt(arr[i] % ALPHA.length);
    return out;
  }
  function uniqueCode(st){
    for (var t = 0; t < 20; t++){
      var c = "SP-" + randChars(4) + "-" + randChars(4), dup = false;
      for (var i = 0; i < st.items.length; i++) if (st.items[i].code === c) dup = true;
      if (!dup) return c;
    }
    return "SP-" + randChars(4) + "-" + randChars(4);
  }
  function issueCode(productId, expire, holder){
    var st = readList(KEY_CODE);
    var p = productOf(productId);
    var ex = expire || (p.fixed ? p.fixed : addDaysYmd(kstToday(), p.days || 30));
    var cd = { code: uniqueCode(st), productId: p.id, productLabel: p.label, expire: ex, holder: holder || "", createdAt: new Date().toISOString() };
    st.items.push(cd);
    writeJSON(KEY_CODE, st);
    renderCodes();
    return cd;
  }

  /* ---------- 폼 기본값 ---------- */
  function syncCustExpire(force){
    var ex = $("sonhaeCustExpire");
    if (!ex) return;
    if (!force && custExpireTouched) return;
    var paid = ($("sonhaeCustPaid") && $("sonhaeCustPaid").value) || kstToday();
    var p = productOf($("sonhaeCustProduct") ? $("sonhaeCustProduct").value : "p1");
    ex.value = p.fixed ? p.fixed : addDaysYmd(paid, p.days || 30);
  }
  function syncCodeExpire(force){
    var ex = $("sonhaeCodeExpire");
    if (!ex) return;
    if (!force && codeExpireTouched) return;
    var p = productOf($("sonhaeCodeProduct") ? $("sonhaeCodeProduct").value : "p1");
    ex.value = p.fixed ? p.fixed : addDaysYmd(kstToday(), p.days || 30);
  }
  function ensureDefaults(){
    var pd = $("sonhaeCustPaid");
    if (pd && !pd.value) pd.value = kstToday();
    var ce = $("sonhaeCustExpire");
    if (ce && !ce.value) syncCustExpire(true);
    var ke = $("sonhaeCodeExpire");
    if (ke && !ke.value) syncCodeExpire(true);
  }

  /* ---------- ① 동작 ---------- */
  function addCustomer(){
    var nameEl = $("sonhaeCustName"), msg = $("sonhaeCustAddMsg");
    if (!nameEl || !msg) return;
    var name = String(nameEl.value || "").trim();
    if (!name){ msg.className = "uadm-msg err"; msg.textContent = "이름은 필수입니다."; try { nameEl.focus(); } catch (e){} return; }
    var paid = ($("sonhaeCustPaid").value || kstToday());
    var p = productOf($("sonhaeCustProduct").value);
    var expire = $("sonhaeCustExpire").value || (p.fixed ? p.fixed : addDaysYmd(paid, p.days || 30));
    var st = readList(KEY_CUST);
    st.items.push({
      id: "c" + Date.now().toString(36) + Math.floor(Math.random() * 46656).toString(36),
      name: name,
      contact: String($("sonhaeCustContact").value || "").trim(),
      productId: p.id, productLabel: p.label,
      paid: paid, expire: expire,
      memo: String($("sonhaeCustMemo").value || "").trim(),
      createdAt: new Date().toISOString()
    });
    writeJSON(KEY_CUST, st);
    nameEl.value = ""; $("sonhaeCustContact").value = ""; $("sonhaeCustMemo").value = "";
    custExpireTouched = false; syncCustExpire(true);
    msg.className = "uadm-msg";
    msg.textContent = "✅ " + name + " 님(" + p.label + " · 만료 " + expire + ") 등록 완료";
    renderCust();
    toast("👥 고객 등록 완료 · " + name + " (" + p.label + ")");
  }
  function tsvCell(v){ return String(v == null ? "" : v).replace(/[\t\r\n]+/g, " ").trim(); }
  function custTsv(){
    var st = readList(KEY_CUST), msg = $("sonhaeCustMsg");
    if (!st.items.length){
      if (msg){ msg.className = "adm-msg err"; msg.textContent = "복사할 고객이 없습니다."; }
      return;
    }
    var rows = [["이름","연락처","상품","입금 확인일","만료일","상태","메모"].join("\t")];
    for (var i = 0; i < st.items.length; i++){
      var c = st.items[i], s = statusOf(c.expire);
      rows.push([tsvCell(c.name), tsvCell(c.contact), tsvCell(c.productLabel), tsvCell(c.paid), tsvCell(c.expire), s.label, tsvCell(c.memo)].join("\t"));
    }
    copyText(rows.join("\n"), function(ok){
      if (msg){ msg.className = "adm-msg" + (ok ? "" : " err"); msg.textContent = ok ? "📋 TSV 복사 완료 — " + st.items.length + "명 (구글 시트 A1에 붙여넣기)" : "⚠️ 복사가 막혔습니다 — 다시 눌러 주세요"; }
      toast(ok ? "📋 고객 " + st.items.length + "명 TSV 복사 완료 — 시트에 붙여넣기" : "⚠️ 복사 실패", 3200);
    });
  }
  function delCustomer(id){
    var st = readList(KEY_CUST), c = null;
    for (var i = 0; i < st.items.length; i++) if (st.items[i].id === id) c = st.items[i];
    if (!c) return;
    if (!confirm("\u2018" + (c.name || "고객") + "\u2019 님을 고객 목록에서 삭제할까요? (이 브라우저 기록에서만 지워집니다)")) return;
    st.items = st.items.filter(function(x){ return x.id !== id; });
    writeJSON(KEY_CUST, st);
    renderCust();
    var m = $("sonhaeCustMsg");
    if (m){ m.className = "adm-msg"; m.textContent = "🗑 " + (c.name || "고객") + " 님 삭제 완료"; }
  }
  function issueForCustomer(id){
    var st = readList(KEY_CUST), c = null;
    for (var i = 0; i < st.items.length; i++) if (st.items[i].id === id) c = st.items[i];
    if (!c) return;
    var cd = issueCode(c.productId, c.expire, c.name);
    var msg = $("sonhaeCustMsg");
    if (msg){ msg.className = "adm-msg"; msg.textContent = "🔓 " + c.name + " 님 수강 코드 발급: " + cd.code + " — ② 목록에서 [📋 고객 안내 문자 복사]"; }
    var cm = $("sonhaeCodeMsg");
    if (cm){ cm.className = "uadm-msg"; cm.textContent = "✅ " + c.name + " 님 코드 발급: " + cd.code + " (" + cd.productLabel + " · 만료 " + cd.expire + ")"; }
    var list = $("sonhaeCodeList");
    try { if (list && list.firstChild && list.firstChild.scrollIntoView) list.firstChild.scrollIntoView({ block: "nearest" }); } catch (e){}
    toast("🔓 " + c.name + " 님 코드 발급 · " + cd.code, 3200);
  }

  /* ---------- ② 동작 ---------- */
  function genCode(){
    var cd = issueCode($("sonhaeCodeProduct").value, $("sonhaeCodeExpire").value || "");
    var m = $("sonhaeCodeMsg");
    if (m){ m.className = "uadm-msg"; m.textContent = "✅ 수강 코드 발급: " + cd.code + " (" + cd.productLabel + " · 만료 " + cd.expire + ") — 아래 목록에서 [📋 고객 안내 문자 복사]"; }
    toast("🎲 수강 코드 발급 · " + cd.code, 3200);
  }
  function copyGuide(code){
    var st = readList(KEY_CODE), cd = null;
    for (var i = 0; i < st.items.length; i++) if (st.items[i].code === code) cd = st.items[i];
    if (!cd) return;
    copyText(guideText(cd), function(ok){
      var m = $("sonhaeCodeMsg");
      if (m){ m.className = "uadm-msg" + (ok ? "" : " err"); m.textContent = ok ? "📋 고객 안내 문자 복사 완료 (" + code + ") — 문자·카톡에 붙여넣기" : "⚠️ 복사가 막혔습니다 — 다시 눌러 주세요"; }
      toast(ok ? "📋 고객 안내 문자 복사 완료 · " + code : "⚠️ 복사 실패", 3200);
    });
  }
  function delCode(code){
    var st = readList(KEY_CODE);
    if (!confirm("수강 코드 " + code + " 를 폐기할까요? (이 기기에서 더 이상 열 수 없습니다)")) return;
    st.items = st.items.filter(function(x){ return x.code !== code; });
    writeJSON(KEY_CODE, st);
    renderCodes();
    var m = $("sonhaeCodeMsg");
    if (m){ m.className = "uadm-msg"; m.textContent = "🗑 " + code + " 폐기 완료"; }
    var u = readOpen();
    if (u && u.code === code){ clearOpen(); renderPaidUI(); }
  }
  function togglePreview(){
    var u = activeOpen(), msg = $("sonhaeAdmPreviewMsg");
    if (u){
      clearOpen(); renderPaidUI();
      if (msg){ msg.className = "adm-msg"; msg.textContent = "🔒 이 브라우저에서 유료 콘텐츠를 잠갔습니다."; }
      toast("🔒 유료 콘텐츠 잠금 (이 브라우저)");
    } else {
      setOpen({ on: true, until: SEASON_END, code: "ADMIN-PREVIEW", productId: "p12", productLabel: "관리자 미리보기", source: "admin" });
      renderPaidUI();
      if (msg){ msg.className = "adm-msg"; msg.textContent = "🔓 이 브라우저에서 유료 콘텐츠를 열었습니다 · 만료 " + SEASON_END + " (관리자 미리보기)"; }
      toast("🔓 유료 콘텐츠 열림 · 관리자 미리보기");
    }
  }

  /* ---------- 고객 측 수강 코드 검증 ---------- */
  function normCode(v){
    var s = String(v == null ? "" : v).toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (s.indexOf("SP") === 0) s = s.slice(2);
    else if (s.indexOf("CP") === 0) s = s.slice(2); /* CP-XXXX-XXXX 형식도 같은 코드로 인정 */
    if (s.length !== 8) return "";
    return "SP-" + s.slice(0, 4) + "-" + s.slice(4);
  }
  function applyCode(){
    var inp = $("paidCodeInput"), msg = $("paidCodeMsg");
    var c = normCode(inp ? inp.value : "");
    if (!c){
      if (msg){ msg.className = "plk-msg err"; msg.textContent = "코드 형식이 맞지 않습니다. 예: SP-AB12-CD34 (CP-AB12-CD34 형식도 인정)"; }
      return;
    }
    var st = readList(KEY_CODE), cd = null;
    for (var i = 0; i < st.items.length; i++) if (st.items[i].code === c) cd = st.items[i];
    if (!cd){
      if (msg){ msg.className = "plk-msg err"; msg.textContent = "이 브라우저에서 발급된 수강 코드와 일치하지 않습니다. 코드를 다시 확인해 주세요."; }
      return;
    }
    var dl = daysLeft(cd.expire);
    if (dl != null && dl < 0){
      if (msg){ msg.className = "plk-msg err"; msg.textContent = "만료된 수강 코드입니다 (만료일 " + cd.expire + ")."; }
      return;
    }
    setOpen({ on: true, until: cd.expire, code: cd.code, productId: cd.productId, productLabel: cd.productLabel, source: "code" });
    renderPaidUI();
    if (msg){ msg.className = "plk-msg"; msg.textContent = "✅ 유료 콘텐츠가 열렸습니다 · 만료 " + cd.expire + " — 위쪽 [유료 콘텐츠 열림] 안내를 확인하세요."; }
    if (inp) inp.value = "";
    toast("🔓 유료 콘텐츠 열림 · 만료 " + cd.expire, 3200);
  }
  function lockThisDevice(){
    clearOpen(); renderPaidUI();
    var msg = $("paidCodeMsg");
    if (msg){ msg.className = "plk-msg"; msg.textContent = "🔒 이 기기에서 유료 콘텐츠를 다시 잠갔습니다."; }
    toast("🔒 유료 콘텐츠 잠금 (이 기기)");
  }

  /* ---------- 관리자 모달 · PIN ---------- */
  function openPanel(){
    var ov = $("sonhaeAdmOv");
    if (!ov) return;
    ov.hidden = false;
    document.body.style.overflow = "hidden";
    ensureDefaults();
    renderCust();
    renderCodes();
    renderPaidUI();
  }
  function closePanel(){
    var ov = $("sonhaeAdmOv");
    if (ov) ov.hidden = true;
    if (!on && $("sonhaeAdmPinOv") && $("sonhaeAdmPinOv").hidden) document.body.style.overflow = "";
  }
  function openPin(){
    if (on){ openPanel(); return; }
    var ov = $("sonhaeAdmPinOv");
    if (!ov) return;
    ov.hidden = false;
    $("sonhaePinErr").textContent = "";
    $("sonhaePinInput").value = "";
    document.body.style.overflow = "hidden";
    setTimeout(function(){ try { $("sonhaePinInput").focus(); } catch (e){} }, 30);
  }
  function closePin(){
    var ov = $("sonhaeAdmPinOv");
    if (ov) ov.hidden = true;
    if (!on) document.body.style.overflow = "";
  }
  function tryPin(){
    var now = Date.now(), err = $("sonhaePinErr");
    if (now < lockUntil){
      err.textContent = "잠금 중입니다. " + Math.ceil((lockUntil - now) / 1000) + "초 뒤에 다시 시도해 주세요.";
      return;
    }
    var v = String($("sonhaePinInput").value || "").replace(/\D/g, "");
    if (v.length === 6 && sha256hex(PIN_SALT + v) === PIN_SHA){
      fails = 0;
      try { sessionStorage.setItem(ADM_SS, "1"); } catch (e){}
      closePin();
      unlock(true);
      return;
    }
    fails++;
    if (fails >= 5){
      lockUntil = now + 60000; fails = 0;
      err.textContent = "5회 틀렸습니다. 1분 동안 잠깁니다.";
    } else {
      err.textContent = "관리자 PIN이 맞지 않습니다. (" + fails + "회)";
    }
    $("sonhaePinInput").value = "";
    try { $("sonhaePinInput").focus(); } catch (e){}
  }
  function unlock(openNow){
    on = true;
    if ($("sonhaeAdmBtn")) $("sonhaeAdmBtn").classList.add("on");
    if (openNow) openPanel();
  }
  function lock(){
    on = false;
    try { sessionStorage.removeItem(ADM_SS); } catch (e){}
    if ($("sonhaeAdmBtn")) $("sonhaeAdmBtn").classList.remove("on");
    closePanel();
    document.body.style.overflow = "";
  }

  function initAdm(){
    renderPaidUI();
    renderCust();
    renderCodes();

    if ($("sonhaeAdmBtn")) $("sonhaeAdmBtn").addEventListener("click", openPin);
    if ($("sonhaeAdmClose")) $("sonhaeAdmClose").addEventListener("click", closePanel);
    if ($("sonhaeAdmLock")) $("sonhaeAdmLock").addEventListener("click", lock);
    if ($("sonhaePinX")) $("sonhaePinX").addEventListener("click", closePin);
    if ($("sonhaePinCancel")) $("sonhaePinCancel").addEventListener("click", closePin);
    if ($("sonhaePinOk")) $("sonhaePinOk").addEventListener("click", tryPin);
    if ($("sonhaePinInput")) $("sonhaePinInput").addEventListener("keydown", function(e){ if (e.key === "Enter"){ e.preventDefault(); tryPin(); } });
    if ($("sonhaeAdmPinOv")) $("sonhaeAdmPinOv").addEventListener("click", function(e){ if (e.target === $("sonhaeAdmPinOv")) closePin(); });
    if ($("sonhaeAdmOv")) $("sonhaeAdmOv").addEventListener("click", function(e){ if (e.target === $("sonhaeAdmOv")) closePanel(); });

    /* 2026-12-27 — 푸터 저작권 문구(© 2026 wangpro.kr/sonhae …) 5회 연속 탭(2.5초 이내) → 관리자 PIN 모달 (화면 노출 버튼 0) */
    var copyTaps = [], COPY_TAP_NEED = 5, COPY_TAP_MS = 2500;
    document.addEventListener("click", function(e){
      var tc = e.target && e.target.closest ? e.target.closest(".footer-copy") : null;
      if (!tc) return;
      var nowT = Date.now();
      copyTaps.push(nowT);
      copyTaps = copyTaps.filter(function(x){ return nowT - x <= COPY_TAP_MS; });
      if (copyTaps.length >= COPY_TAP_NEED){ copyTaps = []; openPin(); }
    });
    document.addEventListener("keydown", function(e){
      if (e.key !== "Escape") return;
      if ($("sonhaeAdmPinOv") && !$("sonhaeAdmPinOv").hidden) closePin();
      else if ($("sonhaeAdmOv") && !$("sonhaeAdmOv").hidden) closePanel();
    });

    /* ① 고객·구독 관리 */
    if ($("sonhaeCustAdd")) $("sonhaeCustAdd").addEventListener("click", addCustomer);
    if ($("sonhaeCustTsv")) $("sonhaeCustTsv").addEventListener("click", custTsv);
    if ($("sonhaeCustProduct")) $("sonhaeCustProduct").addEventListener("change", function(){ custExpireTouched = false; syncCustExpire(true); });
    if ($("sonhaeCustPaid")) $("sonhaeCustPaid").addEventListener("change", function(){ syncCustExpire(false); });
    if ($("sonhaeCustExpire")) $("sonhaeCustExpire").addEventListener("change", function(){ custExpireTouched = true; });
    if ($("sonhaeCustList")) $("sonhaeCustList").addEventListener("click", function(e){
      var t = e.target && e.target.closest ? e.target : null;
      if (!t) return;
      var bDel = t.closest("[data-cust-del]"), bCode = t.closest("[data-cust-code]");
      if (bDel) delCustomer(bDel.getAttribute("data-cust-del"));
      else if (bCode) issueForCustomer(bCode.getAttribute("data-cust-code"));
    });

    /* ② 유료 콘텐츠 열기 */
    if ($("sonhaeAdmPreview")) $("sonhaeAdmPreview").addEventListener("click", togglePreview);
    if ($("sonhaeCodeGen")) $("sonhaeCodeGen").addEventListener("click", genCode);
    if ($("sonhaeCodeProduct")) $("sonhaeCodeProduct").addEventListener("change", function(){ codeExpireTouched = false; syncCodeExpire(true); });
    if ($("sonhaeCodeExpire")) $("sonhaeCodeExpire").addEventListener("change", function(){ codeExpireTouched = true; });
    if ($("sonhaeCodeList")) $("sonhaeCodeList").addEventListener("click", function(e){
      var t = e.target && e.target.closest ? e.target : null;
      if (!t) return;
      var bDel = t.closest("[data-code-del]"), bCopy = t.closest("[data-code-copy]");
      if (bDel) delCode(bDel.getAttribute("data-code-del"));
      else if (bCopy) copyGuide(bCopy.getAttribute("data-code-copy"));
    });

    /* 고객 측 수강 코드 */
    if ($("paidCodeApply")) $("paidCodeApply").addEventListener("click", applyCode);
    if ($("paidCodeInput")) $("paidCodeInput").addEventListener("keydown", function(e){ if (e.key === "Enter"){ e.preventDefault(); applyCode(); } });
    if ($("paidCodeLock")) $("paidCodeLock").addEventListener("click", lockThisDevice);

    var ses = false;
    try { ses = sessionStorage.getItem(ADM_SS) === "1"; } catch (e){}
    if (ses) unlock(false);

    window.SONHAE_ADMIN = { keyCust: KEY_CUST, keyCode: KEY_CODE, keyOpen: KEY_OPEN, normCode: normCode, statusOf: statusOf, kstToday: kstToday };
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initAdm);
  else initAdm();
})();

/* ══════════ 📋 환불·청약철회 규정 (2026-12-28) — 결제 전 안내 링크 → 푸터 접이식 열고 이동 ══════════ */
(function(){
  function openRefund(e){
    var a = e.target && e.target.closest ? e.target.closest('a[href="#refundPolicy"]') : null;
    if (!a) return;
    var d = document.getElementById('refundPolicy');
    if (!d) return;
    e.preventDefault();
    if (d.tagName === 'DETAILS') d.open = true;
    try { d.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (err) { d.scrollIntoView(); }
  }
  document.addEventListener('click', openRefund);
})();
