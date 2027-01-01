/*!
 * 🎧 voice-explain.js — 4대 합격 캠퍼스 공용 '음성 해설 바로 듣기' (2026-12-26 · v=ve1226a)
 * ---------------------------------------------------------------------------
 *  wangpro.kr /sonhae/ · /kofia/ · /pass/ · /gosi7/ 공용 독립 모듈
 *  · 100% 브라우저 내장 Web Speech API(speechSynthesis, ko-KR) — 외부 TTS 서버·API 호출 0건 · 비용 0원
 *  · 각 문항/오답 카드마다 [🎧 해설 듣기] ↔ [⏹ 정지] 토글 버튼
 *  · 목록 상단 [▶ 오답 전체 연속 듣기] 1탭 — 순서대로 자동 낭독 · 완료 시 다음 문항 자동 이동
 *  · 하단 슬림 미니 플레이어 — 현재 번호 · 이전 · 일시정지/재생 · 다음 · 배속(0.9×/1.0×/1.2×/1.5×) · 닫기
 *  · 낭독 스크립트 — 발문 요약 → "정답은 ○번입니다." → 해설 본문(기호·URL 정리, 계산식 표기 통일) → "다음 문제로 넘어갑니다."
 *  · 미지원 브라우저 — 에러 없이 토스트 "이 브라우저는 음성 읽기를 지원하지 않아요"
 *
 *  사용법
 *  1) <link rel="stylesheet" href="assets/voice-explain.css?v=ve1226a">
 *     <script src="assets/voice-explain.js?v=ve1226a" defer></script>
 *  2) VoiceExplain.mount({
 *       groups: [{ container: '#notesList', item: '.cbt-note-item', barLabel: '▶ 오답 전체 연속 듣기',
 *                  btnHost: 'summary', require: '.cbt-rv-stem' }],
 *       text: { stem: '.cbt-rv-stem', answer: '.cbt-rv-ansline', explain: '.cbt-rv-note' }
 *     });
 *     또는 앱 데이터로 스크립트를 직접 주입: VoiceExplain.assign(root, '.card', items, fn)
 *     또는 그룹별 g.scriptFor(el, idx) / g.require / g.onBeforeSpeak(el)
 * ---------------------------------------------------------------------------
 */
