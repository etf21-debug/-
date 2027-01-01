/*!
 * 📊 공인중개사 합격 캠퍼스 — 익명 오답 통계 보내기 (선택) 공용 모듈
 * 2027-01-01 · wangpro.kr/pass/assets/anon-wrong-stats.js (v=anon0101a)
 * ---------------------------------------------------------------------------
 * · 적용: pass/mock.html · pass/mock2.html · pass/predict.html (채점 결과 화면)
 * · 원칙
 *   ① 자동 전송 절대 금지 — 수험생이 결과 화면의
 *      [📊 익명 오답 통계 보내기 (선택 · 개인정보 0건)] 버튼을 누르고
 *      확인 창에서 한 번 더 동의했을 때만 동작한다.
 *      페이지 로드 · 채점만으로는 네트워크 요청이 0건이다.
 *   ② 개인정보 0건 — 보내는 데이터는 오직 { subj, round, qNo, ok, ts } 5개 필드.
 *      이름 · 전화번호 · 이메일 · 계정 · IP · 기기식별자 · 쿠키 없음.
 *   ③ 가짜 성공 금지 — ENDPOINT 가 비어 있으면 서버로 아무것도 보내지 않고,
 *      '외부 전송 0건'임을 그대로 알린 뒤
 *        ① 이 브라우저 localStorage('pass.anon.wrong.v1')에 로컬 익명 누적 통계
 *           (문항별 오답 수 TOP 10)를 기록하고
 *        ② [JSON 복사] · [CSV 복사] + 관리자 메일(casok@naver.com, 선택) 안내를 보여준다.
 *   ④ 서버 전환 — Apps Script 웹앱 배포 후 아래 ENDPOINT 한 줄만 URL로 바꾸면
 *      즉시 서버 집계(fetch POST)로 전환된다.
 * · 공개 API: window.PassAnonWrongStats
 *      .mount(container, opts)  opts = { subj, round, sig, items:[{qNo, ok}], after, flush }
 *      .version · .getEndpoint() · .setEndpoint(url) · .localTop(n) · .recordsOf(opts)
 * · 표시 문구는 고정 상수 + textContent, 숫자는 검증된 정수만 사용(XSS 불가).
 */
