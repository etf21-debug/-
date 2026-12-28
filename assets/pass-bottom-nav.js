/*!
 * 📱 PASS 하단 6칸 고정 바 — 공용 1파일  (/assets/pass-bottom-nav.js · 2026-12-28)
 * ---------------------------------------------------------------------------
 * · /pass/index.html 의 하단 고정 바(.bottom-nav · 6칸 · 딥 에메랄드 × 샴페인 골드)를
 *   sonhae · gosi7 · kofia 도 그대로 재사용한다. (디자인·높이·색·활성 표시는 각 앱 style.css)
 * · 각 앱 index.html 의 </body> 직전 한 줄로 연결:
 *     <script src="/assets/pass-bottom-nav.js?v=20261228" defer></script>
 * · 버튼 규칙
 *     <button class="nav-btn" data-nav="home">                → 상세 화면이면 #dvBack(← 홈으로) 클릭, 홈이면 맨 위로
 *     <button class="nav-btn" data-nav="X" data-target="CSS">  → 앱의 실제 화면 전환 요소(타일·카드·푸터 링크)를 그대로 클릭
 *     <button class="nav-btn" data-nav="X" data-title="글자">  → 상세 화면 #dvTitle 에 이 글자가 있으면 활성 표시
 *     <a class="nav-btn" href="...">                           → 실제 페이지로 기본 이동 (JS 불필요)
 * · 활성 표시(.on) : 상세 화면이면 #dvTitle 글자에서 data-title 부분문자열로 판별, 홈이면 홈 버튼
 * · 외부 전송 0 · 쿠키 0 · 의존성 0 · 앱 기능·데이터를 건드리지 않는다
 */
(function () {
  'use strict';
  var nav = document.getElementById('bottomNav');
  if (!nav || nav.getAttribute('data-pbnav-bound') === '1') return;
  nav.setAttribute('data-pbnav-bound', '1');
  var det = document.getElementById('detailView');
  var btns = Array.prototype.slice.call(nav.querySelectorAll('.nav-btn'));

  function setActive(key) {
    btns.forEach(function (b) {
      var on = b.getAttribute('data-nav') === key;
      b.classList.toggle('on', on);
      if (on) b.setAttribute('aria-current', 'page');
      else b.removeAttribute('aria-current');
    });
  }

  function derive() {
    if (!det || det.hidden) return 'home';
    var t = (document.getElementById('dvTitle') || {}).textContent || '';
    for (var i = 0; i < btns.length; i++) {
      var m = btns[i].getAttribute('data-title');
      if (m && t.indexOf(m) !== -1) return btns[i].getAttribute('data-nav');
    }
    return 'home';
  }

  function sync() { setActive(derive()); }

  nav.addEventListener('click', function (e) {
    var b = e.target && e.target.closest ? e.target.closest('.nav-btn') : null;
    if (!b) return;
    if (b.tagName === 'A' || b.hasAttribute('href')) return;
    e.preventDefault();
    var key = b.getAttribute('data-nav');
    if (key === 'home') {
      if (det && !det.hidden) {
        var back = document.getElementById('dvBack');
        if (back) back.click();
      } else {
        try { window.scrollTo(0, 0); } catch (_e) {}
      }
      return;
    }
    var sel = b.getAttribute('data-target');
    var el = sel ? document.querySelector(sel) : null;
    if (el) el.click();
    sync();
  });

  window.addEventListener('hashchange', sync);
  window.addEventListener('popstate', sync);
  if (det && window.MutationObserver) {
    new MutationObserver(sync).observe(det, { attributes: true, attributeFilter: ['hidden'] });
    var dt = document.getElementById('dvTitle');
    if (dt) new MutationObserver(sync).observe(dt, { childList: true, characterData: true, subtree: true });
  }
  sync();
})();
