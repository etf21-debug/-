/* ============================================================
   gosi7 온라인 CBT 시험장 (/gosi7/cbt.html) — cbt.js
   · 과목 선택 → 모드 선택(회차별 실제 기출 / 모의고사·랜덤 실전 / 오답만 다시 풀기)
   · 실시간 카운트다운 타이머 · 일시정지 · 진행률 · OMR 번호표 · 자동 채점
   · 오답 자동 저장 localStorage gosi7.wrong.v1 · 모든 기록은 이 브라우저 전용
   ============================================================ */
(() => {
  'use strict';

  const MANIFEST_URL = 'data/index.json';
  const WRONG_KEY = 'gosi7.wrong.v1';
  const ACTIVE_KEY = 'gosi7.cbt.active.v1';
  const THEME_KEY = 'gosi7.cbt.theme.v1';
  const DATA_VER = '20261226a';
  const CIRC = ['①', '②', '③', '④', '⑤', '⑥', '⑦', '⑧'];
  const EXAM_ORDER = ['국가직 7급', '지방직 7급', '국회 8급', '국가직 9급', '지방직 9급'];
  const CUTOFF = 40;
  const DEFAULT_TITLE = '온라인 CBT 시험장 — 7급 행정직 · 국회 8급 실제 기출·모의고사 실전 응시 | 공무원 합격 캠퍼스';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const pad2 = n => String(n).padStart(2, '0');
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmtNum = n => Number(n || 0).toLocaleString('ko-KR');

  const S = {
    manifest: null,
    theme: 'light',
    urlApplied: false,
    sel: { subject: null, mode: null, sessionKey: null, examFilter: 'all', randomType: null, randomCount: null, mockRound: null },
    banks: {},
    sessionsCache: {},
    mock: null,
    wrong: { v: 1, items: [], updatedAt: 0 },
    exam: null,
    result: null,
    tickId: null,
    detailToken: 0
  };

  /* ---------- 공통 ---------- */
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
  /* 2026-12-26 수험생 도구(pass-tools.js)와 같은 저장키 gosi7.tools.prefs.v1.dark 를 우선 사용 */
  function initTheme() {
    let t = null;
    try {
      const tp = JSON.parse(localStorage.getItem('gosi7.tools.prefs.v1') || 'null');
      if (tp && typeof tp.dark === 'boolean') t = tp.dark ? 'dark' : 'light';
      if (!t) {
        t = localStorage.getItem(THEME_KEY);
        if (!t) {
          const st = JSON.parse(localStorage.getItem('gosi7.state.v1') || 'null');
          if (st && st.theme === 'dark') t = 'dark';
        }
      }
    } catch (e) { /* 무시 */ }
    S.theme = t === 'dark' ? 'dark' : 'light';
    applyTheme();
  }
  function applyTheme() {
    const dark = S.theme === 'dark';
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
    try {
      const tp = JSON.parse(localStorage.getItem('gosi7.tools.prefs.v1') || 'null');
      if (tp && typeof tp.dark === 'boolean') S.theme = tp.dark ? 'dark' : 'light';
    } catch (e) { /* 무시 */ }
    S.theme = S.theme === 'dark' ? 'light' : 'dark';
    try {
      localStorage.setItem(THEME_KEY, S.theme);
      const tp2 = JSON.parse(localStorage.getItem('gosi7.tools.prefs.v1') || 'null') || {};
      tp2.v = 1; tp2.dark = S.theme === 'dark'; if (!tp2.font) tp2.font = 'base';
      localStorage.setItem('gosi7.tools.prefs.v1', JSON.stringify(tp2));
    } catch (e) { /* 무시 */ }
    applyTheme();
    toast(S.theme === 'dark' ? '다크 모드 — 밤에도 눈이 편해요 🌙' : '라이트 모드 ☀️');
  }

  /* ---------- 오답 저장소 (gosi7.wrong.v1) ---------- */
  function readWrong() {
    try {
      const raw = localStorage.getItem(WRONG_KEY);
      if (!raw) return { v: 1, items: [], updatedAt: 0 };
      const o = JSON.parse(raw);
      if (o && Array.isArray(o.items)) {
        o.v = 1;
        o.items = o.items.filter(x => x && typeof x === 'object' && x.id && x.subject && Array.isArray(x.choices));
        return o;
      }
    } catch (e) { /* 무시 */ }
    return { v: 1, items: [], updatedAt: 0 };
  }
  function writeWrong(store) {
    store.v = 1;
    store.updatedAt = Date.now();
    try { localStorage.setItem(WRONG_KEY, JSON.stringify(store)); } catch (e) { /* 용량 초과 시 무시 */ }
    S.wrong = store;
    return store;
  }
  function wrongItemsFor(subject) {
    return (S.wrong && Array.isArray(S.wrong.items) ? S.wrong.items : []).filter(x => x && x.subject === subject);
  }
  function wrongCounts() {
    const c = {};
    (S.wrong && Array.isArray(S.wrong.items) ? S.wrong.items : []).forEach(x => {
      if (x && x.subject) c[x.subject] = (c[x.subject] || 0) + 1;
    });
    return c;
  }

  /* ---------- 문항 정규화 ---------- */
  function normOfficial(q, subject) {
    return {
      id: q.i, subject,
      year: q.y || null, exam: q.e || '', book: q.b ? String(q.b) : '', qNo: q.n || 0,
      unit: q.u || '', field: q.f || '',
      stem: q.s || '', choices: Array.isArray(q.c) ? q.c.slice() : [],
      answer: q.a, answerType: q.at || 'single', answerRaw: q.ar != null ? String(q.ar) : '', answerText: q.ax || '',
      answerNote: q.an || '', lawNote: q.ln || '',
      img: q.img || '', sol: Array.isArray(q.sol) ? q.sol.slice() : null,
      explanation: '', statute: q.sr || '', topic: q.t || '', difficulty: q.d || '',
      mockRound: q.r || null, source: 'official'
    };
  }
  function normMock(q) {
    return {
      id: q.i, subject: 'adminlaw',
      year: null, exam: '모의고사', book: '', qNo: q.n || 0,
      unit: q.u || '', field: '',
      stem: q.s || '', choices: Array.isArray(q.c) ? q.c.slice() : [],
      answer: q.a, answerType: 'single', answerRaw: String(q.a == null ? '' : q.a), answerText: '',
      answerNote: '', lawNote: '',
      img: '', sol: null,
      explanation: q.ex || '', statute: q.sr || '', topic: q.t || '', difficulty: q.d || '',
      mockRound: q.r || null, source: 'mock'
    };
  }
  function normalizeWrongItem(x) {
    return {
      id: x.id, subject: x.subject,
      year: x.year || null, exam: x.exam || '', book: x.book || '', qNo: x.qNo || 0,
      unit: x.unit || '', field: x.field || '',
      stem: x.stem || '', choices: Array.isArray(x.choices) ? x.choices.slice() : [],
      answer: x.answer, answerType: x.answerType || 'single', answerRaw: x.answerRaw || '', answerText: x.answerText || '',
      answerNote: x.answerNote || '', lawNote: x.lawNote || '',
      img: x.img || '', sol: Array.isArray(x.sol) ? x.sol.slice() : null,
      explanation: x.explanation || '', statute: x.statute || '', topic: x.topic || '', difficulty: x.difficulty || '',
      mockRound: x.mockRound || null, source: x.source || 'official'
    };
  }
  function makeWrongSnapshot(q, extra) {
    return {
      key: q.subject + ':' + q.id,
      id: q.id, subject: q.subject,
      year: q.year || null, exam: q.exam || '', book: q.book || '', qNo: q.qNo || 0,
      unit: q.unit || '', field: q.field || '',
      stem: q.stem || '', choices: Array.isArray(q.choices) ? q.choices.slice() : [],
      answer: q.answer, answerType: q.answerType || 'single', answerRaw: q.answerRaw || '', answerText: q.answerText || '',
      answerNote: q.answerNote || '', lawNote: q.lawNote || '',
      img: q.img || '', sol: Array.isArray(q.sol) ? q.sol : null,
      explanation: q.explanation || '', statute: q.statute || '', topic: q.topic || '', difficulty: q.difficulty || '',
      mockRound: q.mockRound || null, source: q.source || 'official',
      lastMyAnswer: extra.lastMyAnswer || null,
      lastWrongAt: extra.lastWrongAt || Date.now(),
      lastLabel: extra.lastLabel || '',
      lastMode: extra.lastMode || ''
    };
  }

  /* ---------- 정답 판정 ---------- */
  function correctIndices(q) {
    const at = q.answerType || 'single';
    if (at === 'none') return [q.choices.length];
    if (at === 'multiple') {
      return String(q.answerRaw || q.answer || '')
        .split(/[^0-9]+/).filter(Boolean)
        .map(n => parseInt(n, 10) - 1)
        .filter(n => n >= 0 && n < q.choices.length)
        .sort((a, b) => a - b);
    }
    const n = Number(q.answer);
    return (isFinite(n) && n >= 1 && n <= q.choices.length) ? [n - 1] : [];
  }
  function sameSet(a, b) {
    if (!a || !b || a.length !== b.length) return false;
    const x = a.slice().sort((p, q) => p - q);
    const y = b.slice().sort((p, q) => p - q);
    return x.every((v, i) => v === y[i]);
  }
  function isCorrectAnswer(q, mine) {
    if (!mine || !mine.length) return false;
    return sameSet(mine, correctIndices(q));
  }
  function answerLabel(q, idxs) {
    if (!idxs || !idxs.length) return '미응답';
    return idxs.slice().sort((a, b) => a - b).map(i => (i === q.choices.length ? '정답 없음' : (CIRC[i] || String(i + 1)))).join('');
  }
  function correctLabel(q) {
    const at = q.answerType || 'single';
    if (at === 'none') return '정답 없음';
    return correctIndices(q).map(i => CIRC[i] || String(i + 1)).join('');
  }
  function originText(q) {
    if (q.exam === '모의고사' || q.mockRound) return `모의고사 ${q.mockRound || ''}회 ${q.qNo}번`.replace(/\s+/g, ' ');
    if (q.year) return `${q.year} ${q.exam || ''}${q.book ? ' ' + q.book + '책형' : ''} · ${q.qNo}번`.replace(/\s+/g, ' ').trim();
    return `${q.exam || '기출'} · ${q.qNo}번`;
  }
  function shortStem(s, n) {
    const t = String(s || '').replace(/\s+/g, ' ').trim();
    return t.length > n ? t.slice(0, n - 1) + '…' : t;
  }
  function fmtClock(ms) {
    const total = Math.max(0, Math.ceil(ms / 1000));
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = total % 60;
    return h > 0 ? `${h}:${pad2(m)}:${pad2(s)}` : `${pad2(m)}:${pad2(s)}`;
  }
  function fmtUsed(sec) {
    const s = Math.max(0, Math.round(sec || 0));
    if (s < 60) return `${s}초`;
    return `${Math.floor(s / 60)}분 ${s % 60}초`;
  }
  function shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = arr[i]; arr[i] = arr[j]; arr[j] = t;
    }
    return arr;
  }
  function examRank(e) {
    const i = EXAM_ORDER.indexOf(e);
    return i < 0 ? 99 : i;
  }
  function sessionKeyOf(q) {
    return `${q.year}|${q.exam}|${q.book}`;
  }
  function getSessions(subject) {
    if (S.sessionsCache[subject]) return S.sessionsCache[subject];
    const bank = S.banks[subject] || [];
    const map = new Map();
    bank.forEach(q => {
      const k = sessionKeyOf(q);
      if (!map.has(k)) map.set(k, { key: k, year: q.year, exam: q.exam, book: q.book, count: 0, bank: [] });
      const s = map.get(k);
      s.count += 1;
      s.bank.push(q);
    });
    const list = Array.from(map.values());
    list.forEach(s => s.bank.sort((a, b) => (a.qNo || 0) - (b.qNo || 0)));
    list.sort((a, b) => ((b.year || 0) - (a.year || 0)) || (examRank(a.exam) - examRank(b.exam)) || String(a.book).localeCompare(String(b.book), 'ko'));
    S.sessionsCache[subject] = list;
    return list;
  }

  /* ---------- 데이터 로드 ---------- */
  async function fetchJSON(url) {
    const res = await fetch(url + (url.indexOf('?') >= 0 ? '&' : '?') + 'v=' + DATA_VER);
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return res.json();
  }
  async function getBank(subject) {
    if (S.banks[subject]) return S.banks[subject];
    const m = S.manifest.subjects[subject];
    if (!m) throw new Error('unknown subject');
    const data = await fetchJSON(m.file);
    const qs = (data.questions || []).map(q => normOfficial(q, subject));
    S.banks[subject] = qs;
    S.sessionsCache[subject] = null;
    return qs;
  }
  async function getMock() {
    if (S.mock) return S.mock;
    const data = await fetchJSON(S.manifest.mock.file);
    S.mock = {
      rounds: (data.rounds || []).map(r => ({
        round: r.round, title: r.title || '', count: (r.questions || []).length,
        questions: (r.questions || []).map(q => normMock(q))
      }))
    };
    return S.mock;
  }

  /* ---------- 화면 전환 ---------- */
  function showScreen(name) {
    const map = { setup: '#screenSetup', exam: '#screenExam', result: '#screenResult' };
    Object.keys(map).forEach(k => {
      const el = $(map[k]);
      if (!el) return;
      const on = k === name;
      el.classList.toggle('is-active', on);
      el.hidden = !on;
    });
    const bar = $('#cbtExambar');
    if (bar) bar.hidden = name !== 'exam';
    document.body.classList.toggle('is-cbt-exam', name === 'exam');
    if (name !== 'exam') stopTicker();
  }

  /* ============================================================
     설정 화면 (과목 → 모드 → 회차/문항 수)
     ============================================================ */
  function selectSubject(sid) {
    if (!S.manifest || !S.manifest.subjects[sid]) return;
    if (S.sel.subject === sid) return;
    S.sel.subject = sid;
    S.sel.sessionKey = null;
    S.sel.examFilter = 'all';
    if (S.sel.mode === 'random' && S.sel.randomType === 'mock' && sid !== 'adminlaw') {
      S.sel.randomType = 'rand'; S.sel.randomCount = 20; S.sel.mockRound = null;
    }
    if (S.sel.mode === 'wrong' && wrongItemsFor(sid).length === 0) S.sel.mode = null;
    renderSetupSubjects();
    renderSetupModes();
    renderSetupDetail();
  }

  function selectMode(mode) {
    const sid = S.sel.subject;
    if (!sid) { toast('먼저 과목을 선택해 주세요'); return; }
    if (mode === 'wrong' && wrongItemsFor(sid).length === 0) {
      toast('오답정리가 비어 있어요 — 먼저 기출·모의고사에 응시해 보세요');
      return;
    }
    S.sel.mode = mode;
    if (mode === 'random' && !S.sel.randomType) {
      S.sel.randomType = 'rand';
      S.sel.randomCount = 20;
    }
    renderSetupModes();
    renderSetupDetail();
  }

  function renderSetupSubjects() {
    const wrap = $('#setupSubjects');
    if (!wrap || !S.manifest) return;
    const counts = wrongCounts();
    wrap.innerHTML = S.manifest.order.map(sid => {
      const m = S.manifest.subjects[sid];
      const on = S.sel.subject === sid;
      const wc = counts[sid] || 0;
      return `<button type="button" class="cbt-subj-card${on ? ' is-selected' : ''}" data-subject="${sid}" aria-pressed="${on}">
        <span class="cbt-subj-ico" aria-hidden="true">${m.icon}</span>
        <span class="cbt-subj-name">${esc(m.name)}</span>
        <span class="cbt-subj-count">(${fmtNum(m.count)}제)</span>
        ${wc ? `<span class="cbt-subj-wrong">오답 ${wc}문항</span>` : ''}
      </button>`;
    }).join('');
  }

  function renderSetupModes() {
    const wrap = $('#setupModes');
    if (!wrap || !S.manifest) return;
    const sid = S.sel.subject;
    const subjName = sid ? S.manifest.subjects[sid].name : '';
    const wrongN = sid ? wrongItemsFor(sid).length : 0;
    const modes = [
      { id: 'session', ico: '🏛️', title: '회차별 실제 기출 응시', desc: sid ? `${subjName} 공식 기출을 연도·직렬 회차 그대로 · 1문항당 1분` : '연도·직렬별 공식 기출 회차를 실제 시험처럼', disabled: !sid },
      { id: 'random', ico: '🎲', title: '모의고사 / 랜덤 실전 응시', desc: sid === 'adminlaw' ? '행정법 모의고사 1~10회(250제) 또는 랜덤 10·20·25문항' : '랜덤 10·20·25문항 · 제한시간 자동(1문항당 1.2분)', disabled: !sid },
      { id: 'wrong', ico: '❌', title: '오답만 다시 풀기', desc: !sid ? '자동 누적된 틀린 문제만 다시 풀어요' : (wrongN ? `틀린 문제 ${wrongN}문항을 다시 풀어요 · 1문항당 1.2분` : '오답정리가 비어 있어요 — 먼저 기출·모의고사에 응시해 보세요'), disabled: !sid || wrongN === 0 }
    ];
    wrap.innerHTML = modes.map(m => {
      const on = S.sel.mode === m.id;
      return `<button type="button" class="cbt-mode-card${on ? ' is-selected' : ''}" data-mode="${m.id}" aria-pressed="${on}"${m.disabled ? ' disabled' : ''}>
        <span class="cbt-mode-ico" aria-hidden="true">${m.ico}</span>
        <span class="cbt-mode-txt"><strong>${esc(m.title)}</strong><span>${esc(m.desc)}</span></span>
        <span class="cbt-mode-check" aria-hidden="true">${on ? '✓' : '→'}</span>
      </button>`;
    }).join('');
    const note = $('#step2Note');
    if (note) note.textContent = sid ? `${subjName} — 모드를 골라 주세요` : '과목을 먼저 골라 주세요';
  }

  function detailLoading(msg) {
    return `<div class="cbt-loading"><span class="cbt-spinner" aria-hidden="true"></span><span>${esc(msg)}</span></div>`;
  }
  function detailError(msg) {
    return `<div class="cbt-wrong-info is-empty">⚠️ ${esc(msg)}<br>인터넷 연결을 확인하고 아래 ‘다시 불러오기’를 눌러 주세요.
      <div style="margin-top:8px"><button type="button" class="cbt-btn cbt-btn-ghost cbt-btn-sm" data-detail-retry="1">다시 불러오기</button></div></div>`;
  }

  async function renderSetupDetail() {
    const el = $('#setupDetail');
    const note = $('#step3Note');
    if (!el || !S.manifest) return;
    const { subject, mode } = S.sel;
    if (!subject || !mode) {
      el.innerHTML = '<p class="cbt-detail-empty">위에서 과목과 응시 모드를 고르면 여기에 회차와 문항 수가 나타나요.</p>';
      if (note) note.textContent = '모드를 고르면 열려요';
      updateStartBar();
      return;
    }
    const token = ++S.detailToken;
    if (mode === 'session') {
      if (!S.banks[subject]) {
        el.innerHTML = detailLoading(`${S.manifest.subjects[subject].name} 공식 기출 문항을 불러오는 중…`);
        if (note) note.textContent = '불러오는 중…';
        try {
          await getBank(subject);
        } catch (e) {
          if (token !== S.detailToken) return;
          el.innerHTML = detailError('기출 문항 데이터를 불러오지 못했어요');
          updateStartBar();
          return;
        }
        if (token !== S.detailToken) return;
      }
      renderSessionDetail(el);
      updateStartBar();
      return;
    }
    if (mode === 'random') {
      if (subject === 'adminlaw' && S.sel.randomType === 'mock') {
        if (!S.mock) {
          el.innerHTML = detailLoading('행정법 실전 모의고사 1~10회를 불러오는 중…');
          if (note) note.textContent = '불러오는 중…';
          try {
            await getMock();
          } catch (e) {
            if (token !== S.detailToken) return;
            el.innerHTML = detailError('모의고사 데이터를 불러오지 못했어요');
            updateStartBar();
            return;
          }
          if (token !== S.detailToken) return;
        }
      }
      renderRandomDetail(el);
      updateStartBar();
      return;
    }
    if (mode === 'wrong') {
      renderWrongDetail(el);
      updateStartBar();
      return;
    }
    el.innerHTML = '<p class="cbt-detail-empty">위에서 과목과 응시 모드를 고르면 여기에 회차와 문항 수가 나타나요.</p>';
    updateStartBar();
  }

  function renderSessionDetail(el) {
    const subject = S.sel.subject;
    const sessions = getSessions(subject);
    const examsPresent = Array.from(new Set(sessions.map(s => s.exam))).sort((a, b) => examRank(a) - examRank(b));
    if (S.sel.examFilter !== 'all' && !examsPresent.includes(S.sel.examFilter)) S.sel.examFilter = 'all';
    const filtered = S.sel.examFilter === 'all' ? sessions : sessions.filter(s => s.exam === S.sel.examFilter);
    if (!S.sel.sessionKey || !sessions.some(s => s.key === S.sel.sessionKey)) {
      S.sel.sessionKey = (filtered[0] || sessions[0] || {}).key || null;
    } else if (filtered.length && !filtered.some(s => s.key === S.sel.sessionKey)) {
      S.sel.sessionKey = filtered[0].key;
    }
    const chips = [`<button type="button" class="cbt-chip${S.sel.examFilter === 'all' ? ' is-active' : ''}" data-exam-filter="all">전체 <b>${sessions.length}</b></button>`]
      .concat(examsPresent.map(ex => `<button type="button" class="cbt-chip${S.sel.examFilter === ex ? ' is-active' : ''}" data-exam-filter="${esc(ex)}">${esc(ex)} <b>${sessions.filter(s => s.exam === ex).length}</b></button>`));
    const btns = filtered.map(s => {
      const on = s.key === S.sel.sessionKey;
      return `<button type="button" class="cbt-session-btn${on ? ' is-selected' : ''}" data-skey="${esc(s.key)}" aria-pressed="${on}">
        <strong>${s.year} ${esc(s.exam)}</strong>
        <span>${s.book ? esc(String(s.book)) + '책형 · ' : ''}${s.count}문항 · ${s.count}분</span>
      </button>`;
    }).join('');
    el.innerHTML = `<div class="cbt-detail-block">
      <div class="cbt-detail-title"><h4>🏛️ 회차별 실제 기출 응시</h4><span>공식 기출 그대로 · 1문항당 1분 · 총 ${sessions.length}회차</span></div>
      <div class="cbt-chips" id="cbtExamFilters" role="group" aria-label="직렬 필터">${chips.join('')}</div>
      <div class="cbt-session-grid" id="cbtSessionGrid">${btns || '<p class="cbt-detail-empty">이 직렬의 회차가 없어요.</p>'}</div>
    </div>`;
    const note = $('#step3Note');
    if (note) note.textContent = `${filtered.length}개 회차 · 연도·직렬 선택`;
    /* 회차별 모집인원·합격선·득점 분포 1줄 통계 칩 (exam-stats.js) */
    if (window.Gosi7ExamStats) window.Gosi7ExamStats.enhanceSetup(el);
  }

  function renderRandomDetail(el) {
    const subject = S.sel.subject;
    const counts = [10, 20, 25];
    let html = '';
    if (subject === 'adminlaw') {
      const mock = S.mock;
      if (S.sel.randomType === 'mock' && !S.sel.mockRound) S.sel.mockRound = 1;
      const rounds = (mock && mock.rounds) || [];
      const roundBtns = rounds.map(r => {
        const on = S.sel.randomType === 'mock' && S.sel.mockRound === r.round;
        return `<button type="button" class="cbt-round-btn${on ? ' is-selected' : ''}" data-mock-round="${r.round}" aria-pressed="${on}">${r.round}회<span>${r.count}문항 · ${r.count}분</span></button>`;
      }).join('');
      html += `<div class="cbt-detail-block">
        <div class="cbt-detail-title"><h4>📝 행정법 실전 모의고사 1~10회</h4><span>자체 제작 250제 · 전 선지 해설 · 회당 25문항 · 25분</span></div>
        <div class="cbt-round-grid" role="group" aria-label="모의고사 회차 선택">${roundBtns}</div>
      </div>`;
    }
    const countBtns = counts.map(n => {
      const min = Math.ceil(n * 1.2);
      const on = S.sel.randomType === 'rand' && S.sel.randomCount === n;
      return `<button type="button" class="cbt-count-btn${on ? ' is-selected' : ''}" data-random-count="${n}" aria-pressed="${on}">${n}문항<span>${min}분 · 1문항당 1.2분</span></button>`;
    }).join('');
    html += `<div class="cbt-detail-block">
      <div class="cbt-detail-title"><h4>🎲 랜덤 실전 응시</h4><span>전체 연도·직렬에서 무작위 출제 · 제한시간 자동 설정</span></div>
      <div class="cbt-count-grid" role="group" aria-label="랜덤 문항 수 선택">${countBtns}</div>
    </div>`;
    el.innerHTML = html;
    const note = $('#step3Note');
    if (note) note.textContent = subject === 'adminlaw' ? '모의고사 회차 또는 랜덤 문항 수를 골라요' : '랜덤 문항 수를 골라요';
  }

  function renderWrongDetail(el) {
    const subject = S.sel.subject;
    const subj = S.manifest.subjects[subject];
    const items = wrongItemsFor(subject);
    const n = items.length;
    if (!n) {
      el.innerHTML = `<div class="cbt-wrong-info is-empty">❌ <strong>${esc(subj.name)} 오답정리가 비어 있어요.</strong><br>먼저 ‘회차별 실제 기출’이나 ‘모의고사 / 랜덤 실전’에 응시하면 틀린 문제가 자동으로 모여요.</div>`;
      const note = $('#step3Note');
      if (note) note.textContent = '오답 0문항';
      return;
    }
    const min = Math.max(5, Math.ceil(n * 1.2));
    const preview = items.slice().sort((a, b) => (b.lastWrongAt || 0) - (a.lastWrongAt || 0)).slice(0, 3)
      .map(x => `<li>• ${esc(shortStem(x.stem, 54))}</li>`).join('');
    el.innerHTML = `<div class="cbt-detail-block">
      <div class="cbt-detail-title"><h4>❌ 오답만 다시 풀기</h4><span>틀린 문제 자동 누적 · 1문항당 1.2분</span></div>
      <div class="cbt-wrong-info"><strong>${esc(subj.name)} 오답 ${n}문항</strong> · 제한시간 ${min}분<br>최근에 틀린 문제부터 다시 풀어요.
        <ul class="cbt-wrong-preview">${preview}</ul>
      </div>
    </div>`;
    const note = $('#step3Note');
    if (note) note.textContent = `오답 ${n}문항 · ${min}분`;
  }

  function currentStartConfig() {
    const { subject, mode } = S.sel;
    if (!S.manifest || !subject || !mode) return null;
    const subj = S.manifest.subjects[subject];
    if (!subj) return null;
    if (mode === 'session') {
      if (!S.sel.sessionKey || !S.banks[subject]) return null;
      const s = getSessions(subject).find(x => x.key === S.sel.sessionKey);
      if (!s) return null;
      return {
        mode: 'session', session: s, count: s.count, minutes: s.count,
        label: `${s.year} ${s.exam}${s.book ? `(${s.book}형)` : ''}`,
        text: `<strong>${esc(subj.name)}</strong> · ${s.year} ${esc(s.exam)}${s.book ? `(${esc(String(s.book))}책형)` : ''} · ${s.count}문항 · 제한시간 ${s.count}분`
      };
    }
    if (mode === 'random') {
      if (S.sel.randomType === 'mock') {
        if (!S.sel.mockRound) return null;
        return {
          mode: 'random', randomType: 'mock', mockRound: S.sel.mockRound, count: 25, minutes: 25,
          label: `실전 모의고사 ${S.sel.mockRound}회`,
          text: `<strong>${esc(subj.name)}</strong> · 실전 모의고사 ${S.sel.mockRound}회 · 25문항 · 제한시간 25분`
        };
      }
      if (S.sel.randomType === 'rand' && S.sel.randomCount) {
        const n = S.sel.randomCount;
        const min = Math.ceil(n * 1.2);
        return {
          mode: 'random', randomType: 'rand', randomCount: n, count: n, minutes: min,
          label: `랜덤 실전 ${n}문항`,
          text: `<strong>${esc(subj.name)}</strong> · 랜덤 실전 ${n}문항 · 제한시간 ${min}분`
        };
      }
      return null;
    }
    if (mode === 'wrong') {
      const n = wrongItemsFor(subject).length;
      if (!n) return null;
      const min = Math.max(5, Math.ceil(n * 1.2));
      return {
        mode: 'wrong', count: n, minutes: min,
        label: `오답 다시 풀기 ${n}문항`,
        text: `<strong>${esc(subj.name)}</strong> · 오답 ${n}문항 다시 풀기 · 제한시간 ${min}분`
      };
    }
    return null;
  }

  function updateStartBar() {
    const sum = $('#setupSummary');
    const btn = $('#cbtStartBtn');
    if (!sum || !btn) return;
    const cfg = currentStartConfig();
    if (!cfg) {
      btn.disabled = true;
      if (!S.sel.subject) sum.textContent = '과목을 선택해 주세요.';
      else if (!S.sel.mode) sum.textContent = '응시 모드를 선택해 주세요.';
      else if (S.sel.mode === 'session' && !S.banks[S.sel.subject]) sum.textContent = '문항 데이터를 불러오는 중이에요…';
      else sum.textContent = '회차·문항 수를 선택해 주세요.';
      return;
    }
    sum.innerHTML = cfg.text;
    btn.disabled = false;
  }

  async function onStartClick() {
    const cfg = currentStartConfig();
    if (!cfg) return;
    const btn = $('#cbtStartBtn');
    if (btn && btn.disabled) return;
    if (btn) { btn.disabled = true; btn.textContent = '시험 준비 중…'; }
    try {
      if (cfg.mode === 'session') {
        const s = getSessions(S.sel.subject).find(x => x.key === S.sel.sessionKey);
        if (!s) throw new Error('session');
        createExam({
          subject: S.sel.subject, mode: 'session', sessionKey: s.key,
          label: cfg.label, sublabel: `${s.count}문항 · 1문항당 1분`,
          questions: s.bank.slice(), durationSec: s.count * 60
        });
      } else if (cfg.mode === 'random' && cfg.randomType === 'mock') {
        const mock = await getMock();
        const r = mock.rounds.find(x => x.round === cfg.mockRound);
        if (!r) throw new Error('round');
        createExam({
          subject: 'adminlaw', mode: 'random', randomType: 'mock', mockRound: r.round,
          label: `실전 모의고사 ${r.round}회`, sublabel: `${r.count}문항 · 자체 제작 모의고사`,
          questions: r.questions.slice(), durationSec: r.count * 60
        });
      } else if (cfg.mode === 'random' && cfg.randomType === 'rand') {
        const bank = await getBank(S.sel.subject);
        const qs = shuffle(bank.slice()).slice(0, cfg.randomCount);
        createExam({
          subject: S.sel.subject, mode: 'random', randomType: 'rand', randomCount: cfg.randomCount,
          label: cfg.label, sublabel: `${qs.length}문항 · 제한시간 ${cfg.minutes}분`,
          questions: qs, durationSec: cfg.minutes * 60
        });
      } else if (cfg.mode === 'wrong') {
        const items = wrongItemsFor(S.sel.subject).slice().sort((a, b) => (b.lastWrongAt || 0) - (a.lastWrongAt || 0));
        if (!items.length) throw new Error('empty');
        const qs = items.map(normalizeWrongItem);
        createExam({
          subject: S.sel.subject, mode: 'wrong',
          label: cfg.label, sublabel: `오답 ${qs.length}문항 · 1문항당 1.2분`,
          questions: qs, durationSec: Math.max(5, Math.ceil(qs.length * 1.2)) * 60
        });
      }
    } catch (e) {
      toast('시험을 시작하지 못했어요. 잠시 후 다시 시도해 주세요');
    } finally {
      if (btn) btn.textContent = '시험 시작하기 →';
      updateStartBar();
    }
  }

  /* ============================================================
     시험 응시
     ============================================================ */
  function createExam(opts) {
    const now = Date.now();
    const questions = opts.questions || [];
    const durationSec = Math.max(30, Math.round(opts.durationSec || questions.length * 60));
    S.exam = {
      v: 1,
      subject: opts.subject,
      mode: opts.mode,
      label: opts.label || '',
      sublabel: opts.sublabel || '',
      sessionKey: opts.sessionKey || null,
      randomType: opts.randomType || null,
      mockRound: opts.mockRound || null,
      randomCount: opts.randomCount || null,
      questions,
      n: questions.length,
      answers: {},
      flags: {},
      idx: 0,
      startedAt: now,
      durationSec,
      endsAt: now + durationSec * 1000,
      remainingMs: durationSec * 1000,
      paused: false,
      pausedAt: null,
      pausedAccum: 0,
      finished: false
    };
    S.result = null;
    showScreen('exam');
    $('#pauseModal').hidden = true;
    const omr = $('#cbtOmr');
    if (omr) omr.classList.remove('is-collapsed');
    const tg = $('#cbtOmrToggle');
    if (tg) { tg.textContent = '접기'; tg.setAttribute('aria-expanded', 'true'); }
    buildOMR();
    renderQuestion();
    updateExambar();
    renderTimer();
    startTicker();
    saveActive();
    window.scrollTo(0, 0);
  }

  function updateExambar() {
    const ex = S.exam;
    if (!ex || !S.manifest) return;
    const subj = S.manifest.subjects[ex.subject];
    const es = $('#exbarSubject');
    const em = $('#exbarMode');
    if (es) es.textContent = `${subj ? subj.name : ''} CBT`;
    if (em) em.textContent = `${ex.label}${ex.sublabel ? ' · ' + ex.sublabel : ''}`;
  }

  function buildOMR() {
    const grid = $('#cbtOmrGrid');
    const ex = S.exam;
    if (!grid || !ex) return;
    grid.innerHTML = '';
    const frag = document.createDocumentFragment();
    for (let i = 0; i < ex.n; i++) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'cbt-omr-btn';
      b.dataset.idx = String(i);
      b.setAttribute('aria-label', `${i + 1}번 문항 — 미풀이`);
      const sp = document.createElement('span');
      sp.textContent = String(i + 1);
      b.appendChild(sp);
      frag.appendChild(b);
    }
    grid.appendChild(frag);
    updateOMR();
  }

  function updateOMR() {
    const ex = S.exam;
    if (!ex) return;
    const btns = $$('#cbtOmrGrid .cbt-omr-btn');
    let done = 0;
    let flagged = 0;
    btns.forEach((b, i) => {
      const ans = ex.answers[i];
      const isDone = !!(ans && ans.length);
      const isFlag = !!ex.flags[i];
      if (isDone) done++;
      if (isFlag) flagged++;
      b.classList.toggle('is-done', isDone);
      b.classList.toggle('is-flag', isFlag);
      b.classList.toggle('is-cur', i === ex.idx);
      if (i === ex.idx) b.setAttribute('aria-current', 'true');
      else b.removeAttribute('aria-current');
      let star = b.querySelector('.cbt-omr-star');
      if (isFlag) {
        if (!star) {
          star = document.createElement('span');
          star.className = 'cbt-omr-star';
          star.setAttribute('aria-hidden', 'true');
          star.textContent = '⭐';
          b.appendChild(star);
        }
      } else if (star) {
        star.remove();
      }
      b.setAttribute('aria-label', `${i + 1}번 문항 — ${isDone ? '풀이 완료' : '미풀이'}${isFlag ? ', 체크' : ''}`);
    });
    const stat = $('#cbtOmrStat');
    if (stat) stat.textContent = `풀이 ${done} · 체크 ${flagged} · 남음 ${ex.n - done}`;
    const pct = ex.n ? Math.round((done / ex.n) * 100) : 0;
    const pt = $('#cbtProgressText');
    if (pt) pt.textContent = `${done} / ${ex.n} 응답 · ${pct}%`;
    const pf = $('#cbtProgressFill');
    if (pf) pf.style.width = `${pct}%`;
  }

  function renderQuestion() {
    const ex = S.exam;
    if (!ex) return;
    const i = ex.idx;
    const q = ex.questions[i];
    if (!q) return;
    const subjMeta = S.manifest.subjects[q.subject] || (S.manifest.subjects[ex.subject] || { name: q.subject });

    /* 상단 메타 칩 */
    const meta = [`<span class="cbt-meta-chip is-emerald">${esc(subjMeta.name || '')}</span>`];
    if (ex.mode === 'session') {
      meta.push(`<span class="cbt-meta-chip is-gold">${esc(String(q.year || ''))} ${esc(q.exam || '')}${q.book ? ` · ${esc(q.book)}책형` : ''}</span>`);
      meta.push(`<span class="cbt-meta-chip">공식 기출 ${q.qNo}번</span>`);
    } else if (ex.mode === 'random' && ex.randomType === 'mock') {
      meta.push(`<span class="cbt-meta-chip is-gold">실전 모의고사 ${esc(String(ex.mockRound || ''))}회</span>`);
      meta.push(`<span class="cbt-meta-chip">${q.qNo}번${q.difficulty ? ` · 난이도 ${esc(q.difficulty)}` : ''}</span>`);
    } else if (ex.mode === 'random') {
      meta.push(`<span class="cbt-meta-chip is-gold">랜덤 실전 ${esc(String(ex.randomCount || ex.n))}문항</span>`);
      meta.push(`<span class="cbt-meta-chip">${esc(originText(q))}</span>`);
    } else if (ex.mode === 'wrong') {
      meta.push('<span class="cbt-meta-chip is-rose">오답 다시 풀기</span>');
      meta.push(`<span class="cbt-meta-chip">${esc(originText(q))}</span>`);
    }
    if (q.field) meta.push(`<span class="cbt-meta-chip">${esc(q.field)}</span>`);
    const metaEl = $('#cbtQMeta');
    if (metaEl) metaEl.innerHTML = meta.join('');

    const qno = $('#cbtQNo');
    if (qno) qno.textContent = String(i + 1);
    const unitEl = $('#cbtQUnit');
    if (unitEl) unitEl.textContent = q.unit ? `단원 · ${q.unit}` : '';

    /* 문항 배지 */
    const badges = [];
    if (q.answerType === 'multiple') badges.push('<span class="cbt-qbadge is-rose">복수정답 문항</span>');
    if (q.answerType === 'none') badges.push('<span class="cbt-qbadge is-rose">정답 없음 문항</span>');
    if (q.img) badges.push('<span class="cbt-qbadge is-gold">원본 이미지 수록</span>');
    if (q.lawNote) badges.push('<span class="cbt-qbadge is-warn">⚠️ 개정 주의</span>');
    if (q.sol) badges.push('<span class="cbt-qbadge">📘 풀이 수록</span>');
    if (q.explanation) badges.push('<span class="cbt-qbadge">📘 해설 수록</span>');
    const badgesEl = $('#cbtQBadges');
    if (badgesEl) badgesEl.innerHTML = badges.join('');

    /* 체크(별표) 버튼 */
    const fb = $('#cbtFlagBtn');
    const isFlag = !!ex.flags[i];
    if (fb) {
      fb.setAttribute('aria-pressed', String(isFlag));
      fb.textContent = isFlag ? '⭐ 체크됨' : '☆ 체크';
    }

    /* 발문 · 이미지 */
    const stemEl = $('#cbtQStem');
    const imgWrap = $('#cbtQImgWrap');
    const imgEl = $('#cbtQImg');
    if (q.img) {
      if (stemEl) { stemEl.hidden = true; stemEl.textContent = ''; }
      if (imgWrap) imgWrap.hidden = false;
      if (imgEl) {
        const src = 'data/' + q.img;
        if (imgEl.getAttribute('src') !== src) imgEl.setAttribute('src', src);
        imgEl.alt = `${subjMeta.name || ''} ${q.year || ''} ${q.qNo}번 원본 문제 이미지 (수식·그림 포함)`;
      }
    } else {
      if (imgWrap) imgWrap.hidden = true;
      if (imgEl) imgEl.removeAttribute('src');
      if (stemEl) { stemEl.hidden = false; stemEl.textContent = q.stem || ''; }
    }

    /* 보기 */
    const at = q.answerType || 'single';
    const multi = at === 'multiple';
    const noneType = at === 'none';
    const chWrap = $('#cbtChoices');
    if (chWrap) {
      chWrap.className = 'cbt-choices' + (multi ? ' is-multi' : '');
      chWrap.setAttribute('role', multi ? 'group' : 'radiogroup');
      const sel = (ex.answers[i] || []);
      const items = q.choices.map((c, ci) => ({ ci, txt: c, none: false }));
      if (noneType) items.push({ ci: q.choices.length, txt: '정답 없음 (공식 최종정답표에 정답 없음으로 표기)', none: true });
      chWrap.innerHTML = items.map(it => {
        const on = sel.indexOf(it.ci) >= 0;
        const label = it.none ? '✕' : (CIRC[it.ci] || String(it.ci + 1));
        return `<button type="button" class="cbt-choice${on ? ' is-selected' : ''}${it.none ? ' is-none' : ''}" data-ci="${it.ci}" role="${multi ? 'checkbox' : 'radio'}" aria-checked="${on}">
          <span class="cbt-choice-num" aria-hidden="true">${label}</span>
          <span class="cbt-choice-txt">${esc(it.txt)}</span>
          <span class="cbt-choice-mark" aria-hidden="true">${on ? '✓' : ''}</span>
        </button>`;
      }).join('');
    }
    const mn = $('#cbtMultiNote');
    if (mn) {
      if (multi) {
        mn.hidden = false;
        mn.textContent = '복수정답 문항이에요 — 공식 최종정답표에 정답이 2개 이상 있어요. 정답인 보기를 모두 고르세요.';
      } else if (noneType) {
        mn.hidden = false;
        mn.textContent = '공식 최종정답표에 ‘정답 없음’으로 표기된 문항이에요. 해당하면 맨 아래 ‘정답 없음’을 선택하세요.';
      } else {
        mn.hidden = true;
        mn.textContent = '';
      }
    }
    const warnEl = $('#cbtQWarning');
    if (warnEl) {
      if (q.lawNote) { warnEl.hidden = false; warnEl.textContent = '⚠️ 개정 주의 · ' + q.lawNote; }
      else { warnEl.hidden = true; warnEl.textContent = ''; }
    }

    /* 이전 / 다음 */
    const prev = $('#cbtPrevBtn');
    const next = $('#cbtNextBtn');
    if (prev) prev.disabled = i <= 0;
    if (next) {
      next.disabled = i >= ex.n - 1;
      next.textContent = i >= ex.n - 1 ? '마지막 문제' : '다음 →';
    }
    const pos = $('#cbtQPos');
    if (pos) pos.textContent = `${i + 1} / ${ex.n}`;
  }

  function paintChoices() {
    const ex = S.exam;
    if (!ex) return;
    const sel = (ex.answers[ex.idx] || []);
    $$('#cbtChoices .cbt-choice').forEach(b => {
      const ci = Number(b.dataset.ci);
      const on = sel.indexOf(ci) >= 0;
      b.classList.toggle('is-selected', on);
      b.setAttribute('aria-checked', String(on));
      const mk = b.querySelector('.cbt-choice-mark');
      if (mk) mk.textContent = on ? '✓' : '';
    });
  }

  function selectChoice(ci) {
    const ex = S.exam;
    if (!ex || ex.finished || ex.paused) return;
    const i = ex.idx;
    const q = ex.questions[i];
    if (!q) return;
    const at = q.answerType || 'single';
    const total = q.choices.length + (at === 'none' ? 1 : 0);
    if (ci < 0 || ci >= total) return;
    let cur = (ex.answers[i] || []).slice();
    if (at === 'multiple') {
      const k = cur.indexOf(ci);
      if (k >= 0) cur.splice(k, 1); else cur.push(ci);
      cur.sort((a, b) => a - b);
    } else {
      cur = (cur.length === 1 && cur[0] === ci) ? [] : [ci];
    }
    if (cur.length) ex.answers[i] = cur;
    else delete ex.answers[i];
    paintChoices();
    updateOMR();
    saveActive();
  }

  function goTo(idx) {
    const ex = S.exam;
    if (!ex || ex.finished) return;
    if (idx < 0 || idx >= ex.n) return;
    ex.idx = idx;
    renderQuestion();
    updateOMR();
    saveActive();
    window.scrollTo(0, 0);
  }

  function toggleFlag() {
    const ex = S.exam;
    if (!ex || ex.finished) return;
    const i = ex.idx;
    if (ex.flags[i]) delete ex.flags[i];
    else ex.flags[i] = true;
    const fb = $('#cbtFlagBtn');
    const on = !!ex.flags[i];
    if (fb) { fb.setAttribute('aria-pressed', String(on)); fb.textContent = on ? '⭐ 체크됨' : '☆ 체크'; }
    updateOMR();
    saveActive();
  }

  /* ---------- 타이머 ---------- */
  function startTicker() {
    stopTicker();
    S.tickId = setInterval(tick, 250);
  }
  function stopTicker() {
    if (S.tickId) { clearInterval(S.tickId); S.tickId = null; }
  }
  function tick() {
    const ex = S.exam;
    if (!ex || ex.finished) return;
    if (ex.paused) return;
    const left = Math.max(0, ex.endsAt - Date.now());
    ex.remainingMs = left;
    renderTimer();
    if (left <= 0) finishExam('timeout');
  }
  function renderTimer() {
    const ex = S.exam;
    if (!ex) return;
    const left = ex.paused ? ex.remainingMs : Math.max(0, ex.endsAt - Date.now());
    const num = $('#cbtTimer');
    if (num) num.textContent = fmtClock(left);
    const wrap = $('#cbtTimerWrap');
    if (wrap) {
      wrap.classList.toggle('is-warn', left <= 300000 && left > 60000);
      wrap.classList.toggle('is-urgent', left <= 60000);
    }
    const pb = $('#cbtPauseBtn');
    if (pb) {
      pb.textContent = ex.paused ? '계속하기' : '일시정지';
      pb.setAttribute('aria-pressed', String(!!ex.paused));
    }
    if (!ex.paused && !ex.finished) document.title = `⏱ ${fmtClock(left)} · ${(S.manifest && S.manifest.subjects[ex.subject] ? S.manifest.subjects[ex.subject].name : '')} CBT`;
  }

  function pauseExam() {
    const ex = S.exam;
    if (!ex || ex.finished || ex.paused) return;
    ex.remainingMs = Math.max(0, ex.endsAt - Date.now());
    ex.paused = true;
    ex.pausedAt = Date.now();
    const pt = $('#pauseTime');
    if (pt) pt.textContent = fmtClock(ex.remainingMs);
    $('#pauseModal').hidden = false;
    renderTimer();
    saveActive();
  }
  function resumeExam() {
    const ex = S.exam;
    if (!ex || ex.finished || !ex.paused) return;
    const now = Date.now();
    ex.pausedAccum = (ex.pausedAccum || 0) + Math.max(0, now - (ex.pausedAt || now));
    ex.pausedAt = null;
    ex.paused = false;
    ex.endsAt = now + Math.max(0, ex.remainingMs || 0);
    $('#pauseModal').hidden = true;
    saveActive();
    tick();
  }
  function togglePause() {
    const ex = S.exam;
    if (!ex || ex.finished) return;
    if (ex.paused) resumeExam(); else pauseExam();
  }

  /* ---------- 진행 중 시험 복구 (sessionStorage) ---------- */
  function saveActive() {
    try {
      if (S.exam && !S.exam.finished) sessionStorage.setItem(ACTIVE_KEY, JSON.stringify(S.exam));
      else sessionStorage.removeItem(ACTIVE_KEY);
    } catch (e) { /* 무시 */ }
  }
  function tryRestore() {
    let raw = null;
    try { raw = sessionStorage.getItem(ACTIVE_KEY); } catch (e) { return false; }
    if (!raw) return false;
    try {
      const ex = JSON.parse(raw);
      if (!ex || ex.finished || !Array.isArray(ex.questions) || !ex.questions.length) {
        sessionStorage.removeItem(ACTIVE_KEY);
        return false;
      }
      if (!S.manifest.subjects[ex.subject]) { sessionStorage.removeItem(ACTIVE_KEY); return false; }
      ex.n = ex.questions.length;
      ex.idx = Number(ex.idx) || 0;
      if (ex.idx < 0 || ex.idx >= ex.n) ex.idx = 0;
      ex.answers = ex.answers && typeof ex.answers === 'object' ? ex.answers : {};
      ex.flags = ex.flags && typeof ex.flags === 'object' ? ex.flags : {};
      ex.durationSec = Number(ex.durationSec) || ex.n * 60;
      if (ex.paused) {
        ex.endsAt = Date.now() + Math.max(0, Number(ex.remainingMs) || 0);
        ex.paused = false;
        ex.pausedAt = null;
      }
      if (!ex.endsAt || !isFinite(ex.endsAt)) ex.endsAt = Date.now() + Math.max(0, Number(ex.remainingMs) || 0);
      S.exam = ex;
      S.result = null;
      showScreen('exam');
      $('#pauseModal').hidden = true;
      buildOMR();
      renderQuestion();
      updateExambar();
      renderTimer();
      startTicker();
      window.scrollTo(0, 0);
      toast('이어서 풀어요 — 이전에 풀던 시험이 남아 있었어요');
      return true;
    } catch (e) {
      try { sessionStorage.removeItem(ACTIVE_KEY); } catch (e2) { /* 무시 */ }
      return false;
    }
  }

  /* ---------- 제출 · 채점 ---------- */
  function requestSubmit() {
    const ex = S.exam;
    if (!ex || ex.finished) return;
    const answered = Object.keys(ex.answers).filter(k => (ex.answers[k] || []).length).length;
    const unanswered = ex.n - answered;
    const msg = unanswered > 0
      ? `아직 안 푼 문항이 ${unanswered}개 있어요.\n그래도 답안을 제출하고 채점할까요?`
      : '답안을 제출하고 채점할까요?';
    if (!window.confirm(msg)) return;
    $('#pauseModal').hidden = true;
    finishExam('manual');
  }

  function requestQuit() {
    const ex = S.exam;
    if (!ex || ex.finished) return;
    if (!window.confirm('시험을 그만둘까요?\n지금까지의 답안은 채점되지 않고 사라져요.')) return;
    stopTicker();
    S.exam = null;
    S.result = null;
    try { sessionStorage.removeItem(ACTIVE_KEY); } catch (e) { /* 무시 */ }
    $('#pauseModal').hidden = true;
    document.title = DEFAULT_TITLE;
    showScreen('setup');
    renderSetupSubjects();
    renderSetupModes();
    renderSetupDetail();
    window.scrollTo(0, 0);
  }

  function finishExam(reason) {
    const ex = S.exam;
    if (!ex || ex.finished) return;
    const now = Date.now();
    let pausedAccum = ex.pausedAccum || 0;
    if (ex.paused) pausedAccum += Math.max(0, now - (ex.pausedAt || now));
    if (reason === 'timeout') ex.remainingMs = 0;
    const usedSec = clamp(Math.round((now - ex.startedAt - pausedAccum) / 1000), 0, ex.durationSec);
    ex.finished = true;
    ex.paused = false;
    ex.submittedAt = now;
    ex.usedSec = usedSec;
    ex.timeout = reason === 'timeout';
    stopTicker();
    $('#pauseModal').hidden = true;

    const rows = ex.questions.map((q, i) => {
      const raw = ex.answers[i];
      const mine = (raw && raw.length) ? raw.slice().sort((a, b) => a - b) : null;
      const correct = isCorrectAnswer(q, mine);
      return { i, q, mine, correct, blank: !mine };
    });
    const correctN = rows.filter(r => r.correct).length;
    const blankN = rows.filter(r => r.blank).length;
    const wrongN = rows.length - correctN - blankN;
    const score = rows.length ? Math.round((correctN / rows.length) * 100) : 0;

    /* 오답 자동 저장 (gosi7.wrong.v1) */
    const store = readWrong();
    const nowTs = Date.now();
    let added = 0;
    let updated = 0;
    const removable = [];
    rows.forEach(r => {
      const key = r.q.subject + ':' + r.q.id;
      const k = store.items.findIndex(x => x && x.key === key);
      if (!r.correct) {
        const snap = makeWrongSnapshot(r.q, { lastMyAnswer: r.mine, lastWrongAt: nowTs, lastLabel: ex.label, lastMode: ex.mode });
        if (k >= 0) {
          const cur = store.items[k];
          store.items[k] = Object.assign({}, cur, snap, { wrongCount: (cur.wrongCount || 0) + 1, addedAt: cur.addedAt || nowTs });
          updated++;
        } else {
          store.items.push(Object.assign({ wrongCount: 1, addedAt: nowTs }, snap));
          added++;
        }
      } else if (k >= 0) {
        removable.push({ key, q: r.q, wrongCount: store.items[k].wrongCount || 1 });
      }
    });
    writeWrong(store);

    ex.rows = rows;
    ex.score = score;
    ex.correctN = correctN;
    ex.blankN = blankN;
    ex.wrongN = wrongN;
    ex.addedWrong = added;
    ex.updatedWrong = updated;
    ex.removable = removable;
    S.result = ex;
    try { sessionStorage.removeItem(ACTIVE_KEY); } catch (e) { /* 무시 */ }
    renderResult();
    showScreen('result');
    document.title = `채점 ${score}점 — ${S.manifest.subjects[ex.subject].name} CBT`;
    window.scrollTo(0, 0);
    toast(reason === 'timeout' ? '⏰ 시간이 종료되어 자동 제출했어요' : `채점 완료 — ${score}점`);
  }

  /* ============================================================
     채점 결과 화면
     ============================================================ */
  function renderResult() {
    const ex = S.result;
    if (!ex) return;
    const subj = S.manifest.subjects[ex.subject];
    const score = ex.score;
    const fail = score < CUTOFF;
    const tag = $('#resTag');
    if (tag) tag.textContent = ex.timeout ? '⏰ 시간 종료 — 자동 제출' : '✅ 채점 완료';
    const title = $('#resTitle');
    if (title) title.textContent = `${subj ? subj.name : ''} · ${ex.label}`;
    const meta = $('#resMeta');
    if (meta) meta.textContent = `${ex.sublabel || ex.n + '문항'} · 제한시간 ${Math.round(ex.durationSec / 60)}분`;
    const sc = $('#resScore');
    if (sc) sc.textContent = String(score);
    const cnt = $('#resCounts');
    if (cnt) cnt.innerHTML = `${ex.correctN} / ${ex.n} 정답<br>${ex.wrongN} 오답${ex.blankN ? ` · ${ex.blankN} 미응답` : ''}`;
    const fill = $('#resBarFill');
    if (fill) {
      fill.style.width = `${score}%`;
      if (fill.parentElement) fill.parentElement.classList.toggle('is-fail', fail);
    }
    const badges = [
      `<span class="cbt-res-badge ${fail ? 'is-fail' : 'is-ok'}">${fail ? '⚠️ 과락 기준(40%) 미만' : '✅ 과락 기준(40%) 통과'}</span>`,
      `<span class="cbt-res-badge">⏱ 소요 시간 ${fmtUsed(ex.usedSec)}</span>`,
      `<span class="cbt-res-badge">⏳ 제한시간 ${Math.round(ex.durationSec / 60)}분</span>`
    ];
    const savedN = (ex.addedWrong || 0) + (ex.updatedWrong || 0);
    if (savedN > 0) badges.push(`<span class="cbt-res-badge">❌ 오답 ${savedN}문항 자동 저장</span>`);
    if (ex.removable && ex.removable.length) badges.push(`<span class="cbt-res-badge">✅ 맞힌 오답 ${ex.removable.length}문항 제거 가능</span>`);
    const bEl = $('#resBadges');
    if (bEl) bEl.innerHTML = badges.join('');
    const rn = $('#resNote');
    if (rn) rn.textContent = '공무원 7급·국회 8급 2차는 과목별 40% 미만이면 과락이에요. 이 결과는 단일 과목 응시 기준이에요 · 모든 기록은 이 브라우저에만 저장돼요.';

    renderResultSaveBox();
    renderResultTable();
    renderResultReview();
    renderResultActions();
    /* 내 점수 실력 검증 — 공식 합격선·득점 구간 분포 비교 (exam-stats.js) */
    if (window.Gosi7ExamStats) {
      window.Gosi7ExamStats.renderResult($('#resStatsBox'), {
        subject: ex.subject, mode: ex.mode, sessionKey: ex.sessionKey,
        score: ex.score, correctN: ex.correctN, n: ex.n, label: ex.label
      });
    }
  }

  function renderResultSaveBox() {
    const ex = S.result;
    const box = $('#resSaveBox');
    if (!ex || !box) return;
    const total = (S.wrong && Array.isArray(S.wrong.items)) ? S.wrong.items.length : 0;
    const savedN = (ex.addedWrong || 0) + (ex.updatedWrong || 0);
    let html = '';
    if (savedN > 0) {
      html += `<div class="cbt-save-card is-wrong">
        <div class="cbt-save-head"><strong>❌ 오답 ${savedN}문항을 오답정리(gosi7.wrong.v1)에 자동 저장했어요</strong><span class="cbt-save-total">오답정리 전체 ${total}문항</span></div>
        <p class="cbt-save-sub">틀린 문제는 회차·단원·내 답과 함께 자동으로 쌓여요. ‘오답만 다시 풀기’나 홈의 오답정리 탭에서 다시 볼 수 있어요.</p>
      </div>`;
    } else {
      html += `<div class="cbt-save-card is-ok">
        <div class="cbt-save-head"><strong>🎉 전부 맞혔어요 — 새로 저장할 오답이 없어요</strong><span class="cbt-save-total">오답정리 전체 ${total}문항</span></div>
      </div>`;
    }
    const rem = ex.removable || [];
    if (rem.length) {
      html += `<div class="cbt-save-card" style="margin-top:8px">
        <div class="cbt-save-head"><strong>✅ 이번에 맞힌 오답 ${rem.length}문항 — 오답정리에서 제거할까요?</strong></div>
        <div class="cbt-removable-list">${rem.map(r => `<div class="cbt-removable-item">
          <span class="cbt-removable-txt"><b>${esc(originText(r.q))}</b>${esc(shortStem(r.q.stem, 44))}</span>
          <button type="button" class="cbt-mini-btn" data-remove-key="${esc(r.key)}">제거</button>
        </div>`).join('')}</div>
        <div class="cbt-save-actions">
          <button type="button" class="cbt-btn cbt-btn-ghost cbt-btn-sm" id="resRemoveAll">맞힌 오답 모두 제거 (${rem.length})</button>
          <a class="cbt-btn cbt-btn-ghost cbt-btn-sm" href="./#notes">오답정리에서 보기 →</a>
        </div>
      </div>`;
    } else {
      html += `<div class="cbt-save-actions"><a class="cbt-btn cbt-btn-ghost cbt-btn-sm" href="./#notes">오답정리에서 보기 →</a></div>`;
    }
    box.innerHTML = html;
  }

  function removeWrongKeys(keys) {
    const store = readWrong();
    const set = new Set(keys);
    const before = store.items.length;
    store.items = store.items.filter(x => !(x && set.has(x.key)));
    writeWrong(store);
    return before - store.items.length;
  }

  function onSaveBoxClick(e) {
    const ex = S.result;
    if (!ex) return;
    const one = e.target.closest('[data-remove-key]');
    if (one) {
      const key = one.getAttribute('data-remove-key');
      const n = removeWrongKeys([key]);
      ex.removable = (ex.removable || []).filter(r => r.key !== key);
      renderResultSaveBox();
      renderResultActions();
      toast(n ? '오답정리에서 제거했어요 ✅' : '이미 제거된 문항이에요');
      return;
    }
    if (e.target.closest('#resRemoveAll')) {
      const keys = (ex.removable || []).map(r => r.key);
      if (!keys.length) return;
      const n = removeWrongKeys(keys);
      ex.removable = [];
      renderResultSaveBox();
      renderResultActions();
      toast(`맞힌 오답 ${n}문항을 오답정리에서 제거했어요 ✅`);
    }
  }

  function renderResultTable() {
    const ex = S.result;
    const body = $('#resTableBody');
    if (!ex || !body) return;
    body.innerHTML = ex.rows.map(r => {
      const cls = r.correct ? 'is-ok' : (r.blank ? 'is-bl' : 'is-ng');
      const resTxt = r.correct ? '✅ 정답' : (r.blank ? '⬜ 미응답' : '❌ 오답');
      const mineCell = r.blank
        ? '<span class="cbt-blank-dash">—</span>'
        : `<span class="cbt-ans-mine">${esc(answerLabel(r.q, r.mine))}</span>`;
      return `<tr class="${r.correct ? 'is-correct' : (r.blank ? 'is-blank' : 'is-wrong')}">
        <td>${r.i + 1}</td>
        <td>${esc(correctLabel(r.q))}</td>
        <td>${mineCell}</td>
        <td><span class="cbt-res-res ${cls}">${resTxt}</span></td>
      </tr>`;
    }).join('');
  }

  function renderResultReview() {
    const ex = S.result;
    const wrap = $('#resReviewList');
    if (!ex || !wrap) return;
    wrap.innerHTML = ex.rows.map(r => {
      const q = r.q;
      const cIdx = correctIndices(q);
      const mIdx = r.mine || [];
      const at = q.answerType || 'single';
      const badges = [];
      if (at === 'multiple') badges.push('<span class="cbt-rv-badge is-rose">복수정답</span>');
      if (at === 'none') badges.push('<span class="cbt-rv-badge is-rose">정답 없음</span>');
      if (q.lawNote) badges.push('<span class="cbt-rv-badge is-warn">⚠️ 개정 주의</span>');
      if (q.explanation) badges.push('<span class="cbt-rv-badge is-gold">📘 해설</span>');
      if (q.sol) badges.push('<span class="cbt-rv-badge is-gold">📘 풀이</span>');
      if (q.img) badges.push('<span class="cbt-rv-badge">🖼 이미지</span>');
      const resCls = r.correct ? 'is-ok' : (r.blank ? 'is-bl' : 'is-ng');
      const resIco = r.correct ? '✅' : (r.blank ? '⬜' : '❌');

      const choicesHtml = q.choices.map((c, ci) => {
        const isAns = cIdx.indexOf(ci) >= 0;
        const isMine = mIdx.indexOf(ci) >= 0;
        const tags = (isAns ? '<span class="cbt-rv-choice-tag is-ans">정답</span>' : '') + (isMine ? '<span class="cbt-rv-choice-tag is-mine">내 답</span>' : '');
        return `<div class="cbt-rv-choice${isAns ? ' is-correct' : ''}${isMine ? ' is-mine' : ''}">
          <span class="cbt-rv-choice-num">${CIRC[ci] || (ci + 1)}</span>
          <span class="cbt-rv-choice-txt">${esc(c)}</span>
          <span class="cbt-rv-choice-tags">${tags}</span>
        </div>`;
      }).join('');

      const notes = [];
      if (q.answerNote) notes.push(`<div class="cbt-rv-note is-ans"><strong>📌 정답 비고 (공식 최종정답표)</strong>${esc(q.answerNote)}</div>`);
      if (q.lawNote) notes.push(`<div class="cbt-rv-note is-law"><strong>⚠️ 개정 주의</strong>${esc(q.lawNote)}</div>`);
      if (q.sol && q.sol.length) notes.push(`<div class="cbt-rv-note is-sol"><strong>📘 풀이</strong><ol>${q.sol.map(s => `<li>${esc(s)}</li>`).join('')}</ol></div>`);
      if (q.explanation) notes.push(`<div class="cbt-rv-note is-ex"><strong>📘 해설</strong>${esc(q.explanation)}</div>`);
      if (q.statute) notes.push(`<p class="cbt-rv-src">근거: ${esc(q.statute)}</p>`);
      const srcText = q.source === 'mock' ? (S.manifest.mock.source || '') : ((S.manifest.subjects[q.subject] || {}).source || '');
      notes.push(`<p class="cbt-rv-src">출처: ${esc(srcText)}</p>`);

      return `<details class="cbt-review-item" data-qidx="${r.i}" data-qid="${esc(q.id || '')}">
        <summary>
          <span class="cbt-rv-no">${r.i + 1}</span>
          <span class="cbt-rv-res ${resCls}" aria-label="${r.correct ? '정답' : (r.blank ? '미응답' : '오답')}">${resIco}</span>
          <span class="cbt-rv-badges">${badges.join('')}</span>
          <span class="cbt-rv-prev">${esc(shortStem(q.stem, 46))}</span>
          <span class="cbt-rv-arrow" aria-hidden="true">▼</span>
        </summary>
        <div class="cbt-review-body">
          <div class="cbt-rv-meta">
            <span class="cbt-meta-chip is-emerald">${esc((S.manifest.subjects[q.subject] || {}).name || '')}</span>
            <span class="cbt-meta-chip is-gold">${esc(originText(q))}</span>
            ${q.unit ? `<span class="cbt-meta-chip">단원 · ${esc(q.unit)}</span>` : ''}
            ${q.difficulty ? `<span class="cbt-meta-chip">난이도 ${esc(q.difficulty)}</span>` : ''}
          </div>
          ${q.img
            ? `<div class="cbt-rv-img"><img src="data/${esc(q.img)}" alt="원본 문제 이미지" loading="lazy" decoding="async"></div>`
            : `<p class="cbt-rv-stem">${esc(q.stem)}</p>`}
          <div class="cbt-rv-choices">${choicesHtml}</div>
          <p class="cbt-rv-ansline">정답 <b>${esc(correctLabel(q))}</b> · 내 답 <b>${esc(r.blank ? '미응답' : answerLabel(q, r.mine))}</b> · ${r.correct ? '<b class="is-ok">✅ 정답</b>' : '<b class="is-ng">❌ 오답</b>'}</p>
          ${notes.join('')}
        </div>
      </details>`;
    }).join('');
  }

  function renderResultActions() {
    const ex = S.result;
    if (!ex) return;
    const rw = $('#resRetryWrong');
    if (rw) {
      const n = wrongItemsFor(ex.subject).length;
      rw.textContent = `❌ 틀린 문제만 다시 풀기 (${n})`;
      rw.disabled = n === 0;
    }
    const rs = $('#resRetrySame');
    if (rs) {
      if (ex.mode === 'session') rs.textContent = '🔄 같은 회차 다시 풀기';
      else if (ex.mode === 'random' && ex.randomType === 'mock') rs.textContent = '🔄 같은 회차 다시 풀기';
      else if (ex.mode === 'random') rs.textContent = '🔄 새 랜덤 문제로 다시 풀기';
      else rs.textContent = '🔄 오답 다시 풀기';
    }
  }

  async function onRetryWrong() {
    const ex = S.result;
    if (!ex) return;
    const items = wrongItemsFor(ex.subject).slice().sort((a, b) => (b.lastWrongAt || 0) - (a.lastWrongAt || 0));
    if (!items.length) { toast('오답정리가 비어 있어요'); return; }
    const qs = items.map(normalizeWrongItem);
    createExam({
      subject: ex.subject, mode: 'wrong',
      label: `오답 다시 풀기 ${qs.length}문항`, sublabel: `오답 ${qs.length}문항 · 1문항당 1.2분`,
      questions: qs, durationSec: Math.max(5, Math.ceil(qs.length * 1.2)) * 60
    });
  }

  async function onRetrySame() {
    const ex = S.result;
    if (!ex) return;
    try {
      if (ex.mode === 'session') {
        const s = getSessions(ex.subject).find(x => x.key === ex.sessionKey);
        if (!s) throw new Error('session');
        createExam({
          subject: ex.subject, mode: 'session', sessionKey: s.key,
          label: ex.label, sublabel: `${s.count}문항 · 1문항당 1분`,
          questions: s.bank.slice(), durationSec: s.count * 60
        });
      } else if (ex.mode === 'random' && ex.randomType === 'mock') {
        const mock = await getMock();
        const r = mock.rounds.find(x => x.round === ex.mockRound);
        if (!r) throw new Error('round');
        createExam({
          subject: 'adminlaw', mode: 'random', randomType: 'mock', mockRound: r.round,
          label: `실전 모의고사 ${r.round}회`, sublabel: `${r.count}문항 · 자체 제작 모의고사`,
          questions: r.questions.slice(), durationSec: r.count * 60
        });
      } else if (ex.mode === 'random') {
        const bank = await getBank(ex.subject);
        const n = ex.randomCount || 20;
        const qs = shuffle(bank.slice()).slice(0, n);
        const min = Math.ceil(n * 1.2);
        createExam({
          subject: ex.subject, mode: 'random', randomType: 'rand', randomCount: n,
          label: `랜덤 실전 ${n}문항`, sublabel: `${qs.length}문항 · 제한시간 ${min}분`,
          questions: qs, durationSec: min * 60
        });
      } else if (ex.mode === 'wrong') {
        await onRetryWrong();
      }
    } catch (e) {
      toast('다시 시작하지 못했어요. 잠시 후 다시 시도해 주세요');
    }
  }

  function onBackSetup() {
    S.exam = null;
    S.result = null;
    document.title = DEFAULT_TITLE;
    showScreen('setup');
    renderSetupSubjects();
    renderSetupModes();
    renderSetupDetail();
    window.scrollTo(0, 0);
  }

  /* ---------- URL 파라미터 ---------- */
  function applyUrlParams() {
    const p = new URLSearchParams(location.search);
    const subj = p.get('subject');
    const mode = p.get('mode');
    if (subj && S.manifest.subjects[subj]) S.sel.subject = subj;
    const exam = p.get('exam');
    if (exam) S.sel.examFilter = exam;
    if (mode === 'mock') {
      S.sel.subject = 'adminlaw';
      S.sel.mode = 'random';
      S.sel.randomType = 'mock';
      S.sel.mockRound = 1;
    } else if (mode === 'session') {
      S.sel.mode = 'session';
    } else if (mode === 'random') {
      S.sel.mode = 'random';
      S.sel.randomType = 'rand';
      S.sel.randomCount = 20;
    } else if (mode === 'wrong') {
      S.sel.mode = 'wrong';
    }
    const round = parseInt(p.get('round') || '', 10);
    if (isFinite(round) && round >= 1) {
      if (!S.sel.subject) S.sel.subject = 'adminlaw';
      S.sel.mode = 'random';
      S.sel.randomType = 'mock';
      S.sel.mockRound = round;
    }
    if (S.sel.mode === 'wrong' && S.sel.subject && wrongItemsFor(S.sel.subject).length === 0) {
      /* 오답 0이면 모드는 선택 상태로 두되 시작 불가 안내 */
    }
  }

  /* ---------- 이벤트 ---------- */
  function bindEvents() {
    const tt = $('#themeToggle');
    if (tt) tt.addEventListener('click', toggleTheme);

    const sw = $('#setupSubjects');
    if (sw) sw.addEventListener('click', e => {
      const b = e.target.closest('.cbt-subj-card[data-subject]');
      if (b) selectSubject(b.getAttribute('data-subject'));
    });
    const mw = $('#setupModes');
    if (mw) mw.addEventListener('click', e => {
      const b = e.target.closest('.cbt-mode-card[data-mode]');
      if (b && !b.disabled) selectMode(b.getAttribute('data-mode'));
    });
    const dw = $('#setupDetail');
    if (dw) dw.addEventListener('click', e => {
      if (e.target.closest('[data-detail-retry]')) { renderSetupDetail(); return; }
      const f = e.target.closest('[data-exam-filter]');
      if (f) {
        S.sel.examFilter = f.getAttribute('data-exam-filter') || 'all';
        renderSessionDetail(dw);
        updateStartBar();
        return;
      }
      const s = e.target.closest('[data-skey]');
      if (s) {
        S.sel.sessionKey = s.getAttribute('data-skey');
        renderSessionDetail(dw);
        updateStartBar();
        return;
      }
      const mr = e.target.closest('[data-mock-round]');
      if (mr) {
        S.sel.randomType = 'mock';
        S.sel.mockRound = Number(mr.getAttribute('data-mock-round'));
        S.sel.randomCount = null;
        renderRandomDetail(dw);
        updateStartBar();
        return;
      }
      const rc = e.target.closest('[data-random-count]');
      if (rc) {
        S.sel.randomType = 'rand';
        S.sel.randomCount = Number(rc.getAttribute('data-random-count'));
        S.sel.mockRound = null;
        renderRandomDetail(dw);
        updateStartBar();
        return;
      }
    });
    const sb = $('#cbtStartBtn');
    if (sb) sb.addEventListener('click', onStartClick);
    const retry = $('#setupRetryBtn');
    if (retry) retry.addEventListener('click', async () => {
      const steps = $('#setupSteps');
      const bar = $('#setupStartBar');
      if (steps) steps.hidden = false;
      if (bar) bar.hidden = false;
      await loadManifestAndRender();
    });

    /* 시험 화면 */
    const og = $('#cbtOmrGrid');
    if (og) og.addEventListener('click', e => {
      const b = e.target.closest('.cbt-omr-btn');
      if (b) goTo(Number(b.getAttribute('data-idx')));
    });
    const ch = $('#cbtChoices');
    if (ch) ch.addEventListener('click', e => {
      const b = e.target.closest('.cbt-choice');
      if (b) selectChoice(Number(b.getAttribute('data-ci')));
    });
    const prev = $('#cbtPrevBtn');
    if (prev) prev.addEventListener('click', () => { if (S.exam) goTo(S.exam.idx - 1); });
    const next = $('#cbtNextBtn');
    if (next) next.addEventListener('click', () => { if (S.exam) goTo(S.exam.idx + 1); });
    const fb = $('#cbtFlagBtn');
    if (fb) fb.addEventListener('click', toggleFlag);
    const sub1 = $('#cbtSubmitBtn');
    if (sub1) sub1.addEventListener('click', requestSubmit);
    const sub2 = $('#cbtSubmitBtn2');
    if (sub2) sub2.addEventListener('click', requestSubmit);
    const quit = $('#cbtQuitBtn');
    if (quit) quit.addEventListener('click', requestQuit);
    const pause = $('#cbtPauseBtn');
    if (pause) pause.addEventListener('click', togglePause);
    const omrToggle = $('#cbtOmrToggle');
    if (omrToggle) omrToggle.addEventListener('click', () => {
      const omr = $('#cbtOmr');
      if (!omr) return;
      const collapsed = omr.classList.toggle('is-collapsed');
      omrToggle.textContent = collapsed ? '펼치기' : '접기';
      omrToggle.setAttribute('aria-expanded', String(!collapsed));
    });

    /* 일시정지 모달 */
    const pr = $('#pauseResumeBtn');
    if (pr) pr.addEventListener('click', resumeExam);
    const ps = $('#pauseSubmitBtn');
    if (ps) ps.addEventListener('click', requestSubmit);
    const pq = $('#pauseQuitBtn');
    if (pq) pq.addEventListener('click', requestQuit);

    /* 결과 화면 */
    const sbx = $('#resSaveBox');
    if (sbx) sbx.addEventListener('click', onSaveBoxClick);
    const rw = $('#resRetryWrong');
    if (rw) rw.addEventListener('click', onRetryWrong);
    const rs = $('#resRetrySame');
    if (rs) rs.addEventListener('click', onRetrySame);
    const bs = $('#resBackSetup');
    if (bs) bs.addEventListener('click', onBackSetup);

    /* 키보드 */
    document.addEventListener('keydown', e => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const ex = S.exam;
      if (!ex || ex.finished || S.result) return;
      if (!$('#screenExam').classList.contains('is-active')) return;
      if (!$('#pauseModal').hidden) return;
      const tag = (document.activeElement && document.activeElement.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      if (/^[1-6]$/.test(e.key)) {
        const ci = parseInt(e.key, 10) - 1;
        const q = ex.questions[ex.idx];
        const max = q.choices.length + (q.answerType === 'none' ? 1 : 0);
        if (ci < max) { e.preventDefault(); selectChoice(ci); }
      } else if (e.key === 'ArrowLeft') { e.preventDefault(); goTo(ex.idx - 1); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); goTo(ex.idx + 1); }
      else if (e.key === 'f' || e.key === 'F') { e.preventDefault(); toggleFlag(); }
    });

    /* 다른 탭에서 오답정리가 바뀌면 동기화 */
    window.addEventListener('storage', e => {
      if (e.key === WRONG_KEY) {
        S.wrong = readWrong();
        if (!$('#screenSetup').hidden) { renderSetupSubjects(); renderSetupModes(); }
      }
    });
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) {
        S.wrong = readWrong();
        if (S.exam && !S.exam.finished) tick();
      }
    });
    window.addEventListener('pagehide', saveActive);
  }

  /* ---------- 부팅 ---------- */
  async function loadManifestAndRender() {
    const errBox = $('#setupError');
    const steps = $('#setupSteps');
    const bar = $('#setupStartBar');
    if (errBox) errBox.hidden = true;
    try {
      const data = await fetchJSON(MANIFEST_URL);
      S.manifest = data;
      if (!S.urlApplied) { applyUrlParams(); S.urlApplied = true; }
      const src = $('#setupSource');
      if (src) src.textContent = `공식 기출 ${fmtNum(S.manifest.totalQuestions)}문항 (행정법 ${fmtNum(S.manifest.subjects.adminlaw.count)} · 경제학 ${fmtNum(S.manifest.subjects.econ.count)} · 행정학 ${fmtNum(S.manifest.subjects.adminsci.count)} · 헌법 ${fmtNum(S.manifest.subjects.const.count)}) · 100% 무료 · 기기(브라우저)에만 저장`;
      if (steps) steps.hidden = false;
      if (bar) bar.hidden = false;
      renderSetupSubjects();
      renderSetupModes();
      renderSetupDetail();
    } catch (e) {
      if (errBox) errBox.hidden = false;
      const msg = $('#setupErrorMsg');
      if (msg) msg.textContent = `문항 목록을 불러오지 못했어요 (${e && e.message ? e.message : 'network'}). 인터넷 연결을 확인한 뒤 다시 시도해 주세요.`;
      if (steps) steps.hidden = true;
      if (bar) bar.hidden = true;
    }
  }

  /* ============================================================
     🎧 음성 해설 바로 듣기 (공용 모듈 voice-explain.js · 완전 무료)
     ============================================================ */
  function mountVoiceExplain() {
    if (!window.VoiceExplain) return;
    window.VoiceExplain.mount({
      groups: [
        { key: 'review', container: '#resReviewList', item: '.cbt-review-item', barLabel: '▶ 결과 해설 전체 연속 듣기' }
      ],
      text: {
        stem: '.cbt-rv-stem',
        answer: '.cbt-rv-ansline',
        explain: '.cbt-rv-note.is-ex, .cbt-rv-note.is-ans, .cbt-rv-note.is-law, .cbt-rv-note.is-sol'
      }
    });
  }

  async function boot() {
    mountVoiceExplain();
    initTheme();
    S.wrong = readWrong();
    bindEvents();
    await loadManifestAndRender();
    if (S.manifest && tryRestore()) return;
    showScreen('setup');
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
