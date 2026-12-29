/* =====================================================================
   🔔 2027 업무방법서(업방) 공개 알림 신청 모달 — wangpro.kr/sonhae/ (2026-12-30)
   · 서버·외부 전송 0 — 수신 동의 체크 후 메일(mailto:casok@naver.com) ·
     문자(sms:061-684-2220) 앱을 여는 방식만 사용
   · 정보통신망법 제50조: [필수] 수신 동의 체크 전에는 신청 버튼 비활성
   · 문구는 모두 자체 작성 · 개인번호 미노출
   ===================================================================== */
(function () {
  'use strict';

  var MAIL = 'casok@naver.com';
  var SMS = '061-684-2220';
  var SUBJECT = '2027 손해평가사 2차 업방 공개 알림 신청';
  var BODY = '[2027 손해평가사 2차 업방 공개 알림 신청]\n'
    + '- 이름: \n'
    + '- 받을 이메일(또는 전화번호): \n'
    + '- 수신 동의: 예 (2026-12-30 · 정보통신망법 제50조)';

  function init() {
    var modal = document.getElementById('ubbangModal');
    var openBtn = document.getElementById('ubbangNotifyBtn');
    if (!modal || !openBtn) return;
    var back = document.getElementById('ubbangModalBack');
    var closeBtn = document.getElementById('ubbangModalClose');
    var consent = document.getElementById('ubbangConsent');
    var note = document.getElementById('ubbangConsentNote');
    var mailBtn = document.getElementById('ubbangMailBtn');
    var smsBtn = document.getElementById('ubbangSmsBtn');
    var copyBtn = document.getElementById('ubbangCopyBtn');
    var lastFocus = null;

    try {
      mailBtn.setAttribute('href', 'mailto:' + MAIL + '?subject=' + encodeURIComponent(SUBJECT) + '&body=' + encodeURIComponent(BODY));
      smsBtn.setAttribute('href', 'sms:' + SMS + '?body=' + encodeURIComponent(BODY));
    } catch (e) {}

    function applyConsent() {
      var ok = !!(consent && consent.checked);
      if (mailBtn) mailBtn.setAttribute('aria-disabled', ok ? 'false' : 'true');
      if (smsBtn) smsBtn.setAttribute('aria-disabled', ok ? 'false' : 'true');
      if (copyBtn) copyBtn.disabled = !ok;
      if (note) {
        note.textContent = ok
          ? '동의 완료 — 아래에서 메일·문자 중 편한 방법으로 신청하세요.'
          : '동의에 체크하면 아래 신청 버튼이 열립니다.';
        note.className = 'ubbang-modal-note' + (ok ? ' on' : '');
      }
    }

    function openModal() {
      lastFocus = document.activeElement;
      modal.hidden = false;
      applyConsent();
      try { if (consent) consent.focus(); } catch (e) {}
    }

    function closeModal() {
      modal.hidden = true;
      try { if (lastFocus && lastFocus.focus) lastFocus.focus(); } catch (e) {}
    }

    openBtn.addEventListener('click', openModal);
    if (closeBtn) closeBtn.addEventListener('click', closeModal);
    if (back) back.addEventListener('click', closeModal);
    if (consent) consent.addEventListener('change', applyConsent);

    document.addEventListener('keydown', function (ev) {
      if (!modal.hidden && (ev.key === 'Escape' || ev.keyCode === 27)) closeModal();
    });

    /* 동의 전에는 메일·문자 링크가 열리지 않도록 한 번 더 막는다 */
    function guard(ev) {
      if (!consent || !consent.checked) {
        if (ev) ev.preventDefault();
        if (note) {
          note.textContent = '먼저 [필수] 수신 동의에 체크해 주세요.';
          note.className = 'ubbang-modal-note warn';
        }
        try { if (consent) consent.focus(); } catch (e) {}
      }
    }
    if (mailBtn) mailBtn.addEventListener('click', guard);
    if (smsBtn) smsBtn.addEventListener('click', guard);

    /* 신청 문구 복사 */
    if (copyBtn) {
      copyBtn.addEventListener('click', function () {
        if (copyBtn.disabled) return;
        var done = function () {
          var old = copyBtn.textContent;
          copyBtn.textContent = '📋 복사됨 ✓';
          setTimeout(function () { copyBtn.textContent = old; }, 1800);
        };
        var fail = function () {
          var old = copyBtn.textContent;
          copyBtn.textContent = '복사가 안 되면 길게 눌러 직접 복사해 주세요';
          setTimeout(function () { copyBtn.textContent = old; }, 2600);
        };
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(BODY).then(done, function () { fallbackCopy(done, fail); });
        } else {
          fallbackCopy(done, fail);
        }
      });
    }

    function fallbackCopy(done, fail) {
      try {
        var ta = document.createElement('textarea');
        ta.value = BODY;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.left = '-9999px';
        document.body.appendChild(ta);
        ta.select();
        var ok = document.execCommand('copy');
        document.body.removeChild(ta);
        if (ok) done(); else fail();
      } catch (e) { fail(); }
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
