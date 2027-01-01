/*!
 * 공인중개사 합격 캠퍼스 공통 — 시험 결과 상세보고서 · 자동 분석 리포트(심층) (score-report.js)
 * 2026-12-26 · wangpro.kr/pass/assets/score-report.js
 * ---------------------------------------------------------------------------
 * · 1호 적용: pass/mock.html · pass/mock2.html (실전모의고사 성적표)
 * · 이후 /sonhae/ · /gosi7/ 등 다른 PASS 앱에도 같은 인터페이스로 재사용
 *
 * ① 무료 기본 상세보고서 — 채점 직후 자동 표시 (로그인·결제 불필요)
 *    총점·과목별 점수/정답률 막대 · 과락(40점 미만)/합격(평균 60점↑) 판정
 *    가장 약한 과목 1개 + 핵심 부족 영역 1줄 요약 · 오답 문항 번호 칩(누르면 해설 이동)
 * ② 자동 분석 리포트(심층) — pass/index.html 의 유료 잠금 체계와 100% 동일한 기준 사용
 *    · 열림 판정: localStorage['pass.paid.unlock.v1'] { on:true, until:'YYYY-MM-DD' } (만료 전)
 *    · 수강코드: localStorage['pass.admin.codes.v1'].items[] · CP-XXXX-XXXX (normCode 동일)
 *    · 잠금 첫 화면: 상단 1개 영역(단원별 정답률) 공개 + 블러 미리보기 + 열기 버튼
 *    · 열림 화면: 단원별 정답률 상세 · 문항 유형/핵심 실수 진단 · 취약 TOP 3 + 7일 처방전
 *      · 소요 시간/과목별 페이스 요약 · 🖨️ 인쇄/PDF(A4)
 * · 모든 수치는 이번 회차의 실제 저장 데이터(응답·타이머·문항 메타)로만 계산 — 추정치 0
 * · 사용자 입력을 innerHTML 로 넣지 않음 — 텍스트는 esc() 처리, 코드 입력값은 textContent 로만 표시
 */
