/* ============================================================================
   공인중개사 합격 캠퍼스 — ⚙️ 풀이 설정 · 🎯 맞춤 출제 · 🔎 검색 · 📝 메모 · 🌙 다크 (2026-12-24)
   ---------------------------------------------------------------------------
   공용 모듈: index.html · units.html · mock.html · mock2.html
     <link rel="stylesheet" href="assets/study-tools.css?v=studytools1224">
     <script src="assets/study-tools.js?v=studytools1224" defer></script>

   · 저장(localStorage)
       pass_study_settings_v1 — 학습 설정 7종 + 다크·도구바 접힘
       pass_study_notes_v1    — 문항별 O/X/V · ⭐ · ❓ · 🎲 · 한줄 메모 · 푼 횟수/오답
   · 문제 카드(.qcard[data-qid])마다 작은 기록 바를 자동으로 붙입니다(페이지 코드 수정 없음).
   · 🎯 맞춤 출제 13종은 현재 풀이 범위(또는 전체 3,000문항)에서 실시간 (N) 건수를 계산해
     그 문항만 순서·랜덤·리뷰 모드로 풀게 합니다.
   · 기출 원문은 Q-Net 공개문제(공공누리 제1유형) 기반, 개인 메모는 이 기기에만 저장됩니다.
   · pass-shield.js(복사·드래그 차단)와 충돌하지 않도록 입력칸은 input/textarea 만 사용합니다.
   ========================================================================== */
