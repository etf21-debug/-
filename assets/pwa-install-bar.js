/*!
 * 📲 wang365 홈화면 설치 바 — wangpro.kr 전 앱 공통 1파일  (/assets/pwa-install-bar.js · 2026-12-25)
 * ---------------------------------------------------------------------------
 * · pass/index.html  의 #pwaInstall  디자인(딥 에메랄드 × 샴페인 골드 둥근 카드 바)을 100% 그대로 계승
 *   왼쪽 📲 아이콘 + `홈화면에 {앱이름} 앱 설치` + 1줄 안내 + [설치] 골드 버튼 + [✕] 닫기 버튼
 * · 각 앱 index.html 의 </body> 직전 <script> 1줄로 연결:
 *     <script src="/assets/pwa-install-bar.js?v=20261225" id="wang365PwaInstallScript"
 *             data-slug="jangmi" data-app="장미부동산" data-offset-bottom="170px" defer></script>
 *   · data-slug          : localStorage 키 구분자 (wang365.pwa.dismiss.<slug>) — 앱마다 따로
 *   · data-app           : 바 제목에 들어가는 앱 이름 (`홈화면에 {앱} 앱 설치`)
 *   · data-offset-bottom : 바의 bottom 위치(px) — 앱별 하단 고정 도크·바·플로팅 버튼 위로 안전 지정
 *   · data-sub           : (선택) 안내 1줄 문구
 *   · data-icon          : (선택) 아이콘 이모지 (기본 📲)
 * · beforeinstallprompt (안드로이드 크롬·삼성인터넷·데스크톱 크롬) → [설치] 클릭 시 네이티브 설치 프롬프트 호출
 * · iOS Safari / 미지원 브라우저 → [설치] 클릭 시 1줄 안내 토스트 (`공유 버튼(□↑) → 홈 화면에 추가`)
 * · display-mode: standalone(이미 홈화면 앱으로 열림) 또는 ✕ 닫기 후 7일간 숨김
 *     localStorage: wang365.pwa.dismiss.<slug>  (닫은 시각 timestamp · 7일 후 자동 재표시 · 설치 완료 시 'installed')
 * · 표시 중에는 body padding-bottom 을 바 높이만큼 늘려 푸터·고지 문구가 가리지 않게 한다
 * · 외부 전송 0 · 쿠키 0 · 의존성 0 · 다른 앱의 기능·데이터를 건드리지 않는다
 */
