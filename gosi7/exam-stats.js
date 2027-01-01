/* ============================================================
   gosi7/exam-stats.js — 회차별 모집인원·합격선·득점 구간별 분포 UI (보조 모듈)
   · cbt.js 회차 선택 카드에 1줄 통계 칩 + 상세 통계 모달
   · 채점 결과 화면에 "내 점수 실력 검증" 박스
   · 데이터: data/exam-stats.js (window.GOSI7_EXAM_STATS)
   ============================================================ */
(() => {
  'use strict';
  const D = window.GOSI7_EXAM_STATS;
  if (!D || !D.exams) return;

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const num = n => (n == null ? '—' : Number(n).toLocaleString('ko-KR'));
  const fmt = n => (n == null ? '—' : (Number.isInteger(n) ? String(n) : Number(n).toFixed(2).replace(/0$/, '') ));
  const fmt2 = n => (n == null ? '—' : Number(n).toFixed(2));
  const pct = (a, b) => (b ? (Math.round((a / b) * 1000) / 10).toFixed(1) : '—');

  const SUBJECT_NAME = { adminlaw: '행정법', econ: '경제학', adminsci: '행정학', const: '헌법' };

  /* ---------- 데이터 조회 ---------- */
  function parseKey(skey) {
    const p = String(skey || '').split('|');
    if (p.length < 2) return null;
    return { year: p[0], exam: p[1], book: p[2] || '' };
  }
  function recFor(skey) {
    const k = parseKey(skey);
    if (!k) return null;
    const exam = D.exams[k.exam];
    if (!exam) return null;
    const rec = exam.years && exam.years[k.year];
    if (!rec) return null;
    return { exam, examName: k.exam, year: k.year, book: k.book, rec };
  }
  function defaultRoundKey(exam, rec) {
    return rec.compareDefault || exam.compareDefault || 'r2';
  }
  function roundOf(rec, key) {
    const r = rec.rounds || {};
    if (r[key]) return { id: key, r: r[key] };
    if (r.r2) return { id: 'r2', r: r.r2 };
    if (r.r1) return { id: 'r1', r: r.r1 };
    return null;
  }
  function cutInfo(r) {
    // 합격선이 1차/2차로 갈리는 경우 compareDefault 라운드의 합격선을 대표로 쓴다.
    if (r && r.cut != null) return r;
    return null;
  }
  function bucketLabels(r) {
    return (D.buckets && r.bucketSet && D.buckets[r.bucketSet]) || null;
  }
  // 라벨("80~85", "95↑", "50↓") → {min, max}
  function bucketRange(label) {
    const s = String(label);
    if (s.endsWith('↑')) { const v = parseFloat(s); return { min: v, max: 1000 }; }
    if (s.endsWith('↓')) { const v = parseFloat(s); return { min: -1, max: v }; }
    const m = s.match(/^([0-9.]+)\s*~\s*([0-9.]+)$/);
    if (m) return { min: parseFloat(m[1]), max: parseFloat(m[2]) };
    return { min: -1, max: 1000 };
  }
  function bucketIndex(score, labels) {
    for (let i = 0; i < labels.length; i++) {
      const rg = bucketRange(labels[i]);
      if (score >= rg.min && score < rg.max) return i;
    }
    // 경계(100점 등) 안전 처리
    return score >= 100 ? 0 : labels.length ? labels.length - 1 : -1;
  }
  function cumThrough(counts, idx) {
    let s = 0;
    for (let i = 0; i <= idx && i < counts.length; i++) s += (counts[i] || 0);
    return s;
  }

  /* ---------- 모달 ---------- */
  let modal = null;
  let lastFocus = null;
  let mState = { rk: null, key: null };

  function ensureModal() {
    if (modal) return modal;
    modal = document.createElement('div');
    modal.className = 'es-modal';
    modal.id = 'esModal';
    modal.hidden = true;
    modal.innerHTML = '<div class="es-back" data-es-close="1"></div>' +
      '<div class="es-dialog" role="dialog" aria-modal="true" aria-labelledby="esTitle">' +
      '<div class="es-head"><div class="es-head-t"><h2 id="esTitle">회차 통계</h2><p class="es-sub" id="esSub"></p></div>' +
      '<button type="button" class="es-x" data-es-close="1" aria-label="통계 창 닫기">✕</button></div>' +
      '<div class="es-body" id="esBody"></div></div>';
    document.body.appendChild(modal);
    modal.addEventListener('click', e => {
      const c = e.target.closest('[data-es-close]');
      if (c) { closeModal(); return; }
      const tab = e.target.closest('[data-es-round]');
      if (tab) { mState.rk = tab.getAttribute('data-es-round'); renderModal(); return; }
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && modal && !modal.hidden) { e.preventDefault(); closeModal(); }
    });
    return modal;
  }

  function openModal(skey) {
    const info = recFor(skey);
    if (!info) return;
    ensureModal();
    lastFocus = document.activeElement;
    mState.key = skey;
    mState.rk = defaultRoundKey(info.exam, info.rec);
    renderModal();
    modal.hidden = false;
    document.documentElement.classList.add('es-lock');
    const x = $('.es-x', modal); if (x) x.focus();
  }
  function openFor(key) { openModal(key); }

  function closeModal() {
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    document.documentElement.classList.remove('es-lock');
    if (lastFocus && lastFocus.focus) { try { lastFocus.focus(); } catch (e) {} }
  }

  function distHtml(r) {
    const labels = bucketLabels(r);
    if (!r.dist || !labels) return '';
    const counts = r.dist.counts || [];
    const total = r.dist.total || 1;
    const max = Math.max.apply(null, counts.concat([1]));
    const rows = labels.map((lb, i) => {
      const c = counts[i] || 0;
      const w = Math.max(c > 0 ? 2 : 0, Math.round((c / max) * 100));
      return `<div class="es-bar-row${c === 0 ? ' is-zero' : ''}">
        <span class="es-bar-lb">${esc(lb)}</span>
        <span class="es-bar-track"><span class="es-bar-fill" style="width:${w}%"></span></span>
        <span class="es-bar-n"><b>${num(c)}</b><small>${pct(c, total)}%</small></span>
      </div>`;
    }).join('');
    let failRow = '';
    if (r.dist.fail != null) {
      const f = r.dist.fail, w = Math.max(f > 0 ? 2 : 0, Math.round((f / max) * 100));
      failRow = `<div class="es-bar-row is-fail${f === 0 ? ' is-zero' : ''}">
        <span class="es-bar-lb">${esc(r.dist.failLabel || '과락')}</span>
        <span class="es-bar-track"><span class="es-bar-fill" style="width:${w}%"></span></span>
        <span class="es-bar-n"><b>${num(f)}</b><small>${pct(f, total)}%</small></span>
      </div>`;
    }
    const sum = (r.dist.counts || []).reduce((a, b) => a + b, 0) + (r.dist.fail || 0);
    return `<div class="es-dist">
      <div class="es-dist-head"><strong>득점 구간별 인원수</strong><span>${esc(r.name || '')} · 구간은 ${esc(r.bucketSet === 'g7' ? '95점 이상~50점 미만' : (r.bucketSet === 'asm8' ? '90점 이상~50점 미만' : '85점 이상~50점 미만'))}</span></div>
      <div class="es-bars" role="list" aria-label="득점 구간별 인원수 분포">${rows}${failRow}</div>
      <p class="es-dist-total">계 <b>${num(r.dist.total)}</b>명${r.dist.fail != null ? ` (구간 합계 ${num(sum)}명 = 득점자 ${num(sum - r.dist.fail)}명 + 과락 ${num(r.dist.fail)}명)` : ''}</p>
    </div>`;
  }

  function roundBlock(exam, rec, roundId) {
    const ro = roundOf(rec, roundId);
    if (!ro) return '<p class="es-empty">이 회차는 공식 통계가 아직 수록되지 않았습니다.</p>';
    const r = ro.r;
    const stats = [];
    if (r.target != null) stats.push(`<span class="es-stat">응시대상 <b>${num(r.target)}명</b></span>`);
    if (r.applied != null) stats.push(`<span class="es-stat">응시 <b>${num(r.applied)}명</b></span>`);
    if (r.pass != null) stats.push(`<span class="es-stat">합격 <b>${num(r.pass)}명</b>${r.applied ? ` <small>(${pct(r.pass, r.applied)}%)</small>` : ''}</span>`);
    stats.push(`<span class="es-stat is-cut">합격선 <b>${fmt2(r.cut)}점</b>${r.cutAlt != null ? ` <small>(${esc(r.cutAltLabel || '별도')} ${fmt2(r.cutAlt)})</small>` : ''}</span>`);
    let distPart = '';
    if (r.dist) distPart = distHtml(r);
    else if (exam.distStatus === 'not_collected' || exam.distStatus === 'not_public') {
      distPart = `<div class="es-notice">📌 득점 구간별 인원수 분포 — ${esc(exam.distStatusNote || '공식 미공개')}</div>`;
    } else {
      distPart = `<div class="es-notice">📌 이 회차의 득점 구간별 인원수 분포는 공식 통계에 수록되지 않았습니다(공식 미공개·미수록).</div>`;
    }
    return `<div class="es-round">
      <div class="es-stats">${stats.join('')}</div>
      <p class="es-basis">기준 · ${esc(r.basis || '')}</p>
      ${distPart}
    </div>`;
  }

  function renderModal() {
    const info = recFor(mState.key);
    if (!info) return;
    const { exam, examName, year, book, rec } = info;
    const t = $('#esTitle', modal), sub = $('#esSub', modal), body = $('#esBody', modal);
    if (t) t.textContent = `📊 ${year} ${examName} 회차 통계`;
    if (sub) sub.textContent = `${exam.track}${book ? ` · ${book}책형` : ''}`;

    const cards = [];
    cards.push(`<div class="es-kpi"><span>선발예정</span><strong>${num(rec.recruit)}<small>명</small></strong></div>`);
    cards.push(`<div class="es-kpi"><span>출원(접수)</span><strong>${num(rec.applied)}<small>명</small></strong></div>`);
    cards.push(`<div class="es-kpi"><span>경쟁률</span><strong>${rec.ratio != null ? fmt(rec.ratio) : '—'}<small> : 1</small></strong></div>`);
    if (rec.final != null) cards.push(`<div class="es-kpi"><span>최종합격</span><strong>${num(rec.final)}<small>명</small></strong></div>`);
    if (rec.takeRate != null) cards.push(`<div class="es-kpi"><span>응시율</span><strong>${fmt(rec.takeRate)}<small>%</small></strong></div>`);
    if (rec.annualRatio != null) cards.push(`<div class="es-kpi"><span>전체 평균 경쟁률</span><strong>${fmt(rec.annualRatio)}<small> : 1</small></strong></div>`);

    const ks = Object.keys(rec.rounds || {});
    let tabs = '';
    if (ks.length > 1) {
      tabs = `<div class="es-tabs" role="tablist" aria-label="시험 단계">` + ks.map(k => {
        const on = k === mState.rk;
        return `<button type="button" role="tab" aria-selected="${on}" class="es-tab${on ? ' is-on' : ''}" data-es-round="${esc(k)}">${esc(rec.rounds[k].name || k)}</button>`;
      }).join('') + `</div>`;
    }
    const rk = (rec.rounds && rec.rounds[mState.rk]) ? mState.rk : (ks[0] || null);

    let extra = '';
    if (rec.ratioNote) extra += `<p class="es-fine">※ 경쟁률: ${esc(rec.ratioNote)}</p>`;
    if (exam.national && exam.national.byYear && rec === undefined) { /* noop */ }
    if (exam.national && exam.national.byYear && mState.key.indexOf('지방직') === 0) {
      const ny = exam.national.byYear[year];
      if (ny) extra += `<div class="es-notice">🏛️ 전국 지방직 7급 공채 합계(${esc(year)}): 선발 ${num(ny.recruit)}명 · 접수 ${num(ny.applied)}명 · 경쟁률 ${ny.ratio != null ? fmt(ny.ratio) : '—'}:1 — ${esc(exam.national.note)}</div>`;
    }

    const sources = (rec.src || []).map(s => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.label)}</a></li>`).join('');

    body.innerHTML = `
      <div class="es-kpis">${cards.join('')}</div>
      ${tabs}
      ${roundBlock(exam, rec, rk)}
      ${extra}
      <div class="es-meta">
        <p class="es-fine">${esc(exam.scoreNote || '')}</p>
        <p class="es-fine">※ 과목별 개별 점수 분포는 시행기관이 공개하지 않아(공식 미공개) 시험 총점(평균) 구간별 인원수만 수록했습니다.</p>
        <div class="es-src"><strong>출처 · 근거</strong><ul>${sources}</ul></div>
      </div>`;
  }

  /* ---------- 회차 선택 카드에 1줄 통계 칩 ---------- */
  function enhanceSetup(el) {
    if (!el) return;
    const grid = el.querySelector('#cbtSessionGrid');
    if (!grid) return;
    grid.querySelectorAll('.cbt-session-btn[data-skey]').forEach(btn => {
      if (btn.querySelector('.es-chip')) return;
      const key = btn.getAttribute('data-skey');
      const info = recFor(key);
      if (!info) return;
      const ro = roundOf(info.rec, defaultRoundKey(info.exam, info.rec));
      const cut = ro && ro.r && ro.r.cut != null ? fmt2(ro.r.cut).replace(/\.00$/, '') : '—';
      const hasDist = !!(ro && ro.r && ro.r.dist);
      const chip = document.createElement('span');
      chip.className = 'es-chip';
      chip.setAttribute('role', 'button');
      chip.setAttribute('tabindex', '0');
      chip.setAttribute('data-es-key', key);
      chip.setAttribute('aria-label', `${info.year} ${info.examName} 회차 통계 보기 — 선발 ${info.rec.recruit}명, 합격선 ${cut}점`);
      chip.innerHTML = `📊 모집 ${num(info.rec.recruit)} · 합격선 ${cut}${hasDist ? ' · 분포' : ''}`;
      btn.appendChild(chip);
    });
  }

  // 칩 클릭(캡처 단계) — 회차 선택 이벤트로 번지지 않게 막고 모달을 연다
  document.addEventListener('click', e => {
    const chip = e.target.closest && e.target.closest('.es-chip');
    if (chip) { e.preventDefault(); e.stopPropagation(); openModal(chip.getAttribute('data-es-key')); return; }
    const openBtn = e.target.closest && e.target.closest('[data-es-open]');
    if (openBtn) { e.preventDefault(); e.stopPropagation(); openFor(openBtn.getAttribute('data-es-open')); }
  }, true);
  document.addEventListener('keydown', e => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const chip = e.target.closest && e.target.closest('.es-chip');
    if (chip) { e.preventDefault(); e.stopPropagation(); openModal(chip.getAttribute('data-es-key')); }
  }, true);

  /* ---------- 채점 결과: 내 점수 실력 검증 ---------- */
  function miniDistHtml(labels, counts, myIdx, total) {
    const max = Math.max.apply(null, counts.concat([1]));
    return `<div class="es-mini" role="img" aria-label="득점 구간별 인원수 분포에서 내 구간 강조">` + labels.map((lb, i) => {
      const c = counts[i] || 0;
      const h = Math.max(c > 0 ? 4 : 0, Math.round((c / max) * 100));
      const mine = i === myIdx;
      return `<div class="es-mini-col${mine ? ' is-mine' : ''}" title="${esc(lb)}: ${num(c)}명">
        <span class="es-mini-n">${mine ? num(c) : ''}</span>
        <span class="es-mini-bar" style="height:${h}%"></span>
        <span class="es-mini-lb">${esc(lb.replace('~', '-'))}</span>
      </div>`;
    }).join('') + `</div>`;
  }

  function renderResult(box, info) {
    if (!box) return;
    const res = info && info.mode === 'session' ? recFor(info.sessionKey) : null;
    if (!res) { box.hidden = true; box.innerHTML = ''; return; }
    const { exam, examName, year, rec } = res;
    const subjName = SUBJECT_NAME[info.subject] || info.subject || '과목';
    const score = Number(info.score || 0);
    const rk = defaultRoundKey(exam, rec);
    const ro = roundOf(rec, rk);
    const r = ro && ro.r;
    if (!r || r.cut == null) { box.hidden = true; box.innerHTML = ''; return; }
    const diff = Math.round((score - r.cut) * 100) / 100;
    const ok = diff >= 0;
    const labels = bucketLabels(r);
    let myIdx = -1, bucketLb = null, bucketN = null, cumN = null, cumPct = null, distTotal = null;
    if (r.dist && labels) {
      myIdx = bucketIndex(score, labels);
      bucketLb = labels[myIdx];
      bucketN = (r.dist.counts || [])[myIdx] || 0;
      cumN = cumThrough(r.dist.counts || [], myIdx);
      distTotal = r.dist.total || 1;
      cumPct = Math.round((cumN / distTotal) * 1000) / 10;
    }
    const otherKey = (rec.rounds && rk !== 'r1' && rec.rounds.r1) ? 'r1' : null;
    const other = otherKey ? rec.rounds[otherKey] : null;

    const facts = [];
    if (r.dist && labels) {
      facts.push(`<span class="es-fact">내 구간 <b>${esc(bucketLb)}</b> · <b>${num(bucketN)}명</b></span>`);
      facts.push(`<span class="es-fact">내 구간까지 누적 <b>${num(cumN)}명</b> (상위 약 <b>${cumPct}%</b>)</span>`);
      facts.push(`<span class="es-fact">분포 모집단 <b>${num(distTotal)}명</b></span>`);
    }
    if (r.pass != null) facts.push(`<span class="es-fact">공식 합격 <b>${num(r.pass)}명</b>${r.applied ? ` · 합격률 ${pct(r.pass, r.applied)}%` : ''}</span>`);

    let cutName;
    if (ro.id === 'r1') cutName = '1차 합격선 (' + (r.name || '1차') + ')';
    else if (examName === '국가직 7급') cutName = '2차 합격선 (4과목 평균)';
    else if (examName === '국회 8급') cutName = (r.name && r.name.indexOf('병합') >= 0) ? '필기 합격선 (1·2차 병합)' : '2차 합격선 (4과목 평균)';
    else if (examName === '국가직 9급') cutName = '필기 합격선 (5과목 평균)';
    else cutName = '필기 합격선 (서울시)';

    box.hidden = false;
    box.innerHTML = `<section class="es-result" aria-labelledby="esResTitle">
      <div class="es-res-head">
        <h3 id="esResTitle">📊 내 점수 실력 검증</h3>
        <span class="es-res-sub">${esc(year)} ${esc(examName)} · ${esc(exam.track)}</span>
      </div>
      <div class="es-res-grid">
        <div class="es-res-card">
          <span>내 점수 · ${esc(subjName)} 1과목 100점 환산</span>
          <strong>${fmt(score)}<small>점</small></strong>
          <em>${num(info.correctN)} / ${num(info.n)} 정답</em>
        </div>
        <div class="es-res-card ${ok ? 'is-up' : 'is-down'}">
          <span>${esc(cutName)}</span>
          <strong>${fmt2(r.cut)}<small>점</small></strong>
          <em>${ok ? '합격선 +' : '합격선 −'}${fmt2(Math.abs(diff))}점 ${ok ? '✅ 합격선 이상' : '⚠️ 합격선 미만'}</em>
        </div>
      </div>
      ${r.cutAlt != null ? `<p class="es-fine">${esc(r.cutAltLabel || '별도')} 합격선 ${fmt2(r.cutAlt)}점${other ? ` · ${esc(other.name)} 합격선 ${fmt2(other.cut)}점${other.cutAlt != null ? `(${fmt2(other.cutAlt)})` : ''} — ${esc(other.name)}은 1과목 점수와 직접 비교 대상이 아니어 참고용` : ''}</p>` : (other ? `<p class="es-fine">참고 · ${esc(other.name)} 합격선 ${fmt2(other.cut)}점 — 다른 시험 단계라 1과목 점수와 직접 비교 대상이 아닙니다</p>` : '')}
      ${(r.dist && labels) ? `<div class="es-mini-wrap"><div class="es-mini-head"><strong>이 회차 득점 구간별 인원</strong><span>내 구간(▼) 강조 · ${esc(r.basis || '')}</span></div>
        ${miniDistHtml(labels, r.dist.counts || [], myIdx, distTotal)}
        <p class="es-mini-foot">구간 <b>${esc(bucketLb)}</b>에 실제 <b>${num(bucketN)}명</b> · 이 구간까지 누적 <b>${num(cumN)}명</b>(상위 약 ${cumPct}%)${r.dist.fail != null ? ` · 과락 ${num(r.dist.fail)}명` : ''}</p></div>`
        : `<div class="es-notice">📌 득점 구간별 인원수 분포 — ${esc(exam.distStatusNote || '이 회차는 공식 구간별 분포가 없습니다(공식 미공개·미수록).')}</div>`}
      <div class="es-facts">${facts.join('')}</div>
      <p class="es-warn">⚠️ 내 점수는 <b>${esc(subjName)} 1과목</b>을 100점으로 환산한 점수이고, 합격선·구간 분포는 <b>${esc(r.basis || '')}</b> 기준입니다. 두 점수는 같은 척도가 아니므로 합격 가능성을 단정하지 말고 <b>참고 지표</b>로만 보세요. 과목별 개별 점수 분포는 시행기관이 공개하지 않아(공식 미공개) 총점(평균) 구간 분포로 비교합니다.</p>
      <div class="es-res-actions">
        <button type="button" class="es-btn" data-es-open="${esc(info.sessionKey)}">📊 ${esc(year)} ${esc(examName)} 회차 전체 통계 보기 →</button>
      </div>
      <div class="es-src"><strong>출처 · 근거</strong><ul>${(rec.src || []).map(s => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.label)}</a></li>`).join('')}</ul></div>
    </section>`;
  }

  window.Gosi7ExamStats = {
    enhanceSetup,
    renderResult,
    openModal,
    closeModal,
    lookup: recFor,
    _bucketIndex: bucketIndex,
    _bucketRange: bucketRange
  };
})();
