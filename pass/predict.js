/*!
 * 🎯 공인중개사 1차 — AI vs 수험생 100문제 출제 확률 대결 (pass/predict.js)
 * · 데이터: pass/predict100.js (window.PASS_PREDICT100) — 실제 시험과 같은 5지선다(①~⑤) 100문항
 * · 저장: 이 브라우저 localStorage 'pass.predict100.v2' 만 — 서버 전송 0 · 외부 API 0
 * · 초기 수험생 투표 0표(허위 참여자 수 없음) — 실제 투표한 것만 집계
 * · 100% 무료 학습 포인트(P) 전용: 현금화·환전·경품·유료 충전 0
 * · 2026-12-29 신설 · 2026-12-29 5지선다(①~⑤) 복구(v2 — 이전 버전 캐시와 키 분리) + 문항별 출제 근거 표시
 */
(function () {
  'use strict';
  var DATA = window.PASS_PREDICT100;
  if (!DATA || !DATA.questions) return;

  var KEY = 'pass.predict100.v2';
  var START_POINTS = 1000;
  var STAKES = [50, 100, 200];
  var MISSION_N = 3;
  var MISSION_REWARD = 100;
  var CNO = ['①', '②', '③', '④', '⑤'];
  var TIERS = [
    { min: 30, name: '👑 수석 예측가' },
    { min: 15, name: '🏆 예측 달인' },
    { min: 5,  name: '🎯 출제 저격수' },
    { min: 1,  name: '🔍 기출 탐정' },
    { min: 0,  name: '🌱 예측 새싹' }
  ];

  var QMAP = {};
  DATA.questions.forEach(function (q) { QMAP[q.id] = q; });

  var filter = 'all';

  /* ───────── 유틸 ───────── */
  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  function fmt(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function todayKST() { return new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10); }
  function dateOfKST(ts) { return new Date(ts + 9 * 3600 * 1000).toISOString().slice(0, 10); }
  function subjShort(id) {
    for (var i = 0; i < DATA.subjects.length; i++) if (DATA.subjects[i].id === id) return DATA.subjects[i].short;
    return id;
  }

  /* ───────── 상태 ───────── */
  function blankState() {
    return {
      v: 2, points: START_POINTS, stake: 50, combo: 0, bestCombo: 0,
      votes: {}, solved: {}, missionRewardDate: '', startedAt: Date.now()
    };
  }
  function loadState() {
    var raw = null, s = null;
    try { raw = localStorage.getItem(KEY); } catch (e) {}
    if (raw) { try { s = JSON.parse(raw); } catch (e) { s = null; } }
    if (!s || typeof s !== 'object') return blankState();
    var out = blankState();
    if (typeof s.points === 'number' && isFinite(s.points) && s.points >= 0) out.points = Math.floor(s.points);
    if (STAKES.indexOf(s.stake) !== -1) out.stake = s.stake;
    if (typeof s.combo === 'number' && isFinite(s.combo) && s.combo >= 0) out.combo = Math.floor(s.combo);
    if (typeof s.bestCombo === 'number' && isFinite(s.bestCombo) && s.bestCombo >= 0) out.bestCombo = Math.floor(s.bestCombo);
    if (typeof s.missionRewardDate === 'string') out.missionRewardDate = s.missionRewardDate;
    if (typeof s.startedAt === 'number') out.startedAt = s.startedAt;
    if (s.votes && typeof s.votes === 'object') {
      Object.keys(s.votes).forEach(function (id) {
        if (QMAP[id] && (s.votes[id] === 'high' || s.votes[id] === 'low')) out.votes[id] = s.votes[id];
      });
    }
    if (s.solved && typeof s.solved === 'object') {
      Object.keys(s.solved).forEach(function (id) {
        var v = s.solved[id], q = QMAP[id];
        if (!q || !v) return;
        var c = Number(v.c);
        if (c < 1 || c > 5) return;
        out.solved[id] = {
          c: c, ok: c === q.answer, s: Number(v.s) || 0, b: Number(v.b) || 0,
          ts: Number(v.ts) || Date.now()
        };
      });
    }
    return out;
  }
  var state = loadState();
  function saveState() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }

  /* ───────── 집계 ───────── */
  function solvedCount() { return Object.keys(state.solved).length; }
  function correctCount() {
    var n = 0;
    Object.keys(state.solved).forEach(function (id) { if (state.solved[id].ok) n++; });
    return n;
  }
  function todaySolved() {
    var t = todayKST(), n = 0;
    Object.keys(state.solved).forEach(function (id) { if (dateOfKST(state.solved[id].ts) === t) n++; });
    return n;
  }
  function voteStats() {
    var h = 0, l = 0;
    Object.keys(state.votes).forEach(function (id) { if (state.votes[id] === 'high') h++; else l++; });
    var n = h + l;
    return { high: h, low: l, n: n, pct: n ? Math.round(h / n * 100) : 0 };
  }
  function tierOf(n) {
    for (var i = 0; i < TIERS.length; i++) if (n >= TIERS[i].min) return TIERS[i];
    return TIERS[TIERS.length - 1];
  }
  function effStake() { return state.points >= state.stake ? state.stake : 0; }

  /* ───────── HUD ───────── */
  function renderHud() {
    var vs = voteStats();
    $('hudAi').textContent = DATA.summary.aiAvg + '%';
    $('hudStu').textContent = vs.n ? (vs.pct + '%') : '0표';
    $('hudStuSub').textContent = vs.n
      ? ('출제될 듯 ' + vs.high + '표 · ' + vs.n + '문항 투표')
      : '아직 투표 없음';
    $('hudPoints').textContent = fmt(state.points) + ' P';
    var cb = $('hudCombo');
    cb.textContent = String(state.combo);
    cb.className = state.combo > 0 ? 'hot' : '';
    var tc = todaySolved();
    var m = Math.min(tc, MISSION_N);
    $('hudMission').textContent = m + '/' + MISSION_N;
    $('missionBar').style.width = Math.round(m / MISSION_N * 100) + '%';
    var msg;
    if (state.missionRewardDate === todayKST()) {
      msg = '🎉 오늘의 3문제 미션 달성! <b>+' + MISSION_REWARD + 'P</b> 지급 완료';
    } else if (tc >= MISSION_N) {
      msg = '오늘의 3문제 미션 완료 — 내일 다시 도전!';
    } else {
      msg = '오늘 ' + tc + '/' + MISSION_N + '문제 — 3문제를 풀면 <b>+' + MISSION_REWARD + 'P</b> 보너스!';
      if (state.points < STAKES[0]) msg += ' (포인트 부족 시 무료 연습 가능)';
    }
    $('missionMsg').innerHTML = msg;
    $('hudTier').textContent = tierOf(solvedCount()).name;

    var btns = document.querySelectorAll('.pt-stake-btn');
    for (var i = 0; i < btns.length; i++) {
      var s = Number(btns[i].getAttribute('data-stake'));
      var on = s === state.stake;
      btns[i].classList.toggle('is-on', on);
      btns[i].setAttribute('aria-pressed', on ? 'true' : 'false');
      btns[i].classList.toggle('is-short', state.points < s);
    }
  }

  /* ───────── 필터 칩 ───────── */
  function renderChips() {
    var html = '<button type="button" class="pt-chip' + (filter === 'all' ? ' is-on' : '') + '" data-subject="all" aria-pressed="' + (filter === 'all' ? 'true' : 'false') + '">전체 <small>' + DATA.questions.length + '</small></button>';
    DATA.subjects.forEach(function (s) {
      var on = s.id === filter;
      html += '<button type="button" class="pt-chip' + (on ? ' is-on' : '') + '" data-subject="' + esc(s.id) + '" aria-pressed="' + (on ? 'true' : 'false') + '">' +
        esc(s.icon || '') + ' ' + esc(s.short) + ' <small>' + s.count + '</small></button>';
    });
    $('chips').innerHTML = html;
  }

  /* ───────── 카드 ───────── */
  function voteResHTML(id) {
    var v = state.votes[id];
    if (!v) return '👥 수험생 투표 <b>0표</b> — 아직 투표 없음 (첫 투표를 남겨보세요)';
    if (v === 'high') return '👥 수험생 투표 <b>1표 — 출제될 듯 100%</b> · 내 예측 🔥 출제될 듯';
    return '👥 수험생 투표 <b>1표 — 낮을 듯 100%</b> · 내 예측 💤 낮을 듯';
  }

  function bodyHTML(q) {
    if (!q.body || !q.body.length) return '';
    var h = '<div class="pq-body">';
    for (var i = 0; i < q.body.length; i++) h += '<p>' + esc(q.body[i]) + '</p>';
    h += '</div>';
    return h;
  }

  function resultHTML(q, st) {
    var stake = st.s || 0;
    var bonus = st.b || 0;
    var gain = stake + bonus;
    var h = '<p class="pq-verdict">';
    if (st.ok) {
      h += '✅ 정답! <small>' + (stake ? '+' + fmt(gain) + 'P' : '무료 연습 · 포인트 변동 없음') + '</small>';
    } else {
      h += '❌ 오답… 정답은 ' + CNO[q.answer - 1] + ' <small>' + (stake ? '-' + fmt(stake) + 'P · 콤보 리셋' : '무료 연습 · 포인트 변동 없음') + '</small>';
    }
    h += '</p>';
    var line;
    if (stake > 0) {
      line = st.ok
        ? ('건 포인트 ' + stake + 'P 회수' + (bonus ? ' + 콤보 보너스 ' + bonus + 'P' : '') + ' = +' + fmt(gain) + 'P')
        : ('건 포인트 ' + stake + 'P 차감 · 연속 정답 콤보 리셋');
    } else {
      line = '내 포인트가 50P 미만이라 무료 연습으로 채점했어요 (포인트 변동 없음)';
    }
    h += '<p class="pq-pointline">' + esc(line) + '</p>';
    if (q.reasonDetail || q.reason) {
      h += '<div class="pq-reasonbox"><b class="pq-reasonbox-t">📊 출제 근거 — 실제 기출 이력</b>' +
           '<p class="pq-reasonbox-b">' + esc(q.reasonDetail || q.reason) + '</p></div>';
    }
    h += '<span class="pq-explabel">해설</span>';
    h += '<p class="pq-explain">' + esc(q.explain) + '</p>';
    h += '<p class="pq-basis">출처: ' + esc(q.srcLabel) + ' · ' + esc(q.subjectShort) + ' ' + esc(q.unit) + (q.lawUpdated ? ' · ⚖️ 최신 개정 반영' : '') + '</p>';
    return h;
  }

  function cardHTML(q) {
    var st = state.solved[q.id];
    var v = state.votes[q.id] || '';
    var diffCls = q.difficulty === '상' ? 'd2' : (q.difficulty === '중' ? 'd1' : 'd0');
    var stars = '';
    for (var s = 0; s < 5; s++) stars += (s < q.stars ? '★' : '☆');

    var h = '';
    h += '<article class="pq' + (st ? ' is-done' : '') + '" data-id="' + q.id + '" data-subject="' + q.subject + '" aria-labelledby="stem-' + q.id + '">';
    h += '<div class="pq-head">';
    h += '<span class="pq-no">No.' + (q.no < 10 ? '0' + q.no : q.no) + '</span>';
    h += '<span class="pq-subj" data-sc="' + q.subject + '">' + esc(q.subjectShort) + '</span>';
    h += '<span class="pq-unit">' + esc(q.unit) + '</span>';
    h += '<span class="pq-meta"><i class="pq-diff ' + diffCls + '">난이도 ' + esc(q.difficulty) + '</i>' +
         '<span class="pq-stars" aria-label="빈출 별점 ' + q.stars + '점 (5점 만점)">' + stars + '</span></span>';
    h += '</div>';
    h += '<div class="pq-prob">';
    h += '<div class="pq-prob-row"><span class="pq-ai">🤖 AI 예측 <b>' + q.aiProb + '%</b></span>' +
         '<span class="pq-topic">' + esc(q.srcLabel) + ' 기출</span></div>';
    h += '<div class="pq-bar" aria-hidden="true"><span style="width:' + q.aiProb + '%"></span></div>';
    h += '</div>';
    if (q.reason) h += '<p class="pq-reason">' + esc(q.reason) + '</p>';
    h += '<p class="pq-stem" id="stem-' + q.id + '">' + esc(q.stem) + '</p>';
    h += bodyHTML(q);
    h += '<div class="pq-vote" role="group" aria-label="내 예측 투표 — 이 문제가 출제될까요?">';
    h += '<button type="button" class="pq-vbtn up' + (v === 'high' ? ' is-on' : '') + '" data-act="vote" data-vote="high" aria-pressed="' + (v === 'high' ? 'true' : 'false') + '">🔥 출제될 듯</button>';
    h += '<button type="button" class="pq-vbtn down' + (v === 'low' ? ' is-on' : '') + '" data-act="vote" data-vote="low" aria-pressed="' + (v === 'low' ? 'true' : 'false') + '">💤 낮을 듯</button>';
    h += '</div>';
    h += '<p class="pq-vres" data-role="vres">' + voteResHTML(q.id) + '</p>';
    h += '<div class="pq-choices" role="group" aria-label="5지선다 보기 — 누르면 즉시 채점">';
    for (var c = 1; c <= 5; c++) {
      var cls = 'pq-choice';
      var dis = '';
      if (st) {
        dis = ' disabled';
        if (c === q.answer) cls += ' is-correct';
        else if (c === st.c) cls += ' is-wrong';
        else cls += ' is-dim';
      }
      h += '<button type="button" class="' + cls + '" data-act="pick" data-choice="' + c + '"' + dis + '>' +
           '<b class="pq-cno">' + CNO[c - 1] + '</b><span>' + esc(q.choices[c - 1]) + '</span></button>';
    }
    h += '</div>';
    h += '<div class="pq-result" data-role="result"' + (st ? '' : ' hidden') + '>' + (st ? resultHTML(q, st) : '') + '</div>';
    h += '</article>';
    return h;
  }

  function renderList() {
    var qs = DATA.questions.filter(function (q) { return filter === 'all' || q.subject === filter; });
    $('listCap').textContent = '📋 ' + (filter === 'all' ? '전체' : subjShort(filter)) + ' ' + qs.length +
      '문항 · 카드마다 ① 내 예측 투표 → ② 걸고 5지선다 즉시 풀이';
    var html = '';
    for (var i = 0; i < qs.length; i++) html += cardHTML(qs[i]);
    $('list').innerHTML = html;
  }

  /* ───────── 동작 ───────── */
  function toast(msg) {
    var t = $('toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('is-on');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { t.classList.remove('is-on'); }, 2300);
  }

  function toggleVote(id, side, card) {
    if (!QMAP[id]) return;
    if (state.votes[id] === side) delete state.votes[id];
    else state.votes[id] = side;
    saveState();
    var v = state.votes[id] || '';
    if (card) {
      var up = card.querySelector('.pq-vbtn.up'), down = card.querySelector('.pq-vbtn.down');
      if (up) { up.classList.toggle('is-on', v === 'high'); up.setAttribute('aria-pressed', v === 'high' ? 'true' : 'false'); }
      if (down) { down.classList.toggle('is-on', v === 'low'); down.setAttribute('aria-pressed', v === 'low' ? 'true' : 'false'); }
      var vr = card.querySelector('[data-role="vres"]');
      if (vr) vr.innerHTML = voteResHTML(id);
    }
    renderHud();
    toast(v === 'high' ? '🔥 내 예측: 출제될 듯' : (v === 'low' ? '💤 내 예측: 낮을 듯' : '↩️ 투표를 취소했어요'));
  }

  function updateCardAfterPick(card, q, st) {
    card.classList.add('is-done');
    var btns = card.querySelectorAll('.pq-choice');
    for (var i = 0; i < btns.length; i++) {
      var c = Number(btns[i].getAttribute('data-choice'));
      btns[i].disabled = true;
      btns[i].classList.remove('is-correct', 'is-wrong', 'is-dim');
      if (c === q.answer) btns[i].classList.add('is-correct');
      else if (c === st.c) btns[i].classList.add('is-wrong');
      else btns[i].classList.add('is-dim');
    }
    var res = card.querySelector('[data-role="result"]');
    if (res) {
      res.className = 'pq-result ' + (st.ok ? 'ok' : 'no');
      res.innerHTML = resultHTML(q, st);
      res.hidden = false;
      try { res.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
      catch (e) { try { res.scrollIntoView(false); } catch (e2) {} }
    }
  }

  function pickAnswer(id, c) {
    var q = QMAP[id];
    if (!q) return;
    if (state.solved[id]) return;
    if (!(c >= 1 && c <= 5)) return;
    var card = document.querySelector('.pq[data-id="' + id + '"]');
    var stake = effStake();
    var ok = (c === q.answer);
    var bonus = 0;
    if (ok) {
      state.combo = state.combo + 1;
      if (state.combo === 3) bonus = 50;
      else if (state.combo >= 5 && state.combo % 5 === 0) bonus = 100;
      if (state.combo > state.bestCombo) state.bestCombo = state.combo;
      state.points += stake + bonus;
    } else {
      state.combo = 0;
      state.points -= stake;
      if (state.points < 0) state.points = 0;
    }
    state.solved[id] = { c: c, ok: ok, s: stake, b: bonus, ts: Date.now() };

    var t = todayKST();
    var tc = todaySolved();
    var missionHit = false;
    if (tc >= MISSION_N && state.missionRewardDate !== t) {
      state.missionRewardDate = t;
      state.points += MISSION_REWARD;
      missionHit = true;
    }
    saveState();
    if (card) updateCardAfterPick(card, q, state.solved[id]);
    renderHud();

    var msg;
    if (ok) {
      msg = stake
        ? ('✅ 정답! +' + fmt(stake + bonus) + 'P' + (bonus ? ' (콤보 보너스 +' + bonus + 'P)' : ''))
        : '✅ 정답! (무료 연습)';
    } else {
      msg = '❌ 오답… 정답은 ' + CNO[q.answer - 1] + ' · 해설을 확인하세요';
    }
    if (missionHit) msg = '🎉 오늘의 3문제 미션 달성 +' + MISSION_REWARD + 'P! ' + msg;
    toast(msg);
  }

  /* ───────── 성적표 공유 ───────── */
  function shareText() {
    var solved = solvedCount(), correct = correctCount();
    var acc = solved ? Math.round(correct / solved * 100) : 0;
    var vs = voteStats();
    var tier = tierOf(solved);
    var lines = [
      '🎯 기출이 뜨기 전, AI와 한판! 승부 결과는 시험날 공개!',
      '【공인중개사 1차 AI vs 수험생 100문제 출제 확률 대결 · 내 성적표】',
      '· 푼 문제 ' + solved + '/100 · 정답 ' + correct + ' (' + acc + '%)',
      '· 최고 콤보 🔥' + state.bestCombo + ' · 등급 ' + tier.name,
      '· 내 포인트 ' + fmt(state.points) + 'P (무료 학습 포인트 · 현금화·환전 없음)',
      '· AI 예측 평균 ' + DATA.summary.aiAvg + '% vs 내 예측 투표 ' + vs.n + '문항' + (vs.n ? (' (출제될 듯 ' + vs.pct + '%)') : ' (아직 투표 없음)'),
      '출처: wangpro.kr · 기출이 뜨기 전, AI와 한판! 승부 결과는 시험날 공개!',
      'https://wangpro.kr/pass/predict-duel.html'
    ];
    return lines.join('\n');
  }

  function openShare() {
    var modal = $('shareModal');
    if (!modal) return;
    var ta = $('shareText');
    if (ta) ta.value = shareText();
    if ($('copyMsg')) $('copyMsg').textContent = '';
    if ($('shareCopy')) $('shareCopy').textContent = '📋 성적표 복사하기';
    modal.hidden = false;
    try { if (ta) ta.focus(); } catch (e) {}
  }
  function closeShare() {
    var modal = $('shareModal');
    if (modal) modal.hidden = true;
  }
  function legacyCopy(txt) {
    try {
      var ta = document.createElement('textarea');
      ta.value = txt;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      ta.style.top = '0';
      document.body.appendChild(ta);
      ta.select();
      ta.setSelectionRange(0, ta.value.length);
      var ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch (e) { return false; }
  }
  function copyShare() {
    var ta = $('shareText');
    var msg = $('copyMsg');
    if (!ta) return;
    var txt = ta.value;
    function done(ok) {
      if (msg) msg.textContent = ok ? '✅ 성적표가 복사되었습니다 — 원하는 곳에 붙여넣기 하세요.' : '⚠️ 자동 복사가 막혀 있어요 — 위 문구를 길게 눌러 전체 선택 후 복사해 주세요.';
      if (ok && $('shareCopy')) $('shareCopy').textContent = '✅ 복사됨';
    }
    if (navigator.clipboard && navigator.clipboard.writeText && window.isSecureContext) {
      navigator.clipboard.writeText(txt).then(function () { done(true); }, function () { done(legacyCopy(txt)); });
    } else {
      done(legacyCopy(txt));
    }
  }

  /* ───────── 초기화 ───────── */
  function resetAll() {
    state = blankState();
    saveState();
    renderChips();
    renderList();
    renderHud();
    toast('🔄 기록을 초기화했어요 (1,000P 시작)');
  }

  function onClick(e) {
    var btn = e.target && e.target.closest ? e.target.closest('button') : null;
    if (!btn) return;
    var card = btn.closest('.pq');
    if (!card) return;
    var id = card.getAttribute('data-id');
    var act = btn.getAttribute('data-act');
    if (act === 'vote') toggleVote(id, btn.getAttribute('data-vote'), card);
    else if (act === 'pick') pickAnswer(id, Number(btn.getAttribute('data-choice')));
  }

  function init() {
    renderChips();
    renderList();
    renderHud();

    $('list').addEventListener('click', onClick);
    $('chips').addEventListener('click', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('button[data-subject]') : null;
      if (!b) return;
      var next = b.getAttribute('data-subject');
      if (next === filter) return;
      filter = next;
      renderChips();
      renderList();
    });
    $('stakeBox').addEventListener('click', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('button[data-stake]') : null;
      if (!b) return;
      var s = Number(b.getAttribute('data-stake'));
      if (STAKES.indexOf(s) === -1) return;
      state.stake = s;
      saveState();
      renderHud();
      toast('💰 걸 포인트 ' + s + 'P 선택');
    });
    $('shareTop').addEventListener('click', openShare);
    $('shareBottom').addEventListener('click', openShare);
    $('shareClose').addEventListener('click', closeShare);
    $('shareCopy').addEventListener('click', copyShare);
    var modal = $('shareModal');
    if (modal) modal.addEventListener('click', function (e) { if (e.target === modal) closeShare(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && modal && !modal.hidden) closeShare(); });
    $('resetBtn').addEventListener('click', function () {
      if (window.confirm('포인트·투표·풀이 기록을 모두 초기화할까요?')) resetAll();
    });
  }

  /* 검증용 읽기 전용 API (외부 전송 없음 · 로컬 계산만) */
  window.PASS_PREDICT100_APP = {
    data: DATA,
    getState: function () { return JSON.parse(JSON.stringify(state)); },
    stats: function () {
      return {
        solved: solvedCount(), correct: correctCount(), today: todaySolved(),
        votes: voteStats(), tier: tierOf(solvedCount()).name, effStake: effStake()
      };
    },
    shareText: shareText,
    reset: resetAll,
    pick: pickAnswer,
    vote: function (id, side) {
      var card = document.querySelector('.pq[data-id="' + id + '"]');
      toggleVote(id, side, card);
    }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
