/*!
 * 🎯 자체 예측 시스템 · 2027 출제동형 적중 예상 100선 — UI·게임 모듈 (2026-12-29)
 * ---------------------------------------------------------------------------
 * · 데이터: predict100.js (window.KOFIA_PREDICT100 · 자체 제작 100문항)
 * · 기능: 자격증 필터(전체 100 · 투운사 55 · 펀드 15 · 증권 15 · 파생 15) ·
 *         내 포인트(P) · 연속 정답 콤보(🔥) · 오늘의 3문제 미션(0/3) · 등급 배지 ·
 *         출제 유력도 % + 👍/👎 투표(0표 시작 · localStorage 내 투표만 집계 · userBase 0) ·
 *         50P/100P/200P 걸고 4지선다 즉시 풀이 → 즉시 채점 · 한 줄 해설 · 약점 코드 [C-XX] ·
 *         3연속 +50P / 5연속 +100P 콤보 보너스 · 📤 내 예측 성적표 공유(복사) ·
 *         하단 CTA(무료 3분 진단기 · 계산 공식 1장 PDF · 인프런 투운사 합본 49,000원 · v5.2(616쪽) 교체 진행 중)
 * · 100% 무료 학습 포인트(P) 전용 — 현금화·환전·유료 충전·현물 경품 연동 0건
 * · localStorage 'kofia.p100.v2' (이 브라우저에만 저장) · 외부 전송 0 · 주관식 입력란 없음
 */
