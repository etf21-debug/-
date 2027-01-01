/*!
 * 🔥 PASS 연속 학습 스트릭 — 공용 1파일 (/assets/pass-streak.js · 2027-01-01)
 * ---------------------------------------------------------------------------
 * · 4대 PASS 웹앱(/kofia/ · /sonhae/ · /pass/ · /gosi7/) 첫 화면 상단에 얇은 1줄
 *   슬림 스트릭 바(🔥 N일차 · 오늘의 3분 퀘스트 d/3 ›)를 추가한다.
 * · 바를 누르면 딥 에메랄드 · 샴페인 골드 드로어가 열려
 *   🔥 연속 학습 스트릭 · 📊 최근 7일 출석 점 · 🎯 오늘의 3분 퀘스트(0/3 → 3/3)
 *   🔁 오답 복습(복습함 카운트 · 복습하러 가기) · 🧊 얼음 보호권(주 1회) ·
 *   📣 도전장 1줄 복사 가 한 번에 작동한다.
 * · 100% localStorage 기기 내 저장 (키: pass_streak_{kofia|sonhae|pass|gosi7})
 *   외부 전송 0 · 쿠키 0 · 서버 0 · 개인정보 0 · 의존성 0
 * · 각 앱 index.html 의 </body> 직전 한 줄로 연결:
 *     <script src="/assets/pass-streak.js?v=20270101a" data-app="kofia" defer></script>
 *   (data-app: kofia · sonhae · pass · gosi7)
 * · 기존 첫 화면(계좌 바 · 3대 강점 · 2×4 타일)은 건드리지 않는다.
 */