(function () {
  'use strict';
  if (window.PassScoreReport && window.PassScoreReport.version === '2026-12-26a') return;

  var VERSION = '2026-12-26a';
  var BANK = '신한은행';
  var ACCOUNT_NO = '110-554-361994';
  var ACCOUNT_HOLDER = '예금주 유옥';
  var KEY_OPEN = 'pass.paid.unlock.v1';      /* pass/index.html KEY_OPEN 과 동일 */
  var KEY_CODE = 'pass.admin.codes.v1';      /* pass/index.html KEY_CODE 와 동일 */
  var UNITS_URL = 'data/units-index.json';
  var LOW_T = 3.56;                          /* 2편 2,000문항 난이도 지표 Q1 */
  var HIGH_T = 5.41;                         /* 2편 2,000문항 난이도 지표 Q3 */
  var RECENT_FROM = 33;                      /* 최신 5개년 = 제33~37회 */

  /* ======================= 공통 유틸 ======================= */
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function pad2(n) { return (Number(n) < 10 ? '0' : '') + Number(n); }
  function sum(arr) { var t = 0; for (var i = 0; i < arr.length; i++) t += Number(arr[i]) || 0; return t; }
  function pctOf(ok, n) { return n ? Math.round(ok / n * 100) : 0; }
  function round1(x) { return Math.round((Number(x) || 0) * 10) / 10; }
  function fmtScore(x) { return (Math.round((Number(x) || 0) * 10) / 10).toFixed(1); }
  function fmtDur(sec) {
    sec = Math.max(0, Math.round(Number(sec) || 0));
    var m = Math.floor(sec / 60), s = sec % 60;
    return m + '분 ' + s + '초';
  }
  function partNo(group) { var g = String(group || ''); return g.indexOf('1') === 0 ? '1' : (g.indexOf('2') === 0 ? '2' : '0'); }
  function pbBadge(group) {
    var g = String(group || '');
    if (!g) return '';
    return '<span class="sr-pb p' + partNo(g) + '">' + esc(g) + '</span>';
  }

  /* ======================= 유료 잠금 — pass/index.html 과 100% 동일 기준 ======================= */
  function kstToday() {
    var d = new Date(Date.now() + 9 * 3600 * 1000);
    return d.getUTCFullYear() + '-' + pad2(d.getUTCMonth() + 1) + '-' + pad2(d.getUTCDate());
  }
  function daysLeft(ymd) {
    var p = String(ymd || '').split('-');
    if (p.length !== 3 || isNaN(+p[0])) return null;
    var t = Date.UTC(+p[0], (+p[1]) - 1, +p[2]);
    var d = new Date(Date.now() + 9 * 3600 * 1000);
    var today = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
    return Math.round((t - today) / 86400000);
  }
  function readJSON(key, def) {
    try { var o = JSON.parse(localStorage.getItem(key) || 'null'); if (o && typeof o === 'object') return o; } catch (e) {}
    return def;
  }
  function writeJSON(key, o) {
    o.v = 1; o.updated = new Date().toISOString();
    try { localStorage.setItem(key, JSON.stringify(o)); } catch (e) {}
  }
  function readList(key) {
    var o = readJSON(key, null);
    return (o && Array.isArray(o.items)) ? o : { v: 1, items: [] };
  }
  function readOpen() {
    var o = readJSON(KEY_OPEN, null);
    return (o && o.on) ? o : null;
  }
  function activeOpen() {
    var o = readOpen();
    if (!o) return null;
    if (o.until) { var dl = daysLeft(o.until); if (dl != null && dl < 0) { try { localStorage.removeItem(KEY_OPEN); } catch (e) {} return null; } }
    return o;
  }
  function setOpen(o) { writeJSON(KEY_OPEN, o); }
  function clearOpen() { try { localStorage.removeItem(KEY_OPEN); } catch (e) {} }

  /* pass/index.html normCode 와 동일 */
  function normCode(v) {
    var s = String(v == null ? '' : v).toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (s.indexOf('CP') === 0) s = s.slice(2);
    if (s.length !== 8) return '';
    return 'CP-' + s.slice(0, 4) + '-' + s.slice(4);
  }
  function applyCode(raw) {
    var c = normCode(raw);
    if (!c) return { ok: false, err: 'format', msg: '코드 형식이 맞지 않습니다. 예: CP-AB12-CD34' };
    var st = readList(KEY_CODE), cd = null, i;
    for (i = 0; i < st.items.length; i++) if (st.items[i] && st.items[i].code === c) cd = st.items[i];
    if (!cd) return { ok: false, err: 'nomatch', msg: '이 브라우저에서 발급된 수강 코드와 일치하지 않습니다. 코드를 다시 확인해 주세요.' };
    var dl = daysLeft(cd.expire);
    if (dl != null && dl < 0) return { ok: false, err: 'expired', msg: '만료된 수강 코드입니다 (만료일 ' + cd.expire + ').' };
    setOpen({ on: true, until: cd.expire, code: cd.code, productId: cd.productId, productLabel: cd.productLabel, source: 'code' });
    return { ok: true, cd: cd, msg: '✅ 유료 콘텐츠가 열렸습니다 · 만료 ' + cd.expire + ' — 아래 자동 분석 리포트(심층)가 열렸습니다.' };
  }

  /* ======================= 단원 인덱스(units-index.json) ======================= */
  var _units = null, _unitsUrl = null, _unitsLoading = null;
  function getUnits() { return _units; }
  function loadUnits(url) {
    url = url || UNITS_URL;
    if (_units) return Promise.resolve(_units);
    if (_unitsLoading && _unitsUrl === url) return _unitsLoading;
    _unitsUrl = url;
    _unitsLoading = fetch(url, { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
      if (j && Array.isArray(j.units)) _units = j;
      return _units;
    }).catch(function () { return _units; });
    return _unitsLoading;
  }
  function unitIndexMaps(u) {
    if (!u || !Array.isArray(u.units)) return null;
    if (u.__srMaps) return u.__srMaps;
    var byId = {}, byArea = {}, areas = {}, examSubjects = {};
    u.units.forEach(function (x) { byId[x.id] = x; (byArea[x.area] = byArea[x.area] || []).push(x); });
    (u.areas || []).forEach(function (a) { areas[a.id] = a; });
    (u.examSubjects || []).forEach(function (e) { examSubjects[e.id] = e; });
    var m = { byId: byId, byArea: byArea, areas: areas, examSubjects: examSubjects, all: u.units };
    try { Object.defineProperty(u, '__srMaps', { value: m, enumerable: false }); } catch (e) { u.__srMaps = m; }
    return m;
  }
  function normName(s) { return String(s || '').replace(/\s+/g, '').replace(/[()]/g, ''); }
  function mapUnit(maps, subjectId, unitId, unitName) {
    if (!maps) return null;
    var es = maps.examSubjects[subjectId];
    var allowed = es && Array.isArray(es.areas) ? es.areas : null;
    var byId = maps.byId[unitId];
    if (byId && (!allowed || allowed.indexOf(byId.area) >= 0)) return byId;
    var nn = normName(unitName);
    if (!nn) return null;
    var cands = maps.all.filter(function (x) { return (!allowed || allowed.indexOf(x.area) >= 0) && normName(x.name) === nn; });
    return cands.length === 1 ? cands[0] : null;
  }
  function unitLink(opts, subject, mapped) {
    var base = opts.unitsHref || 'units.html';
    if (typeof opts.linkForUnit === 'function') { try { var r = opts.linkForUnit(subject, mapped); if (r) return r; } catch (e) {} }
    if (mapped) return base + '?unit=' + encodeURIComponent(mapped.id);
    var p = partNo(subject.group);
    return p === '1' || p === '2' ? base + '?exam=' + p : base;
  }

  /* ======================= 모델 계산 ======================= */
  function deriveGroups(subjects) {
    var out = [], map = {};
    subjects.forEach(function (s) {
      var key = String(s.group || '');
      if (!map[key]) { map[key] = { key: key, label: key || '전체', ids: [] }; out.push(map[key]); }
      map[key].ids.push(s.id);
    });
    return out.filter(function (g) { return g.ids.length > 0; });
  }
  function judgeGroup(g, byId, avgCut, cutoff) {
    var done = [], missing = [];
    (g.ids || []).forEach(function (id) {
      if (byId[id] && byId[id].done) done.push(byId[id]); else missing.push(id);
    });
    var label = g.label || g.key || '';
    if (!done.length) return { state: 'none', label: label };
    if (missing.length) {
      return { state: 'pending', label: label, done: done.length, need: g.ids.length, missing: missing.map(function (id) { return (byId[id] && byId[id].name) || id; }) };
    }
    var avg = round1(sum(done.map(function (x) { return x.score; })) / done.length);
    var fails = done.filter(function (x) { return x.score < cutoff; });
    var pass = avg >= avgCut && !fails.length;
    return { state: 'judged', pass: pass, label: label, avg: avg, fails: fails, count: done.length };
  }
  function verdictChip(v, avgCut, cutoff) {
    if (v.state === 'judged') {
      if (v.pass) return '<span class="sr-vd pass">✓ ' + esc(v.label) + ' 합격 기준 충족 · 평균 ' + fmtScore(v.avg) + '점 · 과락 없음</span>';
      if (v.fails.length) return '<span class="sr-vd fail">✕ ' + esc(v.label) + ' 불합격 · ' + v.fails.map(function (f) { return esc(f.name) + ' 과락(' + fmtScore(f.score) + '점)'; }).join(' · ') + '</span>';
      return '<span class="sr-vd fail">✕ ' + esc(v.label) + ' 불합격 · 평균 ' + fmtScore(v.avg) + '점 (기준 ' + avgCut + '점 미달)</span>';
    }
    if (v.state === 'pending') return '<span class="sr-vd pending">◐ ' + esc(v.label) + ' 판정 보류 · ' + esc(v.missing.join('·')) + ' 미응시 (' + v.done + '/' + v.need + '과목)</span>';
    return '<span class="sr-vd none">— ' + esc(v.label) + ' 미응시</span>';
  }

  function subjStat(s, res, qs, opts, maps, lowT, highT) {
    var st = { id: s.id, name: s.name || s.id, short: s.short || s.name || s.id, group: s.group || '', icon: s.icon || '', current: s.id === opts.current, done: true };
    var ans = res.answers || {};
    var plan = (opts.unitPlan && opts.unitPlan[s.id]) || [];
    var uOrder = [], uStat = {};
    plan.forEach(function (p) {
      if (p && p.unit && !uStat[p.unit]) { uStat[p.unit] = { id: p.unit, name: p.unitName || p.unit, n: 0, ok: 0, wrong: [] }; uOrder.push(p.unit); }
    });
    qs.forEach(function (q) {
      if (!uStat[q.unit]) { uStat[q.unit] = { id: q.unit, name: q.unitName || q.unit, n: 0, ok: 0, wrong: [] }; uOrder.push(q.unit); }
    });
    var correct = 0, unanswered = 0, wrong = [];
    var law = { n: 0, ok: 0, wrong: [] }, rec = { n: 0, ok: 0 }, old = { n: 0, ok: 0 };
    var tiers = { low: { n: 0, ok: 0, wrong: [] }, mid: { n: 0, ok: 0, wrong: [] }, high: { n: 0, ok: 0, wrong: [] } };
    var tAll = [], tWrong = [], tOk = [], tMax = -1, tMaxIdx = -1, fast = 0, slow = 0, fastNos = [], slowNos = [], diffN = 0;
    var qTimes = Array.isArray(res.qTimes) ? res.qTimes : [];
    qs.forEach(function (q, i) {
      var u = uStat[q.unit];
      u.n++;
      var sel = ans[q.id];
      var ok = sel === q.answer;
      var t = (qTimes[i] != null && isFinite(qTimes[i])) ? Number(qTimes[i]) : null;
      if (ok) { correct++; u.ok++; } else {
        if (sel == null) unanswered++;
        u.wrong.push(q.subjectNo);
        wrong.push({ no: q.subjectNo, sel: sel, t: t });
        if (t != null && t > 0) {
          tWrong.push(t);
          if (t <= 40) { fast++; fastNos.push(q.subjectNo); }
          else if (t >= 90) { slow++; slowNos.push(q.subjectNo); }
        }
      }
      if (t != null && t > 0) {
        tAll.push(t);
        if (ok) tOk.push(t);
        if (t > tMax) { tMax = t; tMaxIdx = i; }
      }
      if (q.lawUpdate) { law.n++; if (ok) law.ok++; else law.wrong.push(q.subjectNo); }
      var sy = Number(q.sourceExam || q.exam || 0);
      if (sy >= RECENT_FROM) { rec.n++; if (ok) rec.ok++; } else if (sy > 0) { old.n++; if (ok) old.ok++; }
      if (typeof q.difficulty === 'number' && isFinite(q.difficulty)) {
        diffN++;
        var k = q.difficulty <= lowT ? 'low' : (q.difficulty >= highT ? 'high' : 'mid');
        tiers[k].n++; if (ok) tiers[k].ok++; else tiers[k].wrong.push(q.subjectNo);
      }
    });
    var total = qs.length || 40;
    st.qs = qs; st.answers = ans;
    st.total = total;
    st.correct = correct;
    st.score = Math.round(correct / total * 1000) / 10;
    st.pct = pctOf(correct, total);
    st.unanswered = unanswered;
    st.wrong = wrong;
    st.law = law; st.rec = rec; st.old = old;
    st.tiers = tiers; st.diffN = diffN; st.hasDiff = diffN > 0;
    st.units = uOrder.map(function (uid) {
      var u = uStat[uid];
      var mapped = maps ? mapUnit(maps, s.id, u.id, u.name) : null;
      return {
        id: u.id, name: u.name, n: u.n, ok: u.ok, wrong: u.wrong, pct: pctOf(u.ok, u.n),
        mapped: mapped, pool: mapped ? mapped.count : null, link: unitLink(opts, s, mapped)
      };
    });
    st.untested = [];
    if (maps) {
      var es = maps.examSubjects[s.id];
      var allowed = es && Array.isArray(es.areas) ? es.areas : null;
      var tested = {};
      st.units.forEach(function (u) { tested[u.id] = true; if (u.mapped) tested[u.mapped.id] = true; });
      maps.all.forEach(function (x) {
        if (allowed && allowed.indexOf(x.area) < 0) return;
        if (tested[x.id]) return;
        st.untested.push({ id: x.id, name: x.name, count: x.count });
      });
    }
    st.time = {
      elapsed: Number(res.elapsedSec || 0),
      totalSec: Number(res.totalSec || 3000),
      measured: tAll.length,
      avg: tAll.length ? Math.round(sum(tAll) / tAll.length) : null,
      avgOk: tOk.length ? Math.round(sum(tOk) / tOk.length) : null,
      avgWrong: tWrong.length ? Math.round(sum(tWrong) / tWrong.length) : null,
      fast: fast, slow: slow, fastNos: fastNos, slowNos: slowNos,
      slowestNo: tMaxIdx >= 0 && qs[tMaxIdx] ? qs[tMaxIdx].subjectNo : null,
      slowestSec: tMaxIdx >= 0 ? tMax : null,
      slowestOk: tMaxIdx >= 0 && qs[tMaxIdx] ? ans[qs[tMaxIdx].id] === qs[tMaxIdx].answer : null,
      slowestUnit: tMaxIdx >= 0 && qs[tMaxIdx] ? (qs[tMaxIdx].unitName || '') : ''
    };
    return st;
  }

  function buildModel(opts, unitsIndex) {
    opts = opts || {};
    var subs = (opts.subjects || []).filter(Boolean);
    var results = opts.results || {};
    var qb = opts.questionsBySubject || {};
    var pr = opts.passRule || {};
    var avgCut = Number(pr.average || 60), cutoff = Number(pr.cutoff || 40);
    var D = opts.difficulty || { available: false };
    var lowT = D.available && typeof D.low === 'number' ? D.low : LOW_T;
    var highT = D.available && typeof D.high === 'number' ? D.high : HIGH_T;
    var maps = unitIndexMaps(unitsIndex);

    var subjects = subs.map(function (s) {
      var res = results[s.id];
      if (!res || typeof res !== 'object') {
        return { id: s.id, name: s.name || s.id, short: s.short || s.name || s.id, group: s.group || '', icon: s.icon || '', current: s.id === opts.current, done: false, units: [], wrong: [], total: 40, correct: 0, score: 0, pct: 0, unanswered: 0, untested: [] };
      }
      var st = subjStat(s, res, qb[s.id] || [], opts, maps, lowT, highT);
      st.current = (s.id === opts.current);
      return st;
    });
    var byId = {}; subjects.forEach(function (s) { byId[s.id] = s; });
    var done = subjects.filter(function (s) { return s.done; });
    var sumScore = sum(done.map(function (s) { return s.score; }));
    var sumCorrect = sum(done.map(function (s) { return s.correct; }));
    var sumTotal = sum(done.map(function (s) { return s.total; }));
    var avg = done.length ? round1(sumScore / done.length) : 0;
    var groups = (Array.isArray(opts.groups) && opts.groups.length) ? opts.groups : deriveGroups(subjects);
    var verdicts = groups.map(function (g) { return judgeGroup(g, byId, avgCut, cutoff); });
    var currentStat = byId[opts.current] || done[0] || subjects[0] || { id: '', name: '', short: '', done: false, units: [], wrong: [], total: 0, correct: 0, score: 0, pct: 0, unanswered: 0, time: { elapsed: 0, totalSec: 3000, measured: 0 } };

    /* 가장 약한 과목 + 핵심 부족 영역 (실측) */
    var weakest = done.slice().sort(function (a, b) { return a.score - b.score || a.correct - b.correct; })[0] || null;
    var weakUnit = null;
    if (weakest) {
      var wu = weakest.units.filter(function (u) { return u.wrong.length > 0; }).sort(function (a, b) { return a.pct - b.pct || b.wrong.length - a.wrong.length || b.n - a.n; })[0];
      weakUnit = wu || null;
    }
    var weakLine = '';
    if (weakest) {
      if (weakUnit) weakLine = '가장 약한 과목은 <b>' + esc(weakest.name) + '</b>(' + fmtScore(weakest.score) + '점) · 핵심 부족 영역은 <b>' + esc(weakUnit.name) + '</b> — ' + weakUnit.n + '문항 중 ' + weakUnit.wrong.length + '문항 오답(정답률 ' + weakUnit.pct + '%)';
      else weakLine = '가장 약한 과목은 <b>' + esc(weakest.name) + '</b>(' + fmtScore(weakest.score) + '점) · 이 과목은 모든 단원을 맞혔습니다 🎉';
      if (done.length === 1) weakLine += ' <span class="sr-wk1">(응시 ' + done.length + '과목 기준)</span>';
    }

    /* 취약 TOP 3 단원 (실제 오답 기록 기준 · 출제 2문항 이상 단원 우선) */
    var cands = [];
    done.forEach(function (s) {
      s.units.forEach(function (u) {
        if (u.n > 0 && u.wrong.length > 0) cands.push({ subject: s, unit: u, n: u.n, wrong: u.wrong.length, pct: u.pct });
      });
    });
    cands.sort(function (a, b) { return a.pct - b.pct || b.wrong - a.wrong || b.n - a.n; });
    var pref = cands.filter(function (c) { return c.n >= 2; });
    var rest = cands.filter(function (c) { return c.n < 2; });
    var top3 = pref.concat(rest).slice(0, 3);

    /* 7일 약점 집중 처방전 — TOP 3 단원 실제 오답 기준 */
    var rx = [];
    var dayNames = ['D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7'];
    top3.forEach(function (c, i) {
      var u = c.unit, s = c.subject;
      var link = u.link ? ' <a class="sr-ilink" href="' + esc(u.link) + '">▶ 단원 기출 바로 풀기</a>' : '';
      var nos = u.wrong.slice(0, 8).map(pad2).join('·') + (u.wrong.length > 8 ? ' 외' : '');
      rx.push({ day: dayNames[i * 2], html: '<b>' + esc(s.short) + ' · ' + esc(u.name) + '</b> — 놓친 ' + u.wrong.length + '문항(' + esc(nos) + ') 해설 정독 → 같은 단원 기출 ' + (u.pool != null ? '10문항(15년 기출 ' + u.pool + '문항 중)' : '10문항') + ' 풀기' + link });
      rx.push({ day: dayNames[i * 2 + 1], html: '<b>' + esc(u.name) + '</b> — 단원별 문제풀이로 다시 풀고, 틀린 문항은 아래 해설의 🔁 유사문제 5문항으로 복습' + link });
    });
    while (rx.length < 6) rx.push({ day: dayNames[rx.length], html: '<b>전 단원 균형 복습</b> — 단원별 문제풀이에서 약한 과목의 단원을 골고루 풀기' });
    rx.push({ day: 'D7', html: '<b>같은 회차 실전 OMR 재도전</b> — ' + esc(opts.title || '') + ' · 목표: 오답 절반 줄이기' });

    return {
      opts: opts,
      title: opts.title || '실전모의고사',
      subjects: subjects,
      done: done,
      currentStat: currentStat,
      avgCut: avgCut, cutoff: cutoff,
      sumScore: sumScore, sumCorrect: sumCorrect, sumTotal: sumTotal, avg: avg,
      verdicts: verdicts,
      weakest: weakest, weakUnit: weakUnit, weakLine: weakLine,
      top3: top3, rx: rx.slice(0, 7),
      difficulty: D,
      unlocked: false, open: null,
      maps: maps, hasUnitsIndex: !!maps,
      poolLabel: opts.poolLabel || '기출 15년'
    };
  }

  /* ======================= 무료 기본 상세보고서 ======================= */
  function renderFree(M) {
    var h = '';
    h += '<section class="sr-free" id="srFree" aria-label="시험 결과 상세보고서 — 무료 기본">';
    h += '<div class="sr-head">' +
      '<div class="sr-titlerow"><span class="sr-kick">📊 시험 결과 상세보고서</span><span class="sr-tag free">무료 기본</span></div>' +
      '<h2 class="sr-h">' + esc(M.title) + ' · <em>' + esc(M.currentStat.name) + '</em></h2>' +
      '<p class="sr-sub">채점 직후 자동 생성 · 로그인·결제 없이 누구나 열람</p></div>';

    /* 총점 · 판정 */
    h += '<div class="sr-score-card">' +
      '<div class="sr-avg"><span class="sr-avg-n">' + fmtScore(M.avg) + '<small>점</small></span>' +
      '<span class="sr-avg-l">응시 ' + M.done.length + '과목 평균 · 합격 기준 평균 ' + M.avgCut + '점 이상</span>' +
      '<span class="sr-avg-s">총점 ' + fmtScore(M.sumScore) + ' / ' + (M.done.length * 100) + '점 · 정답 ' + M.sumCorrect + ' / ' + M.sumTotal + '문항 · 오답 ' + (M.sumTotal - M.sumCorrect) + '문항</span></div>' +
      '<div class="sr-verdicts">' + M.verdicts.map(function (v) { return verdictChip(v, M.avgCut, M.cutoff); }).join('') + '</div>' +
      '<div class="sr-ruleline">합격 기준 — <b>평균 ' + M.avgCut + '점 이상</b>이면서 <b>각 과목 ' + M.cutoff + '점 이상</b>(과락 없음) · 1차 2과목 · 2차 3과목</div>' +
      '</div>';

    /* 과목별 점수·정답률 막대 */
    h += '<div class="sr-block"><div class="sr-bh">📈 과목별 점수 · 정답률 막대<small>이번 회차 응시 현황 · 40점 미만 과락 / 60점 이상 합격선</small></div>';
    M.subjects.forEach(function (s) {
      if (!s.done) {
        h += '<div class="sr-srow off">' +
          '<div class="sr-sline">' + pbBadge(s.group) + '<span class="sr-sname">' + esc((s.icon ? s.icon + ' ' : '') + s.name) + '</span><span class="sr-sscore off">미응시</span></div>' +
          '<div class="sr-sbar"><i style="width:0%"></i></div>' +
          '<div class="sr-smeta">아직 채점 기록이 없습니다 — 응시하면 이 막대에 반영됩니다.</div></div>';
        return;
      }
      var cls = s.score < M.cutoff ? 'lo' : (s.score >= 60 ? 'hi' : 'mid');
      var flag = s.score < M.cutoff ? '<span class="sr-flag bad">✕ 과락 (' + M.cutoff + '점 미만)</span>' : (s.score >= 60 ? '<span class="sr-flag ok">✓ 합격선 (60점 이상)</span>' : '<span class="sr-flag mid">과락 아님 · 60점 미만</span>');
      h += '<div class="sr-srow ' + cls + (s.current ? ' now' : '') + '">' +
        '<div class="sr-sline">' + pbBadge(s.group) + '<span class="sr-sname">' + esc((s.icon ? s.icon + ' ' : '') + s.name) + '</span>' + (s.current ? '<span class="sr-now">지금 보는 과목</span>' : '') +
        '<span class="sr-sscore ' + cls + '">' + fmtScore(s.score) + '<small>점</small></span></div>' +
        '<div class="sr-sbar" role="img" aria-label="' + esc(s.name) + ' ' + fmtScore(s.score) + '점"><i style="width:' + Math.max(0, Math.min(100, s.score)) + '%"></i></div>' +
        '<div class="sr-smeta">정답 <b>' + s.correct + '/' + s.total + '</b> (' + s.pct + '%) · ' + flag + ' · 소요 ' + fmtDur(s.time.elapsed) + '</div>' +
        '</div>';
    });
    h += '</div>';

    /* 가장 약한 과목 + 핵심 부족 영역 1줄 요약 */
    h += '<div class="sr-weak"><p class="sr-weakline">' + M.weakLine + '</p>';
    if (M.weakest && !M.weakest.current && M.weakest.units && M.weakest.units.length) {
      h += '<div class="sr-weak-acts"><button type="button" class="sr-btn sm ghost" data-sr-act="open-subject" data-subject="' + esc(M.weakest.id) + '">📋 ' + esc(M.weakest.short) + ' 결과·해설 보기 ›</button></div>';
    }
    h += '</div>';

    /* 오답 문항 번호 칩 */
    h += '<div class="sr-block"><div class="sr-bh">❌ 오답 문항 번호<small>번호를 누르면 아래 문항별 해설로 바로 이동</small></div>';
    M.subjects.forEach(function (s) {
      if (!s.done) return;
      h += '<div class="sr-wgroup"><div class="sr-wglabel">' + pbBadge(s.group) + '<span>' + esc(s.short) + '</span><span class="sr-wcount">오답 ' + s.wrong.length + ' / ' + s.total + '</span>' + (s.current ? '<span class="sr-now">지금 보는 과목</span>' : '') + '</div>';
      if (!s.wrong.length) h += '<div class="sr-nowrong">틀린 문항이 없습니다 🎉</div>';
      else {
        h += '<div class="sr-chips">' + s.wrong.map(function (w) {
          return '<button type="button" class="sr-wchip' + (w.sel == null ? ' na' : '') + '" data-sr-act="jump" data-subject="' + esc(s.id) + '" data-no="' + w.no + '" aria-label="' + esc(s.short) + ' ' + w.no + '번 오답 해설로 이동' + (w.sel == null ? ' (미응답)' : '') + '">' + pad2(w.no) + '</button>';
        }).join('') + '</div>';
        h += '<div class="sr-wnote">오답 ' + s.wrong.length + '문항' + (s.unanswered ? ' · 미응답 ' + s.unanswered + '문항(점선 칸)은 오답 처리' : ' · 미응답 없음') + '</div>';
      }
      h += '</div>';
    });
    h += '</div>';

    h += '</section>';
    return h;
  }

  /* ======================= 자동 분석 리포트(심층) — 공통 조각 ======================= */
  function renderUnitChart(M, s, full) {
    var h = '<div class="sr-u">';
    h += '<div class="sr-uhead"><span class="sr-uname">' + (full ? pbBadge(s.group) + ' ' + esc((s.icon ? s.icon + ' ' : '') + s.name) : esc(s.name)) + '</span>' +
      '<span class="sr-umeta">' + s.correct + '/' + s.total + ' 정답 (' + s.pct + '%) · 단원 ' + s.units.length + '개</span></div>';
    s.units.forEach(function (u) {
      var cls = u.pct < 40 ? 'lo' : (u.pct < 60 ? 'mid' : (u.pct >= 85 ? 'hi' : 'ok'));
      h += '<div class="sr-urow">' +
        '<div class="sr-utop"><span class="sr-une">' + esc(u.name) + '</span><span class="sr-uok' + (u.wrong.length ? ' bad' : '') + '">' + u.ok + '/' + u.n + ' · ' + u.pct + '%</span></div>' +
        '<div class="sr-ubar ' + cls + '" role="img" aria-label="' + esc(u.name) + ' 정답률 ' + u.pct + '%"><i style="width:' + u.pct + '%"></i></div>' +
        '<div class="sr-usub">' +
        (u.wrong.length ? '놓친 문항 ' + u.wrong.map(function (n) {
          return full
            ? '<button type="button" class="sr-mini" data-sr-act="jump" data-subject="' + esc(s.id) + '" data-no="' + n + '">' + pad2(n) + '</button>'
            : '<span class="sr-minino">' + pad2(n) + '</span>';
        }).join(' ') : '전 문항 정답') +
        (u.pool != null ? ' · ' + esc(M.poolLabel) + ' ' + u.pool + '문항' : '') +
        (full ? ' · <a class="sr-ilink" href="' + esc(u.link) + '">단원 기출 바로 풀기 ›</a>' : '') +
        '</div></div>';
    });
    if (s.untested && s.untested.length) {
      h += '<div class="sr-untested"><b>이번 회차 미출제 단원(' + s.untested.length + ')</b> — ' +
        s.untested.map(function (x) { return esc(x.name) + ' <small>(' + x.count + ')</small>'; }).join(' · ') +
        '<br><span>괄호 = 15년 기출 문항 수 · 이번 정답률 계산에는 포함하지 않았습니다.</span></div>';
    }
    h += '</div>';
    return h;
  }

  function tierCard(key, title, range, t, s) {
    var w = t.wrong.length;
    return '<div class="sr-tier ' + key + '">' +
      '<div class="sr-tier-k">' + title + '</div>' +
      '<div class="sr-tier-v' + (w ? ' bad' : ' ok') + '">' + (t.n ? w + '개<small> / ' + t.n + '문항</small>' : '—<small> 해당 없음</small>') + '</div>' +
      '<div class="sr-tier-n">' + (t.n ? '정답률 ' + pctOf(t.ok, t.n) + '%' : '이 구간 문항 없음') + ' · ' + esc(range) + '</div>' +
      (w ? '<div class="sr-tier-chips">' + t.wrong.map(function (n) {
        return '<button type="button" class="sr-mini" data-sr-act="jump" data-subject="' + esc(s.id) + '" data-no="' + n + '">' + pad2(n) + '</button>';
      }).join('') + '</div>' : '') +
      '</div>';
  }
  function tierDiagnosis(T) {
    var b = T.low.wrong.length, bh = T.high.wrong.length;
    var parts = [];
    if (T.low.n) parts.push('기본·핵심에서 놓친 문항 ' + b + '개');
    if (T.high.n) parts.push('고난도·지엽에서 놓친 문항 ' + bh + '개');
    var out = parts.join(' · ');
    if (T.low.n && b >= 2) out += ' — 고난도보다 기본 개념·조문 확인이 먼저입니다.';
    else if (T.high.n && bh > 0) out += ' — 기본·핵심은 대체로 잡았고, 고난도·지엽(예외 조항·판례·계산) 보강이 필요합니다.';
    else if (T.low.n && b === 0) out += ' — 기본·핵심은 모두 맞혔습니다.';
    return out;
  }
  function jumpChips(s, nos) {
    return nos.map(function (n) {
      return '<button type="button" class="sr-mini" data-sr-act="jump" data-subject="' + esc(s.id) + '" data-no="' + n + '">' + pad2(n) + '</button>';
    }).join(' ');
  }
  function diagRow(k, v) {
    return '<div class="sr-drow"><div class="sr-dk">' + k + '</div><div class="sr-dv">' + v + '</div></div>';
  }

  function renderTierSection(M, s) {
    var D = M.difficulty || {};
    var h = '<div class="sr-dsubj">';
    h += '<div class="sr-dsubj-h"><span class="sr-uname">' + (M.done.length > 1 || D.available ? pbBadge(s.group) + ' ' + esc(s.short) : esc(s.name)) + '</span>' +
      '<span class="sr-umeta">' + s.total + '문항 · 정답 ' + s.correct + ' · 오답 ' + s.wrong.length + '</span></div>';
    if (D.available && s.hasDiff) {
      var T = s.tiers;
      h += '<div class="sr-tier-grid">' +
        tierCard('low', '기본·핵심', '난이도 ≤ ' + D.low, T.low, s) +
        tierCard('mid', '중간', D.low + ' ~ ' + D.high, T.mid, s) +
        tierCard('high', '고난도·지엽', '난이도 ≥ ' + D.high, T.high, s) +
        '</div>';
      h += '<div class="sr-diagline">' + esc(tierDiagnosis(T)) + '</div>';
      h += '<div class="sr-note">난이도 지표 · ' + esc(D.method || '') + (D.basis ? '<br>구간 기준 · ' + esc(D.basis) : '') + '</div>';
    } else {
      h += '<div class="sr-note">⚖️ ' + esc((D && D.reason) || '문항별 난이도 데이터가 없어 기본/고난도 분리 진단은 제공하지 않습니다.') + ' 난이도 추정치를 만들지 않고, 실제 기록된 항목(개정법령 체크 · 출제 회차 · 풀이 시간 · 미응답)만 아래에 진단합니다.</div>';
    }
    h += '<div class="sr-diag">';
    /* ① 개정법령 체크 */
    h += diagRow('◆ 개정법령 체크 문항', s.law.n
      ? (s.law.n + '문항 중 ' + s.law.ok + '문항 정답 (' + pctOf(s.law.ok, s.law.n) + '%)' + (s.law.wrong.length ? ' — 놓친 문항 ' + jumpChips(s, s.law.wrong) : ' — 모두 정답'))
      : '이번 회차 해당 문항 없음');
    /* ② 출제 회차 (최신 5개년 vs 이전) */
    if (s.rec.n || s.old.n) {
      var rt = [];
      if (s.rec.n) rt.push('최신 5개년(제33~37회) ' + s.rec.n + '문항 · 정답률 ' + pctOf(s.rec.ok, s.rec.n) + '%');
      if (s.old.n) rt.push('이전 회차(제23~32회) ' + s.old.n + '문항 · 정답률 ' + pctOf(s.old.ok, s.old.n) + '%');
      h += diagRow('🕰 출제 회차 진단', rt.join(' · '));
    }
    /* ③ 풀이 시간형 실수 */
    var tm = s.time;
    if (tm.avgWrong != null || tm.avgOk != null) {
      var tt = [];
      if (tm.avgWrong != null) tt.push('오답 평균 ' + tm.avgWrong + '초');
      if (tm.avgOk != null) tt.push('정답 평균 ' + tm.avgOk + '초');
      if (tm.fast) tt.push('빠른 오답(≤40초) ' + tm.fast + '문항(실수형)' + (tm.fastNos.length ? ' ' + jumpChips(s, tm.fastNos.slice(0, 8)) : ''));
      if (tm.slow) tt.push('숙고 후 오답(≥90초) ' + tm.slow + '문항(이해 부족형)');
      h += diagRow('⏱ 풀이 시간형 실수', tt.join(' · '));
    } else {
      h += diagRow('⏱ 풀이 시간형 실수', '타이머 측정 기록이 없습니다 (바로채점은 시간이 기록되지 않음)');
    }
    /* ④ 미응답 */
    if (s.unanswered) h += diagRow('⭕ 미응답', s.unanswered + '문항 미응답 → 오답 처리 · 시간 배분을 점검하세요.');
    h += '</div></div>';
    return h;
  }

  function renderTop3Section(M) {
    var top = M.top3 || [];
    var h = '<div class="sr-topwrap">';
    if (!top.length) {
      h += '<div class="sr-empty">이번 회차에는 오답이 있는 단원이 없습니다 🎉 모든 단원을 맞혔습니다.</div>';
    } else {
      h += '<ol class="sr-top3">';
      top.forEach(function (c, i) {
        var u = c.unit, s = c.subject;
        var cls = u.pct < 40 ? 'lo' : (u.pct < 60 ? 'mid' : 'ok');
        h += '<li class="sr-top-item r' + (i + 1) + '"><span class="sr-rank">' + (i + 1) + '</span><div class="sr-top-main">' +
          '<div class="sr-topt"><b class="sr-topname">' + esc(u.name) + '</b><span class="sr-topsub">' + esc(s.short) + ' · ' + u.ok + '/' + u.n + ' 정답 (' + u.pct + '%)' + (u.pool != null ? ' · ' + esc(M.poolLabel) + ' ' + u.pool + '문항' : '') + '</span></div>' +
          '<div class="sr-ubar ' + cls + '"><i style="width:' + u.pct + '%"></i></div>' +
          '<div class="sr-usub">놓친 문항 ' + jumpChips(s, u.wrong) + ' · <a class="sr-ilink" href="' + esc(u.link) + '">▶ 이 단원 기출 바로 풀기</a></div>' +
          '</div></li>';
      });
      h += '</ol>';
    }
    h += '<div class="sr-rxwrap"><div class="sr-rxh">🗓️ 맞춤 7일 약점 집중 처방전<small>TOP 3 단원 · 실제 오답 기록 기준</small></div><ol class="sr-rx">' +
      (M.rx || []).map(function (r) { return '<li><span class="sr-day">' + esc(r.day) + '</span><span class="sr-rxb">' + r.html + '</span></li>'; }).join('') +
      '</ol></div></div>';
    return h;
  }

  function renderPaceSection(M, sample) {
    var done = M.done;
    var totalEl = 0, totalT = 0;
    done.forEach(function (s) { totalEl += s.time.elapsed; totalT += s.time.totalSec; });
    var h = '<div class="sr-pacesum"><b>총 소요 ' + fmtDur(totalEl) + '</b> / 기준 ' + Math.round(totalT / 60) + '분 · 응시 ' + done.length + '과목</div>';
    h += '<div class="sr-pace">';
    done.forEach(function (s) {
      if (sample && !s.current) return;
      var t = s.time;
      var pct = t.totalSec ? Math.round(t.elapsed / t.totalSec * 100) : 0;
      var over = Math.max(0, t.elapsed - t.totalSec);
      var cls = over > 0 ? 'over' : (pct >= 92 ? 'warn' : 'ok');
      var stTxt = over > 0 ? '⏰ 기준 초과 (+' + fmtDur(over) + ')' : ('여유 ' + Math.max(0, Math.ceil((t.totalSec - t.elapsed) / 60)) + '분');
      h += '<div class="sr-prow ' + cls + '">' +
        '<div class="sr-phead"><span class="sr-pname">' + (s.current ? '<span class="sr-now">지금 보는 과목</span> ' : '') + esc(s.short) + '</span>' +
        '<span class="sr-ptime">' + fmtDur(t.elapsed) + ' / ' + Math.round(t.totalSec / 60) + '분 <small>(' + pct + '%)</small></span></div>' +
        '<div class="sr-timebar"><i style="width:' + Math.min(100, pct) + '%"></i></div>' +
        '<div class="sr-pmeta">' + stTxt + ' · 문항당 평균 ' + (t.avg != null ? t.avg + '초' : '—') + ' (권장 75초) · 측정 ' + t.measured + '문항' +
        (t.slowestNo != null ? ' · 최장 ' + pad2(t.slowestNo) + '번 ' + fmtDur(t.slowestSec) + ' ' + (t.slowestOk ? '정답' : '오답') + (t.slowestUnit ? ' (' + esc(t.slowestUnit) + ')' : '') : '') +
        '</div></div>';
    });
    h += '</div><div class="sr-note">⏱ 실전 OMR 타이머의 실제 경과 기록입니다. 바로채점(학습)은 시간이 기록되지 않아 집계에서 제외됩니다.</div>';
    return h;
  }

  /* ======================= 자동 분석 리포트(심층) — 잠금 / 열림 ======================= */
  function renderProLocked(M) {
    var cur = M.currentStat;
    var h = '<section class="sr-pro locked" id="srPro" aria-label="자동 분석 리포트(심층) — 잠금">';
    h += '<div class="sr-head">' +
      '<div class="sr-titlerow"><span class="sr-kick">🔬 자동 분석 리포트(심층)</span><span class="sr-tag pro">유료</span><span class="sr-tag locked">🔒 잠금</span></div>' +
      '<h2 class="sr-h">단원별 정답률 상세 · 문항 유형 진단 · 취약 TOP 3 + 7일 처방전 · 페이스 요약</h2>' +
      '<p class="sr-sub">상단 1개 영역은 무료 미리보기 · 수강코드 인증 후 5개 영역 전체 열람 + 🖨️ 인쇄/PDF</p></div>';
    /* 상단 1개 영역 공개 — 현재 응시 과목 단원별 정답률 */
    h += '<div class="sr-open1"><div class="sr-open1-top"><span class="sr-open1-k">① 과목·단원별 정답률 상세 — 미리보기</span><span class="sr-open1-tag">1/5 영역 공개</span></div>' +
      renderUnitChart(M, cur, false) + '</div>';
    /* 블러 미리보기 샘플 카드 (실제 데이터 미리보기) */
    h += '<div class="sr-blurwrap" aria-hidden="true"><div class="sr-blur" inert>' +
      renderTierSection(M, cur) + renderTop3Section(M) + renderPaceSection(M, true) +
      '</div><div class="sr-blur-cover"><span class="sr-blur-lock">🔒</span><b>나머지 4개 영역은 수강코드 인증 후 열람</b>' +
      '<span>문항 유형·핵심 실수 진단 · 취약 TOP 3 + 7일 약점 집중 처방전 · 소요 시간·과목별 페이스 요약 · 🖨️ 인쇄/PDF</span></div></div>';
    h += '<div class="sr-cta"><button type="button" class="sr-btn gold big" data-sr-act="open-unlock">🔒 자동 분석 리포트(심층) 열기 (수강코드 입력 · 입금 안내)</button>' +
      '<div class="sr-acct">' + esc(BANK) + ' <b>' + esc(ACCOUNT_NO) + '</b> (' + esc(ACCOUNT_HOLDER) + ') <button type="button" class="sr-copy" data-sr-act="copy-account" data-copy="1">📋 복사</button></div>' +
      '<p class="sr-ctanote">입금 확인 후 안내받은 수강 코드(CP-XXXX-XXXX)를 입력하면 이 브라우저에서 열립니다.</p></div>';
    h += '</section>';
    return h;
  }

  function renderProUnlocked(M) {
    var open = M.open || {};
    var h = '<section class="sr-pro unlocked" id="srPro" aria-label="자동 분석 리포트(심층) — 열림">';
    h += '<div class="sr-head">' +
      '<div class="sr-titlerow"><span class="sr-kick">🔬 자동 분석 리포트(심층)</span><span class="sr-tag pro">유료</span><span class="sr-tag open">🔓 열림 · 만료 ' + esc(open.until || '') + '</span>' + (open.source === 'admin' ? '<span class="sr-tag open">관리자 미리보기</span>' : '') + '</div>' +
      '<h2 class="sr-h">' + esc(M.title) + ' · <em>' + esc(M.currentStat.name) + '</em></h2>' +
      '<p class="sr-sub">수강코드 인증 완료 · 5개 영역 전체 열람</p>' +
      '<div class="sr-toolbar sr-noprint"><button type="button" class="sr-btn em" data-sr-act="print">🖨️ 분석보고서 인쇄 / PDF 저장</button><button type="button" class="sr-btn ghost" data-sr-act="lock">🔒 이 기기에서 잠금</button></div></div>';

    h += '<div class="sr-sec"><div class="sr-sec-t">① 과목·단원별 정답률 상세<small>이번 회차 실측 · 추정치 0</small></div>';
    M.done.forEach(function (s) { h += renderUnitChart(M, s, true); });
    h += '</div>';

    h += '<div class="sr-sec"><div class="sr-sec-t">② 문항 유형 · 핵심 실수 진단<small>실제 저장 데이터로만 판정</small></div>';
    M.done.forEach(function (s) { h += renderTierSection(M, s); });
    h += '</div>';

    h += '<div class="sr-sec"><div class="sr-sec-t">③ 취약 TOP 3 단원 + 7일 약점 집중 처방전<small>오답이 있는 단원을 정답률·오답 수로 정렬</small></div>' + renderTop3Section(M) + '</div>';

    h += '<div class="sr-sec"><div class="sr-sec-t">④ 소요 시간 · 과목별 페이스 요약<small>실전 OMR 타이머 실측</small></div>' + renderPaceSection(M, false) + '</div>';

    h += '<div class="sr-foot">※ 모든 정답률·난이도·소요 시간은 이번 회차에서 실제로 저장된 응답·타이머 기록으로만 계산했습니다. 데이터가 없는 항목은 추정하지 않고 표시하지 않습니다. · 왕교수 공인중개사 합격 캠퍼스 (wangpro.kr/pass)</div>';
    h += '</section>';
    return h;
  }

  /* ======================= 상태 · 렌더 ======================= */
  var lastOpts = null, lastContainer = null, lastCtx = null;
  var _modalBuilt = false;

  function paint(container, opts, unitsIndex) {
    var M = buildModel(opts, unitsIndex);
    var open = activeOpen();
    M.unlocked = !!open;
    M.open = open;
    lastCtx = M;
    container.innerHTML = renderFree(M) + (open ? renderProUnlocked(M) : renderProLocked(M));
    container.setAttribute('data-sr-unlocked', open ? '1' : '0');
  }
  function repaint() {
    if (!lastContainer || !lastOpts) return;
    paint(lastContainer, lastOpts, getUnits());
  }
  /* 유료 보고서 머리(만료일·인쇄 버튼)가 상단 고정 바에 가리지 않게 오프셋 스크롤 */
  function stickyOffset() {
    var off = 0;
    ['header.topbar', '#passResultBar', '#resultBody > .exam-top'].forEach(function (sel) {
      var e = document.querySelector(sel);
      if (e && e.getClientRects().length) off += e.getBoundingClientRect().height || 0;
    });
    return off + 8;
  }
  function scrollToPro() {
    var p = document.getElementById('srPro');
    if (!p) return;
    var top = p.getBoundingClientRect().top + (window.pageYOffset || document.documentElement.scrollTop || 0) - stickyOffset();
    try { window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' }); } catch (e) { window.scrollTo(0, Math.max(0, top)); }
  }

  function render(container, opts) {
    if (!container) return null;
    if (!container.classList.contains('sr-root')) container.classList.add('sr-root');
    if (!container.__srBound) {
      container.__srBound = true;
      container.addEventListener('click', function (e) {
        var t = e.target && e.target.closest ? e.target.closest('[data-sr-act]') : null;
        if (!t) return;
        var act = t.getAttribute('data-sr-act');
        var o = lastOpts || {};
        if (act === 'open-unlock') { e.preventDefault(); openUnlockModal(); }
        else if (act === 'lock') {
          e.preventDefault(); clearOpen(); repaint(); scrollToPro();
        }
        else if (act === 'print') { e.preventDefault(); doPrint(container); }
        else if (act === 'copy-account') { e.preventDefault(); copyAccount(t); }
        else if (act === 'jump' && typeof o.onJump === 'function') { e.preventDefault(); o.onJump(t.getAttribute('data-subject'), Number(t.getAttribute('data-no'))); }
        else if (act === 'open-subject' && typeof o.onOpenSubject === 'function') { e.preventDefault(); o.onOpenSubject(t.getAttribute('data-subject')); }
      });
    }
    lastOpts = opts || {};
    lastContainer = container;
    buildModal();
    var idx = getUnits();
    paint(container, lastOpts, idx);
    if (!idx) {
      loadUnits(lastOpts.unitsIndexUrl || UNITS_URL).then(function (u) {
        if (u && lastContainer === container && container.isConnected) paint(container, lastOpts, u);
      });
    }
    return lastCtx;
  }

  /* ======================= 수강코드 모달 ======================= */
  function buildModal() {
    if (_modalBuilt) return;
    var have = document.getElementById('srModal');
    if (have) { _modalBuilt = true; return; }
    _modalBuilt = true;
    var m = document.createElement('div');
    m.id = 'srModal';
    m.className = 'sr-modal';
    m.setAttribute('role', 'dialog');
    m.setAttribute('aria-modal', 'true');
    m.setAttribute('aria-label', '자동 분석 리포트(심층) 열기 — 수강코드 입력 · 입금 안내');
    m.innerHTML = '<div class="sr-modal-box" role="document">' +
      '<div class="sr-modal-head"><h3>🔒 자동 분석 리포트(심층) 열기</h3><button type="button" class="sr-mx" data-sr-act="close-modal" aria-label="닫기">✕</button></div>' +
      '<p class="sr-modal-p">① 아래 계좌로 입금 → ② 입금자명·상품을 안내 채널로 보내기 → ③ 확인 후 <b>수강 코드(CP-XXXX-XXXX)</b> 안내 → ④ 아래에 코드를 넣으면 이 브라우저에서 자동 분석 리포트(심층)가 열립니다.</p>' +
      '<div class="sr-acctbox"><span class="sr-bank">' + esc(BANK) + '</span><b class="sr-num">' + esc(ACCOUNT_NO) + '</b><span class="sr-holder">' + esc(ACCOUNT_HOLDER) + '</span>' +
      '<button type="button" class="sr-copy" data-sr-act="copy-account" data-copy="1">📋 복사</button></div>' +
      '<p class="sr-modal-note">공인중개사 합격 캠퍼스 기본 유료 패스 · 1차 입문 39,000원 · 2차 실전 69,000원 · 1+2차 동차 올인원 89,000원 — 2027 시험일까지 · 1회 결제 · 자동결제 없음</p>' +
      '<label class="sr-lab" for="srCodeInput">수강 코드</label>' +
      '<div class="sr-inrow"><input type="text" class="sr-inp" id="srCodeInput" maxlength="16" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="CP-XXXX-XXXX" aria-label="수강 코드 입력">' +
      '<button type="button" class="sr-btn gold sm" data-sr-act="apply-code">🔓 유료 콘텐츠 열기</button></div>' +
      '<p class="sr-msg" id="srCodeMsg" role="status" aria-live="polite"></p>' +
      '<p class="sr-modal-foot">코드는 본인만 사용해 주세요 · 잠금 상태는 이 브라우저에만 저장됩니다.</p>' +
      '</div>';
    m.addEventListener('click', function (e) {
      if (e.target === m) { closeModal(); return; }
      var t = e.target && e.target.closest ? e.target.closest('[data-sr-act]') : null;
      if (!t) return;
      var act = t.getAttribute('data-sr-act');
      if (act === 'close-modal') { e.preventDefault(); closeModal(); }
      else if (act === 'apply-code') { e.preventDefault(); doApply(); }
      else if (act === 'copy-account') { e.preventDefault(); copyAccount(t); }
    });
    m.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && e.target && e.target.id === 'srCodeInput') { e.preventDefault(); doApply(); }
      else if (e.key === 'Escape') closeModal();
    });
    (document.body || document.documentElement).appendChild(m);
  }
  function openUnlockModal() {
    buildModal();
    var m = document.getElementById('srModal');
    if (!m) return;
    var msg = document.getElementById('srCodeMsg'); if (msg) { msg.textContent = ''; msg.className = 'sr-msg'; }
    var inp = document.getElementById('srCodeInput'); if (inp) inp.value = '';
    m.classList.add('open');
    setTimeout(function () { try { if (inp) inp.focus(); } catch (e) {} }, 40);
  }
  function closeModal() { var m = document.getElementById('srModal'); if (m) m.classList.remove('open'); }
  function doApply() {
    var inp = document.getElementById('srCodeInput');
    var msg = document.getElementById('srCodeMsg');
    var r = applyCode(inp ? inp.value : '');
    if (msg) { msg.className = 'sr-msg' + (r.ok ? '' : ' err'); msg.textContent = r.msg; }
    if (!r.ok) return;
    if (inp) inp.value = '';
    closeModal();
    repaint();
    setTimeout(scrollToPro, 60);
  }

  /* ======================= 계좌 복사 ======================= */
  function fallbackCopy(text, done) {
    var ok = false;
    try {
      var ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;top:-9999px;left:-9999px;opacity:0';
      document.body.appendChild(ta); ta.select(); ta.setSelectionRange(0, ta.value.length);
      ok = !!document.execCommand('copy');
      if (ta.parentNode) ta.parentNode.removeChild(ta);
    } catch (e) { ok = false; }
    done(ok);
  }
  function copyAccount(btn) {
    var done = function (ok) {
      var old = btn.getAttribute('data-old') || btn.textContent;
      btn.setAttribute('data-old', old);
      btn.textContent = ok ? '복사됨 ✓' : '복사';
      setTimeout(function () { if (btn.isConnected) btn.textContent = old; }, 1500);
    };
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        navigator.clipboard.writeText(ACCOUNT_NO).then(function () { done(true); }, function () { fallbackCopy(ACCOUNT_NO, done); });
        return;
      }
    } catch (e) {}
    fallbackCopy(ACCOUNT_NO, done);
  }

  /* ======================= 인쇄 / PDF — 보고서만 A4로 ======================= */
  var printState = null;
  function startPrintOnly(root) {
    endPrintOnly();
    var hidden = [], path = [];
    var el = root;
    while (el && el !== document.documentElement) {
      path.push(el);
      var p = el.parentElement;
      if (!p) break;
      Array.prototype.forEach.call(p.children, function (c) {
        if (c === el) return;
        var tag = c.tagName;
        if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'LINK' || tag === 'TEMPLATE') return;
        if (c.classList.contains('sr-print-path')) return;
        c.classList.add('sr-print-hide'); hidden.push(c);
      });
      el = p;
    }
    path.forEach(function (n) { n.classList.add('sr-print-path'); });
    document.documentElement.classList.add('sr-print-mode');
    printState = { hidden: hidden, path: path };
  }
  function endPrintOnly() {
    if (printState) {
      printState.hidden.forEach(function (n) { n.classList.remove('sr-print-hide'); });
      printState.path.forEach(function (n) { n.classList.remove('sr-print-path'); });
      printState = null;
    }
    try { document.documentElement.classList.remove('sr-print-mode'); } catch (e) {}
  }
  var lastPrintAt = 0;
  function doPrint(root) {
    var now = Date.now();
    if (now - lastPrintAt < 1200) return;   /* 같은 클릭이 두 번 들어와도 인쇄 대화상자는 한 번만 */
    lastPrintAt = now;
    try {
      startPrintOnly(root);
      setTimeout(function () { try { window.print(); } catch (e) {} }, 30);
    } catch (e) { try { window.print(); } catch (x) {} }
  }
  window.addEventListener('afterprint', endPrintOnly);
  try {
    if (window.matchMedia) {
      var mql = window.matchMedia('print');
      var onChange = function (ev) { if (!ev.matches) setTimeout(endPrintOnly, 400); };
      if (mql.addEventListener) mql.addEventListener('change', onChange);
      else if (mql.addListener) mql.addListener(onChange);
    }
  } catch (e) {}

  /* ======================= 공개 인터페이스 ======================= */
  window.PassScoreReport = {
    version: VERSION,
    render: render,
    repaint: repaint,
    refresh: repaint,
    isUnlocked: function () { return !!activeOpen(); },
    activeOpen: activeOpen,
    normCode: normCode,
    applyCode: applyCode,
    lockThisDevice: clearOpen,
    openUnlockModal: openUnlockModal,
    closeModal: closeModal,
    startPrintOnly: startPrintOnly,
    endPrintOnly: endPrintOnly,
    keys: { open: KEY_OPEN, code: KEY_CODE, account: ACCOUNT_NO, bank: BANK, holder: ACCOUNT_HOLDER },
    config: { low: LOW_T, high: HIGH_T, recentFrom: RECENT_FROM }
  };
})();
