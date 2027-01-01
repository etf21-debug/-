/* ============================================================
   공인중개사 합격 캠퍼스 — 🔁 유사문제 5문항 집중풀기 + ❌→⭕ 오답 지문 변환 해설
   공용 모듈 (index.html · units.html · mock.html · mock2.html)
   - data/units-index.json : 3,000문항 과목·단원 분류 + TF-IDF 키워드
   - 같은 과목·같은 세부 단원 안에서 Jaccard 유사도 상위 5문항(본인 제외)
   - 5문항 풀이 → 즉시 채점 → 해설·옳은 지문 확인
   - data/fixes-exam37.json : 제37회 오답 지문 → 옳은 지문 변환 해설
   ============================================================ */
(function(){
'use strict';
if (window.PassSimilar) return;
const CIRCLED = ['①','②','③','④','⑤'];
const INDEX_URL = 'data/units-index.json';
const FIXES_URL = 'data/fixes-exam37.json';
const EXAM_FILE = r => 'data/exam' + r + '.json';

const $ = (s, r) => (r || document).querySelector(s);
function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function escBr(s){ return esc(s).replace(/\n/g, '<br>'); }
function hash(s){ let h = 2166136261; for (let i = 0; i < s.length; i++){ h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

/* ---------- CSS ---------- */
const CSS = `
.ps-overlay{position:fixed;inset:0;z-index:9999;background:rgba(5,32,28,.62);backdrop-filter:blur(2px);display:none}
.ps-overlay.open{display:flex}
.ps-sheet{width:100%;max-width:620px;margin:0 auto;height:100%;background:#F4EFE6;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 0 40px rgba(0,0,0,.3)}
.ps-head{position:relative;background:linear-gradient(135deg,#05201c 0%,#082923 45%,#0D3B34 100%);color:#fff;padding:14px 16px 12px;border-bottom:1px solid rgba(212,175,55,.55);flex:0 0 auto}
.ps-head .ps-x{position:absolute;right:10px;top:10px;width:36px;height:36px;border-radius:12px;border:1px solid rgba(255,255,255,.3);background:rgba(255,255,255,.12);color:#fff;font-size:16px;font-weight:900;cursor:pointer}
.ps-kicker{display:inline-flex;align-items:center;gap:5px;font-size:11px;font-weight:900;color:#FEF3C7;background:rgba(212,175,55,.16);border:1px solid rgba(212,175,55,.42);border-radius:999px;padding:4px 9px;margin-bottom:7px}
.ps-title{margin:0;font-size:17px;font-weight:900;letter-spacing:-.02em;line-height:1.3;padding-right:42px}
.ps-title em{font-style:normal;color:#D4AF37}
.ps-sub{font-size:11.5px;color:#C7DAD3;margin-top:4px;line-height:1.5}
.ps-origin{margin-top:8px;background:rgba(255,255,255,.09);border:1px solid rgba(255,255,255,.16);border-radius:11px;padding:8px 10px;font-size:11.5px;line-height:1.5;color:#E6F1EC}
.ps-origin b{color:#FEF3C7}
.ps-body{flex:1 1 auto;overflow-y:auto;-webkit-overflow-scrolling:touch;padding:12px 12px 18px}
.ps-loading{text-align:center;padding:44px 12px;color:#66736E;font-size:13px;font-weight:700}
.ps-loading .ps-spin{font-size:30px;display:block;margin-bottom:8px;animation:pspin 1.1s linear infinite}
@keyframes pspin{to{transform:rotate(360deg)}}
.ps-empty{background:#fff;border:1px solid #E7E1D5;border-radius:14px;padding:18px;text-align:center;font-size:13px;color:#66736E;font-weight:700}
.ps-qcard{background:#fff;border:1px solid #E7E1D5;border-radius:18px;padding:13px 13px 12px;box-shadow:0 8px 20px rgba(8,41,35,.06);margin-bottom:11px}
.ps-qhead{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:6px}
.ps-qno{width:26px;height:26px;border-radius:9px;background:#082923;color:#FEF3C7;font-weight:900;font-size:12px;display:inline-flex;align-items:center;justify-content:center}
.ps-qbadge{font-size:10.5px;font-weight:900;border-radius:999px;padding:3px 8px;background:#EDF6F2;color:#145247;border:1px solid #CFE3D9;white-space:nowrap}
.ps-qsrc{margin-left:auto;font-size:10.5px;color:#66736E;font-weight:700;white-space:nowrap}
.ps-stem{font-size:14px;font-weight:800;color:#16231F;line-height:1.55;word-break:keep-all;margin:0 0 6px}
.ps-body-lines{background:#FBF8F1;border:1px solid #EFE8D8;border-radius:11px;padding:8px 10px;font-size:12.5px;line-height:1.6;color:#2C3A35;margin-bottom:7px}
.ps-body-lines div+div{margin-top:3px}
.ps-img{margin:6px 0 8px}
.ps-img img{width:100%;border-radius:10px;border:1px solid #E7E1D5;display:block}
.ps-img-cap{font-size:10.5px;color:#66736E;margin-top:3px;text-align:center}
.ps-opts{display:flex;flex-direction:column;gap:6px}
.ps-opt{display:flex;gap:8px;align-items:flex-start;width:100%;text-align:left;background:#fff;border:1.5px solid #E7E1D5;border-radius:12px;padding:9px 10px;font-size:13px;line-height:1.5;color:#16231F;cursor:pointer;min-height:44px}
.ps-opt .ps-onum{flex:0 0 22px;width:22px;height:22px;border-radius:50%;background:#F4EFE6;color:#6B5B2A;font-weight:900;font-size:11.5px;display:inline-flex;align-items:center;justify-content:center}
.ps-opt .ps-otext{flex:1 1 auto;min-width:0;word-break:keep-all}
.ps-opt.sel{border-color:#B88A1E;background:#FFF9E8;box-shadow:0 0 0 2px rgba(212,175,55,.2)}
.ps-opt.right{border-color:#0F7A5A;background:#E9F7F1}
.ps-opt.right .ps-onum{background:#0F7A5A;color:#fff}
.ps-opt.wrong{border-color:#B23A3A;background:#FCEDED}
.ps-opt.wrong .ps-onum{background:#B23A3A;color:#fff}
.ps-opt[disabled]{cursor:default;opacity:1}
.ps-exp{margin-top:9px;background:#F7FBF9;border:1px solid #CFE3D9;border-radius:12px;padding:10px 11px;font-size:12.5px;line-height:1.65;color:#16231F}
.ps-exp-head{display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-weight:900;margin-bottom:5px}
.ps-anspill{background:#082923;color:#FEF3C7;border-radius:999px;padding:2px 9px;font-size:11px;font-weight:900}
.ps-ok{color:#0F7A5A;font-weight:900}
.ps-bad{color:#B23A3A;font-weight:900}
.ps-law{margin-top:7px;background:#FFF9E8;border:1px solid #E8CF87;border-radius:10px;padding:8px 10px;font-size:12px;line-height:1.6}
.ps-law b{color:#7A5A00}
.ps-foot{flex:0 0 auto;background:#fff;border-top:1px solid #E7E1D5;padding:9px 12px calc(9px + env(safe-area-inset-bottom,0px));display:flex;align-items:center;gap:8px;box-shadow:0 -6px 16px rgba(8,41,35,.06)}
.ps-foot-info{font-size:12px;font-weight:900;color:#082923;line-height:1.35}
.ps-foot-info small{display:block;font-size:10.5px;color:#66736E;font-weight:700}
.ps-btn{margin-left:auto;border:0;border-radius:12px;padding:12px 16px;font-size:14px;font-weight:900;background:#082923;color:#fff;cursor:pointer;min-height:46px;white-space:nowrap}
.ps-btn.gold{background:#D4AF37;color:#221B00}
.ps-btn.ghost{background:#fff;color:#082923;border:1.5px solid #CFE3D9}
.ps-btn[disabled]{opacity:.45;cursor:default}
.ps-btn.sm{padding:8px 12px;font-size:12.5px;min-height:38px;border-radius:10px}
.ps-result{margin:2px 0 11px;border-radius:16px;padding:13px 14px;background:linear-gradient(135deg,#05201c,#0D3B34);color:#fff;border:1px solid rgba(212,175,55,.4)}
.ps-result b{font-size:22px;color:#D4AF37}
.ps-result small{font-size:12px;color:#C7DAD3;display:block;margin-top:2px}
.sim-btn{width:100%;margin-top:8px;border:1.5px solid #E8CF87;background:#FFF9E8;color:#7A5A00;border-radius:12px;padding:11px 12px;font-size:13px;font-weight:900;cursor:pointer;min-height:46px;text-align:center;line-height:1.35}
.sim-btn:active{transform:scale(.99)}
/* ---------- ❌→⭕ 오답 지문 변환 해설 (공용) ---------- */
.pfix{margin-top:9px;border:1.5px solid #E8CF87;background:#FFFBF0;border-radius:13px;padding:10px 11px}
.pfix-head{display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-size:12px;font-weight:900;color:#7A5A00;margin-bottom:6px}
.pfix-head .pfix-tag{font-size:10px;font-weight:900;background:#082923;color:#FEF3C7;border-radius:999px;padding:2px 7px}
.pfix-head .pfix-upd{font-size:10px;font-weight:800;color:#8A6A00;background:#FEF3C7;border:1px solid #E8CF87;border-radius:999px;padding:1px 7px}
.pfix-list{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:7px}
.pfix-item{background:#fff;border:1px solid #EFE2BE;border-radius:10px;padding:7px 9px;font-size:12.5px;line-height:1.55}
.pfix-x{display:flex;gap:5px;align-items:flex-start;color:#8A3A3A}
.pfix-o{display:flex;gap:5px;align-items:flex-start;color:#0F5A42;margin-top:3px;font-weight:800}
.pfix-mk{flex:0 0 auto;font-weight:900}
.pfix-why{font-size:11px;color:#66736E;margin-top:3px;padding-left:18px}
.pfix-note{font-size:11px;color:#7A6A45;margin-top:6px;line-height:1.5}
.pfix-key{font-size:12.5px;line-height:1.6;color:#16231F}
@media (min-width:700px){ .ps-sheet{height:100%;max-height:100%} }
`;
(function injectCss(){ if (document.getElementById('psCss')) return; const st = document.createElement('style'); st.id = 'psCss'; st.textContent = CSS; document.head.appendChild(st); })();

/* ---------- data ---------- */
let IDX_P = null, FIX_P = null;
const INDEX = { byQid: new Map(), byUnit: new Map(), byArea: new Map(), ready: false };
const FIXES = { byQid: null };
const QCACHE = new Map();   // qid -> question
const ECACHE = new Map();   // round -> exam json

function loadIndex(){
  if (INDEX.ready) return Promise.resolve(INDEX);
  if (IDX_P) return IDX_P;
  IDX_P = fetch(INDEX_URL, {cache:'force-cache'}).then(r => { if (!r.ok) throw new Error('units-index ' + r.status); return r.json(); }).then(d => {
    (d.questions || []).forEach(row => {
      const rec = { qid: row[0], area: row[1], u: row[2], kw: new Set(String(row[3] || '').split('|').filter(Boolean)) };
      INDEX.byQid.set(rec.qid, rec);
      if (!INDEX.byUnit.has(rec.u)) INDEX.byUnit.set(rec.u, []);
      INDEX.byUnit.get(rec.u).push(rec);
      if (!INDEX.byArea.has(rec.area)) INDEX.byArea.set(rec.area, []);
      INDEX.byArea.get(rec.area).push(rec);
    });
    INDEX.meta = d; INDEX.ready = true; return INDEX;
  }).catch(e => { IDX_P = null; throw e; });
  return IDX_P;
}
function loadFixes(){
  if (FIXES.byQid) return Promise.resolve(FIXES.byQid);
  if (FIX_P) return FIX_P;
  FIX_P = fetch(FIXES_URL, {cache:'force-cache'}).then(r => { if (!r.ok) throw new Error('fixes ' + r.status); return r.json(); }).then(d => {
    FIXES.byQid = d.byQid || {}; FIXES.stats = d.stats || {}; return FIXES.byQid;
  }).catch(e => { FIX_P = null; throw e; });
  return FIX_P;
}
function loadExam(round){
  if (ECACHE.has(round)) return Promise.resolve(ECACHE.get(round));
  return fetch(EXAM_FILE(round), {cache:'force-cache'}).then(r => { if (!r.ok) throw new Error('exam ' + round); return r.json(); }).then(d => { ECACHE.set(round, d); return d; });
}
function parseQid(qid){ const m = /^(\d+)-([a-z]+)-(\d+)$/.exec(String(qid || '')); return m ? {round: Number(m[1]), subject: m[2], no: Number(m[3])} : null; }
function fetchQuestion(qid){
  if (QCACHE.has(qid)) return Promise.resolve(QCACHE.get(qid));
  const p = parseQid(qid); if (!p) return Promise.resolve(null);
  return loadExam(p.round).then(ex => {
    const q = (ex.questions || []).find(x => x.id === qid) || null;
    if (q){ q._round = p.round; QCACHE.set(qid, q); }
    return q;
  }).catch(() => null);
}

/* ---------- similarity ---------- */
function jaccard(a, b){
  if (!a || !b || !a.size || !b.size) return 0;
  let inter = 0; const [small, big] = a.size <= b.size ? [a, b] : [b, a];
  small.forEach(t => { if (big.has(t)) inter++; });
  return inter / (a.size + b.size - inter);
}
function similarTo(qid, k){
  k = k || 5;
  const me = INDEX.byQid.get(qid);
  if (!me) return [];
  const scored = [];
  const seen = new Set([qid]);
  (INDEX.byUnit.get(me.u) || []).forEach(x => {
    if (seen.has(x.qid)) return; seen.add(x.qid);
    const r = parseQid(x.qid);
    scored.push({ qid: x.qid, score: jaccard(me.kw, x.kw) + 0.15 + (r ? r.round : 0) / 1000, sameUnit: true });
  });
  if (scored.length < k){
    (INDEX.byArea.get(me.area) || []).forEach(x => {
      if (seen.has(x.qid)) return; seen.add(x.qid);
      const r = parseQid(x.qid);
      scored.push({ qid: x.qid, score: jaccard(me.kw, x.kw) + (r ? r.round : 0) / 1000, sameUnit: false });
    });
  }
  scored.sort((a, b) => (b.score - a.score) || (hash(a.qid) - hash(b.qid)));
  return scored.slice(0, k);
}

/* ---------- optionFix HTML (다른 페이지에서도 사용) ---------- */
function optionFixHTML(qid, opts){
  opts = opts || {};
  if (!FIXES.byQid) return opts.pending ? '<div class="pfix"><div class="pfix-head">📝 오답 지문 → 옳은 지문 변환 해설 불러오는 중…</div></div>' : '';
  const f = FIXES.byQid[qid];
  if (!f) return '';
  let h = '<div class="pfix" data-fix-qid="' + esc(qid) + '">';
  if (f.kind === 'option'){
    h += '<div class="pfix-head"><span>❌ 틀린 지문 → ⭕ 옳은 지문 변환 해설</span><span class="pfix-tag">제37회</span></div><ul class="pfix-list">';
    (f.items || []).forEach(it => {
      h += '<li class="pfix-item"><div class="pfix-x"><span class="pfix-mk">❌</span><span>' + CIRCLED[it.opt - 1] + ' ' + esc(it.wrong) + '</span></div>' +
           '<div class="pfix-o"><span class="pfix-mk">⭕</span><span>' + esc(it.right) + '</span></div>' +
           (it.why ? '<div class="pfix-why">→ ' + esc(it.why) + '</div>' : '') + '</li>';
    });
    h += '</ul>';
    if (f.note) h += '<div class="pfix-note">※ ' + esc(f.note) + '</div>';
  } else {
    h += '<div class="pfix-head"><span>📐 해설·정답 도출</span><span class="pfix-tag">제37회</span></div>' +
         '<div class="pfix-key">' + esc(f.key || '') + '</div>';
    if (f.note) h += '<div class="pfix-note">※ ' + esc(f.note) + '</div>';
  }
  h += '</div>';
  return h;
}
function optionFixPendingHTML(qid){
  if (FIXES.byQid) return '';
  const p = parseQid(qid);
  if (!p || p.round !== 37) return '';
  return '<div class="pfix"><div class="pfix-head"><span>📝 오답 지문 → 옳은 지문 변환 해설을 불러오는 중…</span></div></div>';
}
function otherRoundFixNote(qid){
  const p = parseQid(qid);
  if (!p || p.round === 37) return '';
  return '<div class="pfix" style="border-style:dashed"><div class="pfix-head"><span>📝 오답 지문 → 옳은 지문 변환 해설</span><span class="pfix-upd">순차 업데이트 중</span></div><div class="pfix-note" style="margin-top:0">제37회 전 문항에 이어 제36~23회도 확실한 근거가 검증된 문항부터 순차 적용됩니다. 지금은 원문 핵심 해설을 참고하세요.</div></div>';
}

/* ---------- overlay quiz ---------- */
let OV = null;
const S = { open:false, qid:null, loading:false, error:'', items:[], answers:{}, submitted:false, score:0, checks:0, meta:null, origin:null, btnLock:false };

function ensureOverlay(){
  if (OV) return OV;
  const el = document.createElement('div');
  el.id = 'psOverlay'; el.className = 'ps-overlay'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'psTitle');
  el.innerHTML = '<div class="ps-sheet" role="document">' +
    '<header class="ps-head"><button type="button" class="ps-x" data-ps="close" aria-label="닫기">✕</button>' +
      '<div class="ps-kicker">🔁 유사문제 5문항 집중풀기</div><h2 class="ps-title" id="psTitle">유사문제 준비 중</h2>' +
      '<div class="ps-sub" id="psSub"></div><div class="ps-origin" id="psOrigin" hidden></div></header>' +
    '<div class="ps-body" id="psBody"></div>' +
    '<footer class="ps-foot" id="psFoot"></footer></div>';
  document.body.appendChild(el);
  el.addEventListener('click', onOverlayClick);
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && S.open) close(); });
  OV = el; return el;
}

