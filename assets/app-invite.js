/*!
 * 💌 「1초 초대장 공유 + 홈 화면 고정」 공용 스크립트 — /assets/app-invite.js · 2026-12-30
 * ---------------------------------------------------------------------------
 * · [data-w365inv="share"]   → navigator.share({title, text}) 로 카톡·문자 등 OS 공유 시트 호출
 *                              지원 안 하면(또는 실패 시) 문구를 클립보드로 자동 복사 +
 *                              "복사 완료! 카톡방에 붙여넣기 하세요" 토스트
 * · [data-w365inv="install"] → beforeinstallprompt 이벤트가 있으면 즉시 설치 팝업(prompt())
 *                              없으면 1줄 안내 모달 — iPhone: "공유 버튼(□↑) → 홈 화면에 추가"
 *                                                            Android: "우측 상단 ⋮ → 홈 화면에 추가"
 * · 공유 문구 = 버튼이 속한 [data-w365inv-text] 블록의 data-w365inv-text 값 (앱마다 1곳)
 * · 클릭은 document 위임 → pass 앱 홈 재렌더(homeBody.innerHTML) 뒤에도 그대로 동작
 * · 복사는 앱 자체 [복사] 와 같은 공식 경로(navigator.clipboard → textarea+execCommand)라
 *   복사방지 가드(copy-guard · pass-shield · sonhae-shield)를 우회하지 않는다
 * · 외부 요청 0 · 쿠키 0 · 저장(localStorage) 0 · 의존성 0
 */