(function () {
  'use strict';
  if (window.__w365PwaBar) return;
  window.__w365PwaBar = true;

  var sc = document.currentScript || document.getElementById('wang365PwaInstallScript');
  function A(n, d) { try { return (sc && sc.getAttribute && sc.getAttribute(n)) || d || ''; } catch (e) { return d || ''; } }

  var slug = String(A('data-slug', '')).trim();
  if (!slug) {
    var pn = location.pathname.replace(/index\.html?$/i, '').replace(/^\/+|\/+$/g, '');
    slug = (pn || 'root').replace(/[^a-z0-9_-]/gi, '-');
  }
  var appName = String(A('data-app', '')).trim() || String(document.title || '').split(/[|·—]/)[0].trim() || 'wangpro';
  var subText = String(A('data-sub', '')).trim() || '오프라인에서도 이어서 보고, 한 번 눌러 바로 열기';
  var offset = String(A('data-offset-bottom', '')).trim() || '14px';
  if (/^\d+(\.\d+)?$/.test(offset)) offset += 'px';
  var emoji = String(A('data-icon', '')).trim() || '📲';

  var KEY = 'wang365.pwa.dismiss.' + slug;
  var WEEK = 7 * 24 * 60 * 60 * 1000;
  var BAR_ID = 'wang365PwaInstall';
  var TOAST_ID = 'wang365PwaToast';

  function dismissed() {
    try {
      var v = localStorage.getItem(KEY);
      if (!v) return false;
      if (v === 'installed') return true;
      var t = parseInt(v, 10);
      if (!isFinite(t)) return v === '1';
      return (Date.now() - t) < WEEK;
    } catch (e) { return false; }
  }
  function stamp(v) { try { localStorage.setItem(KEY, v); } catch (e) {} }
  function isStandalone() {
    try {
      if (navigator.standalone === true) return true;
      if (window.matchMedia) {
        if (window.matchMedia('(display-mode: standalone)').matches) return true;
        if (window.matchMedia('(display-mode: minimal-ui)').matches) return true;
      }
    } catch (e) {}
    return false;
  }

  /* ===== 스타일 — pass/index.html #pwaInstall 과 같은 색·모양·간격 ===== */
  var CSS = [
    '#' + BAR_ID + '{position:fixed;left:10px;right:10px;bottom:calc(' + offset + ' + env(safe-area-inset-bottom,0px));z-index:100;max-width:760px;margin:0 auto;display:none;align-items:center;gap:9px;padding:9px 10px;border-radius:16px;background:linear-gradient(135deg,#0a2d27 0%,#0D3B34 52%,#145247 100%);border:1.5px solid rgba(212,175,55,.78);box-shadow:0 14px 34px rgba(3,18,15,.5);color:#fff;box-sizing:border-box;font-family:-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Pretendard","Noto Sans KR","Malgun Gothic",sans-serif;text-align:left;line-height:1.25;letter-spacing:0}',
    '#' + BAR_ID + '.show{display:flex}',
    '#' + BAR_ID + ' *{box-sizing:border-box}',
    '#' + BAR_ID + ' .w365pwa-ic{flex:0 0 36px;width:36px;height:36px;border-radius:11px;display:flex;align-items:center;justify-content:center;font-size:18px;line-height:1;background:linear-gradient(145deg,#FBEAAE,#D4AF37);box-shadow:inset 0 1px 0 rgba(255,255,255,.5)}',
    '#' + BAR_ID + ' .w365pwa-tx{flex:1;min-width:0;display:flex;flex-direction:column;gap:1px}',
    '#' + BAR_ID + ' .w365pwa-tx b{display:block;font-size:12.5px;font-weight:900;letter-spacing:-.02em;color:#FFF4CE;line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin:0;padding:0}',
    '#' + BAR_ID + ' .w365pwa-tx small{display:block;font-size:10px;font-weight:800;color:#C7DAD3;line-height:1.3;letter-spacing:-.02em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin:0;padding:0}',
    '#' + BAR_ID + ' .w365pwa-btn{flex:0 0 auto;appearance:none;-webkit-appearance:none;border:0;cursor:pointer;font-family:inherit;font-size:12px;font-weight:900;color:#082923;background:linear-gradient(145deg,#FBEAAE,#D4AF37);border-radius:999px;padding:8px 12px;white-space:nowrap;line-height:1.2;-webkit-tap-highlight-color:transparent;margin:0;min-height:0;min-width:0;width:auto;box-shadow:none;letter-spacing:-.01em}',
    '#' + BAR_ID + ' .w365pwa-btn:active{transform:translateY(1px)}',
    '#' + BAR_ID + ' .w365pwa-x{flex:0 0 34px;width:34px;height:34px;border-radius:50%;border:1px solid rgba(212,175,55,.6);background:rgba(255,255,255,.16);color:#FFF4CE;font-family:inherit;font-size:14px;font-weight:900;cursor:pointer;line-height:1;display:flex;align-items:center;justify-content:center;padding:0;-webkit-tap-highlight-color:transparent;appearance:none;-webkit-appearance:none;margin:0;min-height:0;min-width:0;box-shadow:none}',
    '#' + BAR_ID + ' .w365pwa-x:active{transform:scale(.94)}',
    '@media (max-width:360px){#' + BAR_ID + ' .w365pwa-tx b{font-size:11.5px}#' + BAR_ID + ' .w365pwa-tx small{font-size:9px}}',
    '#' + TOAST_ID + '{position:fixed;left:50%;transform:translate(-50%,8px);bottom:calc(' + offset + ' + 68px + env(safe-area-inset-bottom,0px));z-index:2147482500;max-width:calc(100vw - 24px);width:max-content;padding:10px 15px;border-radius:999px;background:rgba(8,41,35,.97);color:#FFF4CE;border:1px solid rgba(212,175,55,.72);font-family:-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Pretendard","Noto Sans KR","Malgun Gothic",sans-serif;font-size:12.5px;font-weight:800;letter-spacing:-.02em;text-align:center;line-height:1.35;box-shadow:0 10px 26px rgba(0,0,0,.35);opacity:0;pointer-events:none;transition:opacity .18s ease,transform .18s ease;box-sizing:border-box}',
    '#' + TOAST_ID + '.show{opacity:1;transform:translate(-50%,0)}'
  ].join('\n');

  var bar = null, toast = null, shown = false, prevPad = null, tTimer = null, deferred = null;

  function ensureDom() {
    if (bar && bar.parentNode) return true;
    var host = document.body || document.documentElement;
    if (!host) return false;
    if (!document.getElementById('wang365PwaStyle')) {
      var st = document.createElement('style');
      st.id = 'wang365PwaStyle';
      st.appendChild(document.createTextNode(CSS));
      (document.head || document.documentElement).appendChild(st);
    }
    if (!document.getElementById(BAR_ID)) {
      bar = document.createElement('div');
      bar.id = BAR_ID;
      bar.setAttribute('role', 'region');
      bar.setAttribute('aria-label', '홈화면에 ' + appName + ' 앱 설치');
      var ic = document.createElement('span'); ic.className = 'w365pwa-ic'; ic.setAttribute('aria-hidden', 'true'); ic.textContent = emoji;
      var tx = document.createElement('span'); tx.className = 'w365pwa-tx';
      var ttl = document.createElement('b'); ttl.id = 'wang365PwaInstallTitle'; ttl.textContent = '홈화면에 ' + appName + ' 앱 설치';
      var sub = document.createElement('small'); sub.id = 'wang365PwaInstallSub'; sub.textContent = subText;
      tx.appendChild(ttl); tx.appendChild(sub);
      var btn = document.createElement('button'); btn.type = 'button'; btn.className = 'w365pwa-btn'; btn.id = 'wang365PwaInstallBtn'; btn.textContent = '설치';
      var x = document.createElement('button'); x.type = 'button'; x.className = 'w365pwa-x'; x.id = 'wang365PwaInstallClose'; x.setAttribute('aria-label', '설치 배너 닫기'); x.textContent = '✕';
      bar.appendChild(ic); bar.appendChild(tx); bar.appendChild(btn); bar.appendChild(x);
      host.appendChild(bar);
    } else {
      bar = document.getElementById(BAR_ID);
    }
    if (!document.getElementById(TOAST_ID)) {
      toast = document.createElement('div');
      toast.id = TOAST_ID;
      toast.setAttribute('role', 'status');
      toast.setAttribute('aria-live', 'polite');
      host.appendChild(toast);
    } else {
      toast = document.getElementById(TOAST_ID);
    }
    if (!bar.__w365bound) {
      var b2 = document.getElementById('wang365PwaInstallBtn');
      var x2 = document.getElementById('wang365PwaInstallClose');
      if (b2) b2.addEventListener('click', onInstall);
      if (x2) x2.addEventListener('click', function () { stamp(String(Date.now())); hide(); });
      bar.__w365bound = true;
    }
    return true;
  }

  function toastShow(msg) {
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add('show');
    clearTimeout(tTimer);
    tTimer = setTimeout(function () { try { toast.classList.remove('show'); } catch (e) {} }, 3400);
  }

  function guide() {
    var ua = navigator.userAgent || '';
    var iOS = /iphone|ipad|ipod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    if (iOS) toastShow('공유 버튼(□↑) → 홈 화면에 추가');
    else if (/Android/i.test(ua)) toastShow('브라우저 메뉴 ⋮ → 홈 화면에 추가');
    else toastShow('주소창 오른쪽 설치 아이콘 → 앱 설치');
  }

  function reserveSpace(on) {
    try {
      if (!document.body) return;
      if (on) {
        if (prevPad === null) prevPad = document.body.style.paddingBottom;
        var base = parseFloat(getComputedStyle(document.body).paddingBottom) || 0;
        var h = (bar && bar.getBoundingClientRect().height) || 56;
        document.body.style.paddingBottom = Math.round(base + h + 14) + 'px';
      } else if (prevPad !== null) {
        document.body.style.paddingBottom = prevPad;
        prevPad = null;
      }
    } catch (e) {}
  }

  function show() {
    if (shown) return;
    if (dismissed() || isStandalone()) return;
    if (!ensureDom()) return;
    shown = true;
    bar.classList.add('show');
    reserveSpace(true);
  }
  function hide() {
    if (!shown) return;
    shown = false;
    if (bar) bar.classList.remove('show');
    reserveSpace(false);
  }
  function onInstalled() {
    stamp('installed');
    hide();
  }

  function onInstall() {
    if (deferred) {
      var ev = deferred;
      deferred = null;
      try {
        ev.prompt();
        var ch = ev.userChoice;
        if (ch && typeof ch.then === 'function') {
          ch.then(function (c) { if (c && c.outcome === 'accepted') onInstalled(); else hide(); });
        }
      } catch (e) { guide(); }
    } else {
      guide();
    }
  }

  window.addEventListener('beforeinstallprompt', function (e) {
    try { e.preventDefault(); } catch (err) {}
    deferred = e;
    show();
  });
  window.addEventListener('appinstalled', onInstalled);

  function boot() {
    if (dismissed() || isStandalone()) return;
    if (!ensureDom()) return;
    setTimeout(show, 1200);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
