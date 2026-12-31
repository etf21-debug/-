/* ============================================================
   손해평가사 1차 온라인 CBT 시험장 (/sonhae/cbt.html) — cbt.js
   · 트랙 선택 — 공식 기출 12회 900문항 (Q-Net) · 실전 모의고사 20회 1,500문항 · 오답만 다시 풀기
   · 75문항 · 90분 카운트다운 · 일시정지 · OMR 75문항(3과목) · 자동 채점
   · 공식 합격 판정 — 매 과목 40점(10문항) 이상 + 전 과목 평균 60점(45문항) 이상, 40점 미만은 과락
   · 오답 자동 누적 localStorage sonhae.cbt.wrong.v1 · 과목 필터(전체/상법/농해법/농학) · 기본서 p.XX
   ============================================================ */
(() => {
  'use strict';

  const MANIFEST_URL = 'data/cbt-index.json';
  const WRONG_KEY = 'sonhae.cbt.wrong.v1';
  const ACTIVE_KEY = 'sonhae.cbt.active.v1';
  const DATA_VER = '20261226a';
  const CIRC = ['①', '②', '③', '④', '⑤', '⑥'];
  const SUBJ_ORDER = ['sangbeop', 'nongbeop', 'nonghak'];
  const SUBJ_SHORT = { sangbeop: '상법', nongbeop: '농해법', nonghak: '농학' };
  const SUBJ_SHORT_ICON = { sangbeop: '⚖️ 상법', nongbeop: '🌾 농해법', nonghak: '🌱 농학' };
  const CUTOFF = 40;
  const AVG_CUT = 60;
  const MIN_PER_Q = 1.2; /* 90분 ÷ 75문항 */
  const DEFAULT_TITLE = '손해평가사 1차 온라인 CBT 시험장 — 공식 기출 900 · 실전 모의고사 1,500 · 90분 · 과락 판정 | 기출 PASS 손해평가사';
  const SCREEN_ID = { setup: '#screenSetup', exam: '#screenExam', result: '#screenResult', notes: '#screenNotes' };

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const pad2 = n => String(n).padStart(2, '0');
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmtNum = n => Number(n || 0).toLocaleString('ko-KR');
  const starsStr = n => n ? '★'.repeat(clamp(n, 1, 5)) + '☆'.repeat(5 - clamp(n, 1, 5)) : '';

  const S = {
    manifest: null,
    urlApplied: false,
    autoStart: false,
    autoRound: null,
    sel: { track: null, round: null },
    noteFilter: 'all',
    tracks: {},
    loading: {},
    detailToken: 0,
    wrong: { v: 1, items: [], updatedAt: 0 },
    exam: null,
    result: null,
    tickId: null,
    screen: 'setup',
    confirmFn: null
  };

  /* ---------- 공통 ---------- */
  let toastTimer = null;
  function toast(msg, ms = 2600) {
    const el = $('#toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('is-show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('is-show'), ms);
  }

  /* ============================================================
     문항 정규화 — 두 트랙을 같은 모양(q)으로
     ============================================================ */
  function normMock(q) {
    const rd = Number(q.rd) || 0;
    return {
      key: 'mock:' + q.i, track: 'mock', id: q.i, subject: q.sc, round: rd, no: Number(q.n) || 0,
      year: null, title: `실전 모의고사 제${rd}회`,
      unit: q.u || '', topic: q.t || '', diff: q.d || '', stars: Number(q.fs) || 0,
      stem: q.s || '', choices: Array.isArray(q.c) ? q.c.slice() : [],
      answers: [Number(q.a)], multi: false,
      passage: '', explanation: q.ex || '',
      optionNotes: Array.isArray(q.on) ? q.on.slice() : [],
      lawRef: q.lr || '', pageRef: q.pr || '', figure: false
    };
  }
  function normGichul(q) {
    const rd = Number(q.rd) || 0;
    const ans = (Array.isArray(q.a) ? q.a : [q.a]).map(Number).filter(n => n >= 1 && n <= 4);
    return {
      key: 'gichul:' + q.i, track: 'gichul', id: q.i, subject: q.sc, round: rd, no: Number(q.n) || 0,
      year: q.y || null, title: `공식 기출 제${rd}회(${q.y})`,
      unit: '', topic: '', diff: '', stars: 0,
      stem: q.s || '', choices: Array.isArray(q.c) ? q.c.slice() : [],
      answers: ans, multi: (q.at === 'multiple' || ans.length > 1),
      passage: q.p || '', explanation: q.ex || '', optionNotes: [],
      lawRef: q.lr || '', pageRef: q.pr || '', figure: !!q.fg
    };
  }

  function subjMeta(sc) {
    if (!S.manifest) return { id: sc, name: sc, short: SUBJ_SHORT[sc] || sc, icon: '', from: 0, to: 0 };
    return S.manifest.subjects.find(x => x.id === sc) || { id: sc, name: sc, short: SUBJ_SHORT[sc] || sc, icon: '' };
  }
  function subjName(sc) { return subjMeta(sc).name || sc; }
  function subjectNo(sc) { const i = SUBJ_ORDER.indexOf(sc); return i >= 0 ? `제${i + 1}과목` : ''; }
  function originText(q) {
    if (q.track === 'mock') return `실전 모의고사 제${q.round}회 · 문 ${q.no}`;
    return `공식 기출 제${q.round}회(${q.year || ''}) · 문 ${q.no}`;
  }

  /* ---------- 정답 판정 ---------- */
  function isCorrect(q, mine) {
    if (!mine || !mine.length) return false;
    const pick = mine[0] + 1;
    return (q.answers || []).indexOf(pick) >= 0;
  }
  function correctLabel(q) {
    return (q.answers || []).map(n => CIRC[n - 1] || String(n)).join('');
  }
  function answerLabel(mine) {
    if (!mine || !mine.length) return '미응답';
    return mine.slice().sort((a, b) => a - b).map(i => CIRC[i] || String(i + 1)).join('');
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
  function fmtScore(v) {
    const n = Math.round(v * 10) / 10;
    return Number.isInteger(n) ? String(n) : n.toFixed(1);
  }
  function fmtDate(ts) {
    try {
      const d = new Date(ts);
      return `${d.getMonth() + 1}/${d.getDate()} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
    } catch (e) { return ''; }
  }
  function pageText(q) {
    if (!q.pageRef) return '';
    return q.track === 'mock' ? `📘 기본서 ${q.pageRef}` : `📘 기본서 참고 ${q.pageRef}`;
  }
  function tbRef(q) {
    try { const id = q && (q.id || q.i); return (window.TBRef && id) ? window.TBRef.btn(id) : ''; } catch (e) { return ''; }
  }
  function sourceText(q) {
    if (q.track === 'mock') return '100% 자체 제작 — 손해평가사 1차 실전 모의고사 20회(2026-12-26) · 공개 법령·일반 이론 기반';
    return `한국산업인력공단(Q-Net) 손해평가사 제${q.round}회(${q.year || ''}) 1차 공개 기출문제·최종정답 (공공누리 제1유형 출처표시)`;
  }

  /* ============================================================
     오답 저장소 — localStorage sonhae.cbt.wrong.v1
     ============================================================ */
  function readWrong() {
    try {
      const raw = localStorage.getItem(WRONG_KEY);
      if (!raw) return { v: 1, items: [], updatedAt: 0 };
      const o = JSON.parse(raw);
      if (o && Array.isArray(o.items)) {
        o.v = 1;
        o.items = o.items.filter(x => x && typeof x === 'object' && x.key && x.subject && Array.isArray(x.choices) && Array.isArray(x.answers));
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
  function wrongList(filter) {
    const items = (S.wrong && Array.isArray(S.wrong.items) ? S.wrong.items : []).slice();
    const out = filter && filter !== 'all' ? items.filter(x => x.subject === filter) : items;
    return out.sort((a, b) => (b.lastWrongAt || 0) - (a.lastWrongAt || 0));
  }
  function wrongCounts() {
    const c = { all: 0, sangbeop: 0, nongbeop: 0, nonghak: 0 };
    (S.wrong && Array.isArray(S.wrong.items) ? S.wrong.items : []).forEach(x => {
      if (!x || !x.subject) return;
      c.all++;
      if (c[x.subject] != null) c[x.subject]++;
    });
    return c;
  }
  function makeSnapshot(q, extra) {
    return {
      key: q.key, track: q.track, id: q.id, subject: q.subject, round: q.round, no: q.no,
      year: q.year || null, title: q.title || '',
      unit: q.unit || '', topic: q.topic || '', diff: q.diff || '', stars: q.stars || 0,
      stem: q.stem || '', choices: (q.choices || []).slice(),
      answers: (q.answers || []).slice(), multi: !!q.multi,
      passage: q.passage || '', explanation: q.explanation || '',
      optionNotes: (q.optionNotes || []).slice(),
      lawRef: q.lawRef || '', pageRef: q.pageRef || '', figure: !!q.figure,
      lastMyAnswer: extra.lastMyAnswer || null,
      lastWrongAt: extra.lastWrongAt || Date.now(),
      lastLabel: extra.lastLabel || ''
    };
  }
  function sortWrongForExam(items) {
    return items.slice().sort((a, b) =>
      (SUBJ_ORDER.indexOf(a.subject) - SUBJ_ORDER.indexOf(b.subject)) ||
      (String(a.track).localeCompare(String(b.track))) ||
      ((a.round || 0) - (b.round || 0)) || ((a.no || 0) - (b.no || 0)));
  }

  /* ============================================================
     데이터 로드
     ============================================================ */
  async function fetchJSON(url) {
    const res = await fetch(url + (url.indexOf('?') >= 0 ? '&' : '?') + 'v=' + DATA_VER);
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return res.json();
  }
  function getTrack(tid) {
    if (S.tracks[tid]) return Promise.resolve(S.tracks[tid]);
    if (S.loading[tid]) return S.loading[tid];
    const meta = S.manifest && S.manifest.tracks ? S.manifest.tracks[tid] : null;
    if (!meta) return Promise.reject(new Error('unknown track'));
    S.loading[tid] = fetchJSON(meta.file).then(data => {
      const rounds = (data.rounds || []).map(r => ({
        rd: r.rd, y: r.y || null, title: r.title || '', count: (r.qs || []).length,
        qs: (r.qs || []).map(q => (tid === 'mock' ? normMock(q) : normGichul(q)))
      }));
      const t = { id: tid, rounds };
      S.tracks[tid] = t;
      delete S.loading[tid];
      return t;
    }).catch(e => { delete S.loading[tid]; throw e; });
    return S.loading[tid];
  }

  /* ============================================================
     화면 전환
     ============================================================ */
  function showScreen(name) {
    S.screen = name;
    Object.keys(SCREEN_ID).forEach(k => {
      const el = $(SCREEN_ID[k]);
      if (!el) return;
      const on = k === name;
      el.classList.toggle('is-active', on);
      el.hidden = !on;
    });
    const bar = $('#cbtExambar');
    if (bar) bar.hidden = name !== 'exam';
    document.body.classList.toggle('is-cbt-exam', name === 'exam');
    if (name !== 'exam') stopTicker();
    if (name === 'setup' || name === 'notes') {
      refreshWrongUI();
    }
    if (name !== 'exam') window.scrollTo(0, 0);
  }

  /* ============================================================
     설정 화면 — 트랙 → 회차 → 시작
     ============================================================ */
  function trackDefs() {
    const c = wrongCounts();
    const m = S.manifest ? S.manifest.tracks : {};
    return [
      { id: 'gichul', ico: '🏛️', title: `공식 기출 — 제1~12회 ${fmtNum(m.gichul ? m.gichul.count : 900)}문항`, desc: '큐넷 공개 기출 그대로 · 12회 × 75문항 · 90분 · 문항별 해설', tag: 'Q-NET' },
      { id: 'mock', ico: '📝', title: `실전 모의고사 — 제1~20회 ${fmtNum(m.mock ? m.mock.count : 1500)}문항`, desc: '100% 자체 제작 · 20회 × 75문항 · 90분 · 난이도·빈출 별점 + 기본서 p.XX', tag: '자체 제작' },
      { id: 'wrong', ico: '❌', title: `오답만 다시 풀기 — ${c.all}문항`, desc: c.all ? '오답노트에 자동 누적된 틀린 문항만 · 과목 필터 · 1문항당 1.2분' : '오답노트가 비어 있어요 — 먼저 기출·모의고사에 응시해 보세요', tag: '오답노트', disabled: c.all === 0 }
    ];
  }
  function renderSetupTracks() {
    const wrap = $('#setupTracks');
    if (!wrap || !S.manifest) return;
    const defs = trackDefs();
    wrap.innerHTML = defs.map(t => {
      const on = S.sel.track === t.id;
      return `<button type="button" class="cbt-mode-card cbt-track-card${on ? ' is-selected' : ''}" data-track="${t.id}" aria-pressed="${on}"${t.disabled ? ' disabled' : ''}>
        <span class="cbt-mode-ico" aria-hidden="true">${t.ico}</span>
        <span class="cbt-mode-txt"><strong>${esc(t.title)}<span class="cbt-track-tag">${esc(t.tag)}</span></strong><span>${esc(t.desc)}</span></span>
        <span class="cbt-mode-check" aria-hidden="true">${on ? '✓' : '→'}</span>
      </button>`;
    }).join('');
    const note = $('#step1Note');
    if (note) note.textContent = `기출 ${fmtNum(S.manifest.tracks.gichul.count)} · 모의 ${fmtNum(S.manifest.tracks.mock.count)} · 오답 ${wrongCounts().all}`;
  }

  function selectTrack(tid) {
    const def = trackDefs().find(t => t.id === tid);
    if (!def) return;
    if (def.disabled) {
      toast('오답노트가 비어 있어요 — 먼저 공식 기출·실전 모의고사에 응시해 보세요');
      return;
    }
    if (S.sel.track === tid) return;
    S.sel.track = tid;
    S.sel.round = null;
    renderSetupTracks();
    renderSetupDetail();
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
    const note = $('#step2Note');
    if (!el || !S.manifest) return;
    const tr = S.sel.track;
    if (!tr) {
      el.innerHTML = '<p class="cbt-detail-empty">위에서 트랙을 고르면 여기에 회차(공식 기출 12회 · 실전 모의고사 20회)가 나타나요.</p>';
      if (note) note.textContent = '트랙을 먼저 골라 주세요';
      updateStartBar();
      return;
    }
    if (tr === 'wrong') {
      renderWrongDetail(el);
      updateStartBar();
      return;
    }
    const token = ++S.detailToken;
    if (!S.tracks[tr]) {
      el.innerHTML = detailLoading(tr === 'gichul' ? '공식 기출 900문항을 불러오는 중…' : '실전 모의고사 1,500문항을 불러오는 중…');
      if (note) note.textContent = '불러오는 중…';
      try {
        await getTrack(tr);
      } catch (e) {
        if (token !== S.detailToken) return;
        el.innerHTML = detailError('문항 데이터를 불러오지 못했어요');
        if (note) note.textContent = '불러오기 실패';
        updateStartBar();
        return;
      }
      if (token !== S.detailToken) return;
    }
    renderRoundDetail(el);
    updateStartBar();
    /* 📝 목차에서 회차를 누르면 바로 응시 — ?track=mock&round=N&autostart=1 (2026-12-31) */
    if (S.autoStart) {
      S.autoStart = false;
      if (S.sel.round === S.autoRound && currentStartConfig()) onStartClick();
    }
  }

  function renderRoundDetail(el) {
    const tid = S.sel.track;
    const t = S.tracks[tid];
    const meta = S.manifest.tracks[tid];
    if (!t) return;
    const list = tid === 'gichul' ? t.rounds.slice().sort((a, b) => b.rd - a.rd) : t.rounds.slice().sort((a, b) => a.rd - b.rd);
    if (S.sel.round == null || !t.rounds.some(r => r.rd === S.sel.round)) {
      S.sel.round = tid === 'gichul' ? list[0].rd : list[0].rd;
    }
    const btns = list.map(r => {
      const on = r.rd === S.sel.round;
      const main = tid === 'gichul' ? `제${r.rd}회` : `${r.rd}회`;
      const sub = tid === 'gichul' ? `${r.y}` : `${r.count}문항`;
      return `<button type="button" class="cbt-round-btn${on ? ' is-selected' : ''}" data-round="${r.rd}" aria-pressed="${on}">
        <strong>${esc(main)}</strong><span>${esc(sub)}</span>
      </button>`;
    }).join('');
    const title = tid === 'gichul'
      ? `<h4>🏛️ 공식 기출 제1~12회 (2015~2026)</h4><span>큐넷 공개 기출 900문항 · 회당 75문항 · 90분</span>`
      : `<h4>📝 실전 모의고사 제1~20회</h4><span>100% 자체 제작 1,500문항 · 회당 75문항 · 90분</span>`;
    el.innerHTML = `<div class="cbt-detail-block">
      <div class="cbt-detail-title">${title}</div>
      <div class="cbt-round-grid${tid === 'gichul' ? ' is-4' : ''}" id="cbtRoundGrid" role="group" aria-label="${tid === 'gichul' ? '공식 기출 회차' : '실전 모의고사 회차'} 선택">${btns}</div>
      <p class="cbt-round-meta">${esc(meta.note || '')} · 회차를 누르면 선택돼요.</p>
    </div>`;
    const note = $('#step2Note');
    if (note) note.textContent = `${t.rounds.length}개 회차 · 회차 선택`;
  }

  function renderWrongDetail(el) {
    const counts = wrongCounts();
    const filter = S.noteFilter || 'all';
    const items = wrongList(filter);
    const n = items.length;
    const chips = [
      ['all', `전체 ${counts.all}`], ['sangbeop', `⚖️ 상법 ${counts.sangbeop}`],
      ['nongbeop', `🌾 농해법 ${counts.nongbeop}`], ['nonghak', `🌱 농학 ${counts.nonghak}`]
    ].map(([id, label]) => `<button type="button" class="cbt-wf-chip${filter === id ? ' is-on' : ''}" data-wfilter-setup="${id}" aria-pressed="${filter === id}">${esc(label)}</button>`).join('');
    if (!n) {
      el.innerHTML = `<div class="cbt-detail-block">
        <div class="cbt-detail-title"><h4>❌ 오답만 다시 풀기</h4><span>틀린 문항 자동 누적 · 1문항당 1.2분</span></div>
        <div class="cbt-wfilter-setup" role="group" aria-label="오답 과목 선택">${chips}</div>
        <div class="cbt-wrong-info is-empty" style="margin-top:8px">이 범위의 오답이 없어요. 과목을 바꾸거나 먼저 공식 기출·모의고사에 응시해 보세요.</div>
      </div>`;
      const note = $('#step2Note');
      if (note) note.textContent = '오답 0문항';
      return;
    }
    const min = Math.max(5, Math.ceil(n * MIN_PER_Q));
    const preview = items.slice(0, 3).map(x => `<li>• [${esc(SUBJ_SHORT[x.subject] || '')}] ${esc(originText(x))} — ${esc(shortStem(x.stem, 46))}</li>`).join('');
    const flName = filter === 'all' ? '전체' : SUBJ_SHORT[filter];
    el.innerHTML = `<div class="cbt-detail-block">
      <div class="cbt-detail-title"><h4>❌ 오답만 다시 풀기</h4><span>틀린 문항 자동 누적 · ${esc(flName)} ${n}문항 · 제한시간 ${min}분</span></div>
      <div class="cbt-wfilter-setup" role="group" aria-label="오답 과목 선택">${chips}</div>
      <div class="cbt-wrong-info" style="margin-top:8px"><strong>${esc(flName)} 오답 ${n}문항</strong> · 제한시간 ${min}분 (1문항당 1.2분)<br>최근에 틀린 문항부터 다시 풀어요.
        <ul class="cbt-wrong-preview">${preview}</ul>
      </div>
    </div>`;
    const note = $('#step2Note');
    if (note) note.textContent = `오답 ${n}문항 · ${min}분`;
  }

  function currentStartConfig() {
    const tr = S.sel.track;
    if (!tr || !S.manifest) return null;
    if (tr === 'gichul' || tr === 'mock') {
      const t = S.tracks[tr];
      if (!t || S.sel.round == null) return null;
      const r = t.rounds.find(x => x.rd === S.sel.round);
      if (!r) return null;
      const label = tr === 'gichul' ? `공식 기출 제${r.rd}회(${r.y})` : `실전 모의고사 제${r.rd}회`;
      return {
        track: tr, round: r.rd, count: r.count, minutes: 90, label,
        text: `<strong>${esc(label)}</strong> · ${r.count}문항 · 90분 · 상법 25 / 농해법 25 / 농학 25 · 과목 40점↑·평균 60점↑`
      };
    }
    if (tr === 'wrong') {
      const items = wrongList(S.noteFilter);
      if (!items.length) return null;
      const min = Math.max(5, Math.ceil(items.length * MIN_PER_Q));
      const fl = S.noteFilter === 'all' ? '전체' : SUBJ_SHORT[S.noteFilter];
      return {
        track: 'wrong', wfilter: S.noteFilter, count: items.length, minutes: min,
        label: `오답 다시 풀기 (${fl})`,
        text: `<strong>오답 다시 풀기 · ${esc(fl)}</strong> · ${items.length}문항 · ${min}분 · 1문항당 1.2분`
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
      if (!S.sel.track) sum.textContent = '트랙을 선택해 주세요.';
      else if (S.sel.track !== 'wrong' && !S.tracks[S.sel.track]) sum.textContent = '문항 데이터를 불러오는 중이에요…';
      else if (S.sel.track === 'wrong') sum.textContent = '오답 과목을 골라 주세요.';
      else sum.textContent = '회차를 선택해 주세요.';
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
      if (cfg.track === 'gichul' || cfg.track === 'mock') {
        const t = S.tracks[cfg.track];
        const r = t.rounds.find(x => x.rd === cfg.round);
        if (!r) throw new Error('round');
        createExam({
          track: cfg.track, round: r.rd, label: cfg.label,
          sublabel: `${r.count}문항 · 90분 · 과목 40점↑·평균 60점↑`,
          questions: r.qs.slice(), durationSec: 90 * 60
        });
      } else if (cfg.track === 'wrong') {
        const items = sortWrongForExam(wrongList(cfg.wfilter));
        if (!items.length) throw new Error('empty');
        const min = Math.max(5, Math.ceil(items.length * MIN_PER_Q));
        createExam({
          track: 'wrong', wfilter: cfg.wfilter, label: cfg.label,
          sublabel: `${items.length}문항 · ${min}분 · 오답 다시 풀기`,
          questions: items, durationSec: min * 60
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
    const durationSec = Math.max(30, Math.round(opts.durationSec || questions.length * MIN_PER_Q * 60));
    S.exam = {
      v: 1,
      track: opts.track,
      round: opts.round || null,
      wfilter: opts.wfilter || null,
      label: opts.label || '',
      sublabel: opts.sublabel || '',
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
    closeConfirm();
    $('#pauseModal').hidden = true;
    showScreen('exam');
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
    if (!ex) return;
    const es = $('#exbarTitle');
    const em = $('#exbarSub');
    if (es) es.textContent = ex.label;
    if (em) em.textContent = ex.sublabel || `${ex.n}문항`;
  }

  /* ---------- OMR: 과목별 3묶음 ---------- */
  function omrGroups(ex) {
    const groups = [];
    ex.questions.forEach((q, i) => {
      const last = groups[groups.length - 1];
      if (last && last.sc === q.subject) last.idx.push(i);
      else groups.push({ sc: q.subject, idx: [i] });
    });
    return groups;
  }

  function buildOMR() {
    const grid = $('#cbtOmrGrid');
    const ex = S.exam;
    if (!grid || !ex) return;
    const groups = omrGroups(ex);
    grid.innerHTML = groups.map(g => {
      const a = g.idx[0] + 1, b = g.idx[g.idx.length - 1] + 1;
      const m = subjMeta(g.sc);
      const cells = g.idx.map(i => `<button type="button" class="cbt-omr-btn" data-idx="${i}" aria-label="${i + 1}번 문항 — 미풀이"><span>${i + 1}</span></button>`).join('');
      return `<div class="cbt-omr-group" data-sc="${esc(g.sc)}">
        <div class="cbt-omr-ghead"><b>${esc(m.icon || '')} ${esc(m.short || SUBJ_SHORT[g.sc] || '')}</b><span>${a}–${b}</span><em data-gdone="${esc(g.sc)}">0/${g.idx.length}</em></div>
        <div class="cbt-omr-cells">${cells}</div>
      </div>`;
    }).join('');
    updateOMR();
  }

  function updateOMR() {
    const ex = S.exam;
    if (!ex) return;
    const btns = $$('#cbtOmrGrid .cbt-omr-btn');
    let done = 0, flagged = 0;
    const gDone = {};
    btns.forEach(b => {
      const i = Number(b.dataset.idx);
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
      const g = b.closest('.cbt-omr-group');
      const sc = g ? g.getAttribute('data-sc') : '';
      if (sc) {
        if (!gDone[sc]) gDone[sc] = { done: 0, total: 0 };
        gDone[sc].total++;
        if (isDone) gDone[sc].done++;
      }
      let star = b.querySelector('.cbt-omr-star');
      if (isFlag) {
        if (!star) {
          star = document.createElement('span');
          star.className = 'cbt-omr-star';
          star.setAttribute('aria-hidden', 'true');
          star.textContent = '⭐';
          b.appendChild(star);
        }
      } else if (star) star.remove();
      b.setAttribute('aria-label', `${i + 1}번 문항 — ${isDone ? '풀이 완료' : '미풀이'}${isFlag ? ', 체크' : ''}`);
    });
    $$('#cbtOmrGrid [data-gdone]').forEach(el => {
      const sc = el.getAttribute('data-gdone');
      const g = gDone[sc] || { done: 0, total: 0 };
      el.textContent = `${g.done}/${g.total}`;
    });
    const stat = $('#cbtOmrStat');
    if (stat) stat.textContent = `풀이 ${done} · 체크 ${flagged} · 남음 ${ex.n - done}`;
    const pct = ex.n ? Math.round((done / ex.n) * 100) : 0;
    const pt = $('#cbtProgressText');
    if (pt) pt.textContent = `${done} / ${ex.n} 응답 · ${pct}%`;
    const pf = $('#cbtProgressFill');
    if (pf) pf.style.width = `${pct}%`;
    const jb = $('#cbtJumpBtn');
    if (jb) jb.textContent = ex.n - done > 0 ? `안 푼 문항 ${ex.n - done} →` : '안 푼 문항 없음 ✓';
  }

  function renderQuestion() {
    const ex = S.exam;
    if (!ex) return;
    const i = ex.idx;
    const q = ex.questions[i];
    if (!q) return;
    const m = subjMeta(q.subject);

    /* 상단 메타 칩 */
    const meta = [
      `<span class="cbt-meta-chip is-emerald">${esc(m.icon || '')} ${esc(m.name || subjName(q.subject))}</span>`,
      `<span class="cbt-meta-chip is-gold">${esc(ex.label)}</span>`
    ];
    if (ex.track === 'wrong' || ex.track === 'any') meta.push(`<span class="cbt-meta-chip">${esc(originText(q))}</span>`);
    if (q.diff) meta.push(`<span class="cbt-meta-chip">난이도 ${esc(q.diff)}</span>`);
    const metaEl = $('#cbtQMeta');
    if (metaEl) metaEl.innerHTML = meta.join('');

    const qno = $('#cbtQNo');
    if (qno) qno.textContent = String(i + 1);
    const unitEl = $('#cbtQUnit');
    if (unitEl) {
      if (q.track === 'mock') {
        const parts = [];
        if (q.unit) parts.push(`단원 · ${q.unit}`);
        if (q.topic) parts.push(`주제 · ${q.topic}`);
        unitEl.textContent = parts.join('  ·  ');
      } else {
        unitEl.textContent = `큐넷 공개 기출 · 제${q.round}회(${q.year || ''}) · 문 ${q.no}`;
      }
    }

    /* 문항 배지 — 난이도(하·중·상) + 빈출 5단계 별점 (모의고사) · 복수정답·그림표 (기출) */
    const badges = [];
    if (q.diff) badges.push(`<span class="cbt-qbadge is-gold">난이도 ${esc(q.diff)}</span>`);
    if (q.stars) badges.push(`<span class="cbt-qbadge is-star" aria-label="빈출 ${q.stars}단계 별점">${starsStr(q.stars)}</span>`);
    if (q.multi) badges.push('<span class="cbt-qbadge is-rose">공식 복수정답</span>');
    if (q.figure) badges.push('<span class="cbt-qbadge is-gold">그림·표 글 변환</span>');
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

    /* 발문 · 지문(자료·그림 글 변환) */
    const stemEl = $('#cbtQStem');
    if (stemEl) stemEl.textContent = q.stem || '';
    const passEl = $('#cbtQPassage');
    if (passEl) {
      if (q.passage) {
        passEl.hidden = false;
        passEl.textContent = q.passage;
        if (q.figure) {
          const note = document.createElement('div');
          note.className = 'cbt-fig-note';
          note.textContent = '🖼 그림·표 문항 — 원본 그림의 내용을 글로 옮겨 수록했어요.';
          passEl.appendChild(note);
        }
      } else {
        passEl.hidden = true;
        passEl.textContent = '';
      }
    }

    /* 보기 (4지 택일 — 복수정답 문항은 정답 보기 중 하나를 고르면 정답 처리) */
    const chWrap = $('#cbtChoices');
    if (chWrap) {
      chWrap.className = 'cbt-choices';
      chWrap.setAttribute('role', 'radiogroup');
      const sel = (ex.answers[i] || []);
      chWrap.innerHTML = q.choices.map((c, ci) => {
        const on = sel.indexOf(ci) >= 0;
        return `<button type="button" class="cbt-choice${on ? ' is-selected' : ''}" data-ci="${ci}" role="radio" aria-checked="${on}">
          <span class="cbt-choice-num" aria-hidden="true">${CIRC[ci] || (ci + 1)}</span>
          <span class="cbt-choice-txt">${esc(c)}</span>
          <span class="cbt-choice-mark" aria-hidden="true">${on ? '✓' : ''}</span>
        </button>`;
      }).join('');
    }
    const mn = $('#cbtMultiNote');
    if (mn) {
      if (q.multi) {
        mn.hidden = false;
        mn.textContent = `공식 최종정답표에 복수 정답(${correctLabel(q)})으로 표기된 문항이에요 — 정답인 보기 중 하나를 고르면 정답 처리돼요.`;
      } else {
        mn.hidden = true;
        mn.textContent = '';
      }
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
    if (ci < 0 || ci >= q.choices.length) return;
    const cur = (ex.answers[i] || []);
    const cur0 = cur.length ? cur[0] : -1;
    if (cur0 === ci) delete ex.answers[i];
    else ex.answers[i] = [ci];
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

  function jumpToUnanswered() {
    const ex = S.exam;
    if (!ex || ex.finished) return;
    for (let k = 1; k <= ex.n; k++) {
      const idx = (ex.idx + k) % ex.n;
      const a = ex.answers[idx];
      if (!a || !a.length) { goTo(idx); toast(`안 푼 문항 ${idx + 1}번으로 이동했어요`); return; }
    }
    toast('안 푼 문항이 없어요 — 모든 문항에 답했어요 🎉');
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
    if (!ex.paused && !ex.finished) document.title = `⏱ ${fmtClock(left)} · ${ex.label} CBT`;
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
      ex.n = ex.questions.length;
      ex.idx = Number(ex.idx) || 0;
      if (ex.idx < 0 || ex.idx >= ex.n) ex.idx = 0;
      ex.answers = ex.answers && typeof ex.answers === 'object' ? ex.answers : {};
      ex.flags = ex.flags && typeof ex.flags === 'object' ? ex.flags : {};
      ex.durationSec = Number(ex.durationSec) || ex.n * Math.round(MIN_PER_Q * 60);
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

  /* ---------- 제출 확인 모달 ---------- */
  function openConfirm(o) {
    const m = $('#confirmModal');
    if (!m) return;
    S.confirmFn = o.onOk || null;
    const ic = $('#cfIco'); if (ic) ic.textContent = o.ico || '📝';
    const t = $('#cfTitle'); if (t) t.textContent = o.title || '확인';
    const x = $('#cfText'); if (x) x.textContent = o.text || '';
    const ok = $('#cfOk'); if (ok) { ok.textContent = o.okText || '확인'; ok.className = 'cbt-btn ' + (o.okClass || 'cbt-btn-submit'); }
    const c = $('#cfCancel'); if (c) c.textContent = o.cancelText || '취소';
    m.hidden = false;
  }
  function closeConfirm() {
    const m = $('#confirmModal');
    if (m) m.hidden = true;
    S.confirmFn = null;
  }
  function onConfirmOk() {
    const fn = S.confirmFn;
    closeConfirm();
    if (typeof fn === 'function') fn();
  }

  function requestSubmit() {
    const ex = S.exam;
    if (!ex || ex.finished) return;
    const answered = Object.keys(ex.answers).filter(k => (ex.answers[k] || []).length).length;
    const unanswered = ex.n - answered;
    openConfirm({
      ico: '📝', title: '답안 제출 확인',
      text: unanswered > 0
        ? `아직 안 푼 문항이 ${unanswered}개 있어요. 그래도 답안을 제출하고 채점할까요?`
        : `모든 문항(${ex.n}문항)에 답했어요. 답안을 제출하고 채점할까요?`,
      okText: '답안 제출 · 채점', okClass: 'cbt-btn-submit', cancelText: '계속 풀기',
      onOk: () => { $('#pauseModal').hidden = true; finishExam('manual'); }
    });
  }

  function requestQuit() {
    const ex = S.exam;
    if (!ex || ex.finished) return;
    openConfirm({
      ico: '🚪', title: '시험 그만두기',
      text: '시험을 그만둘까요? 지금까지의 답안은 채점되지 않고 사라져요.',
      okText: '시험 그만두기', okClass: 'cbt-btn-submit', cancelText: '계속 풀기',
      onOk: () => {
        stopTicker();
        S.exam = null;
        S.result = null;
        try { sessionStorage.removeItem(ACTIVE_KEY); } catch (e) { /* 무시 */ }
        $('#pauseModal').hidden = true;
        document.title = DEFAULT_TITLE;
        showScreen('setup');
        renderSetupTracks();
        renderSetupDetail();
      }
    });
  }

  /* ---------- 채점 ---------- */
  function judgeRows(rows) {
    const by = {};
    SUBJ_ORDER.forEach(sc => { by[sc] = { id: sc, total: 0, correct: 0, wrong: 0, blank: 0, score: 0, cut: false }; });
    rows.forEach(r => {
      const s = by[r.q.subject];
      if (!s) return;
      s.total++;
      if (r.correct) s.correct++;
      else if (r.blank) s.blank++;
      else s.wrong++;
    });
    const parts = SUBJ_ORDER.map(sc => by[sc]).filter(s => s.total > 0);
    parts.forEach(s => {
      s.score = Math.round((s.correct / s.total) * 1000) / 10;
      s.cut = s.score < CUTOFF;
    });
    const totalQ = parts.reduce((a, s) => a + s.total, 0);
    const totalC = parts.reduce((a, s) => a + s.correct, 0);
    const avg = totalQ ? Math.round((totalC / totalQ) * 1000) / 10 : 0;
    const full = parts.length === 3;
    const anyCut = parts.some(s => s.cut);
    const pass = full && !anyCut && avg >= AVG_CUT;
    return { by, parts, avg, full, anyCut, pass, totalQ, totalC };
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
    closeConfirm();

    const rows = ex.questions.map((q, i) => {
      const raw = ex.answers[i];
      const mine = (raw && raw.length) ? raw.slice().sort((a, b) => a - b) : null;
      const correct = isCorrect(q, mine);
      return { i, q, mine, correct, blank: !mine };
    });
    const correctN = rows.filter(r => r.correct).length;
    const blankN = rows.filter(r => r.blank).length;
    const wrongN = rows.length - correctN - blankN;

    /* 오답 자동 저장 — localStorage sonhae.cbt.wrong.v1 */
    const store = readWrong();
    const nowTs = Date.now();
    let added = 0, updated = 0;
    const removable = [];
    rows.forEach(r => {
      const key = r.q.key;
      const k = store.items.findIndex(x => x && x.key === key);
      if (!r.correct) {
        const snap = makeSnapshot(r.q, { lastMyAnswer: r.mine, lastWrongAt: nowTs, lastLabel: ex.label });
        if (k >= 0) {
          const cur = store.items[k];
          store.items[k] = Object.assign({}, cur, { lastMyAnswer: r.mine, lastWrongAt: nowTs, lastLabel: ex.label },
            { wrongCount: (cur.wrongCount || 1) + 1, addedAt: cur.addedAt || nowTs });
          /* 문항 내용이 갱신됐을 수 있으니 스냅샷 내용도 최신으로 */
          Object.assign(store.items[k], { stem: snap.stem, choices: snap.choices, answers: snap.answers, multi: snap.multi, passage: snap.passage, explanation: snap.explanation, optionNotes: snap.optionNotes, lawRef: snap.lawRef, pageRef: snap.pageRef, figure: snap.figure, diff: snap.diff, stars: snap.stars, unit: snap.unit, topic: snap.topic, title: snap.title });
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

    const judge = judgeRows(rows);
    ex.rows = rows;
    ex.correctN = correctN;
    ex.blankN = blankN;
    ex.wrongN = wrongN;
    ex.judge = judge;
    ex.addedWrong = added;
    ex.updatedWrong = updated;
    ex.removable = removable;
    S.result = ex;
    try { sessionStorage.removeItem(ACTIVE_KEY); } catch (e) { /* 무시 */ }
    renderResult();
    showScreen('result');
    document.title = `${ex.judge.full ? (ex.judge.pass ? '합격' : '불합격') : '연습'} ${fmtScore(judge.avg)}점 — ${ex.label} CBT`;
    window.scrollTo(0, 0);
    toast(reason === 'timeout' ? '⏰ 시간이 종료되어 자동 제출했어요' : `채점 완료 — 평균 ${fmtScore(judge.avg)}점`);
  }

  /* ============================================================
     채점 결과 화면
     ============================================================ */
  function verdictOf(j) {
    if (!j.full) return { key: 'practice', text: '단과목 연습', cls: 'is-practice' };
    if (j.pass) return { key: 'pass', text: '합격', cls: 'is-pass' };
    return { key: 'fail', text: j.anyCut ? '불합격 · 과락' : '불합격', cls: 'is-fail' };
  }

  function renderResult() {
    const ex = S.result;
    if (!ex) return;
    const j = ex.judge;
    const v = verdictOf(j);
    const tag = $('#resTag');
    if (tag) tag.textContent = ex.timeout ? '⏰ 시간 종료 — 자동 제출' : '✅ 채점 완료';
    const title = $('#resTitle');
    if (title) title.textContent = `${ex.label} · 손해평가사 1차`;
    const meta = $('#resMeta');
    if (meta) meta.textContent = `${ex.sublabel || ex.n + '문항'} · 소요 시간 ${fmtUsed(ex.usedSec)}`;
    const jd = $('#resJudge');
    if (jd) { jd.textContent = v.text; jd.className = 'cbt-res-judge ' + v.cls; }
    const sc = $('#resScore');
    if (sc) sc.textContent = fmtScore(j.avg);
    const cnt = $('#resCounts');
    if (cnt) cnt.innerHTML = `${j.totalC} / ${j.totalQ} 정답<br>${ex.wrongN} 오답${ex.blankN ? ` · ${ex.blankN} 미응답` : ''}`;
    const fill = $('#resBarFill');
    if (fill) {
      fill.style.width = `${clamp(j.avg, 0, 100)}%`;
      if (fill.parentElement) fill.parentElement.classList.toggle('is-fail', v.key === 'fail');
    }
    const badges = [];
    if (j.full) {
      badges.push(`<span class="cbt-res-badge ${j.pass ? 'is-ok' : 'is-fail'}">${j.pass ? '✅ 과목 40점↑ · 평균 60점↑ 충족' : (j.anyCut ? '⚠️ 과락 있음 (과목 40점 미만)' : '⚠️ 평균 60점 미만')}</span>`);
    } else {
      badges.push(`<span class="cbt-res-badge">📘 ${j.parts.length}과목 연습 — 합격 판정은 3과목 75문항 응시 때</span>`);
    }
    badges.push(`<span class="cbt-res-badge">⏱ 소요 시간 ${fmtUsed(ex.usedSec)}</span>`);
    badges.push(`<span class="cbt-res-badge">⏳ 제한시간 ${Math.round(ex.durationSec / 60)}분</span>`);
    const savedN = (ex.addedWrong || 0) + (ex.updatedWrong || 0);
    if (savedN > 0) badges.push(`<span class="cbt-res-badge">❌ 오답 ${savedN}문항 자동 저장</span>`);
    if (ex.removable && ex.removable.length) badges.push(`<span class="cbt-res-badge">✅ 맞힌 오답 ${ex.removable.length}문항 제거 가능</span>`);
    const bEl = $('#resBadges');
    if (bEl) bEl.innerHTML = badges.join('');

    const rn = $('#resNote');
    if (rn) {
      const subjScores = j.parts.map(s => `${SUBJ_SHORT[s.id]} ${fmtScore(s.score)}점`).join(' · ');
      let txt;
      if (j.full) {
        if (j.pass) {
          txt = `합격기준 충족 — ${esc(subjScores)} → 평균 ${fmtScore(j.avg)}점 · 과락 없음. 공식 기준(매 과목 100점 만점 중 40점 이상[10문항 이상] 그리고 전 과목 평균 60점 이상[45문항 이상]) 그대로 판정했어요.`;
        } else {
          const cutTxt = j.parts.filter(s => s.cut).map(s => `${SUBJ_SHORT[s.id]} ${fmtScore(s.score)}점 과락`).join(', ');
          const lowAvg = j.avg < AVG_CUT ? `평균 ${fmtScore(j.avg)}점(60점 미만)` : '';
          txt = `불합격 — ${esc([cutTxt, lowAvg].filter(Boolean).join(' · '))}. ${esc(subjScores)} → 평균 ${fmtScore(j.avg)}점. 합격기준: 매 과목 40점 이상[10문항 이상] + 전 과목 평균 60점 이상[45문항 이상].`;
        }
      } else {
        txt = `3과목(상법·농해법·농학) 모두 응시한 때에만 공식 합격·과락 판정을 해요. 지금은 ${esc(subjScores)} — 단과목 연습 점수예요. 과목별 40점 기준은 그대로 표시했어요.`;
      }
      rn.innerHTML = esc(txt) + ' 모든 기록은 이 브라우저에만 저장돼요.';
    }

    renderResSubjects(j);
    renderResultSaveBox();
    renderResultTable();
    renderResultReview();
    renderResultActions();
  }

  function renderResSubjects(j) {
    const wrap = $('#resSubjects');
    if (!wrap) return;
    wrap.innerHTML = SUBJ_ORDER.map(sc => {
      const s = j.by[sc];
      const m = subjMeta(sc);
      if (!s || !s.total) {
        return `<div class="cbt-scard"><span class="cbt-scard-ic" aria-hidden="true">${esc(m.icon || '')}</span>
          <div class="cbt-scard-tx"><b>${esc(subjectNo(sc))} ${esc(m.name || '')}</b><span>이번 응시에 포함되지 않음</span></div>
          <span class="cbt-scard-badge is-na">미응시</span></div>`;
      }
      const cls = s.cut ? 'is-cut' : 'is-pass';
      const badge = s.cut ? '과락 (40점 미만)' : '40점 이상';
      const passTxt = j.full ? (s.cut ? '과락' : '통과') : (s.cut ? '과락' : '기준 충족');
      return `<div class="cbt-scard ${cls}">
        <span class="cbt-scard-ic" aria-hidden="true">${esc(m.icon || '')}</span>
        <div class="cbt-scard-tx">
          <b>${esc(subjectNo(sc))} ${esc(m.name || '')}</b>
          <span>${s.correct} / ${s.total} 정답 · ${fmtScore(s.score)}점</span>
          <div class="cbt-scard-bar"><i style="width:${clamp(s.score, 0, 100)}%"></i></div>
        </div>
        <span class="cbt-scard-badge ${cls}" title="${esc(badge)}">${esc(passTxt)}</span>
      </div>`;
    }).join('');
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
        <div class="cbt-save-head"><strong>❌ 오답 ${savedN}문항을 오답노트(sonhae.cbt.wrong.v1)에 자동 저장했어요</strong><span class="cbt-save-total">오답노트 전체 ${total}문항</span></div>
        <p class="cbt-save-sub">틀린 문항은 과목·회차·내 답·기본서 p.XX와 함께 자동으로 쌓여요. ‘오답 다시 풀기’나 오답노트 상단의 과목 필터(전체 / 상법 / 농해법 / 농학)에서 다시 볼 수 있어요.</p>
      </div>`;
    } else {
      html += `<div class="cbt-save-card is-ok">
        <div class="cbt-save-head"><strong>🎉 전부 맞혔어요 — 새로 저장할 오답이 없어요</strong><span class="cbt-save-total">오답노트 전체 ${total}문항</span></div>
      </div>`;
    }
    const rem = ex.removable || [];
    if (rem.length) {
      html += `<div class="cbt-save-card" style="margin-top:8px">
        <div class="cbt-save-head"><strong>✅ 이번에 맞힌 오답 ${rem.length}문항 — 오답노트에서 제거할까요?</strong></div>
        <div class="cbt-removable-list">${rem.map(r => `<div class="cbt-removable-item">
          <span class="cbt-removable-txt"><b>${esc(originText(r.q))}</b>${esc(shortStem(r.q.stem, 44))}</span>
          <button type="button" class="cbt-mini-btn" data-remove-key="${esc(r.key)}">제거</button>
        </div>`).join('')}</div>
        <div class="cbt-save-actions">
          <button type="button" class="cbt-btn cbt-btn-ghost cbt-btn-sm" id="resRemoveAll">맞힌 오답 모두 제거 (${rem.length})</button>
        </div>
      </div>`;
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
      refreshWrongBanner();
      toast(n ? '오답노트에서 제거했어요 ✅' : '이미 제거된 문항이에요');
      return;
    }
    if (e.target.closest('#resRemoveAll')) {
      const keys = (ex.removable || []).map(r => r.key);
      if (!keys.length) return;
      const n = removeWrongKeys(keys);
      ex.removable = [];
      renderResultSaveBox();
      refreshWrongBanner();
      toast(`맞힌 오답 ${n}문항을 오답노트에서 제거했어요 ✅`);
    }
  }

  function renderResultTable() {
    const ex = S.result;
    const body = $('#resTableBody');
    if (!ex || !body) return;
    const out = [];
    SUBJ_ORDER.forEach(sc => {
      const rows = ex.rows.filter(r => r.q.subject === sc);
      if (!rows.length) return;
      const s = ex.judge.by[sc];
      const m = subjMeta(sc);
      out.push(`<tr class="cbt-tr-subj"><th colspan="5">${esc(m.icon || '')} ${esc(subjectNo(sc))} ${esc(m.name || '')} — ${s.correct} / ${s.total} 정답 · ${fmtScore(s.score)}점${s.cut ? ' · 과락' : ''}</th></tr>`);
      rows.forEach(r => {
        const cls = r.correct ? 'is-ok' : (r.blank ? 'is-bl' : 'is-ng');
        const resTxt = r.correct ? '✅ 정답' : (r.blank ? '⬜ 미응답' : '❌ 오답');
        const mineCell = r.blank ? '<span class="cbt-blank-dash">—</span>' : `<span class="cbt-ans-mine">${esc(answerLabel(r.mine))}</span>`;
        out.push(`<tr class="${r.correct ? 'is-correct' : (r.blank ? 'is-blank' : 'is-wrong')}">
          <td>${r.i + 1}</td>
          <td>${esc(SUBJ_SHORT[sc] || '')}</td>
          <td>${esc(correctLabel(r.q))}</td>
          <td>${mineCell}</td>
          <td><span class="cbt-res-res ${cls}">${resTxt}</span></td>
        </tr>`);
      });
    });
    body.innerHTML = out.join('');
  }

  /* ---------- 문항 상세(해설) 공통 렌더 ---------- */
  function questionDetailHTML(q, mine, opts) {
    opts = opts || {};
    const m = subjMeta(q.subject);
    const cAns = q.answers || [];
    const mIdx = mine || [];
    const lastIdx = opts.last || [];
    const choicesHtml = (q.choices || []).map((c, ci) => {
      const isAns = cAns.indexOf(ci + 1) >= 0;
      const isMine = mIdx.indexOf(ci) >= 0;
      const isLast = lastIdx.indexOf(ci) >= 0 && !isMine;
      const tags = (isAns ? '<span class="cbt-rv-choice-tag is-ans">정답</span>' : '')
        + (isMine ? '<span class="cbt-rv-choice-tag is-mine">내 답</span>' : '')
        + (isLast ? '<span class="cbt-rv-choice-tag is-mine">지난 내 답</span>' : '');
      return `<div class="cbt-rv-choice${isAns ? ' is-correct' : ''}${isMine ? ' is-mine' : ''}">
        <span class="cbt-rv-choice-num">${CIRC[ci] || (ci + 1)}</span>
        <span class="cbt-rv-choice-txt">${esc(c)}</span>
        <span class="cbt-rv-choice-tags">${tags}</span>
      </div>`;
    }).join('');

    const metaChips = [
      `<span class="cbt-meta-chip is-emerald">${esc(m.icon || '')} ${esc(m.name || subjName(q.subject))}</span>`,
      `<span class="cbt-meta-chip is-gold">${esc(originText(q))}</span>`
    ];
    if (q.track === 'mock' && q.unit) metaChips.push(`<span class="cbt-meta-chip">단원 · ${esc(q.unit)}</span>`);
    if (q.track === 'mock' && q.topic) metaChips.push(`<span class="cbt-meta-chip">주제 · ${esc(q.topic)}</span>`);
    if (q.diff) metaChips.push(`<span class="cbt-meta-chip">난이도 ${esc(q.diff)}</span>`);
    if (q.stars) metaChips.push(`<span class="cbt-meta-chip is-gold" aria-label="빈출 ${q.stars}단계 별점">${starsStr(q.stars)}</span>`);

    const notes = [];
    if (q.multi) notes.push(`<div class="cbt-rv-note is-multi"><strong>복수정답 문항 (공식 최종정답표)</strong>공식 정답은 ${esc(correctLabel(q))} — 정답 보기 중 하나를 골라도 정답으로 처리했어요.</div>`);
    if (q.figure) notes.push('<div class="cbt-rv-note is-fig"><strong>그림·표 문항</strong>원본 그림의 내용을 글로 옮겨 수록했어요. 그림 없이 글만으로 풀 수 있어요.</div>');
    if (q.explanation) notes.push(`<div class="cbt-rv-note is-ex"><strong>📘 해설</strong>${esc(q.explanation)}</div>`);
    if (q.optionNotes && q.optionNotes.length) {
      notes.push(`<div class="cbt-rv-note is-ex"><strong>🔎 보기별 해설</strong><ul class="cbt-rv-onotes">${q.optionNotes.map((t, i) => `<li class="${i + 1 === cAns[0] && !q.multi ? 'is-ans' : ''}">${esc(t)}</li>`).join('')}</ul></div>`);
    }
    if (q.lawRef) notes.push(`<p class="cbt-rv-src">근거 법조: ${esc(q.lawRef)}</p>`);
    notes.push(`<p class="cbt-rv-src">출처: ${esc(sourceText(q))}</p>`);

    return `<div class="cbt-rv-meta">${metaChips.join('')}</div>
      <p class="cbt-rv-stem">${esc(q.stem)}</p>
      ${q.passage ? `<div class="cbt-rv-passage">${esc(q.passage)}</div>` : ''}
      <div class="cbt-rv-choices">${choicesHtml}</div>
      <p class="cbt-rv-ansline">정답 <b>${esc(correctLabel(q))}</b> · ${opts.mineLabel || '내 답'} <b>${esc(answerLabel(mine))}</b>${opts.resultHtml || ''}</p>
      ${tbRef(q)}
      ${notes.join('')}`;
  }

  function renderResultReview() {
    const ex = S.result;
    const wrap = $('#resReviewList');
    if (!ex || !wrap) return;
    wrap.innerHTML = ex.rows.map(r => {
      const q = r.q;
      const resCls = r.correct ? 'is-ok' : (r.blank ? 'is-bl' : 'is-ng');
      const resIco = r.correct ? '✅' : (r.blank ? '⬜' : '❌');
      const badges = [];
      if (q.diff) badges.push(`<span class="cbt-rv-badge is-gold">${esc(q.diff)}</span>`);
      if (q.stars) badges.push(`<span class="cbt-rv-badge is-gold">${starsStr(q.stars)}</span>`);
      if (q.multi) badges.push('<span class="cbt-rv-badge is-rose">복수정답</span>');
      if (q.figure) badges.push('<span class="cbt-rv-badge is-gold">그림·표</span>');
      if (q.pageRef) badges.push(`<span class="cbt-rv-badge">📘 ${esc(q.pageRef)}</span>`);
      if (q.explanation) badges.push('<span class="cbt-rv-badge is-gold">📘 해설</span>');
      const resultHtml = r.correct
        ? ' · <b class="is-ok">✅ 정답</b>'
        : (r.blank ? ' · <b class="is-ng">⬜ 미응답</b>' : ' · <b class="is-ng">❌ 오답</b>');
      return `<details class="cbt-review-item" data-qidx="${r.i}">
        <summary>
          <span class="cbt-rv-no">${r.i + 1}</span>
          <span class="cbt-rv-res ${resCls}" aria-label="${r.correct ? '정답' : (r.blank ? '미응답' : '오답')}">${resIco}</span>
          <span class="cbt-rv-badges">${badges.join('')}</span>
          <span class="cbt-rv-prev">${esc(shortStem(q.stem, 46))}</span>
          <span class="cbt-rv-arrow" aria-hidden="true">▼</span>
        </summary>
        <div class="cbt-review-body">
          ${questionDetailHTML(q, r.mine, { resultHtml, mineLabel: '내 답' })}
        </div>
      </details>`;
    }).join('');
  }

  function renderResultActions() {
    const ex = S.result;
    if (!ex) return;
    const rw = $('#resRetryWrong');
    if (rw) {
      const n = ex.rows.filter(r => !r.correct).length;
      rw.textContent = `❌ 이번에 틀린 문제 ${n}문항 다시 풀기`;
      rw.disabled = n === 0;
    }
    const rs = $('#resRetrySame');
    if (rs) {
      if (ex.track === 'wrong') rs.textContent = '🔄 오답 다시 풀기 (오답노트)';
      else rs.textContent = '🔄 같은 회차 다시 풀기';
    }
  }

  function onRetryWrong() {
    const ex = S.result;
    if (!ex) return;
    const qs = sortWrongForExam(ex.rows.filter(r => !r.correct).map(r => r.q));
    if (!qs.length) { toast('틀린 문항이 없어요 🎉'); return; }
    const min = Math.max(5, Math.ceil(qs.length * MIN_PER_Q));
    createExam({
      track: 'wrong', wfilter: null, label: `이번에 틀린 문제 다시 풀기 (${qs.length}문항)`,
      sublabel: `${qs.length}문항 · ${min}분 · 이번 응시 오답만`,
      questions: qs, durationSec: min * 60
    });
  }

  async function onRetrySame() {
    const ex = S.result;
    if (!ex) return;
    try {
      if (ex.track === 'gichul' || ex.track === 'mock') {
        const t = await getTrack(ex.track);
        const r = t.rounds.find(x => x.rd === ex.round);
        if (!r) throw new Error('round');
        const label = ex.track === 'gichul' ? `공식 기출 제${r.rd}회(${r.y})` : `실전 모의고사 제${r.rd}회`;
        createExam({
          track: ex.track, round: r.rd, label,
          sublabel: `${r.count}문항 · 90분 · 과목 40점↑·평균 60점↑`,
          questions: r.qs.slice(), durationSec: 90 * 60
        });
      } else {
        goNotes(S.noteFilter);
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
    renderSetupTracks();
    renderSetupDetail();
    window.scrollTo(0, 0);
  }

  /* ============================================================
     오답노트 화면
     ============================================================ */
  function refreshWrongBanner() {
    const c = wrongCounts();
    const tot = $('#wbTotal');
    if (tot) tot.textContent = `${c.all}문항`;
    $$('#wbChips [data-wfilter]').forEach(b => {
      const f = b.getAttribute('data-wfilter');
      b.classList.toggle('is-on', f === S.noteFilter);
      b.setAttribute('aria-selected', String(f === S.noteFilter));
      const num = b.querySelector('b');
      if (num) num.textContent = String(c[f] || 0);
    });
  }

  function refreshWrongUI() {
    S.wrong = readWrong();
    refreshWrongBanner();
    if (S.screen === 'notes') renderNotes();
    if (S.screen === 'setup' && S.manifest) {
      renderSetupTracks();
      if (S.sel.track === 'wrong') renderWrongDetail($('#setupDetail'));
      updateStartBar();
    }
  }

  function setFilter(f) {
    if (['all', 'sangbeop', 'nongbeop', 'nonghak'].indexOf(f) < 0) f = 'all';
    S.noteFilter = f;
  }

  function goNotes(filter) {
    setFilter(filter || S.noteFilter || 'all');
    S.wrong = readWrong();
    renderNotes();
    showScreen('notes');
    try { history.replaceState(null, '', location.pathname + location.search + '#notes'); } catch (e) { /* 무시 */ }
  }
  function leaveNotes() {
    try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* 무시 */ }
    showScreen('setup');
    renderSetupTracks();
    renderSetupDetail();
  }

  function renderNotes() {
    if (!S.manifest) return;
    S.wrong = readWrong();
    const c = wrongCounts();
    $$('#notesFilter [data-nfilter]').forEach(b => {
      const f = b.getAttribute('data-nfilter');
      b.classList.toggle('is-on', f === S.noteFilter);
      b.setAttribute('aria-selected', String(f === S.noteFilter));
      const num = b.querySelector('b');
      if (num) num.textContent = String(c[f] || 0);
    });
    const items = wrongList(S.noteFilter);
    const flName = S.noteFilter === 'all' ? '전체' : (SUBJ_SHORT_ICON[S.noteFilter] || S.noteFilter);
    const listEl = $('#notesList');
    const emptyEl = $('#notesEmpty');
    const cntEl = $('#notesCount');
    const retryBtn = $('#notesRetryBtn');
    const clearBtn = $('#notesClearBtn');
    const min = items.length ? Math.max(5, Math.ceil(items.length * MIN_PER_Q)) : 0;
    if (cntEl) {
      cntEl.textContent = S.noteFilter === 'all'
        ? `전체 ${items.length}문항 · 최근에 틀린 순`
        : `${flName} ${items.length}문항 / 전체 ${c.all}문항 · 최근에 틀린 순`;
    }
    if (retryBtn) {
      retryBtn.textContent = items.length ? `▶ ${flName} 오답 ${items.length}문항 다시 풀기 (${min}분)` : `▶ ${flName} 오답 다시 풀기`;
      retryBtn.disabled = items.length === 0;
    }
    if (clearBtn) clearBtn.disabled = c.all === 0;
    if (emptyEl) emptyEl.hidden = items.length > 0;
    if (!listEl) return;
    listEl.innerHTML = items.map(x => {
      const m = subjMeta(x.subject);
      const pageChip = x.pageRef ? `<span class="cbt-note-page">${esc(pageText(x))}</span>` : '';
      const wc = (x.wrongCount || 1) > 1 ? `<span class="cbt-note-wc">${x.wrongCount}회 틀림</span>` : '';
      return `<details class="cbt-note-item" data-key="${esc(x.key)}">
        <summary>
          <span class="cbt-note-subj">${esc(m.icon || '')} ${esc(SUBJ_SHORT[x.subject] || x.subject)}</span>
          <span class="cbt-note-origin">${esc(originText(x))}</span>
          ${wc}
          ${pageChip}
          <span class="cbt-rv-arrow" aria-hidden="true">▼</span>
          <span class="cbt-note-prev">${esc(shortStem(x.stem, 80))}</span>
        </summary>
        <div class="cbt-review-body">
          ${questionDetailHTML(x, x.lastMyAnswer || null, { mineLabel: '지난 내 답' })}
          <p class="cbt-rv-src">최근 틀린 시각: ${esc(fmtDate(x.lastWrongAt))}${x.lastLabel ? ' · ' + esc(x.lastLabel) : ''}</p>
          <div class="cbt-note-actions">
            <button type="button" class="cbt-btn cbt-btn-primary cbt-btn-sm" data-note-retry="${esc(x.key)}">이 문항만 다시 풀기</button>
            <button type="button" class="cbt-btn cbt-btn-ghost cbt-btn-sm" data-note-remove="${esc(x.key)}">오답노트에서 제거</button>
          </div>
        </div>
      </details>`;
    }).join('');
  }

  function startWrongExam(items, label) {
    const qs = sortWrongForExam(items);
    if (!qs.length) return;
    const min = Math.max(2, Math.ceil(qs.length * MIN_PER_Q));
    createExam({
      track: 'wrong', wfilter: null, label,
      sublabel: `${qs.length}문항 · ${Math.max(5, min)}분 · 오답 다시 풀기`,
      questions: qs, durationSec: Math.max(5, min) * 60
    });
  }

  function onNotesClick(e) {
    const rf = e.target.closest('[data-note-retry]');
    if (rf) {
      const key = rf.getAttribute('data-note-retry');
      const item = wrongList('all').find(x => x.key === key);
      if (item) startWrongExam([item], '오답 1문항 다시 풀기');
      return;
    }
    const rm = e.target.closest('[data-note-remove]');
    if (rm) {
      const key = rm.getAttribute('data-note-remove');
      removeWrongKeys([key]);
      S.wrong = readWrong();
      renderNotes();
      refreshWrongBanner();
      toast('오답노트에서 제거했어요 ✅');
    }
  }

  function requestClearNotes() {
    const c = wrongCounts();
    if (!c.all) return;
    openConfirm({
      ico: '🗑', title: '오답노트 비우기',
      text: `오답노트의 ${c.all}문항을 모두 지울까요? 지운 문항은 되돌릴 수 없어요.`,
      okText: '모두 지우기', okClass: 'cbt-btn-submit', cancelText: '취소',
      onOk: () => {
        writeWrong({ v: 1, items: [], updatedAt: Date.now() });
        renderNotes();
        refreshWrongBanner();
        toast('오답노트를 비웠어요');
      }
    });
  }

  /* ============================================================
     URL 파라미터 · 해시
     ============================================================ */
  function applyUrlParams() {
    const p = new URLSearchParams(location.search);
    const tr = p.get('track');
    const rd = parseInt(p.get('round') || '', 10);
    const fl = p.get('filter');
    if (fl) setFilter(fl);
    if (tr === 'gichul' || tr === 'mock') S.sel.track = tr;
    if (isFinite(rd) && rd >= 1) {
      if (!S.sel.track) S.sel.track = 'mock';
      S.sel.round = rd;
      S.autoRound = rd;
    }
    if (p.get('autostart') === '1') S.autoStart = true;
  }

  /* ============================================================
     이벤트
     ============================================================ */
  function bindEvents() {
    /* 설정 화면 */
    const tw = $('#setupTracks');
    if (tw) tw.addEventListener('click', e => {
      const b = e.target.closest('.cbt-track-card[data-track]');
      if (b && !b.disabled) selectTrack(b.getAttribute('data-track'));
    });
    const dw = $('#setupDetail');
    if (dw) dw.addEventListener('click', e => {
      if (e.target.closest('[data-detail-retry]')) { renderSetupDetail(); return; }
      const r = e.target.closest('[data-round]');
      if (r) {
        S.sel.round = Number(r.getAttribute('data-round'));
        renderRoundDetail(dw);
        updateStartBar();
        return;
      }
      const wf = e.target.closest('[data-wfilter-setup]');
      if (wf) {
        setFilter(wf.getAttribute('data-wfilter-setup'));
        renderWrongDetail(dw);
        refreshWrongBanner();
        updateStartBar();
      }
    });
    const wb = $('#wrongBanner');
    if (wb) wb.addEventListener('click', e => {
      const chip = e.target.closest('[data-wfilter]');
      if (chip) { goNotes(chip.getAttribute('data-wfilter')); return; }
      if (e.target.closest('#wbOpenNotes')) goNotes(S.noteFilter);
    });
    const sb = $('#cbtStartBtn');
    if (sb) sb.addEventListener('click', onStartClick);
    const retry = $('#setupRetryBtn');
    if (retry) retry.addEventListener('click', () => loadManifestAndRender());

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
    const jump = $('#cbtJumpBtn');
    if (jump) jump.addEventListener('click', jumpToUnanswered);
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
    const pb = $('#pauseBack');
    if (pb) pb.addEventListener('click', resumeExam);

    /* 확인 모달 */
    const cfOk = $('#cfOk');
    if (cfOk) cfOk.addEventListener('click', onConfirmOk);
    const cfCancel = $('#cfCancel');
    if (cfCancel) cfCancel.addEventListener('click', closeConfirm);
    const cfm = $('#confirmModal');
    if (cfm) cfm.addEventListener('click', e => { if (e.target.closest('[data-cf-cancel]')) closeConfirm(); });

    /* 결과 화면 */
    const sbx = $('#resSaveBox');
    if (sbx) sbx.addEventListener('click', onSaveBoxClick);
    const rw = $('#resRetryWrong');
    if (rw) rw.addEventListener('click', onRetryWrong);
    const rs = $('#resRetrySame');
    if (rs) rs.addEventListener('click', onRetrySame);
    const bs = $('#resBackSetup');
    if (bs) bs.addEventListener('click', onBackSetup);
    const ron = $('#resOpenNotes');
    if (ron) ron.addEventListener('click', () => goNotes('all'));

    /* 오답노트 화면 */
    const nb = $('#notesBack');
    if (nb) nb.addEventListener('click', leaveNotes);
    const nf = $('#notesFilter');
    if (nf) nf.addEventListener('click', e => {
      const b = e.target.closest('[data-nfilter]');
      if (!b) return;
      setFilter(b.getAttribute('data-nfilter'));
      renderNotes();
      refreshWrongBanner();
    });
    const nr = $('#notesRetryBtn');
    if (nr) nr.addEventListener('click', () => {
      const items = wrongList(S.noteFilter);
      if (!items.length) { toast('이 범위의 오답이 없어요'); return; }
      const fl = S.noteFilter === 'all' ? '전체' : SUBJ_SHORT[S.noteFilter];
      startWrongExam(items, `오답 다시 풀기 (${fl})`);
    });
    const nc = $('#notesClearBtn');
    if (nc) nc.addEventListener('click', requestClearNotes);
    const nl = $('#notesList');
    if (nl) nl.addEventListener('click', onNotesClick);

    /* 키보드 */
    document.addEventListener('keydown', e => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (!$('#confirmModal').hidden) {
        if (e.key === 'Escape') closeConfirm();
        return;
      }
      const ex = S.exam;
      if (!ex || ex.finished || S.result) return;
      if (S.screen !== 'exam') return;
      if (!$('#pauseModal').hidden) return;
      const tag = (document.activeElement && document.activeElement.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      if (/^[1-4]$/.test(e.key)) {
        const ci = parseInt(e.key, 10) - 1;
        const q = ex.questions[ex.idx];
        if (q && ci < q.choices.length) { e.preventDefault(); selectChoice(ci); }
      } else if (e.key === 'ArrowLeft') { e.preventDefault(); goTo(ex.idx - 1); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); goTo(ex.idx + 1); }
      else if (e.key === 'f' || e.key === 'F') { e.preventDefault(); toggleFlag(); }
    });

    /* 다른 탭에서 오답노트가 바뀌면 동기화 */
    window.addEventListener('storage', e => {
      if (e.key === WRONG_KEY) {
        S.wrong = readWrong();
        if (S.screen === 'setup' || S.screen === 'notes') refreshWrongUI();
      }
    });
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) {
        if (S.exam && !S.exam.finished) tick();
      }
    });
    window.addEventListener('pagehide', saveActive);
    window.addEventListener('hashchange', () => {
      if (location.hash === '#notes' && S.screen !== 'notes') goNotes(S.noteFilter);
      else if (location.hash !== '#notes' && S.screen === 'notes') leaveNotes();
    });
  }

  /* ============================================================
     부팅
     ============================================================ */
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
      if (src) {
        const g = data.stats.gichul, m = data.stats.mock;
        src.textContent = `공식 기출 ${fmtNum(g.count)}문항 (제1~${g.rounds}회 · 2015~2026) · 실전 모의고사 ${fmtNum(m.count)}문항 (제1~${m.rounds}회) · 100% 무료 · 로그인 없음 · 기기(브라우저)에만 저장`;
      }
      if (steps) steps.hidden = false;
      if (bar) bar.hidden = false;
      refreshWrongBanner();
      renderSetupTracks();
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
        { key: 'review', container: '#resReviewList', item: '.cbt-review-item', barLabel: '▶ 결과 해설 전체 연속 듣기' },
        { key: 'notes', container: '#notesList', item: '.cbt-note-item', barLabel: '▶ 오답 전체 연속 듣기' }
      ],
      text: {
        stem: '.cbt-rv-stem',
        passage: '.cbt-rv-passage',
        answer: '.cbt-rv-ansline',
        explain: '.cbt-rv-note.is-ex, .cbt-rv-note.is-ans, .cbt-rv-note.is-law, .cbt-rv-note.is-sol'
      }
    });
  }

  async function boot() {
    mountVoiceExplain();
    S.wrong = readWrong();
    bindEvents();
    await loadManifestAndRender();
    if (S.manifest) {
      if (location.hash === '#notes') { goNotes(S.noteFilter); return; }
      /* 📝 목차 클릭(?autostart=1)은 이전에 남은 진행중 시험 복원보다 우선 — 누르면 그 회차 바로 시작 (2026-12-31) */
      if (!S.autoStart && tryRestore()) return;
    }
    showScreen('setup');
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