(function () {
  'use strict';
  var D = window.KOFIA_PREDICT100;
  if (!D || !D.items || !D.items.length) return;

  var KEY = 'kofia.p100.v2';
  var DEFAULT_POINTS = 1000;
  var STAKES = [50, 100, 200];
  var TIERS = [
    { idx: 0, name: '입문 예측가', icon: '🌱', min: 0, next: 10 },
    { idx: 1, name: '실전 전략가', icon: '⚔️', min: 10, next: 30 },
    { idx: 2, name: '출제 분석가', icon: '🔍', min: 30, next: 60 },
    { idx: 3, name: '적중 마스터', icon: '🏆', min: 60, next: null }
  ];
  var ITEMS = D.items;
  var EXAM = {};
  (D.exams || []).forEach(function (e) { EXAM[e.key] = e; });

  var state = null;
  var inited = false;
  var pendingCert = null;
  var msgTimer = null;
  var flashTimer = null;

  function tbRefHTML(id) { try { return (window.TBRef && window.TBRef.btn && id) ? window.TBRef.btn(id) : ''; } catch (e) { return ''; } }

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function fmt(n) { return Number(n).toLocaleString('ko-KR'); }
  function kstToday() {
    var d = new Date(Date.now() + 9 * 3600 * 1000);
    return d.getUTCFullYear() + '-' + pad2(d.getUTCMonth() + 1) + '-' + pad2(d.getUTCDate());
  }
  function stars(n) { var s = ''; for (var i = 0; i < n; i++) s += '★'; return s; }
  function diffCls(d) { return d === '상' ? 'high' : (d === '중' ? 'mid' : 'low'); }

  /* ── 상태 ── */
  function freshState() {
    return {
      v: 2, points: DEFAULT_POINTS, solved: {}, votes: {},
      streak: 0, best: 0, stake: 50,
      today: { d: kstToday(), ids: [], rewarded: false },
      filter: 'all', pos: 0
    };
  }
  function loadState() {
    var s = null;
    try { s = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { s = null; }
    if (!s || typeof s !== 'object' || s.v !== 2) return freshState();
    var f = freshState();
    s.points = (typeof s.points === 'number' && isFinite(s.points)) ? Math.max(0, Math.floor(s.points)) : f.points;
    if (!s.solved || typeof s.solved !== 'object') s.solved = {};
    if (!s.votes || typeof s.votes !== 'object') s.votes = {};
    s.streak = (typeof s.streak === 'number' && s.streak > 0) ? Math.floor(s.streak) : 0;
    s.best = (typeof s.best === 'number' && s.best >= s.streak) ? Math.floor(s.best) : s.streak;
    s.stake = STAKES.indexOf(s.stake) >= 0 ? s.stake : 50;
    if (!s.today || typeof s.today !== 'object' || !Array.isArray(s.today.ids)) s.today = { d: kstToday(), ids: [], rewarded: false };
    if (EXAM[s.filter] === undefined && s.filter !== 'all') s.filter = 'all';
    s.pos = (typeof s.pos === 'number' && s.pos >= 0) ? Math.floor(s.pos) : 0;
    return s;
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }

  function ensureToday() {
    var t = kstToday();
    if (!state.today || state.today.d !== t) {
      state.today = { d: t, ids: [], rewarded: false };
      save();
    }
  }

  /* ── 목록·현재 문항 ── */
  function filtered() {
    if (state.filter === 'all' || !EXAM[state.filter]) return ITEMS;
    return ITEMS.filter(function (q) { return q.exam === state.filter; });
  }
  function curPos(list) {
    var p = state.pos;
    if (!(p >= 0)) p = 0;
    if (p > list.length - 1) p = list.length - 1;
    state.pos = p;
    return p;
  }
  function curItem() {
    var list = filtered();
    return list[curPos(list)];
  }
  function nextUnsolvedPos(list, from) {
    var n = list.length;
    for (var k = 1; k <= n; k++) {
      var i = (from + k) % n;
      if (!state.solved[list[i].id]) return i;
    }
    return -1;
  }

  /* ── 등급·투표 ── */
  function solvedCount() {
    var n = 0;
    for (var k in state.solved) if (Object.prototype.hasOwnProperty.call(state.solved, k)) n++;
    return n;
  }
  function tierOf(n) {
    var t = TIERS[0];
    for (var i = 0; i < TIERS.length; i++) if (n >= TIERS[i].min) t = TIERS[i];
    return t;
  }
  function votePct(q) {
    var v = state.votes[q.id] || 0;
    var p = q.prob;
    if (v === 1) p = p + Math.max(1, Math.round((100 - q.prob) * 0.12));
    else if (v === -1) p = p - Math.max(1, Math.round(q.prob * 0.12));
    return Math.max(5, Math.min(99, p));
  }
  /* ── 표 집계: 0표 시작 · 이 브라우저에서 내가 누른 투표만 ±1 (허위 참여자 수 0 · userBase 0) ── */
  function voteCounts(q) {
    var v = state.votes[q.id] || 0;
    return { up: v === 1 ? 1 : 0, down: v === -1 ? 1 : 0 };
  }

  /* ── HUD ── */
  function renderHUD() {
    ensureToday();
    var solved = solvedCount();
    var t = tierOf(solved);
    var todayN = Math.min(3, state.today.ids.length);
    if ($('p100Points')) $('p100Points').textContent = fmt(state.points) + ' P';
    if ($('p100PointsSub')) $('p100PointsSub').textContent = '무료 학습용 · 현금화·환전 없음';
    if ($('p100Combo')) $('p100Combo').textContent = state.streak + '연속';
    if ($('p100ComboSub')) $('p100ComboSub').textContent = '최고 ' + state.best + '연속 · 3연속 +50P · 5연속 +100P';
    if ($('p100Mission')) $('p100Mission').textContent = todayN + '/3' + (state.today.rewarded ? ' 완료' : '');
    var dots = document.querySelectorAll('#p100MissionDots i');
    for (var i = 0; i < dots.length; i++) dots[i].className = i < todayN ? 'on' : '';
    if ($('p100Tier')) $('p100Tier').textContent = t.icon + ' ' + t.name;
    if ($('p100TierSub')) {
      $('p100TierSub').textContent = t.next === null
        ? '최고 등급 달성! · ' + solved + ' / ' + ITEMS.length + '문제'
        : '다음 등급까지 ' + Math.max(0, t.next - solved) + '문제 · ' + solved + ' / ' + ITEMS.length + '문제';
    }
    var segs = document.querySelectorAll('#p100TierBar i');
    for (var j = 0; j < segs.length; j++) segs[j].className = j <= t.idx ? 'on' : '';
    // 필터 칩 활성
    var chips = document.querySelectorAll('#p100Filters .p100-chip');
    for (var c = 0; c < chips.length; c++) {
      var on = chips[c].getAttribute('data-exam') === state.filter;
      chips[c].classList.toggle('on', on);
      chips[c].setAttribute('aria-pressed', on ? 'true' : 'false');
    }
  }

  /* ── 카드 ── */
  function renderCard() {
    var host = $('p100CardHost');
    if (!host) return;
    var list = filtered();
    if (!list.length) { host.innerHTML = ''; return; }
    var i = curPos(list);
    var q = list[i];
    var solved = state.solved[q.id];
    var ans = q.ans;
    var pct = votePct(q);
    var v = state.votes[q.id] || 0;
    var vc = voteCounts(q);
    var em = EXAM[q.exam] || { icon: '🎯', name: q.examName || q.exam };
    var h = [];
    h.push('<article class="p100-card' + (solved ? (solved.ok ? ' is-ok' : ' is-bad') : '') + '" id="p100Card" data-id="' + esc(q.id) + '">');
    h.push('<div class="p100-chead"><span class="p100-exam">' + em.icon + ' ' + esc(em.name) + '</span>' +
      '<span class="p100-subj">' + esc(q.subject) + '</span>' +
      '<span class="p100-idx" id="p100Index">문제 ' + pad2(i + 1) + ' / ' + list.length + '</span></div>');
    h.push('<div class="p100-probrow"><span class="p100-prob" id="p100Prob">🔥 출제 유력도 <b>' + pct + '%</b></span>' +
      '<span class="p100-bar" aria-hidden="true"><i id="p100ProbBar" style="width:' + pct + '%"></i></span></div>');
    h.push('<div class="p100-votes">' +
      '<button type="button" class="p100-vote up' + (v === 1 ? ' on' : '') + '" id="p100VoteUp" data-vote="1" aria-pressed="' + (v === 1 ? 'true' : 'false') + '">👍 출제될 듯</button>' +
      '<button type="button" class="p100-vote down' + (v === -1 ? ' on' : '') + '" id="p100VoteDown" data-vote="-1" aria-pressed="' + (v === -1 ? 'true' : 'false') + '">👎 낮을 듯</button>' +
      '<span class="p100-agg" id="p100VoteAgg" title="0표 시작 · 이 브라우저에서 내가 누른 투표만 집계합니다">집계 👍 ' + vc.up + ' · 👎 ' + vc.down + '</span></div>');
    h.push('<div class="p100-meta"><span class="p100-tag d-' + diffCls(q.diff) + '">난이도 ' + esc(q.diff) + '</span>' +
      '<span class="p100-tag st s' + q.stars + '">빈출 ' + stars(q.stars) + '</span>' +
      '<span class="p100-tag code">약점 코드 ' + esc(q.code) + '</span></div>');
    h.push('<p class="p100-stem" id="p100Stem">Q. ' + esc(q.q) + '</p>');
    h.push('<div class="p100-opts" id="p100Opts" role="group" aria-label="4지선다 보기">');
    for (var oi = 0; oi < 4; oi++) {
      var cls = 'p100-opt';
      if (solved) {
        if (oi === ans) cls += ' correct';
        else if (oi === solved.pick) cls += ' wrong';
      }
      h.push('<button type="button" class="' + cls + '" data-opt="' + oi + '"' + (solved ? ' disabled' : '') + '>' +
        '<span class="n">' + (oi + 1) + '</span><span class="t">' + esc(q.opts[oi]) + '</span></button>');
    }
    h.push('</div>');
    if (!solved) {
      h.push('<div class="p100-stakerow" id="p100StakeRow"><span class="lab">걸고 풀기</span>');
      for (var s = 0; s < STAKES.length; s++) {
        var st = STAKES[s];
        var dis = state.points < st;
        h.push('<button type="button" class="p100-stake' + (state.stake === st ? ' on' : '') + '" data-stake="' + st + '"' +
          (dis ? ' disabled' : '') + ' aria-pressed="' + (state.stake === st ? 'true' : 'false') + '">' + st + 'P</button>');
      }
      h.push('</div><p class="p100-stakenote">보기를 고르면 즉시 채점 · 정답이면 +P · 오답이면 −P · 3연속 +50P · 5연속 +100P 콤보 보너스</p>');
      if (state.points < 50) {
        h.push('<button type="button" class="p100-free" id="p100Free">🎁 무료 학습 포인트 +500P 회복</button>');
      }
    } else {
      var r1, r2;
      if (solved.ok) {
        r1 = '✅ 정답! +' + solved.stake + 'P' + (solved.bonus ? ' · 🔥 연속 보너스 +' + solved.bonus + 'P' : '');
        r2 = '건 포인트 ' + solved.stake + 'P · 현재 ' + state.streak + '연속 · 내 포인트 ' + fmt(state.points) + ' P';
      } else {
        r1 = '❌ 아쉬워요, 오답 · −' + solved.stake + 'P';
        r2 = '정답은 ' + (ans + 1) + '번 · 콤보 리셋 · 내 포인트 ' + fmt(state.points) + ' P';
      }
      h.push('<div class="p100-result ' + (solved.ok ? 'ok' : 'bad') + '" id="p100Result"><span class="r1">' + r1 + '</span><span class="r2">' + r2 + '</span></div>');
      h.push('<div class="p100-explain" id="p100Explain"><span class="lab">💬 한 줄 해설</span>' + esc(q.explain) + '</div>');
      h.push(tbRefHTML(q.id));
      h.push('<div class="p100-weakline"><span>📌 약점 코드</span><span class="c">' + esc(q.code) + '</span><span>' + esc(q.subject) + ' · 난이도 ' + esc(q.diff) + ' · 빈출 ' + stars(q.stars) + '</span></div>');
    }
    h.push('<div class="p100-nav">' +
      '<button type="button" class="p100-navbtn" id="p100Prev"' + (i <= 0 ? ' disabled' : '') + '>◀ 이전</button>' +
      '<button type="button" class="p100-navbtn" id="p100Skip">⏭ 안 푼 문제</button>' +
      '<button type="button" class="p100-navbtn primary" id="p100Next"' + (i >= list.length - 1 ? ' disabled' : '') + '>다음 ▶</button></div>');
    h.push('</article>');
    host.innerHTML = h.join('');
  }

  function renderAll() { renderHUD(); renderCard(); }

  function setMsg(text, kind) {
    var el = $('p100Msg');
    if (!el) return;
    el.textContent = text || '';
    el.className = 'p100-msg' + (kind ? ' ' + kind : '');
    if (msgTimer) clearTimeout(msgTimer);
    if (text) msgTimer = setTimeout(function () { if (el.textContent === text) { el.textContent = ''; el.className = 'p100-msg'; } }, 6500);
  }

  /* ── 채점 ── */
  function answer(opt) {
    var q = curItem();
    if (!q) return;
    if (state.solved[q.id]) return;
    var st = state.stake;
    if (state.points < st) {
      if (state.points >= 100) st = 100;
      else if (state.points >= 50) st = 50;
      else st = 0;
    }
    if (st <= 0) {
      setMsg('⚠️ 포인트가 50P 미만이에요 — 🎁 무료 학습 포인트 회복(+500P)을 눌러 계속 풀어 보세요.', 'bad');
      return;
    }
    ensureToday();
    var ok = (opt === q.ans);
    var bonus = 0;
    if (ok) {
      state.streak += 1;
      if (state.streak > state.best) state.best = state.streak;
      state.points += st;
      if (state.streak === 3) { bonus = 50; state.points += 50; }
      else if (state.streak >= 5 && state.streak % 5 === 0) { bonus = 100; state.points += 100; }
    } else {
      state.streak = 0;
      state.points = Math.max(0, state.points - st);
    }
    state.solved[q.id] = { pick: opt, stake: st, ok: ok, bonus: bonus };
    var missionBonus = 0;
    if (state.today.ids.indexOf(q.id) === -1) state.today.ids.push(q.id);
    if (state.today.ids.length >= 3 && !state.today.rewarded) {
      state.today.rewarded = true;
      missionBonus = 100;
      state.points += 100;
    }
    save();
    renderAll();
    flashPoints();
    if (missionBonus) setMsg('🎯 오늘의 3문제 미션 완료! +' + missionBonus + 'P 보너스 (오늘 하루 1회)', 'ok');
    else if (bonus) setMsg('🔥 ' + state.streak + '연속 정답 보너스 +' + bonus + 'P!', 'ok');
    else if (ok) setMsg('✅ 정답! +' + st + 'P · 콤보 ' + state.streak + '연속', 'ok');
    else setMsg('❌ 오답 · −' + st + 'P · 콤보 리셋 — 해설과 약점 코드 ' + q.code + '를 확인하세요.', 'bad');
  }
  function flashPoints() {
    var el = document.querySelector('.p100-hc.hc-pts');
    if (!el) return;
    el.classList.remove('flash');
    // reflow → 애니메이션 재시작
    void el.offsetWidth;
    el.classList.add('flash');
    if (flashTimer) clearTimeout(flashTimer);
    flashTimer = setTimeout(function () { el.classList.remove('flash'); }, 520);
  }

  function setStake(st) {
    if (STAKES.indexOf(st) < 0) return;
    if (state.points < st) { setMsg('⚠️ 내 포인트가 ' + fmt(state.points) + ' P — ' + st + 'P를 걸 수 없어요.', 'bad'); return; }
    state.stake = st;
    save();
    renderCard();
  }

  function vote(dir) {
    var q = curItem();
    if (!q) return;
    if (state.votes[q.id] === dir) delete state.votes[q.id];
    else state.votes[q.id] = dir;
    save();
    renderCard();
    var pct = votePct(q);
    if (state.votes[q.id] === 1) setMsg('👍 출제될 듯 투표! 내 예측 출제 유력도 → ' + pct + '%', 'ok');
    else if (state.votes[q.id] === -1) setMsg('👎 낮을 듯 투표! 내 예측 출제 유력도 → ' + pct + '%', 'bad');
    else setMsg('투표를 취소했습니다 · 출제 유력도 ' + pct + '%');
  }

  function go(delta) {
    var list = filtered();
    var i = curPos(list) + delta;
    if (i < 0 || i > list.length - 1) return;
    state.pos = i;
    save();
    renderCard();
    scrollCardTop();
  }
  function skipUnsolved() {
    var list = filtered();
    var i = nextUnsolvedPos(list, curPos(list));
    if (i < 0) { setMsg('🎉 이 필터의 100% 문항을 모두 풀었어요! 다른 자격증 필터에도 도전해 보세요.', 'ok'); return; }
    state.pos = i;
    save();
    renderCard();
    scrollCardTop();
  }
  function scrollCardTop() {
    var el = $('p100CardHost');
    if (!el) return;
    try { el.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) { try { el.scrollIntoView(); } catch (e2) {} }
  }

  function setFilter(f) {
    if (f !== 'all' && !EXAM[f]) f = 'all';
    state.filter = f;
    var list = filtered();
    var i = nextUnsolvedPos(list, -1);
    state.pos = i >= 0 ? i : 0;
    save();
    renderAll();
    var name = f === 'all' ? '전체 100문항' : (EXAM[f].icon + ' ' + EXAM[f].name + ' ' + list.length + '문항');
    setMsg('필터: ' + name);
  }

  /* ── 성적표 공유 ── */
  function buildShareText() {
    var total = ITEMS.length;
    var solvedN = 0, okN = 0, codes = {};
    for (var id in state.solved) {
      if (!Object.prototype.hasOwnProperty.call(state.solved, id)) continue;
      var r = state.solved[id];
      solvedN++;
      if (r.ok) okN++;
      else {
        var q = null;
        for (var i = 0; i < ITEMS.length; i++) if (ITEMS[i].id === id) { q = ITEMS[i]; break; }
        if (q) codes[q.code] = (codes[q.code] || 0) + 1;
      }
    }
    var rate = solvedN ? Math.round(okN * 100 / solvedN) : 0;
    var t = tierOf(solvedN);
    var weak = Object.keys(codes).sort(function (a, b) { return codes[b] - codes[a]; }).slice(0, 3);
    var lines = [];
    lines.push('🎯 기출이 뜨기 전, AI와 한판! 승부 결과는 시험날 공개!');
    lines.push('자체 예측 시스템 · 2027 출제동형 적중 예상 100선');
    lines.push('');
    lines.push('🏅 내 등급: ' + t.icon + ' ' + t.name);
    lines.push('📝 푼 문제: ' + solvedN + ' / ' + total + ' · 정답률 ' + rate + '% (' + okN + ' / ' + solvedN + ')');
    lines.push('🔥 최고 연속 정답: ' + state.best + '연속');
    lines.push('💎 내 포인트: ' + fmt(state.points) + ' P (무료 학습 포인트 · 현금화·환전 없음)');
    lines.push('📌 약점 코드 TOP 3: ' + (weak.length ? weak.join(' · ') : '아직 없음 (오답을 풀면 자동 집계)'));
    lines.push('');
    lines.push('※ 금투협 비공개 시험으로 문항 복원·공개는 하지 않으며, 시험 후 공개 후기 기반 체감 난이도·주제 적중 경향 리포트만 제공합니다.');
    lines.push('출처: wangpro.kr · 2027 출제동형 적중 예상 100선');
    return lines.join('\n');
  }
  function openShare() {
    var modal = $('p100ShareModal');
    if (!modal) return;
    var ta = $('p100ShareText');
    if (ta) ta.value = buildShareText();
    if ($('p100CopyMsg')) $('p100CopyMsg').textContent = '';
    if ($('p100ShareCopy')) $('p100ShareCopy').textContent = '📋 성적표 복사하기';
    modal.hidden = false;
  }
  function closeShare() {
    var modal = $('p100ShareModal');
    if (modal) modal.hidden = true;
  }
  function copyShare() {
    var ta = $('p100ShareText');
    var msg = $('p100CopyMsg');
    if (!ta) return;
    var txt = ta.value;
    function done(ok) {
      if (msg) msg.textContent = ok ? '✅ 성적표가 복사되었습니다 — 원하는 곳에 붙여넣기 하세요.' : '⚠️ 자동 복사가 막혀 있어요 — 위 문구를 길게 눌러 전체 선택 후 복사해 주세요.';
      if (ok && $('p100ShareCopy')) $('p100ShareCopy').textContent = '✅ 복사됨';
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(function () { done(true); }, function () { done(fallbackCopy(ta)); });
    } else {
      done(fallbackCopy(ta));
    }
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

  function resetAll() {
    if (!window.confirm('예측 보드의 포인트·풀이 기록을 처음 상태(1,000 P)로 되돌릴까요?')) return;
    state = freshState();
    if (pendingCert) state.filter = pendingCert;
    save();
    renderAll();
    setMsg('♻️ 예측 보드를 초기화했습니다 · 1,000 P');
  }
  function freePoints() {
    state.points += 500;
    save();
    renderAll();
    flashPoints();
    setMsg('🎁 무료 학습 포인트 +500P 회복! (현금 가치 없는 학습용 포인트)', 'ok');
  }

  /* ── 이벤트 ── */
  function bind() {
    var host = $('p100CardHost');
    if (host) host.addEventListener('click', function (e) {
      var t = e.target;
      if (!t || !t.closest) return;
      var optBtn = t.closest('[data-opt]');
      if (optBtn && !optBtn.disabled) { answer(parseInt(optBtn.getAttribute('data-opt'), 10)); return; }
      var voteBtn = t.closest('[data-vote]');
      if (voteBtn) { vote(parseInt(voteBtn.getAttribute('data-vote'), 10)); return; }
      var stakeBtn = t.closest('[data-stake]');
      if (stakeBtn && !stakeBtn.disabled) { setStake(parseInt(stakeBtn.getAttribute('data-stake'), 10)); return; }
      if (t.closest('#p100Prev')) { go(-1); return; }
      if (t.closest('#p100Next')) { go(1); return; }
      if (t.closest('#p100Skip')) { skipUnsolved(); return; }
      if (t.closest('#p100Free')) { freePoints(); return; }
    });
    var fl = $('p100Filters');
    if (fl) fl.addEventListener('click', function (e) {
      var t = e.target && e.target.closest ? e.target.closest('[data-exam]') : null;
      if (t) setFilter(t.getAttribute('data-exam'));
    });
    if ($('p100Share')) $('p100Share').addEventListener('click', openShare);
    if ($('p100Reset')) $('p100Reset').addEventListener('click', resetAll);
    if ($('p100ShareClose')) $('p100ShareClose').addEventListener('click', closeShare);
    if ($('p100ShareCopy')) $('p100ShareCopy').addEventListener('click', copyShare);
    var modal = $('p100ShareModal');
    if (modal) modal.addEventListener('click', function (e) { if (e.target === modal) closeShare(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && modal && !modal.hidden) closeShare(); });
  }

  /* ── 공개 API ── */
  function init() {
    if (inited) return;
    inited = true;
    state = loadState();
    if (pendingCert) { state.filter = pendingCert; pendingCert = null; }
    bind();
    renderAll();
    if (solvedCount() > 0) {
      setMsg('💾 이 브라우저에 저장된 예측 기록 ' + solvedCount() + '건을 불러왔어요 · ' + fmt(state.points) + ' P');
    }
  }
  function syncCert(cert) {
    var f = (cert && EXAM[cert]) ? cert : 'all';
    if (!inited) { pendingCert = f; return; }
    if (state.filter === f) { renderAll(); return; }
    state.filter = f;
    var list = filtered();
    var i = nextUnsolvedPos(list, -1);
    state.pos = i >= 0 ? i : 0;
    save();
    renderAll();
  }

  window.KOFIA_PREDICT100_UI = { init: init, syncCert: syncCert, _state: function () { return state; } };
})();