function setHeader(title){
  const ov = ensureOverlay();
  $('#psTitle', ov).innerHTML = title;
}
function renderLoading(msg){
  $('#psBody').innerHTML = '<div class="ps-loading"><span class="ps-spin">⏳</span>' + esc(msg || '같은 단원의 비슷한 문항 5개를 찾고 있어요…') + '</div>';
  $('#psFoot').innerHTML = '';
}

function open(opts){
  opts = opts || {};
  const ov = ensureOverlay();
  const qid = typeof opts === 'string' ? opts : opts.qid;
  if (!qid) return;
  S.open = true; S.qid = qid; S.loading = true; S.error = ''; S.items = []; S.answers = {}; S.submitted = false; S.score = 0; S.checks = 0; S.origin = opts.origin || null;
  S.onClose = opts.onClose || null;
  ov.classList.add('open');
  document.body.style.overflow = 'hidden';
  setHeader('🔁 <em>유사문제 5문항</em> 집중풀기');
  $('#psSub').textContent = '같은 과목 · 같은 세부 단원 · 핵심 용어 유사도(Jaccard) 상위 5문항';
  $('#psOrigin').hidden = true;
  renderLoading();
  Promise.all([loadIndex(), fetchQuestion(qid).catch(() => null)]).then(([idx, q]) => {
    if (!S.open || S.qid !== qid) return;
    S.origin = q;
    const rec = idx.byQid.get(qid);
    const unitName = rec && idx.meta && idx.meta.units ? ((idx.meta.units.find(u => u.id === rec.u) || {}).name || rec.u) : (rec ? rec.u : '');
    const areaName = rec && idx.meta && idx.meta.areas ? ((idx.meta.areas.find(a => a.id === rec.area) || {}).name || '') : '';
    if (q){
      const p = parseQid(qid);
      const noTxt = (p ? '제' + p.round + '회 · ' : '') + (q.subjectName || areaName || '') + ' ' + q.subjectNo + '번' + (unitName ? ' · ' + unitName : '');
      $('#psOrigin').hidden = false;
      $('#psOrigin').innerHTML = '<b>원 문항</b> · ' + esc(noTxt) + '<br>' + esc(String(q.stem || '').slice(0, 120)) + (String(q.stem || '').length > 120 ? '…' : '');
    }
    const picks = similarTo(qid, 5);
    if (!picks.length){ renderError('이 문항의 단원 정보를 찾지 못해 유사문제를 구성하지 못했어요.'); return; }
    $('#psBody').innerHTML = '<div class="ps-loading"><span class="ps-spin">⏳</span>유사문제 ' + picks.length + '문항을 불러오고 있어요…</div>';
    Promise.all(picks.map(p => fetchQuestion(p.qid).then(qq => qq ? Object.assign({}, qq, {_simScore:p.score, _sameUnit:p.sameUnit}) : null)))
      .then(list => {
        if (!S.open || S.qid !== qid) return;
        S.items = list.filter(Boolean);
        if (!S.items.length){ renderError('유사문제를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.'); return; }
        S.loading = false;
        renderQuiz();
      }).catch(() => { if (S.open && S.qid === qid) renderError('유사문제를 불러오지 못했어요. 네트워크를 확인해 주세요.'); });
  }).catch(() => { if (S.open && S.qid === qid) renderError('단원 인덱스를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.'); });
}

