/*!
 * 기출 PASS — 채점·정답·해설 화면 상단 3종 순환 슬림 바 (2026-12-24)
 * ---------------------------------------------------------------------------
 * · index.html · units.html · mock.html · mock2.html 공용 (defer 로 불러옴)
 * · 문제를 풀기 전(홈·OMR 시험·보기 선택 전)에는 절대 노출하지 않는다.
 * · 채점 결과 / 정답·해설 / 오답노트 / 학습 완료 화면이 실제로 열렸을 때만
 *   기존 상단 고정 바 바로 아래에 1줄 슬림 바(position:sticky)로 나타난다.
 * · 3종 안내가 5초마다 자연스럽게 순환:
 *     ① 💳 공인중개사 PASS 유료 구독 안내 — 신한은행 110-554-361994 (유옥) · 1·2차 월 3,900원 · 동차 5,900원 · 시즌권 29,000원 [복사]
 *     ② 💬 혼자 공부 외로울 땐? — PASS 합격톡 입장 (6386) [입장 ›]
 *     ③ 🏢 합격 후 실무 · 여수 소식 — 우미린 분양 · 장미앱 둘러보기 [보기 ›]
 * · 좌우 스와이프 · 점 터치로 직접 넘길 수 있고, alert/confirm/prompt 없음.
 * · 모든 DOM 은 createElement / textContent 로만 생성(XSS 안전).
 */