(function () {
  'use strict';
  if (window.PassStudyTools) return;

  var CIRCLED = ['①', '②', '③', '④', '⑤'];
  var SKEY = 'pass_study_settings_v1';
  var NKEY = 'pass_study_notes_v1';
  var V = '?v=studytools1224p';
  var SI_PARTS = ['data/search-index-p1.json', 'data/search-index-p2.json', 'data/search-index-p3.json'];
  var IDX_URL = 'data/units-index.json';
  var ROUND_MIN = 23, ROUND_MAX = 37;

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function escBr(s) { return esc(s).replace(/\n/g, '<br>'); }
  function hashStr(s) {
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function seededShuffle(arr, seed) {
    var a = arr.slice(), x = seed || 1;
    for (var i = a.length - 1; i > 0; i--) {
      x = (Math.imul(x, 1664525) + 1013904223) >>> 0;
      var j = x % (i + 1), t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function pad2(n) { return String(n).padStart(2, '0'); }
  function loadJSON(k, d) {
    try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; }
  }
  function saveJSON(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

  var toastTimer = null;
  function toast(msg, ms) {
    var t = document.getElementById('pstToast');
    if (!t) {
      t = document.createElement('div');
      t.id = 'pstToast';
      t.style.cssText = 'position:fixed;left:50%;bottom:calc(132px + env(safe-area-inset-bottom,0px));transform:translateX(-50%) translateY(10px);z-index:120;' +
        'background:rgba(8,41,35,.96);color:#FEF3C7;border:1px solid rgba(212,175,55,.6);border-radius:14px;padding:9px 14px;' +
        'font-size:12px;font-weight:800;line-height:1.45;max-width:86vw;text-align:center;opacity:0;pointer-events:none;' +
        'transition:opacity .18s,transform .18s;box-shadow:0 8px 22px rgba(0,0,0,.28)';
      document.body.appendChild(t);
    }
    t.textContent = msg;
    t.style.opacity = '1';
    t.style.transform = 'translateX(-50%) translateY(0)';
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.style.opacity = '0'; t.style.transform = 'translateX(-50%) translateY(10px)'; }, ms || 1900);
  }

  /* ================= 1) 저장소 ================= */
  var SET_DEFAULT = {
    together: true,  autoNext: true,  showAnswer: false, blind: false,
    compact: false, shuffle: false, land: false, dark: false, mini: false
  };
  var SET = Object.assign({}, SET_DEFAULT, loadJSON(SKEY, {}));
  var NOTES = loadJSON(NKEY, {}) || {};
  if (typeof NOTES !== 'object' || Array.isArray(NOTES)) NOTES = {};

  function saveSet() { saveJSON(SKEY, SET); }
  function saveNotes() {
    saveJSON(NKEY, NOTES);
  }
  function noteOf(qid) { return NOTES[qid] || null; }
  function ensureNote(qid) { return NOTES[qid] || (NOTES[qid] = {}); }
  function noteCount() { return Object.keys(NOTES).length; }

  function applyGlobalClasses() {
    var b = document.body;
    if (!b) return;
    b.classList.toggle('pst-compact', !!SET.compact);
    b.classList.toggle('pst-land', !!SET.land);
    document.documentElement.setAttribute('data-pst-dark', SET.dark ? '1' : '0');
    var mt = document.querySelector('meta[name="theme-color"]');
    if (mt) mt.setAttribute('content', SET.dark ? '#0A1512' : '#0D3B34');
  }

  /* ================= 2) 데이터 — 기출·인덱스 ================= */
  var EC = {}, QC = {}, IDXMETA = null, IDX_P = null, SI = null, SI_P = null, SI_READY = 0, SI_DONE = 0, BYQ = {};
  var DBG = { boot: 0, err: null, err2: null, siErr: null, siAt: 0, timer: 0, tries: 0, started: 0, parts: '', failed: 0, fallback: 0, status: 0, rej: null };
  try { window.addEventListener('unhandledrejection', function (e) { DBG.rej = String((e.reason && (e.reason.stack || e.reason.message)) || e.reason); }); } catch (e) {}
  var AREA_NAME = {}, UNIT_NAME = {}, UNIT_AREA = {};

  function parseQid(qid) {
    var m = /^(\d+)-([a-z]+)-(\d+)$/.exec(String(qid || ''));
    return m ? { round: Number(m[1]), subject: m[2], no: Number(m[3]) } : null;
  }
  function yearRound(round) {
    var r = Number(round);
    if (!r) return '';
    return (1989 + r) + '년 · 제' + r + '회';
  }
  function loadExam(round) {
    if (EC[round]) return Promise.resolve(EC[round]);
    return fetch('data/exam' + round + '.json', { cache: 'force-cache' })
      .then(function (r) { if (!r.ok) throw new Error('exam ' + round); return r.json(); })
      .then(function (d) { EC[round] = d; return d; });
  }
  function getQuestion(qid) {
    if (QC[qid]) return Promise.resolve(QC[qid]);
    var p = parseQid(qid);
    if (!p) return Promise.resolve(null);
    return loadExam(p.round).then(function (ex) {
      var q = null;
      (ex.questions || []).some(function (x) { if (x.id === qid) { q = x; return true; } return false; });
      if (q) { q._round = p.round; QC[qid] = q; }
      return q;
    }).catch(function () { return null; });
  }
  function loadMeta() {
    if (IDXMETA) return Promise.resolve(IDXMETA);
    if (IDX_P) return IDX_P;
    IDX_P = fetch(IDX_URL, { cache: 'force-cache' }).then(function (r) {
      if (!r.ok) throw new Error('index'); return r.json();
    }).then(function (d) {
      IDXMETA = d;
      (d.areas || []).forEach(function (a) {
        AREA_NAME[a.id] = a.name;
        (a.units || []).forEach(function (u) { UNIT_NAME[u.id] = u.name; UNIT_AREA[u.id] = a.id; });
      });
      return d;
    }).catch(function () { IDX_P = null; return null; });
    return IDX_P;
  }
  /* 검색 인덱스는 3개 조각(제37~28회·27~23회 순)으로 나눠 받습니다.
     · 큰 파일 하나가 네트워크에서 늦어져도 나머지 조각으로 바로 검색·건수 계산이 됩니다.
     · 조각마다 9초 제한 + 1회 재시도 — 멈춘 요청이 화면을 붙잡지 않습니다. */
  function fetchJSON(url, timeoutMs, retry) {
    var attempt = function (n) {
      var ctl = ('AbortController' in window) ? new AbortController() : null;
      var timer = setTimeout(function () { try { if (ctl) ctl.abort(); } catch (e) {} }, timeoutMs || 9000);
      var opt = {};
      if (ctl) opt.signal = ctl.signal;
      return fetch(url, opt).then(function (r) {
        DBG.status = r.status;
        if (!r.ok) throw new Error('http ' + r.status);
        return r.json();
      }).then(function (d) { clearTimeout(timer); return d; })
        .catch(function (e) { clearTimeout(timer); if (n > 0) return attempt(n - 1); throw e; });
    };
    return attempt(retry || 0);
  }
  function absorbSI(d) {
    if (!d || !d.items) return 0;
    if (!SI) SI = [];
    var add = 0;
    d.items.forEach(function (row) {
      var it = {
        q: row[0], a: row[1], u: row[2], ar: row[3], c: !!row[4],
        no: row[5], r: row[6], stem: row[7] || '', body: row[8] || '', kw: row[9] || ''
      };
      var pre = BYQ[it.q];
      if (pre) {
        /* 1단계(단원 인덱스) 항목을 지문·정답·계산 플래그로 보강 */
        if (it.stem) pre.stem = it.stem;
        if (it.body) pre.body = it.body;
        if (it.a) pre.a = it.a;
        if (typeof it.c === 'boolean') pre.c = it.c;
        if (it.kw) pre.kw = it.kw;
        pre.a = pre.a || it.a || 0;
        pre.hay = (pre.stem + ' ' + pre.body + ' ' + pre.kw + ' ' + (UNIT_NAME[pre.u] || '') + ' ' + (AREA_NAME[pre.ar] || '') + ' ' + (1989 + pre.r) + ' ' + pre.r).toLowerCase();
        add++;
        return;
      }
      BYQ[it.q] = it;
      it.hay = (it.stem + ' ' + it.body + ' ' + it.kw + ' ' + (UNIT_NAME[it.u] || '') + ' ' + (AREA_NAME[it.ar] || '') + ' ' + (1989 + it.r) + ' ' + it.r).toLowerCase();
      SI.push(it); add++;
    });
    DBG.siAt = Date.now();
    return add;
  }
  var CALC_RE = /(얼마|구하면|구하시오|계산|㎡|제곱미터|평방|평당|비율|증가율|감소율|수익률|환산|세액|원리금|몇\s*%|몇\s*배|\d[\d,]*\s*원|\d+(\.\d+)?\s*%)/;
  function finishSI(done, total, failed) {
    SI_READY = 1; SI_DONE = 1;
    DBG.parts = done + '/' + total; DBG.failed = failed;
    refreshSheet();
    scheduleDecorate();
  }
  /* 대체 경로 — PassSimilar.loadIndex()가 이미 받아 둔 units-index.json(키워드 포함)로 검색·건수 계산 */
  function loadSIFromIndex() {
    if (!(window.PassSimilar && PassSimilar.loadIndex)) return Promise.resolve(0);
    return PassSimilar.loadIndex().then(function (idx) {
      if (!idx || !idx.byQid) return 0;
      if (!SI) SI = [];
      var add = 0;
      idx.byQid.forEach(function (rec) {
        if (BYQ[rec.qid]) return;
        var kw = Array.prototype.slice.call(rec.kw || []).join(' ');
        var it = { q: rec.qid, a: 0, u: rec.u, ar: rec.area, c: CALC_RE.test(kw) ? true : false, no: 0, r: 0, stem: '', body: '', kw: kw };
        var pq = parseQid(rec.qid);
        if (pq) { it.r = pq.round; it.no = pq.no; }
        BYQ[it.q] = it;
        it.hay = (kw + ' ' + (UNIT_NAME[it.u] || '') + ' ' + (AREA_NAME[it.ar] || '') + ' ' + (1989 + it.r) + ' ' + it.r).toLowerCase();
        SI.push(it); add++;
      });
      DBG.fallback = add;
      DBG.siAt = Date.now();
      return add;
    }).catch(function () { return 0; });
  }
  function loadParts() {
    if (DBG.partsRun) return;
    DBG.partsRun = 1;
    var done = 0, failed = 0, total = SI_PARTS.length;
    Promise.all(SI_PARTS.map(function (u) {
      DBG.started = (DBG.started || 0) + 1;
      return fetchJSON(u, 9000, 1).then(function (d) { absorbSI(d); })
        .catch(function (e) { failed++; DBG.siErr = String(e && (e.message || e)); })
        .then(function () {
          done++; DBG.parts = done + '/' + total;
          refreshSheet();
          scheduleDecorate();
        });
    })).then(function () {
      finishSI(done, total, failed);
      return SI;
    });
    return Promise.resolve();
  }
  function loadSI() {
    DBG.tries = (DBG.tries || 0) + 1;
    if (SI_READY) return Promise.resolve(SI || []);
    if (SI_P) return SI_P;
    if (!SI) SI = [];
    /* 1단계 — 이미 받아 둔 단원 인덱스(키워드·단원·연도)로 바로 검색·건수 계산이 가능해집니다.
       2단계 — 지문·정답·계산 플래그가 담긴 조각 3개를 뒤에서 받아 채웁니다(화면을 붙잡지 않음). */
    SI_P = loadSIFromIndex().catch(function (e) { DBG.siErr = String(e && e.message || e); return 0; })
      .then(function () {
        SI_READY = 1;
        DBG.siAt = Date.now();
        refreshSheet();
        scheduleDecorate();
        loadParts();
        return SI;
      });
    return SI_P;
  }
  function allIds() {
    if (SI) return SI.map(function (x) { return x.q; });
    return [];
  }

  /* ================= 3) 풀이 범위(pool) ================= */
  var POOL = null;   // { ids:[], label:'' }
  function setPool(ids, label) {
    if (!ids || !ids.length) { POOL = null; return; }
    var seen = {}, list = [];
    ids.forEach(function (id) { if (id && !seen[id]) { seen[id] = 1; list.push(id); } });
    POOL = { ids: list, label: label || '현재 풀이 범위' };
    if (SHEET && SHEET.kind === 'modes') paintSheet();
  }

  /* ================= 4) 하단 미니 도구 바 ================= */
  var DOCK = null;
  function buildDock() {
    if (DOCK) return DOCK;
    var d = document.createElement('div');
    d.className = 'pst-dock' + (SET.mini ? ' mini' : '');
    d.id = 'pstDock';
    d.setAttribute('role', 'toolbar');
    d.setAttribute('aria-label', '공인중개사 합격 캠퍼스 학습 도구 — 풀이 설정·검색·맞춤 출제·메모·다크');
    d.innerHTML =
      '<button type="button" class="pst-dock-btn toggle" data-pst-dock="mini" aria-label="학습 도구 접기·펼치기">🧰</button>' +
      '<button type="button" class="pst-dock-btn" data-pst-dock="settings" aria-label="풀이 설정 7종"><span>⚙️</span><small>설정</small></button>' +
      '<button type="button" class="pst-dock-btn" data-pst-dock="modes" aria-label="맞춤 출제 13종"><span>🎯</span><small>출제</small></button>' +
      '<button type="button" class="pst-dock-btn" data-pst-dock="search" aria-label="키워드 검색"><span>🔎</span><small>검색</small></button>' +
      '<button type="button" class="pst-dock-btn" data-pst-dock="board" aria-label="내 기록 모아보기"><span>📝</span><small>모아</small></button>' +
      '<button type="button" class="pst-dock-btn' + (SET.dark ? ' on' : '') + '" data-pst-dock="dark" aria-label="다크 모드 전환"><span>🌙</span><small>다크</small></button>';
    document.body.appendChild(d);
    DOCK = d;
    return d;
  }
  function paintDock() {
    if (!DOCK) return;
    DOCK.classList.toggle('mini', !!SET.mini);
    var dk = $('[data-pst-dock="dark"]', DOCK);
    if (dk) dk.classList.toggle('on', !!SET.dark);
  }
  /* 홈 화면 전용: 떠 있는 도구 바를 홈의 빈 자리(#homeToolsSlot)로 내려 배너·타일을 가리지 않게 한다.
     slot 이 null 이면 다시 화면 하단에 떠 있는 원래 도구 바로 돌아온다. */
  function setHomeSlot(slot) {
    if (!DOCK) buildDock();
    if (slot) {
      if (DOCK.parentNode !== slot) slot.appendChild(DOCK);
      DOCK.classList.add('in-flow');
    } else if (DOCK.classList.contains('in-flow')) {
      DOCK.classList.remove('in-flow');
      if (DOCK.parentNode !== document.body) document.body.appendChild(DOCK);
    }
  }

  /* ================= 5) 시트(모달) ================= */
  var MASK = null, SHEET = null;   // SHEET={kind, extra}
  function ensureSheet() {
    if (MASK) return MASK;
    MASK = document.createElement('div');
    MASK.className = 'pst-mask';
    MASK.id = 'pstMask';
    MASK.innerHTML = '<div class="pst-sheet" role="dialog" aria-modal="true" aria-labelledby="pstShTitle">' +
      '<div class="pst-sh-head"><button type="button" class="pst-sh-x" data-pst-sh="close" aria-label="닫기">✕</button>' +
      '<h2 id="pstShTitle"></h2><p id="pstShSub"></p></div>' +
      '<div class="pst-sh-body" id="pstShBody"></div>' +
      '<div class="pst-sh-foot" id="pstShFoot"></div></div>';
    document.body.appendChild(MASK);
    MASK.addEventListener('click', function (e) {
      if (e.target === MASK) closeSheet();
    });
    return MASK;
  }
  function openSheet(kind, extra) {
    ensureSheet();
    SHEET = { kind: kind, extra: extra || {} };
    MASK.classList.add('open');
    document.body.style.overflow = 'hidden';
    paintSheet();
  }
  function closeSheet() {
    if (!MASK) return;
    MASK.classList.remove('open');
    SHEET = null;
    if (!(PL && PL.open)) document.body.style.overflow = '';
  }
  function sheetHead(title, sub) {
    $('#pstShTitle').innerHTML = title;
    $('#pstShSub').innerHTML = sub || '';
  }
  /* 열린 시트의 내용만 다시 그립니다(검색 입력 중 포커스·글자를 잃지 않도록) */
  function refreshSheet() {
    if (!SHEET) return;
    if (SHEET.kind === 'search') { renderSearchOut(); return; }
    if (SHEET.kind === 'board') { renderBoardOut(); return; }
    if (SHEET.kind === 'modes') {
      var box = $('#pstShBody'); var pos = box ? box.scrollTop : 0;
      paintModes();
      var box2 = $('#pstShBody'); if (box2) box2.scrollTop = pos;
    }
  }
  function paintSheet() {
    if (!SHEET) return;
    if (SHEET.kind === 'settings') paintSettings();
    else if (SHEET.kind === 'modes') paintModes();
    else if (SHEET.kind === 'search') paintSearch();
    else if (SHEET.kind === 'board') paintBoard();
  }

  /* ---------- 5-a) ⚙️ 학습 설정 7종 ---------- */
  var SET_ROWS = [
    { k: 'together', t: '해설 바로 펼치기', d: '문제 아래 해설을 펼친 채로 공부합니다.' },
    { k: 'autoNext', t: '선택 후 자동 다음 문항', d: '보기를 고르면 약 0.55초 뒤 다음 문항으로 넘어갑니다.' },
    { k: 'showAnswer', t: '정답 미리 하이라이트 (회독용)', d: '회독·눈팅 암기용 — 정답 보기를 골드로 미리 표시합니다.' },
    { k: 'blind', t: '실전 블라인드 모드 (채점 숨김)', d: '채점 표시와 해설을 숨기고 [해설 보기]를 눌러 확인합니다.' },
    { k: 'compact', t: '보기·박스 압축 레이아웃', d: 'ㄱ·ㄴ·ㄷ·ㄹ 박스형 지문의 줄간격·여백을 좁혀 더 많이 봅니다.' },
    { k: 'shuffle', t: '선지 ①~⑤ 무작위 섞기', d: '보기 순서를 문항마다 섞어 번호 암기를 막습니다(정답 위치는 자동 보정).' },
    { k: 'land', t: '와이드·가로 화면 보기', d: '본문 폭을 화면 전체로 늘립니다. 휴대폰은 가로로 돌려 주세요.' }
  ];
  function paintSettings() {
    sheetHead('⚙️ <em>풀이 설정</em> 7종', '나에게 맞는 학습 환경을 한 곳에서 — 설정은 이 기기에 자동 저장됩니다.');
    var h = '<div class="pst-set-list" role="group" aria-label="풀이 설정 7종">';
    SET_ROWS.forEach(function (r) {
      var on = !!SET[r.k];
      h += '<button type="button" class="pst-set-row" role="checkbox" aria-checked="' + on + '" data-pst-set="' + r.k + '">' +
        '<span class="pst-set-lab">' + esc(r.t) + '<small>' + esc(r.d) + '</small></span>' +
        '<span class="pst-chk">' + (on ? '✓' : '') + '</span></button>';
    });
    h += '</div>' +
      '<p class="pst-set-note">✅ 문제 카드마다 붙는 <b>O / X / V · ⭐ · ❓ · 🎲 · 📝</b> 기록도 함께 저장됩니다. 기출 원문은 복사가 제한되지만 <b>내 메모</b>는 입력칸에서 자유롭게 쓰고 붙여넣을 수 있습니다.</p>';
    $('#pstShBody').innerHTML = h;
    $('#pstShFoot').innerHTML = '<button type="button" class="primary" data-pst-sh="close">확인</button>' +
      '<button type="button" data-pst-sh="close">닫기</button>';
  }

  /* ---------- 5-b) 🎯 맞춤 출제 13종 ---------- */
  var MODE_SCOPE = 'pool';
  function scopeIds() {
    if (MODE_SCOPE === 'pool' && POOL && POOL.ids.length) return POOL.ids;
    return allIds();
  }
  function scopeLabel() {
    if (MODE_SCOPE === 'pool' && POOL && POOL.ids.length) return POOL.label;
    return '전체 15개년 3,000문항';
  }
  function lastWrong(qid) { var n = NOTES[qid]; return !!(n && n.lw === 1); }
  function isChecked(qid) { var n = NOTES[qid]; return !!(n && n.m); }
  function isStar(qid) { var n = NOTES[qid]; return !!(n && n.s); }
  function isQuest(qid) { var n = NOTES[qid]; return !!(n && n.q); }
  function isGuess(qid) { var n = NOTES[qid]; return !!(n && n.g); }
  function hasMemo(qid) { var n = NOTES[qid]; return !!(n && n.memo && String(n.memo).trim()); }
  function isSeen(qid) { var n = NOTES[qid]; return !!(n && n.seen); }
  function isCalc(qid) { var it = BYQ[qid]; return !!(it && it.c); }

  var SUBJECT_ORDER = { realty: 1, civil: 2, broker: 3, publiclaw: 4, registry: 5 };
  var MODES = [
    { k: 'seq', ic: '📋', nm: '번호순 집중 풀이', ord: 'seq', f: null },
    { k: 'rand', ic: '🔀', nm: '전 문항 셔플 도전', ord: 'rand', f: null },
    { k: 'checked', ic: '☑️', nm: '내가 찜한 문항', ord: 'seq', f: isChecked },
    { k: 'unchecked', ic: '⬜', nm: '미확인 문항', ord: 'seq', f: function (id) { return !isChecked(id); } },
    { k: 'star', ic: '⭐', nm: '핵심 단골 문항', ord: 'seq', f: isStar },
    { k: 'quest', ic: '❓', nm: '헷갈린 문항', ord: 'seq', f: isQuest },
    { k: 'memo', ic: '📝', nm: '내 메모 있는 문항', ord: 'seq', f: hasMemo },
    { k: 'wrong', ic: '❌', nm: '오답 다시 풀기', ord: 'seq', f: lastWrong },
    { k: 'wrongrev', ic: '🔍', nm: '오답 해설 집중 복습', ord: 'seq', f: lastWrong, review: true },
    { k: 'guessrev', ic: '🎲', nm: '감으로 맞힌 문항', ord: 'seq', f: isGuess, review: true },
    { k: 'todo', ic: '🆕', nm: '새 문항 순서대로', ord: 'seq', f: function (id) { return !isSeen(id); } },
    { k: 'todorand', ic: '🎰', nm: '새 문항 무작위', ord: 'rand', f: function (id) { return !isSeen(id); } },
    { k: 'calc', ic: '🧮', nm: '계산·수치 집중', ord: 'seq', f: isCalc, needSI: true }
  ];
  function modeCount(def) {
    var ids = scopeIds(), n = 0;
    if (!ids.length) return -1;
    if (def.needSI && !SI_READY) return -2;   // 계산 문제는 인덱스 준비 후
    for (var i = 0; i < ids.length; i++) { if (!def.f || def.f(ids[i])) n++; }
    return n;
  }
  function paintModes() {
    sheetHead('🎯 <em>맞춤 출제</em> 13종', '내 기록으로 조건에 맞는 문항만 골라 바로 풉니다 · (N)은 지금 기준 실시간 건수');
    var poolN = POOL ? POOL.ids.length : 0;
    var h = '<div class="pst-range" role="group" aria-label="풀이 범위">' +
      '<button type="button" class="' + (MODE_SCOPE === 'pool' && poolN ? 'on' : '') + '" data-pst-scope="pool"' + (poolN ? '' : ' disabled') + '>현재 범위 · ' + (poolN ? esc(POOL.label) + ' ' + poolN + '문항' : '없음') + '</button>' +
      '<button type="button" class="' + (MODE_SCOPE === 'all' || !poolN ? 'on' : '') + '" data-pst-scope="all">전체 15개년 3,000문항</button>' +
      '</div><div class="pst-mode-list" role="group" aria-label="맞춤 출제 13종">';
    MODES.forEach(function (def) {
      var c = modeCount(def);
      var label = c === -1 ? '…' : (c === -2 ? '…' : String(c));
      var dis = !(c > 0);
      h += '<button type="button" class="pst-mode-row" data-pst-mode="' + def.k + '"' + (dis ? ' disabled' : '') + '>' +
        '<span class="pst-mode-ic">' + def.ic + '</span>' +
        '<span class="pst-mode-nm">' + esc(def.nm) + '</span>' +
        '<span class="pst-mode-ct">(' + label + ')</span></button>';
    });
    h += '</div><p class="pst-mode-note">🧮 계산·수치 집중은 지문의 <b>숫자·원·%·㎡·“얼마”·“구하면”</b> 표현을 자동 감지합니다(부동산학개론에 특히 유용).<br>오답·새 문항은 <b>이 기기에서 푼 기록</b> 기준입니다 — 바로 채점·단원 풀이·맞춤 출제에서 고른 답이 쌓입니다.</p>';
    $('#pstShBody').innerHTML = h;
    $('#pstShFoot').innerHTML = '<button type="button" class="primary" data-pst-sh="close">닫기</button>';
    if (!SI_READY) {
      loadSI().then(function () {
        if (SHEET && SHEET.kind === 'modes') {
          var pos = $('#pstShBody').scrollTop;
          paintModes();
          $('#pstShBody').scrollTop = pos;
        }
      });
    }
  }
  function startMode(k) {
    var def = null;
    MODES.forEach(function (m) { if (m.k === k) def = m; });
    if (!def) return;
    if (!SI_READY && (def.needSI || MODE_SCOPE === 'all' || !POOL)) {
      loadSI().then(function () { startMode(k); });
      return;
    }
    var ids = scopeIds().filter(function (id) { return !def.f || def.f(id); });
    if (!ids.length) { toast('조건에 맞는 문항이 없어요.'); return; }
    var list;
    if (def.ord === 'rand') list = seededShuffle(ids, (Date.now() & 0x7fffffff) ^ hashStr(def.k));
    else list = ids.slice().sort(function (a, b) {
      var A = parseQid(a), B = parseQid(b);
      if (!A || !B) return 0;
      var SA = SUBJECT_ORDER[A.subject] || 9, SB = SUBJECT_ORDER[B.subject] || 9;
      return (B.round - A.round) || (SA - SB) || (A.no - B.no);
    });
    closeSheet();
    openPlayer(list, def.review ? 'review' : 'study', def.nm + ' · ' + scopeLabel(), def.review);
  }

  /* ---------- 5-c) 🔎 검색 ---------- */
  var SEARCH_Q = '', SEARCH_F = 'all';
  function paintSearch() {
    sheetHead('🔎 <em>키워드 검색</em>', '공인중개사 15개년 3,000문항 — 지문·보기·단원·연도로 찾습니다');
    var h = '<div class="pst-search-box"><input type="search" id="pstSearchInput" placeholder="예: 임대차, 취득세, ㎡, 도시정비" value="' + esc(SEARCH_Q) + '" autocomplete="off" enterkeyhint="search" aria-label="기출 키워드 검색"><button type="button" data-pst-sh="search-go" aria-label="검색 실행">🔎</button></div>' +
      '<div class="pst-chips" role="group" aria-label="검색 필터">' +
      ['all|전체', 'calc|🧮 계산', 'note|⭐ 내 기록', 'memo|📝 메모'].map(function (s) {
        var p = s.split('|');
        return '<button type="button" class="pst-chip' + (SEARCH_F === p[0] ? ' on' : '') + '" data-pst-sf="' + p[0] + '">' + p[1] + '</button>';
      }).join('') +
      '</div><div id="pstSearchOut"></div>';
    $('#pstShBody').innerHTML = h;
    $('#pstShFoot').innerHTML = '<button type="button" class="primary" data-pst-sh="close">닫기</button>' +
      '<button type="button" data-pst-sh="notes-reset">내 기록 모두 지우기</button>';
    var inp = $('#pstSearchInput');
    if (inp) {
      inp.addEventListener('input', function () { SEARCH_Q = inp.value; renderSearchOut(); });
      inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); renderSearchOut(); } });
    }
    loadSI().then(function () { renderSearchOut(); });
    renderSearchOut();
  }
  function searchMatches() {
    if (!SI_READY && !(SI && SI.length)) return null;
    var q = String(SEARCH_Q || '').trim().toLowerCase();
    var toks = q ? q.split(/\s+/).filter(Boolean) : [];
    var out = [];
    for (var i = 0; i < SI.length; i++) {
      var it = SI[i];
      if (SEARCH_F === 'calc' && !it.c) continue;
      if (SEARCH_F === 'note' && !(isStar(it.q) || isQuest(it.q) || isChecked(it.q) || isGuess(it.q))) continue;
      if (SEARCH_F === 'memo' && !hasMemo(it.q)) continue;
      if (toks.length) {
        var ok = true;
        for (var j = 0; j < toks.length; j++) { if (it.hay.indexOf(toks[j]) < 0) { ok = false; break; } }
        if (!ok) continue;
      }
      out.push(it);
    }
    return out;
  }
  function markStem(text, toks) {
    var s = esc(text);
    if (!toks.length) return s;
    toks.forEach(function (t) {
      if (!t) return;
      var et = esc(t);
      if (!et) return;
      var re = new RegExp(et.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
      s = s.replace(re, function (m) { return '<mark>' + m + '</mark>'; });
    });
    return s;
  }
  function renderSearchOut() {
    var out = $('#pstSearchOut');
    if (!out) return;
    var q = String(SEARCH_Q || '').trim();
    var toks = q ? q.toLowerCase().split(/\s+/).filter(Boolean) : [];
    if (!SI_READY || (!SI.length)) { out.innerHTML = '<div class="pst-empty">검색 인덱스를 불러오는 중…' + (DBG.parts ? ' (' + DBG.parts + ')' : '') + '</div>'; return; }
    var list = searchMatches() || [];
    var shown = list.slice(0, 60);
    var h = '<div class="pst-res-info">' + (q ? '“' + esc(q) + '” ' : '') + '결과 <b>' + list.length.toLocaleString() + '</b>문항' + (list.length > shown.length ? ' · 상위 ' + shown.length + '문항 표시' : '') + (SI_READY ? '' : ' · 인덱스 불러오는 중') + '</div>';
    if (!shown.length) {
      out.innerHTML = h + '<div class="pst-empty">검색 결과가 없어요.<br>짧은 낱말(예: 취득세, 임대차, ㎡)로 다시 찾아보세요.</div>';
      return;
    }
    h += '<div class="pst-res-list">';
    shown.forEach(function (it) {
      var n = NOTES[it.q] || {};
      var b = '<span class="pst-bdg yr">' + (1989 + it.r) + '·제' + it.r + '회</span>' +
        '<span class="pst-bdg unit">' + esc(UNIT_NAME[it.u] || AREA_NAME[it.ar] || '기출') + '</span>';
      if (it.c) b += '<span class="pst-bdg calc">🧮</span>';
      if (n.m) b += '<span class="pst-bdg mk">' + esc(n.m) + '</span>';
      if (n.s) b += '<span class="pst-bdg star">⭐</span>';
      if (n.q) b += '<span class="pst-bdg star">❓</span>';
      h += '<button type="button" class="pst-res" data-pst-open="' + esc(it.q) + '">' +
        '<span class="pst-res-top">' + b + '</span>' +
        '<span class="pst-res-stem">' + (it.no ? it.no + '번 · ' : '') + markStem(it.stem || it.body || (it.kw ? it.kw.replace(/\|/g, ' · ') : (UNIT_NAME[it.u] || '기출 문항')), toks) + '</span></button>';
    });
    h += '</div>';
    out.innerHTML = h;
  }

  /* ---------- 5-d) 📝 모아보기 ---------- */
  var BOARD_F = 'all';
  function paintBoard() {
    sheetHead('📝 <em>내 기록</em> 모아보기', 'O / X / V · ⭐ · ❓ · 🎲 · 메모 — 이 기기에만 저장됩니다');
    var tabs = [['all', '전체'], ['O', 'O 확실'], ['X', 'X 틀림'], ['V', 'V 헷갈림'], ['s', '⭐ 별표'], ['q', '❓ 물음표'], ['g', '🎲 찍음'], ['memo', '📝 메모'], ['wrong', '❌ 틀린문제']];
    var h = '<div class="pst-chips" role="group" aria-label="기록 필터">' + tabs.map(function (t) {
      return '<button type="button" class="pst-chip' + (BOARD_F === t[0] ? ' on' : '') + '" data-pst-bf="' + t[0] + '">' + t[1] + '</button>';
    }).join('') + '</div><div id="pstBoardOut"></div>';
    $('#pstShBody').innerHTML = h;
    $('#pstShFoot').innerHTML = '<button type="button" class="primary" data-pst-sh="close">닫기</button>';
    loadSI().then(function () { renderBoardOut(); });
    renderBoardOut();
  }
  function renderBoardOut() {
    var out = $('#pstBoardOut');
    if (!out) return;
    var ids = Object.keys(NOTES).filter(function (id) {
      var n = NOTES[id] || {};
      if (BOARD_F === 'all') return !!(n.m || n.s || n.q || n.g || (n.memo && String(n.memo).trim()) || n.seen);
      if (BOARD_F === 'memo') return !!(n.memo && String(n.memo).trim());
      if (BOARD_F === 'wrong') return n.lw === 1;
      return n.m === BOARD_F || !!n[BOARD_F];
    });
    var h = '<div class="pst-res-info">기록 <b>' + ids.length + '</b>문항</div>';
    if (!ids.length) {
      out.innerHTML = h + '<div class="pst-empty">아직 기록이 없어요.<br>문제 카드 아래 <b>O · X · V · ⭐ · ❓ · 🎲 · 📝</b>를 눌러 보세요.</div>';
      return;
    }
    var list = ids.map(function (id) { var p = parseQid(id); return { id: id, r: p ? p.round : 0, no: p ? p.no : 0 }; })
      .sort(function (a, b) { return (b.r - a.r) || (a.no - b.no); }).slice(0, 200);
    h += '<div class="pst-board-list">';
    list.forEach(function (o) {
      var n = NOTES[o.id] || {};
      var it = BYQ[o.id];
      var b = '<span class="pst-bdg yr">' + (1989 + o.r) + '·제' + o.r + '회</span>';
      if (it) b += '<span class="pst-bdg unit">' + esc(UNIT_NAME[it.u] || '') + '</span>';
      if (n.m) b += '<span class="pst-bdg mk">' + esc(n.m) + '</span>';
      if (n.s) b += '<span class="pst-bdg star">⭐</span>';
      if (n.q) b += '<span class="pst-bdg star">❓</span>';
      if (n.g) b += '<span class="pst-bdg calc">🎲</span>';
      h += '<button type="button" class="pst-board" data-pst-open="' + esc(o.id) + '">' +
        '<span class="pst-bd-top">' + b + '</span>' +
        '<span class="pst-bd-stem">' + o.no + '번 · ' + esc(it ? (it.stem || it.body || (it.kw || '').replace(/\|/g, ' · ') || o.id) : o.id) + '</span>' +
        (n.memo ? '<span class="pst-bd-memo">📝 ' + esc(n.memo) + '</span>' : '') + '</button>';
    });
    h += '</div>';
    out.innerHTML = h;
  }

  /* ================= 6) 문제 카드 기록 바 ================= */
  function stripHTML(qid) {
    var n = NOTES[qid] || {};
    return '<div class="pst-strip" data-pst-strip="' + esc(qid) + '">' +
      '<span class="pst-st-lb">내 기록</span>' +
      '<button type="button" class="pst-st' + (n.m === 'O' ? ' on' : '') + '" data-pst-mark="O" data-v="O" aria-pressed="' + (n.m === 'O') + '" aria-label="확실 O">O</button>' +
      '<button type="button" class="pst-st' + (n.m === 'X' ? ' on' : '') + '" data-pst-mark="X" data-v="X" aria-pressed="' + (n.m === 'X') + '" aria-label="틀림 X">X</button>' +
      '<button type="button" class="pst-st' + (n.m === 'V' ? ' on' : '') + '" data-pst-mark="V" data-v="V" aria-pressed="' + (n.m === 'V') + '" aria-label="헷갈림 V">V</button>' +
      '<button type="button" class="pst-st' + (n.s ? ' on' : '') + '" data-pst-flag="s" data-k="s" aria-pressed="' + (!!n.s) + '" aria-label="별표">⭐</button>' +
      '<button type="button" class="pst-st' + (n.q ? ' on' : '') + '" data-pst-flag="q" data-k="q" aria-pressed="' + (!!n.q) + '" aria-label="물음표">❓</button>' +
      '<button type="button" class="pst-st' + (n.g ? ' on' : '') + '" data-pst-flag="g" data-k="g" aria-pressed="' + (!!n.g) + '" aria-label="찍은 문제">🎲</button>' +
      '<button type="button" class="pst-st' + (hasMemo(qid) ? ' on' : '') + '" data-pst-memo="' + esc(qid) + '" data-k="m" aria-pressed="' + hasMemo(qid) + '" aria-label="한줄 메모">📝</button>' +
      '</div>' +
      '<div class="pst-memo-box" data-pst-memobox="' + esc(qid) + '">' +
      '<textarea data-pst-memoinput="' + esc(qid) + '" placeholder="한 줄 메모 — 예: 취득세율 1~3% 구간 헷갈림" aria-label="한 줄 메모">' + esc((NOTES[qid] || {}).memo || '') + '</textarea>' +
      '<div class="pst-memo-act"><button type="button" class="primary" data-pst-memosave="' + esc(qid) + '">저장</button>' +
      '<button type="button" data-pst-memoclose="' + esc(qid) + '">닫기</button></div></div>' +
      (hasMemo(qid) ? '<div class="pst-memo-prev" data-pst-memoprev="' + esc(qid) + '">📝 ' + esc(NOTES[qid].memo) + '</div>' : '');
  }
  function paintStrip(scope, qid) {
    var root = scope || document;
    var strip = $('[data-pst-strip="' + qid + '"]', root);
    if (!strip) return;
    var n = NOTES[qid] || {};
    $$('[data-pst-mark]', strip).forEach(function (b) {
      var v = b.getAttribute('data-pst-mark');
      var on = n.m === v;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    $$('[data-pst-flag]', strip).forEach(function (b) {
      var k = b.getAttribute('data-pst-flag');
      var on = !!n[k];
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    var mb = $('[data-pst-memo]', strip);
    if (mb) {
      var hm = hasMemo(qid);
      mb.classList.toggle('on', hm);
      mb.setAttribute('aria-pressed', hm ? 'true' : 'false');
    }
    var holder = strip.parentNode;
    var prev = $('[data-pst-memoprev="' + qid + '"]', holder);
    var box = $('[data-pst-memobox="' + qid + '"]', holder);
    if (hasMemo(qid)) {
      if (!prev) {
        prev = document.createElement('div');
        prev.className = 'pst-memo-prev';
        prev.setAttribute('data-pst-memoprev', qid);
        if (box && box.parentNode) box.parentNode.insertBefore(prev, box.nextSibling);
        else holder.appendChild(prev);
      }
      prev.textContent = '📝 ' + NOTES[qid].memo;
    } else if (prev && prev.parentNode) {
      prev.parentNode.removeChild(prev);
    }
  }
  function decorateCards(root) {
    var cards = $$('.qcard[data-qid]', root || document);
    cards.forEach(function (card) {
      var qid = card.getAttribute('data-qid');
      if (!qid || card.getAttribute('data-pst-deco') === '1') return;
      card.setAttribute('data-pst-deco', '1');
      var wrap = document.createElement('div');
      wrap.innerHTML = stripHTML(qid);
      while (wrap.firstChild) card.appendChild(wrap.firstChild);
    });
  }
  var decoTimer = null;
  function scheduleDecorate() {
    if (decoTimer) return;
    decoTimer = requestAnimationFrame(function () {
      decoTimer = null;
      try { decorateCards(document); decorateUnitRows(document); } catch (e) {}
    });
  }

  /* ---- 클릭 처리: 기록 바 ---- */
  document.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target.closest('[data-pst-mark],[data-pst-flag],[data-pst-memo],[data-pst-memosave],[data-pst-memoclose]') : null;
    if (!t) return;
    var strip = t.closest('[data-pst-strip]');
    var qid = strip ? strip.getAttribute('data-pst-strip') : (t.getAttribute('data-pst-memo') || t.getAttribute('data-pst-memosave') || t.getAttribute('data-pst-memoclose'));
    if (!qid) return;
    var n = ensureNote(qid);
    var mark = t.getAttribute('data-pst-mark');
    var flag = t.getAttribute('data-pst-flag');
    if (mark) {
      n.m = (n.m === mark) ? '' : mark;
      if (!n.m) delete n.m;
      n.t = Date.now();
      saveNotes(); paintStrip(document, qid); paintStrip(PL ? $('#pstPlBody') : null, qid);
      return;
    }
    if (flag) {
      n[flag] = !n[flag];
      if (!n[flag]) delete n[flag];
      n.t = Date.now();
      saveNotes(); paintStrip(document, qid); paintStrip(PL ? $('#pstPlBody') : null, qid);
      toast(flag === 's' ? (n.s ? '⭐ 별표로 저장했어요' : '⭐ 별표를 풀었어요') :
        flag === 'q' ? (n.q ? '❓ 물음표로 저장했어요' : '❓ 물음표를 풀었어요') :
          (n.g ? '🎲 찍은 문제로 저장했어요' : '🎲 찍음 표시를 풀었어요'), 1300);
      return;
    }
    var host = strip ? strip.parentNode : null;
    if (mark === null && t.hasAttribute('data-pst-memo')) {
      var box = (host && $('[data-pst-memobox="' + qid + '"]', host)) || $('[data-pst-memobox="' + qid + '"]', document);
      if (box) {
        box.classList.toggle('open');
        if (box.classList.contains('open')) {
          var ta = $('textarea', box);
          if (ta) setTimeout(function () { try { ta.focus(); } catch (x) {} }, 30);
        }
      }
      return;
    }
    if (t.hasAttribute('data-pst-memosave')) {
      var inp = (host && $('[data-pst-memoinput="' + qid + '"]', host)) || $('[data-pst-memoinput="' + qid + '"]', document);
      var val = inp ? String(inp.value || '').trim() : '';
      if (val) { n.memo = val; n.t = Date.now(); } else { delete n.memo; }
      saveNotes();
      var bx = (host && $('[data-pst-memobox="' + qid + '"]', host)) || $('[data-pst-memobox="' + qid + '"]', document);
      if (bx) bx.classList.remove('open');
      paintStrip(document, qid); paintStrip(PL ? $('#pstPlBody') : null, qid);
      toast(val ? '📝 메모를 저장했어요' : '📝 메모를 지웠어요', 1300);
      return;
    }
    if (t.hasAttribute('data-pst-memoclose')) {
      var bx2 = (host && $('[data-pst-memobox="' + qid + '"]', host)) || $('[data-pst-memobox="' + qid + '"]', document);
      if (bx2) bx2.classList.remove('open');
    }
  }, false);

  /* ---- 페이지에서 고른 답을 기록 (바로 채점·단원 풀이) ---- */
  function recordAnswer(qid, n, correctAnswer) {
    if (!qid || !n) return;
    var note = ensureNote(qid);
    var ok = Array.isArray(correctAnswer) ? correctAnswer.indexOf(n) >= 0 : Number(correctAnswer) === Number(n);
    note.seen = (note.seen || 0) + 1;
    note.last = n;
    note.t = Date.now();
    if (ok) { note.lw = 0; } else { note.w = (note.w || 0) + 1; note.lw = 1; }
    saveNotes();
  }
  document.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target.closest('[data-act="pick"],[data-action="study-opt"]') : null;
    if (!t) return;
    var card = t.closest('.qcard[data-qid]');
    if (!card) return;
    var qid = card.getAttribute('data-qid');
    var n = Number(t.getAttribute('data-n') || t.getAttribute('data-opt'));
    if (!qid || !n) return;
    var run = function () {
      var it = BYQ[qid];
      if (it && it.a) recordAnswer(qid, n, it.a);
      else getQuestion(qid).then(function (q) { if (q) recordAnswer(qid, n, q.answer); });
      setTimeout(function () { paintStrip(document, qid); }, 30);
    };
    if (BYQ[qid]) run(); else loadSI().then(run);
  }, false);

  /* ================= 6-b) 🧩 다중 단원 선택 (units.html) ================= */
  var PICKED = {};   // unitId -> 1
  function isUnitsPage() {
    return !!(document.getElementById('homeBody') && document.querySelector('.unit-row[data-act="open-unit"]'));
  }
  function pickedCount() { return Object.keys(PICKED).length; }
  function pickedQids() {
    var uids = Object.keys(PICKED), out = [];
    if (!SI) return out;
    for (var i = 0; i < SI.length; i++) { if (PICKED[SI[i].u]) out.push(SI[i].q); }
    return out;
  }
  function decorateUnitRows(root) {
    if (!isUnitsPage()) return;
    $$('.unit-row[data-act="open-unit"]', root || document).forEach(function (row) {
      if (row.getAttribute('data-pst-uchk') === '1') return;
      var uid = row.getAttribute('data-unit');
      if (!uid) return;
      row.setAttribute('data-pst-uchk', '1');
      var el = document.createElement('span');
      el.className = 'pst-uchk' + (PICKED[uid] ? ' on' : '');
      el.setAttribute('role', 'checkbox');
      el.setAttribute('tabindex', '0');
      el.setAttribute('aria-checked', PICKED[uid] ? 'true' : 'false');
      el.setAttribute('aria-label', '이 단원 묶음에 담기');
      el.setAttribute('data-pst-uchk-for', uid);
      row.insertBefore(el, row.firstChild);
    });
    paintPickBar();
  }
  function paintPickBar() {
    if (!isUnitsPage()) return;
    var n = pickedCount();
    var bar = document.getElementById('pstPickBar');
    if (!n) { if (bar) bar.remove(); return; }
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'pstPickBar';
      bar.className = 'pst-pickbar';
      document.body.appendChild(bar);
    }
    var qn = pickedQids().length;
    bar.innerHTML = '<span class="pst-pick-txt">🧩 선택 단원 <b>' + n + '개</b> · <b>' + qn + '</b>문항</span>' +
      '<button type="button" class="pst-pick-go" data-pst-pickgo="1">묶음 풀기 →</button>' +
      '<button type="button" class="pst-pick-clr" data-pst-pickclr="1" aria-label="선택 해제">✕</button>';
  }
  function togglePick(uid) {
    if (!uid) return;
    if (PICKED[uid]) delete PICKED[uid]; else PICKED[uid] = 1;
    $$('[data-pst-uchk-for="' + uid + '"]').forEach(function (el) {
      var on = !!PICKED[uid];
      el.classList.toggle('on', on);
      el.setAttribute('aria-checked', on ? 'true' : 'false');
    });
    paintPickBar();
  }
  function startPicked() {
    var ids = pickedQids();
    if (!ids.length) { toast('먼저 단원을 체크해 주세요.'); return; }
    if (!SI_READY) { loadSI().then(startPicked); return; }
    var uids = Object.keys(PICKED);
    var label = '선택 단원 ' + uids.length + '개 묶음';
    var lookup = {};
    (SI || []).forEach(function (it) { lookup[it.u] = UNIT_NAME[it.u] || it.u; });
    label += ' (' + uids.map(function (u) { return lookup[u] || u; }).join(' · ') + ')';
    openPlayer(ids.slice().sort(function (a, b) {
      var A = parseQid(a), B = parseQid(b);
      if (!A || !B) return 0;
      var SA = SUBJECT_ORDER[A.subject] || 9, SB = SUBJECT_ORDER[B.subject] || 9;
      return (B.round - A.round) || (SA - SB) || (A.no - B.no);
    }), 'study', label);
  }
  /* 단원 행 안의 체크 칩 — 단원 열기를 막고 선택만 토글합니다 */
  document.addEventListener('click', function (e) {
    var chk = e.target.closest ? e.target.closest('[data-pst-uchk-for]') : null;
    if (chk) {
      e.preventDefault(); e.stopPropagation();
      togglePick(chk.getAttribute('data-pst-uchk-for'));
      return;
    }
    if (e.target.closest && e.target.closest('[data-pst-pickgo]')) { startPicked(); return; }
    if (e.target.closest && e.target.closest('[data-pst-pickclr]')) {
      Object.keys(PICKED).forEach(function (u) { delete PICKED[u]; });
      $$('[data-pst-uchk-for]').forEach(function (el) { el.classList.remove('on'); el.setAttribute('aria-checked', 'false'); });
      paintPickBar();
    }
  }, true);
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    var chk = e.target && e.target.getAttribute && e.target.getAttribute('data-pst-uchk-for');
    if (chk) { e.preventDefault(); e.stopPropagation(); togglePick(chk); }
  }, true);

  /* ================= 7) 풀이 플레이어 ================= */
  var PL = null, PL_ROOTS = null;
  function ensurePlayer() {
    if (PL_ROOTS) return PL_ROOTS;
    var el = document.createElement('div');
    el.className = 'pst-player';
    el.id = 'pstPlayer';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-label', '풀이 플레이어');
    el.innerHTML = '<div class="pst-pl-sheet">' +
      '<div class="pst-pl-head"><button type="button" class="pst-pl-x" data-pst-pl="close" aria-label="닫기">✕</button>' +
      '<div class="pst-pl-ttl" id="pstPlTtl"></div><div class="pst-pl-cnt" id="pstPlCnt"></div></div>' +
      '<div class="pst-pl-prog"><i id="pstPlBar" style="width:0%"></i></div>' +
      '<div class="pst-pl-body" id="pstPlBody"></div>' +
      '<div class="pst-pl-foot" id="pstPlFoot"></div></div>';
    document.body.appendChild(el);
    PL_ROOTS = { el: el };
    el.addEventListener('click', onPlayerClick);
    return PL_ROOTS;
  }
  function openPlayer(ids, mode, label, review) {
    if (!ids || !ids.length) { toast('문항이 없어요.'); return; }
    ensurePlayer();
    PL = {
      open: true, ids: ids, idx: 0, mode: mode || 'study', label: label || '풀이',
      review: !!review, picks: {}, revealed: {}, qs: {}, loading: false
    };
    $('#pstPlayer').classList.add('open');
    document.body.style.overflow = 'hidden';
    renderPlayer();
  }
  function closePlayer() {
    if (!PL) return;
    PL.open = false;
    var el = $('#pstPlayer');
    if (el) el.classList.remove('open');
    document.body.style.overflow = '';
    PL = null;
  }
  function plCorrectCount() {
    var ok = 0;
    PL.ids.forEach(function (id) {
      var q = PL.qs[id];
      if (q && PL.revealed[id]) {
        var pick = PL.picks[id];
        var right = Array.isArray(q.answer) ? q.answer.indexOf(pick) >= 0 : Number(q.answer) === Number(pick);
        if (right) ok++;
      }
    });
    return ok;
  }
  function renderPlayer() {
    if (!PL) return;
    var qid = PL.ids[PL.idx];
    var total = PL.ids.length;
    $('#pstPlTtl').innerHTML = esc(PL.label) + '<small>' + esc(PL.review ? '정답·해설 펼친 리뷰' : (SET.blind ? '블라인드 채점' : '즉시 채점')) + '</small>';
    $('#pstPlCnt').textContent = (PL.idx + 1) + ' / ' + total + (plCorrectCount() ? ' · 정답 ' + plCorrectCount() : '');
    $('#pstPlBar').style.width = Math.round((PL.idx + 1) / total * 100) + '%';
    var q = PL.qs[qid];
    if (!q) {
      $('#pstPlBody').innerHTML = '<div class="pst-loading"><span class="pst-spin">⏳</span>문항을 불러오는 중…</div>';
      $('#pstPlFoot').innerHTML = '<button type="button" data-pst-pl="prev"' + (PL.idx === 0 ? ' disabled' : '') + '>← 이전</button>' +
        '<button type="button" class="primary" data-pst-pl="next"' + (PL.idx >= total - 1 ? ' disabled' : '') + '>다음 →</button>';
      getQuestion(qid).then(function (qq) {
        if (!PL || PL.ids[PL.idx] !== qid) return;
        PL.qs[qid] = qq;
        renderPlayer();
      });
      return;
    }
    var p = parseQid(qid);
    var it = BYQ[qid];
    var unitName = (it && UNIT_NAME[it.u]) || (q.unitName || '');
    var areaName = (it && AREA_NAME[it.ar]) || '';
    // 지문 순서
    var n = q.options ? q.options.length : 5;
    var order = [];
    for (var i = 0; i < n; i++) order.push(i);
    if (SET.shuffle) order = seededShuffle(order, hashStr(qid));
    var pick = PL.picks[qid] || 0;               // 원본 번호(1-based)
    var answered = !!PL.revealed[qid];
    var showAns = SET.showAnswer || PL.review;
    var blind = SET.blind && !PL.review;
    var expOpen = PL.review || SET.together || (answered && !blind);
    var h = '<div class="pst-qc">' +
      '<div class="pst-qh"><span class="pst-qno">' + pad2(q.subjectNo || (p ? p.no : 0)) + '번</span>' +
      '<span class="pst-bdg yr">' + esc(yearRound(q._round || (p ? p.round : 0))) + '</span>' +
      '<span class="pst-bdg unit">' + esc(areaName ? areaName + ' · ' : '') + esc(unitName) + '</span>' +
      (q.lawUpdate ? '<span class="pst-bdg calc">⚖️ 개정법령</span>' : '') +
      '<span class="pst-qsrc">원본 제' + esc(q._round || (p ? p.round : '')) + '회 ' + esc(q.subjectNo || (p ? p.no : '')) + '번</span></div>' +
      '<div class="pst-qb"><p class="pst-stem">' + escBr(q.stem) + '</p>' +
      ((q.body && q.body.length) ? '<div class="pst-lines">' + q.body.map(function (l) { return '<div>' + escBr(l) + '</div>'; }).join('') + '</div>' : '') +
      ((q.image && q.image.src) ? '<div class="pst-img"><img src="' + esc(q.image.src) + '" alt="' + esc(q.image.alt || '문제 자료') + '" loading="lazy"></div>' : '') +
      '</div><div class="pst-opts">';
    order.forEach(function (orig, disp) {
      var onum = orig + 1;
      var cls = 'pst-opt';
      if (answered && !blind) {
        if (onum === (Array.isArray(q.answer) ? q.answer[0] : q.answer)) cls += ' right';
        else if (onum === pick) cls += ' wrong';
      } else if (pick === onum) cls += ' sel';
      if (showAns && onum === (Array.isArray(q.answer) ? q.answer[0] : q.answer) && !(answered && !blind)) cls += ' gold';
      h += '<button type="button" class="' + cls + '" data-pst-opt="' + onum + '">' +
        '<span class="pst-om">' + CIRCLED[disp] + '</span><span>' + escBr((q.options || [])[orig]) + '</span></button>';
    });
    h += '</div>';
    if (expOpen) {
      var right = Array.isArray(q.answer) ? q.answer[0] : q.answer;
      h += '<div class="pst-exp"><div class="pst-eh">' +
        (answered ? (blind ? '' : (Number(pick) === Number(right) ? '<span class="pst-ok">✓ 정답</span> · ' : '<span class="pst-bad">✕ 오답</span> · ')) : '') +
        '정답 <b>' + CIRCLED[right - 1] + '</b>' + (answered && pick ? ' · 내 답 ' + CIRCLED[pick - 1] : '') +
        '</div>' + escBr(q.explain || '') + '</div>';
      if (q.lawUpdate) h += '<div class="pst-law"><b>⚖️ 개정법령 체크 — ' + esc(q.lawUpdate.title || '') + '</b><br>' + escBr(q.lawUpdate.detail || '') + '</div>';
    } else if (answered && blind) {
      h += '<div class="pst-blind">🙈 블라인드 모드 — 채점 표시와 해설을 숨겼습니다.<br><button type="button" class="pst-st" data-pst-pl="reveal" style="margin-top:6px;height:32px;padding:0 12px">해설 보기</button></div>';
    }
    h += stripHTML(qid) + '</div>';
    $('#pstPlBody').innerHTML = h;
    $('#pstPlFoot').innerHTML =
      '<button type="button" data-pst-pl="prev"' + (PL.idx === 0 ? ' disabled' : '') + '>← 이전</button>' +
      (answered && blind ? '<button type="button" class="gold" data-pst-pl="reveal">해설 보기</button>' : '') +
      '<button type="button" class="primary" data-pst-pl="next"' + (PL.idx >= PL.ids.length - 1 ? ' disabled' : '') + '>' + (PL.idx >= PL.ids.length - 1 ? '마지막 문항' : '다음 문제 →') + '</button>';
    $('#pstPlBody').scrollTop = 0;
  }
  function plPick(orig) {
    if (!PL) return;
    var qid = PL.ids[PL.idx];
    var q = PL.qs[qid];
    if (!q) return;
    if (PL.revealed[qid]) return;
    PL.picks[qid] = orig;
    PL.revealed[qid] = true;
    recordAnswer(qid, orig, q.answer);
    renderPlayer();
    var right = Array.isArray(q.answer) ? q.answer[0] : q.answer;
    var ok = Number(orig) === Number(right);
    if (SET.autoNext && !PL.review && PL.idx < PL.ids.length - 1) {
      setTimeout(function () {
        if (!PL || PL.ids[PL.idx] !== qid) return;
        PL.idx++;
        renderPlayer();
      }, 550);
    } else if (!SET.blind) {
      toast(ok ? '정답! 다음 문제로 넘어가세요.' : '아쉬워요 — 해설을 확인하고 📝 메모해 두세요.', 1400);
    }
  }
  function plNext() {
    if (!PL) return;
    if (PL.idx >= PL.ids.length - 1) {
      toast('마지막 문항이에요. 🎯 맞춤 출제에서 다른 조건으로 이어 풀 수 있어요.', 2000);
      return;
    }
    PL.idx++;
    renderPlayer();
  }
  function plPrev() { if (!PL || PL.idx === 0) return; PL.idx--; renderPlayer(); }
  function onPlayerClick(e) {
    var t = e.target.closest ? e.target.closest('[data-pst-pl],[data-pst-opt]') : null;
    if (!t) {
      if (e.target && e.target.id === 'pstPlayer') closePlayer();
      return;
    }
    var opt = t.getAttribute('data-pst-opt');
    if (opt) { plPick(Number(opt)); return; }
    var act = t.getAttribute('data-pst-pl');
    if (act === 'close') closePlayer();
    else if (act === 'next') plNext();
    else if (act === 'prev') plPrev();
    else if (act === 'reveal') { SET.blind = false; saveSet(); renderPlayer(); toast('해설을 폅니다 — 블라인드 설정은 ⚙️에서 다시 켤 수 있어요.', 2000); }
  }

  /* ================= 8) 도크·시트 이벤트 ================= */
  document.addEventListener('click', function (e) {
    var d = e.target.closest ? e.target.closest('[data-pst-dock]') : null;
    if (d) {
      var k = d.getAttribute('data-pst-dock');
      if (k === 'mini') { SET.mini = !SET.mini; saveSet(); paintDock(); return; }
      if (k === 'settings') { openSheet('settings'); return; }
      if (k === 'modes') { openSheet('modes'); return; }
      if (k === 'search') { openSheet('search'); return; }
      if (k === 'board') { openSheet('board'); return; }
      if (k === 'dark') {
        SET.dark = !SET.dark; saveSet(); applyGlobalClasses(); paintDock();
        toast(SET.dark ? '🌙 다크 모드 — 눈 편한 에메랄드 테마' : '☀️ 밝은 테마로 돌아왔습니다', 1500);
        return;
      }
      return;
    }
    var sh = e.target.closest ? e.target.closest('[data-pst-sh],[data-pst-set],[data-pst-scope],[data-pst-mode],[data-pst-sf],[data-pst-bf],[data-pst-open]') : null;
    if (!sh) return;
    if (sh.hasAttribute('data-pst-set')) {
      var key = sh.getAttribute('data-pst-set');
      SET[key] = !SET[key];
      saveSet(); applyGlobalClasses(); paintSettings();
      if (key === 'land') toast(SET.land ? '넓게 보기 — 휴대폰을 가로로 돌려 보세요' : '기본 폭으로 돌아왔습니다', 1600);
      return;
    }
    if (sh.hasAttribute('data-pst-scope')) {
      var sc = sh.getAttribute('data-pst-scope');
      if (sc === 'pool' && !(POOL && POOL.ids.length)) return;
      MODE_SCOPE = sc;
      if (sc === 'all') loadSI().then(function () { paintModes(); });
      paintModes();
      return;
    }
    if (sh.hasAttribute('data-pst-mode')) { startMode(sh.getAttribute('data-pst-mode')); return; }
    if (sh.hasAttribute('data-pst-sf')) { SEARCH_F = sh.getAttribute('data-pst-sf'); $$('[data-pst-sf]').forEach(function (b) { b.classList.toggle('on', b === sh); }); renderSearchOut(); return; }
    if (sh.hasAttribute('data-pst-bf')) { BOARD_F = sh.getAttribute('data-pst-bf'); $$('[data-pst-bf]').forEach(function (b) { b.classList.toggle('on', b === sh); }); renderBoardOut(); return; }
    if (sh.hasAttribute('data-pst-open')) {
      var qid = sh.getAttribute('data-pst-open');
      closeSheet();
      openPlayer([qid], 'review', '해설 보기 · ' + qid, true);
      return;
    }
    var act = sh.getAttribute('data-pst-sh');
    if (act === 'close') closeSheet();
    else if (act === 'search-go') { renderSearchOut(); }
    else if (act === 'notes-reset') {
      if (window.confirm('내 기록(O·X·V·⭐·❓·🎲·메모)을 모두 지울까요?')) {
        NOTES = {}; saveNotes(); paintSheet();
        toast('내 기록을 모두 지웠어요.', 1600);
      }
    }
  }, false);

  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (PL && PL.open) { closePlayer(); return; }
    if (MASK && MASK.classList.contains('open')) closeSheet();
  });

  /* ================= 9) 부팅 ================= */
  function boot() {
    DBG.boot++;
    try { bootInner(); } catch (e) { DBG.err = String(e && (e.stack || e.message) || e); }
  }
  function bootInner() {
    applyGlobalClasses();
    buildDock();
    paintDock();
    try {
      new MutationObserver(function () { scheduleDecorate(); })
        .observe(document.body, { childList: true, subtree: true });
    } catch (e) {}
    scheduleDecorate();
    loadMeta();
    // 인덱스는 첫 화면이 뜬 뒤 미리 받아 둡니다(검색·맞춤 출제 즉시 반응)
    DBG.timer = 1;
    setTimeout(function () {
      try {
        loadSI().then(function () { scheduleDecorate(); }).catch(function (e) { DBG.siErr = String(e); });
      } catch (e) { DBG.err2 = String(e && (e.stack || e.message) || e); }
    }, 1200);
  }

  window.PassStudyTools = {
    openSettings: function () { openSheet('settings'); },
    openModes: function () { openSheet('modes'); },
    openSearch: function () { openSheet('search'); },
    openBoard: function () { openSheet('board'); },
    toggleDark: function () { SET.dark = !SET.dark; saveSet(); applyGlobalClasses(); paintDock(); },
    setHomeSlot: setHomeSlot,
    setPool: setPool,
    clearPool: function () { POOL = null; },
    openQuestion: function (qid) { openPlayer([qid], 'review', '해설 보기', true); },
    notes: function () { return NOTES; },
    settings: function () { return SET; },
    decorate: function () { scheduleDecorate(); },
    selectUnit: function (uid) { togglePick(uid); },
    pickedUnits: function () { return Object.keys(PICKED); },
    pickedQuestions: function () { return pickedQids(); },
    _debug: { modes: MODES, count: modeCount, pool: function () { return POOL; }, si: function () { return SI; }, dbg: function () { return DBG; } }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