function renderError(msg){
  $('#psBody').innerHTML = '<div class="ps-empty">⚠️ ' + esc(msg) + '</div>';
  $('#psFoot').innerHTML = '<div class="ps-foot-info">유사문제 집중풀기</div><button type="button" class="ps-btn" data-ps="close">닫기</button>';
}

function renderQuiz(){
  const ov = ensureOverlay();
  const idx = INDEX.meta || {};
  const unitNameOf = u => ((idx.units || []).find(x => x.id === u) || {}).name || '';
  let h = '';
  if (S.submitted){
    h += '<div class="ps-result"><b>' + S.score + ' / ' + S.items.length + '</b> 정답' +
      '<small>틀린 문항은 아래 해설의 「❌ 틀린 지문 → ⭕ 옳은 지문」으로 바로 교정해 보세요.</small></div>';
  } else {
    h += '<div class="ps-empty" style="text-align:left;background:#FFF9E8;border-color:#E8CF87;color:#5F5332;margin-bottom:11px">📌 <b>같은 세부 단원에서 가장 비슷한 문항 5개</b>입니다. 5문항을 모두 고른 뒤 <b>채점하기</b>를 누르면 즉시 채점과 해설·옳은 지문이 열립니다.</div>';
  }
  S.items.forEach((q, i) => {
    const sel = S.answers[q.id] || 0;
    const p = parseQid(q.id);
    const revealed = S.submitted;
    const unitName = q.unitName || unitNameOf((INDEX.byQid.get(q.id) || {}).u || '');
    h += '<section class="ps-qcard" id="psq-' + i + '" aria-label="유사문제 ' + (i + 1) + '">';
    h += '<div class="ps-qhead"><span class="ps-qno">' + (i + 1) + '</span><span class="ps-qbadge">유사문제 ' + (i + 1) + '</span>' +
         '<span class="ps-qbadge" style="background:#FBF8F1;color:#5F5332;border-color:#E7E1D5">' + esc(unitName || '같은 단원') + '</span>' +
         '<span class="ps-qsrc">제' + (p ? p.round : q.exam) + '회 ' + q.subjectNo + '번' + (revealed ? '' : '') + '</span></div>';
    h += '<div class="ps-stem">' + escBr(q.stem) + '</div>';
    if (q.body && q.body.length) h += '<div class="ps-body-lines">' + q.body.map(l => '<div>' + escBr(l) + '</div>').join('') + '</div>';
    if (q.image && q.image.src) h += '<div class="ps-img"><img src="' + esc(q.image.src) + '" alt="' + esc(q.image.alt || '문제 자료') + '" loading="lazy"><div class="ps-img-cap">[자료] ' + esc(q.image.alt || '') + '</div></div>';
    h += '<div class="ps-opts">' + (q.options || []).map((o, k) => {
      const n = k + 1;
      let cls = 'ps-opt';
      if (revealed){ if (n === q.answer) cls += ' right'; else if (n === sel) cls += ' wrong'; }
      else if (sel === n) cls += ' sel';
      const onum = revealed && n === q.answer ? '✓' : (revealed && n === sel && n !== q.answer ? '✕' : CIRCLED[k]);
      return '<button type="button" class="' + cls + '" data-ps="opt" data-qid="' + esc(q.id) + '" data-n="' + n + '"' + (revealed ? ' disabled' : '') + '><span class="ps-onum">' + onum + '</span><span class="ps-otext">' + escBr(o) + '</span></button>';
    }).join('') + '</div>';
    if (revealed){
      const ok = sel === q.answer;
      h += '<div class="ps-exp"><div class="ps-exp-head">' + (ok ? '<span class="ps-ok">✓ 정답</span>' : '<span class="ps-bad">✕ 오답</span>') +
           '<span class="ps-anspill">정답 ' + CIRCLED[q.answer - 1] + '</span>' + (sel ? '<span>내 답 ' + CIRCLED[sel - 1] + '</span>' : '<span>미응답</span>') + '</div>' +
           '<div>' + escBr(q.explain || '') + '</div>';
      if (q.lawUpdate) h += '<div class="ps-law"><b>⚖️ 개정법령 체크 — ' + esc(q.lawUpdate.title || '') + '</b> <span style="color:#66736E">' + esc(q.lawUpdate.effective || '') + '</span><br>' + escBr(q.lawUpdate.detail || '') + '</div>';
      h += '</div>';
      h += optionFixHTML(q.id) || otherRoundFixNote(q.id);
    }
    h += '</section>';
  });
  $('#psBody').innerHTML = h;
  renderFoot();
}