(function () {
  'use strict';
  if (window.__w365Invite) return;
  window.__w365Invite = true;

  var deferred = null; /* beforeinstallprompt */
  var toastEl = null, modalEl = null, toastTimer = 0;

  function isIOS() {
    var ua = navigator.userAgent || '';
    return /iphone|ipad|ipod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  }
  function isAndroid() { return /Android/i.test(navigator.userAgent || ''); }
  function isInApp() {
    return /KAKAOTALK|Instagram|FBAN|FBAV|NAVER\(|;\s*wv\)|Band|DaumApps|Line\/|Snapchat|TikTok/i.test(navigator.userAgent || '');
  }

  /* ── 토스트 ─────────────────────────────────────────────── */
  function ensureToast() {
    if (toastEl && toastEl.isConnected) return toastEl;
    toastEl = document.getElementById('w365InvToast');
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.id = 'w365InvToast';
      toastEl.setAttribute('role', 'status');
      toastEl.setAttribute('aria-live', 'polite');
      (document.body || document.documentElement).appendChild(toastEl);
    }
    return toastEl;
  }
  function toast(msg) {
    var t = ensureToast();
    if (!t) return;
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { try { t.classList.remove('show'); } catch (e) {} }, 3200);
  }

  /* ── 복사 (공식 복사 경로) ───────────────────────────────── */
  function legacyCopy(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.setAttribute('aria-hidden', 'true');
      ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0;font-size:16px;';
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      try { ta.setSelectionRange(0, text.length); } catch (e) {}
      var ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return !!ok;
    } catch (e) { return false; }
  }
  function copyText(text) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      try {
        return navigator.clipboard.writeText(text).then(
          function () { return true; },
          function () { return legacyCopy(text); }
        );
      } catch (e) { /* fall through */ }
    }
    return Promise.resolve(legacyCopy(text));
  }

  /* ── 1초 초대장 보내기 ──────────────────────────────────── */
  function shareTextOf(btn) {
    var host = btn && btn.closest ? btn.closest('[data-w365inv-text]') : null;
    return host ? String(host.getAttribute('data-w365inv-text') || '') : '';
  }
  function onShare(btn) {
    var msg = shareTextOf(btn);
    if (!msg) return;

    var fallbackCopy = function () {
      copyText(msg).then(function (ok) {
        if (ok) toast('복사 완료! 카톡방에 붙여넣기 하세요');
        else toast('복사가 안 됐어요. 링크를 길게 눌러 복사해 주세요');
      });
    };

    if (typeof navigator.share === 'function') {
      var data = { title: document.title || '초대장', text: msg };
      try {
        var p = navigator.share(data);
        if (p && typeof p.then === 'function') {
          p.then(function () {
            toast('초대장을 보냈어요!');
          }, function (err) {
            /* 사용자가 공유 시트를 닫은 경우(AbortError)는 조용히 끝 */
            if (err && (err.name === 'AbortError' || err.name === 'NotAllowedError')) return;
            fallbackCopy();
          });
          return;
        }
        return; /* 구형: 반환값 없음 → 시트가 떴다고 보고 종료 */
      } catch (e) { /* 지원 함수라도 호출 실패 → 복사 폴백 */ }
    }
    fallbackCopy();
  }

  /* ── 홈 화면에 앱처럼 저장 ──────────────────────────────── */
  function guideLine() {
    if (isIOS()) return '공유 버튼(□↑) → 홈 화면에 추가';
    if (isAndroid()) return '우측 상단 ⋮ → 홈 화면에 추가';
    return '주소창 오른쪽 설치 아이콘 → 앱 설치';
  }
  function ensureModal() {
    if (modalEl && modalEl.isConnected) return modalEl;
    modalEl = document.getElementById('w365InvModal');
    if (modalEl) return modalEl;
    modalEl = document.createElement('div');
    modalEl.id = 'w365InvModal';
    modalEl.setAttribute('role', 'dialog');
    modalEl.setAttribute('aria-modal', 'true');
    modalEl.setAttribute('aria-hidden', 'true');
    modalEl.setAttribute('aria-labelledby', 'w365InvModalTitle');
    modalEl.innerHTML =
      '<div class="w365inv-ov" data-w365inv-close="1"></div>' +
      '<div class="w365inv-panel" role="document">' +
        '<span class="w365inv-m-ico" aria-hidden="true">📲</span>' +
        '<h3 class="w365inv-m-t" id="w365InvModalTitle">홈 화면에 앱처럼 저장</h3>' +
        '<p class="w365inv-m-line" id="w365InvModalLine"></p>' +
        '<p class="w365inv-m-note" id="w365InvModalNote" hidden></p>' +
        '<button type="button" class="w365inv-m-ok" data-w365inv-close="1">확인</button>' +
      '</div>';
    (document.body || document.documentElement).appendChild(modalEl);
    return modalEl;
  }
  function showGuide() {
    var m = ensureModal();
    if (!m) return;
    var line = m.querySelector('#w365InvModalLine');
    var note = m.querySelector('#w365InvModalNote');
    if (line) line.textContent = guideLine();
    if (note) {
      var inapp = isInApp();
      note.hidden = !inapp;
      note.textContent = inapp ? '앱 안 브라우저라면 ⋮ → ‘브라우저에서 열기’ 후 다시 눌러 주세요.' : '';
    }
    m.classList.add('show');
    m.setAttribute('aria-hidden', 'false');
    var ok = m.querySelector('.w365inv-m-ok');
    if (ok) { try { ok.focus(); } catch (e) {} }
  }
  function hideGuide() {
    if (!modalEl) return;
    modalEl.classList.remove('show');
    modalEl.setAttribute('aria-hidden', 'true');
  }
  function onInstall() {
    if (deferred) {
      var ev = deferred;
      deferred = null;
      try {
        ev.prompt();
        var ch = ev.userChoice;
        if (ch && typeof ch.then === 'function') ch.then(function () {}, function () {});
        return;
      } catch (e) { /* 프롬프트 이미 사용됨 등 → 안내 모달로 폴백 */ }
    }
    showGuide();
  }

  /* ── 이벤트 위임 ───────────────────────────────────────── */
  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var close = t.closest('[data-w365inv-close]');
    if (close) { hideGuide(); return; }
    var el = t.closest('[data-w365inv]');
    if (!el) return;
    var act = el.getAttribute('data-w365inv');
    if (act === 'share') { e.preventDefault(); onShare(el); }
    else if (act === 'install') { e.preventDefault(); onInstall(); }
  });
  document.addEventListener('keydown', function (e) {
    if ((e.key === 'Escape' || e.key === 'Esc') && modalEl && modalEl.classList.contains('show')) hideGuide();
  });
  window.addEventListener('beforeinstallprompt', function (e) {
    try { e.preventDefault(); } catch (err) {}
    deferred = e;
  });
  window.addEventListener('appinstalled', function () { deferred = null; });
})();
