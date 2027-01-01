/* ============================================================================
   금융자격증4종 합격 캠퍼스 — 🧰 수험생 5대 도구  pass-tools.js  (2026-12-26)
   ----------------------------------------------------------------------------
   kofia/index.html 독립 모듈 (짝꿍 파일 assets/pass-tools.css)
     ① 🌙 다크/야간 모드 + 🔠 글자크기 3단계(기본/크게/아주 크게)
        — localStorage kofia.tools.prefs.v1 · 첫 화면·상세 뷰·용어·암기노트·독립 학습 모드 모두 반영
     ② 🔎 통합 키워드 검색 — data/terms-1000.json(1,000용어) + data/blank-400.json(400 암기노트) 지연 로드
        — 자격증 필터(전체/펀드/증권/파생/투운사) · 결과에서 바로 뜻·계산식·암기노트·요약집 쪽수 확인
     ③ ⭐ 별표(북마크) · 모아보기 · 바로 복습 — localStorage kofia.tools.marks.v1
     ④ 📊 출제·키워드 요약 모아보기 — 실제 탑재 데이터에서 직접 집계(허위·추정 0)
     ⑤ 🔁 유사 용어/문제 추천 3개 — 토큰 겹침(Jaccard) + 같은 자격증·영역 가점 (pass/assets/similar.js 방식 경량 이식)

   · 기존 kofia/app.js 는 수정하지 않는다. (용어 팝업은 app.js 의 .kf-term-link[data-term-id] 위임 클릭을 그대로 이용)
   · 모든 서버 요청은 같은 출처(./data/)만 — 외부 전송 0 · 쿠키 0
   · 클래스 접두사 kft- 로 기존 화면 스타일과 격리
   ========================================================================== */
