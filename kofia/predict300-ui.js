/*!
 * 🎯 자격증별 합격 예측시스템 — 무료 100문제 진단 · 유료 정밀 300문제 (2026-12-31)
 * ---------------------------------------------------------------------------
 * · 무료 버전(핵심 100문제 진단) : data/blank-400.json 의 자격증별 무료 암기노트 100선을
 *     빈칸 문제로 그대로 풀이 — 정답 보기 → ⭕ 알았어요 / ❌ 몰랐어요 자기채점
 *     → 진행률 · 알았어요 비율 · 데이터 기반 참고 예측 점수 · 합격선 대비 참고 지표 · 분야별 약점
 * · 유료 버전(정밀 300문제 예측) : 무료 100 + 정밀 200 = 300 인덱스 (predict300-meta.js 메타 전용)
 *     → 문항 원문 0건 · 🔒 잠금 + 수강 코드(KF-XXXX-XXXX) 입력/유료 안내로 연결
 * · 금지 표현 0건 — "합격을 보장하지 않습니다" · 참고 지표로만 표기
 * · localStorage 'kofia.p300.v1' (이 브라우저에만 저장) · 외부 전송 0
 */
(function () {
  'use strict';

  var KEY = 'kofia.p300.v1';
  var PAID_KEY = 'kofia.paid.unlock.v1';
  var DATA_URL = 'data/blank-400.json?v=20261231b';

  var CERTS = [
    { key: 'fund', name: '펀드', full: '펀드투자권유대행인', icon: '💰', pass: 60, passNote: '100문항 · 120분 · 과락 40% · 전체 60%' },
    { key: 'sec', name: '증권', full: '증권투자권유대행인', icon: '📈', pass: 60, passNote: '100문항 · 120분 · 과락 40% · 전체 60%' },
    { key: 'der', name: '파생', full: '파생상품투자권유자문인력', icon: '⚡', pass: 70, passNote: '100문항 · 120분 · 과목 50% · 전체 70%' },
    { key: 'cim', name: '투운사', full: '투자자산운용사', icon: '🏆', pass: 70, passNote: '100문항 · 120분 · 과락 40% · 전체 70%' }
  ];
  var CERT = {};
  for (var ci = 0; ci < CERTS.length; ci++) CERT[CERTS[ci].key] = CERTS[ci];
  var META = (window.KOFIA_PREDICT300_META && window.KOFIA_PREDICT300_META.certs) || {};

  var ALL = [];          /* blank-400 items (400) */
  var BY = {};           /* cert → items[100] */
  var loadState = 0;     /* 0 대기 · 1 로딩 · 2 완료 · -1 실패 */
  var loadWait = null;
  var pendingCert = null;
  var state = null;
  var inited = false;
  var msgTimer = null;
  var hintOpen = {};

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function pad3(n) { var s = String(n); while (s.length < 3) s = '0' + s; return s; }
  function kstToday() {
    var d = new Date(Date.now() + 9 * 3600 * 1000);
    return d.getUTCFullYear() + '-' + pad2(d.getUTCMonth() + 1) + '-' + pad2(d.getUTCDate());
  }
  function stars(n) { var s = ''; for (var i = 0; i < n; i++) s += '★'; for (var j = n; j < 5; j++) s += '☆'; return s; }
  function diffCls(d) { return d === '상' ? 'high' : (d === '중' ? 'mid' : 'low'); }

  /* ── 상태 ── */
  function freshState() {
    return { v: 1, cert: 'fund', mode: 'free', pos: {}, marks: {}, seen: {} };
  }
  function getState() {
    var s = null;
    try { s = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { s = null; }
    if (!s || typeof s !== 'object' || s.v !== 1) return freshState();
    var f = freshState();
    if (!CERT[s.cert]) s.cert = f.cert;
    if (s.mode !== 'paid') s.mode = 'free';
    if (!s.pos || typeof s.pos !== 'object') s.pos = {};
    if (!s.marks || typeof s.marks !== 'object') s.marks = {};
    if (!s.seen || typeof s.seen !== 'object') s.seen = {};
    return s;
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }

  /* ── 데이터 로드 (blank-400.json — 무료 암기노트 400선) ── */
  function ensureData() {
    if (loadState === 2) return Promise.resolve(BY);
    if (loadWait) return loadWait;
    loadState = 1;
    loadWait = fetch(DATA_URL, { credentials: 'same-origin' }).then(function (r) {
      if (!r.ok) throw new Error('http ' + r.status);
      return r.json();
    }).then(function (d) {
      var items = (d && d.items) || [];
      if (!items.length) throw new Error('empty');
      ALL = items.filter(function (b) { return b && b.s && CERT[b.s] && b.status !== 'draft'; });
      BY = {};
      for (var i = 0; i < CERTS.length; i++) BY[CERTS[i].key] = [];
      for (var k = 0; k < ALL.length; k++) BY[ALL[k].s].push(ALL[k]);
      loadState = 2;
      loadWait = null;
      return BY;
    }).catch(function () { loadState = -1; loadWait = null; return null; });
    return loadWait;
  }
  function itemsOf(cert) { return (BY[cert] || []).slice(0, 100); }

  /* ── 집계 ── */
  function certStats(cert) {
    var list = itemsOf(cert), n = 0, ok = 0, done = 0;
    for (var i = 0; i < list.length; i++) {
      var v = state.marks[list[i].id];
      if (v === 1 || v === 0) {
        n++;
        if (v === 1) ok++;
      }
      if (state.seen[list[i].id]) done++;
    }
    var rate = n ? Math.round(ok * 100 / n) : null;
    var est = n >= 10 ? rate : null;
    return { total: list.length, n: n, ok: ok, seen: done, rate: rate, est: est };
  }
  function gapInfo(cert, est) {
    var p = CERT[cert].pass;
    if (est === null) return { txt: '—', sub: '', cls: '' };
    var g = est - p;
    var txt = (g >= 0 ? '+' : '−') + Math.abs(g) + '점';
    var sub;
    if (g >= 10) sub = '안정권 (참고 지표)';
    else if (g >= 0) sub = '합격선 부근 (참고 지표)';
    else if (g >= -10) sub = '보완 필요 (참고 지표)';
    else sub = '집중 보완 필요 (참고 지표)';
    return { txt: txt, sub: sub, cls: g >= 0 ? 'ok' : 'bad' };
  }
  function areaGroups(cert) {
    var list = itemsOf(cert), m = {}, order = [];
    for (var i = 0; i < list.length; i++) {
      var a = list[i].area || '기타';
      if (!m[a]) { m[a] = { name: a, total: 0, n: 0, ok: 0 }; order.push(a); }
      m[a].total++;
      var v = state.marks[list[i].id];
      if (v === 1 || v === 0) { m[a].n++; if (v === 1) m[a].ok++; }
    }
    var big = [], rest = null;
    for (var k = 0; k < order.length; k++) {
      var g = m[order[k]];
      if (g.total >= 3) big.push(g);
      else {
        if (!rest) rest = { name: '기타 단원', total: 0, n: 0, ok: 0 };
        rest.total += g.total; rest.n += g.n; rest.ok += g.ok;
      }
    }
    big.sort(function (x, y) { return y.total - x.total; });
    if (big.length > 6) {
      for (var q = 6; q < big.length; q++) {
        if (!rest) rest = { name: '기타 단원', total: 0, n: 0, ok: 0 };
        rest.total += big[q].total; rest.n += big[q].n; rest.ok += big[q].ok;
      }
      big = big.slice(0, 6);
    }
    if (rest) big.push(rest);
    return big;
  }
  function weakCodes(cert) {
    var list = itemsOf(cert), m = {}, arr = [];
    for (var i = 0; i < list.length; i++) {
      if (state.marks[list[i].id] !== 0) continue;
      var c = list[i].code || '기타';
      if (!m[c]) { m[c] = { code: c, n: 0 }; arr.push(m[c]); }
      m[c].n++;
    }
    arr.sort(function (a, b) { return b.n - a.n; });
    return arr.slice(0, 6);
  }

  /* ── 유료 잠금 상태 (수강 코드로 열림 · app.js 와 같은 키) ── */
  function paidOpen() {
    var o = null;
    try { o = JSON.parse(localStorage.getItem(PAID_KEY) || 'null'); } catch (e) { o = null; }
    if (!o || !o.on) return null;
    if (o.until) {
      var t = kstToday();
      if (String(o.until) < t) return null;
    }
    return o;
  }
  function goPaidUnlock() {
    try {
      var nb = document.querySelector('#bottomNav .nav-btn[data-nav="paid"]');
      if (nb) nb.click();
    } catch (e) {}
    var fold = $('paidUnlockFold');
    if (fold) { try { fold.open = true; } catch (e2) {} }
    if (fold && fold.scrollIntoView) { try { fold.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e3) {} }
  }

  /* ── 빈칸 파싱 ── */
  function parseBlank(q) {
    var re = /\[\[(.*?)\]\]/g, out = [], last = 0, m, bi = 0;
    var s = String(q || '');
    while ((m = re.exec(s))) {
      if (m.index > last) out.push({ t: 'text', v: s.slice(last, m.index) });
      var alts = m[1].split('|');
      out.push({ t: 'blank', i: bi++, ans: alts[0], alts: alts });
      last = re.lastIndex;
    }
    if (last < s.length) out.push({ t: 'text', v: s.slice(last) });
    return out;
  }
  function blankHtml(b, revealed) {
    var parts = parseBlank(b.q), nBlank = 0, h = [];
    for (var i = 0; i < parts.length; i++) if (parts[i].t === 'blank') nBlank++;
    var multi = nBlank > 1;
    for (var k = 0; k < parts.length; k++) {
      var p = parts[k];
      if (p.t === 'text') { h.push(esc(p.v)); continue; }
      if (revealed) h.push('<span class="p300-blnk on">' + esc(p.ans) + '</span>');
      else h.push('<span class="p300-blnk" aria-label="빈칸 ' + (p.i + 1) + '">' + (multi ? '?' + (p.i + 1) : '?') + '</span>');
    }
    return h.join('');
  }

  /* ── 렌더: 칩 · 모드 카드 ── */
  function renderChips() {
    var host = $('p300Certs');
    if (!host) return;
    var h = '';
    for (var i = 0; i < CERTS.length; i++) {
      var c = CERTS[i], on = c.key === state.cert;
      h += '<button type="button" class="p300-chip' + (on ? ' on' : '') + '" data-cert="' + c.key + '" aria-pressed="' + (on ? 'true' : 'false') + '">' +
        '<span aria-hidden="true">' + c.icon + '</span> ' + esc(c.name) + ' <b>100+300</b></button>';
    }
    host.innerHTML = h;
  }
  function renderModes() {
    var f = $('p300ModeFree'), p = $('p300ModePaid');
    var free = state.mode !== 'paid';
    if (f) { f.classList.toggle('on', free); f.setAttribute('aria-selected', free ? 'true' : 'false'); }
    if (p) { p.classList.toggle('on', !free); p.setAttribute('aria-selected', !free ? 'true' : 'false'); }
    var c = CERT[state.cert];
    if ($('p300ModeFreeGo')) {
      var st = loadState === 2 ? certStats(state.cert) : null;
      $('p300ModeFreeGo').textContent = st && st.seen > 0 ? '▶ 이어서 풀기 · ' + st.seen + '/100' : '▶ 무료로 바로 시작';
    }
    if ($('p300LockBadge')) $('p300LockBadge').textContent = paidOpen() ? '🔓' : '🔒';
    if ($('p300ModePaidGo')) $('p300ModePaidGo').textContent = paidOpen() ? '🔓 열림 · 정밀 300 보기' : '🔒 수강 코드로 열기';
    if ($('p300ModeFreeDesc') && c) $('p300ModeFreeDesc').textContent = c.name + ' 핵심 100문제 · 클릭 한 번에 풀이 시작';
    if ($('p300ModePaidDesc') && c) $('p300ModePaidDesc').textContent = '무료 100 + 정밀 200 = 300문제 · ' + (paidOpen() ? '열림' : '수강 코드 필요');
    if ($('predictSub') && c) $('predictSub').textContent = c.icon + ' ' + c.full + ' — 무료 100문제 진단 · 유료 정밀 300문제 예측(수강 코드)';
    var paidMode = state.mode === 'paid';
    if ($('p300FreePanel')) $('p300FreePanel').hidden = paidMode;
    if ($('p300Diag')) $('p300Diag').hidden = paidMode;
  }

  /* ── 렌더: HUD ── */
  function renderHUD() {
    var cert = state.cert, st = certStats(cert), gi = gapInfo(cert, st.est);
    if ($('p300Prog')) $('p300Prog').textContent = st.n + ' / ' + st.total;
    if ($('p300ProgSub')) $('p300ProgSub').textContent = ce_note(cert, st);
    if ($('p300Rate')) $('p300Rate').textContent = st.rate === null ? '—' : st.rate + '%';
    if ($('p300RateSub')) $('p300RateSub').textContent = st.n ? ('알았어요 ' + st.ok + ' · 몰랐어요 ' + (st.n - st.ok)) : '아직 푼 문제가 없어요';
    if ($('p300Est')) $('p300Est').textContent = st.est === null ? '—' : st.est + '점';
    if ($('p300EstSub')) $('p300EstSub').textContent = st.est === null ? '10문제 이상 풀면 산출' : '자기채점 기반 참고 지표';
    if ($('p300Gap')) { $('p300Gap').textContent = gi.txt; $('p300Gap').className = 'v' + (gi.cls ? ' ' + gi.cls : ''); }
    if ($('p300GapSub')) $('p300GapSub').textContent = (st.est === null ? '합격선 ' + CERT[cert].pass + '점 기준' : gi.sub + ' · 합격선 ' + CERT[cert].pass + '점');
  }
  function ce_note(cert, st) {
    if (!st.n) return CERT[cert].full + ' · 빈칸 100문제';
    if (st.n >= 100) return '100문제 진단 완료!';
    return '남은 ' + (100 - st.n) + '문제 · ' + CERT[cert].name;
  }

  /* ── 렌더: 문제 카드 ── */
  function curList() { return itemsOf(state.cert); }
  function curPos(list) {
    var p = state.pos[state.cert];
    if (typeof p !== 'number' || p < 0) p = 0;
    if (p > list.length - 1) p = list.length - 1;
    state.pos[state.cert] = p;
    return p;
  }
  function nextUnsolved(list, from) {
    for (var k = 1; k <= list.length; k++) {
      var i = (from + k) % list.length;
      var v = state.marks[list[i].id];
      if (!(v === 1 || v === 0)) return i;
    }
    return -1;
  }
  function renderCard() {
    var host = $('p300CardHost');
    if (!host) return;
    if (loadState === 1) { host.innerHTML = '<p class="p300-dempty">⏳ 무료 100문제를 불러오는 중…</p>'; return; }
    if (loadState === -1) { host.innerHTML = '<p class="p300-dempty">⚠️ 문제 데이터를 불러오지 못했어요. 잠시 뒤 다시 시도해 주세요.</p>'; return; }
    var list = curList();
    if (!list.length) { host.innerHTML = '<p class="p300-dempty">문제가 없습니다.</p>'; return; }
    var i = curPos(list), b = list[i];
    var c = CERT[state.cert];
    var v = state.marks[b.id];
    var marked = (v === 1 || v === 0);
    var revealed = !!state.seen[b.id] || marked;
    var nBlank = 0, pp = parseBlank(b.q);
    for (var z = 0; z < pp.length; z++) if (pp[z].t === 'blank') nBlank++;
    var h = [];
    h.push('<article class="p300-card' + (marked ? (v === 1 ? ' is-ok' : ' is-bad') : '') + '" id="p300Card" data-id="' + esc(b.id) + '">');
    h.push('<div class="p300-chead"><span class="p300-exam">' + c.icon + ' ' + esc(c.name) + '</span>' +
      '<span class="p300-subj">' + esc(b.area || '') + '</span>' +
      '<span class="p300-idx" id="p300Index">문제 ' + pad2(i + 1) + ' / ' + list.length + '</span></div>');
    h.push('<span class="p300-bar" aria-hidden="true"><i style="width:' + Math.round((i + 1) * 100 / list.length) + '%"></i></span>');
    h.push('<div class="p300-meta">' +
      '<span class="p300-tag d-' + diffCls(b.diff) + '">난이도 ' + esc(b.diff || '중') + '</span>' +
      '<span class="p300-tag st">빈출 ' + stars(b.star || 1) + '</span>' +
      '<span class="p300-tag code">약점 코드 [' + esc(b.code || '-') + ']</span></div>');
    h.push('<p class="p300-stem" id="p300Stem">Q. ' + blankHtml(b, revealed) + '</p>');
    if (revealed) {
      h.push('<div class="p300-explain" id="p300Explain"><span class="lab">📘 해설</span>' + esc(b.ex || '') + '</div>');
      var src = '📘 → 요약 [' + esc(b.code || '') + ']' + (b.page ? ' p.' + pad2(b.page) : '');
      h.push('<p class="p300-src" id="p300Src">' + src + (nBlank > 1 ? ' · 빈칸 ' + nBlank + '개' : '') + '</p>');
    } else if (hintOpen[b.id]) {
      h.push('<p class="p300-hint" id="p300Hint">💡 힌트 · ' + esc(b.hint || '') + '</p>');
    }
    if (!revealed) {
      h.push('<div class="p300-btns"><button type="button" class="p300-btn ghost" id="p300HintBtn">💡 힌트</button>' +
        '<button type="button" class="p300-btn reveal" id="p300Reveal">👆 정답 보기</button></div>');
    } else if (!marked) {
      h.push('<div class="p300-btns"><button type="button" class="p300-btn ok" id="p300MarkOk">⭕ 알았어요</button>' +
        '<button type="button" class="p300-btn bad" id="p300MarkBad">❌ 몰랐어요</button></div>');
      h.push('<div class="p300-result" id="p300Result" style="opacity:.001;visibility:hidden;height:0;padding:0;margin:0;border:0" aria-hidden="true"></div>');
    } else {
      if (v === 1) h.push('<div class="p300-result ok" id="p300Result"><span class="r1">⭕ 알았어요 — 진단에 반영했습니다</span><span class="r2">현재 참고 예측 점수 ' + (certStats(state.cert).est === null ? '—' : certStats(state.cert).est + '점') + ' · 합격선 ' + c.pass + '점 기준 참고 지표</span></div>');
      else h.push('<div class="p300-result bad" id="p300Result"><span class="r1">❌ 몰랐어요 — 약점 목록에 담았습니다</span><span class="r2">약점 코드 [' + esc(b.code || '') + '] · 해설을 다시 읽고 넘어가세요</span></div>');
    }
    h.push('<div class="p300-nav">' +
      '<button type="button" class="p300-navbtn" id="p300Prev"' + (i <= 0 ? ' disabled' : '') + '>◀ 이전</button>' +
      '<button type="button" class="p300-navbtn" id="p300Skip">⏭ 안 푼 문제</button>' +
      '<button type="button" class="p300-navbtn primary" id="p300Next"' + (i >= list.length - 1 ? ' disabled' : '') + '>다음 ▶</button></div>');
    h.push('</article>');
    host.innerHTML = h.join('');
  }

  /* ── 렌더: 약점 진단 ── */
  function renderDiag() {
    var host = $('p300DiagBody');
    if (!host) return;
    var cert = state.cert, st = certStats(cert);
    if (loadState !== 2) { host.innerHTML = ''; return; }
    var groups = areaGroups(cert), h = [], any = false;
    for (var i = 0; i < groups.length; i++) {
      var g = groups[i];
      if (!g.n) {
        h.push('<div class="p300-drow"><span class="p300-dname">' + esc(g.name) + '</span>' +
          '<span class="p300-dbar"><i style="width:0%"></i></span>' +
          '<span class="p300-dval">—/' + g.total + '</span></div>');
        continue;
      }
      any = true;
      var rate = Math.round(g.ok * 100 / g.n);
      var cls = rate < 50 ? ' low' : (rate < 75 ? ' mid' : '');
      h.push('<div class="p300-drow"><span class="p300-dname">' + esc(g.name) + '</span>' +
        '<span class="p300-dbar"><i class="' + cls.trim() + '" style="width:' + rate + '%"></i></span>' +
        '<span class="p300-dval">' + g.ok + '/' + g.n + ' · ' + rate + '%</span></div>');
    }
    var wc = weakCodes(cert);
    if (wc.length) {
      var wh = '<div class="p300-wcodes"><span class="p300-dval" style="margin-right:2px">약점 코드</span>';
      for (var k = 0; k < wc.length; k++) wh += '<span class="p300-wcode">[' + esc(wc[k].code) + '] <b>✗ ' + wc[k].n + '</b></span>';
      h.push(wh + '</div>');
    }
    if (!any) h.push('<p class="p300-dempty">무료 100문제를 풀면 분야별 정답률과 약점 코드가 여기에 자동으로 쌓입니다.</p>');
    host.innerHTML = h.join('');
    if ($('p300DiagNote')) $('p300DiagNote').textContent = certStats(cert).n ? ('푼 문제 ' + certStats(cert).n + ' · ' + CERT[cert].name) : '자기채점 기준';
  }

  /* ── 렌더: 완료 CTA ── */
  function renderDone() {
    var box = $('p300Done');
    if (!box) return;
    var cert = state.cert, st = certStats(cert);
    if (state.mode === 'paid' || loadState !== 2 || st.n < 100) { box.hidden = true; return; }
    box.hidden = false;
    var gi = gapInfo(cert, st.est);
    var groups = areaGroups(cert).filter(function (g) { return g.n > 0; });
    groups.sort(function (a, b) { return (a.ok / a.n) - (b.ok / b.n); });
    var weak = groups.length ? groups[0].name + ' (' + Math.round(groups[0].ok * 100 / groups[0].n) + '%)' : '—';
    if ($('p300DoneTitle')) $('p300DoneTitle').textContent = '🎉 ' + CERT[cert].name + ' 무료 100문제 진단 완료!';
    if ($('p300DoneBody')) {
      $('p300DoneBody').innerHTML = '참고 예측 점수 <b>' + st.est + '점</b> (알았어요 ' + st.ok + ' / 100) · 합격선 ' + CERT[cert].pass + '점 대비 <b>' + gi.txt + '</b><br>' +
        '가장 약한 분야 <b>' + esc(weak) + '</b> — 분야별 약점은 아래 진단표에서 확인하세요.';
    }
  }

  /* ── 렌더: 유료 패널 ── */
  function renderPaid() {
    var box = $('p300PaidPanel');
    if (!box) return;
    box.hidden = state.mode !== 'paid';
    if (box.hidden) return;
    var cert = state.cert, c = CERT[cert], m = META[cert];
    var open = paidOpen();
    var h = [];
    h.push('<div class="p300-paid-h"><b>👑 유료 버전 · 정밀 300문제 예측</b><span class="p300-paid-pill' + (open ? ' open' : '') + '" id="p300PaidPill">' + (open ? '🔓 열림 · 만료 ' + esc(open.until || '') : '🔒 수강 코드 필요') + '</span></div>');
    h.push('<p class="p300-paid-sub" id="p300PaidSub">' + c.icon + ' ' + esc(c.full) + ' — 무료 핵심 100문제 + 정밀 200문제 = <b>300문제</b>. 정밀 200문제는 합격 실전모의고사 제1~2회 200문항(100% 자체 제작) 인덱스이며 유료 구독(실전모의고사 PDF · 시즌권)에 포함됩니다.</p>');
    h.push('<div class="p300-comp">' +
      '<div class="p300-compc"><span class="k">🆓 무료</span><span class="v">100</span><span class="s">핵심 진단</span></div>' +
      '<div class="p300-compc"><span class="k">👑 정밀</span><span class="v">200</span><span class="s">유료 추가</span></div>' +
      '<div class="p300-compc sum"><span class="k">합계</span><span class="v">300</span><span class="s">예측 인덱스</span></div></div>');
    if (m) {
      h.push('<div class="p300-metabox"><h3>📚 정밀 200문제 과목별 배분</h3>');
      var maxc = 1, i;
      for (i = 0; i < m.subjCount.length; i++) if (m.subjCount[i] > maxc) maxc = m.subjCount[i];
      for (i = 0; i < m.subjects.length; i++) {
        var n = m.subjCount[i];
        h.push('<div class="p300-prow"><span class="p300-pname">' + esc(m.subjects[i]) + '</span>' +
          '<span class="p300-pbar"><i style="width:' + Math.round(n * 100 / maxc) + '%"></i></span>' +
          '<span class="p300-pval">' + n + '문항</span></div>');
      }
      h.push('<div class="p300-pstats">' +
        '<span class="p300-pstat">약점 코드 ' + m.nCodes + '개</span>' +
        '<span class="p300-pstat">난이도 하 ' + m.diff['하'] + ' · 중 ' + m.diff['중'] + ' · 상 ' + m.diff['상'] + '</span>' +
        '<span class="p300-pstat">빈출 ★★★ 이상 ' + ((m.stars['3'] || 0) + (m.stars['4'] || 0) + (m.stars['5'] || 0)) + '문항</span>' +
        '</div></div>');
    }
    /* 300문제 인덱스 그리드 */
    var st = certStats(cert);
    var list = curList();
    h.push('<div class="p300-gridbox"><div class="p300-gridh"><b>🗂 300문제 인덱스</b><small>1~100 무료 · 101~300 🔒</small></div><div class="p300-grid" id="p300Grid">');
    for (var n1 = 1; n1 <= 300; n1++) {
      if (n1 <= 100) {
        var it = list[n1 - 1];
        var dv = it ? state.marks[it.id] : undefined;
        var cls = 'p300-cell free' + ((dv === 1 || dv === 0) ? ' done' : '');
        h.push('<button type="button" class="' + cls + '" data-jump="' + (n1 - 1) + '" aria-label="무료 문제 ' + n1 + '번으로 이동">' + n1 + '</button>');
      } else {
        h.push('<button type="button" class="p300-cell paid' + (open ? ' open' : '') + '" data-paided="' + (n1 - 100) + '" aria-label="정밀 ' + (n1 - 100) + '번 — 유료 잠금">' + (open ? n1 : '🔒') + '</button>');
      }
    }
    h.push('</div><p class="p300-gridnote" id="p300GridNote">🔒 101~300 정밀 200문제는 문항 원문(발문·보기·해설)을 공개 정적 파일에 넣지 않으며, 수강 코드를 입력하면 정밀 200문제 인덱스(과목·약점 코드·난이도·빈출)가 열립니다.</p></div>');
    h.push('<div class="p300-paidcta">' +
      (open
        ? '<button type="button" class="p300-paidbtn main" id="p300PaidGo">📘 유료 실전모의고사 · 구독 안내 보기 ›</button>'
        : '<button type="button" class="p300-paidbtn main" id="p300PaidUnlock">🔓 수강 코드 입력하고 정밀 300 열기 ›</button>') +
      '<button type="button" class="p300-paidbtn sub" id="p300PaidPlan">💳 유료 구독 가격표 · 입금 계좌 보기</button></div>');
    h.push('<p class="p300-paidnote">※ 정밀 200문제 인덱스만 공개 메타로 제공합니다. 문항 본문은 유료 실전모의고사 PDF에 수록되어 있으며, 이 화면은 수험생의 학습 방향 참고 지표입니다.</p>');
    box.innerHTML = h.join('');
  }

  function renderAll() {
    renderChips(); renderModes(); renderHUD(); renderCard(); renderDiag(); renderDone(); renderPaid();
  }

  /* ── 메시지 ── */
  function setMsg(text, kind) {
    var el = $('p300Msg');
    if (!el) return;
    el.textContent = text || '';
    el.className = 'p300-msg' + (kind ? ' ' + kind : '');
    if (msgTimer) clearTimeout(msgTimer);
    if (text) msgTimer = setTimeout(function () { if (el.textContent === text) { el.textContent = ''; el.className = 'p300-msg'; } }, 6000);
  }

  /* ── 동작 ── */
  function setCert(cert) {
    if (!CERT[cert]) return;
    state.cert = cert;
    save();
    renderAll();
    setMsg(CERT[cert].icon + ' ' + CERT[cert].full + ' — 무료 100문제 · 유료 300문제');
  }
  function setMode(mode) {
    state.mode = mode === 'paid' ? 'paid' : 'free';
    save();
    renderAll();
  }
  function reveal() {
    var list = curList(); if (!list.length) return;
    var b = list[curPos(list)];
    if (!b) return;
    if (!state.seen[b.id]) { state.seen[b.id] = 1; save(); }
    renderCard(); renderModes();
  }
  function mark(ok) {
    var list = curList(); if (!list.length) return;
    var b = list[curPos(list)];
    if (!b) return;
    state.marks[b.id] = ok ? 1 : 0;
    state.seen[b.id] = 1;
    save();
    renderAll();
    var st = certStats(state.cert);
    if (st.n >= 100) setMsg('🎉 무료 100문제 진단 완료! ' + CERT[state.cert].name + ' 참고 예측 점수 ' + st.est + '점 — 정밀 300문제로 오차 범위를 더 좁혀 보세요.', 'ok');
    else if (ok) setMsg('⭕ 알았어요 저장 · ' + st.n + '/100' + (st.est !== null ? ' · 참고 예측 점수 ' + st.est + '점' : ''), 'ok');
    else setMsg('❌ 몰랐어요 저장 — 약점 코드 [' + (b.code || '') + ']를 아래 약점 진단에 담았습니다.', 'bad');
  }
  function go(delta) {
    var list = curList(); if (!list.length) return;
    var i = curPos(list) + delta;
    if (i < 0 || i > list.length - 1) return;
    state.pos[state.cert] = i;
    save();
    renderCard();
    scrollCardTop();
  }
  function skipUnsolved() {
    var list = curList(); if (!list.length) return;
    var i = nextUnsolved(list, curPos(list));
    if (i < 0) { setMsg('🎉 ' + CERT[state.cert].name + ' 무료 100문제를 모두 진단했어요! 아래 완료 카드에서 정밀 300문제로 이어가세요.', 'ok'); return; }
    state.pos[state.cert] = i;
    save();
    renderCard();
    scrollCardTop();
  }
  function jumpTo(idx) {
    var list = curList();
    if (!(idx >= 0 && idx < list.length)) return;
    state.mode = 'free';
    state.pos[state.cert] = idx;
    save();
    renderAll();
    scrollCardTop();
  }
  function scrollCardTop() {
    var el = $('p300CardHost');
    if (!el) return;
    try { el.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) { try { el.scrollIntoView(); } catch (e2) {} }
  }
  function resetAll() {
    if (!window.confirm('무료 100문제 진단 기록(알았어요·몰랐어요)을 지우고 처음부터 시작할까요?')) return;
    state.marks = {}; state.seen = {}; state.pos = {};
    hintOpen = {};
    save();
    renderAll();
    setMsg('♻️ ' + CERT[state.cert].name + ' 진단 기록을 초기화했습니다.');
  }

  /* ── 성적표 공유 ── */
  function buildShareText() {
    var cert = state.cert, c = CERT[cert], st = certStats(cert), gi = gapInfo(cert, st.est);
    var groups = areaGroups(cert).filter(function (g) { return g.n > 0; });
    groups.sort(function (a, b) { return (a.ok / a.n) - (b.ok / b.n); });
    var weak = [];
    for (var i = 0; i < groups.length && i < 3; i++) weak.push(groups[i].name + ' ' + Math.round(groups[i].ok * 100 / groups[i].n) + '%');
    var wc = weakCodes(cert).slice(0, 3).map(function (x) { return '[' + x.code + ']'; });
    var lines = [];
    lines.push('🎯 ' + c.full + ' 합격 예측시스템 — 무료 100문제 진단');
    lines.push('');
    lines.push('📝 진단 진행: ' + st.n + ' / ' + st.total + ' · 알았어요 ' + st.ok + ' (' + (st.rate === null ? '—' : st.rate + '%') + ')');
    lines.push('🎯 참고 예측 점수: ' + (st.est === null ? '— (10문제 이상 풀면 산출)' : st.est + '점') + ' · 합격선 ' + c.pass + '점 대비 ' + gi.txt + (gi.sub ? ' (' + gi.sub.replace(' (참고 지표)', '') + ')' : ''));
    lines.push('📌 약점 분야 TOP 3: ' + (weak.length ? weak.join(' · ') : '아직 없음'));
    lines.push('🏷 약점 코드: ' + (wc.length ? wc.join(' · ') : '아직 없음'));
    lines.push('');
    lines.push('※ 자기채점 기반 데이터 참고 지표이며 합격을 보장하지 않습니다. 실제 시험문제가 아닙니다.');
    lines.push('출처: wangpro.kr/kofia/ · 자격증별 합격 예측시스템(무료 100 · 유료 300)');
    return lines.join('\n');
  }
  function openShare() {
    var modal = $('p300ShareModal');
    if (!modal) return;
    var ta = $('p300ShareText');
    if (ta) ta.value = buildShareText();
    if ($('p300CopyMsg')) $('p300CopyMsg').textContent = '';
    if ($('p300ShareCopy')) $('p300ShareCopy').textContent = '📋 성적표 복사하기';
    modal.hidden = false;
  }
  function closeShare() { var m = $('p300ShareModal'); if (m) m.hidden = true; }
  function fallbackCopy(ta) {
    try {
      ta.removeAttribute('readonly'); ta.focus(); ta.select(); ta.setSelectionRange(0, ta.value.length);
      var ok = document.execCommand('copy'); ta.setAttribute('readonly', 'readonly'); return !!ok;
    } catch (e) { return false; }
  }
  function copyShare() {
    var ta = $('p300ShareText'), msg = $('p300CopyMsg');
    if (!ta) return;
    function done(ok) {
      if (msg) msg.textContent = ok ? '✅ 성적표가 복사되었습니다 — 원하는 곳에 붙여넣기 하세요.' : '⚠️ 자동 복사가 막혀 있어요 — 위 문구를 길게 눌러 전체 선택 후 복사해 주세요.';
      if (ok && $('p300ShareCopy')) $('p300ShareCopy').textContent = '✅ 복사됨';
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(ta.value).then(function () { done(true); }, function () { done(fallbackCopy(ta)); });
    } else done(fallbackCopy(ta));
  }

  /* ── 이벤트 ── */
  function bind() {
    var certs = $('p300Certs');
    if (certs) certs.addEventListener('click', function (e) {
      var t = e.target && e.target.closest ? e.target.closest('[data-cert]') : null;
      if (t) setCert(t.getAttribute('data-cert'));
    });
    var modes = $('p300Modes');
    if (modes) modes.addEventListener('click', function (e) {
      var t = e.target && e.target.closest ? e.target.closest('[data-mode]') : null;
      if (!t) return;
      var m = t.getAttribute('data-mode');
      setMode(m);
      if (m === 'paid' && !paidOpen()) {
        var box = $('p300PaidPanel');
        if (box && box.scrollIntoView) { try { box.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e2) {} }
      }
    });
    var host = $('p300CardHost');
    if (host) host.addEventListener('click', function (e) {
      var t = e.target;
      if (!t || !t.closest) return;
      if (t.closest('#p300Reveal')) { reveal(); return; }
      if (t.closest('#p300HintBtn')) {
        var list = curList(); if (!list.length) return;
        var b = list[curPos(list)]; if (!b) return;
        hintOpen[b.id] = !hintOpen[b.id];
        renderCard();
        return;
      }
      if (t.closest('#p300MarkOk')) { mark(true); return; }
      if (t.closest('#p300MarkBad')) { mark(false); return; }
      if (t.closest('#p300Prev')) { go(-1); return; }
      if (t.closest('#p300Next')) { go(1); return; }
      if (t.closest('#p300Skip')) { skipUnsolved(); return; }
    });
    var paid = $('p300PaidPanel');
    if (paid) paid.addEventListener('click', function (e) {
      var t = e.target && e.target.closest ? e.target.closest('button') : null;
      if (!t) return;
      if (t.id === 'p300PaidUnlock') { goPaidUnlock(); return; }
      if (t.id === 'p300PaidPlan' || t.id === 'p300PaidGo') {
        try { var nb = document.querySelector('#bottomNav .nav-btn[data-nav="paid"]'); if (nb) nb.click(); } catch (e2) {}
        return;
      }
      var jump = t.getAttribute('data-jump');
      if (jump !== null) { jumpTo(parseInt(jump, 10)); return; }
      var pe = t.getAttribute('data-paided');
      if (pe !== null) {
        if (!paidOpen()) { setMsg('🔒 정밀 ' + pe + '번 — 유료 정밀 200문제는 수강 코드 입력 후 열립니다.', 'bad'); goPaidUnlock(); }
        else setMsg('🔓 정밀 ' + pe + '번 — 유료 실전모의고사 PDF 인덱스에 수록된 문항입니다.');
        return;
      }
    });
    var done = $('p300Done');
    if (done) done.addEventListener('click', function (e) {
      if (e.target && e.target.closest && e.target.closest('#p300DonePaid')) setMode('paid');
    });
    if ($('p300Share')) $('p300Share').addEventListener('click', openShare);
    if ($('p300Reset')) $('p300Reset').addEventListener('click', resetAll);
    if ($('p300ShareClose')) $('p300ShareClose').addEventListener('click', closeShare);
    if ($('p300ShareCopy')) $('p300ShareCopy').addEventListener('click', copyShare);
    var modal = $('p300ShareModal');
    if (modal) modal.addEventListener('click', function (e) { if (e.target === modal) closeShare(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && modal && !modal.hidden) closeShare(); });
    /* 다른 탭에서 수강 코드로 유료가 열렸다가 돌아온 경우 반영 */
    document.addEventListener('visibilitychange', function () { if (!document.hidden && inited) renderModes(); });
  }

  /* ── 공개 API (app.js 가 호출: KOFIA_PREDICT100_UI.init / syncCert) ── */
  function init() {
    if (inited) return;
    inited = true;
    state = getState();
    if (pendingCert && CERT[pendingCert]) { state.cert = pendingCert; pendingCert = null; }
    bind();
    ensureData().then(function () { renderAll(); });
    renderAll();
  }
  function syncCert(cert) {
    var k = (cert && CERT[cert]) ? cert : null;
    if (!k) { if (inited) renderAll(); return; }
    if (!inited) { pendingCert = k; return; }
    if (state.cert === k) { renderAll(); return; }
    state.cert = k;
    save();
    renderAll();
  }

  window.KOFIA_PREDICT100_UI = {
    init: init,
    syncCert: syncCert,
    _state: function () { return state; },
    _stats: function () { return certStats(state.cert); }
  };
})();