(function () {
  'use strict';

  var VERSION = '20270101a';
  var APPS = {
    kofia: { name: '금융자격증 PASS', key: 'pass_streak_kofia', reviewSel: '#homeTiles [data-tile="diag"]', reviewHref: 'game-hub.html', reviewWhere: '과목별 약점 진단·오답' },
    sonhae: { name: '손해평가사 PASS', key: 'pass_streak_sonhae', reviewSel: '', reviewHref: 'cbt.html#notes', reviewWhere: '1차 CBT 오답노트' },
    pass: { name: '기출 PASS 공인중개사', key: 'pass_streak_pass', reviewSel: '#homeTiles [data-tile="wrong"]', reviewHref: 'predict.html', reviewWhere: '약점 진단·오답' },
    gosi7: { name: '공무원 PASS', key: 'pass_streak_gosi7', reviewSel: '', reviewHref: 'cbt.html?mode=wrong', reviewWhere: '과목별 오답정리' }
  };
  var QUESTS = [
    { id: 'q1', ico: '📝', t: '오늘 문제 3개 풀기', s: '기출·모의·CBT 아무거나 3문제' },
    { id: 'q2', ico: '🔁', t: '오답·헷갈린 것 1개 복습', s: '틀린 문제 하나만 다시 보기' },
    { id: 'q3', ico: '📖', t: '요약·핵심 1쪽 보기', s: '합격요약집·암기노트 1쪽' }
  ];
  var WD = ['일', '월', '화', '수', '목', '금', '토'];
  var FONT = '-apple-system,BlinkMacSystemFont,"Malgun Gothic","맑은 고딕","Apple SD Gothic Neo","Noto Sans KR",sans-serif';

  /* ── 앱 판별 ─────────────────────────────────────────── */
  var sc = document.currentScript || document.querySelector('script[src*="pass-streak.js"]');
  var app = (sc && sc.getAttribute('data-app')) || '';
  if (!APPS[app]) {
    var seg = (location.pathname.split('/')[1] || '').toLowerCase();
    app = APPS[seg] ? seg : 'pass';
  }
  var CFG = APPS[app];
  var KEY = CFG.key;

  /* ── 날짜 유틸 (기기 로컬 자정 기준) ─────────────────── */
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function fmt(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  function todayStr() { return fmt(new Date()); }
  function parse(s) {
    var p = String(s || '').split('-');
    if (p.length !== 3) return null;
    var d = new Date(+p[0], +p[1] - 1, +p[2], 12, 0, 0, 0);
    return isNaN(d.getTime()) ? null : d;
  }
  function addDays(s, n) { var d = parse(s); if (!d) return ''; d.setDate(d.getDate() + n); return fmt(d); }
  function diffDays(a, b) { var da = parse(a), db = parse(b); if (!da || !db) return NaN; return Math.round((db.getTime() - da.getTime()) / 86400000); }
  function weekKey(s) {
    var d = parse(s); if (!d) return '';
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); /* 월요일 시작 */
    return 'W' + fmt(d);
  }

  /* ── 상태 (localStorage · 이 앱 전용 키 1개) ─────────── */
  function blank() { return { v: 1, streak: 0, last: '', days: {}, frozen: [], freezeWeek: '', reviewed: 0, reviewedOn: '', reviewedN: 0 }; }
  function load() {
    var s = blank();
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return s;
      var o = JSON.parse(raw);
      if (!o || typeof o !== 'object') return s;
      s.streak = Math.max(0, parseInt(o.streak, 10) || 0);
      s.last = typeof o.last === 'string' ? o.last : '';
      s.days = (o.days && typeof o.days === 'object') ? o.days : {};
      s.frozen = Array.isArray(o.frozen) ? o.frozen.slice(0, 14) : [];
      s.freezeWeek = typeof o.freezeWeek === 'string' ? o.freezeWeek : '';
      s.reviewed = Math.max(0, parseInt(o.reviewed, 10) || 0);
      s.reviewedOn = typeof o.reviewedOn === 'string' ? o.reviewedOn : '';
      s.reviewedN = Math.max(0, parseInt(o.reviewedN, 10) || 0);
    } catch (e) {}
    return s;
  }
  function save() {
    try {
      var cut = addDays(todayStr(), -40);
      Object.keys(state.days).forEach(function (k) { if (k < cut) delete state.days[k]; });
      state.frozen = state.frozen.filter(function (k) { return k >= cut; });
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch (e) {}
  }
  var state = load();

  function day(t) {
    if (!state.days[t] || typeof state.days[t] !== 'object') state.days[t] = {};
    return state.days[t];
  }
  function questOn(t, id) { var d = state.days[t]; return !!(d && d[id]); }
  function questCount(t) {
    var d = state.days[t] || {}, n = 0;
    QUESTS.forEach(function (q) { if (d[q.id]) n++; });
    return n;
  }
  function attended(t) { var d = state.days[t]; return !!(d && (d.q1 || d.q2 || d.q3 || d.att)); }
  function freezeAvailable(t) { return state.freezeWeek !== weekKey(t); }
  function reviewToday(t) { return state.reviewedOn === t ? state.reviewedN : 0; }

  /* 지금 보여 줄 연속 일차 (어제까지 했으면 아직 오늘 몫이 남아 있어도 유지) */
  function currentStreak(t) {
    if (!state.last || state.streak < 1) return 0;
    var gap = diffDays(state.last, t);
    if (gap === 0 || gap === 1) return state.streak;
    if (gap === 2 && freezeAvailable(t)) return state.streak;
    return 0;
  }

  /* 오늘 첫 체크 = 출석 확정 (어제 했으면 +1 · 하루 놓침 + 얼음 보호권 있으면 지키고 +1 · 아니면 1일차 재시작) */
  function ensureAttendance() {
    var t = todayStr(), d = day(t);
    if (d.att) {
      if (state.last !== t) { state.last = t; if (state.streak < 1) state.streak = 1; save(); }
      return '';
    }
    d.att = true;
    var gap = state.last ? diffDays(state.last, t) : NaN;
    var flag = '';
    if (state.last === t) {
      if (state.streak < 1) state.streak = 1;
    } else if (isFinite(gap) && gap === 1) {
      state.streak = Math.max(1, state.streak) + 1;
      flag = 'keep';
    } else if (isFinite(gap) && gap === 2 && freezeAvailable(t)) {
      state.freezeWeek = weekKey(t);
      var y = addDays(t, -1);
      if (state.frozen.indexOf(y) === -1) state.frozen.push(y);
      state.streak = Math.max(1, state.streak) + 1;
      flag = 'freeze';
    } else {
      flag = state.streak > 0 ? 'reset' : 'start';
      state.streak = 1;
    }
    state.last = t;
    save();
    return flag;
  }

  function bumpReview() {
    var t = todayStr();
    state.reviewed = (state.reviewed || 0) + 1;
    if (state.reviewedOn !== t) { state.reviewedOn = t; state.reviewedN = 0; }
    state.reviewedN = (state.reviewedN || 0) + 1;
    var d = day(t);
    if (!d.q2) d.q2 = true;
    ensureAttendance();
    save();
  }

  /* ── 스타일 (딥 에메랄드 #0d3b34 · 샴페인 골드 #d4af37) ── */
  var CSS = [
    '#psBar{position:relative;display:block;width:100%;margin:0;background:linear-gradient(135deg,#06211c 0%,#0d3b34 58%,#155247 100%);border-bottom:1px solid rgba(212,175,55,.5);color:#fff4d2;cursor:pointer;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent;font-family:' + FONT + ';box-shadow:0 2px 10px rgba(6,33,28,.14);outline:none;box-sizing:border-box}',
    '#psBar[hidden]{display:none !important}',
    '#psBar *{box-sizing:border-box}',
    '#psBar:focus-visible .ps-bar-in{outline:2px solid #f7e2ae;outline-offset:-2px;border-radius:8px}',
    '#psBar:active{filter:brightness(1.08)}',
    '.ps-bar-in{display:flex;align-items:center;gap:6px;max-width:960px;margin:0 auto;padding:7px 14px;font-size:12.5px;line-height:1.25;letter-spacing:-.01em;white-space:nowrap;overflow:hidden}',
    '#psBar[data-app="pass"] .ps-bar-in{max-width:820px;padding-left:14px;padding-right:14px}',
    '.ps-flame{font-size:14px;line-height:1;flex:0 0 auto}',
    '.ps-day{font-weight:900;color:#f7e2ae;font-size:13px;flex:0 0 auto}',
    '.ps-sep{color:rgba(255,244,210,.5);flex:0 0 auto}',
    '.ps-qtxt{font-weight:800;color:#fff;min-width:0;overflow:hidden;text-overflow:ellipsis}',
    '.ps-qnow{display:inline-block;font-weight:900;color:#221b00;background:linear-gradient(145deg,#f7e2ae,#d4af37);border-radius:999px;padding:1px 7px;font-size:11.5px;margin-left:2px;vertical-align:1px}',
    '#psBar.is-done .ps-qnow{background:linear-gradient(145deg,#bff0d8,#3fbf8f);color:#04301f}',
    '.ps-bar-go{margin-left:auto;color:#d4af37;font-weight:900;font-size:16px;flex:0 0 auto;padding-left:6px;line-height:1}',

    '#psOv{position:fixed;inset:0;top:0;right:0;bottom:0;left:0;z-index:2147482000;display:flex;align-items:flex-end;justify-content:center;background:rgba(3,18,15,.66);-webkit-backdrop-filter:blur(2px);backdrop-filter:blur(2px);padding:0;font-family:' + FONT + ';color:#15231f;box-sizing:border-box}',
    '#psOv[hidden]{display:none !important}',
    '#psOv *{box-sizing:border-box}',
    '.ps-sheet{width:100%;max-width:460px;max-height:92vh;max-height:92dvh;overflow-y:auto;-webkit-overflow-scrolling:touch;background:#fbf7ee;border:1px solid rgba(212,175,55,.65);border-bottom:0;border-radius:22px 22px 0 0;box-shadow:0 -14px 44px rgba(0,0,0,.4);animation:psUp .22s cubic-bezier(.2,.8,.25,1);outline:none}',
    '@keyframes psUp{from{transform:translateY(28px);opacity:.55}to{transform:none;opacity:1}}',
    '.ps-head{position:relative;display:flex;align-items:flex-start;gap:10px;padding:15px 15px 13px;background:linear-gradient(135deg,#06211c 0%,#0d3b34 58%,#155247 100%);border-bottom:1px solid rgba(212,175,55,.55);border-radius:22px 22px 0 0;color:#fff}',
    '.ps-head-ic{font-size:24px;line-height:1;flex:0 0 auto;filter:drop-shadow(0 2px 5px rgba(212,175,55,.3))}',
    '.ps-head-tx{flex:1;min-width:0}',
    '.ps-head-title{margin:0;font-size:16.5px;font-weight:900;letter-spacing:-.02em;color:#fff;line-height:1.3}',
    '.ps-head-sub{margin:2px 0 0;font-size:11.5px;font-weight:700;color:#f7e2ae;line-height:1.4;letter-spacing:-.01em}',
    '.ps-x{flex:0 0 auto;width:32px;height:32px;border-radius:50%;border:1px solid rgba(255,244,210,.45);background:rgba(255,255,255,.08);color:#fff4d2;font-size:14px;font-weight:900;line-height:1;cursor:pointer;display:flex;align-items:center;justify-content:center;padding:0}',
    '.ps-x:focus-visible{outline:2px solid #f7e2ae;outline-offset:2px}',

    '.ps-body{display:grid;gap:10px;padding:12px 13px 16px}',
    '.ps-hero{position:relative;display:flex;align-items:center;gap:11px;padding:13px 14px;border-radius:16px;background:linear-gradient(135deg,#0a2d27 0%,#0d3b34 55%,#155247 100%);border:1px solid rgba(212,175,55,.6);color:#fff;overflow:hidden}',
    '.ps-hero::after{content:"";position:absolute;right:-28px;top:-34px;width:120px;height:120px;border-radius:50%;background:radial-gradient(circle,rgba(212,175,55,.28),rgba(212,175,55,0) 68%);pointer-events:none}',
    '.ps-hero-flame{font-size:34px;line-height:1;flex:0 0 auto;filter:drop-shadow(0 3px 8px rgba(212,175,55,.45))}',
    '.ps-hero-tx{min-width:0;position:relative;z-index:1}',
    '.ps-hero-num{font-size:18px;font-weight:900;letter-spacing:-.02em;line-height:1.25;color:#fff;word-break:keep-all}',
    '.ps-hero-num b{color:#f7e2ae;font-size:26px;font-weight:900;margin-right:2px}',
    '.ps-hero-sub{margin-top:2px;font-size:11.5px;font-weight:700;color:#c7dad3;line-height:1.45;word-break:keep-all}',

    '.ps-card{background:#fff;border:1px solid #e6d3a3;border-radius:16px;padding:12px 13px;box-shadow:0 3px 10px rgba(10,44,35,.05)}',
    '.ps-card-h{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:13px;font-weight:900;letter-spacing:-.02em;color:#15231f}',
    '.ps-card-h small{font-size:11px;font-weight:700;color:#64726c;letter-spacing:0;white-space:nowrap}',
    '.ps-count{font-size:12.5px;font-weight:900;color:#0d3b34;background:#fdf4d8;border:1px solid #e6cf94;border-radius:999px;padding:1px 9px;white-space:nowrap}',
    '.ps-count.is-done{background:linear-gradient(145deg,#bff0d8,#3fbf8f);border-color:#3fbf8f;color:#04301f}',

    '.ps-dots{display:grid;grid-template-columns:repeat(7,1fr);gap:4px;margin-top:10px;text-align:center}',
    '.ps-dcol{display:flex;flex-direction:column;align-items:center;gap:4px}',
    '.ps-dot{width:30px;height:30px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:13px;font-weight:900;background:#f2ece0;border:1.5px solid #e3d9c4;color:#b9ad92;line-height:1}',
    '.ps-dcol.on .ps-dot{background:linear-gradient(145deg,#f7e2ae,#d4af37);border-color:#b8962b;color:#221b00;box-shadow:0 2px 6px rgba(184,150,43,.32)}',
    '.ps-dcol.frozen .ps-dot{background:linear-gradient(145deg,#e8f6ff,#b9dcf2);border-color:#8bbfd9;color:#1d4a60}',
    '.ps-dcol.today .ps-dot{outline:2px solid #0d3b34;outline-offset:1px}',
    '.ps-wd{font-size:10px;font-weight:700;color:#64726c;line-height:1}',
    '.ps-dcol.today .ps-wd{color:#0d3b34;font-weight:900}',

    '.ps-qbar{height:6px;border-radius:999px;background:#efe7d5;overflow:hidden;margin:9px 0 10px}',
    '.ps-qbar i{display:block;height:100%;width:0;border-radius:999px;background:linear-gradient(90deg,#d4af37,#1d6a5b);transition:width .25s ease}',
    '.ps-qlist{display:grid;gap:7px}',
    '.ps-q{display:flex;align-items:center;gap:10px;width:100%;text-align:left;padding:9px 10px;border-radius:12px;border:1px solid #e6cf94;background:#fffaf0;cursor:pointer;font:inherit;font-family:' + FONT + ';color:#15231f;line-height:1.3;margin:0;box-sizing:border-box}',
    '.ps-q:focus-visible{outline:2px solid #0d3b34;outline-offset:1px}',
    '.ps-q-chk{flex:0 0 auto;width:24px;height:24px;border-radius:50%;border:2px solid #c9a24b;background:#fff;display:flex;align-items:center;justify-content:center;font-size:13px;font-weight:900;color:transparent;line-height:1}',
    '.ps-q-ico{flex:0 0 auto;font-size:16px;line-height:1}',
    '.ps-q-tx{flex:1;min-width:0;display:flex;flex-direction:column}',
    '.ps-q-tx b{font-size:12.8px;font-weight:900;letter-spacing:-.02em}',
    '.ps-q-tx small{font-size:10.8px;font-weight:700;color:#64726c;margin-top:1px;line-height:1.3}',
    '.ps-q[aria-checked="true"]{background:#eaf4f0;border-color:#0f7a5a}',
    '.ps-q[aria-checked="true"] .ps-q-chk{background:#0f7a5a;border-color:#0f7a5a;color:#fff}',
    '.ps-q[aria-checked="true"] .ps-q-tx b{color:#0d3b34}',
    '.ps-q:active{transform:translateY(1px)}',
    '.ps-done{margin-top:10px;padding:10px 11px;border-radius:12px;background:linear-gradient(135deg,#0d3b34,#155247);border:1px solid rgba(212,175,55,.7);color:#fff4d2;font-size:12.5px;font-weight:900;letter-spacing:-.02em;line-height:1.45;text-align:center;word-break:keep-all}',
    '.ps-done span{color:#f7e2ae}',
    '.ps-done.ps-pop{animation:psPop2 .38s ease-out}',
    '@keyframes psPop2{0%{transform:scale(.9);opacity:.4}60%{transform:scale(1.03)}100%{transform:scale(1);opacity:1}}',

    '.ps-rev-btns{display:grid;grid-template-columns:1fr 1fr;gap:7px;margin-top:10px}',
    '.ps-btn{display:flex;align-items:center;justify-content:center;gap:4px;padding:10px 8px;border-radius:12px;font:inherit;font-family:' + FONT + ';font-size:12px;font-weight:900;letter-spacing:-.02em;line-height:1.25;cursor:pointer;text-decoration:none;text-align:center;border:1px solid #0d3b34;background:#fff;color:#0d3b34;word-break:keep-all;margin:0}',
    '.ps-btn:focus-visible{outline:2px solid #0d3b34;outline-offset:2px}',
    '.ps-btn.gold{border-color:#b8962b;background:linear-gradient(145deg,#f7e2ae,#d4af37);color:#221b00}',
    '.ps-btn.ghost{background:#fffaf0;border-color:#c9a24b;color:#5a4410}',
    '.ps-btn.wide{width:100%;padding:11px}',
    '.ps-btn:active{transform:translateY(1px)}',
    '.ps-note{margin:8px 0 0;font-size:10.5px;font-weight:700;color:#64726c;line-height:1.5;word-break:keep-all}',

    '.ps-pill{font-size:11px;font-weight:900;color:#0d3b34;background:#eaf4f0;border:1px solid #9fd0bd;border-radius:999px;padding:2px 9px;white-space:nowrap}',
    '.ps-pill.used{background:#eef0f2;border-color:#c9d0d6;color:#5c6a73}',
    '.ps-ice-sub{margin:7px 0 0;font-size:11.5px;font-weight:700;color:#4b5b55;line-height:1.55;word-break:keep-all}',
    '.ps-ice-sub b{color:#0d3b34}',

    '.ps-share-txt{margin-top:9px;padding:10px 11px;border-radius:12px;background:#f4efe6;border:1px dashed #c9a24b;font-size:12.3px;font-weight:800;color:#15231f;line-height:1.45;word-break:keep-all;user-select:text;-webkit-user-select:text}',
    '.ps-share .ps-btn{margin-top:8px}',
    '.ps-foot{margin:2px 2px 0;font-size:10.5px;font-weight:700;color:#64726c;text-align:center;line-height:1.5;word-break:keep-all}',

    '@media (min-width:560px){#psOv{align-items:center;padding:18px}.ps-sheet{border-bottom:1px solid rgba(212,175,55,.65);border-radius:22px;animation:psPop .2s ease-out}@keyframes psPop{from{transform:translateY(10px) scale(.98);opacity:0}to{transform:none;opacity:1}}}',
    '@media (max-width:360px){.ps-rev-btns{grid-template-columns:1fr}.ps-bar-in{font-size:12px;padding:7px 12px}}',
    '@media (prefers-reduced-motion:reduce){.ps-sheet,.ps-done.ps-pop{animation:none}.ps-qbar i{transition:none}}'
  ].join('\n');

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }

  function injectStyle() {
    if (document.getElementById('psStyle')) return;
    var st = document.createElement('style');
    st.id = 'psStyle';
    st.textContent = CSS;
    (document.head || document.documentElement).appendChild(st);
  }

  /* ── 1줄 슬림 스트릭 바 (header.topbar 바로 아래) ─────── */
  function buildBar() {
    if (document.getElementById('psBar')) return true;
    var topbar = document.querySelector('header.topbar');
    if (!topbar) return false;
    var bar = document.createElement('div');
    bar.id = 'psBar';
    bar.setAttribute('role', 'button');
    bar.setAttribute('tabindex', '0');
    bar.setAttribute('aria-haspopup', 'dialog');
    bar.setAttribute('data-app', app);
    bar.innerHTML = '<div class="ps-bar-in">' +
      '<span class="ps-flame" aria-hidden="true">🔥</span>' +
      '<b class="ps-day" id="psBarDay"></b>' +
      '<span class="ps-sep" aria-hidden="true">·</span>' +
      '<span class="ps-qtxt">오늘의 3분 퀘스트 <b class="ps-qnow" id="psBarQ"></b></span>' +
      '<span class="ps-bar-go" aria-hidden="true">›</span>' +
      '</div>';
    topbar.insertAdjacentElement('afterend', bar);
    bar.addEventListener('click', openModal);
    bar.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') { e.preventDefault(); openModal(); }
    });
    return true;
  }

  function refreshBar() {
    var bar = document.getElementById('psBar');
    if (!bar) return;
    var t = todayStr();
    var n = currentStreak(t);
    var d = questCount(t);
    var dayEl = document.getElementById('psBarDay');
    var qEl = document.getElementById('psBarQ');
    if (dayEl) dayEl.textContent = n + '일차';
    if (qEl) qEl.textContent = d === 3 ? '3/3 ✓' : d + '/3';
    bar.classList.toggle('is-done', d === 3);
    bar.setAttribute('aria-label', '연속 학습 스트릭 ' + n + '일차 · 오늘의 3분 퀘스트 ' + d + '/3 · 눌러서 열기');
  }

  /* 첫 화면(홈)이 가려지면 바도 숨긴다 (상세 화면 진입 시) */
  var hvObs = null, hvWatched = null, bodyObs = null;
  function syncBarVisibility() {
    var bar = document.getElementById('psBar');
    if (!bar) return;
    var hv = document.getElementById('homeView');
    var hide = !!(hv && hv.hidden);
    bar.hidden = hide;
  }
  function watchHome() {
    if (app === 'pass') {
      var hb = document.getElementById('homeBody');
      if (hb && !bodyObs && window.MutationObserver) {
        bodyObs = new MutationObserver(syncBarVisibility);
        bodyObs.observe(hb, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] });
      }
      syncBarVisibility();
      return;
    }
    var hv = document.getElementById('homeView');
    if (hv && hv !== hvWatched && window.MutationObserver) {
      if (hvObs) hvObs.disconnect();
      hvWatched = hv;
      hvObs = new MutationObserver(syncBarVisibility);
      hvObs.observe(hv, { attributes: true, attributeFilter: ['hidden'] });
    }
    syncBarVisibility();
  }

  /* ── 드로어(모달) ─────────────────────────────────────── */
  function ensureModal() {
    var ov = document.getElementById('psOv');
    if (ov) return ov;
    ov = document.createElement('div');
    ov.id = 'psOv';
    ov.hidden = true;
    ov.setAttribute('role', 'dialog');
    ov.setAttribute('aria-modal', 'true');
    ov.setAttribute('aria-labelledby', 'psTitle');
    ov.innerHTML = '<div class="ps-sheet" id="psSheet" tabindex="-1"></div>';
    document.body.appendChild(ov);
    ov.addEventListener('click', onModalClick);
    return ov;
  }

  function modalHTML(celebrate) {
    var t = todayStr();
    var n = currentStreak(t);
    var done = questCount(t);
    var todayDone = attended(t);
    var avail = freezeAvailable(t);
    var y = addDays(t, -1);
    var gap = state.last ? diffDays(state.last, t) : NaN;

    /* 히어로 */
    var heroNum = n > 0 ? '<b>' + n + '</b>일 연속 학습 중!' : '오늘 첫 불꽃을 켜 볼까요?';
    var heroSub;
    if (n > 0) {
      heroSub = todayDone
        ? '오늘 출석 완료! 내일도 이어서 불꽃을 키워 보세요.'
        : (gap === 2 ? '어제는 놓쳤지만 얼음 보호권이 있어요. 오늘 퀘스트를 체크하면 연속 기록이 이어져요.' : '오늘의 3분 퀘스트를 하나라도 체크하면 오늘 출석이 확정돼요.');
    } else {
      heroSub = '아래 3분 퀘스트를 하나 체크하면 오늘부터 1일차 불꽃이 시작돼요.';
    }

    /* 최근 7일 출석 점 (오늘 기준 7칸) */
    var dots = '';
    for (var i = -6; i <= 0; i++) {
      var ds = addDays(t, i);
      var dd = parse(ds);
      var on = attended(ds);
      var fz = state.frozen.indexOf(ds) !== -1;
      var cls = 'ps-dcol' + (on ? ' on' : '') + (!on && fz ? ' frozen' : '') + (i === 0 ? ' today' : '');
      var glyph = on ? '🔥' : (fz ? '🧊' : '');
      var lab = on ? '출석' : (fz ? '얼음 보호' : '미출석');
      dots += '<div class="' + cls + '" aria-label="' + ds + ' ' + lab + '"><span class="ps-dot" aria-hidden="true">' + glyph + '</span><span class="ps-wd" aria-hidden="true">' + WD[dd.getDay()] + '</span></div>';
    }

    /* 오늘의 3분 퀘스트 */
    var qhtml = '';
    for (var j = 0; j < QUESTS.length; j++) {
      var q = QUESTS[j];
      var qon = questOn(t, q.id);
      qhtml += '<button type="button" class="ps-q" data-ps-q="' + q.id + '" role="checkbox" aria-checked="' + (qon ? 'true' : 'false') + '">' +
        '<span class="ps-q-chk" aria-hidden="true">✓</span>' +
        '<span class="ps-q-ico" aria-hidden="true">' + q.ico + '</span>' +
        '<span class="ps-q-tx"><b>' + q.t + '</b><small>' + q.s + '</small></span>' +
        '</button>';
    }

    /* 얼음 보호권 안내 */
    var iceNote = '';
    if (state.frozen.indexOf(y) !== -1) {
      iceNote = '어제는 얼음 보호권으로 연속 기록을 지켰어요!';
    } else if (gap === 2 && avail) {
      iceNote = '어제를 놓쳤어요. 오늘 퀘스트를 체크하면 얼음 보호권이 자동으로 연속 기록을 지켜 드려요.';
    }

    /* 도전장 1줄 문구 */
    var shareTxt = n > 0
      ? '🔥 나 ' + n + '일 연속 공부 중! ' + CFG.name + ' — 오늘의 3분 퀘스트 완료 💪'
      : '🔥 나 오늘부터 연속 공부 시작! ' + CFG.name + ' — 3분 퀘스트 도전 💪';

    var rToday = reviewToday(t);

    return '' +
      '<div class="ps-head">' +
        '<span class="ps-head-ic" aria-hidden="true">🔥</span>' +
        '<div class="ps-head-tx">' +
          '<h2 class="ps-head-title" id="psTitle">연속 학습 스트릭</h2>' +
          '<p class="ps-head-sub">' + esc(CFG.name) + ' · 하루 3분이면 불꽃이 이어져요</p>' +
        '</div>' +
        '<button type="button" class="ps-x" id="psClose" aria-label="닫기">✕</button>' +
      '</div>' +
      '<div class="ps-body">' +

        '<div class="ps-hero">' +
          '<span class="ps-hero-flame" aria-hidden="true">🔥</span>' +
          '<div class="ps-hero-tx">' +
            '<div class="ps-hero-num">' + heroNum + '</div>' +
            '<div class="ps-hero-sub">' + heroSub + '</div>' +
          '</div>' +
        '</div>' +

        '<div class="ps-card ps-week">' +
          '<div class="ps-card-h"><span>📊 최근 7일 출석</span><small>오늘 포함 7칸</small></div>' +
          '<div class="ps-dots" role="group" aria-label="최근 7일 출석 점">' + dots + '</div>' +
        '</div>' +

        '<div class="ps-card ps-quest">' +
          '<div class="ps-card-h"><span>🎯 오늘의 3분 퀘스트</span><b class="ps-count' + (done === 3 ? ' is-done' : '') + '" id="psQCount">' + (done === 3 ? '3/3 ✓' : done + '/3') + '</b></div>' +
          '<div class="ps-qbar" aria-hidden="true"><i style="width:' + Math.round(done / 3 * 100) + '%"></i></div>' +
          '<div class="ps-qlist">' + qhtml + '</div>' +
          (done === 3 ? '<div class="ps-done' + (celebrate ? ' ps-pop' : '') + '">🎉 오늘의 3분 퀘스트 완료! <span>연속 기록이 확정됐어요.</span></div>' : '') +
        '</div>' +

        '<div class="ps-card ps-review">' +
          '<div class="ps-card-h"><span>🔁 오답 복습</span><small>오늘 ' + rToday + '개 · 총 ' + state.reviewed + '개</small></div>' +
          '<div class="ps-rev-btns">' +
            '<button type="button" class="ps-btn ghost" id="psReviewDone">✅ 틀린 문제 복습함 +1</button>' +
            '<a class="ps-btn gold" id="psReviewGo" href="' + esc(CFG.reviewHref) + '">복습하러 가기 ›</a>' +
          '</div>' +
          '<p class="ps-note">이 앱의 ' + esc(CFG.reviewWhere) + ' 바로 열기 · 복습함 버튼을 누르면 오늘의 퀘스트 ②도 함께 체크돼요.</p>' +
        '</div>' +

        '<div class="ps-card ps-ice">' +
          '<div class="ps-card-h"><span>🧊 얼음 보호권</span><b class="ps-pill' + (avail ? '' : ' used') + '">' + (avail ? '이번 주 사용 가능' : '이번 주 사용 완료') + '</b></div>' +
          '<p class="ps-ice-sub">하루를 놓쳐도 연속 기록을 주 1회 한 번 지켜 드려요. 매주 월요일에 새로 채워져요.' + (iceNote ? ' <b>' + iceNote + '</b>' : '') + '</p>' +
        '</div>' +

        '<div class="ps-card ps-share">' +
          '<div class="ps-card-h"><span>📣 도전장</span><small>1줄 공유 문구</small></div>' +
          '<div class="ps-share-txt" id="psShareTxt">' + esc(shareTxt) + '</div>' +
          '<button type="button" class="ps-btn gold wide" id="psShareCopy">📋 도전장 복사</button>' +
        '</div>' +

        '<p class="ps-foot">🔒 기록은 이 기기 브라우저(localStorage)에만 저장되고 외부로 전송되지 않아요.</p>' +
      '</div>';
  }

  function renderModal(celebrate) {
    var ov = ensureModal();
    var sh = document.getElementById('psSheet');
    if (sh) sh.innerHTML = modalHTML(!!celebrate);
    return ov;
  }

  var lastFocus = null, prevBodyOv = null;

  function onEsc(e) {
    if (e.key === 'Escape' || e.keyCode === 27) { e.preventDefault(); closeModal(); }
  }

  function openModal() {
    var ov = ensureModal();
    renderModal(false);
    ov.hidden = false;
    lastFocus = document.activeElement;
    try { prevBodyOv = document.body.style.overflow; document.body.style.overflow = 'hidden'; } catch (e) {}
    document.addEventListener('keydown', onEsc);
    var x = document.getElementById('psClose');
    if (x) { try { x.focus({ preventScroll: true }); } catch (e) {} }
  }

  function closeModal() {
    var ov = document.getElementById('psOv');
    if (!ov || ov.hidden) return;
    ov.hidden = true;
    try { document.body.style.overflow = prevBodyOv || ''; } catch (e) {}
    document.removeEventListener('keydown', onEsc);
    refreshBar();
    if (lastFocus && lastFocus.focus) { try { lastFocus.focus({ preventScroll: true }); } catch (e) {} }
  }

  function copyText(text, cb) {
    function fallback() {
      var ok = false;
      try {
        var ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.top = '-1000px';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        ta.setSelectionRange(0, text.length);
        ok = document.execCommand('copy');
        document.body.removeChild(ta);
      } catch (e) { ok = false; }
      cb(!!ok);
    }
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        navigator.clipboard.writeText(text).then(function () { cb(true); }, fallback);
      } else fallback();
    } catch (e) { fallback(); }
  }

  function onModalClick(e) {
    var ov = document.getElementById('psOv');
    if (!ov) return;
    if (e.target === ov) { closeModal(); return; }
    var t = e.target;
    if (!t || !t.closest) return;

    if (t.closest('#psClose')) { closeModal(); return; }

    var qbtn = t.closest('[data-ps-q]');
    if (qbtn) {
      var id = qbtn.getAttribute('data-ps-q');
      var today = todayStr();
      var d = day(today);
      var turningOn = !d[id];
      d[id] = turningOn;
      if (turningOn) ensureAttendance();
      save();
      var done = questCount(today);
      var celebrate = turningOn && done === 3;
      refreshBar();
      renderModal(celebrate);
      var again = document.querySelector('#psOv [data-ps-q="' + id + '"]');
      if (again) { try { again.focus({ preventScroll: true }); } catch (e2) {} }
      return;
    }

    if (t.closest('#psReviewDone')) {
      var before = questCount(todayStr());
      bumpReview();
      var after = questCount(todayStr());
      refreshBar();
      renderModal(after === 3 && before < 3);
      var rd = document.getElementById('psReviewDone');
      if (rd) { try { rd.focus({ preventScroll: true }); } catch (e3) {} }
      return;
    }

    if (t.closest('#psReviewGo')) {
      if (CFG.reviewSel) {
        var target = document.querySelector(CFG.reviewSel);
        if (target) {
          e.preventDefault();
          closeModal();
          window.setTimeout(function () { try { target.click(); } catch (e4) {} }, 50);
        }
      }
      return; /* CFG.reviewSel 이 없거나 대상이 없으면 href 로 이동 */
    }

    if (t.closest('#psShareCopy')) {
      var box = document.getElementById('psShareTxt');
      if (!box) return;
      copyText(box.textContent, function (ok) {
        var b = document.getElementById('psShareCopy');
        if (!b) return;
        var old = b.getAttribute('data-old') || '📋 도전장 복사';
        b.setAttribute('data-old', old);
        b.textContent = ok ? '✅ 복사됨! 단톡방에 붙여넣어 보세요' : '복사가 안 되면 문구를 길게 눌러 선택하세요';
        window.setTimeout(function () { if (b.isConnected) b.textContent = old; }, 2600);
      });
      return;
    }
  }

  /* ── 시작 ─────────────────────────────────────────────── */
  var started = false;
  function init() {
    if (started || window.__passStreakLoaded) return;
    started = true;
    window.__passStreakLoaded = true;
    injectStyle();
    var ok = buildBar();
    if (!ok) {
      /* topbar 가 아직 없으면 DOM 파싱 뒤 한 번 더 시도 */
      window.setTimeout(function () { buildBar(); refreshBar(); watchHome(); }, 300);
      document.addEventListener('DOMContentLoaded', function () { buildBar(); refreshBar(); watchHome(); });
    }
    refreshBar();
    watchHome();
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) { refreshBar(); if (isOpen()) renderModal(false); }
    });
    window.addEventListener('focus', function () { refreshBar(); });
    window.addEventListener('storage', function (e) {
      if (e && e.key === KEY) { state = load(); refreshBar(); if (isOpen()) renderModal(false); }
    });
  }
  function isOpen() {
    var ov = document.getElementById('psOv');
    return !!(ov && !ov.hidden);
  }

  window.PassStreak = {
    version: VERSION,
    app: app,
    key: KEY,
    open: openModal,
    close: closeModal,
    getState: function () { return JSON.parse(JSON.stringify(state)); }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
