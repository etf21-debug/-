/*!
 * 🛡️ 공인중개사 합격 캠퍼스 공용 보안 가드 — pass/assets/pass-shield.js (2026-12-24)
 * ---------------------------------------------------------------------------
 * · pass/ 6개 페이지 공통 (index · units · mock · mock2 · mnemonics · talk)
 * · 합법적 저작권 보호 고지 — "🔒 무단 복제·인쇄가 제한됩니다" 1줄 토스트
 * · 우클릭(contextmenu) · 드래그(dragstart) · 본문 선택(selectstart) 차단
 * · 단축키 차단: Ctrl/Cmd+C(공식 [복사] 버튼·입력칸 제외) · Ctrl/Cmd+X
 *   · Ctrl/Cmd+U · Ctrl/Cmd+S · Ctrl/Cmd+P · Ctrl/Cmd+Shift+I/J/C · F12
 * · 반드시 허용: input·textarea·select·contenteditable 안의 입력/복사/붙여넣기,
 *   .allow-select, 계좌번호 [복사] 버튼(data-sup-copy · result-bar.js · 푸터),
 *   talk.html 키패드 클릭·글쓰기 입력
 * · 외부 도메인 iframe 도용(클릭재킹) 방어: 최상위 창이 아닌 외부 프레임에서는
 *   내용을 숨기고 최상위 창으로 이동 시도 (로컬 localhost·127.0.0.1·file·
 *   같은 출처 iframe 은 테스트/정상 미리보기를 위해 통과)
 * · 사용자 입력을 innerHTML 로 넣지 않음 — 토스트 문구는 고정 상수 + textContent
 */
