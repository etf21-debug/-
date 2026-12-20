/*!
 * 🛡️ wangpro.kr 공통 복사방지 · 무단 복제 경고 가드 — /assets/copy-guard.js
 * ---------------------------------------------------------------------------
 * · 119/ · hakwon119/ · bohum119/ 를 제외한 전 앱 index.html 에 공통 적용
 * · 합법적 저작권법·부정경쟁방지법 보호 고지 (가짜 바이러스 경고 아님)
 * · 본문 우클릭 · 복사 · 드래그 · Ctrl/Cmd+C·U·S · F12 · Ctrl+Shift+I/J/C 차단
 *   → 차단 시 "🚨 무단 복제 · 소스 열람 금지 경고" 모달 표시
 * · input · textarea · select · contenteditable 안에서는 Ctrl+C/V/X/A 정상 허용
 * · 앱 자체 공식 복사 버튼(navigator.clipboard / execCommand('copy'|'cut'))은
 *   호출 순간에만 허용 플래그를 켜서 100% 정상 동작 (경고 모달 안 뜸)
 */
(function () {
  'use strict';
  if (window.__wpcgLoaded) return;
  window.__wpcgLoaded = true;

  var MODAL_ID = 'wpcgOverlay';
  var FIELD_SEL = 'input,textarea,select,option,[contenteditable]:not([contenteditable="false"])';
  var lastShow = 0;

  /* ── 유틸 ───────────────────────────────────────────── */
  function nodeEl(t) {
    if (!t) return null;
    if (t.nodeType === 3) return t.parentNode;   // 텍스트 노드
    if (t.nodeType === 1) return t;
    return null;
  }

  function matches(el, sel) {
    try {
      if (!el || !el.closest) return false;
      return !!el.closest(sel);
    } catch (e) { return false; }
  }

  /* 입력칸(input·textarea·select·contenteditable) 안인가? */
  function inField(t) {
    return matches(nodeEl(t), FIELD_SEL);
  }

  /* 경고 모달 자체 안인가? */
  function inModal(t) {
    return matches(nodeEl(t), '#' + MODAL_ID);
  }

  /* 앱의 공식 복사(execCommand) 호출 중인가? — 기존 wpg 가드와 공유하는 플래그 */
  function officiallyAllowed() {
    try {
      if (window.__wpgAllow) return true;
      var de = document.documentElement;
      if (de && de.classList && de.classList.contains('wpgCopy')) return true;
    } catch (e) {}
    return false;
  }

  /* CSS 로 명시적으로 선택·복사가 허용된 영역인가? (입력칸, 앱이 user-select:text 로 둔 미리보기 상자 등)
     — body 에는 user-select:none 이 걸려 있으므로 일반 본문은 여기서 false */
  function selectableByStyle(t) {
    try {
      var el = nodeEl(t);
      while (el && el.nodeType === 1 && el !== document.documentElement) {
        if (inField(el)) return true;
        var cs = window.getComputedStyle(el);
        var v = cs.userSelect || cs.webkitUserSelect || cs.MozUserSelect || cs.msUserSelect;
        if (v === 'text' || v === 'all') return true;
        el = el.parentElement;
      }
    } catch (e) {}
    return false;
  }

  /* 현재 선택 영역이 허용된 영역(입력칸 등) 안에 있는가? */
  function selectionAllowed() {
    try {
      var sel = window.getSelection && window.getSelection();
      if (sel && !sel.isCollapsed && sel.rangeCount) {
        var node = sel.getRangeAt(0).commonAncestorContainer;
        var el = nodeEl(node) || (node && node.parentNode);
        return !!(el && (inField(el) || selectableByStyle(el)));
      }
    } catch (e) {}
    return false;
  }

  function stop(e) {
    if (!e) return false;
    try { if (e.preventDefault) e.preventDefault(); } catch (_) {}
    try { if (e.stopPropagation) e.stopPropagation(); } catch (_) {}
    return false;
  }

  /* ── 공식 복사 버튼 100% 허용 — execCommand('copy'|'cut') 감싸기 ──
     페이지 자체 복사 버튼은 임시 textarea/input 에서 execCommand('copy') 를 부르거나
     navigator.clipboard.writeText 를 쓴다. 둘 다 그대로 통과시킨다. */
  try {
    var _ec = document.execCommand;
    if (typeof _ec === 'function' && !_ec.__wpcgWrapped) {
      var wrappedEc = function (cmd) {
        var c = String(cmd || '').toLowerCase();
        if (c === 'copy' || c === 'cut') {
          window.__wpgAllow = 1;
          try { document.documentElement.classList.add('wpgCopy'); } catch (e0) {}
          try { return _ec.apply(document, arguments); }
          finally {
            window.__wpgAllow = 0;
            setTimeout(function () {
              try { document.documentElement.classList.remove('wpgCopy'); } catch (e1) {}
            }, 30);
          }
        }
        return _ec.apply(document, arguments);
      };
      wrappedEc.__wpcgWrapped = true;
      document.execCommand = wrappedEc;
    }
  } catch (e) {}

  /* ── 경고 모달 ──────────────────────────────────────── */
  function ensureModal() {
    var ov = document.getElementById(MODAL_ID);
    if (ov) return ov;
    ov = document.createElement('div');
    ov.id = MODAL_ID;
    ov.setAttribute('role', 'alertdialog');
    ov.setAttribute('aria-modal', 'true');
    ov.setAttribute('aria-labelledby', 'wpcgTitle');
    ov.setAttribute('aria-hidden', 'true');
    ov.innerHTML =
      '<div id="wpcgCard" role="document">' +
        '<div class="wpcg-badge">🛡️ wangpro.kr 저작권 보호 안내</div>' +
        '<h2 id="wpcgTitle">🚨 무단 복제 · 소스 열람 금지 경고</h2>' +
        '<p class="wpcg-lead">이 화면의 문구·디자인·사진·영상·기능과 소스 코드는<br><b>「저작권법」 및 「부정경쟁방지 및 영업비밀보호에 관한 법률」</b>로 보호되는 지식재산입니다.</p>' +
        '<p class="wpcg-text">무단 복사·복제·스크랩·재배포·2차 가공하거나 소스 코드를 열람·추출하는 경우 <b>민사상 손해배상 책임 및 형사상 처벌</b> 등 법적 책임이 뒤따를 수 있습니다.</p>' +
        '<p class="wpcg-note">계좌 복사, 초대·공유 링크 복사, 문구·티켓 번호 복사 등<br>앱 안의 <b>공식 복사 버튼은 정상적으로 이용</b>할 수 있습니다.</p>' +
        '<button type="button" id="wpcgClose" class="wpcg-btn">확인했습니다</button>' +
        '<div class="wpcg-foot">© 2026 wangpro.kr · 안왕섭(왕교수)</div>' +
      '</div>';
    (document.body || document.documentElement).appendChild(ov);

    var btn = ov.querySelector('#wpcgClose');
    if (btn) {
      btn.addEventListener('click', function (e) {
        try { e.stopPropagation(); } catch (_) {}
        hideGuard();
      });
    }
    ov.addEventListener('click', function (e) {
      if (e.target === ov) hideGuard();
    });
    return ov;
  }

  function showGuard() {
    var ov = ensureModal();
    try {
      var now = Date.now();
      if (ov.classList.contains('wpcg-on') && now - lastShow < 900) return;
      lastShow = now;
      ov.classList.add('wpcg-on');
      ov.setAttribute('aria-hidden', 'false');
      var card = ov.querySelector('#wpcgCard');
      if (card) { card.style.animation = 'none'; void card.offsetWidth; card.style.animation = ''; }
    } catch (e) {}
  }

  function hideGuard() {
    var ov = document.getElementById(MODAL_ID);
    if (!ov) return;
    try {
      ov.classList.remove('wpcg-on');
      ov.setAttribute('aria-hidden', 'true');
    } catch (e) {}
  }

  /* ── 이벤트 차단 (window 캡처 — 페이지 자체 가드보다 먼저 실행) ── */
  window.addEventListener('contextmenu', function (e) {
    if (inModal(e.target) || officiallyAllowed() || selectableByStyle(e.target)) return;
    stop(e);
    showGuard();
  }, true);

  window.addEventListener('copy', function (e) {
    if (inModal(e.target) || officiallyAllowed() || selectableByStyle(e.target) || selectionAllowed()) return;
    stop(e);
    showGuard();
  }, true);

  window.addEventListener('cut', function (e) {
    if (inModal(e.target) || officiallyAllowed() || selectableByStyle(e.target) || selectionAllowed()) return;
    stop(e);
    showGuard();
  }, true);

  /* 드래그 복사는 조용히 차단 (모달은 우클릭·복사·소스 열람 시도에만) */
  window.addEventListener('dragstart', function (e) {
    if (inModal(e.target) || inField(e.target)) return;
    stop(e);
  }, true);

  window.addEventListener('selectstart', function (e) {
    if (inModal(e.target) || officiallyAllowed() || selectableByStyle(e.target)) return;
    stop(e);
  }, true);

  window.addEventListener('keydown', function (e) {
    var key = e.key || '';
    var k = key.toLowerCase();
    var code = e.keyCode || e.which || 0;
    var mod = e.ctrlKey || e.metaKey;
    var shift = e.shiftKey;

    /* 모달이 열려 있으면 Esc 로 닫기 */
    if (k === 'escape' || key === 'Esc' || code === 27) {
      var ov = document.getElementById(MODAL_ID);
      if (ov && ov.classList.contains('wpcg-on')) { hideGuard(); stop(e); }
      return;
    }

    /* 소스 보기 · 저장 · 개발자도구: 본문·입력칸 구분 없이 차단 + 경고 모달 */
    var isSourceKey =
      key === 'F12' || code === 123 ||
      (mod && shift && (k === 'i' || k === 'j' || k === 'c')) ||
      (mod && !shift && (k === 'u' || k === 's'));
    if (isSourceKey) {
      stop(e);
      showGuard();
      return;
    }

    if (mod && !shift && k === 'c') {
      /* 입력칸 포커스 중에는 Ctrl/Cmd+C 정상 허용 */
      if (inField(e.target) || officiallyAllowed() || selectableByStyle(e.target) || selectionAllowed()) return;
      stop(e);
      showGuard();
      return;
    }

    if (mod && !shift && k === 'x') {
      if (inField(e.target) || selectionAllowed()) return;
      stop(e);
      showGuard();
      return;
    }

    /* Ctrl/Cmd+V 는 막지 않는다 (입력칸 붙여넣기 정상) */

    if (mod && !shift && k === 'a') {
      if (inField(e.target)) return;
      stop(e);   // 본문 전체 선택 차단 (조용히)
    }
  }, true);

  /* 검증·디버그용 (차단 로직에는 영향 없음) */
  window.WP_COPY_GUARD = {
    modalId: MODAL_ID,
    show: showGuard,
    hide: hideGuard,
    isOpen: function () {
      var ov = document.getElementById(MODAL_ID);
      return !!(ov && ov.classList.contains('wpcg-on'));
    }
  };
})();
