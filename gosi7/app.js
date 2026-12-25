/* ============================================================
   7급 행정직 · 국회 8급 통합 무료 독학 앱 (/gosi7/) — app.js
   · 모든 기록은 localStorage 전용 (서버 전송 0)
   · 광고·결제·후원·회원가입 없음
   ============================================================ */
(() => {
  'use strict';

  const STORAGE_KEY = 'gosi7.state.v1';
  const DAY = 86400000;
  const TIMER_DUR = { focus: 50 * 60, break: 10 * 60 };
  const RING_R = 96;
  const RING_C = 2 * Math.PI * RING_R;
  const DOW = ['일', '월', '화', '수', '목', '금', '토'];
  const CARE_IDS = ['water', 'meal', 'stretch', 'sleep'];
  const TAB_NAMES = ['home', 'subjects', 'notes', 'info'];

  /* 일일 응원 한마디 — 부담·비교 없이 (28종 로테이션) */
  const DAILY_MSGS = [
    '혼자 버티는 시간이 헛되지 않아요.',
    '느린 속도도 방향이 맞으면 괜찮아요.',
    '다른 사람의 진도는 오늘의 내 숙제가 아니에요.',
    '고시원 방 안에서도 당신은 꽤 멀리 왔어요.',
    '안 외워지는 날은 쉬어가는 날이에요. 포기하는 날이 아니고요.',
    '오늘 한 끼는 꼭 챙겨 먹기로 해요. 시험은 몸이 버텨줘야 봐요.',
    '한 챕터가 안 잡히면 그 챕터만 다시 와도 돼요.',
    '지금 이 시간, 어딘가에서도 누군가 같은 불빛 아래 공부하고 있어요.',
    '틀린 문제는 약점이 아니라 내일의 점수예요.',
    '합격은 특별한 하루가 아니라 평범한 오늘들의 합이에요.',
    '잘 안 풀리는 문제는 일단 표시해 두고 넘어가도 괜찮아요.',
    '어제의 나와만 비교해요. 그거면 충분해요.',
    '집중이 안 되는 날은 10분만 앉아 있어도 성공이에요.',
    '물 한 잔, 스트레칭 한 번. 몸을 먼저 챙겨주세요.',
    '외우지 못한 밤이 쌓여서 어느 날 이해가 되는 순간이 와요.',
    '지금 불안한 건, 그만큼 간절하게 원하고 있다는 뜻이에요.',
    '하루 몫만 해요. 내일 몫은 내일의 나에게 맡겨요.',
    '책상 앞에 앉은 것만으로 오늘은 이미 시작된 거예요.',
    '모르는 게 많은 건 정상이에요. 시험 전까지 알면 되니까요.',
    '잘 쉬는 것도 공부의 일부예요. 오늘은 푹 자고 싶은 마음으로.',
    '기출 한 문제를 오래 들여다보는 게 열 문제 훑기보다 남아요.',
    '아무것도 안 한 것 같은 날이 있어요. 그래도 앉아 있던 시간은 남아요.',
    '이 앱은 당신을 아끼는 사람이 조용히 만들어 둔 작은 응원이에요.',
    '결과가 아니라 오늘 버틴 시간을 스스로 칭찬해 주세요.',
    '집중이 잘 되는 날은 욕심내지 말고 한 문제만 더.',
    '숨이 깊어지는 순간, 다시 시작하면 돼요.',
    '당신의 속도로, 당신의 10월까지.',
    '오늘도 여기까지 온 것, 정말 수고했어요.'
  ];

  /* 과목 카탈로그 — 공개된 시험 과목 범위의 단원 이름만 자체 정리 (교재·해설 복제 0) */
  const SUBJECTS = [
    {
      id: 'psat-korean', name: 'PSAT 언어논리', group: 'psat', tag: 'PSAT 기본', tagCls: '',
      desc: '국가직 1차 · 지방직 국어 대체 · 국회 8급 1차',
      units: [
        '글의 주제·요지·제목 파악',
        '문단 구조와 전개 방식',
        '논증의 전제·결론·숨은 전제',
        '논리적 오류와 반박·비판',
        '명제·조건문 논리',
        '배열·규칙·언어 추론',
        '어휘·한자·개념 관계',
        '지문 유형별 독해(인문·사회·과학·기술)'
      ]
    },
    {
      id: 'psat-data', name: 'PSAT 자료해석', group: 'psat', tag: 'PSAT 기본', tagCls: '',
      desc: '국가직 1차 · 지방직 국어 대체 · 국회 8급 1차',
      units: [
        '분수·비율·백분율 비교',
        '증가율·감소율·평균 계산',
        '표·그래프·도표 읽기',
        '통계 자료 해석(지수·분포)',
        '계산 테크닉(어림·대소 비교)',
        '경우의 수·확률 기초',
        '다중 조건·복합 자료',
        '시간 배분과 문항 선택'
      ]
    },
    {
      id: 'psat-sit', name: 'PSAT 상황판단', group: 'psat', tag: 'PSAT 기본', tagCls: '',
      desc: '국가직 1차 · 지방직 국어 대체 · 국회 8급 1차',
      units: [
        '법령·규정 적용(조문 읽기)',
        '조건·규칙 추론(퍼즐형)',
        '이해관계와 협상(게임 이론 기초)',
        '도덕·윤리적 판단',
        '사회·경제 상황의 수치 판단',
        '일정·작업 순서(스케줄링)',
        '우선순위·의사결정',
        '지문형 상황판단'
      ]
    },
    {
      id: 'constitution', name: '헌법', group: 'common', tag: '2차 공통', tagCls: '',
      desc: '국가직·지방직 2차 · 국회 8급 2차',
      units: [
        '헌법의 개념·수호·개정',
        '기본권 총론(주체·제한·보호)',
        '기본권 각론 — 평등·자유권',
        '기본권 각론 — 참정·생존·청구권',
        '국회(구성·권한·의사절차)',
        '대통령과 행정부',
        '법원과 헌법재판소',
        '지방자치와 경제·재정 헌법'
      ]
    },
    {
      id: 'adminlaw', name: '행정법', group: 'common', tag: '2차 공통', tagCls: '',
      desc: '국가직·지방직 2차 · 국회 8급 2차',
      units: [
        '법치행정과 행정법의 법원',
        '행정행위의 개념·종류·효력',
        '행정행위의 하자(무효·취소)',
        '행정입법(법규명령·행정규칙)',
        '행정절차·정보공개',
        '행정의 실효성 확보(강제·벌)',
        '행정구제(손해배상·손실보상·행정심판·소송)',
        '공무원법과 개별행정법(경찰·토지·환경 등)'
      ]
    },
    {
      id: 'admin', name: '행정학', group: 'common', tag: '2차 공통', tagCls: '',
      desc: '국가직·지방직 2차 · 국회 8급 2차',
      units: [
        '행정학의 기초와 이론(발전과정·접근법)',
        '정책학(정책과정·집행·평가)',
        '조직론 — 구조·동기·리더십',
        '인사행정론(공무원 제도·교육훈련)',
        '재무행정론(예산·회계)',
        '공공관리와 행정개혁(NPM·거버넌스)',
        '정보화·전자정부·행정윤리',
        '지방행정과 정부 간 관계'
      ]
    },
    {
      id: 'econ', name: '경제학', group: 'national', tag: '국가직 2차', tagCls: '',
      desc: '국가직 7급 2차 필수 · 지방직 선택(경제학원론) · 국회 8급 전공',
      units: [
        '수요·공급과 시장균형',
        '탄력성과 소비자·생산자 이론',
        '시장구조(완전경쟁·독점·과점)',
        '국민소득과 총수요·총공급',
        '화폐·금융과 중앙은행',
        '재정정책과 거시경제 정책',
        '국제무역과 환율',
        '실업·인플레이션·경제성장'
      ]
    },
    {
      id: 'local', name: '지방자치론', group: 'elective', tag: '지방직 선택', tagCls: 'tag-lav',
      desc: '지방직 7급 선택 1과목',
      units: [
        '지방자치의 이념과 변천',
        '지방자치단체의 종류·구역',
        '지방선거와 주민참여',
        '지방의회의 구성·권한',
        '지방자치단체장과 집행기관',
        '사무배분과 중앙·지방 관계',
        '지방재정(세입·세출·재정건전성)',
        '지방분권 개혁과 과제'
      ]
    },
    {
      id: 'region', name: '지역개발론', group: 'elective', tag: '지방직 선택', tagCls: 'tag-lav',
      desc: '지방직 7급 선택 1과목',
      units: [
        '지역개발의 개념과 지역문제',
        '지역개발 이론(성장거점·균형발전)',
        '지역경제 기초(입지·집적이익)',
        '지역개발 계획과 평가',
        '토지이용과 개발제도',
        '산업·혁신·지역클러스터',
        '인구·주택·정주환경',
        '지속가능발전과 지역격차 해소'
      ]
    }
  ];

  /* ---------- DOM helpers ---------- */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const pad2 = n => String(n).padStart(2, '0');
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* ---------- KST 날짜 ---------- */
  function kstDate(base = new Date()) {
    const k = new Date(base.getTime() + 9 * 3600000);
    return { y: k.getUTCFullYear(), m: k.getUTCMonth() + 1, d: k.getUTCDate(), dow: k.getUTCDay(), h: k.getUTCHours(), min: k.getUTCMinutes() };
  }
  function todayKey(base = new Date()) {
    const p = kstDate(base);
    return `${p.y}-${pad2(p.m)}-${pad2(p.d)}`;
  }
  function ymdUtc(ymd) {
    const [y, m, d] = ymd.split('-').map(Number);
    return Date.UTC(y, m - 1, d);
  }
  function ddayOf(ymd) {
    const p = kstDate();
    const today = Date.UTC(p.y, p.m - 1, p.d);
    return Math.round((ymdUtc(ymd) - today) / DAY);
  }
  function shiftDayKey(key, delta) {
    const [y, m, d] = key.split('-').map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d) + delta * DAY);
    return `${dt.getUTCFullYear()}-${pad2(dt.getUTCMonth() + 1)}-${pad2(dt.getUTCDate())}`;
  }

  function fmtStudy(seconds) {
    const sec = Math.max(0, Math.floor(seconds || 0));
    if (sec === 0) return '0분';
    const m = Math.floor(sec / 60);
    if (m === 0) return '1분 미만';
    if (m < 60) return `${m}분`;
    return `${Math.floor(m / 60)}시간 ${m % 60}분`;
  }
  function fmtDate(ts) {
    const p = kstDate(new Date(ts));
    return `${p.y}. ${pad2(p.m)}. ${pad2(p.d)}.`;
  }

  /* ---------- 상태 ---------- */
  function defaultState() {
    return {
      v: 1,
      theme: 'light',
      track: 'all',
      elective: 'local',
      cert: { engScore: '', engValid: '', engPrereg: false, hisGrade: '', hisValid: '', hisPrereg: false },
      units: {},
      notes: [],
      study: {},
      sessions: {},
      care: {},
      careCelebrated: {},
      timer: { mode: 'focus', remaining: TIMER_DUR.focus, running: false, endsAt: null, lastTick: null }
    };
  }
  let state = defaultState();

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const obj = JSON.parse(raw);
      if (!obj || typeof obj !== 'object') return;
      const d = defaultState();
      state = Object.assign(d, obj);
      state.cert = Object.assign(d.cert, obj.cert || {});
      state.timer = Object.assign(d.timer, obj.timer || {});
      if (!state.units || typeof state.units !== 'object') state.units = {};
      if (!Array.isArray(state.notes)) state.notes = [];
      if (!state.study || typeof state.study !== 'object') state.study = {};
      if (!state.sessions || typeof state.sessions !== 'object') state.sessions = {};
      if (!state.care || typeof state.care !== 'object') state.care = {};
      if (!state.careCelebrated || typeof state.careCelebrated !== 'object') state.careCelebrated = {};
      if (!['all', 'national', 'local', 'assembly'].includes(state.track)) state.track = 'all';
      if (!['econ', 'local', 'region'].includes(state.elective)) state.elective = 'local';
      if (state.theme !== 'dark') state.theme = 'light';
      if (!TIMER_DUR[state.timer.mode]) state.timer.mode = 'focus';
      if (typeof state.timer.remaining !== 'number' || !isFinite(state.timer.remaining)) state.timer.remaining = TIMER_DUR[state.timer.mode];
    } catch (e) { /* 저장소를 못 읽어도 기본 상태로 동작 */ }
  }
  function save() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) { /* private mode 등 */ }
  }

  /* ---------- 토스트 ---------- */
  let toastTimer = null;
  function toast(msg, ms = 2800) {
    const el = $('#toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('is-show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('is-show'), ms);
  }

  /* ---------- 테마 ---------- */
  function applyTheme() {
    const dark = state.theme === 'dark';
    document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
    const btn = $('#themeToggle');
    if (btn) {
      btn.setAttribute('aria-pressed', String(dark));
      btn.setAttribute('aria-label', dark ? '라이트 모드로 바꾸기' : '다크 모드 켜기');
      btn.title = dark ? '라이트 모드' : '다크 모드';
    }
    const ic = $('#themeIcon');
    if (ic) ic.textContent = dark ? '☀️' : '🌙';
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', dark ? '#171d21' : '#f8f3ea');
  }
  function toggleTheme() {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    save();
    applyTheme();
    toast(state.theme === 'dark' ? '다크 모드 — 밤에도 눈이 편해요 🌙' : '라이트 모드 ☀️');
  }

  /* ---------- 타이머 ---------- */
  let tickerId = null;
  let lastSaveAt = 0;
  let audioCtx = null;

  function stopTimerLoop() {
    if (tickerId != null) { clearInterval(tickerId); tickerId = null; }
  }
  function ensureTicker() {
    if (tickerId == null) tickerId = setInterval(onTick, 250);
  }
  function creditStudy(sec) {
    if (!(sec > 0)) return;
    const k = todayKey();
    state.study[k] = (state.study[k] || 0) + sec;
  }
  function unlockAudio() {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === 'suspended') audioCtx.resume();
    } catch (e) { /* 무음 환경이어도 동작 */ }
  }
  function playChime(notes) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const t0 = audioCtx.currentTime + 0.03;
      notes.forEach((f, i) => {
        const osc = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.value = f;
        const s = t0 + i * 0.24;
        g.gain.setValueAtTime(0.0001, s);
        g.gain.exponentialRampToValueAtTime(0.07, s + 0.03);
        g.gain.exponentialRampToValueAtTime(0.0001, s + 0.5);
        osc.connect(g);
        g.connect(audioCtx.destination);
        osc.start(s);
        osc.stop(s + 0.55);
      });
    } catch (e) { /* 무음 환경이어도 동작 */ }
  }

  function finishSession() {
    const t = state.timer;
    const doneMode = t.mode;
    stopTimerLoop();
    if (doneMode === 'focus') {
      const k = todayKey();
      state.sessions[k] = (state.sessions[k] || 0) + 1;
      t.mode = 'break';
      t.remaining = TIMER_DUR.break;
      toast('50분 집중 완료! 이제 10분 쉬어가요 ☕');
      playChime([523.25, 659.25]);
    } else {
      t.mode = 'focus';
      t.remaining = TIMER_DUR.focus;
      toast('휴식 끝! 물 한 잔 마시고 다시 시작해볼까요?');
      playChime([392.0, 523.25]);
    }
    t.running = false;
    t.endsAt = null;
    t.lastTick = null;
    save();
    renderTimer();
    renderStats();
  }

  function onTick() {
    const t = state.timer;
    if (!t || !t.running) return;
    const now = Date.now();
    const prev = typeof t.lastTick === 'number' ? t.lastTick : now;
    const target = Math.min(now, t.endsAt);
    const creditMs = Math.max(0, target - prev);
    if (t.mode === 'focus' && creditMs > 0) creditStudy(creditMs / 1000);
    t.lastTick = now;
    const leftMs = t.endsAt - now;
    if (leftMs <= 0) {
      t.remaining = 0;
      finishSession();
      return;
    }
    t.remaining = leftMs / 1000;
    renderTimer();
    renderStats();
    if (now - lastSaveAt > 2500) { lastSaveAt = now; save(); }
  }

  function startOrPauseTimer() {
    const t = state.timer;
    if (t.running) { pauseTimer(); return; }
    if (!(t.remaining > 0)) t.remaining = TIMER_DUR[t.mode];
    const now = Date.now();
    t.running = true;
    t.endsAt = now + t.remaining * 1000;
    t.lastTick = now;
    unlockAudio();
    ensureTicker();
    save();
    renderTimer();
    renderStats();
  }
  function pauseTimer() {
    const t = state.timer;
    if (!t.running) return;
    onTick();
    if (state.timer.running) {
      state.timer.running = false;
      state.timer.endsAt = null;
      state.timer.lastTick = null;
    }
    stopTimerLoop();
    save();
    renderTimer();
    renderStats();
  }
  function resetTimer() {
    const t = state.timer;
    if (t.running) onTick();
    t.running = false;
    t.endsAt = null;
    t.lastTick = null;
    t.remaining = TIMER_DUR[t.mode];
    stopTimerLoop();
    save();
    renderTimer();
    renderStats();
  }
  function setTimerMode(mode) {
    if (!TIMER_DUR[mode]) return;
    const t = state.timer;
    if (t.running) onTick();
    t.mode = mode;
    t.running = false;
    t.endsAt = null;
    t.lastTick = null;
    t.remaining = TIMER_DUR[mode];
    stopTimerLoop();
    save();
    renderTimer();
  }
  function initTimer() {
    const t = state.timer;
    if (!TIMER_DUR[t.mode]) t.mode = 'focus';
    if (typeof t.remaining !== 'number' || !isFinite(t.remaining)) t.remaining = TIMER_DUR[t.mode];
    if (t.running && t.endsAt) {
      const now = Date.now();
      const prev = typeof t.lastTick === 'number' ? t.lastTick : now;
      if (now >= t.endsAt) {
        if (t.mode === 'focus') creditStudy(Math.max(0, t.endsAt - prev) / 1000);
        t.remaining = 0;
        finishSession();
      } else {
        if (t.mode === 'focus') creditStudy(Math.max(0, now - prev) / 1000);
        t.lastTick = now;
        t.remaining = (t.endsAt - now) / 1000;
        ensureTicker();
      }
    } else {
      t.running = false;
      t.endsAt = null;
      t.lastTick = null;
      if (!(t.remaining > 0) || t.remaining > TIMER_DUR[t.mode]) t.remaining = TIMER_DUR[t.mode];
    }
  }

  function renderTimer() {
    const t = state.timer;
    const dur = TIMER_DUR[t.mode] || TIMER_DUR.focus;
    const rem = clamp(Number(t.remaining) || 0, 0, dur);
    const sec = Math.ceil(rem);
    const display = $('#timerDisplay');
    if (display) display.textContent = `${pad2(Math.floor(sec / 60))}:${pad2(sec % 60)}`;
    const label = $('#timerLabel');
    if (label) label.textContent = t.mode === 'focus' ? (t.running ? '집중하는 중' : '집중할 시간') : (t.running ? '쉬는 중' : '잠깐 쉬는 시간');
    const ring = $('#ringFg');
    if (ring) {
      ring.style.strokeDasharray = String(RING_C);
      ring.style.strokeDashoffset = String(RING_C * (1 - rem / dur));
    }
    const card = $('#timerCard');
    if (card) card.classList.toggle('is-break', t.mode === 'break');
    const btn = $('#timerStart');
    if (btn) {
      btn.textContent = t.running ? '일시정지' : (rem > 0 && rem < dur ? '계속하기' : (t.mode === 'focus' ? '시작' : '휴식 시작'));
      btn.setAttribute('aria-pressed', String(t.running));
    }
    $$('.seg-btn[data-mode]').forEach(b => {
      const on = b.getAttribute('data-mode') === t.mode;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', String(on));
    });
    const foot = $('#timerFoot');
    if (foot) {
      const k = todayKey();
      foot.textContent = `오늘 집중 ${state.sessions[k] || 0}회 · 공부 ${fmtStudy(state.study[k] || 0)}`;
    }
  }

  /* ---------- 오늘(홈) ---------- */
  function dayIndex() {
    const p = kstDate();
    const days = Math.floor(Date.UTC(p.y, p.m - 1, p.d) / DAY);
    return ((days % DAILY_MSGS.length) + DAILY_MSGS.length) % DAILY_MSGS.length;
  }
  function renderHero() {
    const p = kstDate();
    const el = $('#todayDate');
    if (el) el.textContent = `${p.y}년 ${p.m}월 ${p.d}일 ${DOW[p.dow]}요일`;
    const msg = $('#dailyMsg');
    if (msg) msg.textContent = DAILY_MSGS[dayIndex()];
  }
  function calcStreak() {
    let k = todayKey();
    if ((state.study[k] || 0) < 1) k = shiftDayKey(k, -1);
    let n = 0;
    while ((state.study[k] || 0) >= 1 && n < 4000) { n++; k = shiftDayKey(k, -1); }
    return n;
  }
  function renderStats() {
    const k = todayKey();
    const s = $('#statStudy'); if (s) s.textContent = fmtStudy(state.study[k] || 0);
    const st = $('#statStreak'); if (st) st.textContent = `${calcStreak()}일`;
    const nt = $('#statNotes'); if (nt) nt.textContent = `${state.notes.length}개`;
    const foot = $('#timerFoot');
    if (foot) foot.textContent = `오늘 집중 ${state.sessions[k] || 0}회 · 공부 ${fmtStudy(state.study[k] || 0)}`;
  }
  function renderDdays() {
    $$('[data-date]').forEach(el => {
      const ymd = el.getAttribute('data-date');
      let diff = 0;
      try { diff = ddayOf(ymd); } catch (e) { return; }
      const out = el.querySelector('[data-dday]');
      if (out) {
        out.textContent = diff > 0 ? `D-${diff}` : diff === 0 ? 'D-DAY' : `D+${Math.abs(diff)}`;
        out.classList.toggle('is-today', diff === 0);
        out.classList.toggle('is-past', diff < 0);
      }
      el.classList.toggle('is-past', diff < 0);
    });
  }
  function renderCare() {
    const k = todayKey();
    const c = state.care[k] || {};
    let count = 0;
    $$('#careList input[data-care]').forEach(inp => {
      const on = !!c[inp.dataset.care];
      inp.checked = on;
      if (on) count++;
    });
    const cnt = $('#careCount'); if (cnt) cnt.textContent = `${count} / 4`;
    const note = $('#careNote');
    if (note) {
      note.textContent = count === 4
        ? '오늘의 작은 케어 4/4 완료 — 스스로를 참 잘 챙겼어요 💜'
        : count > 0 ? `좋아요, ${count}개나 챙겼어요. 나머지도 천천히.` : '작은 것 하나만 체크해도 오늘을 잘 챙긴 거예요.';
    }
  }
  function onCareChange(e) {
    const inp = e.target.closest('input[data-care]');
    if (!inp) return;
    const k = todayKey();
    if (!state.care[k]) state.care[k] = {};
    state.care[k][inp.dataset.care] = inp.checked;
    const count = CARE_IDS.filter(id => state.care[k][id]).length;
    if (count === 4 && !state.careCelebrated[k]) {
      state.careCelebrated[k] = true;
      toast('오늘의 작은 케어 4/4 완료! 스스로를 잘 챙겼어요 💜');
    }
    save();
    renderCare();
  }

  /* ---------- 과목·체크 ---------- */
  function subjectById(id) { return SUBJECTS.find(s => s.id === id); }
  function subjectLabel(id) {
    const s = subjectById(id);
    if (!s) return id || '과목';
    if (id === 'econ') return '경제학·경제학원론';
    return s.name;
  }
  function subjectDisplay(s) {
    const tr = state.track;
    if (s.id === 'econ') {
      if (tr === 'local') return { name: '경제학원론', tag: '지방직 선택', tagCls: 'tag-lav', desc: '지방직 7급 선택 1과목' };
      if (tr === 'assembly') return { name: '경제학', tag: '국회 8급 전공', tagCls: 'tag-gold', desc: '국회 8급 2차 전공 · 오전 1교시 100문항(115분)' };
      if (tr === 'all') return { name: '경제학 · 경제학원론', tag: '국가직·국회 2차 / 지방직 선택', tagCls: '', desc: '국가직 2차 필수 · 국회 8급 전공 · 지방직 선택 1과목' };
      return { name: '경제학', tag: '국가직 2차 필수', tagCls: '', desc: '국가직 7급 2차 필기' };
    }
    if (tr === 'assembly') {
      if (s.group === 'psat') return { name: s.name, tag: '국회 8급 1차', tagCls: 'tag-lav', desc: '국회 8급 1차 PSAT · 영역별 20문항' };
      return { name: s.name, tag: '국회 8급 2차', tagCls: 'tag-gold', desc: '국회 8급 2차 전공 · 오전 1교시 100문항(115분)' };
    }
    return { name: s.name, tag: s.tag, tagCls: s.tagCls || '', desc: s.desc };
  }
  function visibleSubjects() {
    const tr = state.track;
    const el = state.elective;
    return SUBJECTS.filter(s => {
      if (tr === 'all') return true;
      if (tr === 'national' || tr === 'assembly') return s.id !== 'local' && s.id !== 'region';
      if (tr === 'local') {
        if (s.id === 'econ') return el === 'econ';
        if (s.id === 'local' || s.id === 'region') return el === s.id;
        return true;
      }
      return true;
    });
  }
  function countDone(sid) {
    const subj = subjectById(sid);
    if (!subj) return 0;
    const u = state.units[sid] || {};
    return subj.units.reduce((n, _, i) => n + (u[String(i)] && u[String(i)].done ? 1 : 0), 0);
  }
  function updateSubjectProgress(sid) {
    const subj = subjectById(sid);
    if (!subj) return;
    const card = $(`.subject-card[data-subject="${sid}"]`);
    if (!card) return;
    const done = countDone(sid);
    const total = subj.units.length;
    const pct = total ? Math.round((done / total) * 100) : 0;
    const c = card.querySelector('[data-prog-count]'); if (c) c.textContent = `${done}/${total}`;
    const p = card.querySelector('[data-prog-pct]'); if (p) p.textContent = `${pct}%`;
    const b = card.querySelector('[data-prog-bar]'); if (b) b.style.width = `${pct}%`;
  }
  function renderTrack() {
    $$('#trackSeg .seg-btn').forEach(b => {
      const on = b.getAttribute('data-track') === state.track;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-checked', String(on));
    });
    $$('#electiveSeg .seg-btn').forEach(b => {
      const on = b.getAttribute('data-elective') === state.elective;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-checked', String(on));
    });
    const er = $('#electiveRow');
    if (er) er.hidden = state.track !== 'local';
    const note = $('#trackNote');
    const notes = {
      all: '국가직 7급 · 지방직 7급 · 국회 8급에 필요한 과목을 모두 보여줘요. 국회 8급은 국가직 7급과 과목이 100% 겹쳐요 — PSAT 3영역 + 헌법 · 경제학 · 행정법 · 행정학.',
      national: '국가직 7급: PSAT 기본(2027. 7. 10. — 1차) + 헌법 · 행정법 · 행정학 · 경제학(2027. 10. 2. — 2차). 영어(TOEIC 700 등)·한능검 2급 이상.',
      local: '지방직 7급: PSAT 기본(국어 대체) + 헌법 · 행정법 · 행정학 + 선택 1과목(경제학원론 / 지방자치론 / 지역개발론). 2차 필기는 2027. 10. 16., 시도별 일정은 2월 시행계획 공고 확인.',
      assembly: '국회 8급(국회사무처 8급 행정직 공채): 국가직 7급과 과목이 100% 겹쳐요 — PSAT 3영역 + 헌법 · 경제학 · 행정법 · 행정학 + 영어 TOEIC 700 · 한능검 2급. 2027년 일정은 아직 공고 전이에요.'
    };
    if (note) note.textContent = notes[state.track] || '';
    const ac = $('#assemblyCard');
    if (ac) ac.hidden = !(state.track === 'assembly' || state.track === 'all');
  }
  function renderSubjects() {
    const list = $('#subjectList');
    if (!list) return;
    const subs = visibleSubjects();
    list.innerHTML = subs.map(s => {
      const disp = subjectDisplay(s);
      const done = countDone(s.id);
      const total = s.units.length;
      const pct = total ? Math.round((done / total) * 100) : 0;
      const u = state.units[s.id] || {};
      const rows = s.units.map((unitName, i) => {
        const id = String(i);
        const st = u[id];
        const isDone = !!(st && st.done);
        const lv = st && st.level;
        return `<li class="unit-row${isDone ? ' is-done' : ''}" data-subject="${s.id}" data-unit="${id}">
          <button type="button" class="unit-check" role="checkbox" aria-checked="${isDone}" aria-label="${esc(unitName)} 학습 완료">✓</button>
          <span class="unit-name">${esc(unitName)}</span>
          <span class="lvl" role="group" aria-label="${esc(unitName)} 이해도">
            <button type="button" data-level="상" class="${lv === '상' ? 'is-on' : ''}" aria-pressed="${lv === '상'}">상</button>
            <button type="button" data-level="중" class="${lv === '중' ? 'is-on' : ''}" aria-pressed="${lv === '중'}">중</button>
            <button type="button" data-level="하" class="${lv === '하' ? 'is-on' : ''}" aria-pressed="${lv === '하'}">하</button>
          </span>
        </li>`;
      }).join('');
      return `<article class="card subject-card" data-subject="${s.id}">
        <header class="subject-head">
          <div class="subject-title-wrap">
            <h3>${esc(disp.name)} <span class="subject-tag ${disp.tagCls}">${esc(disp.tag)}</span></h3>
            <p class="subject-desc">${esc(disp.desc)}</p>
          </div>
          <div class="subject-prog"><strong data-prog-count>${done}/${total}</strong><span data-prog-pct>${pct}%</span></div>
        </header>
        <div class="bar" aria-hidden="true"><span class="bar-fill" data-prog-bar style="width:${pct}%"></span></div>
        <ul class="unit-list">${rows}</ul>
      </article>`;
    }).join('');
    renderSummary();
  }
  function renderSummary() {
    const subs = visibleSubjects();
    let total = 0;
    let done = 0;
    const weak = [];
    subs.forEach(s => {
      total += s.units.length;
      const u = state.units[s.id] || {};
      const disp = subjectDisplay(s);
      s.units.forEach((unitName, i) => {
        const st = u[String(i)];
        if (st && st.done) done++;
        if (st && st.level === '하') weak.push({ subject: disp.name, unit: unitName });
      });
    });
    const pct = total ? Math.round((done / total) * 100) : 0;
    const pctEl = $('#summaryPct'); if (pctEl) pctEl.textContent = `${pct}%`;
    const bar = $('#summaryBar'); if (bar) bar.style.width = `${pct}%`;
    const note = $('#summaryNote');
    if (note) note.textContent = total ? `이 트랙 ${total}개 단원 중 ${done}개 학습 · 아직 안 본 단원 ${total - done}개` : '';
    const wl = $('#weakList');
    if (!wl) return;
    if (!weak.length) {
      wl.innerHTML = '<span class="chip chip-muted">이해도를 ‘하’로 표시하면 여기에 모여요</span>';
      return;
    }
    const shown = weak.slice(0, 10);
    wl.innerHTML = shown.map(w => `<span class="chip"><b>${esc(w.subject)}</b>${esc(w.unit)}</span>`).join('')
      + (weak.length > shown.length ? `<span class="chip chip-muted">+${weak.length - shown.length}개 더</span>` : '');
  }
  function onSubjectClick(e) {
    const li = e.target.closest('.unit-row');
    if (!li) return;
    const lvlBtn = e.target.closest('.lvl button');
    const chk = e.target.closest('.unit-check');
    if (!lvlBtn && !chk) return;
    const sid = li.getAttribute('data-subject');
    const uid = li.getAttribute('data-unit');
    if (!subjectById(sid)) return;
    if (!state.units[sid]) state.units[sid] = {};
    const cur = Object.assign({ done: false, level: null }, state.units[sid][uid] || {});
    if (lvlBtn) {
      const lv = lvlBtn.getAttribute('data-level');
      if (cur.done && cur.level === lv) {
        cur.level = null;
      } else {
        cur.done = true;
        cur.level = lv;
      }
    } else if (chk) {
      if (cur.done) { cur.done = false; cur.level = null; }
      else { cur.done = true; cur.level = cur.level || '중'; }
    }
    if (cur.done) state.units[sid][uid] = cur;
    else delete state.units[sid][uid];
    const stored = state.units[sid][uid];
    const isDone = !!(stored && stored.done);
    const lv = (stored && stored.level) || null;
    li.classList.toggle('is-done', isDone);
    const cb = li.querySelector('.unit-check');
    if (cb) cb.setAttribute('aria-checked', String(isDone));
    li.querySelectorAll('.lvl button').forEach(b => {
      const on = b.getAttribute('data-level') === lv;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-pressed', String(on));
    });
    save();
    updateSubjectProgress(sid);
    renderSummary();
  }

  /* ---------- 사전 자격 체크 ---------- */
  const DEADLINE = '2027-07-16';
  function setStatus(el, cls, label) {
    if (!el) return;
    el.className = 'cert-status' + (cls ? ` is-${cls}` : '');
    el.textContent = label;
  }
  function evalEnglish() {
    const c = state.cert;
    const raw = c.engScore === '' || c.engScore == null ? '' : String(c.engScore).trim();
    if (raw === '' && !c.engValid && !c.engPrereg) return { cls: '', label: '미입력', note: '' };
    if (raw === '' || !isFinite(Number(raw))) return { cls: 'warn', label: '점수 입력 필요', note: 'TOEIC 점수를 입력해 주세요.' };
    if (Number(raw) < 700) return { cls: 'bad', label: '기준 미달', note: 'TOEIC 700점 이상이 필요해요. (인사혁신처 인정 성적 기준)' };
    if (!c.engValid) return { cls: 'warn', label: '유효기간 확인 필요', note: '성적 유효기간(만료일)을 입력해 주세요.' };
    if (c.engValid < DEADLINE) return { cls: 'bad', label: '유효기간 만료 위험', note: '원서 마감일 2027. 7. 16.까지 성적이 유효해야 해요.' };
    if (!c.engPrereg) return { cls: 'warn', label: '사전등록 필요', note: '공식 사이트에 성적 사전등록을 마쳐 주세요.' };
    return { cls: 'ok', label: '준비 완료', note: '' };
  }
  function evalHistory() {
    const c = state.cert;
    if (!c.hisGrade && !c.hisPrereg && !c.hisValid) return { cls: '', label: '미입력', note: '' };
    if (!c.hisGrade) return { cls: 'warn', label: '등급 입력 필요', note: '취득 등급을 선택해 주세요.' };
    if (c.hisGrade === '3') return { cls: 'bad', label: '2급 이상 필요', note: '한국사능력검정시험 2급 이상이 필요해요.' };
    if (!c.hisValid) return { cls: 'warn', label: '유효기간 확인 필요', note: '성적 유효기간(만료일)을 입력해 주세요.' };
    if (c.hisValid < DEADLINE) return { cls: 'bad', label: '유효기간 만료 위험', note: '원서 마감일 2027. 7. 16.까지 성적이 유효해야 해요.' };
    if (!c.hisPrereg) return { cls: 'warn', label: '사전등록 필요', note: '공식 사이트에 성적 사전등록을 마쳐 주세요.' };
    return { cls: 'ok', label: '준비 완료', note: '' };
  }
  function renderCert() {
    const c = state.cert;
    const setVal = (sel, val) => { const el = $(sel); if (el && el.value !== val) el.value = val; };
    setVal('#engScore', c.engScore || '');
    setVal('#engValid', c.engValid || '');
    setVal('#hisGrade', c.hisGrade || '');
    setVal('#hisValid', c.hisValid || '');
    const ep = $('#engPrereg'); if (ep) ep.checked = !!c.engPrereg;
    const hp = $('#hisPrereg'); if (hp) hp.checked = !!c.hisPrereg;
    const e = evalEnglish();
    setStatus($('#engStatus'), e.cls, e.label);
    const en = $('#engNote');
    if (en) { en.hidden = !e.note; en.textContent = e.note || ''; }
    const h = evalHistory();
    setStatus($('#hisStatus'), h.cls, h.label);
    const hn = $('#hisNote');
    if (hn) { hn.hidden = !h.note; hn.textContent = h.note || ''; }
  }

  /* ---------- 오답노트 ---------- */
  const IMP_TXT = { high: '중요도 상', mid: '중요도 중', low: '중요도 하' };
  function buildSubjectOptions() {
    const sel = $('#noteSubject');
    if (sel) {
      sel.innerHTML = SUBJECTS.map(s => `<option value="${s.id}">${esc(subjectLabel(s.id))}</option>`).join('');
    }
    const flt = $('#noteFilter');
    if (flt) {
      flt.innerHTML = '<option value="all">전체 과목</option>' + SUBJECTS.map(s => `<option value="${s.id}">${esc(subjectLabel(s.id))}</option>`).join('');
    }
  }
  function onNoteSubmit(e) {
    e.preventDefault();
    const unitEl = $('#noteUnit');
    const reasonEl = $('#noteReason');
    const summaryEl = $('#noteSummary');
    const unit = unitEl.value.trim();
    const reason = reasonEl.value.trim();
    const summary = summaryEl.value.trim();
    if (!unit) { toast('단원·조문·판례를 적어 주세요'); unitEl.focus(); return; }
    if (!reason && !summary) { toast('틀린 이유나 핵심 정리 중 하나는 적어 주세요'); reasonEl.focus(); return; }
    const note = {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
      subject: $('#noteSubject').value || 'psat-korean',
      importance: $('#noteImportance').value || 'mid',
      unit: unit.slice(0, 80),
      reason: reason.slice(0, 500),
      summary: summary.slice(0, 500),
      createdAt: Date.now(),
      reviewed: false,
      reviewedAt: null
    };
    state.notes.unshift(note);
    save();
    unitEl.value = '';
    reasonEl.value = '';
    summaryEl.value = '';
    renderNotes();
    renderStats();
    toast('오답노트에 저장했어요 ✏️');
  }
  function renderNotes() {
    const wrapEl = $('#noteList');
    if (!wrapEl) return;
    const filter = $('#noteFilter') ? $('#noteFilter').value : 'all';
    const q = $('#noteSearch') ? $('#noteSearch').value.trim().toLowerCase() : '';
    const all = state.notes.slice().sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    const shown = all.filter(n => {
      if (filter !== 'all' && n.subject !== filter) return false;
      if (q) {
        const hay = `${n.unit || ''} ${n.reason || ''} ${n.summary || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    const unreviewed = all.filter(n => !n.reviewed).length;
    const cnt = $('#noteCount');
    if (cnt) cnt.textContent = `표시 ${shown.length} / 전체 ${all.length} · 복습 전 ${unreviewed}`;
    if (!all.length) {
      wrapEl.innerHTML = '<div class="empty-card"><strong>아직 오답노트가 비어 있어요</strong>오늘 틀린 문제 하나만 적어봐요. 틀린 이유를 남기면 내일의 점수가 돼요.</div>';
      return;
    }
    if (!shown.length) {
      wrapEl.innerHTML = '<div class="empty-card"><strong>조건에 맞는 오답이 없어요</strong>과목 필터나 검색어를 바꿔 보세요.</div>';
      return;
    }
    wrapEl.innerHTML = shown.map(n => {
      const imp = ['high', 'mid', 'low'].includes(n.importance) ? n.importance : 'mid';
      return `<article class="note-card imp-${imp}${n.reviewed ? ' is-reviewed' : ''}" data-id="${esc(n.id)}">
        <div class="note-head">
          <span class="badge badge-subject">${esc(subjectLabel(n.subject))}</span>
          <span class="badge badge-imp-${imp}">${IMP_TXT[imp]}</span>
          ${n.reviewed ? '<span class="badge badge-reviewed">✓ 복습 완료</span>' : ''}
          <span class="note-date">${fmtDate(n.createdAt)}</span>
        </div>
        <h3 class="note-unit">${esc(n.unit)}</h3>
        ${n.reason ? `<div class="note-sec"><h4>내가 틀린 이유</h4><p>${esc(n.reason)}</p></div>` : ''}
        ${n.summary ? `<div class="note-sec"><h4>핵심 정리</h4><p>${esc(n.summary)}</p></div>` : ''}
        <div class="note-actions">
          <button type="button" class="btn btn-ghost btn-sm" data-act="review" aria-pressed="${!!n.reviewed}">${n.reviewed ? '복습 완료 해제' : '✓ 복습 완료'}</button>
          <button type="button" class="btn btn-danger-ghost btn-sm" data-act="delete">삭제</button>
        </div>
      </article>`;
    }).join('');
  }
  function onNoteListClick(e) {
    const btn = e.target.closest('button[data-act]');
    if (!btn) return;
    const card = btn.closest('.note-card');
    if (!card) return;
    const id = card.getAttribute('data-id');
    const idx = state.notes.findIndex(n => n.id === id);
    if (idx < 0) return;
    const act = btn.getAttribute('data-act');
    if (act === 'review') {
      state.notes[idx].reviewed = !state.notes[idx].reviewed;
      state.notes[idx].reviewedAt = state.notes[idx].reviewed ? Date.now() : null;
      save();
      renderNotes();
      toast(state.notes[idx].reviewed ? '복습 완료로 표시했어요 👍' : '복습 완료를 해제했어요');
    } else if (act === 'delete') {
      const n = state.notes[idx];
      if (window.confirm(`이 오답노트를 삭제할까요?\n\n${n.unit || ''}`)) {
        state.notes.splice(idx, 1);
        save();
        renderNotes();
        renderStats();
        toast('오답노트를 삭제했어요');
      }
    }
  }

  /* ---------- 백업 · 복원 · 초기화 ---------- */
  function exportData() {
    const payload = { app: 'gosi7', version: 1, exportedAt: new Date().toISOString(), state };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const fname = `gosi7-backup-${todayKey().replace(/-/g, '')}.json`;
    a.href = url;
    a.download = fname;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    const bn = $('#backupNote');
    if (bn) bn.textContent = `백업 파일을 내려받았어요 (${fname}) — 새 기기에서 ‘JSON 불러오기’로 복원하세요.`;
    toast('JSON 백업 파일을 내려받았어요');
  }
  function onImportFile(e) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const incoming = parsed && parsed.state ? parsed.state : parsed;
        if (!incoming || typeof incoming !== 'object' || !incoming.units || !Array.isArray(incoming.notes)) throw new Error('bad');
        const d = defaultState();
        const merged = Object.assign(d, incoming);
        merged.cert = Object.assign(d.cert, incoming.cert || {});
        merged.timer = Object.assign(d.timer, incoming.timer || {});
        merged.notes = Array.isArray(incoming.notes) ? incoming.notes : [];
        merged.units = incoming.units && typeof incoming.units === 'object' ? incoming.units : {};
        merged.study = incoming.study && typeof incoming.study === 'object' ? incoming.study : {};
        merged.sessions = incoming.sessions && typeof incoming.sessions === 'object' ? incoming.sessions : {};
        merged.care = incoming.care && typeof incoming.care === 'object' ? incoming.care : {};
        merged.careCelebrated = incoming.careCelebrated && typeof incoming.careCelebrated === 'object' ? incoming.careCelebrated : {};
        if (!TIMER_DUR[merged.timer.mode]) merged.timer.mode = 'focus';
        if (typeof merged.timer.remaining !== 'number' || !isFinite(merged.timer.remaining)) merged.timer.remaining = TIMER_DUR[merged.timer.mode];
        if (!['all', 'national', 'local', 'assembly'].includes(merged.track)) merged.track = 'all';
        if (!['econ', 'local', 'region'].includes(merged.elective)) merged.elective = 'local';
        if (merged.theme !== 'dark') merged.theme = 'light';
        if (!window.confirm(`지금 기록을 백업 파일 내용으로 덮어쓸까요?\n(오답노트 ${merged.notes.length}개 · 공부 기록 ${Object.keys(merged.study).length}일)`)) {
          e.target.value = '';
          return;
        }
        stopTimerLoop();
        merged.timer.running = false;
        merged.timer.endsAt = null;
        merged.timer.lastTick = null;
        state = merged;
        save();
        applyTheme();
        initTimer();
        renderAll();
        toast('백업을 불러왔어요');
      } catch (err) {
        toast('백업 파일을 읽지 못했어요. 이 앱에서 내보낸 JSON인지 확인해 주세요');
      }
      e.target.value = '';
    };
    reader.readAsText(file);
  }
  function resetAll() {
    if (!window.confirm('이 기기에 저장된 모든 기록(공부 시간, 체크, 오답노트, 자격 입력)을 지울까요?\n지운 기록은 되돌릴 수 없어요.')) return;
    stopTimerLoop();
    try { localStorage.removeItem(STORAGE_KEY); } catch (e) { /* 무시 */ }
    state = defaultState();
    save();
    applyTheme();
    initTimer();
    renderAll();
    toast('모든 기록을 지웠어요. 처음부터 다시 시작해요');
  }

  /* ---------- 탭 ---------- */
  function activateTab(name, opts = {}) {
    const valid = TAB_NAMES.includes(name) ? name : 'home';
    $$('.tab[role="tab"]').forEach(t => {
      const on = t.dataset.tab === valid;
      t.classList.toggle('is-active', on);
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      if (on && opts.focus) t.focus();
    });
    $$('.panel').forEach(p => {
      const on = p.dataset.panel === valid;
      p.classList.toggle('is-active', on);
      p.hidden = !on;
    });
    try { history.replaceState(null, '', `#${valid}`); } catch (e) { /* 무시 */ }
    if (!opts.noScroll) window.scrollTo(0, 0);
    if (valid === 'home') { renderStats(); renderTimer(); renderCare(); }
    if (valid === 'notes') renderNotes();
  }

  /* ---------- 날짜 넘어감 ---------- */
  let lastDayKey = '';
  function handleDayRollover() {
    const k = todayKey();
    if (k === lastDayKey) return;
    lastDayKey = k;
    renderHero();
    renderDdays();
    renderStats();
    renderTimer();
    renderCare();
  }

  function renderAll() {
    renderHero();
    renderDdays();
    renderStats();
    renderTimer();
    renderCare();
    renderCert();
    renderTrack();
    renderSubjects();
    renderNotes();
  }

  /* ---------- 이벤트 ---------- */
  function bindEvents() {
    const tabs = $$('.tab[role="tab"]');
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => activateTab(t.dataset.tab));
      t.addEventListener('keydown', e => {
        if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(e.key)) return;
        e.preventDefault();
        let next = i;
        if (e.key === 'ArrowRight') next = (i + 1) % tabs.length;
        if (e.key === 'ArrowLeft') next = (i - 1 + tabs.length) % tabs.length;
        if (e.key === 'Home') next = 0;
        if (e.key === 'End') next = tabs.length - 1;
        activateTab(tabs[next].dataset.tab, { focus: true });
      });
    });

    const tt = $('#themeToggle'); if (tt) tt.addEventListener('click', toggleTheme);

    const ts = $('#timerStart'); if (ts) ts.addEventListener('click', startOrPauseTimer);
    const tr = $('#timerReset'); if (tr) tr.addEventListener('click', resetTimer);
    $$('.seg-btn[data-mode]').forEach(b => b.addEventListener('click', () => setTimerMode(b.dataset.mode)));

    const cl = $('#careList'); if (cl) cl.addEventListener('change', onCareChange);

    const seg = $('#trackSeg');
    if (seg) seg.addEventListener('click', e => {
      const b = e.target.closest('.seg-btn[data-track]');
      if (!b || state.track === b.dataset.track) return;
      state.track = b.dataset.track;
      save();
      renderTrack();
      renderSubjects();
    });
    const elg = $('#electiveSeg');
    if (elg) elg.addEventListener('click', e => {
      const b = e.target.closest('.seg-btn[data-elective]');
      if (!b || state.elective === b.dataset.elective) return;
      state.elective = b.dataset.elective;
      save();
      renderTrack();
      renderSubjects();
    });

    ['engScore', 'engValid', 'hisGrade', 'hisValid'].forEach(id => {
      const inp = $('#' + id);
      if (!inp) return;
      inp.addEventListener(inp.tagName === 'SELECT' ? 'change' : 'input', () => {
        state.cert[id] = inp.value;
        save();
        renderCert();
      });
    });
    ['engPrereg', 'hisPrereg'].forEach(id => {
      const inp = $('#' + id);
      if (!inp) return;
      inp.addEventListener('change', () => {
        state.cert[id] = inp.checked;
        save();
        renderCert();
      });
    });

    const sl = $('#subjectList'); if (sl) sl.addEventListener('click', onSubjectClick);

    const form = $('#noteForm'); if (form) form.addEventListener('submit', onNoteSubmit);
    const nf = $('#noteFilter'); if (nf) nf.addEventListener('change', renderNotes);
    const ns = $('#noteSearch'); if (ns) ns.addEventListener('input', renderNotes);
    const nl = $('#noteList'); if (nl) nl.addEventListener('click', onNoteListClick);

    const ex = $('#exportBtn'); if (ex) ex.addEventListener('click', exportData);
    const imp = $('#importFile'); if (imp) imp.addEventListener('change', onImportFile);
    const rb = $('#resetBtn'); if (rb) rb.addEventListener('click', resetAll);

    document.addEventListener('visibilitychange', () => { if (!document.hidden) { handleDayRollover(); renderDdays(); } });
    window.addEventListener('pagehide', save);
    window.addEventListener('beforeunload', save);
  }

  function init() {
    loadState();
    buildSubjectOptions();
    applyTheme();
    bindEvents();
    initTimer();
    renderAll();
    const hash = (location.hash || '').replace('#', '');
    activateTab(TAB_NAMES.includes(hash) ? hash : 'home', { noScroll: true });
    lastDayKey = todayKey();
    setInterval(() => { handleDayRollover(); renderDdays(); }, 30000);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