function renderFoot(){
  const ov = ensureOverlay();
  const n = S.items.length;
  const answered = S.items.filter(q => S.answers[q.id]).length;
  if (!n){ $('#psFoot').innerHTML = '<button type="button" class="ps-btn" data-ps="close" style="margin-left:auto">닫기</button>'; return; }
  if (!S.submitted){
    const dis = answered < n;
    $('#psFoot').innerHTML = '<div class="ps-foot-info">응답 ' + answered + ' / ' + n + '<small>' + (dis ? '5문항을 모두 선택하면 채점할 수 있어요' : '채점하면 즉시 해설·옳은 지문이 열립니다') + '</small></div>' +
      '<button type="button" class="ps-btn gold" data-ps="submit"' + (dis ? ' disabled' : '') + '>5문항 채점하기</button>';
  } else {
    $('#psFoot').innerHTML = '<div class="ps-foot-info">결과 ' + S.score + ' / ' + n + ' 정답<small>틀린 문항의 옳은 지문을 꼭 확인하세요</small></div>' +
      '<button type="button" class="ps-btn ghost sm" data-ps="retry">다시 풀기</button>' +
      '<button type="button" class="ps-btn" data-ps="close">닫기</button>';
  }
}

function onOverlayClick(e){
  const t = e.target.closest('[data-ps]');
  if (!t){ if (e.target && e.target.id === 'psOverlay') close(); return; }
  const act = t.getAttribute('data-ps');
  if (act === 'close') close();
  else if (act === 'opt'){
    if (S.submitted) return;
    const qid = t.getAttribute('data-qid'), n = Number(t.getAttribute('data-n'));
    S.answers[qid] = n;
    const card = t.closest('.ps-qcard');
    card.querySelectorAll('.ps-opt').forEach(b => b.classList.toggle('sel', b === t));
    renderFoot();
  } else if (act === 'submit'){
    if (S.submitted) return;
    const n = S.items.length;
    if (S.items.some(q => !S.answers[q.id])) return;
    S.submitted = true;
    S.score = S.items.reduce((a, q) => a + (S.answers[q.id] === q.answer ? 1 : 0), 0);
    S.checks = (S.checks || 0) + 1;
    renderQuiz();
    const body = $('#psBody'); if (body) body.scrollTop = 0;
  } else if (act === 'retry'){
    S.submitted = false; S.answers = {}; S.score = 0;
    renderQuiz();
    const body = $('#psBody'); if (body) body.scrollTop = 0;
  }
}

function close(){
  if (!OV) return;
  OV.classList.remove('open');
  S.open = false;
  document.body.style.overflow = '';
  const cb = S.onClose; S.onClose = null;
  if (cb){ try{ cb(); }catch(e){} }
}

/* public API */
window.PassSimilar = {
  open: open,
  close: close,
  loadIndex: loadIndex,
  loadFixes: loadFixes,
  optionFixHTML: optionFixHTML,
  optionFixPendingHTML: optionFixPendingHTML,
  otherRoundFixNote: otherRoundFixNote,
  findSimilar: function(qid, k){ return loadIndex().then(() => similarTo(qid, k)); },
  fetchQuestion: fetchQuestion,
  parseQid: parseQid,
  _state: S
};
})();
