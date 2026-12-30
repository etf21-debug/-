/*! 📖 기본서 출제 페이지 표시 · 바로가기 (2026-12-30)
 *  · window.TB_MAP (각 앱 data/textbook-map.js) 을 읽어
 *    해설 영역의 「정답 · 내 답」 라인 바로 아래에 [📖 기본서 p.XX · 주제 바로 보기 ↗] 버튼을 넣고,
 *    누르면 해당 기본서 페이지(#page=N PDF 또는 단원·핵심요약 안내)를 연다.
 *  · 사용: TBRef.btn(qid) → 버튼 HTML  ·  TBRef.open(qid) → 안내 시트
 *  · 로그인·서버 없음. 외부 요청 없음. (PDF 링크는 사용자가 버튼을 누를 때만 연다) */
(function () {
  'use strict';
  var M = window.TB_MAP;
  if (!M || !M.secs || !M.q) return;

  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function shortTopic(t) {
    t = String(t || '').replace(/\s+/g, ' ').trim();
    var cut = t.split(/\s+—\s+|\s+–\s+/)[0];
    if (cut.length >= 4) t = cut;
    if (t.length > 24) t = t.slice(0, 23).trim() + '…';
    return t;
  }
  function rec(qid) {
    if (!qid) return null;
    var e = M.q[qid];
    if (!e) return null;
    var sec = M.secs[e[0]];
    if (!sec) return null;
    var book = M.books[sec.b] || {};
    return { e: e, sec: sec, book: book, page: e[1], exact: e[2] };
  }
  function fbSubject(qid) {
    if (!M.fallback || !qid) return null;
    var parts = String(qid).split('-');
    for (var i = 0; i < parts.length; i++) if (M.fallback[parts[i]]) return M.fallback[parts[i]];
    return null;
  }
  function codeTag(sec, book) {
    // 요약집 코드(S2-01·F-02 등)는 라벨에도 보여 준다
    if (/^(S2-\d+|F-\d+|S-\d+|D-\d+|C-\d+[A-Z]?)$/.test(String(sec.no || ''))) return '[' + sec.no + '] ';
    return '';
  }
  function label(rec) {
    var sec = rec.sec, book = rec.book;
    var bt = book.short || book.name || '기본서';
    return '📖 ' + bt + ' p.' + rec.page + ' · ' + codeTag(sec, book) + shortTopic(sec.t) + ' 바로 보기 ↗';
  }

  function btn(qid) {
    var r = rec(qid);
    if (r) {
      return '<button type="button" class="tbref-btn" data-tbref-q="' + esc(qid) + '" aria-label="' +
        esc(label(r)) + '">' +
        '<span class="tbref-tx">' + esc(label(r).replace(/ ↗$/, '')) + '</span>' +
        '<span class="tbref-arrow" aria-hidden="true">↗</span></button>';
    }
    var fb = fbSubject(qid);
    if (fb) {
      return '<button type="button" class="tbref-btn is-fb" data-tbref-q="' + esc(qid) + '" data-tbref-fb="1" aria-label="' +
        esc(fb.label + ' 기본서 준비 중 · 무료 핵심 암기장 보기') + '">' +
        '<span class="tbref-tx">📚 기본서 준비 중 · ' + esc(fb.short || fb.label) + ' 핵심 암기장 보기</span>' +
        '<span class="tbref-arrow" aria-hidden="true">↗</span></button>';
    }
    return '';
  }

  /* ---------- 안내 시트(모달) ---------- */
  var ov = null, lastFocus = null;
  function ensureOv() {
    if (ov) return ov;
    ov = document.createElement('div');
    ov.className = 'tbref-ov';
    ov.id = 'tbrefOverlay';
    ov.innerHTML = '<div class="tbref-sheet" role="dialog" aria-modal="true" aria-labelledby="tbrefTitle" tabindex="-1">' +
      '<button type="button" class="tbref-x" aria-label="닫기">✕</button>' +
      '<div class="tbref-body" id="tbrefBody"></div></div>';
    ov.addEventListener('click', function (e) {
      if (e.target === ov || (e.target.closest && e.target.closest('.tbref-x'))) close();
    });
    document.body.appendChild(ov);
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && ov && ov.classList.contains('is-on')) close();
    });
    return ov;
  }
  function close() {
    if (!ov) return;
    ov.classList.remove('is-on');
    document.documentElement.classList.remove('tbref-lock');
    if (lastFocus && lastFocus.focus) { try { lastFocus.focus(); } catch (e) {} }
  }
  function openHTML(html) {
    var o = ensureOv();
    o.querySelector('#tbrefBody').innerHTML = html;
    o.classList.add('is-on');
    document.documentElement.classList.add('tbref-lock');
    var sh = o.querySelector('.tbref-sheet');
    if (sh) { sh.scrollTop = 0; try { sh.focus({ preventScroll: true }); } catch (e) {} }
  }

  function open(qid) {
    var r = rec(qid);
    if (!r) {
      var fb = fbSubject(qid);
      if (fb) openFallback(fb);
      return;
    }
    lastFocus = document.activeElement;
    var sec = r.sec, book = r.book, page = r.page;
    var h = '<div class="tbref-kicker">📖 ' + esc(book.name || '기본서') + (book.vol ? ' ' + esc(book.vol) : '') + '</div>' +
      '<h3 class="tbref-h" id="tbrefTitle"><span class="tbref-pg">p.' + esc(page) + '</span>' +
      (sec.part ? '<small>' + esc(sec.part) + '</small>' : '') +
      '<span class="tbref-sec">' + (sec.no && !/^p\.\d+$/.test(sec.no) ? '<b>' + esc(sec.no) + '</b> ' : '') + esc(sec.t) + '</span></h3>';
    if (r.exact === 0) {
      h += '<p class="tbref-note">이 문항은 쪽 단위 실측이 확실치 않아 <b>단원 첫 쪽(p.' + esc(page) + ')</b>으로 안내했어요.</p>';
    }
    var ev = (M.ev && M.ev[qid]) || null;
    if (ev && ev.length) {
      h += '<p class="tbref-ev">매칭 근거 · 질문과 본문에 함께 나온 핵심어 <b>' + esc(ev.slice(0, 4).join(' · ')) + '</b></p>';
    }
    if (book.free && book.pdf) {
      var pdfPage = page + (book.off || 0);
      h += '<a class="tbref-primary" href="' + esc(book.pdf) + '#page=' + esc(pdfPage) + '" target="_blank" rel="noopener">📄 기본서 p.' + esc(page) + ' 페이지 PDF로 바로 열기 ↗</a>' +
        '<p class="tbref-sub">PDF가 열리면 <b>p.' + esc(page) + '</b> 쪽이 바로 보입니다 · <a href="' + esc(book.pdf) + '" target="_blank" rel="noopener">전체 PDF 보기 (' + esc(book.pages) + '쪽 · 무료)</a></p>';
      if (sec.items && sec.items.length) {
        h += '<div class="tbref-items"><div class="tbref-items-h">이 쪽에서 다루는 것</div><ul>' + sec.items.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>';
      }
      h += '<p class="tbref-foot">※ 쪽번호는 기본서 인쇄 쪽번호 기준입니다. 휴대폰에서 PDF가 바로 안 열리면 같은 링크를 길게 눌러 새 창으로 여세요.</p>';
    } else {
      if (sec.items && sec.items.length) {
        h += '<div class="tbref-items"><div class="tbref-items-h">이 쪽에서 다루는 항목</div><ul>' + sec.items.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>';
      }
      h += '<p class="tbref-paidmsg">전체 설명·조문 원문은 <b>' + esc(book.name || '기본서') + ' p.' + esc(page) + '</b>에 있습니다.<br>이 앱의 합격요약집·기본서는 유료 구독에 포함된 PDF예요.</p>' +
        '<a class="tbref-primary" href="' + esc(book.buyUrl || M.buyUrl || 'index.html') + '">📚 ' + esc(M.name || '') + ' 합격요약집·기본서 안내 보기 →</a>';
    }
    openHTML(h);
  }
  function openFallback(fb) {
    lastFocus = document.activeElement;
    var h = '<div class="tbref-kicker">📚 ' + esc(fb.label) + '</div>' +
      '<h3 class="tbref-h" id="tbrefTitle"><span class="tbref-sec">합격기본서 — 준비 중</span></h3>' +
      '<p class="tbref-paidmsg">' + esc(fb.label) + ' 합격기본서는 아직 출간 전이에요.<br>대신 <b>무료 핵심 암기장(두문자 코드)</b>으로 이 과목을 먼저 정리해 보세요.</p>' +
      '<a class="tbref-primary" href="' + esc(fb.url || 'index.html') + '">📚 ' + esc(fb.short || fb.label) + ' 핵심 암기장 보기 →</a>';
    openHTML(h);
  }

  /* ---------- 자동 부착(앱이 렌더 HTML에 직접 넣지 못하는 자리) ---------- */
  var autoTimer = null;
  function autoAugment() {
    var cfg = M.auto;
    if (!cfg || !cfg.item || !cfg.anchor) return;
    var items = document.querySelectorAll(cfg.item);
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      if (it.querySelector('.tbref-btn')) continue;
      var qid = it.getAttribute(cfg.qidAttr || 'data-qid');
      if (!qid) continue;
      var html = btn(qid);
      if (!html) continue;
      var anchor = it.querySelector(cfg.anchor);
      if (!anchor) continue;
      var tmp = document.createElement('div');
      tmp.innerHTML = html;
      var b = tmp.firstChild;
      if (cfg.mode === 'before') anchor.parentNode.insertBefore(b, anchor);
      else anchor.parentNode.insertBefore(b, anchor.nextSibling);
    }
  }
  function scheduleAuto() {
    if (autoTimer) clearTimeout(autoTimer);
    autoTimer = setTimeout(autoAugment, 40);
  }
  function initAuto() {
    if (!M.auto) return;
    autoAugment();
    if (window.MutationObserver) {
      new MutationObserver(scheduleAuto).observe(document.documentElement, { childList: true, subtree: true });
    }
  }

  /* ---------- 클릭 위임 ---------- */
  document.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target.closest('[data-tbref-q]') : null;
    if (!t) return;
    e.preventDefault();
    open(t.getAttribute('data-tbref-q'));
  });

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initAuto);
  else initAuto();

  window.TBRef = { btn: btn, open: open, close: close, has: function (qid) { return !!rec(qid); }, label: function (qid) { var r = rec(qid); return r ? label(r) : ''; }, map: M };
})();