(function () {
  'use strict';
  if (window.__kofiaPassTools) return;
  window.__kofiaPassTools = true;

  var PREFS_KEY = 'kofia.tools.prefs.v1';
  var MARKS_KEY = 'kofia.tools.marks.v1';
  var TERMS_URL = 'data/terms-1000.json';
  var BLANK_URL = 'data/blank-400.json?v=20261231b';
  var V = '?v=kftools1226a';

  var CERT_KEYS = ['fund', 'sec', 'der', 'cim'];
  var CERT = {
    fund: { key: 'fund', name: '펀드', icon: '💰' },
    sec: { key: 'sec', name: '증권', icon: '📈' },
    der: { key: 'der', name: '파생', icon: '⚡' },
    cim: { key: 'cim', name: '투운사', icon: '🏆' }
  };
  var PREFIX = { fund: 'F', sec: 'S', deriv: 'D', cim: 'C' };
  var FONT_LABEL = { base: '기본', lg: '크게', xl: '아주' };
  var FONT_NAME = { base: '기본', lg: '크게', xl: '아주 크게' };
  var FONT_NEXT = { base: 'lg', lg: 'xl', xl: 'base' };
  var SUGGEST = ['듀레이션', '샤프지수', '델타', 'VaR', '집합투자기구', '채권', '옵션', '펀드'];

  /* 사이트에 안내된 출간·문항 수(유료 PDF · kofia/app.js BOOK_INFO·MOCK_STRIP 과 동일 값) */
  var BOOK_PAGES = { fund: '182쪽', sec: '196쪽', der: '198쪽', cim: '312쪽(3권)' };
  var MOCK = {
    fund: { rounds: 15, q: 1500 }, sec: { rounds: 15, q: 1500 },
    der: { rounds: 15, q: 1500 }, cim: { rounds: 20, q: 2000 }
  };

  /* ---------- 유틸 ---------- */
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function escBr(s) { return esc(s).replace(/\n/g, '<br>'); }
  function loadJSON(k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function saveJSON(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode */ } }
  function fmtNum(n) { return Number(n || 0).toLocaleString('ko-KR'); }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function normQ(s) { return String(s == null ? '' : s).toLowerCase().replace(/\s+/g, ' ').trim(); }
  function shorten(s, n) { s = String(s == null ? '' : s); return s.length > n ? s.slice(0, n - 1) + '…' : s; }
  function stars(n) { var s = ''; for (var i = 1; i <= 5; i++) s += i <= n ? '★' : '☆'; return s; }
  function uniq(arr) { var o = {}, out = []; arr.forEach(function (v) { if (v && !o[v]) { o[v] = 1; out.push(v); } }); return out; }

  var toastTimer = null;
  function toast(msg, ms) {
    var t = document.getElementById('kftToast');
    if (!t) {
      t = document.createElement('div'); t.id = 'kftToast'; t.className = 'kft-toast';
      t.setAttribute('role', 'status'); t.setAttribute('aria-live', 'polite');
      document.body.appendChild(t);
    }
    t.textContent = msg;
    t.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('show'); }, ms || 1900);
  }

  /* ================= 1) 환경설정 — 다크 · 글자크기 ================= */
  var PREFS = loadJSON(PREFS_KEY, null);
  if (!PREFS || typeof PREFS !== 'object') PREFS = {};
  PREFS.dark = !!PREFS.dark;
  PREFS.font = (PREFS.font === 'lg' || PREFS.font === 'xl') ? PREFS.font : 'base';

  function savePrefs() { PREFS.v = 1; saveJSON(PREFS_KEY, PREFS); }

  function applyPrefs() {
    var root = document.documentElement;
    root.setAttribute('data-theme', PREFS.dark ? 'dark' : 'light');
    root.setAttribute('data-kftfont', PREFS.font);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', PREFS.dark ? '#0A1512' : '#0D3B34');
    $$('[data-kft-act="dark"]').forEach(function (b) {
      b.setAttribute('aria-pressed', String(PREFS.dark));
      b.setAttribute('aria-label', PREFS.dark ? '라이트(낮) 모드로 바꾸기' : '다크(야간) 모드 켜기');
      var ic = b.querySelector('[data-kft-dark-ico]'); if (ic) ic.textContent = PREFS.dark ? '☀️' : '🌙';
      var tx = b.querySelector('[data-kft-dark-tx]'); if (tx) tx.textContent = PREFS.dark ? '라이트' : '다크';
    });
    $$('[data-kft-act="font"]').forEach(function (b) {
      b.setAttribute('aria-label', '글자크기 조절 — 현재 ' + FONT_NAME[PREFS.font] + ' (누르면 다음 단계)');
      var tx = b.querySelector('[data-kft-font-tx]'); if (tx) tx.textContent = FONT_LABEL[PREFS.font];
    });
  }
  function toggleDark() {
    PREFS.dark = !PREFS.dark; savePrefs(); applyPrefs();
    toast(PREFS.dark ? '🌙 다크(야간) 모드 — 밤에도 눈이 편해요' : '☀️ 라이트(낮) 모드');
  }
  function cycleFont() {
    PREFS.font = FONT_NEXT[PREFS.font] || 'base'; savePrefs(); applyPrefs();
    toast('🔠 글자크기 — ' + FONT_NAME[PREFS.font] + ' (' + ({ base: '100%', lg: '112%', xl: '124%' }[PREFS.font]) + ')');
  }

  /* ================= 2) 별표 저장소 ================= */
  var MARKS = loadJSON(MARKS_KEY, null);
  if (!MARKS || typeof MARKS !== 'object' || !MARKS.items || typeof MARKS.items !== 'object') MARKS = { v: 1, items: {}, updatedAt: 0 };

  function markKey(type, id) { return type + ':' + id; }
  function isMarked(key) { return !!MARKS.items[key]; }
  function markCount() { return Object.keys(MARKS.items).length; }
  function saveMarks() { MARKS.v = 1; MARKS.updatedAt = Date.now(); saveJSON(MARKS_KEY, MARKS); }

  function updateMarkCounts() {
    var n = markCount();
    $$('[data-kft-mark-count]').forEach(function (el) { el.textContent = String(n); });
    var tab = document.querySelector('#kftTabMarks');
    if (tab) tab.innerHTML = '⭐ 별표 <small>' + n + '</small>';
  }

  function paintStarBtn(btn, on) {
    btn.classList.toggle('on', on);
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    btn.setAttribute('aria-label', on ? '별표 해제' : '별표 저장');
    btn.setAttribute('title', on ? '별표 해제' : '별표 저장');
    btn.textContent = on ? '★' : '☆';
  }

  function toggleMark(key, srcBtn) {
    if (!key) return;
    var on;
    if (MARKS.items[key]) { on = false; delete MARKS.items[key]; }
    else { on = true; MARKS.items[key] = { at: Date.now() }; }
    saveMarks();
    $$('[data-kft-act="star"][data-key="' + cssEsc(key) + '"]').forEach(function (b) { paintStarBtn(b, on); });
    updateMarkCounts();
    if (SHEET.open) {
      if (SHEET.mode === 'marks') { paintSheet(false); }
      else if (SHEET.mode === 'review') { /* 버튼 상태만 */ }
      else if (SHEET.mode === 'detail') { /* 버튼 상태만 */ }
    }
    toast(on ? '⭐ 별표 저장 — 모아보기에서 바로 복습해요' : '☆ 별표 해제', 1300);
    void srcBtn;
  }

  function cssEsc(s) { return String(s).replace(/["\\]/g, '\\$&'); }

  /* ================= 3) 데이터 — 1,000용어 + 400 암기노트 지연 로드 ================= */
  var DB = { terms: [], blanks: [], byKey: {}, ready: false, loading: null, err: '' };
  var MENTIONS = [];
  var SIMCACHE = {};
  var STOP = {};
  '은 는 이 가 을 를 의 에 와 과 도 로 으로 로서 및 또는 등 때 수 것 있다 이다 한다 하는 되는 위한 대해 따라 그런 어떤 모든 각 두 세 한 없다 아니다 이란 즉 의한 관한 대한 통해 위해 보다 처럼 같은 다른 이러한 그러한'.split(' ').forEach(function (w) { STOP[w] = 1; });

  function words(s) {
    return String(s == null ? '' : s).toLowerCase().replace(/[^0-9a-z가-힣]+/g, ' ').split(' ')
      .filter(function (w) { return w.length >= 2 && !STOP[w]; });
  }
  function toTokenMap(str) {
    var m = Object.create(null);
    words(str).forEach(function (w) { m[w] = 1; });
    var base = String(str == null ? '' : str).replace(/\s*\([^)]*\)\s*/g, '').replace(/[\s\/·]+/g, '');
    for (var i = 0; i < base.length - 1; i++) {
      var bg = base.slice(i, i + 2);
      if (/^[가-힣]{2}$/.test(bg)) m['#' + bg] = 1;
    }
    return m;
  }
  function jaccard(a, b) {
    var ka = Object.keys(a), kb = Object.keys(b);
    if (!ka.length || !kb.length) return 0;
    var small = ka, big = b;
    if (ka.length > kb.length) { small = kb; big = a; }
    var inter = 0;
    for (var i = 0; i < small.length; i++) if (big[small[i]]) inter++;
    return inter / (ka.length + kb.length - inter);
  }

  function parseBlankQ(q) {
    var parts = [], re = /\[\[([^\]]+)\]\]/g, last = 0, m, s = String(q || '');
    while ((m = re.exec(s))) {
      if (m.index > last) parts.push({ t: 'text', v: s.slice(last, m.index) });
      var answers = m[1].split('|').map(function (a) { return a.trim(); });
      parts.push({ t: 'blank', v: answers[0], answers: answers });
      last = re.lastIndex;
    }
    if (last < s.length) parts.push({ t: 'text', v: s.slice(last) });
    return parts;
  }

  function buildMentions(terms) {
    var arr = [], seen = Object.create(null);
    terms.forEach(function (x) {
      var names = [x.t, x.t.replace(/\s*\([^)]*\)\s*/g, ' ').trim(), x.t.replace(/\s*\([^)]*\)\s*/g, '').trim()];
      x.t.split('/').forEach(function (p) { names.push(p.replace(/\s*\([^)]*\)\s*/g, ' ').trim()); });
      names.forEach(function (n) {
        var low = String(n || '').toLowerCase().trim();
        if (low.length < 2) return;
        var k = low + '|' + x.id; if (seen[k]) return; seen[k] = 1;
        arr.push({ low: low, term: x });
      });
      (x.aliases || []).forEach(function (a) {
        var low = String(a || '').toLowerCase().trim();
        if (low.length >= 3 && /^[a-z0-9]+$/.test(low)) { var k = low + '|' + x.id; if (!seen[k]) { seen[k] = 1; arr.push({ low: low, term: x }); } }
      });
    });
    arr.sort(function (a, b) { return b.low.length - a.low.length; });
    return arr;
  }

  function buildDB(termsRaw, blankRaw) {
    var list = Array.isArray(termsRaw) ? termsRaw : (termsRaw && termsRaw.terms) || [];
    var cnt = { fund: 0, sec: 0, der: 0, cim: 0 };
    var terms = [], blanks = [], byKey = {};
    list.forEach(function (raw) {
      if (!raw || !raw.id || !raw.term) return;
      var subj = String(raw.subj || 'fund');
      var key = subj === 'deriv' ? 'der' : subj;
      if (!CERT[key]) key = 'fund';
      cnt[key]++;
      var x = {
        type: 'term', id: String(raw.id), s: key,
        t: String(raw.term).trim(), en: String(raw.abbr || '').trim(),
        aliases: Array.isArray(raw.aliases) ? raw.aliases.slice() : [],
        area: String(raw.tag || '').trim(),
        def: String(raw.def || '').trim(), formula: String(raw.formula || '').trim(),
        trap: String(raw.trap || '').trim(), law: String(raw.law || '').trim(),
        ref: (PREFIX[subj] || 'F') + '-' + pad2(cnt[key])
      };
      x.nameTok = toTokenMap(x.t + ' ' + x.en + ' ' + x.aliases.join(' ') + ' ' + x.area);
      x.bodyTok = toTokenMap(x.def + ' ' + x.formula + ' ' + x.trap.slice(0, 140));
      x.hay = normQ([x.t, x.en, x.aliases.join(' '), x.area, x.def, x.formula, x.trap, x.law, x.ref].join(' '));
      terms.push(x); byKey[markKey('t', x.id)] = x;
    });
    var bList = Array.isArray(blankRaw) ? blankRaw : (blankRaw && blankRaw.items) || [];
    bList.forEach(function (raw) {
      if (!raw || !raw.id || !raw.q) return;
      var s = String(raw.s || 'fund'); if (!CERT[s]) s = 'fund';
      var parts = parseBlankQ(String(raw.q));
      var qPlain = parts.map(function (p) { return p.v; }).join('');
      var x = {
        type: 'blank', id: String(raw.id), s: s, area: String(raw.area || '').trim(),
        diff: String(raw.diff || ''), star: Math.max(1, Math.min(5, parseInt(raw.star, 10) || 3)),
        q: String(raw.q), parts: parts, qPlain: qPlain,
        hint: String(raw.hint || ''), ex: String(raw.ex || ''),
        code: String(raw.code || ''), vol: raw.vol || null,
        page: (typeof raw.page === 'number' ? raw.page : null)
      };
      x.ref = x.code + (x.page ? (' p.' + pad2(x.page)) : '');
      x.nameTok = toTokenMap(qPlain.slice(0, 70) + ' ' + x.area);
      x.bodyTok = toTokenMap(x.hint + ' ' + x.ex);
      x.hay = normQ([raw.q, qPlain, x.hint, x.ex, x.area, x.code].join(' '));
      blanks.push(x); byKey[markKey('b', x.id)] = x;
    });
    DB.terms = terms; DB.blanks = blanks; DB.byKey = byKey; DB.ready = true;
    MENTIONS = buildMentions(terms);
    SIMCACHE = {};
  }

  function ensureData() {
    if (DB.ready) return Promise.resolve(DB);
    if (DB.loading) return DB.loading;
    DB.err = '';
    var pT = fetch(TERMS_URL, { credentials: 'same-origin' }).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); });
    var pB = fetch(BLANK_URL, { credentials: 'same-origin' }).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); });
    DB.loading = Promise.all([pT, pB]).then(function (res) {
      buildDB(res[0], res[1]);
      DB.loading = null;
      return DB;
    }).catch(function (err) {
      DB.loading = null; DB.err = String((err && err.message) || err);
      throw err;
    });
    return DB.loading;
  }

  /* ================= 4) 검색 · 유사도 ================= */
  function hl(text, toks) {
    var s = String(text == null ? '' : text);
    if (!toks || !toks.length) return esc(s);
    var pat = toks.slice().sort(function (a, b) { return b.length - a.length; })
      .map(function (t) { return t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).filter(Boolean).join('|');
    if (!pat) return esc(s);
    var re = new RegExp(pat, 'ig'), out = '', last = 0, m, guard = 0;
    while ((m = re.exec(s)) && guard++ < 500) {
      if (!m[0]) { re.lastIndex++; continue; }
      if (m.index > last) out += esc(s.slice(last, m.index));
      out += '<mark class="kft-hl">' + esc(m[0]) + '</mark>';
      last = m.index + m[0].length;
    }
    if (last < s.length) out += esc(s.slice(last));
    return out;
  }

  function blankQHTML(x, reveal, toks) {
    return x.parts.map(function (p) {
      if (p.t === 'text') return hl(p.v, toks);
      if (reveal) return '<mark class="kft-ans">' + hl(p.v, toks) + '</mark>';
      var hit = false;
      if (toks && toks.length) {
        hit = toks.some(function (t) {
          return p.answers.some(function (a) { return a.toLowerCase().indexOf(t) >= 0; });
        });
      }
      if (hit) return '<mark class="kft-ans">' + hl(p.v, toks) + '</mark>';
      return '<span class="kft-bl" aria-label="빈칸">?</span>';
    }).join('');
  }

  function scoreItem(it, ql, toks) {
    var sc = 0, title;
    if (it.type === 'term') {
      title = normQ(it.t);
      if (title === ql) sc += 220;
      else if (title.indexOf(ql) === 0) sc += 100;
      else if (title.indexOf(ql) >= 0) sc += 70;
      if (it.en && normQ(it.en).indexOf(ql) >= 0) sc += 45;
      var al = normQ(it.aliases.join(' '));
      if (al && al.indexOf(ql) >= 0) sc += 45;
      if (normQ(it.area).indexOf(ql) >= 0) sc += 20;
      sc += 6;
    } else {
      title = normQ(it.qPlain);
      if (title.indexOf(ql) >= 0) sc += 40;
      if (normQ(it.area).indexOf(ql) >= 0) sc += 18;
      sc += it.star * 3;
    }
    return sc;
  }

  function searchAll(q, cert) {
    var ql = normQ(q);
    if (!ql) return [];
    var toks = ql.split(' ').filter(Boolean);
    var res = [];
    function test(it) {
      if (cert && cert !== 'all' && it.s !== cert) return;
      for (var i = 0; i < toks.length; i++) if (it.hay.indexOf(toks[i]) < 0) return;
      res.push({ it: it, sc: scoreItem(it, ql, toks) });
    }
    DB.terms.forEach(test); DB.blanks.forEach(test);
    res.sort(function (a, b) {
      return (b.sc - a.sc) || ((a.it.type === b.it.type) ? (a.it.id < b.it.id ? -1 : 1) : (a.it.type === 'term' ? -1 : 1));
    });
    return res.map(function (z) { return z.it; });
  }

  function simTerms(x, n, excludeKey) {
    var out = [];
    DB.terms.forEach(function (y) {
      if (y.id === x.id) return;
      if (excludeKey && markKey('t', y.id) === excludeKey) return;
      var s = 1.0 * jaccard(x.nameTok, y.nameTok) + 0.5 * jaccard(x.bodyTok, y.bodyTok)
        + (y.s === x.s ? 0.22 : 0) + (y.area === x.area ? 0.12 : 0)
        + ((y.t.indexOf(x.t) >= 0 || x.t.indexOf(y.t) >= 0) ? 0.3 : 0);
      out.push({ it: y, s: s });
    });
    out.sort(function (a, b) { return b.s - a.s; });
    return out.slice(0, n).map(function (z) { return z.it; });
  }
  function simBlanks(x, n) {
    var out = [];
    DB.blanks.forEach(function (y) {
      if (y.id === x.id) return;
      var s = 1.0 * jaccard(x.nameTok, y.nameTok) + 0.5 * jaccard(x.bodyTok, y.bodyTok)
        + (y.s === x.s ? 0.2 : 0) + (y.area === x.area ? 0.12 : 0) + y.star * 0.01;
      out.push({ it: y, s: s });
    });
    out.sort(function (a, b) { return b.s - a.s; });
    return out.slice(0, n).map(function (z) { return z.it; });
  }
  function termNamesFor(x) {
    var arr = [x.t, x.t.replace(/\s*\([^)]*\)\s*/g, ' ').trim(), x.t.replace(/\s*\([^)]*\)\s*/g, '').trim()];
    x.t.split('/').forEach(function (p) { arr.push(p.replace(/\s*\([^)]*\)\s*/g, ' ').trim()); });
    (x.aliases || []).forEach(function (a) { if (String(a).length >= 2) arr.push(a); });
    return uniq(arr.map(function (s) { return s.toLowerCase().trim(); }).filter(function (s) { return s.length >= 2; }));
  }
  function blanksMentioning(x, limit) {
    var names = termNamesFor(x), out = [];
    DB.blanks.forEach(function (b) {
      var txt = (b.qPlain + ' ' + b.ex + ' ' + b.hint).toLowerCase(), hit = 0;
      names.forEach(function (n) { if (txt.indexOf(n) >= 0) hit++; });
      if (!hit) return;
      out.push({ it: b, s: hit * 10 + b.star + (b.s === x.s ? 2 : 0) });
    });
    out.sort(function (a, b) { return b.s - a.s; });
    return out.slice(0, limit).map(function (z) { return z.it; });
  }
  function findMentionedTerms(text, limit, excludeId) {
    var low = String(text || '').toLowerCase(), out = [], seen = {};
    for (var i = 0; i < MENTIONS.length && out.length < limit; i++) {
      var m = MENTIONS[i];
      if (seen[m.term.id] || m.term.id === excludeId) continue;
      if (low.indexOf(m.low) >= 0) { seen[m.term.id] = 1; out.push(m.term); }
    }
    return out;
  }
  function wrapSim(x) {
    var c = CERT[x.s] || CERT.fund;
    if (x.type === 'term') {
      return { type: 'term', id: x.id, key: markKey('t', x.id), title: x.t + (x.en ? ' (' + x.en + ')' : ''), sub: '📖 용어 · ' + c.icon + ' ' + c.name + ' · ' + x.area + ' · #' + x.ref };
    }
    return { type: 'blank', id: x.id, key: markKey('b', x.id), title: shorten(x.qPlain, 46), sub: '📝 암기노트 · ' + c.icon + ' ' + c.name + ' · ' + x.area + ' · ' + x.ref + ' · ' + stars(x.star) };
  }

  function getSimilar(key, limit) {
    limit = limit || 3;
    var ck = key + '|' + limit;
    if (SIMCACHE[ck]) return SIMCACHE[ck];
    var it = DB.byKey[key];
    if (!it) return [];
    var out = [], used = {};
    used[key] = 1;
    function push(z) {
      if (!z) return;
      var k = markKey(z.type === 'term' ? 't' : 'b', z.id);
      if (used[k]) return;
      used[k] = 1;
      if (out.length < limit) out.push(wrapSim(z));
    }
    if (it.type === 'term') {
      var st = simTerms(it, 3), mb = blanksMentioning(it, 2);
      if (mb[0]) push(mb[0]);
      if (st[0]) push(st[0]);
      if (st[1]) push(st[1]);
      if (mb[1]) push(mb[1]);
      if (out.length < limit) simBlanks(it, 3).forEach(push);
      if (out.length < limit) st.slice(2).forEach(push);
    } else {
      var mt = findMentionedTerms(it.qPlain + ' ' + it.ex + ' ' + it.hint, 2, null);
      var sb = simBlanks(it, 3);
      if (mt[0]) push(mt[0]);
      if (sb[0]) push(sb[0]);
      if (mt[1]) push(mt[1]);
      if (sb[1]) push(sb[1]);
      if (out.length < limit) sb.slice(2).forEach(push);
    }
    SIMCACHE[ck] = out;
    return out;
  }

  /* ================= 5) 시트(모달) 엔진 ================= */
  var OV = null, BODY = null, TOP = null;
  var SHEET = {
    open: false, mode: '', parent: 'search', detail: null, stack: [],
    marksFilter: 'all', review: null, lastFocus: null
  };
  var SEARCH = { q: '', cert: 'all', shown: 30 };

  function ensureSheet() {
    if (OV) return OV;
    OV = document.createElement('div');
    OV.className = 'kft-ov'; OV.id = 'kftOv'; OV.hidden = true;
    OV.innerHTML =
      '<div class="kft-sheet" role="dialog" aria-modal="true" aria-labelledby="kftTitle">' +
        '<div class="kft-head">' +
          '<div class="kft-headtx">' +
            '<h2 class="kft-headt" id="kftTitle">🧰 수험생 도구</h2>' +
            '<p class="kft-sub" id="kftSub"></p>' +
          '</div>' +
          '<button type="button" class="kft-x" data-kft-act="close" aria-label="수험생 도구 닫기">✕</button>' +
        '</div>' +
        '<div class="kft-tabs" role="tablist" aria-label="수험생 도구 모드">' +
          '<button type="button" class="kft-tab" role="tab" id="kftTabSearch" data-kft-act="mode" data-mode="search" aria-selected="false">🔎 검색</button>' +
          '<button type="button" class="kft-tab" role="tab" id="kftTabMarks" data-kft-act="mode" data-mode="marks" aria-selected="false">⭐ 별표 <small>0</small></button>' +
          '<button type="button" class="kft-tab" role="tab" id="kftTabStats" data-kft-act="mode" data-mode="stats" aria-selected="false">📊 요약</button>' +
        '</div>' +
        '<div class="kft-top" id="kftTop" hidden></div>' +
        '<div class="kft-body" id="kftBody"></div>' +
      '</div>';
    document.body.appendChild(OV);
    BODY = document.getElementById('kftBody');
    TOP = document.getElementById('kftTop');
    OV.addEventListener('click', function (e) { if (e.target === OV) closeSheet(); });
    return OV;
  }

  function syncSearchCertFromMode() {
    var c = document.body.getAttribute('data-cert');
    SEARCH.cert = (c && CERT[c]) ? c : 'all';
    SEARCH.shown = 30;
  }

  function openSheet(mode) {
    ensureSheet();
    var fresh = !SHEET.open;
    if (fresh) {
      SHEET.open = true; SHEET.lastFocus = document.activeElement;
      OV.hidden = false;
      document.documentElement.classList.add('kft-lock');
      if (mode === 'search' || !mode) syncSearchCertFromMode();
    }
    switchMode(mode || 'search');
    if (fresh) window.requestAnimationFrame(function () { OV.classList.add('show'); });
  }

  function closeSheet() {
    if (!SHEET.open) return;
    SHEET.open = false;
    OV.classList.remove('show');
    document.documentElement.classList.remove('kft-lock');
    window.setTimeout(function () { if (!SHEET.open) OV.hidden = true; }, 160);
    SHEET.detail = null; SHEET.stack = []; SHEET.review = null;
    if (SHEET.lastFocus && SHEET.lastFocus.focus) { try { SHEET.lastFocus.focus({ preventScroll: true }); } catch (e) { } }
  }

  function switchMode(mode) {
    if (mode !== 'search' && mode !== 'marks' && mode !== 'stats') mode = 'search';
    SHEET.mode = mode;
    SHEET.parent = mode;
    SHEET.detail = null; SHEET.stack = []; SHEET.review = null;
    paintSheet(true);
    if (mode === 'search') {
      var inp = document.getElementById('kftQ');
      if (inp) { try { inp.focus({ preventScroll: true }); } catch (e) { } }
    }
  }

  function setHead(title, sub) {
    var t = $('#kftTitle'), s = $('#kftSub');
    if (t) t.textContent = title;
    if (s) s.textContent = sub || '';
  }

  function paintLoading() {
    TOP.hidden = true;
    BODY.innerHTML = '<div class="kft-empty"><span class="kft-empty-ic">⏳</span><b>학습 데이터를 불러오는 중…</b><p>금융용어 1,000 · 무료 암기노트 400선</p></div>';
  }
  function paintLoadError() {
    TOP.hidden = true;
    BODY.innerHTML = '<div class="kft-empty"><span class="kft-empty-ic">⚠️</span><b>데이터를 불러오지 못했습니다</b><p>' + esc(DB.err || '') + '</p><button type="button" class="kft-btn gold" data-kft-act="reload">🔄 다시 불러오기</button></div>';
  }

  function paintSheet(resetScroll) {
    if (!SHEET.open) return;
    if (!DB.ready) {
      var tabMode = SHEET.mode === 'detail' ? SHEET.parent : SHEET.mode;
      $$('#kftOv .kft-tab').forEach(function (t) { t.classList.toggle('on', t.getAttribute('data-mode') === tabMode); t.setAttribute('aria-selected', String(t.getAttribute('data-mode') === tabMode)); });
      setHead('🧰 수험생 도구', '금융용어 1,000 · 무료 암기노트 400선 지연 로드');
      paintLoading();
      ensureData().then(function () {
        if (!SHEET.open) return;
        var m = SHEET.pendingMode || SHEET.mode || 'search'; SHEET.pendingMode = null;
        SHEET.mode = m;
        paintSheet(true);
      }).catch(function () { if (SHEET.open) paintLoadError(); });
      return;
    }
    var activeTab = SHEET.mode === 'detail' ? (SHEET.parent || 'search') : (SHEET.mode === 'review' ? 'marks' : SHEET.mode);
    SHEET.pendingMode = null;
    $$('#kftOv .kft-tab').forEach(function (t) {
      var on = t.getAttribute('data-mode') === activeTab;
      t.classList.toggle('on', on);
      t.setAttribute('aria-selected', String(on));
    });
    updateMarkCounts();
    if (SHEET.mode === 'search') paintSearch();
    else if (SHEET.mode === 'marks') paintMarks();
    else if (SHEET.mode === 'stats') paintStats();
    else if (SHEET.mode === 'detail') paintDetail();
    else if (SHEET.mode === 'review') paintReview();
    if (resetScroll) BODY.scrollTop = 0;
  }

  /* ---------- 5-a) 🔎 검색 ---------- */
  function certChipHTML(s) { var c = CERT[s] || CERT.fund; return '<span class="kft-cert ' + c.key + '">' + c.icon + ' ' + c.name + '</span>'; }
  function starBtnHTML(x) {
    var k = markKey(x.type === 'term' ? 't' : 'b', x.id), on = isMarked(k);
    return '<button type="button" class="kft-star' + (on ? ' on' : '') + '" data-kft-act="star" data-key="' + esc(k) + '" aria-pressed="' + (on ? 'true' : 'false') + '" aria-label="' + (on ? '별표 해제' : '별표 저장') + '" title="' + (on ? '별표 해제' : '별표 저장') + '">' + (on ? '★' : '☆') + '</button>';
  }
  function simRowHTML(x) {
    var sims = getSimilar(markKey(x.type === 'term' ? 't' : 'b', x.id), 2);
    if (!sims.length) return '';
    var h = '<div class="kft-simrow"><span class="kft-simk">🔁 비슷한</span>';
    sims.forEach(function (z) {
      h += '<button type="button" class="kft-simbtn" data-kft-act="sim" data-key="' + esc(z.key) + '"><span aria-hidden="true">' + (z.type === 'term' ? '📖' : '📝') + '</span>' + esc(shorten(z.title, 20)) + '</button>';
    });
    return h + '</div>';
  }
  function termCardHTML(x, toks) {
    return '<article class="kft-card" data-ktype="term" data-key="t:' + esc(x.id) + '">' +
      '<div class="kft-ch">' + certChipHTML(x.s) + '<span class="kft-area">' + esc(x.area) + '</span><span class="kft-ref">📘 요약 #' + esc(x.ref) + '</span>' + starBtnHTML(x) + '</div>' +
      '<button type="button" class="kft-cmain" data-kft-act="open" data-key="t:' + esc(x.id) + '">' +
        '<span class="kft-ti">' + hl(x.t, toks) + (x.en ? ' <small>' + hl(x.en, toks) + '</small>' : '') + '</span>' +
        '<span class="kft-def">' + hl(x.def, toks) + '</span>' +
        (x.formula ? '<span class="kft-fm">🧮 ' + hl(x.formula, toks) + '</span>' : '') +
      '</button>' + simRowHTML(x) + '</article>';
  }
  function blankCardHTML(x, toks) {
    return '<article class="kft-card kft-card-blank" data-ktype="blank" data-key="b:' + esc(x.id) + '">' +
      '<div class="kft-ch"><span class="kft-kind">📝 암기노트</span>' + certChipHTML(x.s) + '<span class="kft-area">' + esc(x.area) + '</span><span class="kft-ref">📘 ' + esc(x.ref) + '</span>' + starBtnHTML(x) + '</div>' +
      '<button type="button" class="kft-cmain" data-kft-act="open" data-key="b:' + esc(x.id) + '">' +
        '<span class="kft-ti"><span class="kft-freq">' + stars(x.star) + '</span> <small>난이도 ' + esc(x.diff) + '</small></span>' +
        '<span class="kft-def">' + blankQHTML(x, false, toks) + '</span>' +
        '<span class="kft-hintline">👆 누르면 정답·해설 · 📘 요약집 ' + esc(x.ref) + '</span>' +
      '</button>' + simRowHTML(x) + '</article>';
  }
  function cardHTML(x, toks) { return x.type === 'term' ? termCardHTML(x, toks) : blankCardHTML(x, toks); }

  function searchTopHTML() {
    var h = '<div class="kft-qrow">' +
      '<span class="kft-qico" aria-hidden="true">🔎</span>' +
      '<input type="search" id="kftQ" class="kft-q" placeholder="용어·약어·설명·암기노트 검색 (예: 듀레이션, VaR)" aria-label="통합 키워드 검색" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" value="' + esc(SEARCH.q) + '">' +
      '<button type="button" class="kft-qx" data-kft-act="qclear" aria-label="검색어 지우기"' + (SEARCH.q ? '' : ' hidden') + '>✕</button>' +
      '</div>';
    h += '<div class="kft-chips" role="group" aria-label="자격증 필터">';
    h += '<button type="button" class="kft-chip' + (SEARCH.cert === 'all' ? ' on' : '') + '" data-kft-act="cert" data-cert="all" aria-pressed="' + (SEARCH.cert === 'all') + '">전체</button>';
    CERT_KEYS.forEach(function (k) {
      var c = CERT[k];
      h += '<button type="button" class="kft-chip' + (SEARCH.cert === k ? ' on' : '') + '" data-kft-act="cert" data-cert="' + k + '" aria-pressed="' + (SEARCH.cert === k) + '">' + c.icon + ' ' + c.name + '</button>';
    });
    h += '</div>';
    h += '<div class="kft-sugs" aria-label="추천 검색어"><span class="kft-sugk">추천</span>';
    SUGGEST.forEach(function (q) {
      h += '<button type="button" class="kft-sug" data-kft-act="suggest" data-q="' + esc(q) + '">' + esc(q) + '</button>';
    });
    h += '</div>';
    return h;
  }

  function paintSearch() {
    setHead('🔎 통합 키워드 검색', '용어 ' + fmtNum(DB.terms.length) + ' + 무료 암기노트 ' + fmtNum(DB.blanks.length) + ' = ' + fmtNum(DB.terms.length + DB.blanks.length) + '항목 · 결과에서 뜻·계산식·암기노트·요약집 쪽수 확인');
    TOP.hidden = false;
    TOP.innerHTML = searchTopHTML();
    BODY.innerHTML = '<div class="kft-out" id="kftOut"></div>';
    paintSearchOut(true);
  }

  function emptySearchHTML() {
    return '<div class="kft-empty"><span class="kft-empty-ic">🔎</span><b>용어·설명·암기노트를 한 번에 검색</b>' +
      '<p>금융용어 <b>' + fmtNum(DB.terms.length) + '</b>개 + 무료 암기노트 <b>' + fmtNum(DB.blanks.length) + '</b>문항에서 찾습니다.<br>예: <i>듀레이션</i>, <i>샤프지수</i>, <i>델타</i>, <i>VaR</i>, <i>펀드</i> — 위 추천 검색어를 눌러도 됩니다.</p></div>';
  }

  function paintSearchOut(resetShown) {
    var out = $('#kftOut'); if (!out) return;
    if (resetShown) SEARCH.shown = 30;
    var q = SEARCH.q.trim();
    if (!q) { out.innerHTML = emptySearchHTML(); return; }
    var toks = normQ(q).split(' ').filter(Boolean);
    var res = searchAll(q, SEARCH.cert);
    var certTxt = SEARCH.cert === 'all' ? '' : (' · ' + (CERT[SEARCH.cert].icon + ' ' + CERT[SEARCH.cert].name) + '만');
    var h = '<p class="kft-count" role="status">🔎 <b>' + esc(q) + '</b> 검색 결과 <b>' + fmtNum(res.length) + '</b>건' + esc(certTxt) + '</p>';
    if (!res.length) {
      h += '<div class="kft-empty"><span class="kft-empty-ic">🤔</span><b>검색 결과가 없습니다</b><p>다른 키워드로 찾아보거나 자격증 필터를 <b>전체</b>로 바꿔 보세요.</p></div>';
      out.innerHTML = h; return;
    }
    var shown = Math.min(res.length, SEARCH.shown);
    h += '<div class="kft-list">';
    for (var i = 0; i < shown; i++) h += cardHTML(res[i], toks);
    h += '</div>';
    if (shown < res.length) {
      h += '<div class="kft-morewrap"><button type="button" class="kft-more" data-kft-act="more">더 보기 +30 <small>(남은 ' + fmtNum(res.length - shown) + '건)</small></button></div>';
    }
    out.innerHTML = h;
  }

  /* ---------- 5-b) 📖 상세 (원탭 이어서 학습) ---------- */
  function openDetail(key, push) {
    if (!DB.byKey[key]) return;
    if (push !== false && SHEET.mode === 'detail' && SHEET.detail) SHEET.stack.push(SHEET.detail);
    SHEET.mode = 'detail'; SHEET.detail = key;
    paintSheet(true);
    BODY.scrollTop = 0;
  }
  function detailBack() {
    if (SHEET.stack.length) { SHEET.detail = SHEET.stack.pop(); paintSheet(true); BODY.scrollTop = 0; }
    else {
      var m = SHEET.parent || 'search';
      SHEET.mode = m; SHEET.detail = null;
      paintSheet(false);
    }
  }
  function paintDetail() {
    var x = DB.byKey[SHEET.detail];
    if (!x) { SHEET.mode = SHEET.parent || 'search'; paintSheet(true); return; }
    setHead(x.type === 'term' ? '📖 금융용어 상세' : '📝 암기노트 상세', '아래 🔁 비슷한 용어·문제를 누르면 원탭으로 이어서 학습합니다');
    TOP.hidden = true;
    var toks = SEARCH.q.trim() ? normQ(SEARCH.q).split(' ').filter(Boolean) : [];
    var backTxt = SHEET.stack.length ? '← 이전 항목' : (SHEET.parent === 'marks' ? '← 별표 모아보기' : (SHEET.parent === 'stats' ? '← 요약으로' : '← 검색 결과'));
    var h = '<div class="kft-dtbar"><button type="button" class="kft-back" data-kft-act="back">' + backTxt + '</button>' + starBtnHTML(x) + '</div>';
    if (x.type === 'term') {
      h += '<div class="kft-dthero"><div class="kft-ch">' + certChipHTML(x.s) + '<span class="kft-area">' + esc(x.area) + '</span><span class="kft-ref">📘 요약집 #' + esc(x.ref) + '</span></div>' +
        '<h3 class="kft-dtname">' + esc(x.t) + '</h3>' + (x.en ? '<p class="kft-dten">' + esc(x.en) + '</p>' : '') + '</div>' +
        '<div class="kft-blk def"><b>한 줄 핵심 정의</b>' + escBr(x.def) + '</div>' +
        (x.formula ? '<div class="kft-blk fm"><b>🧮 계산식 · 핵심 숫자</b>' + escBr(x.formula) + '</div>' : '') +
        (x.trap ? '<div class="kft-blk trap"><b>⚠ 시험 단골 함정 · 비교 포인트</b>' + escBr(x.trap) + '</div>' : '') +
        (x.law ? '<div class="kft-blk law"><b>공개 법령·일반 공식 근거</b>' + escBr(x.law) + '</div>' : '') +
        '<div class="kft-dtacts"><button type="button" class="kft-abtn gold kf-term-link" data-term-id="' + esc(x.id) + '">📖 사전 팝업으로 크게 보기</button></div>';
    } else {
      h += '<div class="kft-dthero"><div class="kft-ch"><span class="kft-kind">📝 암기노트</span>' + certChipHTML(x.s) + '<span class="kft-area">' + esc(x.area) + '</span></div>' +
        '<p class="kft-dtmeta">📘 요약집 <b>' + esc(x.ref) + '</b> · <span class="kft-freq">' + stars(x.star) + '</span> · 난이도 ' + esc(x.diff) + '</p></div>' +
        '<div class="kft-blk q"><b>빈칸 채우기 — 정답 공개</b><span class="kft-qtext">' + blankQHTML(x, true, toks) + '</span></div>' +
        (x.hint ? '<div class="kft-blk hint"><b>💡 힌트</b>' + escBr(x.hint) + '</div>' : '') +
        '<div class="kft-blk ex"><b>📘 해설</b>' + escBr(x.ex) + '</div>';
    }
    var sims = getSimilar(markKey(x.type === 'term' ? 't' : 'b', x.id), 3);
    if (sims.length) {
      h += '<div class="kft-simsec"><h4 class="kft-simh">🔁 이어서 학습 — 비슷한 용어·문제 (원탭)</h4><div class="kft-simlist">';
      sims.forEach(function (z) {
        h += '<button type="button" class="kft-simcard" data-kft-act="sim" data-key="' + esc(z.key) + '">' +
          '<span class="kft-simcard-ic" aria-hidden="true">' + (z.type === 'term' ? '📖' : '📝') + '</span>' +
          '<span class="kft-simcard-tx"><b>' + esc(z.title) + '</b><small>' + esc(z.sub) + '</small></span>' +
          '<span class="kft-simcard-go" aria-hidden="true">›</span></button>';
      });
      h += '</div></div>';
    }
    BODY.innerHTML = h;
  }

  /* ---------- 5-c) ⭐ 별표 모아보기 · 바로 복습 ---------- */
  function markChipHTML(v, label, n, cur) {
    return '<button type="button" class="kft-chip' + (cur === v ? ' on' : '') + '" data-kft-act="mfilter" data-f="' + v + '" aria-pressed="' + (cur === v) + '">' + label + ' <b>' + n + '</b></button>';
  }
  function markKeysAll() {
    return Object.keys(MARKS.items).filter(function (k) { return !!DB.byKey[k]; })
      .sort(function (a, b) { return (MARKS.items[b].at || 0) - (MARKS.items[a].at || 0); });
  }
  function paintMarks() {
    setHead('⭐ 별표 모아보기', '별표한 용어·암기노트를 모아서 바로 복습 — 이 기기에만 저장(localStorage) · 외부 전송 0');
    TOP.hidden = true;
    var keys = markKeysAll();
    if (!keys.length) {
      BODY.innerHTML = '<div class="kft-empty"><span class="kft-empty-ic">⭐</span><b>아직 별표한 항목이 없어요</b>' +
        '<p>검색 결과나 상세 화면의 <b>☆</b>를 누르면 여기에 모아집니다.<br>모아보기에서 <b>🔁 별표 바로 복습</b>으로 이어서 외워 보세요.</p>' +
        '<button type="button" class="kft-btn gold" data-kft-act="mode" data-mode="search">🔎 검색하러 가기</button></div>';
      return;
    }
    var f = SHEET.marksFilter || 'all';
    var list = keys.filter(function (k) { return f === 'all' || DB.byKey[k].type === f; });
    var nT = keys.filter(function (k) { return DB.byKey[k].type === 'term'; }).length;
    var nB = keys.length - nT;
    var h = '<div class="kft-mtop"><button type="button" class="kft-btn gold kft-reviewbtn" data-kft-act="rev-start"' + (list.length ? '' : ' disabled') + '>🔁 별표 바로 복습 (' + list.length + ')</button>' +
      '<span class="kft-mnote">정답을 떠올린 뒤 눌러서 확인 — 카드를 누르면 상세</span></div>';
    h += '<div class="kft-chips kft-mchips" role="group" aria-label="별표 유형 필터">' +
      markChipHTML('all', '전체', keys.length, f) + markChipHTML('term', '📖 용어', nT, f) + markChipHTML('blank', '📝 암기노트', nB, f) + '</div>';
    if (!list.length) { h += '<div class="kft-empty"><span class="kft-empty-ic">🗂</span><b>이 유형의 별표가 없습니다</b><p>다른 유형 필터를 눌러 보세요.</p></div>'; }
    else {
      h += '<div class="kft-list">';
      list.forEach(function (k) { var it = DB.byKey[k]; h += cardHTML(it, []); });
      h += '</div>';
    }
    BODY.innerHTML = h;
  }

  function startReview() {
    var f = SHEET.marksFilter || 'all';
    var keys = markKeysAll().filter(function (k) { return f === 'all' || DB.byKey[k].type === f; });
    if (!keys.length) { toast('⭐ 별표한 항목이 없습니다'); return; }
    SHEET.review = { keys: keys, idx: 0, reveal: false };
    SHEET.mode = 'review';
    paintSheet(true);
    BODY.scrollTop = 0;
  }
  function paintReview() {
    var rv = SHEET.review;
    if (!rv || !rv.keys.length) { SHEET.mode = 'marks'; paintSheet(true); return; }
    setHead('🔁 별표 바로 복습', '별표한 항목을 하나씩 — 정답을 떠올린 뒤 눌러서 확인합니다');
    TOP.hidden = true;
    var x = DB.byKey[rv.keys[rv.idx]];
    if (!x) { SHEET.mode = 'marks'; paintSheet(true); return; }
    var pct = Math.round(((rv.idx + 1) / rv.keys.length) * 100);
    var h = '<div class="kft-revbar"><span class="kft-revn">' + (rv.idx + 1) + ' / ' + rv.keys.length + '</span>' +
      '<span class="kft-revfill" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '"><i style="width:' + pct + '%"></i></span></div>';
    h += '<div class="kft-revcard">';
    if (x.type === 'term') {
      h += '<div class="kft-ch">' + certChipHTML(x.s) + '<span class="kft-area">' + esc(x.area) + '</span><span class="kft-ref">📘 #' + esc(x.ref) + '</span></div>' +
        '<h3 class="kft-dtname">' + esc(x.t) + '</h3>' + (x.en ? '<p class="kft-dten">' + esc(x.en) + '</p>' : '');
      if (!rv.reveal) h += '<p class="kft-revask">👆 뜻·계산식이 기억나나요?</p>';
      else {
        h += '<div class="kft-blk def"><b>한 줄 핵심 정의</b>' + escBr(x.def) + '</div>' +
          (x.formula ? '<div class="kft-blk fm"><b>🧮 계산식 · 핵심 숫자</b>' + escBr(x.formula) + '</div>' : '') +
          (x.trap ? '<div class="kft-blk trap"><b>⚠ 시험 단골 함정</b>' + escBr(x.trap) + '</div>' : '');
      }
    } else {
      h += '<div class="kft-ch"><span class="kft-kind">📝 암기노트</span>' + certChipHTML(x.s) + '<span class="kft-area">' + esc(x.area) + '</span><span class="kft-ref">📘 ' + esc(x.ref) + '</span></div>' +
        '<p class="kft-dtmeta"><span class="kft-freq">' + stars(x.star) + '</span> · 난이도 ' + esc(x.diff) + '</p>' +
        '<div class="kft-blk q"><span class="kft-qtext">' + blankQHTML(x, rv.reveal, null) + '</span></div>';
      if (!rv.reveal) h += '<p class="kft-revask">👆 빈칸에 들어갈 정답이 기억나나요?</p>';
      else h += (x.hint ? '<div class="kft-blk hint"><b>💡 힌트</b>' + escBr(x.hint) + '</div>' : '') + '<div class="kft-blk ex"><b>📘 해설</b>' + escBr(x.ex) + '</div>';
    }
    h += '</div>';
    var k = markKey(x.type === 'term' ? 't' : 'b', x.id);
    if (!rv.reveal) {
      h += '<button type="button" class="kft-revshow" data-kft-act="rev-reveal">👆 정답 보기</button>';
    } else {
      h += '<div class="kft-revactions">' + starBtnHTML(x) +
        (x.type === 'term' ? '<button type="button" class="kft-abtn kf-term-link kft-revpop" data-term-id="' + esc(x.id) + '">📖 사전 팝업으로 크게 보기</button>' : '') +
        '<button type="button" class="kft-abtn" data-kft-act="open" data-key="' + esc(k) + '">📄 상세 보기</button></div>';
    }
    h += '<div class="kft-revfoot">' +
      '<button type="button" class="kft-btn" data-kft-act="rev-prev"' + (rv.idx === 0 ? ' disabled' : '') + '>← 이전</button>' +
      '<button type="button" class="kft-btn gold" data-kft-act="rev-next">' + (rv.idx === rv.keys.length - 1 ? '복습 끝 — 모아보기' : '다음 →') + '</button></div>';
    BODY.innerHTML = h;
  }

  /* ---------- 5-d) 📊 출제·키워드 요약 ---------- */
  var STATS = null;
  function computeStats() {
    if (STATS) return STATS;
    var S = { byCert: {}, star: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }, hi: 0, areas: [], tags: [], hiTerms: [], terms: DB.terms.length, blanks: DB.blanks.length };
    CERT_KEYS.forEach(function (c) { S.byCert[c] = { terms: 0, blanks: 0, hi: 0, star5: 0 }; });
    DB.terms.forEach(function (x) { if (S.byCert[x.s]) S.byCert[x.s].terms++; });
    var areaCnt = {}, tagCnt = {};
    DB.terms.forEach(function (x) { if (x.area) tagCnt[x.area] = (tagCnt[x.area] || 0) + 1; });
    var hiList = [];
    DB.blanks.forEach(function (x) {
      if (S.byCert[x.s]) S.byCert[x.s].blanks++;
      S.star[x.star]++;
      if (x.star >= 4) {
        S.hi++; hiList.push(x);
        if (S.byCert[x.s]) S.byCert[x.s].hi++;
        if (x.star === 5 && S.byCert[x.s]) S.byCert[x.s].star5++;
        if (x.area) areaCnt[x.area] = (areaCnt[x.area] || 0) + 1;
      }
    });
    function topOf(obj, n) {
      return Object.keys(obj).map(function (k) { return { k: k, n: obj[k] }; })
        .sort(function (a, b) { return (b.n - a.n) || (a.k < b.k ? -1 : 1); }).slice(0, n);
    }
    S.areas = topOf(areaCnt, 8);
    S.tags = topOf(tagCnt, 8);
    /* 최빈출(★★★★☆ 이상) 암기노트 본문에 함께 등장한 금융용어 — 실제 원문에서 직접 집계 */
    var termCnt = {};
    hiList.forEach(function (b) {
      var txt = (b.qPlain + ' ' + b.ex).toLowerCase(), hit = {};
      for (var i = 0; i < MENTIONS.length; i++) {
        var m = MENTIONS[i];
        if (hit[m.term.id]) continue;
        if (txt.indexOf(m.low) >= 0) { hit[m.term.id] = 1; termCnt[m.term.t] = (termCnt[m.term.t] || 0) + 1; }
      }
    });
    S.hiTerms = topOf(termCnt, 10);
    STATS = S;
    return S;
  }

  function barsHTML(rows, max, cls) {
    var h = '<div class="kft-bars ' + (cls || '') + '">';
    rows.forEach(function (r) {
      var pct = max ? Math.max(4, Math.round((r.n / max) * 100)) : 0;
      h += '<div class="kft-brow"><span class="kft-bk">' + esc(r.k) + '</span><span class="kft-bt"><i style="width:' + pct + '%"></i></span><b class="kft-bn">' + fmtNum(r.n) + '</b></div>';
    });
    return h + '</div>';
  }

  function paintStats() {
    var S = computeStats();
    setHead('📊 출제·키워드 요약', '실제 탑재 데이터(용어 ' + fmtNum(S.terms) + ' · 암기노트 ' + fmtNum(S.blanks) + ')에서 직접 집계 — 추정·허위 0');
    TOP.hidden = true;
    var h = '';
    h += '<section class="kft-st-sec"><h4 class="kft-sth">📦 자격증별 실제 탑재량</h4><div class="kft-st-grid">';
    CERT_KEYS.forEach(function (k) {
      var c = CERT[k], z = S.byCert[k], mk = MOCK[k];
      h += '<div class="kft-st-cert"><div class="kft-st-ct">' + c.icon + ' ' + c.name + '</div><ul>' +
        '<li>금융용어 <b>' + fmtNum(z.terms) + '</b></li>' +
        '<li>무료 암기노트 <b>' + fmtNum(z.blanks) + '</b> <small>(빈출 ★4+ ' + fmtNum(z.hi) + ')</small></li>' +
        '<li>합격요약집 <b>' + esc(BOOK_PAGES[k]) + '</b> <small>유료 PDF</small></li>' +
        '<li>실전모의고사 <b>' + mk.rounds + '회 ' + fmtNum(mk.q) + '문항</b> <small>유료 PDF</small></li>' +
        '</ul></div>';
    });
    h += '</div><p class="kft-st-note">합계 — 금융용어 <b>' + fmtNum(S.terms) + '</b> · 무료 암기노트 <b>' + fmtNum(S.blanks) + '</b>(빈출 ★4+ <b>' + fmtNum(S.hi) + '</b>) · 합격요약집 4종 <b>888쪽</b> · 실전모의고사 65회 <b>6,500문항</b> · 이 웹앱에서 바로 여는 원문은 <b>용어 ' + fmtNum(S.terms) + ' + 암기노트 ' + fmtNum(S.blanks) + ' = ' + fmtNum(S.terms + S.blanks) + '항목</b>입니다.</p></section>';

    h += '<section class="kft-st-sec"><h4 class="kft-sth">⭐ 빈출 별점 분포 — 암기노트 ' + fmtNum(S.blanks) + '선</h4>';
    var srows = [];
    for (var s = 5; s >= 1; s--) srows.push({ k: stars(s) + ' (' + s + ')', n: S.star[s] });
    h += barsHTML(srows, Math.max(S.star[1], S.star[2], S.star[3], S.star[4], S.star[5]), 'kft-bars-star') + '</section>';

    h += '<section class="kft-st-sec"><h4 class="kft-sth">🔥 빈출 문항에 함께 나온 금융용어 Top ' + S.hiTerms.length + '</h4>';
    if (S.hiTerms.length) {
      h += '<p class="kft-st-sub">빈출(★★★★☆ 이상) ' + fmtNum(S.hi) + '문항의 문제·해설 원문에 실제로 등장한 용어를 용어사전 ' + fmtNum(S.terms) + '개와 대조해 집계했습니다.</p>';
      h += barsHTML(S.hiTerms, S.hiTerms[0].n, 'kft-bars-hi');
      h += '<div class="kft-st-links">';
      S.hiTerms.slice(0, 6).forEach(function (r) {
        h += '<button type="button" class="kft-simbtn" data-kft-act="find" data-q="' + esc(r.k) + '">🔎 ' + esc(r.k) + '</button>';
      });
      h += '</div>';
    } else h += '<p class="kft-st-note">집계 결과가 없습니다.</p>';
    h += '</section>';

    h += '<section class="kft-st-sec"><h4 class="kft-sth">🗂 빈출 문항 영역 Top ' + S.areas.length + '</h4>' + barsHTML(S.areas, S.areas.length ? S.areas[0].n : 1, 'kft-bars-area') + '</section>';
    h += '<section class="kft-st-sec"><h4 class="kft-sth">🏷 금융용어 영역(태그) Top ' + S.tags.length + '</h4>' + barsHTML(S.tags, S.tags.length ? S.tags[0].n : 1, 'kft-bars-tag') + '</section>';
    h += '<p class="kft-st-foot">※ 빈출 별점·난이도는 자체 문항 구조 기반 학습 참고 지표이며 협회 공식 출제확률이 아닙니다. 위 막대는 모두 이 앱에 실제 탑재된 용어 ' + fmtNum(S.terms) + '개·암기노트 ' + fmtNum(S.blanks) + '문항에서 직접 계산했습니다.</p>';
    BODY.innerHTML = h;
  }

  /* ================= 6) 이벤트 위임 ================= */
  function onDocClick(e) {
    var t = e.target && e.target.closest ? e.target.closest('[data-kft-act]') : null;
    if (!t) return;
    var act = t.getAttribute('data-kft-act');
    if (act === 'close') { e.preventDefault(); closeSheet(); }
    else if (act === 'mode') { e.preventDefault(); switchMode(t.getAttribute('data-mode')); }
    else if (act === 'search' || act === 'marks' || act === 'stats') {
      e.preventDefault();
      SHEET.pendingMode = act;
      openSheet(act);
    }
    else if (act === 'dark') { e.preventDefault(); toggleDark(); }
    else if (act === 'font') { e.preventDefault(); cycleFont(); }
    else if (act === 'star') { e.preventDefault(); toggleMark(t.getAttribute('data-key'), t); }
    else if (act === 'open') { e.preventDefault(); openDetail(t.getAttribute('data-key'), true); }
    else if (act === 'sim') { e.preventDefault(); openDetail(t.getAttribute('data-key'), true); }
    else if (act === 'back') { e.preventDefault(); detailBack(); }
    else if (act === 'cert') {
      e.preventDefault();
      SEARCH.cert = t.getAttribute('data-cert') || 'all'; SEARCH.shown = 30;
      $$('#kftTop .kft-chip').forEach(function (c) {
        var on = c.getAttribute('data-cert') === SEARCH.cert;
        c.classList.toggle('on', on); c.setAttribute('aria-pressed', String(on));
      });
      paintSearchOut(true);
    }
    else if (act === 'suggest') {
      e.preventDefault();
      SEARCH.q = t.getAttribute('data-q') || ''; SEARCH.shown = 30;
      var inp = $('#kftQ'); if (inp) inp.value = SEARCH.q;
      var qx = $('#kftTop .kft-qx'); if (qx) qx.hidden = !SEARCH.q;
      paintSearchOut(true);
      var b = $('#kftBody'); if (b) b.scrollTop = 0;
    }
    else if (act === 'qclear') {
      e.preventDefault();
      SEARCH.q = ''; var i2 = $('#kftQ'); if (i2) { i2.value = ''; i2.focus(); }
      var qx2 = $('#kftTop .kft-qx'); if (qx2) qx2.hidden = true;
      paintSearchOut(true);
    }
    else if (act === 'more') { e.preventDefault(); SEARCH.shown += 30; paintSearchOut(false); }
    else if (act === 'mfilter') { e.preventDefault(); SHEET.marksFilter = t.getAttribute('data-f') || 'all'; paintSheet(true); }
    else if (act === 'rev-start') { e.preventDefault(); startReview(); }
    else if (act === 'rev-reveal') { e.preventDefault(); if (SHEET.review) { SHEET.review.reveal = true; paintSheet(false); } }
    else if (act === 'rev-next') {
      e.preventDefault();
      if (!SHEET.review) return;
      if (SHEET.review.idx >= SHEET.review.keys.length - 1) { SHEET.mode = 'marks'; SHEET.review = null; paintSheet(true); }
      else { SHEET.review.idx++; SHEET.review.reveal = false; paintSheet(false); BODY.scrollTop = 0; }
    }
    else if (act === 'rev-prev') {
      e.preventDefault();
      if (SHEET.review && SHEET.review.idx > 0) { SHEET.review.idx--; SHEET.review.reveal = false; paintSheet(false); BODY.scrollTop = 0; }
    }
    else if (act === 'find') {
      e.preventDefault();
      SEARCH.q = t.getAttribute('data-q') || ''; SEARCH.cert = 'all'; SEARCH.shown = 30;
      SHEET.parent = 'search';
      switchMode('search');
      var i3 = $('#kftQ'); if (i3) i3.value = SEARCH.q;
      paintSearchOut(true);
    }
    else if (act === 'reload') { e.preventDefault(); STATS = null; DB.ready = false; DB.loading = null; paintSheet(false); }
  }

  function onDocInput(e) {
    var t = e.target;
    if (!t || t.id !== 'kftQ') return;
    SEARCH.q = t.value || '';
    var qx = $('#kftTop .kft-qx'); if (qx) qx.hidden = !SEARCH.q;
    if (searchTimer) clearTimeout(searchTimer);
    searchTimer = setTimeout(function () { paintSearchOut(true); }, 110);
  }
  var searchTimer = null;

  function onDocKey(e) {
    if (e.key === 'Escape' && SHEET.open) { closeSheet(); }
    else if (e.key === 'Enter' && e.target && e.target.id === 'kftQ') {
      e.preventDefault();
      if (searchTimer) clearTimeout(searchTimer);
      SEARCH.q = e.target.value || ''; paintSearchOut(true);
    }
  }

  /* ================= 7) 초기화 ================= */
  function init() {
    applyPrefs();
    updateMarkCounts();
    document.addEventListener('click', onDocClick);
    document.addEventListener('input', onDocInput);
    document.addEventListener('keydown', onDocKey);
  }

  window.KofiaPassTools = {
    open: openSheet, close: closeSheet, toggleDark: toggleDark, cycleFont: cycleFont,
    search: function (q, cert) { SEARCH.q = q || ''; SEARCH.cert = cert || 'all'; openSheet('search'); },
    similar: getSimilar, stats: computeStats,
    _debug: { DB: DB, SHEET: SHEET, SEARCH: SEARCH, marks: function () { return MARKS; }, prefs: function () { return PREFS; }, searchAll: searchAll, scoreItem: scoreItem, getSimilar: getSimilar }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