(function () {
  'use strict';
  if (window.__passResultBarLoaded) return;
  window.__passResultBarLoaded = true;

  var ACCOUNT = '110-554-361994';
  var ROTATE_MS = 5000;
  var SLIDES = [
    { icon: '💳', title: '공인중개사 PASS 유료 구독 안내', sub: '신한은행 110-554-361994 (유옥) · 1·2차 월 3,900원 · 동차 5,900원 · 시즌권 29,000원', act: '복사', kind: 'copy' },
    { icon: '💬', title: '혼자 공부 외로울 땐?', sub: 'PASS 합격톡 입장 (6386)', act: '입장 ›', kind: 'link', href: './talk.html', blank: false },
    { icon: '🏢', title: '합격 후 실무 · 여수 소식', sub: '우미린 분양 · 장미앱 둘러보기', act: '보기 ›', kind: 'link', href: 'https://wangpro.kr/soje/?src=pass_res', blank: true }
  ];

  /* ---------- CSS (한 번만 삽입) ---------- */
  var CSS = '' +
    '.pass-rb{position:sticky;top:0;z-index:41;display:none;width:100%;box-sizing:border-box;background:linear-gradient(135deg,#082923 0%,#0B3D2E 55%,#145244 100%);color:#fff;border-bottom:1px solid rgba(212,175,55,.62);box-shadow:0 4px 14px rgba(5,32,28,.22);-webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none;touch-action:pan-y}' +
    '.pass-rb.on{display:block}' +
    '.pass-rb-in{max-width:820px;margin:0 auto;box-sizing:border-box;display:flex;align-items:center;gap:6px;padding:5px 8px 5px 11px;min-height:48px}' +
    '.pass-rb-ic{flex:0 0 22px;width:22px;text-align:center;font-size:17px;line-height:1}' +
    '.pass-rb-txt{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;justify-content:center;gap:1px;overflow:hidden}' +
    '.pass-rb-t{display:block;font-size:12.5px;font-weight:900;letter-spacing:-.02em;line-height:1.28;color:#FFFFFF;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.pass-rb-s{display:block;font-size:10.5px;font-weight:800;letter-spacing:-.02em;line-height:1.28;color:#F3DF9A;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.pass-rb-dots{flex:0 0 auto;display:flex;align-items:center}' +
    '.pass-rb-dot{appearance:none;-webkit-appearance:none;border:0;background:transparent;padding:0;margin:0;width:15px;height:32px;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;-webkit-tap-highlight-color:transparent}' +
    '.pass-rb-dot i{display:block;width:5px;height:5px;border-radius:50%;background:rgba(255,255,255,.34);transition:background .2s,transform .2s,box-shadow .2s}' +
    '.pass-rb-dot.on i{background:#D4AF37;transform:scale(1.4);box-shadow:0 0 0 2px rgba(212,175,55,.28)}' +
    '.pass-rb-act{flex:0 0 auto;appearance:none;-webkit-appearance:none;border:1.5px solid #9B7412;border-radius:999px;background:linear-gradient(135deg,#F8E38E 0%,#E9CA63 32%,#D4AF37 64%,#BD9224 100%);color:#0B3D2E;font:inherit;font-size:11.5px;font-weight:900;letter-spacing:-.01em;line-height:1;padding:0 11px;min-height:32px;min-width:48px;display:inline-flex;align-items:center;justify-content:center;text-decoration:none;white-space:nowrap;box-shadow:0 2px 7px rgba(0,0,0,.24);cursor:pointer;-webkit-tap-highlight-color:transparent}' +
    '.pass-rb-act:active{transform:scale(.97)}' +
    '.pass-rb-slide{display:flex;align-items:center;gap:6px;flex:1 1 auto;min-width:0}' +
    '.pass-rb-slide.anim{animation:passRbIn .28s ease}' +
    '@keyframes passRbIn{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:translateY(0)}}' +
    '.pass-rb-toast{position:fixed;left:50%;top:120px;z-index:210;width:max-content;transform:translate(-50%,-6px);background:rgba(8,41,35,.97);color:#FEF3C7;border:1px solid rgba(212,175,55,.68);border-radius:16px;padding:9px 15px;font-size:12px;font-weight:800;line-height:1.45;box-shadow:0 8px 22px rgba(0,0,0,.26);opacity:0;pointer-events:none;transition:opacity .18s,transform .18s;max-width:calc(100vw - 28px);text-align:center}' +
    '.pass-rb-toast.on{opacity:1;transform:translate(-50%,0)}' +
    '@media (max-width:360px){.pass-rb-t{font-size:12px}.pass-rb-s{font-size:10px}.pass-rb-act{font-size:11px;padding:0 9px;min-width:44px}.pass-rb-dot{width:13px}}' +
    '@media (prefers-reduced-motion:reduce){.pass-rb-slide.anim{animation:none}.pass-rb-dot i{transition:none}.pass-rb-toast{transition:none}}';

  function injectCss() {
    if (document.getElementById('passRbStyle')) return;
    var st = document.createElement('style');
    st.id = 'passRbStyle';
    st.textContent = CSS;
    (document.head || document.documentElement).appendChild(st);
  }

  /* ---------- DOM ---------- */
  var bar, inner, slideEl, icEl, tEl, sEl, dotsEl, actWrap, toastEl, dotBtns = [];
  var idx = 0, timer = null, visible = false, lastHost = null, lastHead = null;

  function build() {
    injectCss();
    bar = document.createElement('div');
    bar.className = 'pass-rb';
    bar.id = 'passResultBar';
    bar.setAttribute('role', 'region');
    bar.setAttribute('aria-label', '기출 PASS 채점 화면 안내 — 공인중개사 PASS 유료 구독 안내 · PASS 합격톡 · 우미린 분양');

    inner = document.createElement('div');
    inner.className = 'pass-rb-in';

    slideEl = document.createElement('div');
    slideEl.className = 'pass-rb-slide';
    icEl = document.createElement('span');
    icEl.className = 'pass-rb-ic';
    icEl.setAttribute('aria-hidden', 'true');
    var txt = document.createElement('div');
    txt.className = 'pass-rb-txt';
    tEl = document.createElement('span');
    tEl.className = 'pass-rb-t';
    sEl = document.createElement('span');
    sEl.className = 'pass-rb-s';
    txt.appendChild(tEl);
    txt.appendChild(sEl);
    slideEl.appendChild(icEl);
    slideEl.appendChild(txt);
    inner.appendChild(slideEl);

    dotsEl = document.createElement('div');
    dotsEl.className = 'pass-rb-dots';
    dotsEl.setAttribute('role', 'tablist');
    dotsEl.setAttribute('aria-label', '안내 3종 선택');
    for (var i = 0; i < SLIDES.length; i++) {
      (function (n) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'pass-rb-dot';
        b.setAttribute('role', 'tab');
        b.setAttribute('aria-label', (n + 1) + '번 안내 보기 — ' + SLIDES[n].title);
        var d = document.createElement('i');
        b.appendChild(d);
        b.addEventListener('click', function (ev) { ev.preventDefault(); ev.stopPropagation(); go(n, true); });
        dotsEl.appendChild(b);
        dotBtns.push(b);
      })(i);
    }
    inner.appendChild(dotsEl);

    actWrap = document.createElement('span');
    actWrap.style.display = 'inline-flex';
    actWrap.style.flex = '0 0 auto';
    inner.appendChild(actWrap);

    bar.appendChild(inner);
    document.body.appendChild(bar);

    toastEl = document.createElement('div');
    toastEl.className = 'pass-rb-toast';
    toastEl.id = 'passRbToast';
    toastEl.setAttribute('role', 'status');
    toastEl.setAttribute('aria-live', 'polite');
    document.body.appendChild(toastEl);

    /* 좌우 스와이프 */
    var sx = 0, sy = 0, tracking = false;
    bar.addEventListener('touchstart', function (e) {
      if (!e.touches || e.touches.length !== 1) { tracking = false; return; }
      sx = e.touches[0].clientX; sy = e.touches[0].clientY; tracking = true; pauseTimer();
    }, { passive: true });
    bar.addEventListener('touchend', function (e) {
      if (!tracking) return;
      tracking = false;
      var t = (e.changedTouches && e.changedTouches[0]) || null;
      if (t) {
        var dx = t.clientX - sx, dy = t.clientY - sy;
        if (Math.abs(dx) > 26 && Math.abs(dx) > Math.abs(dy) * 1.2) go(idx + (dx < 0 ? 1 : -1), true);
      }
      resumeTimer();
    }, { passive: true });
    bar.addEventListener('touchcancel', function () { tracking = false; resumeTimer(); }, { passive: true });

    paint(false);
  }

  function paint(animate) {
    var sl = SLIDES[idx];
    icEl.textContent = sl.icon;
    tEl.textContent = sl.title;
    sEl.textContent = sl.sub;
    if (animate) {
      slideEl.classList.remove('anim');
      void slideEl.offsetWidth;
      slideEl.classList.add('anim');
    }
    for (var i = 0; i < dotBtns.length; i++) {
      var on = i === idx;
      dotBtns[i].classList.toggle('on', on);
      dotBtns[i].setAttribute('aria-selected', on ? 'true' : 'false');
    }
    actWrap.textContent = '';
    if (sl.kind === 'copy') {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'pass-rb-act';
      b.id = 'passRbCopy';
      b.textContent = sl.act;
      b.setAttribute('aria-label', '신한은행 계좌번호 ' + ACCOUNT + ' 복사 — 공인중개사 PASS 유료 구독 안내 (예금주 유옥)');
      b.addEventListener('click', function (ev) { ev.preventDefault(); ev.stopPropagation(); copyAccount(b); });
      actWrap.appendChild(b);
    } else {
      var a = document.createElement('a');
      a.className = 'pass-rb-act';
      a.href = sl.href;
      a.textContent = sl.act;
      if (sl.blank) { a.target = '_blank'; a.rel = 'noopener noreferrer'; }
      if (sl.href === './talk.html') a.setAttribute('aria-label', 'PASS 합격톡 입장 — 입장코드 6386');
      else a.setAttribute('aria-label', '우미린 분양 · 장미앱 둘러보기 — 새 창으로 열기');
      a.addEventListener('click', function () { pauseTimer(); setTimeout(resumeTimer, 400); });
      actWrap.appendChild(a);
    }
  }

  function go(n, user) {
    idx = ((n % SLIDES.length) + SLIDES.length) % SLIDES.length;
    paint(true);
    if (user) restartTimer();
  }

  function startTimer() { stopTimer(); timer = setInterval(function () { if (visible && !document.hidden) { idx = (idx + 1) % SLIDES.length; paint(true); } }, ROTATE_MS); }
  function stopTimer() { if (timer) { clearInterval(timer); timer = null; } }
  function pauseTimer() { stopTimer(); }
  function resumeTimer() { if (visible) startTimer(); }
  function restartTimer() { if (visible) startTimer(); }

  /* ---------- 복사 + 토스트 ---------- */
  var toastTimer = null;
  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    try {
      toastEl.style.top = Math.max(70, Math.round(bar.getBoundingClientRect().bottom) + 10) + 'px';
    } catch (e) {}
    toastEl.classList.add('on');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('on'); }, 2100);
  }

  function copyAccount(btn) {
    var done = function (ok) {
      if (btn) {
        btn.textContent = ok ? '복사됨 ✓' : '복사';
        setTimeout(function () { if (btn.isConnected) btn.textContent = '복사'; }, 1500);
      }
      showToast(ok ? '📋 신한은행 ' + ACCOUNT + ' 계좌번호를 복사했어요!'
                   : '신한은행 ' + ACCOUNT + ' · 길게 눌러 복사해 주세요');
    };
    try {
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(ACCOUNT).then(function () { done(true); }, function () { fallbackCopy(done); });
        return;
      }
    } catch (e) {}
    fallbackCopy(done);
  }
  function fallbackCopy(done) {
    var ok = false;
    try {
      var ta = document.createElement('textarea');
      ta.value = ACCOUNT;
      ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;top:-9999px;left:-9999px;opacity:0';
      document.body.appendChild(ta);
      ta.select();
      ta.setSelectionRange(0, ta.value.length);
      ok = !!document.execCommand('copy');
      ta.parentNode && ta.parentNode.removeChild(ta);
    } catch (e) { ok = false; }
    done(ok);
  }

  /* ---------- 어느 화면에서 보일지 판정 ---------- */
  function activeScreen() {
    var el;
    el = document.getElementById('screen-result');            /* index.html — 채점 결과 */
    if (el && el.classList.contains('active') && el.firstElementChild) return el;
    el = document.getElementById('screen-study');             /* index.html — 바로 채점(해설 열림)·학습 완료 */
    if (el && el.classList.contains('active') && el.querySelector('.explain-box, .done-card')) return el;
    el = document.getElementById('screen-wrong');             /* index.html — 오답노트(정답·해설 목록) */
    if (el && el.classList.contains('active') && el.querySelector('.wrong-item')) return el;
    el = document.getElementById('scr-done');                 /* units.html — 단원 학습 완료 채점 */
    if (el && el.classList.contains('active') && el.querySelector('.result-hero')) return el;
    el = document.getElementById('scr-quiz');                 /* units.html — 즉시 채점 후 해설(.q-exp) 표시 */
    if (el && el.classList.contains('active') && el.querySelector('.q-exp')) return el;
    el = document.getElementById('scr-result');               /* mock.html · mock2.html — 채점 결과 */
    if (el && el.classList.contains('active') && el.querySelector('.result-hero')) return el;
    el = document.getElementById('scr-exam');                 /* mock.html · mock2.html — 바로채점 해설(.q-exp) */
    if (el && el.classList.contains('active') && el.querySelector('.q-exp')) return el;
    return null;
  }

  function screenHead(screen) {
    var h = screen.querySelector('.quiz-top, .exam-top');
    if (h && h.getClientRects().length) return h;
    return null;
  }

  function stickyTop(screen, head) {
    var topbarH = 0;
    var tb = document.querySelector('header.topbar');
    if (tb && tb.getClientRects().length) {
      var cs = window.getComputedStyle(tb);
      if (cs.position === 'sticky' || cs.position === 'fixed') topbarH = tb.getBoundingClientRect().height;
    }
    var top = topbarH;
    if (head && head.getClientRects().length) {
      var hs = window.getComputedStyle(head);
      var ht = parseFloat(hs.top) || 0;
      var hr = head.getBoundingClientRect();
      /* 기존 상단 고정 바(topbar) 아래에 head(quiz-top·exam-top)가 붙는 실제 위치 바로 아래로 */
      top = Math.max(topbarH, ht + hr.height);
      if (topbarH === 0) top = ht + hr.height;
    }
    return Math.round(top);
  }

  function sync() {
    if (!bar) return;
    var screen = activeScreen();
    if (!screen) {
      if (visible) { visible = false; bar.classList.remove('on'); pauseTimer(); }
      return;
    }
    var head = screenHead(screen);
    var anchor = head || screen.firstElementChild;
    /* 재렌더(innerHTML 교체)로 바가 떨어져 나갔거나 다른 화면으로 옮겨야 하면 head 바로 뒤로 다시 붙인다 */
    if (anchor && anchor.parentNode) {
      if (!(bar.parentNode === anchor.parentNode && bar.previousElementSibling === anchor)) {
        anchor.parentNode.insertBefore(bar, anchor.nextSibling);
      }
    } else if (bar.parentNode !== screen) {
      screen.insertBefore(bar, screen.firstChild);
    }
    var top = stickyTop(screen, head);
    var tv = top + 'px';
    if (bar.style.top !== tv) bar.style.top = tv;
    if (!visible) {
      visible = true;
      bar.classList.add('on');
      paint(false);
      startTimer();
    }
  }

  /* ---------- 관찰자 (화면 전환·재렌더 즉시 반영) ---------- */
  var scheduled = false;
  function schedule() {
    if (scheduled) return;
    scheduled = true;
    var raf = window.requestAnimationFrame || function (f) { return setTimeout(f, 16); };
    raf(function () { scheduled = false; try { sync(); } catch (e) {} });
  }

  function init() {
    build();
    sync();
    try {
      var mo = new MutationObserver(schedule);
      mo.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
    } catch (e) {}
    window.addEventListener('resize', schedule);
    window.addEventListener('orientationchange', schedule);
    document.addEventListener('visibilitychange', function () { if (document.hidden) pauseTimer(); else if (visible) startTimer(); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
