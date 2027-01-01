/*!
 * 🎮 금융자격증4종 합격 캠퍼스 — 학습 게임 허브 (wangpro.kr/kofia/game-hub.html · 2026-12-29)
 * ---------------------------------------------------------------------------
 * 1호 MVP — 「자격증 공부 게임화 3종 세트」
 *   ① 🔥 연속 출석 + 🛡️ 얼음 방패  — 하루 3문제 풀면 연속 +1일 · 7일 연속 달성일 보상 2배(+100P)
 *                                    · 주 1회 얼음 방패 자동 지급(하루 빠져도 연속 유지)
 *   ② ⚔️ 오답 보스전                — 틀린 문항은 오답 뱅크(localStorage)에 자동 저장
 *                                    · 오답 5개↑ 진짜 보스전(오답 5~7문항) / 언제든 연습 모드
 *                                    · 내 HP 3칸 vs 보스 HP N칸 · 정답=공격 · 3연속=크리티컬(2 데미지)
 *                                    · 오답=보스 반격 · 격파 시 승리 배지 + 포인트 폭발
 *   ③ ⚡ 60초 타임어택               — 60초 카운트다운 · 기본 10점 + 속도 0~5점 + 콤보 0~5점
 *                                    · BEST SCORE 갱신 · 결과 카드 복사
 * · 문제: predict100.js (window.KOFIA_PREDICT100 · 100% 자체 제작 100문항) 재사용
 * · 저장: localStorage 전용 — 'kofia.game.v1' + 예측 보드 학습 포인트 지갑 'kofia.p100.v2' · 외부 전송 0
 * · 무료 학습 포인트(P) 전용 — 현금화·환전·경품 없음 · 로그인 0 · 서버비 0
 * · 모든 집계는 0부터 시작 (허위 참여자 수 0 · 시드 0)
 */
