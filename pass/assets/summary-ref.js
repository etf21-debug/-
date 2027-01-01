/*! 📖 합격요약집 쪽수 배지 · 바로 보기 — mock2 고난도 실전모의고사 해설용 (2027-01-01)
 *  · data/summary-qmap.js(window.SB_MAP) + data/textbook-map.js(window.TB_MAP) 을 읽어
 *    문항(sourceQid) → 절(sec.no) → 합격요약집 5권(2027 중량판 · 561쪽 · 3,676항목) 쪽수를 찾는다.
 *  · 매핑된 문항: [📖 합격요약집 제N권 p.XX · 주제 바로 보기 ↗] 버튼 → 안내 시트(쪽수·주제·키워드·기본서 페이지 링크·요약집 안내 링크)
 *  · 아직 매핑이 없는 문항(2차 3과목 · 일부 민법): 가짜 쪽수를 만들지 않고 [📖 쪽수 매핑 순차 확장] 칩만 표시.
 *  · 로그인·서버 없음 · 외부 요청 없음. (PDF 링크는 사용자가 버튼을 누를 때만 연다) */
(function () {
  'use strict';
  var SB = window.SB_MAP, TB = window.TB_MAP;
  if (!SB || !TB || !SB.sec) return;

  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function shortTopic(t) {
    t = String(t || '').replace(/\s+/g, ' ').trim();
    return t.length > 26 ? t.slice(0, 25).trim() + '…' : t;
  }
  function rec(qid) {
    if (!qid) return null;
    var e = TB.q && TB.q[qid];
    if (!e) return null;
    var sec = TB.secs && TB.secs[e[0]];
    if (!sec) return null;
    var sm = SB.sec[String(sec.b)];
    if (!sm) return null;
    var s = sm[sec.no];
    if (!s) return null;
    var vol = SB.vols && SB.vols[sec.b];
    if (!vol) return null;
    var tbBook = (TB.books && TB.books[sec.b]) || null;
    return { sec: sec, page: s[0], topic: s[1], kw: s[2] || [], vol: vol, tbBook: tbBook, tbPage: e[1] };
  }
  function fbFor(qid) {
    if (!TB.fallback || !qid) return null;
    var parts = String(qid).split('-');
    for (var i = 0; i < parts.length; i++) if (TB.fallback[parts[i]]) return TB.fallback[parts[i]];
    return null;
  }
  function label(r) {
    return '📖 ' + (r.vol.short || '합격요약집') + ' p.' + r.page + ' · ' + shortTopic(r.topic) + ' 바로 보기';
  }
  function btn(qid) {
    var r = rec(qid);
    if (r) {
      return '<button type="button" class="tbref-btn sbref-btn" data-sbref-q="' + esc(qid) + '" aria-label="' + esc(label(r)) + '">' +
        '<span class="tbref-tx">' + esc(label(r).replace(/ 바로 보기$/, '')) + '</span>' +
        '<span class="tbref-arrow" aria-hidden="true">↗</span></button>';
    }
    // 미매핑 — 가짜 쪽수를 만들지 않는다. 2차 3과목은 핵심 암기장으로 안내.
    var fb = fbFor(qid);
    if (fb) {
      return '<a class="sbref-wait" data-sbref-wait="1" href="' + esc(fb.url || 'index.html') + '" aria-label="' + esc(fb.label + ' 쪽수 매핑 순차 확장 — 무료 핵심 암기장 보기') + '">' +
        '<span class="sw-tx">📖 <b>쪽수 매핑 순차 확장</b> · ' + esc(fb.short || fb.label) + ' 핵심 암기장 보기</span><span class="sw-go" aria-hidden="true">›</span></a>';
    }
    return '<span class="sbref-wait" data-sbref-wait="1" role="note">📖 <b>쪽수 매핑 순차 확장</b> — 이 문항은 아직 요약집 쪽수 연결 전입니다</span>';
  }

  /* ---------- 안내 시트(모달) — textbook-ref.css 의 .tbref-ov/.tbref-sheet 스타일을 재사용 ---------- */
  var ov = null, lastFocus = null;
  function ensureOv() {
    if (ov) return ov;
    ov = document.createElement('div');
    ov.className = 'tbref-ov';
    ov.id = 'sbrefOverlay';
    ov.innerHTML = '<div class="tbref-sheet" role="dialog" aria-modal="true" aria-labelledby="sbrefTitle" tabindex="-1">' +
      '<button type="button" class="tbref-x" aria-label="닫기">✕</button>' +
      '<div class="tbref-body" id="sbrefBody"></div></div>';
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
  function open(qid) {
    var r = rec(qid);
    if (!r) return;
    lastFocus = document.activeElement;
    var vol = r.vol, sec = r.sec;
    var h = '<div class="tbref-kicker">📖 ' + esc(vol.title || vol.short || '합격요약집') + '</div>' +
      '<h3 class="tbref-h" id="sbrefTitle"><span class="tbref-pg">p.' + esc(r.page) + '</span>' +
      '<small>' + esc(vol.short || '합격요약집') + ' · 2027 대비 중량판 · 전 ' + esc(vol.pages) + '쪽</small>' +
      '<span class="tbref-sec">' + esc(r.topic) + '</span></h3>' +
      '<p class="tbref-note">쪽번호는 <b>2027 대비 합격요약집 중량판(전 561쪽)</b> 인쇄 쪽수 기준입니다. 이 문항의 주제(<b>' + esc(sec.t || '') + '</b>)가 시작되는 쪽이에요.</p>';
    if (r.kw && r.kw.length) {
      h += '<div class="tbref-items"><div class="tbref-items-h">이 쪽에서 다루는 것</div><ul>' +
        r.kw.slice(0, 5).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>';
    }
    var book = r.tbBook;
    if (book && book.free && book.pdf && book.id === 're1') {
      var pdfPage = (r.tbPage || 0) + (book.off || 0);
      h += '<a class="tbref-primary" href="' + esc(book.pdf) + '#page=' + esc(pdfPage) + '" target="_blank" rel="noopener">📄 기본서 p.' + esc(r.tbPage) + ' PDF 바로 열기 ↗</a>' +
        '<p class="tbref-sub">같은 주제를 <b>무료 기본서 1권 PDF p.' + esc(r.tbPage) + '</b>에서 바로 볼 수 있어요. (합격요약집 PDF는 유료 패스 포함)</p>';
    }
    h += '<p class="tbref-paidmsg">합격요약집 5권(총 561쪽)은 <b>기본 유료 패스에 포함된 PDF</b>입니다. 쪽수 매핑 3,676항목 기준으로 안내합니다.</p>' +
      '<a class="tbref-primary" href="index.html#bookSec">📚 합격요약집·기본서 안내 보기 →</a>' +
      '<p class="tbref-foot">※ 2차 3과목(중개사법·부동산공법·공시·세법) 문항의 쪽수 매핑은 순차 확장 중입니다.</p>';
    var o = ensureOv();
    o.querySelector('#sbrefBody').innerHTML = h;
    o.classList.add('is-on');
    document.documentElement.classList.add('tbref-lock');
    var sh = o.querySelector('.tbref-sheet');
    if (sh) { sh.scrollTop = 0; try { sh.focus({ preventScroll: true }); } catch (e) {} }
  }

  document.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target.closest('[data-sbref-q]') : null;
    if (!t) return;
    e.preventDefault();
    open(t.getAttribute('data-sbref-q'));
  });

  window.SBRef = {
    btn: btn, open: open, close: close,
    has: function (qid) { return !!rec(qid); },
    label: function (qid) { var r = rec(qid); return r ? label(r) : ''; },
    map: SB
  };
})();