(function () {
  'use strict';
  var VERSION = '2027-01-01a';
  if (window.PassAnonWrongStats && window.PassAnonWrongStats.version === VERSION) return;

  /* ── 서버 집계 엔드포인트 ────────────────────────────────────────────────
     Apps Script 웹앱(배포 URL .../exec)을 만든 뒤 이 한 줄에 URL을 넣으면
     버튼 클릭 → 확인 → fetch POST 로 바로 서버 집계로 전환된다.
     빈 문자열이면 외부 전송은 0건이며, 로컬 누적 + 복사 안내만 동작한다. */
  var ENDPOINT = '';
  var endpointOverride = '';

  var STORE_KEY = 'pass.anon.wrong.v1';
  var ADMIN_EMAIL = 'casok@naver.com';
  var KIND = 'pass-anon-wrong-v1';
  var SUBJ_SHORT = { realty: '학개론', civil: '민법', broker: '중개사법', publiclaw: '부동산공법', registry: '공시·세법' };
  var SUBJ_FULL = {
    realty: '부동산학개론', civil: '민법 및 민사특별법', broker: '공인중개사법령 및 중개실무',
    publiclaw: '부동산공법', registry: '부동산공시법령 및 부동산세법'
  };
  var ROUND_RE = /^(mock1|mock2|predict)-[0-9]{1,2}$/;
  var PRIV_TEXT = '이름·연락처는 저장되지 않으며, 오답 문항 통계 개선용으로만 익명 집계됩니다.';
  var BTN_TEXT = '📊 익명 오답 통계 보내기 (선택 · 개인정보 0건)';
  var BTN_DONE_TEXT = '✓ 이 결과의 익명 오답 통계 반영됨 — 다시 보기';

  /* ======================= 공통 유틸 ======================= */
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function getEndpoint() { return endpointOverride || ENDPOINT; }
  function nowIso() { return new Date().toISOString(); }
  function roundLabel(code) {
    var m = /^(mock1|mock2|predict)-([0-9]{1,2})$/.exec(String(code || ''));
    if (!m) return String(code || '');
    var pre = m[1] === 'mock1' ? '1편 제' : (m[1] === 'mock2' ? '2편 제' : '예측 제');
    return pre + Number(m[2]) + '회';
  }

  /* ======================= 기록 생성 (화이트리스트 5필드) ======================= */
  function recordsOf(opts) {
    var out = [];
    if (!opts) return out;
    var subj = String(opts.subj || '');
    if (!SUBJ_FULL[subj]) return out;
    var round = String(opts.round || '');
    if (!ROUND_RE.test(round)) return out;
    var items = opts.items || [];
    var ts = nowIso();
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      var qNo = Number(it && it.qNo);
      if (!(qNo >= 1 && qNo <= 200) || Math.floor(qNo) !== qNo) continue;
      out.push({ subj: subj, round: round, qNo: qNo, ok: it.ok ? 1 : 0, ts: ts });
    }
    return out;
  }

  /* ======================= 로컬 익명 누적 (localStorage) ======================= */
  function readLocal() {
    var o = null;
    try { o = JSON.parse(localStorage.getItem(STORE_KEY) || 'null'); } catch (e) {}
    if (!o || typeof o !== 'object') o = {};
    if (!o.questions || typeof o.questions !== 'object') o.questions = {};
    if (!o.saved || typeof o.saved !== 'object') o.saved = {};
    if (!o.sent || typeof o.sent !== 'object') o.sent = {};
    if (typeof o.sends !== 'number') o.sends = 0;
    return o;
  }
  function writeLocal(o) {
    o.v = 1; o.updated = nowIso();
    try { localStorage.setItem(STORE_KEY, JSON.stringify(o)); } catch (e) {}
  }
  function pruneMap(m, max) {
    var ks = Object.keys(m);
    if (ks.length <= max) return;
    ks.sort(function (a, b) {
      var va = m[a], vb = m[b];
      var sa = typeof va === 'string' ? va : String(va && va.last || '');
      var sb = typeof vb === 'string' ? vb : String(vb && vb.last || '');
      return sa < sb ? -1 : (sa > sb ? 1 : 0);
    });
    for (var i = 0; i < ks.length - max; i++) delete m[ks[i]];
  }
  function statusOf(sig) {
    var o = readLocal();
    return { saved: !!(sig && o.saved[sig]), sent: !!(sig && o.sent[sig]) };
  }
  function recordLocal(records, sig, sent) {
    var o = readLocal();
    for (var i = 0; i < records.length; i++) {
      var r = records[i];
      var k = r.subj + '|' + r.round + '|' + r.qNo;
      var q = o.questions[k];
      if (!q || typeof q !== 'object') q = o.questions[k] = { n: 0, wrong: 0, last: '' };
      q.n = (Number(q.n) || 0) + 1;
      if (!r.ok) q.wrong = (Number(q.wrong) || 0) + 1;
      q.last = r.ts;
    }
    pruneMap(o.questions, 4000);
    var now = nowIso();
    if (sig) { o.saved[sig] = now; if (sent) o.sent[sig] = now; }
    pruneMap(o.saved, 300);
    pruneMap(o.sent, 300);
    o.sends = (Number(o.sends) || 0) + 1;
    writeLocal(o);
    return o;
  }
  function topWrong(o, n) {
    var arr = [];
    for (var k in o.questions) {
      if (!Object.prototype.hasOwnProperty.call(o.questions, k)) continue;
      var q = o.questions[k];
      if (!q || !(Number(q.wrong) > 0)) continue;
      var p = k.split('|');
      var subj = p[0], round = p[1], qNo = Number(p[2]);
      if (!SUBJ_SHORT[subj] || !ROUND_RE.test(round) || !(qNo >= 1)) continue;
      arr.push({ subj: subj, round: round, qNo: qNo, wrong: Number(q.wrong) || 0, n: Number(q.n) || 0 });
    }
    arr.sort(function (a, b) {
      return (b.wrong - a.wrong) || (b.n - a.n) ||
        (a.subj < b.subj ? -1 : a.subj > b.subj ? 1 : 0) || (a.qNo - b.qNo);
    });
    return arr.slice(0, n || 10);
  }

  /* ======================= 복사용 텍스트 ======================= */
  function jsonOf(records) {
    return JSON.stringify({ v: 1, kind: KIND, records: records });
  }
  function csvOf(records) {
    var lines = ['subj,round,qNo,ok,ts'];
    for (var i = 0; i < records.length; i++) {
      var r = records[i];
      lines.push([r.subj, r.round, r.qNo, r.ok, r.ts].join(','));
    }
    return '\uFEFF' + lines.join('\n');
  }
  function copyText(txt, cb) {
    function fallback() {
      try {
        var ta = document.createElement('textarea');
        ta.value = txt;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed'; ta.style.left = '-9999px'; ta.style.top = '0';
        document.body.appendChild(ta);
        ta.focus(); ta.select();
        try { ta.setSelectionRange(0, txt.length); } catch (e0) {}
        var ok = false;
        try { ok = document.execCommand('copy'); } catch (e1) { ok = false; }
        document.body.removeChild(ta);
        cb(!!ok);
      } catch (e2) { cb(false); }
    }
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        navigator.clipboard.writeText(txt).then(function () { cb(true); }, function () { fallback(); });
      } else fallback();
    } catch (e3) { fallback(); }
  }

  /* ======================= 스타일 (1회 주입) ======================= */
  function injectCss() {
    if (document.getElementById('pawsStyle')) return;
    var css = '' +
      '.paws-host{margin:14px 14px 0}' +
      '.paws-host.paws-flush{margin:12px 0 0}' +
      '.paws-card{box-sizing:border-box;width:100%;max-width:100%;border-radius:18px;background:linear-gradient(160deg,#FFFDF7 0%,#FAF5E7 100%);border:1px solid #E4D4A2;padding:12px 12px 11px;box-shadow:0 5px 16px rgba(8,41,35,.07)}' +
      '.paws-hd{font-size:13px;font-weight:900;letter-spacing:-.02em;color:#0B3D2E;line-height:1.3}' +
      '.paws-desc{margin:5px 0 9px;font-size:11.5px;line-height:1.5;color:#4E6059;font-weight:700;word-break:keep-all}' +
      '.paws-btn{display:block;width:100%;box-sizing:border-box;min-height:44px;border-radius:12px;border:1.5px solid #9B7412;background:linear-gradient(135deg,#F8E38E 0%,#E9CA63 32%,#D4AF37 64%,#BD9224 100%);color:#0B3D2E;font:inherit;font-size:13px;font-weight:900;letter-spacing:-.02em;line-height:1.35;padding:8px 10px;text-align:center;cursor:pointer;-webkit-tap-highlight-color:transparent;word-break:keep-all}' +
      '.paws-btn:active{transform:scale(.985)}' +
      '.paws-btn.is-on{border-color:#8DC3AA;background:#E6F2EC;color:#0A5C41}' +
      '.paws-note{margin:7px 2px 0;font-size:10.5px;line-height:1.5;color:#6A7B74;font-weight:700;word-break:keep-all}' +
      '.paws-ov{position:fixed;left:0;right:0;top:0;bottom:0;z-index:1000;background:rgba(4,22,18,.62);display:flex;align-items:center;justify-content:center;padding:14px;box-sizing:border-box;overflow-y:auto}' +
      '.paws-dlg{box-sizing:border-box;width:100%;max-width:370px;max-height:calc(100vh - 28px);overflow-y:auto;border-radius:20px;background:#FFFEF9;border:1.5px solid #D4AF37;box-shadow:0 18px 44px rgba(0,0,0,.32);padding:14px 14px 12px;color:#0B3D2E;-webkit-overflow-scrolling:touch}' +
      '.paws-dlg-hd{display:flex;align-items:flex-start;gap:8px;margin-bottom:8px}' +
      '.paws-dlg-hd b{flex:1 1 auto;min-width:0;font-size:14px;font-weight:900;letter-spacing:-.02em;line-height:1.35;word-break:keep-all}' +
      '.paws-x{flex:0 0 auto;appearance:none;-webkit-appearance:none;border:1px solid #DCCFA6;background:#fff;border-radius:999px;width:30px;height:30px;font:inherit;font-size:12px;font-weight:900;color:#0B3D2E;cursor:pointer;line-height:1}' +
      '.paws-body{font-size:12px;line-height:1.5}' +
      '.paws-priv{margin:0 0 9px;padding:9px 10px;border-radius:12px;background:#EAF5EF;border:1px solid #B7DDC9;font-size:12.5px;font-weight:900;line-height:1.5;color:#08392C;word-break:keep-all}' +
      '.paws-kv{display:flex;gap:6px;margin:4px 0;font-size:11.5px;line-height:1.5;font-weight:700;color:#3C5048}' +
      '.paws-kv span{flex:0 0 70px;color:#6A7B74;font-weight:800}' +
      '.paws-kv b{flex:1 1 auto;min-width:0;color:#123A30;font-weight:800;word-break:keep-all}' +
      '.paws-warn{margin:9px 0 0;padding:8px 10px;border-radius:12px;background:#FFF4DC;border:1px solid #EBCB8A;font-size:11.5px;line-height:1.5;font-weight:800;color:#6E4A05;word-break:keep-all}' +
      '.paws-ok{margin:0 0 6px;padding:8px 10px;border-radius:12px;background:#E6F2EC;border:1px solid #A9D6BF;font-size:12px;line-height:1.5;font-weight:900;color:#0A5C41;word-break:keep-all}' +
      '.paws-h4{margin:10px 0 2px;font-size:12px;font-weight:900;color:#0B3D2E;line-height:1.4}' +
      '.paws-list{margin:4px 0 0;padding:0;list-style:none}' +
      '.paws-list li{display:flex;gap:5px;align-items:baseline;font-size:11px;line-height:1.45;padding:4px 0;border-bottom:1px dashed #E7DEC4;font-weight:700;color:#223B33;word-break:keep-all}' +
      '.paws-rk{flex:0 0 16px;color:#8A6A12;font-weight:900}' +
      '.paws-li-t{flex:1 1 auto;min-width:0}' +
      '.paws-ta{box-sizing:border-box;width:100%;height:104px;margin-top:8px;border:1px solid #D8CCAA;border-radius:10px;padding:8px;font-size:10px;line-height:1.4;font-family:ui-monospace,Menlo,Consolas,monospace;color:#17352C;background:#FBF8EF;resize:vertical;white-space:pre;overflow:auto}' +
      '.paws-small{margin:8px 2px 0;font-size:10.5px;line-height:1.5;color:#6A7B74;font-weight:700;word-break:keep-all}' +
      '.paws-acts{display:flex;flex-wrap:wrap;gap:7px;margin-top:11px}' +
      '.paws-act{flex:1 1 84px;min-height:42px;box-sizing:border-box;border-radius:12px;border:1.5px solid #CFC3A0;background:#fff;color:#0B3D2E;font:inherit;font-size:12px;font-weight:900;letter-spacing:-.02em;line-height:1.3;padding:6px 5px;cursor:pointer;-webkit-tap-highlight-color:transparent;word-break:keep-all}' +
      '.paws-act.primary{border-color:#0B3D2E;background:linear-gradient(135deg,#0B3D2E,#155347);color:#fff}' +
      '.paws-act.gold{border-color:#9B7412;background:linear-gradient(135deg,#F8E38E 0%,#E9CA63 40%,#D4AF37 100%);color:#0B3D2E}' +
      '.paws-act:disabled{opacity:.55}' +
      '@media (max-width:340px){.paws-kv span{flex:0 0 62px}.paws-dlg{padding:12px 11px 10px}}';
    var st = document.createElement('style');
    st.id = 'pawsStyle';
    st.textContent = css;
    (document.head || document.documentElement).appendChild(st);
  }

  /* ======================= 상태 · 다이얼로그 ======================= */
  var cur = null;        /* { opts, records, sig, host, btn } */
  var overlayRef = null;
  var escBound = false;

  function closeDialog() {
    if (overlayRef && overlayRef.parentNode) overlayRef.parentNode.removeChild(overlayRef);
    overlayRef = null;
  }

  function openShell(titleText) {
    closeDialog();
    var ov = el('div', 'paws-ov');
    ov.id = 'pawsOverlay';
    var dlg = el('div', 'paws-dlg');
    dlg.setAttribute('role', 'dialog');
    dlg.setAttribute('aria-modal', 'true');
    dlg.setAttribute('aria-labelledby', 'pawsDlgTitle');
    var hd = el('div', 'paws-dlg-hd');
    var tb = el('b', null, titleText);
    tb.id = 'pawsDlgTitle';
    hd.appendChild(tb);
    var x = el('button', 'paws-x', '✕');
    x.type = 'button';
    x.setAttribute('aria-label', '닫기');
    x.addEventListener('click', function () { closeDialog(); });
    hd.appendChild(x);
    var body = el('div', 'paws-body');
    var acts = el('div', 'paws-acts');
    dlg.appendChild(hd); dlg.appendChild(body); dlg.appendChild(acts);
    ov.appendChild(dlg);
    ov.addEventListener('click', function (e) { if (e.target === ov) closeDialog(); });
    document.body.appendChild(ov);
    overlayRef = ov;
    if (!escBound) {
      escBound = true;
      document.addEventListener('keydown', function (e) {
        if ((e.key === 'Escape' || e.key === 'Esc') && overlayRef) closeDialog();
      });
    }
    return { ov: ov, body: body, acts: acts };
  }
  function kv(k, v) {
    var row = el('div', 'paws-kv');
    row.appendChild(el('span', null, k));
    row.appendChild(el('b', null, v));
    return row;
  }
  function actBtn(text, cls, fn) {
    var b = el('button', 'paws-act' + (cls ? ' ' + cls : ''), text);
    b.type = 'button';
    b.addEventListener('click', function (ev) { ev.preventDefault(); fn(); });
    return b;
  }

  function isDoneNow() {
    if (!cur) return false;
    var st = statusOf(cur.sig);
    return getEndpoint() ? st.sent : st.saved;
  }
  function syncBtn() {
    if (!cur || !cur.btn) return;
    if (isDoneNow()) { cur.btn.textContent = BTN_DONE_TEXT; cur.btn.className = 'paws-btn is-on'; }
    else { cur.btn.textContent = BTN_TEXT; cur.btn.className = 'paws-btn'; }
  }

  function onOpen() {
    if (!cur) return;
    if (isDoneNow()) { openResultView(true); return; }
    openConfirm();
  }

  function openConfirm() {
    var o = cur.opts;
    var ep = getEndpoint();
    var sh = openShell('📊 익명 오답 통계 보내기 (선택)');
    sh.body.appendChild(el('p', 'paws-priv', PRIV_TEXT));
    var nOk = 0;
    for (var i = 0; i < cur.records.length; i++) if (cur.records[i].ok) nOk++;
    var n = cur.records.length;
    sh.body.appendChild(kv('보내는 것', '과목 · 회차 · 문항번호 · O/X · 시각 (딱 5개)'));
    sh.body.appendChild(kv('보내지 않는 것', '이름 · 전화번호 · 이메일 · 계정 · 기기식별자 (0건)'));
    sh.body.appendChild(kv('이번 결과', roundLabel(o.round) + ' · ' + (SUBJ_FULL[o.subj] || String(o.subjName || '')) + ' · ' + n + '문항 (정답 ' + nOk + ' · 오답 ' + (n - nOk) + ')'));
    if (!ep) {
      sh.body.appendChild(el('p', 'paws-warn', '⚠️ 서버 자동 집계는 아직 연결 전입니다. 확인을 누르면 외부 전송 0건 — 이 브라우저에만 익명 통계를 저장하고, 관리자에게 보낼 JSON/CSV를 만들어 드려요.'));
      sh.acts.appendChild(actBtn('취소', '', function () { closeDialog(); }));
      sh.acts.appendChild(actBtn('확인 · 익명 통계 저장', 'primary', function () { confirmAction(); }));
    } else {
      sh.body.appendChild(el('p', 'paws-small', '보내기 를 누르면 위 5개 항목만 익명으로 전송됩니다. IP·기기식별자는 보내지 않으며 서버 스크립트도 기록하지 않습니다.'));
      sh.acts.appendChild(actBtn('취소', '', function () { closeDialog(); }));
      sh.acts.appendChild(actBtn('보내기', 'primary', function () { confirmAction(); }));
    }
  }

  function postRecords(records) {
    return new Promise(function (resolve) {
      var ep = getEndpoint();
      if (!ep) { resolve(false); return; }
      var body;
      try { body = JSON.stringify({ v: 1, kind: KIND, records: records }); } catch (e) { resolve(false); return; }
      var done = false;
      function fin(ok) { if (done) return; done = true; resolve(!!ok); }
      try {
        var opt = {
          method: 'POST',
          mode: 'cors',
          credentials: 'omit',
          cache: 'no-store',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: body
        };
        var timer = null, ctrl = null;
        try {
          if (typeof AbortController === 'function') {
            ctrl = new AbortController();
            opt.signal = ctrl.signal;
          }
        } catch (e1) {}
        timer = setTimeout(function () { try { if (ctrl) ctrl.abort(); } catch (e2) {} fin(false); }, 12000);
        fetch(ep, opt).then(function (res) {
          clearTimeout(timer);
          if (!res || !res.ok) { fin(false); return; }
          var ct = '';
          try { ct = String(res.headers.get('content-type') || ''); } catch (e3) {}
          if (ct.indexOf('json') >= 0 && typeof res.json === 'function') {
            res.json().then(function (j) { fin(!!(j && j.ok)); }, function () { fin(true); });
          } else fin(true);
        }, function () { clearTimeout(timer); fin(false); });
      } catch (e4) { fin(false); }
    });
  }

  function confirmAction() {
    var ep = getEndpoint();
    if (!ep) {
      recordLocal(cur.records, cur.sig, false);
      syncBtn();
      openResultView(false);
      return;
    }
    var sh = openShell('📊 익명 오답 통계 보내기 (선택)');
    sh.body.appendChild(el('p', 'paws-small', '⏳ 익명 오답 통계를 보내는 중…'));
    postRecords(cur.records).then(function (ok) {
      recordLocal(cur.records, cur.sig, ok);
      syncBtn();
      openResultView(false, ok);
    });
  }

  function openResultView(repeat, sentOk) {
    var ep = getEndpoint();
    var sh = openShell('📊 익명 오답 통계 (선택)');
    if (sentOk === true) {
      sh.body.appendChild(el('p', 'paws-ok', '✅ 익명 오답 통계를 보냈습니다 — 개인정보 0건 (과목·회차·문항번호·O/X·시각만 전송)'));
    } else if (sentOk === false) {
      sh.body.appendChild(el('p', 'paws-warn', '⚠️ 서버 전송에 실패했습니다. 외부로 나가지 않았고, 이 브라우저에만 익명 통계를 저장했습니다. 아래 JSON/CSV를 복사해 관리자 메일로 보내 주세요 (선택).'));
    } else {
      sh.body.appendChild(el('p', 'paws-ok', '✅ 이 브라우저에 익명 오답 통계를 저장했습니다 — 외부 전송 0건 (서버 자동 집계 연결 전)'));
      if (!repeat) sh.body.appendChild(el('p', 'paws-small', '지금 보내려면 아래 JSON/CSV를 복사해 관리자 이메일 ' + ADMIN_EMAIL + ' 으로 보내 주세요. (선택 · 보내지 않아도 학습에는 아무 영향 없음)'));
      else if (!ep) sh.body.appendChild(el('p', 'paws-small', '서버 자동 집계는 아직 연결 전입니다. 아래 JSON/CSV를 복사해 관리자 이메일 ' + ADMIN_EMAIL + ' 으로 보낼 수 있어요. (선택)'));
    }
    var st = readLocal();
    var top = topWrong(st, 10);
    sh.body.appendChild(el('h4', 'paws-h4', '📈 이 브라우저 익명 누적 — 오답 많은 문항 TOP ' + (top.length || 10)));
    if (!top.length) {
      sh.body.appendChild(el('p', 'paws-small', '아직 누적된 익명 통계가 없습니다.'));
    } else {
      var ul = el('ul', 'paws-list');
      for (var i = 0; i < top.length; i++) {
        var t = top[i];
        var li = el('li');
        li.appendChild(el('span', 'paws-rk', (i + 1) + '.'));
        li.appendChild(el('span', 'paws-li-t', SUBJ_SHORT[t.subj] + ' · ' + roundLabel(t.round) + ' · ' + t.qNo + '번 — 오답 ' + t.wrong + '/' + t.n + '회'));
        ul.appendChild(li);
      }
      sh.body.appendChild(ul);
    }
    var csv = csvOf(cur.records);
    var json = jsonOf(cur.records);
    var ta = el('textarea', 'paws-ta allow-select');
    ta.readOnly = true;
    ta.value = csv;
    ta.setAttribute('data-copy', '1');
    ta.setAttribute('aria-label', '익명 오답 통계 CSV — 길게 눌러 직접 복사할 수 있어요');
    sh.body.appendChild(ta);
    var say = el('p', 'paws-small', '복사한 내용을 관리자 이메일 ' + ADMIN_EMAIL + ' 로 보내면 됩니다 (선택).');
    sh.body.appendChild(say);
    function doCopy(txt, label) {
      copyText(txt, function (ok) {
        if (ok) {
          say.textContent = '✅ ' + label + ' 복사됨 — 관리자 이메일 ' + ADMIN_EMAIL + ' 로 붙여넣어 보내면 됩니다 (선택).';
          say.className = 'paws-small';
        } else {
          say.textContent = '⚠️ 자동 복사가 막혔어요. 아래 칸의 글자를 길게 눌러 직접 복사해 주세요.';
          say.className = 'paws-warn';
        }
      });
    }
    var bj = actBtn('JSON 복사', 'gold', function () { doCopy(json, 'JSON'); });
    bj.setAttribute('data-copy', '1');
    var bc = actBtn('CSV 복사', '', function () { doCopy(csv, 'CSV'); });
    bc.setAttribute('data-copy', '1');
    var bclose = actBtn('닫기', 'primary', function () { closeDialog(); });
    sh.acts.appendChild(bj); sh.acts.appendChild(bc); sh.acts.appendChild(bclose);
  }

  /* ======================= 마운트 ======================= */
  function mount(container, opts) {
    var root = null;
    if (typeof container === 'string') {
      try { root = document.querySelector(container); } catch (e0) { root = null; }
      if (!root && container.charAt(0) !== '#') { try { root = document.getElementById(container); } catch (e1) { root = null; } }
    } else root = container || null;
    if (!root || !opts) return null;
    injectCss();
    closeDialog();
    var oldHost = document.getElementById('pawsHost');
    if (oldHost && oldHost.parentNode) oldHost.parentNode.removeChild(oldHost);

    var records = recordsOf(opts);
    if (!records.length) return null;

    var host = el('section', 'paws-host' + (opts.flush ? ' paws-flush' : ''));
    host.id = 'pawsHost';
    host.setAttribute('aria-label', '익명 오답 통계 보내기 (선택)');
    var card = el('div', 'paws-card');
    card.appendChild(el('div', 'paws-hd', '📊 익명 오답 통계 (선택)'));
    card.appendChild(el('p', 'paws-desc', '채점 결과의 오답 문항 통계를 익명으로 모아 문제·해설을 개선하는 데만 씁니다. 버튼을 눌렀을 때만 동작하고, 이름·연락처는 저장되지 않습니다.'));
    var btn = el('button', 'paws-btn', BTN_TEXT);
    btn.type = 'button';
    btn.setAttribute('data-paws', 'open');
    btn.setAttribute('aria-haspopup', 'dialog');
    card.appendChild(btn);
    card.appendChild(el('p', 'paws-note', '보내는 항목: 과목 · 회차 · 문항번호 · O/X · 시각 (5가지만) · 이름·전화·이메일·기기식별자 0건'));
    host.appendChild(card);

    cur = { opts: opts, records: records, sig: String(opts.sig || ''), host: host, btn: btn };
    syncBtn();
    btn.addEventListener('click', function (ev) { ev.preventDefault(); onOpen(); });

    var placed = false;
    if (opts.after) {
      var anchor = null;
      try { anchor = root.querySelector(opts.after); } catch (e) {}
      if (anchor && anchor.parentNode) { anchor.parentNode.insertBefore(host, anchor.nextSibling); placed = true; }
    }
    if (!placed) root.appendChild(host);
    return host;
  }

  window.PassAnonWrongStats = {
    version: VERSION,
    mount: mount,
    recordsOf: recordsOf,
    getEndpoint: getEndpoint,
    setEndpoint: function (url) { endpointOverride = String(url || ''); },
    localTop: function (n) { return topWrong(readLocal(), n || 10); },
    storageKey: STORE_KEY
  };
})();