(function () {
  'use strict';
  var D = window.KOFIA_PREDICT100;
  if (!D || !D.items || !D.items.length) return;

  var ITEMS = D.items;
  var BYID = {};
  for (var i0 = 0; i0 < ITEMS.length; i0++) BYID[ITEMS[i0].id] = ITEMS[i0];
  var EXAM = {};
  (D.exams || []).forEach(function (e) { EXAM[e.key] = e; });

  var GKEY = 'kofia.game.v1';
  var PKEY = 'kofia.p100.v2';
  var MIN_BOSS = 5, MAX_BOSS = 7, MY_HP = 3, DAILY_NEED = 3;
  var DAILY_P = 50, SEVEN_MULT = 2;
  var BOSS_P = 100, BOSS_CRIT_P = 20, PRACTICE_P = 30, PRACTICE_CRIT_P = 10;
  var SPEED_SECONDS = 60;
  var SHIELD_CAP = 2;

  /* ---------- 유틸 ---------- */
  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function fmt(n) { return Number(n).toLocaleString('ko-KR'); }
  function num(v, def) { return (typeof v === 'number' && isFinite(v)) ? Math.max(0, Math.floor(v)) : def; }
  function nowISO() { return new Date().toISOString(); }
  function kstToday() {
    var d = new Date(Date.now() + 9 * 3600 * 1000);
    return d.getUTCFullYear() + '-' + pad2(d.getUTCMonth() + 1) + '-' + pad2(d.getUTCDate());
  }
  function addDays(ymd, n) {
    var p = String(ymd || '').split('-');
    if (p.length !== 3 || isNaN(+p[0])) return '';
    var d = new Date(Date.UTC(+p[0], (+p[1]) - 1, +p[2]) + n * 86400000);
    return d.getUTCFullYear() + '-' + pad2(d.getUTCMonth() + 1) + '-' + pad2(d.getUTCDate());
  }
  function isoWeekKey(ymd) {
    var p = String(ymd).split('-');
    var d = new Date(Date.UTC(+p[0], (+p[1]) - 1, +p[2]));
    var day = d.getUTCDay() || 7;
    d.setUTCDate(d.getUTCDate() + 4 - day);
    var y = d.getUTCFullYear();
    var yearStart = new Date(Date.UTC(y, 0, 1));
    var wk = Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
    return y + '-W' + pad2(wk);
  }
  function stars(n) { var s = ''; for (var i = 0; i < n; i++) s += '★'; return s; }
  function shuffle(a) {
    var arr = a.slice();
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = arr[i]; arr[i] = arr[j]; arr[j] = t;
    }
    return arr;
  }
  function diffCls(d) { return d === '상' ? 'high' : (d === '중' ? 'mid' : 'low'); }
  function examTag(q) {
    var em = EXAM[q.exam] || { icon: '🎯', name: q.examName || q.exam };
    return '<span class="gh-tag">' + em.icon + ' ' + esc(em.name) + '</span>';
  }

  var toastTimer = null;
  function toast(msg, ms) {
    var t = $('ghToast');
    if (!t) return;
    t.textContent = msg; t.hidden = false;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.hidden = true; }, ms || 3200);
  }

  /* ---------- 예측 보드 학습 포인트(P) 지갑 (kofia.p100.v2 공유) ---------- */
  function p100Fresh() {
    return {
      v: 2, points: 1000, solved: {}, votes: {},
      streak: 0, best: 0, stake: 50,
      today: { d: kstToday(), ids: [], rewarded: false },
      filter: 'all', pos: 0
    };
  }
  function loadP100() {
    var s = null;
    try { s = JSON.parse(localStorage.getItem(PKEY) || 'null'); } catch (e) { s = null; }
    if (!s || typeof s !== 'object' || s.v !== 2) s = p100Fresh();
    if (typeof s.points !== 'number' || !isFinite(s.points)) s.points = 1000;
    s.points = Math.max(0, Math.floor(s.points));
    if (!s.solved || typeof s.solved !== 'object') s.solved = {};
    return s;
  }
  function addPoints(n) {
    var s = loadP100();
    s.points = Math.max(0, s.points + Math.floor(n || 0));
    try { localStorage.setItem(PKEY, JSON.stringify(s)); } catch (e) {}
    return s.points;
  }

  /* ---------- 게임 상태 (kofia.game.v1) ---------- */
  function freshGame() {
    return {
      v: 1, streak: 0, bestStreak: 0, lastDone: null,
      today: { d: kstToday(), ids: [] },
      shields: 0, shieldWeek: null, shieldMap: {},
      wrong: {}, cleared: {},
      bossWins: 0, bossCrits: 0,
      speedPlays: 0, bestSpeed: 0, bestCombo: 0,
      sevenDays: 0, dailyDone: 0,
      ch: { sent: 0, plays: 0, wins: 0, draws: 0, losses: 0 },
      lastPick: {}
    };
  }
  function loadGame() {
    var s = null;
    try { s = JSON.parse(localStorage.getItem(GKEY) || 'null'); } catch (e) { s = null; }
    if (!s || typeof s !== 'object' || s.v !== 1) return freshGame();
    var f = freshGame();
    s.streak = num(s.streak, 0);
    s.bestStreak = Math.max(num(s.bestStreak, 0), s.streak);
    s.lastDone = (typeof s.lastDone === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s.lastDone)) ? s.lastDone : null;
    if (!s.today || typeof s.today !== 'object' || typeof s.today.d !== 'string' || !Array.isArray(s.today.ids)) {
      s.today = { d: kstToday(), ids: [] };
    }
    s.shields = Math.min(SHIELD_CAP, num(s.shields, 0));
    s.shieldWeek = typeof s.shieldWeek === 'string' ? s.shieldWeek : null;
    if (!s.shieldMap || typeof s.shieldMap !== 'object') s.shieldMap = {};
    if (!s.wrong || typeof s.wrong !== 'object') s.wrong = {};
    if (!s.cleared || typeof s.cleared !== 'object') s.cleared = {};
    s.bossWins = num(s.bossWins, 0);
    s.bossCrits = num(s.bossCrits, 0);
    s.speedPlays = num(s.speedPlays, 0);
    s.bestSpeed = num(s.bestSpeed, 0);
    s.bestCombo = num(s.bestCombo, 0);
    s.sevenDays = num(s.sevenDays, 0);
    s.dailyDone = num(s.dailyDone, 0);
    if (!s.ch || typeof s.ch !== 'object') s.ch = { sent: 0, plays: 0, wins: 0, draws: 0, losses: 0 };
    s.ch.sent = num(s.ch.sent, 0); s.ch.plays = num(s.ch.plays, 0);
    s.ch.wins = num(s.ch.wins, 0); s.ch.draws = num(s.ch.draws, 0); s.ch.losses = num(s.ch.losses, 0);
    if (!s.lastPick || typeof s.lastPick !== 'object' || Array.isArray(s.lastPick)) s.lastPick = {};
    return s;
  }
  function save() {
    state.updated = nowISO();
    try { localStorage.setItem(GKEY, JSON.stringify(state)); } catch (e) {}
  }

  var state = null;

  /* ---------- 오답 뱅크 ---------- */
  function wrongIds() {
    var out = [];
    for (var id in state.wrong) {
      if (Object.prototype.hasOwnProperty.call(state.wrong, id) && BYID[id]) out.push(id);
    }
    return out;
  }
  function wrongCount() { return wrongIds().length; }
  function addWrong(id, my) {
    if (!BYID[id]) return;
    var cur = state.wrong[id];
    state.wrong[id] = { n: cur ? num(cur.n, 1) + 1 : 1, at: nowISO(), src: (cur && cur.src) ? cur.src : 'game', my: (typeof my === 'number') ? my : ((cur && typeof cur.my === 'number') ? cur.my : null) };
  }
  function clearWrong(id) {
    if (state.wrong[id]) delete state.wrong[id];
    state.cleared[id] = nowISO();
  }
  function mergePredictWrong() {
    var w = loadP100(), n = 0;
    if (w.solved && typeof w.solved === 'object') {
      for (var id in w.solved) {
        if (!Object.prototype.hasOwnProperty.call(w.solved, id)) continue;
        var r = w.solved[id];
        if (r && r.ok === false && BYID[id] && !state.wrong[id] && !state.cleared[id]) {
          state.wrong[id] = { n: 1, at: nowISO(), src: 'predict' };
          n++;
        }
      }
    }
    return n;
  }

  /* ---------- 연속 출석 + 얼음 방패 ---------- */
  function ensureToday() {
    var t = kstToday();
    if (!state.today || state.today.d !== t) state.today = { d: t, ids: [] };
  }
  function ensureWeeklyShield() {
    var wk = isoWeekKey(kstToday());
    if (state.shieldWeek !== wk) {
      state.shieldWeek = wk;
      var before = state.shields;
      state.shields = Math.min(SHIELD_CAP, state.shields + 1);
      return state.shields > before;
    }
    return false;
  }
  /* fromYmd 다음날 ~ toYmd 전날까지의 빠진 날을 얼음 방패로 메운다. */
  function coverMissed(fromYmd, toYmd) {
    var d = addDays(fromYmd, 1), used = 0;
    while (d && d < toYmd) {
      if (!state.shieldMap[d]) {
        if (state.shields > 0) { state.shields--; state.shieldMap[d] = true; used++; }
        else return { ok: false, used: used };
      }
      d = addDays(d, 1);
    }
    return { ok: true, used: used };
  }
  function reconcile() {
    ensureToday();
    if (!state.lastDone || state.lastDone >= state.today.d) return null;
    var r = coverMissed(state.lastDone, state.today.d);
    if (!r.ok) {
      if (state.streak > 0) { state.streak = 0; return { broken: true, used: r.used }; }
      return null;
    }
    return { broken: false, used: r.used };
  }
  function completeDay() {
    var today = kstToday();
    var prev = state.lastDone;
    var streak;
    if (!prev) streak = 1;
    else if (prev === today) return null;
    else {
      var r = coverMissed(prev, today);
      streak = r.ok ? state.streak + 1 : 1;
    }
    state.streak = streak;
    state.lastDone = today;
    state.dailyDone = num(state.dailyDone, 0) + 1;
    if (streak > state.bestStreak) state.bestStreak = streak;
    var seven = (streak % 7 === 0);
    var reward = seven ? DAILY_P * SEVEN_MULT : DAILY_P;
    if (seven) state.sevenDays = num(state.sevenDays, 0) + 1;
    addPoints(reward);
    return { streak: streak, reward: reward, seven: seven };
  }
  function dailyToast(res) {
    if (!res) return '';
    if (res.seven) return '🔥 ' + res.streak + '일 연속 달성! 오늘 보상 2배 +' + res.reward + 'P';
    return '🔥 오늘의 3문제 완료! 연속 ' + res.streak + '일 · +' + res.reward + 'P';
  }
  /* 어느 모드에서든 1문제 채점될 때마다 호출 — 오늘 푼 distinct 문항 수로 연속 출석 판정 */
  function recordAnswer(id, ok, opt) {
    ensureToday();
    if (state.today.ids.indexOf(id) < 0) state.today.ids.push(id);
    if (typeof opt === 'number') { if (!state.lastPick || typeof state.lastPick !== 'object') state.lastPick = {}; state.lastPick[id] = opt; }
    if (!ok) addWrong(id, opt);
    var res = null;
    if (state.today.ids.length >= DAILY_NEED && state.lastDone !== state.today.d) res = completeDay();
    save();
    return res;
  }

  /* ---------- HUD ---------- */
  function daysToSeven(streak) {
    if (streak <= 0) return 7;
    var rem = 7 - (streak % 7);
    return rem === 0 ? 7 : rem;
  }
  function renderHub() {
    ensureToday();
    var today = kstToday();
    var todayN = Math.min(DAILY_NEED, state.today.ids.length);
    var doneToday = state.lastDone === today;
    var wc = wrongCount();
    var w = loadP100();

    if ($('ghStreak')) $('ghStreak').textContent = state.streak + '일';
    if ($('ghStreakSub')) $('ghStreakSub').textContent = '최고 ' + state.bestStreak + '일 · 오늘 ' + todayN + '/3' + (doneToday ? ' 완료' : '');
    if ($('ghShield')) $('ghShield').textContent = state.shields + '개';
    if ($('ghShieldSub')) $('ghShieldSub').textContent = state.shields > 0 ? '하루 빠져도 연속 유지' : '다음 주 자동 지급';
    if ($('ghWrong')) $('ghWrong').textContent = wc + '개';
    if ($('ghWrongSub')) $('ghWrongSub').textContent = wc >= MIN_BOSS ? '🔥 진짜 보스전 오픈!' : ('보스전 오픈까지 ' + (MIN_BOSS - wc) + '개');
    if ($('ghPoints')) $('ghPoints').textContent = fmt(w.points) + ' P';
    if ($('ghBest')) $('ghBest').textContent = state.bestSpeed + '점';
    if ($('ghBestSub')) $('ghBestSub').textContent = '최고 콤보 ' + state.bestCombo + '연속 · 플레이 ' + state.speedPlays + '회';

    if ($('bossStatus')) {
      $('bossStatus').textContent = wc >= MIN_BOSS
        ? '🔥 진짜 오답 보스전 오픈! 오답 ' + wc + '개 중 ' + Math.min(MAX_BOSS, wc) + '문항과 대결'
        : '📚 쌓인 오답 ' + wc + '개 · 오답 5개부터 진짜 보스전 (지금은 연습 모드)';
    }
    if ($('bossStart')) $('bossStart').textContent = wc >= MIN_BOSS ? '⚔️ 오답 보스전 시작' : '⚔️ 오답 보스전 · 연습 모드 입장';
    if ($('bossMeta')) $('bossMeta').textContent = '정답 = 공격 · 3연속 정답 = 크리티컬(2 데미지) · 오답 = 보스 반격 · 격파 ' + state.bossWins + '회 · 승리 배지 ' + state.bossWins + '개';

    if ($('dailyStatus')) {
      $('dailyStatus').textContent = (doneToday ? '✅ 오늘 출석 완료 · ' : '') + '🔥 연속 ' + state.streak + '일 · 오늘 ' + todayN + '/3 문제 · 🛡️ 얼음 방패 ' + state.shields + '개';
    }
    if ($('dailyMeta')) {
      $('dailyMeta').textContent = '하루 3문제 +' + DAILY_P + 'P · 7일 연속 달성일 ' + SEVEN_MULT + '배 +' + (DAILY_P * SEVEN_MULT) + 'P · 🛡️ 얼음 방패 주 1회 자동 지급 (하루 빠져도 연속 유지)' + (state.streak > 0 ? ' · 7일 연속까지 ' + daysToSeven(state.streak) + '일' : '');
    }
    if ($('speedStatus')) $('speedStatus').textContent = '🏆 BEST ' + state.bestSpeed + '점 · 플레이 ' + state.speedPlays + '회';
    if ($('chCopyAll')) $('chCopyAll').textContent = '📋 오답 전체 복사 (' + wc + '문항)';
    if ($('chMeta')) {
      var chs = state.ch || {};
      $('chMeta').textContent = '내 오답으로 스터디원에게 도전장 보내기 · 3~15문항 · 보낸 ' + num(chs.sent, 0) + '회 · 받은 전적 ' + num(chs.wins, 0) + '승 ' + num(chs.draws, 0) + '무 ' + num(chs.losses, 0) + '패';
    }
  }

  /* ---------- 무대 ---------- */
  var stageMode = null;
  var battle = null, daily = null, speed = null;

  function openStage(title) {
    var st = $('stage');
    if (!st) return;
    if ($('stageTitle')) $('stageTitle').textContent = title;
    st.hidden = false;
    try { st.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) {}
  }
  function stopSpeed() {
    if (speed) {
      if (speed.timer) { clearInterval(speed.timer); speed.timer = null; }
      if (speed.fbTimer) { clearTimeout(speed.fbTimer); speed.fbTimer = null; }
      speed.done = true;
    }
  }
  function closeStage() {
    stopSpeed();
    stageMode = null; battle = null; daily = null; speed = null;
    chQuiz = null; chBuild = null;
    if (challenge) { challenge = null; chCleanUrl(); }
    chBannerHide();
    if ($('stage')) $('stage').hidden = true;
    if ($('stageBody')) $('stageBody').innerHTML = '';
    renderHub();
  }

  /* ================= ⚔️ 오답 보스전 ================= */
  function heartStr(n, max) {
    var s = '';
    for (var i = 0; i < max; i++) s += '<i class="' + (i < n ? 'on' : 'off') + '">' + (i < n ? '♥' : '♡') + '</i>';
    return s;
  }
  function bossBarStr(hp, max) {
    var s = '';
    for (var i = 0; i < max; i++) s += '<i class="' + (i < hp ? 'on' : '') + '"></i>';
    return s;
  }
  function startBoss() {
    stopSpeed();
    var ids = wrongIds();
    var real = ids.length >= MIN_BOSS;
    var picks, rest;
    if (real) {
      picks = shuffle(ids).slice(0, MAX_BOSS);
    } else {
      picks = shuffle(ids).slice(0, MIN_BOSS);
      rest = shuffle(ITEMS.map(function (q) { return q.id; }).filter(function (id) { return picks.indexOf(id) < 0; }));
      while (picks.length < MIN_BOSS) picks.push(rest.shift());
    }
    battle = {
      real: real,
      qs: picks.map(function (id) { return BYID[id]; }),
      idx: 0, bossMax: picks.length, bossHp: picks.length, myHp: MY_HP,
      combo: 0, maxCombo: 0, crits: 0, correct: 0, answered: 0,
      pick: null, fb: '', fbCls: '', over: false, finished: false, res: null
    };
    stageMode = 'boss';
    openStage(real ? '⚔️ 오답 보스전' : '⚔️ 오답 보스전 · 연습 모드');
    renderBoss();
  }
  function renderBoss() {
    var b = battle;
    if (!b) return;
    var host = $('stageBody');
    if (!host) return;
    if (b.finished) { host.innerHTML = bossResultHtml(); return; }
    var q = b.qs[b.idx], picked = b.pick;
    var h = [];
    h.push('<div class="gh-hp">');
    h.push('<div class="gh-hp-row"><span class="lab">❤️ 내 HP <b class="gh-hp-num">' + b.myHp + '</b> / ' + MY_HP + '</span>' +
      '<span class="gh-hearts" id="bossMyHp" aria-label="내 HP ' + b.myHp + ' / ' + MY_HP + '">' + heartStr(b.myHp, MY_HP) + '</span>' +
      (b.real ? '<span class="gh-tag gh-tag-own gh-hp-side">📚 내 오답</span>' : '<span class="gh-tag gh-hp-side">🎯 연습</span>') + '</div>');
    h.push('<div class="gh-hp-row"><span class="lab">👹 보스 HP <b class="gh-hp-num" id="bossHpNum">' + b.bossHp + '</b> / ' + b.bossMax + '</span>' +
      '<span class="gh-bossbar" id="bossHpBar" role="progressbar" aria-valuemin="0" aria-valuemax="' + b.bossMax + '" aria-valuenow="' + b.bossHp + '" aria-label="보스 HP">' + bossBarStr(b.bossHp, b.bossMax) + '</span></div>');
    h.push('</div>');
    h.push('<div class="gh-qmeta">' + examTag(q) + '<span class="gh-tag">' + esc(q.subject) + '</span>' +
      '<span class="gh-tag gh-tag-' + diffCls(q.diff) + '">난이도 ' + esc(q.diff) + '</span>' +
      '<span class="gh-tag">빈출 ' + stars(q.stars) + '</span>' +
      '<span class="gh-tag">약점 ' + esc(q.code) + '</span>' +
      '<span class="gh-tag">문제 ' + (b.idx + 1) + ' / ' + b.qs.length + '</span></div>');
    h.push('<p class="gh-q">Q. ' + esc(q.q) + '</p>');
    h.push('<div class="gh-opts" id="bossOpts" role="group" aria-label="4지선다 보기">');
    for (var oi = 0; oi < q.opts.length; oi++) {
      var cls = 'gh-opt';
      if (picked !== null) {
        if (oi === q.ans) cls += ' correct';
        else if (oi === picked) cls += ' wrong';
      }
      h.push('<button type="button" class="' + cls + '" data-act="boss-opt" data-opt="' + oi + '"' + (picked !== null ? ' disabled' : '') + '>' +
        '<span class="n">' + (oi + 1) + '</span><span class="t">' + esc(q.opts[oi]) + '</span></button>');
    }
    h.push('</div>');
    if (picked !== null) {
      h.push('<p class="gh-fb ' + b.fbCls + '" id="bossFb" role="status">' + b.fb + '</p>');
      h.push('<div class="gh-explain"><span class="lab">💬 해설 · 정답 ' + (q.ans + 1) + '번</span>' + esc(q.explain) + '</div>');
      h.push('<div class="gh-nextrow"><button type="button" class="gh-btn gh-btn-gold" id="bossNext" data-act="boss-next">' + (b.over ? '🏁 결과 보기' : '다음 문제 ▶') + '</button></div>');
    }
    host.innerHTML = h.join('');
  }
  function bossAnswer(opt) {
    var b = battle;
    if (!b || b.pick !== null || b.over) return;
    var q = b.qs[b.idx];
    var ok = (opt === q.ans);
    b.pick = opt; b.answered++;
    var res = recordAnswer(q.id, ok, opt);
    if (res) b.res = res;
    if (ok) {
      b.correct++; b.combo++;
      if (b.combo > b.maxCombo) b.maxCombo = b.combo;
      var crit = (b.combo >= 3);
      var dmg = crit ? 2 : 1;
      if (crit) b.crits++;
      b.bossHp = Math.max(0, b.bossHp - dmg);
      if (b.real) clearWrong(q.id);
      if (b.bossHp <= 0) {
        b.over = true;
        b.fbCls = 'crit';
        b.fb = '💥 보스 격파! ' + (crit ? '크리티컬 ' : '') + dmg + ' 데미지 — 보스를 쓰러뜨렸습니다!';
      } else if (crit) {
        b.fbCls = 'crit';
        b.fb = '💥 크리티컬! ' + b.combo + '연속 콤보 — 보스 HP −' + dmg;
      } else {
        b.fbCls = 'ok';
        b.fb = '⚔️ 공격 성공! 보스 HP −' + dmg + ' · ' + b.combo + '연속 콤보';
      }
    } else {
      b.combo = 0;
      b.myHp = Math.max(0, b.myHp - 1);
      if (b.myHp <= 0) {
        b.over = true;
        b.fb = '💀 내 HP를 모두 잃었어요 — 보스 반격에 쓰러졌습니다.';
      } else {
        b.fb = '🛡️ 보스 반격! 오답 — 내 HP −1 (남은 HP ' + b.myHp + ')';
      }
      b.fbCls = 'bad';
    }
    save();
    if (res) toast(dailyToast(res), 3600);
    renderBoss();
    renderHub();
  }
  function bossNext() {
    var b = battle;
    if (!b) return;
    if (b.over) { bossFinish(); return; }
    b.idx++; b.pick = null; b.fb = ''; b.fbCls = '';
    renderBoss();
  }
  function bossFinish() {
    var b = battle;
    if (!b || b.finished) return;
    b.finished = true;
    var won = b.bossHp <= 0;
    var pts = 0;
    if (won) {
      state.bossWins = num(state.bossWins, 0) + 1;
      state.bossCrits = num(state.bossCrits, 0) + b.crits;
      pts = (b.real ? BOSS_P : PRACTICE_P) + b.crits * (b.real ? BOSS_CRIT_P : PRACTICE_CRIT_P);
      addPoints(pts);
    }
    save();
    renderHub();
    renderBoss();
    if (won) toast('💥 포인트 폭발! +' + pts + 'P', 3200);
  }
  function bossResultHtml() {
    var b = battle;
    var won = b.bossHp <= 0;
    var h = ['<div class="gh-res">'];
    if (won) {
      var pts = (b.real ? BOSS_P : PRACTICE_P) + b.crits * (b.real ? BOSS_CRIT_P : PRACTICE_CRIT_P);
      h.push('<div class="gh-res-ico">🏆</div>');
      h.push('<p class="gh-res-t">승리! 오답 보스 격파</p>');
      h.push('<p class="gh-res-s">' + (b.real ? '내 오답 ' : '연습 ') + b.qs.length + '문항 보스 격파 — 승리 배지 획득!</p>');
      h.push('<span class="gh-badge-win" id="bossBadge">🏅 승리 배지 · ⚔️ 보스 격파 Lv.' + state.bossWins + '</span>');
      h.push('<p class="gh-res-big" id="bossReward">+' + pts + ' P <small>포인트 폭발!</small></p>');
      h.push('<div class="gh-res-stats">' +
        '<div class="gh-res-stat">정답<b>' + b.correct + ' / ' + b.answered + '</b></div>' +
        '<div class="gh-res-stat">최고 콤보<b>' + b.maxCombo + '연속</b></div>' +
        '<div class="gh-res-stat">크리티컬<b>' + b.crits + '회</b></div>' +
        '<div class="gh-res-stat">획득 포인트<b>+' + pts + ' P</b></div>' +
        '</div>');
      if (!b.real) h.push('<p class="gh-res-note">연습 보스 격파! 오답이 5개 이상 쌓이면 진짜 오답 보스전이 열립니다.</p>');
    } else {
      h.push('<div class="gh-res-ico">💀</div>');
      h.push('<p class="gh-res-t">아깝다! 보스 HP ' + b.bossHp + '칸 남음</p>');
      h.push('<p class="gh-res-s">내 HP를 모두 잃었어요. 틀린 문항은 오답 뱅크에 다시 쌓였습니다 — 한 번 더 도전!</p>');
      h.push('<div class="gh-res-stats">' +
        '<div class="gh-res-stat">정답<b>' + b.correct + ' / ' + b.answered + '</b></div>' +
        '<div class="gh-res-stat">최고 콤보<b>' + b.maxCombo + '연속</b></div>' +
        '<div class="gh-res-stat">남은 보스 HP<b>' + b.bossHp + '칸</b></div>' +
        '<div class="gh-res-stat">획득 포인트<b>0 P</b></div>' +
        '</div>');
    }
    h.push('<div class="gh-res-btns">' +
      '<button type="button" class="gh-btn gh-btn-gold gh-btn-full gh-bigbtn" id="bossCopyWrong" data-act="copy-wrong">📋 오답 전체 복사</button>' +
      '<button type="button" class="gh-btn gh-btn-out gh-btn-full" id="bossToCh" data-act="boss-to-ch">⚔️ 이 문제들로 스터디 도전장 보내기</button>' +
      '<button type="button" class="gh-btn gh-btn-gold" data-act="boss-retry">⚔️ 다시 도전</button>' +
      '<button type="button" class="gh-btn gh-btn-out" data-act="stage-close">닫기</button>' +
      '</div>');
    h.push('</div>');
    return h.join('');
  }

  /* ================= ⚔️ 스터디 오답 보스전 도전장 + 📋 오답 전체 복사 (2026-12-30) ================= */
  var CH_MIN = 3, CH_MAX = 15, CH_SAMPLE = 5, CH_NICK_DEF = '스터디원';
  var CH_APP = '금융자격증4종 합격 캠퍼스';
  var CH_URL = 'https://wangpro.kr/kofia/game-hub.html';
  var challenge = null;   // 지금 풀고 있는 도전장 {ids, qs, from, target}
  var chQuiz = null;      // 진행 중인 도전장/내 점수 매기기/오답 다시 풀기 퀴즈
  var chBuild = null;     // 도전장 만들기 화면 상태 {sel, tab, target, nick, autoT, seed}
  var CH_IDX = {}, CH_N = -1;
  function chIdx() {
    if (CH_N !== ITEMS.length) {
      CH_IDX = {}; CH_N = ITEMS.length;
      for (var i = 0; i < ITEMS.length; i++) CH_IDX[ITEMS[i].id] = i;
    }
    return CH_IDX;
  }

  function chWhere(q) { return String(((q.examName || q.exam || '') + (q.subject ? ' · ' + q.subject : '')) || '문제'); }
  function chCut(s, n) {
    s = String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
    return (n && s.length > n) ? (s.slice(0, n - 1) + '…') : s;
  }
  function chGlyph(i) { return '①②③④⑤'[i] || String((i | 0) + 1); }
  function chCleanNick(s) {
    var t = String(s == null ? '' : s).replace(/[\u0000-\u001f<>"'`]/g, '').replace(/\s+/g, ' ').trim();
    if (!t) t = CH_NICK_DEF;
    return t.slice(0, 12);
  }
  function chVerdict(score, target) { return score > target ? 'win' : (score === target ? 'draw' : 'lose'); }
  function chBaseUrl() { return location.origin + location.pathname; }

  /* ---------- URL 압축 인코딩 (문제 번호 인덱스 · 닉네임 · 목표 점수) ---------- */
  function chBuildUrl(ids, nick, target) {
    var idx = [], M = chIdx();
    for (var i = 0; i < ids.length; i++) { if (M[ids[i]] != null) idx.push(M[ids[i]]); }
    return chBaseUrl() + '?mode=boss&ids=' + idx.join(',') + '&from=' + encodeURIComponent(chCleanNick(nick)) + '&target=' + Math.max(0, Math.floor(target || 0));
  }
  function chParseUrl() {
    var qs = '';
    try { qs = String(location.search || '').replace(/^\?/, ''); } catch (e) { qs = ''; }
    if (!qs) return null;
    var sp = {};
    qs.split('&').forEach(function (kv) {
      if (!kv) return;
      var p = kv.split('=');
      var k = p[0] || '', v = p.slice(1).join('=') || '';
      try { k = decodeURIComponent(k.replace(/\+/g, ' ')); } catch (e1) {}
      try { v = decodeURIComponent(v.replace(/\+/g, ' ')); } catch (e2) {}
      sp[k] = v;
    });
    if (String(sp.mode || '').toLowerCase() !== 'boss') return null;
    var tokens = String(sp.ids || '').split(',');
    var ids = [], dropped = 0;
    for (var i = 0; i < tokens.length; i++) {
      var tk = String(tokens[i] || '').trim();
      if (!tk) continue;
      var q = null;
      if (/^\d+$/.test(tk)) q = ITEMS[parseInt(tk, 10)] || null;
      else if (BYID[tk]) q = BYID[tk];
      if (!q) { dropped++; continue; }
      if (ids.indexOf(q.id) < 0) ids.push(q.id); else dropped++;
    }
    if (ids.length > CH_MAX) { dropped += ids.length - CH_MAX; ids = ids.slice(0, CH_MAX); }
    if (ids.length < CH_MIN) {
      return { ok: false, msg: '도전장 주소에서 문제를 ' + CH_MIN + '문항 이상 찾지 못했어요. 링크가 깨졌거나 없는 문제 번호입니다. 일반 오답 보스전으로 도전해 보세요!' };
    }
    var from = chCleanNick(sp.from);
    var tgt = parseInt(sp.target, 10);
    if (!isFinite(tgt)) tgt = ids.length - 1;
    tgt = Math.max(0, Math.min(ids.length, Math.floor(tgt)));
    return {
      ok: true, ids: ids, qs: ids.map(function (id) { return BYID[id]; }), from: from, target: tgt, dropped: dropped,
      msg: dropped > 0 ? ('⚠️ 도전장에서 찾을 수 없는 문제 ' + dropped + '개를 빼고 ' + ids.length + '문항으로 진행해요.') : ''
    };
  }

  /* ---------- 도전장 배너 ---------- */
  function chBannerShow(html, cls) {
    var b = $('chBanner');
    if (!b) return;
    b.innerHTML = html;
    b.className = 'gh-chbanner' + (cls ? ' ' + cls : '');
    b.hidden = false;
  }
  function chBannerHide() { var b = $('chBanner'); if (b) { b.hidden = true; b.innerHTML = ''; } }
  function chCleanUrl() {
    try { if (location.search && window.history && history.replaceState) history.replaceState(null, '', location.pathname); } catch (e) {}
  }

  /* ---------- 오답 뱅크 정렬 · 샘플 ---------- */
  function chWrongSorted() {
    var ids = wrongIds();
    ids.sort(function (a, b) {
      var aa = (state.wrong[a] && state.wrong[a].at) || '';
      var bb = (state.wrong[b] && state.wrong[b].at) || '';
      if (aa !== bb) return aa < bb ? 1 : -1;
      return a < b ? -1 : (a > b ? 1 : 0);
    });
    return ids;
  }
  function chSampleIds(n, seed) {
    n = Math.min(n || CH_SAMPLE, ITEMS.length);
    var ids = [], i;
    if (!seed) {
      for (i = 0; i < n; i++) ids.push(ITEMS[Math.floor(i * ITEMS.length / n)].id);
      return ids;
    }
    var arr = ITEMS.map(function (q) { return q.id; });
    var s = (Math.abs(Math.floor(seed)) % 2147483646) + 1;
    function rnd() { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; }
    for (i = 0; i < n; i++) {
      var j = i + Math.floor(rnd() * (arr.length - i));
      var t = arr[i]; arr[i] = arr[j]; arr[j] = t;
      ids.push(arr[i]);
    }
    return ids;
  }

  /* ================= 📋 오답 전체 복사 ================= */
  function chCtxUrl() {
    if (challenge && challenge.ids && challenge.ids.length && /[?&]mode=boss/.test(location.search || '')) return chBaseUrl() + location.search;
    return CH_URL;
  }
  function chCopyPayload() {
    var ids = chWrongSorted(), mode = 'wrong';
    if (!ids.length) {
      if (challenge && challenge.ids && challenge.ids.length) { ids = challenge.ids.slice(); mode = 'round'; }
      else if (chQuiz && chQuiz.ids && chQuiz.ids.length) { ids = chQuiz.ids.slice(); mode = 'round'; }
      else if (battle && battle.qs && battle.qs.length) { ids = battle.qs.map(function (q) { return q.id; }); mode = 'round'; }
      else if (chBuild && chBuild.sel && chBuild.sel.length) { ids = chBuild.sel.slice(); mode = 'sample'; }
      else { ids = chSampleIds(CH_SAMPLE, 0); mode = 'sample'; }
    }
    return { ids: ids, mode: mode };
  }
  function chMyGlyph(q) {
    var w = state.wrong[q.id];
    var me = (w && typeof w.my === 'number') ? w.my : ((state.lastPick && typeof state.lastPick[q.id] === 'number') ? state.lastPick[q.id] : null);
    return (me !== null && me >= 0 && me < q.opts.length) ? chGlyph(me) : '—';
  }
  function chBuildCopyText(ids, ctxUrl) {
    var L = [], k = 0;
    L.push('[왕365 ' + CH_APP + ' 오답 정리 — 총 ' + ids.length + '문항]');
    L.push('────────────────');
    for (var i = 0; i < ids.length; i++) {
      var q = BYID[ids[i]];
      if (!q) continue;
      k++;
      var opts = [];
      for (var o = 0; o < q.opts.length; o++) opts.push(chGlyph(o) + ' ' + chCut(q.opts[o], 150));
      var ex = chCut(q.explain || '', 300);
      if (q.basis && ex.indexOf(chCut(q.basis, 24)) < 0) ex = chCut((ex ? ex + ' ' : '') + '[근거] ' + q.basis, 340);
      L.push(k + '. (' + chCut(chWhere(q), 34) + ') ' + chCut(q.q, 0));
      L.push('   · 선지: ' + opts.join(' '));
      L.push('   · 내 답: ' + chMyGlyph(q) + ' / 정답: ' + chGlyph(q.ans));
      L.push('   · 해설: ' + (ex || '해설 없음'));
    }
    L.push('────────────────');
    L.push('👉 같이 풀어 보기: ' + (ctxUrl || CH_URL));
    return L.join('\n');
  }
  function chCopyPlain(text, cb) {
    function fb() {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed'; ta.style.top = '-1000px'; ta.style.opacity = '0';
      document.body.appendChild(ta);
      var ok = false;
      try { ta.focus(); ta.select(); ta.setSelectionRange(0, text.length); ok = document.execCommand('copy'); } catch (e) { ok = false; }
      try { document.body.removeChild(ta); } catch (e) { }
      cb(!!ok);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { cb(true); }, fb);
    } else fb();
  }
  function chCopyFlash(btn, n, ok) {
    if (!btn) return;
    if (!btn.getAttribute('data-orig')) btn.setAttribute('data-orig', btn.textContent);
    var orig = btn.getAttribute('data-orig');
    btn.textContent = ok ? ('✅ ' + n + '문항 복사 완료!') : '⚠️ 복사가 막혔어요 — 다시 눌러 주세요';
    if (btn._copyT) clearTimeout(btn._copyT);
    btn._copyT = setTimeout(function () {
      btn.textContent = orig;
      btn.removeAttribute('data-orig');
      btn._copyT = null;
    }, 2000);
  }
  function chDoCopy(btn) {
    var pl = chCopyPayload();
    var txt = chBuildCopyText(pl.ids, chCtxUrl());
    var n = pl.ids.length;
    chCopyPlain(txt, function (ok) {
      chCopyFlash(btn, n, ok);
      if (!ok) { toast('⚠️ 자동 복사가 막혔어요 — 잠시 후 다시 눌러 주세요.', 3200); return; }
      if (pl.mode === 'wrong') toast('📋 오답 ' + n + '문항 복사 완료 — 카톡·밴드에 붙여넣기 하세요!', 3200);
      else if (pl.mode === 'round') toast('복사할 오답이 아직 없어요! 이번 회차 ' + n + '문항으로 복사했어요.', 3600);
      else toast('복사할 오답이 아직 없어요! 🎯 보완 샘플 ' + n + '문항으로 복사했어요.', 3600);
    });
  }

  /* ================= ⚔️ 도전장 만들기 화면 ================= */
  function chReadNickRaw() {
    var el = $('chNick');
    return (el ? String(el.value || '') : String((chBuild && chBuild.nick) || '')).slice(0, 12);
  }
  function chOpenBuilder(preIds, preTarget, note) {
    stopSpeed();
    challenge = null;
    chQuiz = null;
    chBannerHide();
    chCleanUrl();
    stageMode = 'chBuild';
    var wl = chWrongSorted();
    chBuild = { sel: [], tab: wl.length ? 'wrong' : 'all', target: 0, nick: '', autoT: true, seed: 0, note: note || '', lastUrl: '' };
    if (preIds && preIds.length) {
      for (var i = 0; i < preIds.length; i++) {
        var id = preIds[i];
        if (BYID[id] && chBuild.sel.indexOf(id) < 0 && chBuild.sel.length < CH_MAX) chBuild.sel.push(id);
      }
    } else if (wl.length >= CH_MIN) {
      for (var j = 0; j < wl.length && j < CH_MAX; j++) chBuild.sel.push(wl[j]);
    } else {
      for (var k = 0; k < wl.length; k++) chBuild.sel.push(wl[k]);
      var sm = chSampleIds(CH_SAMPLE, 0).filter(function (x) { return chBuild.sel.indexOf(x) < 0; });
      while (chBuild.sel.length < CH_SAMPLE && sm.length) chBuild.sel.push(sm.shift());
    }
    if (chBuild.sel.length < CH_MIN) {
      var fill = chSampleIds(CH_SAMPLE + 4, 0).filter(function (x) { return chBuild.sel.indexOf(x) < 0; });
      while (chBuild.sel.length < CH_SAMPLE && fill.length) chBuild.sel.push(fill.shift());
    }
    var n = chBuild.sel.length;
    if (typeof preTarget === 'number' && isFinite(preTarget)) {
      chBuild.target = Math.max(0, Math.min(n, Math.floor(preTarget)));
      chBuild.autoT = false;
    } else {
      chBuild.target = Math.max(0, n - 1);
    }
    openStage('⚔️ 스터디 오답 보스전 도전장 만들기');
    renderBuilder();
  }
  function chRowHtml(q) {
    var no = chBuild.sel.indexOf(q.id), on = no >= 0;
    return '<button type="button" class="gh-ch-row' + (on ? ' on' : '') + '" data-act="ch-pick" data-id="' + esc(q.id) + '" aria-pressed="' + (on ? 'true' : 'false') + '">' +
      '<span class="gh-ch-no">' + (on ? String(no + 1) : '&nbsp;') + '</span>' +
      '<span class="gh-ch-tx"><span class="gh-ch-meta">' + esc(chCut(chWhere(q), 34)) + ' · 난이도 ' + esc(q.diff) + '</span>' +
      '<span class="gh-ch-stem">' + esc(chCut(q.q, 90)) + '</span></span>' +
      '<span class="gh-ch-chk" aria-hidden="true">' + (on ? '✓' : '') + '</span></button>';
  }
  function renderBuilder() {
    var host = $('stageBody');
    if (!host || !chBuild) return;
    var wl = chWrongSorted();
    var wc = wl.length;
    var list = chBuild.tab === 'wrong' ? wl : ITEMS.map(function (q) { return q.id; });
    var h = [];
    h.push('<div class="gh-ch">');
    h.push('<p class="gh-ch-intro">📚 내가 틀린 문제(보완할 문제)로 <b>스터디원에게 도전장</b>을 보내요. <b>3~15문항</b>을 고르면 <b>링크 하나</b>로 전달됩니다. (로그인·서버 0원)</p>');
    if (chBuild.note) h.push('<p class="gh-ch-note" id="chBuildNote">' + esc(chBuild.note) + '</p>');
    h.push('<button type="button" class="gh-btn gh-btn-gold gh-btn-full gh-bigbtn" id="chCopyTop" data-act="copy-wrong">📋 오답 전체 복사' + (wc ? ' (' + wc + '문항)' : '') + '</button>');
    h.push('<div class="gh-ch-tabs" role="tablist">' +
      '<button type="button" role="tab" class="gh-ch-tab' + (chBuild.tab === 'wrong' ? ' on' : '') + '" data-act="ch-tab" data-tab="wrong" aria-selected="' + (chBuild.tab === 'wrong' ? 'true' : 'false') + '">📚 내 오답 ' + wc + '</button>' +
      '<button type="button" role="tab" class="gh-ch-tab' + (chBuild.tab === 'all' ? ' on' : '') + '" data-act="ch-tab" data-tab="all" aria-selected="' + (chBuild.tab === 'all' ? 'true' : 'false') + '">📖 전체 문항 ' + ITEMS.length + '</button></div>');
    if (wc < CH_MIN) {
      h.push('<div class="gh-ch-note" id="chSampleNote">' + (wc === 0 ? '아직 오답이 없어요. ' : '오답이 ' + wc + '개뿐이에요. ') +
        '<b>🎯 보완 샘플 ' + CH_SAMPLE + '문항</b>으로 도전장을 만들거나 <b>📖 전체 문항</b>에서 직접 골라 보세요. ' +
        '<button type="button" class="gh-ch-sbtn" id="chSampleBtn" data-act="ch-sample">🎯 보완 샘플 ' + CH_SAMPLE + '문항 자동 선택</button></div>');
    }
    h.push('<div class="gh-ch-list" id="chList" role="group" aria-label="도전장에 넣을 문제 고르기">');
    if (!list.length) h.push('<p class="gh-ch-empty">표시할 문제가 없어요 — 📖 전체 문항에서 골라 보세요.</p>');
    for (var i = 0; i < list.length; i++) {
      var q = BYID[list[i]];
      if (q) h.push(chRowHtml(q));
    }
    h.push('</div>');
    h.push('<p class="gh-ch-count" id="chCount">✅ 선택 <b>' + chBuild.sel.length + '</b> / ' + CH_MAX + '문항 (최소 ' + CH_MIN + '문항)</p>');
    h.push('<label class="gh-ch-lab" for="chNick">닉네임 (선택 · 안 적으면 ‘' + CH_NICK_DEF + '’)</label>');
    h.push('<input class="gh-ch-nick" id="chNick" type="text" maxlength="12" placeholder="' + CH_NICK_DEF + '" autocomplete="off" value="' + esc(chBuild.nick) + '">');
    h.push('<p class="gh-ch-warn">※ 실명·전화번호 등 개인정보는 적지 마세요. 닉네임과 문제 번호만 링크에 담깁니다.</p>');
    h.push('<label class="gh-ch-lab">🎯 목표 점수 <small>(이 점수를 넘으면 승리 · 동점은 무승부)</small></label>');
    h.push('<div class="gh-ch-target"><button type="button" class="gh-ch-step" data-act="ch-tminus" aria-label="목표 점수 내리기">−</button><b id="chTargetVal">' + (chBuild.sel.length ? chBuild.target + ' / ' + chBuild.sel.length + '점' : '0 / 0점') + '</b><button type="button" class="gh-ch-step" data-act="ch-tplus" aria-label="목표 점수 올리기">+</button></div>');
    h.push('<div class="gh-ch-actions">');
    h.push('<button type="button" class="gh-btn gh-btn-gold gh-btn-full gh-bigbtn" id="chCreate" data-act="ch-create">⚔️ 도전장 만들기</button>');
    h.push('<button type="button" class="gh-btn gh-btn-out gh-btn-full" id="chTrial" data-act="ch-trial">🎯 내가 먼저 풀고 내 점수로 정하기</button>');
    h.push('<button type="button" class="gh-btn gh-btn-out gh-btn-full" data-act="stage-close">닫기</button>');
    h.push('</div></div>');
    host.innerHTML = h.join('');
  }
  function chSyncBuilderRows() {
    if (!chBuild) return;
    var list = $('chList');
    if (list) {
      var rows = list.querySelectorAll('.gh-ch-row');
      for (var i = 0; i < rows.length; i++) {
        var r = rows[i], id = r.getAttribute('data-id');
        var no = chBuild.sel.indexOf(id), on = no >= 0;
        if (r.classList) r.classList.toggle('on', on);
        r.setAttribute('aria-pressed', on ? 'true' : 'false');
        var noEl = r.querySelector('.gh-ch-no'), ckEl = r.querySelector('.gh-ch-chk');
        if (noEl) noEl.innerHTML = on ? String(no + 1) : '&nbsp;';
        if (ckEl) ckEl.textContent = on ? '✓' : '';
      }
    }
    var cnt = $('chCount');
    if (cnt) cnt.innerHTML = '✅ 선택 <b>' + chBuild.sel.length + '</b> / ' + CH_MAX + '문항 (최소 ' + CH_MIN + '문항)';
    var tv = $('chTargetVal');
    if (tv) tv.textContent = chBuild.sel.length ? (chBuild.target + ' / ' + chBuild.sel.length + '점') : '0 / 0점';
    var cb = $('chCopyTop');
    if (cb && !cb._copyT) cb.textContent = '📋 오답 전체 복사' + (wrongCount() ? ' (' + wrongCount() + '문항)' : '');
  }
  function chPick(id) {
    if (!chBuild || !BYID[id]) return;
    var i = chBuild.sel.indexOf(id);
    if (i >= 0) {
      chBuild.sel.splice(i, 1);
      if (chBuild.autoT) chBuild.target = Math.max(0, chBuild.sel.length - 1);
      chBuild.target = Math.max(0, Math.min(chBuild.target, chBuild.sel.length));
    } else {
      if (chBuild.sel.length >= CH_MAX) { toast('최대 ' + CH_MAX + '문항까지 고를 수 있어요 — 하나를 빼고 고르세요.', 3200); return; }
      chBuild.sel.push(id);
      if (chBuild.autoT) chBuild.target = Math.max(0, chBuild.sel.length - 1);
    }
    chSyncBuilderRows();
  }
  function chTab(tab) {
    if (!chBuild) return;
    chBuild.nick = chReadNickRaw();
    chBuild.tab = (tab === 'all') ? 'all' : 'wrong';
    renderBuilder();
    var list = $('chList');
    if (list) list.scrollTop = 0;
  }
  function chSample(n) {
    if (!chBuild) return;
    chBuild.nick = chReadNickRaw();
    var wl = chWrongSorted();
    var sel = [];
    for (var i = 0; i < wl.length && sel.length < 2; i++) sel.push(wl[i]);
    chBuild.seed = (chBuild.seed || 0) + 1;
    var sm = chSampleIds(CH_SAMPLE + 4, chBuild.seed).filter(function (x) { return sel.indexOf(x) < 0; });
    while (sel.length < CH_SAMPLE && sm.length) sel.push(sm.shift());
    chBuild.sel = sel;
    chBuild.autoT = true;
    chBuild.target = Math.max(0, sel.length - 1);
    chBuild.tab = 'all';
    renderBuilder();
    toast('🎯 보완 샘플 ' + sel.length + '문항을 골랐어요 — 목록에서 원하는 문제로 바꿀 수 있어요.', 3600);
  }
  function chStep(d) {
    if (!chBuild) return;
    var n = chBuild.sel.length;
    chBuild.autoT = false;
    chBuild.target = Math.max(0, Math.min(n, chBuild.target + d));
    var tv = $('chTargetVal');
    if (tv) tv.textContent = n ? (chBuild.target + ' / ' + n + '점') : '0 / 0점';
  }
  function chCreate() {
    if (!chBuild) return;
    chBuild.nick = chReadNickRaw();
    var n = chBuild.sel.length;
    if (n < CH_MIN) { toast('최소 ' + CH_MIN + '문항을 골라 주세요 — 지금 ' + n + '문항이에요.', 3200); return; }
    var nick = chCleanNick(chBuild.nick);
    var target = Math.max(0, Math.min(n, chBuild.target));
    var url = chBuildUrl(chBuild.sel, chBuild.nick, target);
    chBuild.lastUrl = url;
    state.ch.sent = num(state.ch.sent, 0) + 1;
    save();
    renderHub();
    var msg = chShareMsg(nick, n, target, url);
    openShare(msg, { title: '📤 스터디 도전장 공유', copyLabel: '📋 카톡·밴드 공유 문구 복사', native: true, done: '도전장 공유 문구' });
    toast('⚔️ 도전장 완성! 📋 복사 버튼으로 카톡·밴드 스터디원에게 보내세요.', 3600);
  }
  function chShareMsg(nick, n, target, url) {
    return '⚔️ [스터디 오답 보스전 도전장!] ' + chCleanNick(nick) + '님이 ' + n + '문항 오답에 도전장을 보냈어요! ' + target + '/' + n + '점 넘으면 승리! 👉 ' + url;
  }

  /* ================= ⚔️ 도전장 풀기 (도전자 · 내 점수 매기기 · 오답 다시 풀기) ================= */
  function chStartQuiz(kind, ids, from, target) {
    stopSpeed();
    stageMode = (kind === 'challenge') ? 'challenge' : (kind === 'retry' ? 'chRetry' : 'chTrial');
    chQuiz = {
      kind: kind, ids: ids.slice(), qs: ids.map(function (id) { return BYID[id]; }),
      idx: 0, pick: null, fb: '', fbCls: '', correct: 0, answered: 0, wrongIds: [],
      from: from || '', target: target || 0, over: false, finished: false
    };
    if (kind === 'challenge') {
      openStage('⚔️ ' + (from || CH_NICK_DEF) + '님의 도전장');
    } else if (kind === 'retry') {
      openStage('🔁 보완 오답 다시 풀기');
    } else {
      openStage('🎯 내가 먼저 풀고 내 점수 매기기');
    }
    renderChQuiz();
  }
  function startChallenge(ch) {
    challenge = ch;
    chBannerShow('<span aria-hidden="true">⚔️</span><span>' + esc(ch.from) + '님의 도전! 목표: <b>' + ch.target + '/' + ch.qs.length + '점</b></span>', '');
    chStartQuiz('challenge', ch.ids, ch.from, ch.target);
  }
  function chShowInvalid(msg) {
    stopSpeed();
    challenge = null; chQuiz = null;
    stageMode = 'chInvalid';
    openStage('⚠️ 도전장 안내');
    var host = $('stageBody');
    if (host) {
      host.innerHTML = '<div class="gh-res"><div class="gh-res-ico">📭</div>' +
        '<p class="gh-res-t">도전장을 열 수 없어요</p>' +
        '<p class="gh-res-s" id="chInvalidMsg">' + esc(msg) + '</p>' +
        '<div class="gh-res-btns">' +
        '<button type="button" class="gh-btn gh-btn-gold gh-btn-full" data-act="ch-invalid-boss">⚔️ 일반 오답 보스전 하기</button>' +
        '<button type="button" class="gh-btn gh-btn-out gh-btn-full" data-act="stage-close">닫기</button>' +
        '</div></div>';
    }
    chCleanUrl();
  }
  function chBoot() {
    var p = chParseUrl();
    if (!p) return;
    if (p.ok) {
      startChallenge(p);
      if (p.msg) toast(p.msg, 4600);
    } else {
      chShowInvalid(p.msg);
    }
  }
  function renderChQuiz() {
    var c = chQuiz;
    if (!c) return;
    var host = $('stageBody');
    if (!host) return;
    if (c.finished) {
      if (c.kind === 'challenge') host.innerHTML = chResultHtml(c);
      else if (c.kind === 'retry') host.innerHTML = chRetryHtml(c);
      return;
    }
    var q = c.qs[c.idx], picked = c.pick, h = [];
    if (c.kind === 'challenge') {
      h.push('<p class="gh-chfrom">⚔️ <b>' + esc(c.from) + '</b>님의 도전! 목표: <b>' + c.target + ' / ' + c.qs.length + '점</b></p>');
      h.push('<div class="gh-chhud">' +
        '<div class="gh-sc"><span class="gh-sc-k">📝 문제</span><span class="gh-sc-v" id="chIdx">' + (c.idx + 1) + ' / ' + c.qs.length + '</span></div>' +
        '<div class="gh-sc"><span class="gh-sc-k">✅ 내 정답</span><span class="gh-sc-v" id="chCorrect">' + c.correct + '점</span></div>' +
        '<div class="gh-sc"><span class="gh-sc-k">🎯 목표</span><span class="gh-sc-v">' + c.target + '점</span></div></div>');
    } else if (c.kind === 'retry') {
      h.push('<p class="gh-chfrom">🔁 방금 틀린 <b>' + c.qs.length + '문항</b>만 모아 다시 풀어 봅니다 — 정답이면 오답 뱅크에서 지워져요.</p>');
      h.push('<div class="gh-chhud">' +
        '<div class="gh-sc"><span class="gh-sc-k">📝 문제</span><span class="gh-sc-v" id="chIdx">' + (c.idx + 1) + ' / ' + c.qs.length + '</span></div>' +
        '<div class="gh-sc"><span class="gh-sc-k">✅ 내 정답</span><span class="gh-sc-v" id="chCorrect">' + c.correct + '점</span></div>' +
        '<div class="gh-sc"><span class="gh-sc-k">🔁 보완</span><span class="gh-sc-v">' + c.qs.length + '문항</span></div></div>');
    } else {
      h.push('<p class="gh-chfrom">🎯 내가 먼저 풀어 봅니다 — <b>맞힌 개수</b>가 스터디원이 넘어야 할 <b>목표 점수</b>가 돼요.</p>');
      h.push('<div class="gh-chhud">' +
        '<div class="gh-sc"><span class="gh-sc-k">📝 문제</span><span class="gh-sc-v" id="chIdx">' + (c.idx + 1) + ' / ' + c.qs.length + '</span></div>' +
        '<div class="gh-sc"><span class="gh-sc-k">✅ 내 정답</span><span class="gh-sc-v" id="chCorrect">' + c.correct + '점</span></div>' +
        '<div class="gh-sc"><span class="gh-sc-k">🎯 내 점수</span><span class="gh-sc-v">' + c.correct + ' / ' + c.qs.length + '</span></div></div>');
    }
    h.push(('<div class="gh-qmeta">' + examTag(q) + '<span class="gh-tag">' + esc(q.subject) + '</span>' + '<span class="gh-tag gh-tag-' + diffCls(q.diff) + '">난이도 ' + esc(q.diff) + '</span>' + '<span class="gh-tag">빈출 ' + stars(q.stars) + '</span>' + '<span class="gh-tag">약점 ' + esc(q.code) + '</span>' + '<span class="gh-tag">문제 ' + (c.idx + 1) + ' / ' + c.qs.length + '</span></div>'));
    h.push('<p class="gh-q">Q. ' + esc(q.q) + '</p>');
    h.push('<div class="gh-opts" id="chOpts" role="group" aria-label="' + '4지선다 보기' + '">');
    for (var oi = 0; oi < q.opts.length; oi++) {
      var cls = 'gh-opt';
      if (picked !== null) { if (oi === q.ans) cls += ' correct'; else if (oi === picked) cls += ' wrong'; }
      h.push('<button type="button" class="' + cls + '" data-act="ch-opt" data-opt="' + oi + '"' + (picked !== null ? ' disabled' : '') + '>' +
        '<span class="n">' + String(oi + 1) + '</span><span class="t">' + esc(q.opts[oi]) + '</span></button>');
    }
    h.push('</div>');
    if (picked !== null) {
      h.push('<p class="gh-fb ' + c.fbCls + '" id="chFb" role="status">' + c.fb + '</p>');
      h.push('<div class="gh-explain"><span class="lab">💬 해설 · 정답 ' + ((q.ans + 1) + '번') + '</span>' + esc(q.explain) + '' + '</div>');
      h.push('<div class="gh-nextrow"><button type="button" class="gh-btn gh-btn-gold" id="chNext" data-act="ch-next">' + (c.over ? '🏁 결과 보기' : '다음 문제 ▶') + '</button></div>');
    }
    host.innerHTML = h.join('');
  }
  function chQuizAnswer(opt) {
    var c = chQuiz;
    if (!c || c.finished || c.pick !== null || c.over) return;
    var q = c.qs[c.idx];
    if (!q) return;
    var ok = (opt === q.ans);
    c.pick = opt; c.answered++;
    var res = recordAnswer(q.id, ok, opt);
    if (ok) {
      c.correct++;
      if (c.kind === 'retry') clearWrong(q.id);
    } else {
      c.wrongIds.push(q.id);
    }
    c.fb = ok ? '✅ 정답!' : ('❌ 오답 — 정답은 ' + ((q.ans + 1) + '번'));
    c.fbCls = ok ? 'ok' : 'bad';
    if (c.idx >= c.qs.length - 1) c.over = true;
    if (res) toast(dailyToast(res), 3600);
    renderChQuiz();
    renderHub();
  }
  function chQuizNext() {
    var c = chQuiz;
    if (!c) return;
    if (c.over) { chQuizFinish(); return; }
    c.idx++; c.pick = null; c.fb = ''; c.fbCls = '';
    renderChQuiz();
  }
  function chQuizFinish() {
    var c = chQuiz;
    if (!c || c.finished) return;
    c.finished = true;
    if (c.kind === 'challenge') {
      c.verdict = chVerdict(c.correct, c.target);
      if (c.verdict === 'win') state.ch.wins = num(state.ch.wins, 0) + 1;
      else if (c.verdict === 'draw') state.ch.draws = num(state.ch.draws, 0) + 1;
      else state.ch.losses = num(state.ch.losses, 0) + 1;
      state.ch.plays = num(state.ch.plays, 0) + 1;
      save();
      renderHub();
      renderChQuiz();
    } else if (c.kind === 'retry') {
      save();
      renderHub();
      renderChQuiz();
    } else {
      var n = c.qs.length;
      chBuild.target = Math.max(0, Math.min(n, c.correct));
      chBuild.autoT = false;
      chBuild.nick = chBuild.nick || '';
      chQuiz = null;
      stageMode = 'chBuild';
      openStage('⚔️ 스터디 오답 보스전 도전장 만들기');
      renderBuilder();
      toast('🎯 내 점수 ' + c.correct + '/' + n + ' → 목표 점수로 정했어요. 이제 ⚔️ 도전장 만들기를 누르세요!', 4400);
    }
  }
  function chResultHtml(c) {
    var n = c.qs.length, v = c.verdict || chVerdict(c.correct, c.target);
    var ico = v === 'win' ? '🏆' : (v === 'draw' ? '🤝' : '😤');
    var title = v === 'win' ? '승리!' : (v === 'draw' ? '무승부!' : '아쉽게 패배!');
    var sub = v === 'win' ? ('🏆 ' + esc(c.from) + '님의 도전장을 돌파했어요!')
      : (v === 'draw' ? '🤝 목표와 딱 동점 — 막상막하 승부였어요!'
        : '😤 한 문제만 더! 오답을 보완하고 한 판 더 도전해 보세요!');
    var h = ['<div class="gh-res gh-chres" id="chResult">'];
    h.push('<div class="gh-res-ico">' + ico + '</div>');
    h.push('<p class="gh-res-t" id="chResTitle">' + title + '</p>');
    h.push('<p class="gh-res-big" id="chResScore">' + c.correct + '/' + n + ' <small>vs 목표 ' + c.target + '/' + n + '</small></p>');
    h.push('<p class="gh-res-s" id="chResSub">' + sub + '</p>');
    h.push('<div class="gh-res-stats">' +
      '<div class="gh-res-stat">내 정답<b>' + c.correct + ' / ' + n + '</b></div>' +
      '<div class="gh-res-stat">🎯 목표<b>' + c.target + ' / ' + n + '</b></div>' +
      '<div class="gh-res-stat">틀린 문제<b>' + c.wrongIds.length + '개</b></div>' +
      '<div class="gh-res-stat">📚 내 오답 뱅크<b>' + wrongCount() + '개</b></div>' +
      '</div>');
    h.push('<div class="gh-res-btns">' +
      '<button type="button" class="gh-btn gh-btn-gold gh-btn-full gh-bigbtn" id="chCopyResult" data-act="copy-wrong">📋 오답 전체 복사</button>' +
      '<button type="button" class="gh-btn gh-btn-out gh-btn-full" id="chShareResult" data-act="ch-share-result">🔁 결과 공유</button>' +
      '<button type="button" class="gh-btn gh-btn-out gh-btn-full" id="chRechallenge" data-act="ch-rechallenge">⚔️ 재도전장 보내기</button>' +
      (c.wrongIds.length ? '<button type="button" class="gh-btn gh-btn-out gh-btn-full" id="chRedoWrong" data-act="ch-redo-wrong">🔁 오답만 다시 풀기 (' + c.wrongIds.length + '문항)</button>' : '') +
      '<button type="button" class="gh-btn gh-btn-out" data-act="stage-close">닫기</button>' +
      '</div>');
    h.push('</div>');
    return h.join('');
  }
  function chRetryHtml(c) {
    var n = c.qs.length;
    var h = ['<div class="gh-res">'];
    h.push('<div class="gh-res-ico">🔁</div>');
    h.push('<p class="gh-res-t">보완 오답 다시 풀기 완료!</p>');
    h.push('<p class="gh-res-big" id="chRetryScore">' + c.correct + '/' + n + ' <small>맞힘</small></p>');
    h.push('<p class="gh-res-s">틀린 문제만 모아 다시 풀었어요. 이제 같은 문제로 스터디원에게 도전장을 보내 보세요!</p>');
    h.push('<div class="gh-res-stats">' +
      '<div class="gh-res-stat">정답<b>' + c.correct + ' / ' + n + '</b></div>' +
      '<div class="gh-res-stat">📚 내 오답 뱅크<b>' + wrongCount() + '개</b></div>' +
      '</div>');
    h.push('<div class="gh-res-btns">' +
      '<button type="button" class="gh-btn gh-btn-gold gh-btn-full gh-bigbtn" id="chCopyRetry" data-act="copy-wrong">📋 오답 전체 복사</button>' +
      '<button type="button" class="gh-btn gh-btn-out gh-btn-full" id="chRetryToCh" data-act="retry-to-ch">⚔️ 이 문제들로 스터디 도전장 보내기</button>' +
      '<button type="button" class="gh-btn gh-btn-out gh-btn-full" data-act="stage-close">닫기</button>' +
      '</div>');
    h.push('</div>');
    return h.join('');
  }
  function chResultShareText(c) {
    var n = c.qs.length, v = c.verdict || chVerdict(c.correct, c.target);
    var word = v === 'win' ? '🏆 승리!' : (v === 'draw' ? '🤝 무승부!' : '😤 패배');
    var lines = [];
    lines.push('⚔️ [스터디 오답 보스전 결과 — ' + CH_APP + ']');
    lines.push('');
    lines.push(c.from + '님의 도전장 · ' + n + '문항 · 목표 ' + c.target + '/' + n + '점');
    lines.push('내 점수 ' + c.correct + '/' + n + ' → ' + word);
    lines.push('👉 같은 문제로 도전해 보기: ' + chCtxUrl());
    lines.push('출처: ' + CH_URL);
    return lines.join('\n');
  }


  /* ---------- 도전장 보조 동작 (2026-12-30) ---------- */
  function chFromBoss() {
    if (!battle) return;
    var ids = battle.qs.map(function (q) { return q.id; });
    chOpenBuilder(ids, battle.correct, '이번 오답 보스전 ' + ids.length + '문항 · 내 점수 ' + battle.correct + '/' + ids.length + ' → 목표 점수로 미리 채웠어요 (바꿀 수 있어요)');
  }
  function chTrialStart() {
    if (!chBuild) return;
    var n = chBuild.sel.length;
    if (n < CH_MIN) { toast('최소 ' + CH_MIN + '문항을 골라 주세요 — 지금 ' + n + '문항이에요.', 3200); return; }
    chBuild.nick = chReadNickRaw();
    chStartQuiz('trial', chBuild.sel.slice(), '', 0);
  }
  function chRechallenge() {
    if (!chQuiz) return;
    chOpenBuilder(chQuiz.ids.slice(), chQuiz.correct, '내 점수 ' + chQuiz.correct + '/' + chQuiz.qs.length + '를 목표로 재도전장을 보내요 (바꿀 수 있어요)');
  }
  function chRedoWrong() {
    if (!chQuiz || !chQuiz.wrongIds.length) return;
    chStartQuiz('retry', chQuiz.wrongIds.slice(), '', 0);
  }
  function chRetryToCh() {
    if (!chQuiz) return;
    chOpenBuilder(chQuiz.ids.slice(), chQuiz.correct, '보완 오답 ' + chQuiz.qs.length + '문항 · 내 점수 ' + chQuiz.correct + '/' + chQuiz.qs.length + '를 목표로 도전장을 보내요');
  }

  /* ================= 🔥 오늘의 3문제 (연속 출석) ================= */
  function startDaily() {
    stopSpeed();
    var ids = wrongIds();
    var picks = shuffle(ids).slice(0, DAILY_NEED);
    var rest = shuffle(ITEMS.map(function (q) { return q.id; }).filter(function (id) { return picks.indexOf(id) < 0; }));
    while (picks.length < DAILY_NEED) picks.push(rest.shift());
    daily = {
      qs: picks.map(function (id) { return BYID[id]; }),
      idx: 0, pick: null, correct: 0, answered: 0,
      fb: '', fbCls: '', over: false, finished: false, res: null
    };
    stageMode = 'daily';
    openStage('🔥 오늘의 3문제');
    renderDaily();
  }
  function renderDaily() {
    var d = daily;
    if (!d) return;
    var host = $('stageBody');
    if (!host) return;
    if (d.finished) { host.innerHTML = dailyResultHtml(); return; }
    var q = d.qs[d.idx], picked = d.pick;
    var todayN = Math.min(DAILY_NEED, state.today.ids.length);
    var h = [];
    h.push('<div class="gh-speedhud">' +
      '<div class="gh-sc"><span class="gh-sc-k">📝 오늘의 3문제</span><span class="gh-sc-v" id="dailyIdx">' + (d.idx + 1) + ' / ' + DAILY_NEED + '</span></div>' +
      '<div class="gh-sc"><span class="gh-sc-k">🔥 연속 출석</span><span class="gh-sc-v">' + state.streak + '일</span></div>' +
      '<div class="gh-sc"><span class="gh-sc-k">✅ 오늘 푼 문제</span><span class="gh-sc-v">' + todayN + '/3</span></div></div>');
    h.push('<div class="gh-qmeta">' + examTag(q) + '<span class="gh-tag">' + esc(q.subject) + '</span>' +
      '<span class="gh-tag gh-tag-' + diffCls(q.diff) + '">난이도 ' + esc(q.diff) + '</span>' +
      '<span class="gh-tag">빈출 ' + stars(q.stars) + '</span>' +
      '<span class="gh-tag">약점 ' + esc(q.code) + '</span></div>');
    h.push('<p class="gh-q">Q. ' + esc(q.q) + '</p>');
    h.push('<div class="gh-opts" id="dailyOpts" role="group" aria-label="4지선다 보기">');
    for (var oi = 0; oi < q.opts.length; oi++) {
      var cls = 'gh-opt';
      if (picked !== null) {
        if (oi === q.ans) cls += ' correct';
        else if (oi === picked) cls += ' wrong';
      }
      h.push('<button type="button" class="' + cls + '" data-act="daily-opt" data-opt="' + oi + '"' + (picked !== null ? ' disabled' : '') + '>' +
        '<span class="n">' + (oi + 1) + '</span><span class="t">' + esc(q.opts[oi]) + '</span></button>');
    }
    h.push('</div>');
    if (picked !== null) {
      h.push('<p class="gh-fb ' + d.fbCls + '" id="dailyFb" role="status">' + d.fb + '</p>');
      h.push('<div class="gh-explain"><span class="lab">💬 해설 · 정답 ' + (q.ans + 1) + '번</span>' + esc(q.explain) + '</div>');
      h.push('<div class="gh-nextrow"><button type="button" class="gh-btn gh-btn-gold" id="dailyNext" data-act="daily-next">' + (d.over ? '🏁 결과 보기' : '다음 문제 ▶') + '</button></div>');
    }
    host.innerHTML = h.join('');
  }
  function dailyAnswer(opt) {
    var d = daily;
    if (!d || d.pick !== null || d.over) return;
    var q = d.qs[d.idx];
    var ok = (opt === q.ans);
    d.pick = opt; d.answered++;
    if (ok) d.correct++;
    var res = recordAnswer(q.id, ok, opt);
    if (res) d.res = res;
    if (d.idx >= d.qs.length - 1) d.over = true;
    d.fb = (ok ? '✅ 정답! ' : '❌ 오답 — 정답은 ' + (q.ans + 1) + '번 ') + (res ? '· ' + dailyToast(res) : '');
    d.fbCls = ok ? 'ok' : 'bad';
    if (res) toast(dailyToast(res), 3600);
    renderDaily();
    renderHub();
  }
  function dailyNext() {
    var d = daily;
    if (!d) return;
    if (d.over) { d.finished = true; renderDaily(); return; }
    d.idx++; d.pick = null; d.fb = ''; d.fbCls = '';
    renderDaily();
  }
  function dailyResultHtml() {
    var d = daily;
    var today = kstToday();
    var doneToday = state.lastDone === today;
    var h = ['<div class="gh-res">'];
    h.push('<div class="gh-res-ico">' + (doneToday ? '🔥' : '📝') + '</div>');
    h.push('<p class="gh-res-t">오늘의 3문제 완료!</p>');
    h.push('<p class="gh-res-s" id="dailyResLine">정답 ' + d.correct + ' / ' + d.answered +
      (d.res ? ' · ' + (d.res.seven ? '7일 연속 달성 2배 보상!' : '출석 보상') + ' +' + d.res.reward + ' P'
             : ' · 오늘 출석 보상은 이미 받았어요') + '</p>');
    h.push('<span class="gh-badge-win" id="dailyBadge">🔥 연속 출석 ' + state.streak + '일 · 최고 ' + state.bestStreak + '일</span>');
    h.push('<p class="gh-res-note">' + (state.streak > 0 ? '7일 연속 달성까지 ' + daysToSeven(state.streak) + '일 — 달성일에는 그날 보상이 2배(' + (DAILY_P * SEVEN_MULT) + 'P)!' : '오늘 3문제로 연속 출석을 시작하세요!') + ' · 🛡️ 얼음 방패 ' + state.shields + '개</p>');
    h.push('<div class="gh-res-stats">' +
      '<div class="gh-res-stat">🔥 연속 출석<b>' + state.streak + '일</b></div>' +
      '<div class="gh-res-stat">오늘 보상<b>' + (d.res ? '+' + d.res.reward + ' P' : '0 P') + '</b></div>' +
      '<div class="gh-res-stat">정답<b>' + d.correct + ' / ' + d.answered + '</b></div>' +
      '<div class="gh-res-stat">🛡️ 얼음 방패<b>' + state.shields + '개</b></div>' +
      '</div>');
    h.push('<div class="gh-res-btns">' +
      '<button type="button" class="gh-btn gh-btn-gold gh-btn-full" data-act="daily-retry">📝 3문제 더 풀기</button>' +
      '<button type="button" class="gh-btn gh-btn-out gh-btn-full" data-act="stage-close">닫기</button>' +
      '</div>');
    h.push('</div>');
    return h.join('');
  }

  /* ================= ⚡ 60초 타임어택 ================= */
  function startSpeed() {
    stopSpeed();
    speed = {
      endAt: Date.now() + SPEED_SECONDS * 1000,
      score: 0, correct: 0, answered: 0, combo: 0, maxCombo: 0,
      q: null, shownAt: 0, pick: null, fb: '', fbCls: '',
      deck: shuffle(ITEMS.slice()), di: 0,
      timer: null, fbTimer: null, done: false, finished: false,
      newBest: false, pts: 0
    };
    stageMode = 'speed';
    openStage('⚡ 60초 타임어택');
    nextSpeedQ();
    speed.timer = setInterval(speedTick, 100);
    speedTick();
  }
  function nextSpeedQ() {
    if (!speed || speed.done) return;
    speed.q = speed.deck[speed.di % speed.deck.length];
    speed.di++;
    speed.shownAt = Date.now();
    speed.pick = null; speed.fb = ''; speed.fbCls = '';
    renderSpeed();
  }
  function speedTick() {
    if (!speed || speed.done) return;
    var rem = Math.max(0, speed.endAt - Date.now());
    var t = $('spTime'), bar = $('spBar');
    var low = rem <= 10000;
    if (t) {
      t.textContent = Math.ceil(rem / 1000) + '초';
      if (low) t.classList.add('low'); else t.classList.remove('low');
    }
    if (bar) {
      bar.style.width = (rem / (SPEED_SECONDS * 1000) * 100) + '%';
      if (low) bar.classList.add('low'); else bar.classList.remove('low');
    }
    if (rem <= 0) finishSpeed();
  }
  function renderSpeed() {
    var s = speed;
    if (!s) return;
    var host = $('stageBody');
    if (!host) return;
    if (s.finished) { host.innerHTML = speedResultHtml(); return; }
    var q = s.q, picked = s.pick;
    var rem = Math.max(0, s.endAt - Date.now());
    var low = rem <= 10000;
    var h = [];
    h.push('<div class="gh-speedhud">' +
      '<div class="gh-sc"><span class="gh-sc-k">⭐ 점수</span><span class="gh-sc-v" id="spScore">' + s.score + '</span></div>' +
      '<div class="gh-sc"><span class="gh-sc-k">🔥 콤보</span><span class="gh-sc-v" id="spCombo">' + s.combo + '연속</span></div>' +
      '<div class="gh-sc"><span class="gh-sc-k">⏱ 남은 시간</span><span class="gh-sc-v' + (low ? ' low' : '') + '" id="spTime">' + Math.ceil(rem / 1000) + '초</span></div></div>');
    h.push('<div class="gh-timerbar" aria-hidden="true"><i id="spBar"' + (low ? ' class="low"' : '') + ' style="width:' + (rem / (SPEED_SECONDS * 1000) * 100) + '%"></i></div>');
    h.push('<div class="gh-qmeta">' + examTag(q) + '<span class="gh-tag">' + esc(q.subject) + '</span>' +
      '<span class="gh-tag gh-tag-' + diffCls(q.diff) + '">난이도 ' + esc(q.diff) + '</span>' +
      '<span class="gh-tag">문제 ' + (s.answered + 1) + '</span></div>');
    h.push('<p class="gh-q">Q. ' + esc(q.q) + '</p>');
    h.push('<div class="gh-opts" id="spOpts" role="group" aria-label="4지선다 보기">');
    for (var oi = 0; oi < q.opts.length; oi++) {
      var cls = 'gh-opt';
      if (picked !== null) {
        if (oi === q.ans) cls += ' correct';
        else if (oi === picked) cls += ' wrong';
      }
      h.push('<button type="button" class="' + cls + '" data-act="speed-opt" data-opt="' + oi + '"' + (picked !== null ? ' disabled' : '') + '>' +
        '<span class="n">' + (oi + 1) + '</span><span class="t">' + esc(q.opts[oi]) + '</span></button>');
    }
    h.push('</div>');
    if (picked !== null) h.push('<p class="gh-fb ' + s.fbCls + '" id="spFb" role="status">' + s.fb + '</p>');
    host.innerHTML = h.join('');
  }
  function speedAnswer(opt) {
    var s = speed;
    if (!s || s.done || s.finished || s.pick !== null) return;
    var q = s.q;
    var ok = (opt === q.ans);
    var elapsed = Date.now() - s.shownAt;
    s.pick = opt; s.answered++;
    if (ok) {
      s.correct++; s.combo++;
      if (s.combo > s.maxCombo) s.maxCombo = s.combo;
      var sp = Math.max(0, Math.round((5000 - Math.min(elapsed, 5000)) / 5000 * 5));
      var cb = Math.min(5, Math.max(0, s.combo - 1));
      var gain = 10 + sp + cb;
      s.score += gain;
      s.fb = '✅ +' + gain + '점 (기본 10 · 속도 +' + sp + (cb ? ' · 콤보 +' + cb : '') + ')';
      s.fbCls = 'ok';
    } else {
      s.combo = 0;
      s.fb = '❌ 오답 — 정답은 ' + (q.ans + 1) + '번 (다음 문제로 넘어갑니다)';
      s.fbCls = 'bad';
    }
    var res = recordAnswer(q.id, ok, opt);
    if (res) toast(dailyToast(res), 3600);
    renderSpeed();
    renderHub();
    s.fbTimer = setTimeout(function () {
      if (!speed || speed.done) return;
      if (Date.now() >= speed.endAt) { finishSpeed(); return; }
      nextSpeedQ();
    }, 750);
  }
  function finishSpeed() {
    var s = speed;
    if (!s || s.done) return;
    s.done = true;
    if (s.timer) { clearInterval(s.timer); s.timer = null; }
    if (s.fbTimer) { clearTimeout(s.fbTimer); s.fbTimer = null; }
    var newBest = s.score > state.bestSpeed;
    if (newBest) state.bestSpeed = s.score;
    if (s.maxCombo > state.bestCombo) state.bestCombo = s.maxCombo;
    state.speedPlays = num(state.speedPlays, 0) + 1;
    var pts = Math.floor(s.score / 2);
    if (pts > 0) addPoints(pts);
    s.pts = pts; s.newBest = newBest; s.finished = true;
    save();
    renderHub();
    renderSpeed();
  }
  function speedResultHtml() {
    var s = speed;
    var h = ['<div class="gh-res">'];
    h.push('<div class="gh-res-ico">' + (s.newBest ? '🎉' : '⏱') + '</div>');
    h.push('<p class="gh-res-t">60초 종료!</p>');
    h.push('<p class="gh-res-s" id="spBestLine">' + (s.newBest ? '🎉 신기록! BEST SCORE 갱신' : '🏆 내 BEST ' + state.bestSpeed + '점') + '</p>');
    h.push('<p class="gh-res-big" id="spFinalScore">' + s.score + '점</p>');
    h.push('<div class="gh-res-stats">' +
      '<div class="gh-res-stat">정답<b>' + s.correct + ' / ' + s.answered + '</b></div>' +
      '<div class="gh-res-stat">최고 콤보<b>' + s.maxCombo + '연속</b></div>' +
      '<div class="gh-res-stat">🏆 BEST SCORE<b>' + state.bestSpeed + '점</b></div>' +
      '<div class="gh-res-stat">획득 포인트<b>+' + s.pts + ' P</b></div>' +
      '</div>');
    h.push('<div class="gh-res-btns">' +
      '<button type="button" class="gh-btn gh-btn-gold gh-btn-full" data-act="speed-retry">⚡ 다시 도전 (60초)</button>' +
      '<button type="button" class="gh-btn gh-btn-out" data-act="share-speed">📤 결과 카드 복사</button>' +
      '<button type="button" class="gh-btn gh-btn-out" data-act="stage-close">닫기</button>' +
      '</div>');
    h.push('</div>');
    return h.join('');
  }
  function buildSpeedShare() {
    var s = speed;
    var w = loadP100();
    var lines = [];
    lines.push('⚡ 60초 타임어택 — 금융자격증4종 합격 캠퍼스');
    lines.push('');
    lines.push('점수 ' + s.score + '점 · 정답 ' + s.correct + ' / ' + s.answered + ' · 최고 콤보 ' + s.maxCombo + '연속');
    lines.push('🏆 내 BEST SCORE ' + state.bestSpeed + '점');
    lines.push('🔥 연속 출석 ' + state.streak + '일 · 💎 내 학습 포인트 ' + fmt(w.points) + ' P');
    lines.push('※ 무료 학습 포인트(P) 전용 — 현금화·환전·경품 없음');
    lines.push('출처: wangpro.kr/kofia/game-hub.html');
    return lines.join('\n');
  }

  /* ---------- 결과 카드 복사 모달 ---------- */
  var shareDoneName = '결과 카드';
  function openShare(text, opts) {
    opts = opts || {};
    shareDoneName = opts.done || '결과 카드';
    var m = $('shareModal');
    if (!m) return;
    var ta = $('shareText');
    if (ta) ta.value = text;
    if ($('shareTitle')) $('shareTitle').textContent = opts.title || '📤 결과 카드 복사';
    if ($('shareCopyMsg')) $('shareCopyMsg').textContent = '';
    if ($('shareCopy')) $('shareCopy').textContent = opts.copyLabel || '📋 결과 카드 복사하기';
    var nb = $('shareNative');
    if (nb) nb.hidden = !(opts.native && typeof navigator !== 'undefined' && typeof navigator.share === 'function');
    m.hidden = false;
  }
  function nativeShare() {
    var ta = $('shareText');
    if (!ta || typeof navigator === 'undefined' || typeof navigator.share !== 'function') return;
    var t = ($('shareTitle') && $('shareTitle').textContent) || '스터디 도전장';
    try { var pr = navigator.share({ title: t, text: ta.value }); if (pr && pr.catch) pr.catch(function () {}); } catch (e) {}
  }
  function closeShare() {
    var m = $('shareModal');
    if (m) m.hidden = true;
  }
  function fallbackCopy(ta) {
    try {
      ta.removeAttribute('readonly');
      ta.focus();
      ta.select();
      ta.setSelectionRange(0, ta.value.length);
      var ok = document.execCommand('copy');
      ta.setAttribute('readonly', 'readonly');
      return !!ok;
    } catch (e) { return false; }
  }
  function copyShare() {
    var ta = $('shareText'), msg = $('shareCopyMsg');
    if (!ta) return;
    var txt = ta.value;
    function done(ok) {
      if (msg) msg.textContent = ok ? ('✅ ' + shareDoneName + '가 복사되었습니다 — 원하는 곳에 붙여넣기 하세요.') : '⚠️ 자동 복사가 막혀 있어요 — 위 문구를 길게 눌러 전체 선택 후 복사해 주세요.';
      if (ok && $('shareCopy')) $('shareCopy').textContent = '✅ 복사됨';
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(function () { done(true); }, function () { done(fallbackCopy(ta)); });
    } else {
      done(fallbackCopy(ta));
    }
  }

  /* ---------- 이벤트 ---------- */
  function bindHub() {
    if ($('bossStart')) $('bossStart').addEventListener('click', startBoss);
    if ($('chMake')) $('chMake').addEventListener('click', function () { chOpenBuilder(null, null, ''); });
    if ($('chCopyAll')) $('chCopyAll').addEventListener('click', function () { chDoCopy(this); });
    if ($('dailyStart')) $('dailyStart').addEventListener('click', startDaily);
    if ($('speedStart')) $('speedStart').addEventListener('click', startSpeed);
    if ($('stageClose')) $('stageClose').addEventListener('click', closeStage);
    var body = $('stageBody');
    if (body) body.addEventListener('click', function (e) {
      var t = e.target && e.target.closest ? e.target.closest('[data-act]') : null;
      if (!t || t.disabled) return;
      var act = t.getAttribute('data-act');
      if (act === 'boss-opt') { bossAnswer(parseInt(t.getAttribute('data-opt'), 10)); return; }
      if (act === 'boss-next') { bossNext(); return; }
      if (act === 'boss-retry') { startBoss(); return; }
      if (act === 'daily-opt') { dailyAnswer(parseInt(t.getAttribute('data-opt'), 10)); return; }
      if (act === 'daily-next') { dailyNext(); return; }
      if (act === 'daily-retry') { startDaily(); return; }
      if (act === 'speed-opt') { speedAnswer(parseInt(t.getAttribute('data-opt'), 10)); return; }
      if (act === 'speed-retry') { startSpeed(); return; }
      if (act === 'share-speed') { openShare(buildSpeedShare()); return; }
      if (act === 'copy-wrong') { chDoCopy(t); return; }
      if (act === 'ch-opt') { chQuizAnswer(parseInt(t.getAttribute('data-opt'), 10)); return; }
      if (act === 'ch-next') { chQuizNext(); return; }
      if (act === 'ch-tab') { chTab(t.getAttribute('data-tab')); return; }
      if (act === 'ch-pick') { chPick(t.getAttribute('data-id')); return; }
      if (act === 'ch-sample') { chSample(); return; }
      if (act === 'ch-tminus') { chStep(-1); return; }
      if (act === 'ch-tplus') { chStep(1); return; }
      if (act === 'ch-create') { chCreate(); return; }
      if (act === 'ch-trial') { chTrialStart(); return; }
      if (act === 'boss-to-ch') { chFromBoss(); return; }
      if (act === 'ch-share-result') { openShare(chResultShareText(chQuiz), { title: '📤 스터디 도전장 결과 공유', copyLabel: '📋 카톡·밴드 공유 문구 복사', native: true, done: '결과 공유 문구' }); return; }
      if (act === 'ch-rechallenge') { chRechallenge(); return; }
      if (act === 'ch-redo-wrong') { chRedoWrong(); return; }
      if (act === 'retry-to-ch') { chRetryToCh(); return; }
      if (act === 'ch-invalid-boss') { startBoss(); return; }
      if (act === 'stage-close') { closeStage(); return; }
    });
    if ($('shareClose')) $('shareClose').addEventListener('click', closeShare);
    if ($('shareCopy')) $('shareCopy').addEventListener('click', copyShare);
    if ($('shareNative')) $('shareNative').addEventListener('click', nativeShare);
    var m = $('shareModal');
    if (m) m.addEventListener('click', function (e) { if (e.target === m) closeShare(); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        var mm = $('shareModal');
        if (mm && !mm.hidden) closeShare();
      }
    });
  }

  /* ---------- 시작 ---------- */
  function init() {
    if (state) return;
    state = loadGame();
    var merged = mergePredictWrong();
    ensureToday();
    var granted = ensureWeeklyShield();
    var rec = reconcile();
    save();
    bindHub();
    renderHub();
    chBoot();
    if (rec && rec.broken) toast('💔 연속 출석이 끊겼어요 — 오늘 3문제로 다시 시작! (최고 ' + state.bestStreak + '일)', 4400);
    else if (rec && rec.used > 0) toast('🛡️ 얼음 방패 ' + rec.used + '개가 빠진 날을 메워 연속 출석을 지켰어요!', 4400);
    else if (granted) toast('🛡️ 이번 주 얼음 방패 보충 완료 (' + state.shields + '개)', 3200);
    else if (merged > 0) toast('📚 예측 보드에서 틀린 문항 ' + merged + '개를 오답 뱅크에 담았어요', 3200);
  }

  window.KOFIA_GAME_HUB = {
    _state: function () { return state; },
    _wallet: function () { return loadP100(); },
    _items: ITEMS,
    _ch: function () { return { challenge: challenge, quiz: chQuiz, build: chBuild, battle: battle }; },
    _copyText: function () { var pl = chCopyPayload(); return chBuildCopyText(pl.ids, chCtxUrl()); },
    _parse: chParseUrl
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