(function () {
  'use strict';
  if (window.__passShieldLoaded) return;
  window.__passShieldLoaded = true;

  var TOAST_MSG = '🔒 무단 복제·인쇄가 제한됩니다';
  var FIELD_SEL = 'input,textarea,select,option,[contenteditable]:not([contenteditable="false"])';
  var ALLOW_SEL = '.allow-select,[data-sup-copy],[data-copy],.supbn-btn,.supbn-num,.pass-rb-act,.pass-rb,#passShieldToast';
  var allowUntil = 0;

  function el(t) {
    if (!t) return null;
    if (t.nodeType === 1) return t;
    if (t.nodeType === 3) return t.parentNode;
    return null;
  }
  function closest(t, sel) {
    var e = el(t);
    try { return !!(e && e.closest && e.closest(sel)); } catch (x) { return false; }
  }
  function inField(t) { return closest(t, FIELD_SEL); }
  function inAllow(t) { return closest(t, ALLOW_SEL); }
  function officialNow() { return Date.now() < allowUntil; }
  function markOfficial(ms) { allowUntil = Date.now() + (ms || 1500); }

  function block(e) {
    try { if (e.preventDefault) e.preventDefault(); } catch (x) {}
    try { if (e.stopPropagation) e.stopPropagation(); } catch (x) {}
    return false;
  }

  /* ── 1) 클릭재킹(외부 iframe 도용) 방어 — head 에서 동기 실행 ── */
  (function frameBust() {
    try {
      if (window.top === window.self) return;
      var proto = location.protocol || '';
      var host = location.hostname || '';
      /* 테스트·로컬 미리보기는 건드리지 않음 */
      if (proto === 'file:' || /^(localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\]|::$)/.test(host)) return;
      var sameOrigin = false;
      try { sameOrigin = (window.top.location.origin === location.origin); } catch (x) { sameOrigin = false; }
      /* 같은 출처(wangpro.kr 내부) iframe 은 정상 미리보기로 허용 */
      if (sameOrigin) return;
      /* 외부 도메인 iframe 안 → 내용 숨기고 최상위 창으로 이동 시도 */
      try { document.documentElement.style.display = 'none'; } catch (x) {}
      try { window.top.location.href = location.href; } catch (x) {}
    } catch (x) {}
  })();

  /* ── 2) 공식 [복사] 버튼 · execCommand('copy') 는 정상 허용 ── */
  try {
    document.addEventListener('click', function (e) {
      if (closest(e.target, '[data-sup-copy],[data-copy],.supbn-btn,.pass-rb-act')) markOfficial(2000);
    }, true);
  } catch (x) {}

  try {
    var _ec = document.execCommand;
    if (typeof _ec === 'function' && !_ec.__passShieldWrapped) {
      var wrappedEc = function (cmd) {
        var c = String(cmd || '').toLowerCase();
        if (c === 'copy' || c === 'cut') {
          markOfficial(1000);
          try { return _ec.apply(document, arguments); } catch (x0) { throw x0; }
        }
        return _ec.apply(document, arguments);
      };
      wrappedEc.__passShieldWrapped = true;
      document.execCommand = wrappedEc;
    }
  } catch (x) {}

  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function' && !navigator.clipboard.writeText.__passShieldWrapped) {
      var _wt = navigator.clipboard.writeText.bind(navigator.clipboard);
      var wrappedWt = function (txt) {
        markOfficial(1000);
        return _wt(txt);
      };
      wrappedWt.__passShieldWrapped = true;
      try { navigator.clipboard.writeText = wrappedWt; } catch (x) {}
    }
  } catch (x) {}

  /* ── 3) 1줄 차단 토스트 ── */
  var toastEl = null, toastTimer = null;
  function ensureToast() {
    if (toastEl && toastEl.parentNode) return toastEl;
    toastEl = document.getElementById('passShieldToast');
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.id = 'passShieldToast';
      toastEl.setAttribute('role', 'status');
      toastEl.setAttribute('aria-live', 'polite');
      (document.body || document.documentElement).appendChild(toastEl);
    }
    return toastEl;
  }
  function showToast(msg) {
    try {
      var t = ensureToast();
      t.textContent = msg || TOAST_MSG;
      t.classList.add('on');
      if (toastTimer) clearTimeout(toastTimer);
      toastTimer = setTimeout(function () { try { t.classList.remove('on'); } catch (x) {} }, 1900);
    } catch (x) {}
  }

  /* ── 4) 현재 선택 영역이 허용 영역(입력칸·.allow-select) 안인가? ── */
  function selectionAllowed() {
    try {
      var sel = window.getSelection && window.getSelection();
      if (sel && !sel.isCollapsed && sel.rangeCount) {
        var node = sel.getRangeAt(0).commonAncestorContainer;
        var e = el(node) || (node && node.parentNode);
        return !!(e && (inField(e) || inAllow(e)));
      }
    } catch (x) {}
    return false;
  }

  /* ── 5) 우클릭 · 드래그 · 선택 차단 ── */
  window.addEventListener('contextmenu', function (e) {
    if (inField(e.target) || inAllow(e.target)) return;
    block(e);
    showToast();
  }, true);

  window.addEventListener('dragstart', function (e) {
    if (inField(e.target) || inAllow(e.target)) return;
    block(e);
  }, true);

  window.addEventListener('selectstart', function (e) {
    if (inField(e.target) || inAllow(e.target)) return;
    block(e);
  }, true);

  /* ── 6) 복사 · 잘라내기 이벤트 차단 (공식 복사·입력칸 제외) ── */
  window.addEventListener('copy', function (e) {
    if (officialNow() || inField(e.target) || inAllow(e.target) || selectionAllowed()) return;
    block(e);
    showToast();
  }, true);

  window.addEventListener('cut', function (e) {
    if (inField(e.target) || inAllow(e.target)) return;
    block(e);
    showToast();
  }, true);

  /* ── 7) 단축키 차단 ── */
  window.addEventListener('keydown', function (e) {
    var key = e.key || '';
    var k = key.toLowerCase();
    var code = e.keyCode || e.which || 0;
    var mod = e.ctrlKey || e.metaKey;
    var shift = e.shiftKey;

    /* F12 · Ctrl/Cmd+Shift+I/J/C — 입력칸 구분 없이 차단 */
    if (key === 'F12' || code === 123) { block(e); showToast(); return; }
    if (mod && shift && (k === 'i' || k === 'j' || k === 'c')) { block(e); showToast(); return; }

    if (!mod) return;
    /* AltGr(Ctrl+Alt) 문자 입력은 건드리지 않음 (Mac Cmd+Option 은 예외 처리) */
    if (e.altKey && !e.metaKey) return;

    /* Ctrl/Cmd+U(소스) · S(저장) · P(인쇄) */
    if (!shift && (k === 'u' || k === 's' || k === 'p')) { block(e); showToast(); return; }

    /* Ctrl/Cmd+C — 공식 [복사] 버튼·입력칸·.allow-select 는 정상 허용 */
    if (!shift && k === 'c') {
      if (officialNow() || inField(e.target) || inAllow(e.target) || selectionAllowed()) return;
      block(e);
      showToast();
      return;
    }

    /* Ctrl/Cmd+X — 입력칸만 허용 */
    if (!shift && k === 'x') {
      if (inField(e.target) || selectionAllowed()) return;
      block(e);
      showToast();
      return;
    }

    /* Ctrl/Cmd+A — 본문 전체 선택 차단(조용히), 입력칸은 허용 */
    if (!shift && k === 'a') {
      if (inField(e.target)) return;
      block(e);
      return;
    }
  }, true);

  /* 검증·디버그용 */
  window.PASS_SHIELD = {
    toastText: TOAST_MSG,
    toast: showToast,
    isLocked: officialNow,
    locked: function () { return officialNow(); }
  };
})();
