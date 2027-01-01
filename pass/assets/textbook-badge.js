/* 📖 공인중개사 합격 캠퍼스 1권 부동산학개론 기본서 — 문제별 페이지 배지 (2026-12-24)
 * data/textbook-map-re.json: 600문항 → 실제 PDF 인쇄 쪽번호(p.XX) 매핑
 * 사용법: 문자열에 PassTextbook.badge(qid)를 넣으면, 맵 로드 후 자동으로 쪽번호를 채운다. */
(function(){
'use strict';
var MAP = null, loading = false, observer = null;
function load(){
  if (MAP || loading) return;
  loading = true;
  try {
    fetch('data/textbook-map-re.json', { cache: 'force-cache' }).then(function(r){ return r.ok ? r.json() : null; }).then(function(d){
      MAP = (d && d.questions) ? d : { questions: {} };
      fill();
    }).catch(function(){ MAP = { questions: {} }; fill(); });
  } catch(e){ MAP = { questions: {} }; }
}
function badge(qid){
  if (!qid) return '';
  return '<span class="tb-badge" data-tbqid="' + String(qid).replace(/"/g, '&quot;') + '">📖 기본서 1권 p.<b>…</b></span>';
}
function fill(){
  if (!MAP) return;
  var els = document.querySelectorAll('.tb-badge[data-tbqid]');
  var qs = MAP.questions || {};
  for (var i = 0; i < els.length; i++){
    var el = els[i], qid = el.getAttribute('data-tbqid'), m = qs[qid];
    if (m && m.page){
      if (!el.classList.contains('on')){
        el.innerHTML = '📖 기본서 1권 p.<b>' + m.page + '</b>';
        el.classList.add('on');
        el.title = (m.chapter || '') + ' · ' + (m.sectionNo || '') + ' ' + (m.sectionTitle || '') + ' — 본서 해당 쪽';
        el.setAttribute('aria-label', '기본서 1권 ' + m.page + '쪽 ' + (m.chapter || '') + ' ' + (m.sectionTitle || ''));
      }
    } else if (el.parentNode){
      el.parentNode.removeChild(el);
    }
  }
}
function observe(){
  if (typeof MutationObserver === 'undefined') return;
  observer = new MutationObserver(function(){ fill(); });
  observer.observe(document.documentElement, { childList: true, subtree: true });
}
function pageFor(qid){ return (MAP && MAP.questions && MAP.questions[qid]) ? MAP.questions[qid].page : null; }
window.PassTextbook = { badge: badge, fill: fill, pageFor: pageFor, map: function(){ return MAP; } };
load();
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', observe); else observe();
})();