(function (global) {
  'use strict';
  if (!global || global.__voiceExplainLoaded) return;
  global.__voiceExplainLoaded = true;

  var VERSION = 've1226a';
  var HAS_TTS = !!(global.speechSynthesis && typeof global.SpeechSynthesisUtterance === 'function');
  var UNSUPPORTED_MSG = '이 브라우저는 음성 읽기를 지원하지 않아요';

  var BTN_IDLE = '🎧 해설 듣기';
  var BTN_STOP = '⏹ 정지';
  var BAR_IDLE = '▶ 오답 전체 연속 듣기';
  var RATES = [0.9, 1.0, 1.2, 1.5];

  /* =========================================================
     유틸
     ========================================================= */
  function toArray(list) { return Array.prototype.slice.call(list || []); }
  function qsa(sel, root) { try { return toArray((root || document).querySelectorAll(sel)); } catch (e) { return []; } }
  function qs(sel, root) { try { return (root || document).querySelector(sel); } catch (e) { return null; } }

  var CIRC = '①②③④⑤⑥⑦⑧⑨⑩';
  function circNum(ch) { var i = CIRC.indexOf(ch); return i >= 0 ? (i + 1) : 0; }

  function hasBatchim(word) {
    if (!word) return false;
    var ch = word.charAt(word.length - 1);
    var code = ch.charCodeAt(0);
    if (code >= 0xAC00 && code <= 0xD7A3) return ((code - 0xAC00) % 28) !== 0;
    if (ch >= '0' && ch <= '9') return false;
    // 영문 약어 등은 대체로 받침 없이 읽는다고 보고 '는'을 붙인다
    return false;
  }

  /* 낭독용 텍스트 정제 — HTML 흔적·이모지·기호·URL·계산식 표기 통일 */
  function cleanSpoken(s) {
    if (s == null) return '';
    s = String(s);
    s = s.replace(/\u00a0/g, ' ').replace(/\u200b/g, '');
    s = s.replace(/https?:\/\/[^\s]+/g, ' ');
    s = s.replace(/wangpro\.kr[^\s]*/gi, ' ');
    s = s.replace(/\[(?:S2|F|S|D|C|G|P|K|A)[-\s]?[0-9A-Za-z-]*\]/g, ' ');
    s = s.replace(/\bp\.\s?\d+/gi, ' ');
    s = s.replace(/\uC0B0\uC2DD/g, '\uACC4\uC0B0\uC2DD');
    // 이모지·기호 (서로게이트 쌍 + BMP 기호)
    s = s.replace(/[\uD800-\uDBFF][\uDC00-\uDFFF]/g, ' ');
    s = s.replace(/[\u2600-\u27BF\uFE0F\u200D\u2B00-\u2BFF]/g, ' ');
    // 화살표·괄호
    s = s.replace(/→/g, ', ').replace(/←/g, ' ').replace(/↔/g, ', ');
    // 원숫자 → n번
    s = s.replace(/[①②③④⑤⑥⑦⑧⑨⑩]/g, function (c) { var n = circNum(c); return n ? n + '번' : c; });
    // 단위
    s = s.replace(/㎡/g, '제곱미터').replace(/㎥/g, '세제곱미터').replace(/㎏/g, '킬로그램').replace(/㎞/g, '킬로미터').replace(/㎝/g, '센티미터');
    s = s.replace(/(\d)\s?kg\b/gi, '$1킬로그램').replace(/(\d)\s?km\b/gi, '$1킬로미터').replace(/(\d)\s?cm\b/gi, '$1센티미터');
    s = s.replace(/%/g, '퍼센트');
    // 연산 기호
    s = s.replace(/[×✕✖]/g, ' 곱하기 ');
    s = s.replace(/÷/g, ' 나누기 ');
    s = s.replace(/−/g, ' 빼기 ');
    s = s.replace(/[–—]/g, ', ');
    s = s.replace(/[≈≒]/g, ' 약 ');
    s = s.replace(/~/g, '에서 ');
    s = s.replace(/([가-힣A-Za-z0-9)])\s*=\s*/g, function (m, p) { return p + (hasBatchim(p) ? '은 ' : '는 '); });
    s = s.replace(/[·•]/g, ', ');
    s = s.replace(/[\[\]【】{}]/g, ' ');
    s = s.replace(/[<>]/g, ' ');
    s = s.replace(/["“”'']/g, '');
    s = s.replace(/\s+/g, ' ').trim();
    return s;
  }

  function extractAnswer(line) {
    if (line == null) return '';
    var s = String(line).replace(/\s+/g, ' ');
    if (/정답\s*없음/.test(s)) return '없음';
    var m = s.match(/정답\s*([①②③④⑤⑥⑦⑧⑨⑩]+(?:\s*[,·/]\s*[①②③④⑤⑥⑦⑧⑨⑩]+)*)/);
    if (m) return m[1];
    m = s.match(/정답\s*(?:은|:)?\s*(\d+)(?:\s*[,·/]\s*(\d+))?/);
    if (m) return m[2] ? (m[1] + ', ' + m[2]) : m[1];
    // 원숫자/숫자만 들어 있는 경우 (예: <span class="ans">②</span>)
    var only = s.replace(/\s+/g, '');
    if (/^[①②③④⑤⑥⑦⑧⑨⑩]+(,[①②③④⑤⑥⑦⑧⑨⑩]+)*$/.test(only)) return only;
    return '';
  }

  function answerSentence(raw) {
    if (raw == null || raw === '') return '';
    var s = String(raw);
    if (/없음|없다/.test(s)) return '정답은 없습니다.';
    var nums = [];
    var i, k;
    for (i = 0; i < s.length; i++) { k = circNum(s.charAt(i)); if (k) nums.push(k); }
    if (!nums.length) {
      var m = s.match(/\d+/g);
      if (m) nums = m.map(Number);
    }
    var uniq = [];
    nums.forEach(function (n) { if (n >= 1 && n <= 10 && uniq.indexOf(n) < 0) uniq.push(n); });
    if (!uniq.length) return '';
    return '정답은 ' + uniq.map(function (n) { return n + '번'; }).join(', ') + '입니다.';
  }

  function summarizeStem(text) {
    var s = String(text || '').trim();
    if (s.length <= 150) return s;
    var win = s.slice(0, 150);
    var best = -1;
    ['. ', '? ', '! ', '다.', '요.', '?', '!'].forEach(function (tok) {
      var idx = win.lastIndexOf(tok);
      if (idx >= 50 && idx > best) best = idx + (tok.length > 1 && tok.charAt(tok.length - 1) === '.' ? 0 : 1);
    });
    if (best > 0) return win.slice(0, best).trim();
    var sp = win.lastIndexOf(' ');
    if (sp > 80) return win.slice(0, sp).trim() + ' 등';
    return win.trim() + ' 등';
  }

  /* 스크립트 조립 — 발문 요약 → "정답은 ○번입니다." → 해설 본문 → "다음 문제로 넘어갑니다." */
  function explainPart(raw, answerSpoken) {
    var ex = cleanSpoken(raw);
    if (!ex) return '';
    if (answerSpoken) {
      // 이미 "정답은 3번입니다."를 읽었으므로 해설 첫머리의 "정답 ③." 반복은 지운다
      ex = ex.replace(/^정답\s*(?:\d+번\s*[,]?\s*)+[.]?\s*/, '');
    }
    if (!ex) return '';
    if (/^모범답안/.test(ex)) return ex;
    return '해설. ' + ex;
  }

  function composeScript(text, idx) {
    var t = text || {};
    var parts = [];
    if (t.sentence) {
      parts.push((idx + 1) + '번 문항입니다.');
      parts.push(cleanSpoken(t.sentence));
      if (t.hint) parts.push('힌트. ' + cleanSpoken(t.hint));
      var ex1 = explainPart(t.explain, false);
      if (ex1) parts.push(ex1);
    } else {
      parts.push((idx + 1) + '번 문제입니다.');
      if (t.stem) parts.push(summarizeStem(cleanSpoken(t.stem)));
      if (t.passage) parts.push(cleanSpoken(t.passage));
      var ans = answerSentence(t.answer);
      if (ans) parts.push(ans);
      if (t.hint) parts.push('힌트. ' + cleanSpoken(t.hint));
      var ex2 = explainPart(t.explain, !!ans);
      if (ex2) parts.push(ex2);
    }
    parts.push('다음 문제로 넘어갑니다.');
    return parts.join(' ').replace(/\s+/g, ' ').trim();
  }

  /* 긴 문장을 문장·호흡 단위로 잘라 Chrome/Android TTS 잘림 방지 */
  function splitChunks(text) {
    var s = String(text || '').replace(/\s+/g, ' ').trim();
    if (!s) return [];
    var sentences = s.match(/[^.!?。？！]+[.!?。？！]?\s*/g) || [s];
    var out = [], cur = '';
    function pushLong(str) {
      while (str.length > 140) {
        var cut = str.lastIndexOf(', ', 120);
        if (cut < 60) cut = str.lastIndexOf(' ', 120);
        if (cut < 40) cut = 120;
        out.push(str.slice(0, cut + 1).trim());
        str = str.slice(cut + 1).trim();
      }
      if (str) cur = cur ? cur + ' ' + str : str;
    }
    sentences.forEach(function (raw) {
      var sn = raw.trim();
      if (!sn) return;
      if (sn.length > 140) {
        if (cur) { out.push(cur.trim()); cur = ''; }
        pushLong(sn);
        return;
      }
      if (cur && (cur.length + sn.length + 1) > 120) { out.push(cur.trim()); cur = sn; }
      else cur = cur ? cur + ' ' + sn : sn;
    });
    if (cur.trim()) out.push(cur.trim());
    return out;
  }

  /* =========================================================
     상태
     ========================================================= */
  var state = {
    mounted: false,
    cfg: null,
    groups: [],
    containers: [],
    weakText: (typeof WeakMap !== 'undefined') ? new WeakMap() : null,
    observer: null,
    scanTimer: null,
    rafPending: false,
    rate: 1.0,
    rateIdx: 1,
    active: null,       // {mode:'single'|'seq', entry, items, index, el, paused}
    playerEl: null,
    toastEl: null,
    gen: 0
  };

  /* =========================================================
     음성 선택 · 재생 엔진
     ========================================================= */
  var voiceCache = null;
  function pickVoice() {
    if (voiceCache) return voiceCache;
    var vs = [];
    try { vs = global.speechSynthesis.getVoices() || []; } catch (e) { vs = []; }
    if (!vs.length) return null;
    var ko = [];
    for (var i = 0; i < vs.length; i++) {
      var lg = String(vs[i].lang || '');
      if (/^ko/i.test(lg)) ko.push(vs[i]);
    }
    if (!ko.length) return null;
    var prefer = ['Google 한국어', 'Google Korean', 'Samsung', 'Yuna', 'Heami', 'SunHi', '유나', '은하'];
    for (var p = 0; p < prefer.length; p++) {
      for (var j = 0; j < ko.length; j++) {
        if (String(ko[j].name || '').indexOf(prefer[p]) >= 0) { voiceCache = ko[j]; return voiceCache; }
      }
    }
    for (var k = 0; k < ko.length; k++) {
      if (/ko[-_]KR/i.test(String(ko[k].lang || ''))) { voiceCache = ko[k]; return voiceCache; }
    }
    voiceCache = ko[0];
    return voiceCache;
  }
  function primeVoices() {
    try {
      global.speechSynthesis.getVoices();
      if (typeof global.speechSynthesis.addEventListener === 'function') {
        global.speechSynthesis.addEventListener('voiceschanged', function () { voiceCache = null; pickVoice(); });
      } else if ('onvoiceschanged' in global.speechSynthesis) {
        global.speechSynthesis.onvoiceschanged = function () { voiceCache = null; pickVoice(); };
      }
    } catch (e) { /* 무시 */ }
  }

  var speech = {
    token: 0,
    chunks: [],
    ci: 0,
    onEnd: null,
    speaking: false,
    start: function (text, onEnd) {
      this.token++;
      var tk = this.token;
      this.chunks = splitChunks(text);
      this.ci = 0;
      this.onEnd = onEnd || null;
      this.speaking = true;
      var self = this;
      // Chrome: 직전 cancel() 직후 speak()가 씹히지 않도록 한 틱 양보
      setTimeout(function () { self._next(tk); }, 25);
    },
    _next: function (tk) {
      if (tk !== this.token) return;
      if (this.ci >= this.chunks.length) {
        this.speaking = false;
        var f = this.onEnd; this.onEnd = null;
        if (f) f();
        return;
      }
      var chunk = this.chunks[this.ci];
      if (!chunk) { this.ci++; this._next(tk); return; }
      var self = this;
      var u;
      try { u = new global.SpeechSynthesisUtterance(chunk); } catch (e) { this.ci++; this._next(tk); return; }
      u.lang = 'ko-KR';
      var v = pickVoice();
      if (v) { try { u.voice = v; } catch (e2) { /* 무시 */ } }
      u.rate = state.rate;
      u.pitch = 1.0;
      u.volume = 1.0;
      var done = false;
      function finish() {
        if (done) return; done = true;
        if (tk !== self.token) return;
        self.ci++;
        self._next(tk);
      }
      u.onend = finish;
      u.onerror = finish;
      try { global.speechSynthesis.speak(u); } catch (e3) { finish(); }
    },
    cancel: function () {
      this.token++;
      this.speaking = false;
      this.onEnd = null;
      try { global.speechSynthesis.cancel(); } catch (e) { /* 무시 */ }
    },
    pause: function () { try { global.speechSynthesis.pause(); } catch (e) { /* 무시 */ } },
    resume: function () { try { global.speechSynthesis.resume(); } catch (e) { /* 무시 */ } }
  };

  /* =========================================================
     DOM 추출 (text 설정)
     ========================================================= */
  function explainTextOf(node, g) {
    if (!node) return '';
    var clone = node.cloneNode(true);
    // 라벨용 strong/h4 제거 (해설 본문만)
    qsa('strong, h4, b, .ex-head, .lv-head, .cbt-rv-src, .qtime-badge, .tb-badge, .sim-btn', clone).forEach(function (n) {
      if (n.parentNode) n.parentNode.removeChild(n);
    });
    if (g.text && g.text.ignore) qsa(g.text.ignore, clone).forEach(function (n) { if (n.parentNode) n.parentNode.removeChild(n); });
    qsa('li', clone).forEach(function (li) { try { li.appendChild(document.createTextNode('. ')); } catch (e) { /* 무시 */ } });
    var txt = String(clone.textContent || '').replace(/\s+/g, ' ').trim();
    return txt;
  }

  function extractFromDom(el, g) {
    var tx = g.text || {};
    var t = {};
    var i, nodes;
    if (tx.stem) {
      var s = qs(tx.stem, el);
      if (s) t.stem = String(s.textContent || '').replace(/\s+/g, ' ').trim();
    }
    if (tx.passage) {
      var ps = qs(tx.passage, el);
      if (ps) t.passage = String(ps.textContent || '').replace(/\s+/g, ' ').trim();
    }
    if (tx.answer) {
      nodes = qsa(tx.answer, el);
      for (i = 0; i < nodes.length; i++) {
        var a = extractAnswer(nodes[i].textContent);
        if (a) { t.answer = a; break; }
      }
    }
    if (tx.explain) {
      nodes = qsa(tx.explain, el);
      var ex = [];
      for (i = 0; i < nodes.length; i++) {
        var one = explainTextOf(nodes[i], g);
        if (one) ex.push(one);
      }
      if (ex.length) t.explain = ex.join(' ');
    }
    if (tx.hint) {
      var h = qs(tx.hint, el);
      if (h) t.hint = String(h.textContent || '').replace(/\s+/g, ' ').trim();
    }
    if (!t.stem && !t.explain && !t.hint && !t.sentence) return null;
    return t;
  }

  /* =========================================================
     텍스트 주입 API
     ========================================================= */
  function setText(el, obj) {
    if (!el || !state.weakText) return;
    if (obj == null) { try { state.weakText.delete(el); } catch (e) { /* 무시 */ } return; }
    state.weakText.set(el, obj);
  }

  function assign(root, itemSelector, items, fn) {
    if (!items || !items.length) return 0;
    var rootEl = (typeof root === 'string') ? qs(root) : root;
    if (!rootEl) return 0;
    var els = [];
    try {
      if (rootEl.nodeType === 1 && rootEl.matches(itemSelector)) els = [rootEl];
      else els = qsa(itemSelector, rootEl);
    } catch (e) { els = qsa(itemSelector, rootEl); }
    var n = 0;
    for (var i = 0; i < els.length && i < items.length; i++) {
      var t = null;
      try { t = fn(items[i], i, els[i]); } catch (e2) { t = null; }
      if (t) { setText(els[i], t); n++; }
    }
    scheduleScan(30);
    return n;
  }

  /* =========================================================
     그룹 · 컨테이너 스캔
     ========================================================= */
  function findEntry(containerEl) {
    for (var i = 0; i < state.containers.length; i++) if (state.containers[i].el === containerEl) return state.containers[i];
    return null;
  }

  function makeBar(entry) {
    var cfg = entry.cfg;
    if (cfg.barMode === 'none') return null;
    var bar = document.createElement('div');
    bar.className = 've-bar';
    bar.setAttribute('data-ve-bar', '');
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 've-bar-play';
    btn.setAttribute('data-ve-barplay', '');
    btn.textContent = cfg.barLabel || BAR_IDLE;
    var meta = document.createElement('span');
    meta.className = 've-bar-meta';
    meta.setAttribute('data-ve-barmeta', '');
    bar.appendChild(btn);
    bar.appendChild(meta);
    btn.addEventListener('click', function (ev) {
      ev.preventDefault();
      ev.stopPropagation();
      onBarClick(entry);
    });
    if (cfg.barMode === 'prepend') {
      entry.el.insertBefore(bar, entry.el.firstChild);
    } else if (entry.el.parentNode) {
      entry.el.parentNode.insertBefore(bar, entry.el);
    } else {
      entry.el.appendChild(bar);
    }
    entry.bar = bar;
    entry.barBtn = btn;
    entry.barMeta = meta;
    return bar;
  }

  function updateBar(entry) {
    if (!entry.bar) return;
    var n = entry.items.length;
    if (entry.bar.getAttribute('data-ve-n') !== String(n)) {
      entry.bar.setAttribute('data-ve-n', String(n));
      entry.bar.hidden = (n === 0);
      if (entry.barMeta) entry.barMeta.textContent = n ? (n + '문항') : '';
    }
    var playing = state.active && state.active.entry === entry && state.active.mode === 'seq';
    if (entry.barBtn) {
      var lbl = playing ? '⏹ 연속 듣기 정지' : (entry.cfg.barLabel || BAR_IDLE);
      if (entry.barBtn.textContent !== lbl) entry.barBtn.textContent = lbl;
      entry.barBtn.classList.toggle('is-playing', !!playing);
    }
  }

  function resolveText(el, idx, g) {
    if (state.weakText) {
      var wt = state.weakText.get(el);
      if (wt) return wt;
    }
    if (typeof g.scriptFor === 'function') {
      try { var r = g.scriptFor(el, idx, g); return r || null; } catch (e) { return null; }
    }
    if (g.text) return extractFromDom(el, g);
    return null;
  }

  function bindItem(entry, el, idx, text) {
    var cfg = entry.cfg;
    el.setAttribute('data-ve-bound', '1');
    el.classList.add('ve-item');
    el.__ve = { entry: entry, idx: idx, text: text, btn: null };

    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 've-btn';
    btn.setAttribute('data-ve-btn', '');
    btn.setAttribute('aria-pressed', 'false');
    btn.setAttribute('aria-label', '해설 듣기');
    btn.textContent = BTN_IDLE;
    btn.addEventListener('click', function (ev) {
      if (ev) { ev.preventDefault(); ev.stopPropagation(); }
      onItemClick(el);
    });

    var host = null;
    if (cfg.btnHost) {
      if (el.matches && el.matches(cfg.btnHost)) host = el;
      else host = qs(cfg.btnHost, el);
    }
    if (!host && el.tagName === 'DETAILS') host = qs('summary', el);
    if (!host) host = el;
    host.appendChild(btn);
    el.__ve.btn = btn;
  }

  function scan() {
    if (!state.mounted) return;
    for (var gi = 0; gi < state.groups.length; gi++) {
      var g = state.groups[gi];
      var cons = qsa(g.container);
      for (var ci = 0; ci < cons.length; ci++) {
        var containerEl = cons[ci];
        var entry = findEntry(containerEl);
        if (!entry) {
          entry = { cfg: g, el: containerEl, items: [], bar: null, barBtn: null, barMeta: null };
          state.containers.push(entry);
          makeBar(entry);
        } else if (entry.bar && entry.cfg && entry.cfg.barMode === 'prepend' && !entry.el.contains(entry.bar)) {
          // prepend 모드는 컨테이너 innerHTML 재렌더로 바가 사라질 수 있어 다시 넣는다
          entry.bar = null; entry.barBtn = null; entry.barMeta = null;
          entry.cfg = g;
          makeBar(entry);
        }
        entry.cfg = g;
        var nodes = qsa(g.item, containerEl);
        var eligible = [];
        for (var ni = 0; ni < nodes.length; ni++) {
          var el = nodes[ni];
          if (g.require && !(el.matches && el.matches(g.require))) continue;
          eligible.push(el);
        }
        entry.items = eligible;
        for (var i = 0; i < eligible.length; i++) {
          var e2 = eligible[i];
          if (e2.getAttribute('data-ve-bound') === '1') { if (e2.__ve) e2.__ve.idx = i; continue; }
          var text = resolveText(e2, i, g);
          if (!text) continue;
          bindItem(entry, e2, i, text);
        }
        updateBar(entry);
      }
    }
    // 사라진 컨테이너 정리
    for (var k = state.containers.length - 1; k >= 0; k--) {
      var en = state.containers[k];
      if (document.documentElement.contains(en.el)) continue;
      if (en.bar && en.bar.parentNode) en.bar.parentNode.removeChild(en.bar);
      if (state.active && state.active.entry === en) stopPlayback(true);
      state.containers.splice(k, 1);
    }
    syncButtons();
  }

  function scheduleScan(ms) {
    if (!state.mounted) return;
    if (state.scanTimer) clearTimeout(state.scanTimer);
    state.scanTimer = setTimeout(function () { state.scanTimer = null; scan(); }, (ms == null ? 120 : ms));
  }

  /* =========================================================
     버튼 상태 동기화 · 미니 플레이어
     ========================================================= */
  function syncButtons() {
    var a = state.active;
    for (var c = 0; c < state.containers.length; c++) {
      var items = state.containers[c].items || [];
      for (var i = 0; i < items.length; i++) {
        var el = items[i];
        if (!el.__ve || !el.__ve.btn) continue;
        var on = !!(a && el === a.el);
        var btn = el.__ve.btn;
        btn.textContent = on ? BTN_STOP : BTN_IDLE;
        btn.setAttribute('aria-pressed', on ? 'true' : 'false');
        btn.classList.toggle('is-playing', on);
        el.classList.toggle('ve-is-playing', on);
        btn.setAttribute('aria-label', on ? '해설 듣기 정지' : '해설 듣기');
      }
    }
    if (state.playerEl) {
      state.playerEl.hidden = !(a && a.mode === 'seq');
    }
    syncBars();
    updatePlayer();
  }

  function syncBars() {
    for (var c = 0; c < state.containers.length; c++) updateBar(state.containers[c]);
  }

  function fmtRate(r) { return (Math.round(r * 10) / 10).toFixed(1) + '×'; }

  function updatePlayer() {
    if (!state.playerEl) return;
    var a = state.active;
    if (!a || a.mode !== 'seq') return;
    var num = state.playerEl.querySelector('[data-ve-num]');
    if (num) num.textContent = (a.index + 1) + ' / ' + a.items.length;
    var tgl = state.playerEl.querySelector('[data-ve-toggle]');
    if (tgl) {
      tgl.textContent = a.paused ? '▶' : '⏸';
      tgl.setAttribute('aria-label', a.paused ? '재생' : '일시정지');
    }
    var rt = state.playerEl.querySelector('[data-ve-rate]');
    if (rt) { rt.textContent = fmtRate(state.rate); rt.setAttribute('aria-label', '배속 ' + fmtRate(state.rate)); }
  }

  function computeBottomInset() {
    var max = 0;
    var sels = ['#wang365PwaInstall', '#pwaInstall', '.bottom-nav', '.quizbar', '.cbt-exambar', '.stb'];
    for (var s = 0; s < sels.length; s++) {
      var els = qsa(sels[s]);
      for (var i = 0; i < els.length; i++) {
        var el = els[i];
        var cs;
        try { cs = global.getComputedStyle(el); } catch (e) { continue; }
        if (!cs || cs.display === 'none' || cs.visibility === 'hidden' || cs.opacity === '0') continue;
        if (cs.position !== 'fixed') continue;
        var r = el.getBoundingClientRect();
        if (r.height <= 0) continue;
        if (r.top < global.innerHeight * 0.5) continue;   // 상단 고정 바 제외
        if (r.bottom < global.innerHeight - 30) continue;  // 하단에 붙어 있지 않으면 제외
        var inset = Math.max(0, global.innerHeight - r.top);
        if (inset > max) max = inset;
      }
    }
    return max;
  }

  function positionPlayer() {
    if (!state.playerEl) return;
    var inset = computeBottomInset();
    state.playerEl.style.bottom = (inset + 10) + 'px';
  }

  function buildPlayer() {
    var el = document.createElement('div');
    el.className = 've-player';
    el.setAttribute('data-ve-player', '');
    el.setAttribute('role', 'region');
    el.setAttribute('aria-label', '음성 해설 미니 플레이어');
    el.hidden = true;
    el.innerHTML =
      '<span class="ve-p-num" data-ve-num aria-live="off">1 / 1</span>' +
      '<button type="button" class="ve-p-btn" data-ve-prev aria-label="이전 문항">⏮</button>' +
      '<button type="button" class="ve-p-btn ve-p-main" data-ve-toggle aria-label="일시정지">⏸</button>' +
      '<button type="button" class="ve-p-btn" data-ve-next aria-label="다음 문항">⏭</button>' +
      '<button type="button" class="ve-p-btn ve-p-rate" data-ve-rate aria-label="배속 1.0×">1.0×</button>' +
      '<button type="button" class="ve-p-btn ve-p-close" data-ve-close aria-label="음성 해설 닫기">✕</button>';
    document.body.appendChild(el);
    state.playerEl = el;
    el.addEventListener('click', function (ev) {
      var t = ev.target && ev.target.closest ? ev.target.closest('button') : null;
      if (!t) return;
      ev.preventDefault();
      if (t.hasAttribute('data-ve-prev')) seqStep(-1);
      else if (t.hasAttribute('data-ve-next')) seqStep(1);
      else if (t.hasAttribute('data-ve-toggle')) togglePause();
      else if (t.hasAttribute('data-ve-rate')) cycleRate();
      else if (t.hasAttribute('data-ve-close')) stopPlayback();
    });
  }

  function buildToast() {
    var el = document.createElement('div');
    el.className = 've-toast';
    el.setAttribute('role', 'status');
    el.setAttribute('aria-live', 'polite');
    document.body.appendChild(el);
    state.toastEl = el;
  }

  var toastTimer = null;
  function showToast(msg) {
    if (!state.toastEl) buildToast();
    var el = state.toastEl;
    if (!el) return;
    el.textContent = msg;
    el.classList.add('is-on');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('is-on'); }, 2400);
  }

  /* =========================================================
     재생 제어
     ========================================================= */
  function revealItem(el, g) {
    // <details> 펼치기
    try {
      if (el.tagName === 'DETAILS') el.open = true;
      qsa('details', el).forEach(function (d) { d.open = true; });
    } catch (e) { /* 무시 */ }
    if (g && typeof g.onBeforeSpeak === 'function') {
      try { g.onBeforeSpeak(el, g); } catch (e2) { /* 무시 */ }
    }
  }

  function scrollToItem(el) {
    try {
      if (el && el.scrollIntoView) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } catch (e) { /* 무시 */ }
  }

  function onItemClick(el) {
    if (!HAS_TTS) { showToast(UNSUPPORTED_MSG); return; }
    var a = state.active;
    if (a && a.el === el) { stopPlayback(); return; }
    if (!el.__ve) return;
    startSingle(el);
  }

  function startSingle(el) {
    var rec = el.__ve;
    if (!rec || !rec.text) { showToast('해설이 아직 준비되지 않았어요'); return; }
    stopPlayback(true);
    var entry = rec.entry;
    revealItem(el, entry.cfg);
    state.gen++;
    state.active = { mode: 'single', entry: entry, items: [el], index: rec.idx || 0, el: el, paused: false, gen: state.gen };
    var script = composeScript(rec.text, rec.idx || 0);
    syncButtons();
    speech.start(script, function () {
      if (state.active && state.active.gen === state.gen) stopPlayback(true);
    });
  }

  function onBarClick(entry) {
    if (!HAS_TTS) { showToast(UNSUPPORTED_MSG); return; }
    var a = state.active;
    if (a && a.mode === 'seq' && a.entry === entry) { stopPlayback(); return; }
    startSeq(entry);
  }

  function seqItems(entry) {
    return (entry.items || []).filter(function (el) { return el.__ve && el.__ve.text; });
  }

  function startSeq(entry) {
    var items = seqItems(entry);
    if (!items.length) { showToast('들을 해설이 없어요'); return; }
    stopPlayback(true);
    var startIdx = 0;
    // 화면에 보이는 첫 문항이 이 목록에 있으면 그 문항부터
    var vh = global.innerHeight || 600;
    for (var i = 0; i < items.length; i++) {
      var r = items[i].getBoundingClientRect();
      if (r.bottom > 8 && r.top < vh - 60) { startIdx = i; break; }
    }
    state.gen++;
    state.active = { mode: 'seq', entry: entry, items: items, index: startIdx, el: items[startIdx], paused: false, gen: state.gen };
    syncButtons();
    positionPlayer();
    playSeqCurrent();
  }

  function playSeqCurrent() {
    var a = state.active;
    if (!a || a.mode !== 'seq') return;
    var el = a.items[a.index];
    if (!el || !el.__ve) { stopPlayback(true); return; }
    a.el = el;
    a.paused = false;
    revealItem(el, a.entry.cfg);
    revealItem(el); // no-op 안전
    scrollToItem(el);
    var rec = el.__ve;
    var script = composeScript(rec.text, a.index);
    state.gen++;
    a.gen = state.gen;
    var gen = a.gen;
    syncButtons();
    positionPlayer();
    speech.start(script, function () {
      var cur = state.active;
      if (!cur || cur.gen !== gen || cur.mode !== 'seq') return;
      if (!document.documentElement.contains(cur.el)) { stopPlayback(true); return; } // DOM 재렌더로 사라짐
      if (cur.index >= cur.items.length - 1) {
        stopPlayback(true);
        showToast('연속 듣기를 마쳤어요 🎧');
        return;
      }
      cur.index++;
      playSeqCurrent();
    });
  }

  function seqStep(delta) {
    var a = state.active;
    if (!a || a.mode !== 'seq') return;
    var n = a.index + delta;
    if (n < 0) n = 0;
    if (n >= a.items.length) n = a.items.length - 1;
    a.index = n;
    speech.cancel();
    playSeqCurrent();
  }

  function togglePause() {
    var a = state.active;
    if (!a) return;
    if (!HAS_TTS) return;
    if (a.paused) {
      a.paused = false;
      speech.resume();
    } else {
      a.paused = true;
      speech.pause();
    }
    updatePlayer();
  }

  function cycleRate() {
    state.rateIdx = (state.rateIdx + 1) % RATES.length;
    state.rate = RATES[state.rateIdx];
    var a = state.active;
    if (a && a.mode === 'seq' && !a.paused) {
      // 새 배속을 바로 반영: 현재 문항을 처음부터 다시 낭독
      speech.cancel();
      playSeqCurrent();
    } else if (a && a.mode === 'single') {
      speech.cancel();
      var el = a.el;
      state.gen++;
      a.gen = state.gen;
      var rec = el.__ve;
      speech.start(composeScript(rec.text, rec.idx || 0), function () {
        if (state.active && state.active.gen === state.gen) stopPlayback(true);
      });
    }
    updatePlayer();
  }

  function stopPlayback(silent) {
    speech.cancel();
    var had = state.active;
    state.active = null;
    syncButtons();
    if (state.playerEl) state.playerEl.hidden = true;
    if (had && !silent) { /* 사용자가 정지 */ }
  }

  /* =========================================================
     mount · observer
     ========================================================= */
  function normalizeGroup(g, base) {
    var out = {};
    var k;
    for (k in base) if (Object.prototype.hasOwnProperty.call(base, k)) out[k] = base[k];
    for (k in g) if (Object.prototype.hasOwnProperty.call(g, k)) out[k] = g[k];
    if (!out.barLabel) out.barLabel = BAR_IDLE;
    return out;
  }

  function startObserver() {
    if (typeof MutationObserver === 'undefined' || !document.body) return;
    if (state.observer) return;
    state.observer = new MutationObserver(function () { scheduleScan(110); });
    state.observer.observe(document.body, { childList: true, subtree: true });
    global.addEventListener('resize', function () { positionPlayer(); });
    global.addEventListener('scroll', function () { if (state.active) positionPlayer(); }, { passive: true });
  }

  function mount(options) {
    if (state.mounted) return global.VoiceExplain;
    options = options || {};
    state.cfg = options;
    var groups = options.groups || [];
    state.groups = groups.map(function (g) { return normalizeGroup(g, { text: options.text || null }); });
    state.mounted = true;
    if (!document.body) {
      document.addEventListener('DOMContentLoaded', function () { afterMount(); });
      return global.VoiceExplain;
    }
    afterMount();
    return global.VoiceExplain;
  }

  function afterMount() {
    buildPlayer();
    buildToast();
    startObserver();
    if (HAS_TTS) primeVoices();
    scan();
    scheduleScan(400);
  }

  /* =========================================================
     공개 API
     ========================================================= */
  global.VoiceExplain = {
    version: VERSION,
    supported: HAS_TTS,
    mount: mount,
    refresh: function () { scheduleScan(40); },
    setText: setText,
    assign: assign,
    stop: function () { stopPlayback(); },
    composeScript: composeScript,
    cleanSpoken: cleanSpoken,
    _state: function () { return { active: state.active, containers: state.containers, rate: state.rate }; },
    _scan: scan
  };
})(typeof window !== 'undefined' ? window : this);
