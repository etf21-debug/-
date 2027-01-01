/* =====================================================================
   금융자격증4종 합격 캠퍼스 — wangpro.kr/kofia/ app.js (2026-12-26)
   · 4종 자격시험 탭 · D-DAY 목표 · 무료 암기노트 400선(과목당 100선 · 요약집 쪽수 표기 · 100% 자체 작성)
   · 과목별 정답률·약점 진단 · 2027 예측 보드(가상 포인트 1,000 P)
   · 유료 구독 수강 코드(KF-XXXX-XXXX) 잠금 · 관리자 모드(공용 PIN 해시)
   · 저장: 브라우저 localStorage 전용 · 외부 전송 0
   ===================================================================== */
(function () {
  'use strict';

  /* ---------- 공통 유틸 ---------- */
  function $(id) { return document.getElementById(id); }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  function kstToday() {
    var d = new Date(Date.now() + 9 * 3600 * 1000);
    return d.getUTCFullYear() + '-' + pad2(d.getUTCMonth() + 1) + '-' + pad2(d.getUTCDate());
  }
  function addDaysYmd(ymd, n) {
    var p = String(ymd || '').split('-');
    if (p.length !== 3 || isNaN(+p[0])) return '';
    var d = new Date(Date.UTC(+p[0], (+p[1]) - 1, +p[2]) + n * 86400000);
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
  var toastTimer = null;
  function toast(msg, ms) {
    var t = $('kofiaToast');
    if (!t) return;
    t.textContent = msg; t.hidden = false;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.hidden = true; }, ms || 2600);
  }
  function fallbackCopy(text, done) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', '');
      ta.style.position = 'fixed'; ta.style.top = '-1000px'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      var ok = document.execCommand('copy');
      document.body.removeChild(ta); done(!!ok);
    } catch (e) { done(false); }
  }
  function copyText(text, done) {
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        navigator.clipboard.writeText(text).then(function () { done(true); }, function () { fallbackCopy(text, done); });
        return;
      }
    } catch (e) {}
    fallbackCopy(text, done);
  }

  /* ---------- 과목 정의 ---------- */
  var SUBJ = {
    fund: { name: '펀드', icon: '💰' },
    sec: { name: '증권', icon: '📈' },
    der: { name: '파생', icon: '⚡' },
    cim: { name: '투운사', icon: '🏆' }
  };
  var SUBJ_KEYS = ['fund', 'sec', 'der', 'cim'];

  /* ---------- 4대 자격증 독립 학습 모드 메타 (2026-12-26) ---------- */
  var CERT = {
    fund: {
      key: 'fund', full: '펀드', icon: '💰',
      h1: '펀드 <span>합격 캠퍼스</span>',
      sub: '펀드투자권유대행인 · 펀드투자권유자문인력',
      lead: '펀드투자권유대행인·펀드투자권유자문인력 <b>2종 시험</b>을 한 곳에서. <span class="gold">2025 PQI 공식 통계</span>(응시 15,447명 · 합격률 34.7%)와 시험 구조, <b>펀드 금융용어 250용어 터치 카드</b>, <b>100% 자체 제작 무료 암기노트 100선(쪽수 표기)</b>, <b>2027 출제동형 적중 예상 100선</b>까지 무료로 집중 학습하세요.',
      expLabel: '펀드 응시', expVal: '15,447명', expSub: '2025 PQI 합산',
      rateVal: '34.7%', rateSub: '취득 ÷ 응시 (계산)',
      freeSub: '빈칸 2~3개 · 펀드 단독',
      paid: '📘 합격 펀드 요약집 + 단원문제 · 📝 실전모의고사 15회',
      priceLine: '합격요약집 PDF 19,000원 · 실전모의고사 PDF 29,000원 · 단과 시즌권 49,000원 · 3종 통합 시즌권 99,000원'
    },
    sec: {
      key: 'sec', full: '증권', icon: '📈',
      h1: '증권 <span>합격 캠퍼스</span>',
      sub: '증권투자권유대행인 · 증권투자권유자문인력',
      lead: '증권투자권유대행인·증권투자권유자문인력 <b>2종 시험</b>을 한 곳에서. <span class="gold">2025 PQI 공식 통계</span>(응시 7,845명 · 합격률 38.0%)와 시험 구조, <b>증권 금융용어 250용어 터치 카드</b>, <b>100% 자체 제작 무료 암기노트 100선(쪽수 표기)</b>, <b>2027 출제동형 적중 예상 100선</b>까지 무료로 집중 학습하세요.',
      expLabel: '증권 응시', expVal: '7,845명', expSub: '2025 PQI 합산',
      rateVal: '38.0%', rateSub: '취득 ÷ 응시 (계산)',
      freeSub: '빈칸 2~3개 · 증권 단독',
      paid: '📘 합격 증권 요약집 + 단원문제 · 📝 실전모의고사 15회',
      priceLine: '합격요약집 PDF 19,000원 · 실전모의고사 PDF 29,000원 · 단과 시즌권 49,000원 · 3종 통합 시즌권 99,000원'
    },
    der: {
      key: 'der', full: '파생', icon: '⚡',
      h1: '파생 <span>합격 캠퍼스</span>',
      sub: '파생상품투자권유자문인력 · 100문항 · 120분 · 70점 합격',
      lead: '파생상품투자권유자문인력 시험을 한 곳에서. <span class="gold">2025 PQI 공식 통계</span>(응시 9,725명 · 합격률 33.7%)와 시험 구조, <b>파생 금융용어 250용어 터치 카드</b>, <b>100% 자체 제작 무료 암기노트 100선(쪽수 표기)</b>, <b>2027 출제동형 적중 예상 100선</b>까지 무료로 집중 학습하세요.',
      expLabel: '파생 응시', expVal: '9,725명', expSub: '2025 PQI 합산',
      rateVal: '33.7%', rateSub: '취득 ÷ 응시 (계산)',
      freeSub: '빈칸 2~3개 · 파생 단독',
      paid: '📘 합격 파생 요약집 + 단원문제 · 📝 실전모의고사 15회',
      priceLine: '합격요약집 PDF 19,000원 · 실전모의고사 PDF 29,000원 · 단과 시즌권 49,000원 · 3종 통합 시즌권 99,000원'
    },
    cim: {
      key: 'cim', full: '투자자산운용사', icon: '🏆',
      h1: '투자자산운용사 <span>합격 캠퍼스</span>',
      sub: '투자자산운용사 · 100문항 · 120분 · 70점 합격',
      lead: '투자자산운용사 시험을 한 곳에서. <span class="gold">2025 PQI 공식 통계</span>(응시 32,297명 · 합격률 36.4%)와 시험 구조, <b>투자자산운용사 금융용어 250용어 터치 카드</b>, <b>100% 자체 제작 무료 암기노트 100선(쪽수 표기)</b>, <b>2027 출제동형 적중 예상 100선</b>까지 무료로 집중 학습하세요.',
      expLabel: '투자자산운용사 응시', expVal: '32,297명', expSub: '2025 PQI 합산',
      rateVal: '36.4%', rateSub: '취득 ÷ 응시 (계산)',
      freeSub: '빈칸 2~3개 · 투자자산운용사 단독',
      paid: '📘 합격 투자자산운용사 요약집 + 단원문제 · 📝 실전모의고사 20회',
      priceLine: '합격요약집 PDF 29,000원 · 실전모의고사 PDF 39,000원 · 단과 시즌권 79,000원'
    }
  };
  var CERT_KEYS = ['fund', 'sec', 'der', 'cim'];
  var CERT_KEY = 'kofia.cert.v1';
  var certMode = null;   /* null = 전체 4대 자격증 보기 | 'fund'|'sec'|'der'|'cim' = 독립 학습 모드 */
  var examSelectByKey = null;
  var CERT_DEFAULTS = null;

  /* ---------- 🏠 첫 화면 3대 강점 카드 · 소형 배너 타일 메타 (2026-12-26 초단순 개편 · 빨간 펜 지시) ----------
     · 용어 타일 부제 = 선택 자격증명 (전체면 '전체')
     · 요약집 카드 부제 = 완결판 182쪽 / 투운사 3권 312쪽 / 증권 196쪽 / 파생 198쪽
     · 모의고사 카드 부제 = 전체 6,500문항 · 4종 전원 완결 / 펀드·증권·파생 15회 · 1,500문항 완결 / 투운사 20회 · 2,000문항 완결 --- */
  var HOME_META = {
    all: {
      terms: '전체', book: '전체 4종 888쪽', mock: '6,500문항 · 4종 완결 · ★★★★★',
      blank: '과목당 100선 · 쪽수 표기', predict: '무료 100 · 유료 300', exam: '4종 응시·합격률 통계'
    },
    fund: {
      terms: '펀드', book: '완결판 182쪽', mock: '15회 · 1,500문항 완결 ★★★★★',
      blank: '100선 · 쪽수 표기', predict: '무료 100 · 유료 300', exam: '펀드 시험 구조·D-DAY'
    },
    cim: {
      terms: '투운사', book: '3권 312쪽', mock: '20회 · 2,000문항 완결 ★★★★★',
      blank: '100선 · 쪽수 표기', predict: '무료 100 · 유료 300', exam: '투운사 시험 구조·D-DAY'
    },
    sec: {
      terms: '증권', book: '196쪽 · 80코드', mock: '15회 · 1,500문항 완결 ★★★★★',
      blank: '100선 · 쪽수 표기', predict: '무료 100 · 유료 300', exam: '증권 시험 구조·D-DAY'
    },
    der: {
      terms: '파생', book: '198쪽 · SVG 19종', mock: '15회 · 1,500문항 완결 ★★★★★',
      blank: '100선 · 쪽수 표기', predict: '무료 100 · 유료 300', exam: '파생 시험 구조·D-DAY'
    }
  };

  /* 합격 요약집 출간 현황 — 실제 보유 권수·쪽수만 정직 표기 (유료 PDF · 무료 직접 다운로드 없음) */
  var BOOK_INFO = {
    fund: {
      key: 'fund', full: '펀드', icon: '💰',
      name: '합격 펀드투자권유대행인 요약집 — 완결판',
      status: 'out', statusTxt: '출간', sub: '완결판 182쪽 출간',
      lead: '완결판 <b>182쪽</b> 출간 — 단원문제 포함 회독용 합격 요약집',
      rows: [
        ['분량', 'A4 182쪽 완결판'],
        ['코드', '88코드 · [F-01] ~ [F-88]'],
        ['구성', '단원 200 + 모의 3회 300 = 500문항'],
        ['부록', '필수용어 174개']
      ],
      note: '「합격 시리즈」 합격 요약집(단원문제 포함) · 공개 법령·공개 출제범위 기반 100% 자체 제작'
    },
    cim: {
      key: 'cim', full: '투자자산운용사', icon: '🏆',
      name: '합격 투자자산운용사 요약집 — 3과목 분책 세트',
      status: 'out', statusTxt: '출간', sub: '3과목 분책 세트 3권 총 312쪽 출간',
      lead: '3과목 분책 세트 <b>3권 · 총 312쪽</b> 출간',
      rows: [
        ['제1권', '금융상품·세제·부동산 · 104쪽'],
        ['제2권', '대안·분석·리스크 · 105쪽'],
        ['제3권', '주식·채권·파생·윤리·법규 · 103쪽'],
        ['합계', '3권 312쪽']
      ],
      note: '「합격 시리즈」 합격 투자자산운용사 요약집 · 공개 법령·공개 출제범위 기반 100% 자체 제작'
    },
    sec: {
      key: 'sec', full: '증권', icon: '📈',
      name: '합격 증권투자권유대행인 요약집 — 암기코드 100선',
      status: 'out', statusTxt: '출간', sub: '합격요약집 196쪽 · 80코드 · 암기코드 100선',
      lead: '합격 증권투자권유대행인 요약집 <b>196쪽 · 80코드 · 암기코드 100선</b> 출간',
      rows: [
        ['분량', 'A4 196쪽'],
        ['코드', '80코드 · [S-01] ~ [S-80]'],
        ['부록', '암기코드 100선(빈칸) + 쪽수 색인'],
        ['연결', '무료 암기노트 100선 → 요약 [S-XX] p.YY']
      ],
      note: '「합격 시리즈」 합격 증권투자권유대행인 요약집(암기코드 100선 포함) · 공개 법령·공개 출제범위 기반 100% 자체 제작'
    },
    der: {
      key: 'der', full: '파생', icon: '⚡',
      name: '합격 파생상품투자권유자문인력 요약집 — SVG 손익도 19종 · 암기코드 100선',
      status: 'out', statusTxt: '출간', sub: '198쪽 · 79코드 · SVG 손익도 19종 · 암기코드 100선',
      lead: '합격 파생상품투자권유자문인력 요약집 <b>198쪽 · 79코드 · SVG 손익도 19종 · 암기코드 100선</b> 출간',
      rows: [
        ['분량', 'A4 198쪽'],
        ['코드', '79코드 · [D-01] ~ [D-79]'],
        ['부록', 'SVG 손익도 19종 + 암기코드 100선'],
        ['연결', '무료 암기노트 100선 → 요약 [D-XX] p.YY']
      ],
      note: '「합격 시리즈」 합격 파생상품투자권유자문인력 요약집(SVG 손익도 19종 · 암기코드 100선 포함) · 공개 법령·공개 출제범위 기반 100% 자체 제작'
    }
  };

  /* 모의고사 문제집 안내 스트립 — 무료 체험 빈칸 패널 상단 (자격증별 정직 표기) */
  var MOCK_STRIP = {
    all: '합격 실전모의고사 <b>4종 13권 전원 완결 · 총 65회 6,500문항</b> — 투자자산운용사 <b>제1~4권 완결 20회 2,000문항</b> · 펀드·증권·파생 <b>제1~3권 완결 각 15회 1,500문항</b> · 2027 대비 최신 법령 반영 · 난이도 하·중·상 · 빈출 ★☆☆☆☆~★★★★★ · 지금은 무료 암기노트 <b>400선</b>',
    fund: '합격 펀드 실전모의고사 — <b>제1~3권 완결 15회 1,500문항</b> (3권 365쪽 · 유료 PDF) · 2027 대비 최신 법령 반영 · 지금은 무료 암기노트 <b>100선</b>',
    cim: '합격 투자자산운용사 실전모의고사 — <b>제1~4권 완결 20회 2,000문항</b> (4권 268쪽 · 유료 PDF) · 2027 대비 최신 법령 반영 · 지금은 무료 암기노트 <b>100선</b>',
    sec: '합격 증권 실전모의고사 — <b>제1~3권 완결 15회 1,500문항</b> (3권 360쪽 · 유료 PDF) · 2027 대비 최신 법령 반영 · 지금은 무료 암기노트 <b>100선</b>',
    der: '합격 파생 실전모의고사 — <b>제1~3권 완결 15회 1,500문항</b> (3권 382쪽 · SVG 손익 개형 18문항 · 유료 PDF) · 2027 대비 최신 법령 반영 · 지금은 무료 암기노트 <b>100선</b>'
  };

  /* 합격 실전모의고사 문제집 구성 — 전용 모달(#mockOv · 2026-12-31) · 실제 출간 권수·회차·쪽수만 정직 표기 */
  var MOCK_INFO = {
    fund: {
      key: 'fund', full: '펀드', icon: '💰',
      name: '합격 펀드투자권유대행인 실전모의고사 — 제1~3권',
      statusTxt: '완결', sub: '3권 15회 · 1,500문항 · 365쪽',
      lead: '제1~3권 완결 · <b>15회 1,500문항</b> · 3권 365쪽 (유료 PDF)',
      rows: [
        ['제1권', '제1~5회 · 500문항'],
        ['제2권', '제6~10회 · 500문항'],
        ['제3권', '제11~15회 · 500문항'],
        ['합계', '3권 15회 · 1,500문항 · 365쪽'],
        ['회차 구성', '문제편 → OMR → 정답표 → 자가채점 → 전 문항 상세 해설'],
        ['해설 연결', '해설마다 요약집 위치 배지 [F-XX] p.YY']
      ],
      note: '「합격 시리즈」 합격 펀드투자권유대행인 실전모의고사 · 2027 대비 최신 법령 반영 · 난이도 하·중·상 · 빈출 ★☆☆☆☆~★★★★★ · 100% 자체 제작'
    },
    cim: {
      key: 'cim', full: '투자자산운용사', icon: '🏆',
      name: '합격 투자자산운용사 실전모의고사 — 제1~4권',
      statusTxt: '완결', sub: '4권 20회 · 2,000문항 · 268쪽',
      lead: '제1~4권 완결 · <b>20회 2,000문항</b> · 4권 268쪽 (유료 PDF)',
      rows: [
        ['제1권', '제1~5회 · 500문항'],
        ['제2권', '제6~10회 · 500문항'],
        ['제3권', '제11~15회 · 500문항'],
        ['제4권', '제16~20회 · 500문항'],
        ['합계', '4권 20회 · 2,000문항 · 268쪽'],
        ['회차 구성', '문제편 → OMR → 정답표 → 자가채점 → 전 문항 상세 해설'],
        ['해설 연결', '해설마다 요약집 위치 배지 [C-XX] p.YY']
      ],
      note: '「합격 시리즈」 합격 투자자산운용사 실전모의고사 · 2027 대비 최신 법령 반영 · 난이도 하·중·상 · 빈출 ★☆☆☆☆~★★★★★ · 100% 자체 제작'
    },
    sec: {
      key: 'sec', full: '증권', icon: '📈',
      name: '합격 증권투자권유대행인 실전모의고사 — 제1~3권',
      statusTxt: '완결', sub: '3권 15회 · 1,500문항 · 360쪽',
      lead: '제1~3권 완결 · <b>15회 1,500문항</b> · 3권 360쪽 (유료 PDF)',
      rows: [
        ['제1권', '제1~5회 · 500문항'],
        ['제2권', '제6~10회 · 500문항'],
        ['제3권', '제11~15회 · 500문항'],
        ['합계', '3권 15회 · 1,500문항 · 360쪽'],
        ['회차 구성', '문제편 → OMR → 정답표 → 자가채점 → 전 문항 상세 해설'],
        ['해설 연결', '해설마다 요약집 위치 배지 [S-XX] p.YY']
      ],
      note: '「합격 시리즈」 합격 증권투자권유대행인 실전모의고사 · 2027 대비 최신 법령 반영 · 난이도 하·중·상 · 빈출 ★☆☆☆☆~★★★★★ · 100% 자체 제작'
    },
    der: {
      key: 'der', full: '파생', icon: '⚡',
      name: '합격 파생상품투자권유자문인력 실전모의고사 — 제1~3권',
      statusTxt: '완결', sub: '3권 15회 · 1,500문항 · 382쪽',
      lead: '제1~3권 완결 · <b>15회 1,500문항</b> · 3권 382쪽 · SVG 손익 개형 18문항 (유료 PDF)',
      rows: [
        ['제1권', '제1~5회 · 500문항'],
        ['제2권', '제6~10회 · 500문항'],
        ['제3권', '제11~15회 · 500문항'],
        ['합계', '3권 15회 · 1,500문항 · 382쪽'],
        ['부록', 'SVG 손익 개형 18문항'],
        ['회차 구성', '문제편 → OMR → 정답표 → 자가채점 → 전 문항 상세 해설'],
        ['해설 연결', '해설마다 요약집 위치 배지 [D-XX] p.YY']
      ],
      note: '「합격 시리즈」 합격 파생상품투자권유자문인력 실전모의고사 · 2027 대비 최신 법령 반영 · 난이도 하·중·상 · 빈출 ★☆☆☆☆~★★★★★ · 100% 자체 제작'
    }
  };

  /* 📑 실전모의고사 회차별 클릭 목차 (2026-12-31 · 사용자 지시 "합격 모의고사 목차가 없어요. 클릭하고 시험풀게 해요")
     · ⭐ 제1회 = '제1회 무료 체험' 확장판 CBT(4지선다 100문항) — 자격증별 data/free_cbt_r1_{cert}.json · freecbt.js
       (문항·해설마다 기본서 코드/쪽수 배지 + 해당 페이지 열기 모달 · 사용자 승인 #88458 로 제1회만 공개)
     · 제2회~ 유료 PDF 수록 회차는 원문을 앱에 넣지 않고(유료 PDF 원문 노출 금지) 🔒 + 누르면 수강 코드 입력·유료 안내로 이동.
     · 회차당 100문항 · 권당 5회 — 펀드·증권·파생 3권 15회(1,500문항) / 투운사 4권 20회(2,000문항) */
  var MOCK_ROUNDS = {
    fund: { total: 15, perVol: 5, qPerRound: 100 },
    cim:  { total: 20, perVol: 5, qPerRound: 100 },
    sec:  { total: 15, perVol: 5, qPerRound: 100 },
    der:  { total: 15, perVol: 5, qPerRound: 100 }
  };

  /* =====================================================================
     ① 무료 암기노트 400선 — data/blank-400.json 을 lazy-fetch 후 메모리 캐시(BLANKS)
        💰 펀드 100 · 📈 증권 100 · ⚡ 파생 100 · 🏆 투운사 100 = 400문항 (100% 자체 작성)
        · 펀드 → 완결판 182쪽 [F-XX] p.YY 대조 · 투운사 → 요약집 제1·2·3권(312쪽) 대조
        · 증권 → 완성된 합격요약집 196쪽 · 80코드 [S-XX] p.YY 대조
        · 파생 → 완성된 합격요약집 198쪽 · 79코드 [D-XX] p.YY 대조(SVG 손익도 19종 · 암기코드 100선)
        · 난이도(하·중·상) · 빈출 5단계 별점(★☆☆☆☆~★★★★★) 기본 탑재 · 임의 % 확률 표기 0건
        · 외부 전송 0 · 같은 출처(data/)만 fetch
     ===================================================================== */
  var BLANK_URL = 'data/blank-400.json?v=20261231b';
  var BLANKS = [];

  /* 문항 파싱: [[정답|대체답]] → parts */
  function parseQ(q) {
    var out = [], re = /\[\[([^\]]+)\]\]/g, last = 0, m;
    while ((m = re.exec(q))) {
      if (m.index > last) out.push({ t: 'text', v: q.slice(last, m.index) });
      out.push({ t: 'blank', answers: m[1].split('|') });
      last = re.lastIndex;
    }
    if (last < q.length) out.push({ t: 'text', v: q.slice(last) });
    return out;
  }
  /* =====================================================================
     ⭐ 빈출 5단계 별점(★☆☆☆☆ ~ ★★★★★) — 2026-12-26 사용자 지시
        "모의고사 문항 난이도 상,중,하 빈출빈도 ☆☆☆☆☆"
        기존 빈출 3단계(★·★★·★★★)와 난이도(하·중·상)를 5단계 별점으로 세분화:
          · 기존 ★★★(최빈출) → ★★★★★(5)
          · 기존 ★★(빈출)   → 난이도 상(고난도) 또는 핵심 단원 대표 문항 ★★★★☆(4) / 그 외 ★★★☆☆(3)
          · 기존 ★(심화)     → 난이도 중·상 ★★☆☆☆(2) / 난이도 하(기본 확인) ★☆☆☆☆(1)
        무료 암기노트 400선은 data/blank-400.json 의 star(1~5) 를 그대로 사용(자격증별 1~5점 자연 분포).
        ※ 자체 문항 구조·과목 비중 기반 학습 참고 지표이며 협회 공식 출제확률이 아님 · % 표기 0
     ===================================================================== */
  var FREQ5_CORE = { dr04: 1, dr10: 1, cm04: 1 };   /* ★★(빈출) 중 핵심 단원 대표 문항 → ★★★★☆ */
  var FREQ5_TXT = { 1: '기본 확인', 2: '기본', 3: '빈출', 4: '핵심', 5: '최빈출' };
  function freq5Of(b) {
    if (b && b.star) return b.star;
    if (b.freq === 3) return 5;
    if (b.freq === 2) return (b.diff === '상' || FREQ5_CORE[b.id]) ? 4 : 3;
    return b.diff === '하' ? 1 : 2;
  }
  function stars5(n) {
    var s = '';
    for (var i = 1; i <= 5; i++) s += i <= n ? '★' : '☆';
    return s;
  }

  var BLANK_BY_ID = {};
  var blankReady = false, blankLoading = null, blankError = false;

  function processBlanks(data) {
    var list = Array.isArray(data) ? data : (data && Array.isArray(data.items) ? data.items : []);
    if (!list.length) throw new Error('empty blank data');
    var out = [], byId = {};
    for (var i = 0; i < list.length; i++) {
      var raw = list[i] || {};
      if (!raw.id || !raw.q) continue;
      var b = {
        id: String(raw.id), s: String(raw.s || 'fund'), area: String(raw.area || ''),
        diff: (raw.diff === '상' || raw.diff === '중' || raw.diff === '하') ? raw.diff : '중',
        star: (raw.star >= 1 && raw.star <= 5) ? Math.round(raw.star) : 3,
        q: String(raw.q), hint: String(raw.hint || ''), ex: String(raw.ex || ''),
        code: String(raw.code || ''), vol: raw.vol || null,
        page: (typeof raw.page === 'number' && raw.page > 0) ? raw.page : null,
        status: (raw.status === 'ready' && raw.page) ? 'ready' : 'prep',
        no: out.length + 1
      };
      b.ref = b.code;
      b.parts = parseQ(b.q);
      b.nBlank = b.parts.filter(function (p) { return p.t === 'blank'; }).length;
      b.f5 = b.star;
      b.freq = b.star;
      out.push(b); byId[b.id] = b;
    }
    BLANKS = out; BLANK_BY_ID = byId;
    blankReady = true; blankError = false;
    if (typeof window !== 'undefined') { window.__KOFIA_BLANK_TOTAL = BLANKS.length; window.__KOFIA_BLANKS = BLANKS; }
    if (typeof bs !== 'undefined' && bs) {
      if (!Array.isArray(bs.order) || bs.order.length !== BLANKS.length) bs.order = null;
    }
    return BLANKS;
  }

  function loadBlanks() {
    if (blankReady) return Promise.resolve(BLANKS);
    if (blankLoading) return blankLoading;
    blankError = false;
    blankLoading = fetch(BLANK_URL, { credentials: 'same-origin' }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    }).then(function (data) {
      return processBlanks(data);
    }).catch(function (err) {
      blankLoading = null; blankError = true;
      throw err;
    });
    return blankLoading;
  }

  /* =====================================================================
     ①-2 📖 금융용어 사전 · 터치 카드 (1,000용어) — 100% 자체 작성 데이터
          💰 펀드 250 · 📈 증권 250 · ⚡ 파생 250 · 🏆 투운사 250 = 1,000용어
          data/terms-1000.json 을 lazy-fetch 후 메모리 캐시(TERMS) · 외부 전송 0
          공개 법령·일반 금융이론·수학 공식 기반 · 교재 문장 복제 0건
     ===================================================================== */
  var TERMS_URL = 'data/terms-1000.json';
  var TERMS = [];
  var TERM_BY_ID = {};
  var TREF_PREFIX = { fund: 'F', sec: 'S', deriv: 'D', cim: 'C' };
  var termsReady = false;
  var termsLoading = null;
  var termsError = false;

  function processTerms(list) {
    var out = [], byId = {}, cnt = { fund: 0, sec: 0, der: 0, cim: 0 };
    for (var i = 0; i < list.length; i++) {
      var raw = list[i] || {};
      var subj = (raw.subj === 'sec' || raw.subj === 'deriv' || raw.subj === 'cim') ? raw.subj : 'fund';
      var key = subj === 'deriv' ? 'der' : subj;
      var term = String(raw.term == null ? '' : raw.term).trim();
      if (!term || !raw.id) continue;
      cnt[key]++;
      var x = {
        id: String(raw.id), subj: subj, s: key,
        t: term, term: term,
        en: String(raw.abbr || ''), abbr: String(raw.abbr || ''),
        area: String(raw.tag || ''), tag: String(raw.tag || ''),
        def: String(raw.def || ''), trap: String(raw.trap || ''),
        formula: String(raw.formula || ''), law: String(raw.law || ''),
        aliases: Array.isArray(raw.aliases) ? raw.aliases.slice() : [],
        no: i + 1
      };
      x.ref = TREF_PREFIX[subj] + '-' + pad2(cnt[key]);
      out.push(x); byId[x.id] = x;
    }
    TERMS = out; TERM_BY_ID = byId;
    termsReady = true; termsError = false;
    if (typeof window !== 'undefined') { window.__KOFIA_TERMS = TERMS; window.__KOFIA_TERM_TOTAL = TERMS.length; }
    buildInlineTermIndex();
    return TERMS;
  }

  function loadTerms() {
    if (termsReady) return Promise.resolve(TERMS);
    if (termsLoading) return termsLoading;
    termsError = false;
    termsLoading = fetch(TERMS_URL, { credentials: 'same-origin' }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    }).then(function (data) {
      var list = Array.isArray(data) ? data : (data && Array.isArray(data.terms) ? data.terms : []);
      if (!list.length) throw new Error('empty terms data');
      return processTerms(list);
    }).catch(function (err) {
      termsLoading = null; termsError = true;
      throw err;
    });
    return termsLoading;
  }

  /* 정답 정규화 — 공백·쉼표·%, 원, 배, 가운뎃점 무시 */
  function normAns(s) {
    return String(s == null ? '' : s).toLowerCase()
      .replace(/[\s,，、·ㆍ\/\\%₩원배()（）~\-−_]/g, '');
  }
  function isCorrect(input, answers) {
    var v = normAns(input);
    if (!v) return false;
    for (var i = 0; i < answers.length; i++) if (normAns(answers[i]) === v) return true;
    return false;
  }

  /* ② 자격증별 합격 예측시스템은 별도 모듈 — predict300-meta.js(정밀 200 메타 인덱스) · predict300-ui.js(무료 100 진단 + 유료 300) */

  /* =====================================================================
     ③ 2027 시험 일정 (목표 D-DAY)
     ===================================================================== */
  var GOALS = [
    { id: 'sec_ad', cert: 'sec', label: '증권투자권유자문인력 36회', date: '2027-01-17' },
    { id: 'fund_ad', cert: 'fund', label: '펀드투자권유자문인력 36회', date: '2027-02-14' },
    { id: 'cim', cert: 'cim', label: '투자자산운용사 48회', date: '2027-03-07' },
    { id: 'der_ad', cert: 'der', label: '파생상품투자권유자문인력 40회', date: '2027-03-28' },
    { id: 'sec_dh', cert: 'sec', label: '증권투자권유대행인 25회', date: '2027-04-18' },
    { id: 'fund_dh', cert: 'fund', label: '펀드투자권유대행인 25회', date: '2027-05-30' }
  ];
  var GOAL_KEY = 'kofia.goal.v1';

  /* =====================================================================
     ④ 4종 자격시험 탭
     ===================================================================== */
  function initTabs() {
    var tabs = Array.prototype.slice.call(document.querySelectorAll('.tab[role="tab"]'));
    function tabKey(t) { return String(t.id || '').replace(/^tab-/, ''); }
    function select(tab, focus) {
      tabs.forEach(function (t) {
        var on = t === tab;
        t.classList.toggle('on', on);
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        t.tabIndex = on ? 0 : -1;
        var panel = $(t.getAttribute('aria-controls'));
        if (panel) panel.hidden = !on;
      });
      if (focus) { try { tab.focus(); } catch (e) {} }
    }
    function selectByKey(key, focus) {
      for (var i = 0; i < tabs.length; i++) if (tabKey(tabs[i]) === key) { select(tabs[i], focus); return true; }
      return false;
    }
    function activate(tab, focus) {
      var key = tabKey(tab);
      if (certMode && CERT[key]) {
        /* 독립 학습 모드에서는 자격증 탭 = 해당 자격증 독립 모드로 전환 */
        if (key !== certMode) setCertMode(key);
        else select(tab, false);
        if (focus) { try { tab.focus(); } catch (e) {} }
        return;
      }
      select(tab, focus);
    }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { activate(t, false); });
      t.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          e.preventDefault();
          var n = (i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length;
          activate(tabs[n], true);
        } else if (e.key === 'Home') { e.preventDefault(); activate(tabs[0], true); }
        else if (e.key === 'End') { e.preventDefault(); activate(tabs[tabs.length - 1], true); }
      });
    });
    examSelectByKey = selectByKey;
    var first = document.querySelector('.tab[aria-selected="true"]') || tabs[0];
    if (first) select(first, false);
  }

  /* =====================================================================
     ⑤ 빈칸 암기노트 상태 · 렌더
     ===================================================================== */
  var BS_KEY = 'kofia.blank.v1';
  var bs = readJSON(BS_KEY, null) || { v: 1 };
  if (!bs.items || typeof bs.items !== 'object') bs.items = {};
  if (bs.mode !== 'type') bs.mode = 'touch';
  if (typeof bs.shuffle !== 'boolean') bs.shuffle = false;
  if (!Array.isArray(bs.order) || bs.order.length !== BLANKS.length) bs.order = null;

  var BS_PAGE = 20;       /* 무료 암기노트 400선 — 초기 20문항 → '더 보기' +20 (렉 0) */
  var blankShown = BS_PAGE;
  var filter = 'all';
  var diffFilter = 'all';   /* 'all' | '하' | '중' | '상' — 난이도 필터 (과목 필터·독립 모드와 AND 결합) */
  var freqFilter = 'all';   /* 'all' | '1'~'5' — 빈출 별점(★☆☆☆☆~★★★★★) 필터 (과목·난이도·독립 모드와 AND 결합) */
  var revealMap = {};   /* qid → {idx:true} (터치형 정답 공개) */
  var hintMap = {};     /* qid → true */
  var checkMap = {};    /* qid → {res:[bool], vals:[str]} (타이핑 채점 결과) */

  function saveBs() {
    bs.v = 1; bs.updated = new Date().toISOString();
    try { localStorage.setItem(BS_KEY, JSON.stringify(bs)); } catch (e) {}
  }
  function itemOf(id) {
    if (!bs.items[id]) bs.items[id] = { status: null, attempts: 0, correct: 0, last: '' };
    return bs.items[id];
  }
  function statusOf(id) {
    var it = bs.items[id];
    return it && it.status ? it.status : 'new';
  }
  function countsAll() {
    var c = { mem: 0, rev: 0, marked: 0, attempts: 0, correct: 0, total: 0 };
    BLANKS.forEach(function (b) {
      if (certMode && b.s !== certMode) return;
      c.total++;
      var it = bs.items[b.id];
      if (!it) return;
      if (it.status === 'memorized') { c.mem++; c.marked++; }
      else if (it.status === 'review') { c.rev++; c.marked++; }
      c.attempts += it.attempts || 0;
      c.correct += it.correct || 0;
    });
    return c;
  }
  function todayCount() {
    var t = kstToday(), n = 0;
    BLANKS.forEach(function (b) {
      if (certMode && b.s !== certMode) return;
      var it = bs.items[b.id]; if (it && it.last === t) n++;
    });
    return n;
  }
  function orderedIds() {
    if (bs.shuffle && bs.order) return bs.order.slice();
    return BLANKS.map(function (b) { return b.id; });
  }
  function filteredIds() {
    return orderedIds().filter(function (id) {
      var b = BLANK_BY_ID[id];
      if (!b) return false;
      if (certMode && b.s !== certMode) return false;
      if (diffFilter !== 'all' && b.diff !== diffFilter) return false;
      if (freqFilter !== 'all' && String(b.f5) !== String(freqFilter)) return false;
      if (filter === 'all') return true;
      if (filter === 'review') return statusOf(id) === 'review';
      return b.s === filter;
    });
  }

  function blankTextHTML(b, idx, i) {
    var st = statusOf(b.id);
    var parts = b.parts, html = '', k = 0;
    for (var p = 0; p < parts.length; p++) {
      var part = parts[p];
      if (part.t === 'text') { html += esc(part.v); continue; }
      var ans = part.answers[0];
      if (bs.mode === 'touch') {
        var shown = revealMap[b.id] && revealMap[b.id][k];
        html += '<button type="button" class="bslot' + (shown ? ' shown' : '') + '" data-bidx="' + k + '" data-reveal="' + (shown ? '1' : '0') +
          '" aria-label="빈칸 ' + (k + 1) + ' 정답 보기"><span class="bnum">' + (k + 1) + '</span>' +
          (shown ? esc(ans) : '＿＿＿＿') + '</button>';
      } else {
        var ck = checkMap[b.id];
        var v = ck && ck.vals ? (ck.vals[k] || '') : '';
        var cls = '';
        if (ck && ck.res) cls = ck.res[k] ? ' ok' : ' bad';
        html += '<input class="bin' + cls + '" type="text" data-bidx="' + k + '" value="' + esc(v) +
          '" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="빈칸 ' + (k + 1) + '" aria-label="빈칸 ' + (k + 1) + ' 입력">';
        if (ck && ck.res && !ck.res[k]) html += '<span class="bans-show">정답: ' + esc(ans) + '</span>';
      }
      k++;
    }
    return html;
  }

  /* 난이도(하·중·상) · 빈출 5단계 별점(★☆☆☆☆~★★★★★) 배지 — 자체 문항 구조·과목 비중 기반 결정론적 등급
     예: 난이도 상 · ★★★★★ / 난이도 중 · ★★★☆☆ / 난이도 하 · ★★☆☆☆ */
  function diffBadgeHTML(b) {
    var dcls = b.diff === '상' ? 'dg-high' : (b.diff === '중' ? 'dg-mid' : 'dg-low');
    var f5 = b.f5 || freq5Of(b);
    var stars = stars5(f5);
    var ftxt = FREQ5_TXT[f5] || '';
    return '<span class="bq-meta">' +
      '<span class="bq-diff ' + dcls + '" title="난이도 ' + b.diff + ' — 자체 문항 구조 점수 기반">난이도 ' + b.diff + '</span>' +
      '<span class="bq-sep" aria-hidden="true">·</span>' +
      '<span class="bq-freq fq-' + f5 + '" title="빈출 별점 ' + stars + ' (' + ftxt + ') — 자체 문항 구조·과목 비중 기반" aria-label="빈출 별점 5단계 중 ' + f5 + '점 ' + ftxt + '">' + stars + '</span>' +
      '</span>';
  }

  /* 요약집 쪽수 배지 — 펀드 [F-XX] p.YY · 투운사 제N권 [C-XX] p.YY · 증권 [S-XX] p.YY · 파생 [D-XX] p.YY */
  function srcBadgeHTML(b) {
    if (b.status === 'ready' && b.page) {
      var volTxt = (b.s === 'cim' && b.vol) ? ('제' + b.vol + '권 ') : '';
      return '<div class="bq-src ready" data-role="src"><span class="bq-src-k">📘 → 요약</span> ' + volTxt + '[' + esc(b.code) + '] p.' + pad2(b.page) + '</div>';
    }
    return '<div class="bq-src" data-role="src"><span class="bq-src-k">📘 [' + esc(b.code) + ']</span></div>';
  }

  function blankCardHTML(b, i) {
    var st = statusOf(b.id);
    var badge = st === 'memorized' ? '⭕ 외웠어요' : (st === 'review' ? '🔁 다시 볼래요' : '새 문항');
    var html = '' +
      '<article class="bq" data-qid="' + b.id + '" data-subj="' + b.s + '" data-status="' + st + '" data-diff="' + b.diff + '" data-freq="' + b.freq + '" data-freq5="' + b.f5 + '">' +
      '<div class="bq-head">' +
        '<span class="bq-no">' + pad2(b.no) + '</span>' +
        '<span class="bq-chip ' + b.s + '">' + SUBJ[b.s].icon + ' ' + SUBJ[b.s].name + '</span>' +
        '<span class="bq-area">' + esc(b.area) + '</span>' +
        diffBadgeHTML(b) +
        '<span class="bq-badge">' + badge + '</span>' +
      '</div>' +
      '<p class="bq-text" data-role="qtext">' + blankTextHTML(b, i) + '</p>' +
      '<div class="bq-hint" data-role="hint"' + (hintMap[b.id] ? '' : ' hidden') + '>💡 힌트 · ' + esc(b.hint) + '</div>' +
      '<div class="bq-ex" data-role="ex"' + (st !== 'new' || (checkMap[b.id]) || (revealMap[b.id]) ? '' : ' hidden') + '>📘 해설 · ' + esc(b.ex) + '</div>' +
      ((window.TBRef && window.TBRef.btn) ? window.TBRef.btn(b.id) : '') +
      '<div class="bq-feedback" data-role="fb" role="status"></div>' +
      '<div class="bq-actions">' +
        '<button type="button" class="abtn" data-act="hint">💡 힌트</button>' +
        (bs.mode === 'touch'
          ? '<button type="button" class="abtn" data-act="revealAll">👆 정답 보기</button>'
          : '<button type="button" class="abtn gold" data-act="check">📝 채점</button>') +
        '<button type="button" class="abtn mem' + (st === 'memorized' ? ' on' : '') + '" data-act="mem">⭕ 외웠어요</button>' +
        '<button type="button" class="abtn rev' + (st === 'review' ? ' on' : '') + '" data-act="rev">🔁 다시 볼래요</button>' +
      '</div>' +
      srcBadgeHTML(b) +
      '</article>';
    return html;
  }

  function blankState(state) {
    var load = $('blankLoading'), err = $('blankError'), list = $('blankList'), more = $('blankMore'), empty = $('blankEmpty');
    if (load) load.hidden = state !== 'loading';
    if (err) err.hidden = state !== 'error';
    if (list) list.hidden = state !== 'ready';
    if (state !== 'ready') { if (more) more.hidden = true; if (empty) empty.hidden = true; }
  }

  function renderBlankList() {
    var list = $('blankList');
    if (!list) return;
    if (!blankReady) { blankState(blankError ? 'error' : 'loading'); return; }
    blankState('ready');
    var ids = filteredIds();
    var shown = Math.min(ids.length, blankShown);
    var html = [];
    for (var i = 0; i < shown; i++) html.push(blankCardHTML(BLANK_BY_ID[ids[i]], i));
    list.innerHTML = html.join('');
    termifyAll();
    updateDiffCounts();
    updateFreqCounts();
    var empty = $('blankEmpty');
    if (empty) empty.hidden = ids.length > 0;
    var more = $('blankMore');
    if (more) {
      var left = ids.length - shown;
      more.hidden = !(left > 0);
      var ml = $('blankMoreLeft');
      if (ml) ml.textContent = left > 0 ? '(남은 ' + fmtNum(left) + '문항 · 표시 ' + fmtNum(shown) + ' / ' + fmtNum(ids.length) + ')' : '';
    }
    updateBlankProgress();
    updateDiag();
    updateSteps();
    updateGoalToday();
  }

  function kickBlanksLoad() {
    if (blankReady) { renderBlankList(); return; }
    blankState('loading');
    loadBlanks().then(function () {
      renderBlankList();
    }).catch(function () {
      blankState('error');
    });
  }

  function updateBlankProgress() {
    var c = countsAll();
    var total = c.total || BLANKS.length;
    var pct = total ? Math.round((c.mem / total) * 100) : 0;
    var fill = $('blankProgressFill');
    if (fill) fill.style.width = pct + '%';
    var bar = $('blankProgressBar');
    if (bar) { bar.setAttribute('aria-valuemax', String(total)); bar.setAttribute('aria-valuenow', String(c.mem)); }
    var txt = $('blankProgressText');
    if (txt) txt.textContent = '⭕ 외웠어요 ' + c.mem + ' / ' + total + ' · 🔁 다시 볼래요 ' + c.rev + ' · 아직 안 본 문항 ' + (total - c.marked);
    var r1 = $('chipReviewCount'); if (r1) r1.textContent = String(c.rev);
    var r2 = $('weakReviewCount'); if (r2) r2.textContent = String(c.rev);
  }

  /* 과목별 정답률 · 약점 진단 */
  function subjectStats() {
    var per = {};
    SUBJ_KEYS.forEach(function (k) { per[k] = { total: 0, marked: 0, mem: 0, rev: 0, attempts: 0, correct: 0 }; });
    BLANKS.forEach(function (b) {
      var p = per[b.s]; p.total++;
      var it = bs.items[b.id];
      if (!it) return;
      if (it.status === 'memorized') { p.mem++; p.marked++; }
      else if (it.status === 'review') { p.rev++; p.marked++; }
      p.attempts += it.attempts || 0;
      p.correct += it.correct || 0;
    });
    SUBJ_KEYS.forEach(function (k) {
      var p = per[k];
      p.acc = p.attempts > 0 ? Math.round((p.correct / p.attempts) * 100) : null;
      var active = p.marked > 0 || p.attempts > 0;
      p.active = active;
      if (!active) { p.score = -1; return; }
      var accPart = p.acc != null ? (1 - p.acc / 100) : 0.5;
      p.score = 0.5 * accPart + 0.3 * (p.rev / p.total) + 0.2 * (1 - p.marked / p.total);
    });
    return per;
  }

  function updateDiag() {
    var per = subjectStats();
    var rowsEl = $('diagRows');
    if (rowsEl) {
      var diagKeys = certMode ? [certMode] : SUBJ_KEYS;
      var weakKey = null, weakScore = 0.0001;
      diagKeys.forEach(function (k) { if (per[k].active && per[k].score > weakScore) { weakScore = per[k].score; weakKey = k; } });
      var html = '';
      diagKeys.forEach(function (k) {
        var p = per[k];
        var barPct = p.acc != null ? p.acc : Math.round((p.mem / p.total) * 100);
        var stat = (p.acc != null ? '정답률 ' + p.acc + '%' : '정답률 —') + ' · ⭕' + p.mem + ' 🔁' + p.rev;
        html += '<div class="diag-row' + (k === weakKey ? ' weak' : '') + '" data-subj="' + k + '">' +
          '<span class="dn">' + SUBJ[k].icon + ' ' + SUBJ[k].name + '</span>' +
          '<span class="dbar"><i style="width:' + barPct + '%"></i></span>' +
          '<span class="dstat">' + stat + '</span></div>';
      });
      rowsEl.innerHTML = html;
      var banner = $('weakBanner');
      if (banner) {
        if (weakKey) {
          var w = per[weakKey];
          if (w.acc == null && w.rev === 0) {
            banner.classList.remove('is-weak');
            banner.textContent = '🎯 현재 가장 손이 덜 간 과목: ' + SUBJ[weakKey].name + ' — 외웠어요 ' + w.mem + '개 · 다시 볼래요 0개. 문항을 직접 타이핑 채점해 보면 약한 과목이 더 정확하게 표시됩니다.';
          } else {
            banner.classList.add('is-weak');
            banner.textContent = '🎯 약점 진단: ' + SUBJ[weakKey].name + ' — ' +
              (w.acc != null ? '정답률 ' + w.acc + '% · ' : '') + '다시 볼래요 ' + w.rev + '개 · 외웠어요 ' + w.mem + '개. 오답·복습 모아보기로 반복 회독하세요.';
          }
        } else {
          banner.classList.remove('is-weak');
          banner.textContent = '아직 데이터가 없습니다. 문제를 풀거나 ⭕/🔁를 누르면 약한 과목이 자동으로 표시됩니다.';
        }
      }
    }
  }

  function updateSteps() {
    var c = countsAll();
    var total = c.total || BLANKS.length;
    var s1 = $('step1'), s2 = $('step2'), s3 = $('step3');
    var st1 = $('step1St'), st2 = $('step2St'), st3 = $('step3St');
    if (!s1) return;
    var t1 = document.querySelector('#step1 .step-t');
    if (t1) t1.textContent = '핵심 빈칸 ' + total + '문항';
    var d1 = c.marked >= total;
    if (st1) st1.textContent = c.marked + '/' + total;
    s1.classList.toggle('done', d1); s1.setAttribute('data-done', d1 ? 'true' : 'false');
    var d2 = c.marked > 0 && c.rev === 0;
    if (st2) st2.textContent = '다시 볼래요 ' + c.rev + '개' + (d2 ? ' · 완료' : '');
    s2.classList.toggle('done', d2); s2.setAttribute('data-done', d2 ? 'true' : 'false');
    var acc = c.attempts > 0 ? Math.round((c.correct / c.attempts) * 100) : null;
    var d3 = c.attempts >= 10 && acc != null && acc >= 70;
    if (st3) st3.textContent = '정답률 ' + (acc != null ? acc + '%' : '—') + ' (' + c.attempts + '회)' + (d3 ? ' · 완료' : '');
    s3.classList.toggle('done', d3); s3.setAttribute('data-done', d3 ? 'true' : 'false');
  }

  function setFilter(f) {
    filter = f;
    blankShown = BS_PAGE;
    var chips = document.querySelectorAll('#blankFilters .chip');
    for (var i = 0; i < chips.length; i++) chips[i].classList.toggle('on', chips[i].getAttribute('data-filter') === f);
    renderBlankList();
  }

  /* 난이도 필터 칩 — 전체 · 하 · 중 · 상 (과목 필터·자격증 독립 모드와 AND 결합) */
  function setDiffFilter(f) {
    if (f !== '하' && f !== '중' && f !== '상') f = 'all';
    diffFilter = f;
    blankShown = BS_PAGE;
    var chips = document.querySelectorAll('#diffFilters .chip');
    for (var i = 0; i < chips.length; i++) chips[i].classList.toggle('on', chips[i].getAttribute('data-dfilter') === f);
    renderBlankList();
  }

  /* 빈출 별점 필터 칩 — 전체 · ★☆☆☆☆ ~ ★★★★★ (과목·난이도·자격증 독립 모드와 AND 결합) */
  function setFreqFilter(f) {
    if (f !== '1' && f !== '2' && f !== '3' && f !== '4' && f !== '5') f = 'all';
    freqFilter = f;
    blankShown = BS_PAGE;
    var chips = document.querySelectorAll('#freqFilters .chip');
    for (var i = 0; i < chips.length; i++) chips[i].classList.toggle('on', chips[i].getAttribute('data-ffilter') === f);
    renderBlankList();
  }

  /* 빈출 별점 칩 개수 — 현재 학습 범위(전체 400 / 독립 모드 100문항) 기준 */
  function updateFreqCounts() {
    var c = { all: 0, '1': 0, '2': 0, '3': 0, '4': 0, '5': 0 };
    BLANKS.forEach(function (b) {
      if (certMode && b.s !== certMode) return;
      c.all++; c[String(b.f5)] = (c[String(b.f5)] || 0) + 1;
    });
    var map = { all: 'freqChipAll', '1': 'freqChip1', '2': 'freqChip2', '3': 'freqChip3', '4': 'freqChip4', '5': 'freqChip5' };
    for (var k in map) { var el = $(map[k]); if (el) el.textContent = String(c[k]); }
  }

  /* 난이도 칩 개수 — 현재 학습 범위(전체 400 / 독립 모드 100문항) 기준 */
  function updateDiffCounts() {
    var c = { all: 0, '하': 0, '중': 0, '상': 0 };
    BLANKS.forEach(function (b) {
      if (certMode && b.s !== certMode) return;
      c.all++; c[b.diff] = (c[b.diff] || 0) + 1;
    });
    var map = { all: 'diffChipAll', '하': 'diffChipLow', '중': 'diffChipMid', '상': 'diffChipHigh' };
    for (var k in map) { var el = $(map[k]); if (el) el.textContent = String(c[k]); }
  }

  function refreshFilterCounts() {
    /* 정적 라벨(15 등)은 그대로, review chip count만 갱신 */
    var c = countsAll();
    var el = $('chipReviewCount'); if (el) el.textContent = String(c.rev);
    var el2 = $('weakReviewCount'); if (el2) el2.textContent = String(c.rev);
  }

  function handleBlankAction(act, qid) {
    if (!BLANK_BY_ID[qid]) return;
    var it = itemOf(qid);
    var today = kstToday();
    if (act === 'hint') {
      hintMap[qid] = !hintMap[qid];
      renderBlankList();
      return;
    }
    if (act === 'revealAll') {
      revealMap[qid] = {};
      var nb = BLANK_BY_ID[qid].nBlank;
      for (var i = 0; i < nb; i++) revealMap[qid][i] = true;
      if (it.last !== today) it.last = today;
      saveBs();
      renderBlankList();
      return;
    }
    if (act === 'mem') {
      it.status = 'memorized'; it.last = today;
      saveBs();
      renderBlankList();
      updateGoalToday();
      return;
    }
    if (act === 'rev') {
      it.status = 'review'; it.last = today;
      saveBs();
      renderBlankList();
      updateGoalToday();
      return;
    }
    if (act === 'check') {
      var card = document.querySelector('.bq[data-qid="' + qid + '"]');
      if (!card) return;
      var inputs = card.querySelectorAll('.bin');
      var b = BLANK_BY_ID[qid];
      var res = [], vals = [], allOk = true, got = 0;
      var bi = 0;
      for (var p = 0; p < b.parts.length; p++) {
        if (b.parts[p].t !== 'blank') continue;
        var inp = inputs[bi];
        var val = inp ? inp.value : '';
        var ok = isCorrect(val, b.parts[p].answers);
        res.push(ok); vals.push(val);
        if (ok) got++; else allOk = false;
        bi++;
      }
      checkMap[qid] = { res: res, vals: vals };
      it.attempts = (it.attempts || 0) + 1;
      if (allOk) { it.correct = (it.correct || 0) + 1; it.status = 'memorized'; }
      else { it.status = 'review'; }
      it.last = today;
      saveBs();
      renderBlankList();
      var card2 = document.querySelector('.bq[data-qid="' + qid + '"] [data-role="fb"]');
      if (card2) {
        card2.className = 'bq-feedback ' + (allOk ? 'ok' : 'bad');
        card2.textContent = allOk
          ? '✅ ' + got + '/' + b.nBlank + ' 정답 — ⭕ 외웠어요로 저장했습니다.'
          : '❌ ' + got + '/' + b.nBlank + ' 정답 — 빨간 칸의 정답을 확인하고 🔁 다시 볼래요에 담았습니다.';
      }
      if (allOk) toast('✅ ' + b.no + '번 완전 정답 — 외웠어요!');
      else toast('🔁 ' + b.no + '번 오답 — 복습 목록에 담았습니다.');
      updateGoalToday();
      return;
    }
  }

  function initBlank() {
    var modeTouch = $('modeTouch'), modeType = $('modeType');
    function applyMode() {
      if (modeTouch) { modeTouch.classList.toggle('on', bs.mode === 'touch'); modeTouch.setAttribute('aria-pressed', bs.mode === 'touch' ? 'true' : 'false'); }
      if (modeType) { modeType.classList.toggle('on', bs.mode === 'type'); modeType.setAttribute('aria-pressed', bs.mode === 'type' ? 'true' : 'false'); }
    }
    if (modeTouch) modeTouch.addEventListener('click', function () { bs.mode = 'touch'; saveBs(); applyMode(); renderBlankList(); });
    if (modeType) modeType.addEventListener('click', function () { bs.mode = 'type'; saveBs(); applyMode(); renderBlankList(); });
    applyMode();

    var shuf = $('blankShuffle');
    if (shuf) {
      shuf.classList.toggle('on', !!bs.shuffle);
      shuf.setAttribute('aria-pressed', bs.shuffle ? 'true' : 'false');
      shuf.addEventListener('click', function () {
        bs.shuffle = !bs.shuffle;
        if (bs.shuffle) {
          var arr = BLANKS.map(function (b) { return b.id; });
          for (var i = arr.length - 1; i > 0; i--) {
            var j = Math.floor(Math.random() * (i + 1));
            var t = arr[i]; arr[i] = arr[j]; arr[j] = t;
          }
          bs.order = arr;
        }
        saveBs();
        blankShown = BS_PAGE;
        shuf.classList.toggle('on', !!bs.shuffle);
        shuf.setAttribute('aria-pressed', bs.shuffle ? 'true' : 'false');
        renderBlankList();
        toast(bs.shuffle ? '🔀 순서를 섞었습니다' : '🔀 원래 순서로 돌아왔습니다');
      });
    }
    var reset = $('blankReset');
    if (reset) reset.addEventListener('click', function () {
      if (!window.confirm('빈칸 암기노트 기록(외웠어요·다시 볼래요·정답률)을 모두 지울까요?')) return;
      bs = { v: 1, mode: bs.mode, shuffle: false, order: null, items: {} };
      revealMap = {}; hintMap = {}; checkMap = {};
      blankShown = BS_PAGE;
      saveBs();
      if (shuf) { shuf.classList.remove('on'); shuf.setAttribute('aria-pressed', 'false'); }
      setDiffFilter('all');
      setFreqFilter('all');
      setFilter('all');
      toast('♻️ 빈칸 암기노트를 초기화했습니다');
    });

    var filters = $('blankFilters');
    if (filters) filters.addEventListener('click', function (e) {
      var btn = e.target && e.target.closest ? e.target.closest('.chip') : null;
      if (!btn) return;
      setFilter(btn.getAttribute('data-filter') || 'all');
      if (filter === 'review') { try { $('blankNote').scrollIntoView({ block: 'start' }); } catch (er) {} }
    });

    var dfilters = $('diffFilters');
    if (dfilters) dfilters.addEventListener('click', function (e) {
      var btn = e.target && e.target.closest ? e.target.closest('.chip') : null;
      if (!btn) return;
      setDiffFilter(btn.getAttribute('data-dfilter') || 'all');
    });

    var ffilters = $('freqFilters');
    if (ffilters) ffilters.addEventListener('click', function (e) {
      var btn = e.target && e.target.closest ? e.target.closest('.chip') : null;
      if (!btn) return;
      setFreqFilter(btn.getAttribute('data-ffilter') || 'all');
    });

    var moreBtn = $('blankMore');
    if (moreBtn) moreBtn.addEventListener('click', function () { blankShown += BS_PAGE; renderBlankList(); });
    var bRetry = $('blankRetry');
    if (bRetry) bRetry.addEventListener('click', function () { kickBlanksLoad(); });

    var weakBtn = $('weakReviewBtn');
    if (weakBtn) weakBtn.addEventListener('click', function () {
      setFilter('review');
      try { $('blankFilters').scrollIntoView({ block: 'start' }); } catch (e) {}
    });

    var list = $('blankList');
    if (list) {
      list.addEventListener('click', function (e) {
        var t = e.target && e.target.closest ? e.target.closest('.bslot, [data-act]') : null;
        if (!t) return;
        var card = t.closest('.bq');
        if (!card) return;
        var qid = card.getAttribute('data-qid');
        if (t.classList.contains('bslot')) {
          if (bs.mode !== 'touch') return;
          var k = t.getAttribute('data-bidx');
          if (!revealMap[qid]) revealMap[qid] = {};
          revealMap[qid][k] = !revealMap[qid][k];
          var it = itemOf(qid); if (it.last !== kstToday()) it.last = kstToday();
          saveBs();
          renderBlankList();
          updateGoalToday();
          return;
        }
        handleBlankAction(t.getAttribute('data-act'), qid);
      });
      list.addEventListener('keydown', function (e) {
        if (e.key !== 'Enter') return;
        var t = e.target;
        if (t && t.classList && t.classList.contains('bin')) {
          e.preventDefault();
          var card = t.closest('.bq');
          if (card) handleBlankAction('check', card.getAttribute('data-qid'));
        }
      });
    }

    renderBlankList();
  }

  /* =====================================================================
     ⑤-2 📖 금융용어 사전 · 터치 카드 (1,000용어) — 상태 · 검색 · 정렬 · 렌더
          data/terms-1000.json lazy-fetch + 메모리 캐시 · localStorage kofia.terms.v1
          더 보기 +25 · 가나다순 정렬 · 내 암기 토글 · 인라인 용어 → 바텀시트 팝업
     ===================================================================== */
  var TS_KEY = 'kofia.terms.v1';
  var TERM_PAGE = 25;
  var ts = readJSON(TS_KEY, null) || { v: 1 };
  if (!ts.items || typeof ts.items !== 'object') ts.items = {};
  if (typeof ts.shuffle !== 'boolean') ts.shuffle = false;
  if (ts.sort !== 'alpha' && ts.sort !== 'subject') ts.sort = 'subject';
  if (!Array.isArray(ts.order) || ts.order.length !== 1000) ts.order = null;

  var termFilter = 'all';
  var termQuery = '';
  var termShown = TERM_PAGE;
  var termOpen = {};

  function fmtNum(n) { return Number(n || 0).toLocaleString('ko-KR'); }

  function saveTs() {
    ts.v = 1; ts.updated = new Date().toISOString();
    try { localStorage.setItem(TS_KEY, JSON.stringify(ts)); } catch (e) {}
  }
  function termItemOf(id) {
    if (!ts.items[id]) ts.items[id] = { status: null, last: '' };
    return ts.items[id];
  }
  function termStatusOf(id) {
    var it = ts.items[id];
    return it && it.status ? it.status : 'new';
  }
  function termCounts() {
    var c = { mem: 0, rev: 0, marked: 0, total: 0 };
    for (var i = 0; i < TERMS.length; i++) {
      if (certMode && TERMS[i].s !== certMode) continue;
      c.total++;
      var it = ts.items[TERMS[i].id];
      if (!it) continue;
      if (it.status === 'memorized') { c.mem++; c.marked++; }
      else if (it.status === 'review') { c.rev++; c.marked++; }
    }
    return c;
  }
  function normQuery(s) {
    return String(s == null ? '' : s).toLowerCase().replace(/\s+/g, ' ').trim();
  }
  function termHay(x) {
    if (x._hay == null) {
      x._hay = [x.t, x.en, x.area, x.ref, x.def, x.trap, x.law, x.formula, (x.aliases || []).join(' ')].join(' ').toLowerCase();
    }
    return x._hay;
  }
  function termMatches(x, q) {
    if (!q) return true;
    var toks = q.split(' ');
    var hay = termHay(x);
    for (var i = 0; i < toks.length; i++) if (toks[i] && hay.indexOf(toks[i]) < 0) return false;
    return true;
  }
  function termBaseIds() {
    if (ts.shuffle && ts.order) return ts.order.slice();
    if (ts.sort === 'alpha') {
      return TERMS.slice().sort(function (a, b) {
        var c = a.t.localeCompare(b.t, 'ko');
        return c !== 0 ? c : a.ref.localeCompare(b.ref);
      }).map(function (x) { return x.id; });
    }
    return TERMS.map(function (x) { return x.id; });
  }
  function termFilteredIds() {
    var nq = normQuery(termQuery);
    return termBaseIds().filter(function (id) {
      var x = TERM_BY_ID[id];
      if (!x) return false;
      if (certMode) {
        if (x.s !== certMode) return false;
        if (termFilter === 'review' && termStatusOf(id) !== 'review') return false;
      } else {
        if (termFilter === 'review') { if (termStatusOf(id) !== 'review') return false; }
        else if (termFilter !== 'all') { if (x.s !== termFilter) return false; }
      }
      return termMatches(x, nq);
    });
  }

  function termCardHTML(x) {
    var st = termStatusOf(x.id);
    var open = !!termOpen[x.id];
    var badge = st === 'memorized' ? '⭕ 외웠어요' : (st === 'review' ? '🔁 다시 볼래요' : '새 용어');
    var bodyId = 'tcbody-' + x.id;
    return '' +
      '<article class="tcard' + (open ? ' open' : '') + '" data-tid="' + x.id + '" data-subj="' + x.s + '" data-status="' + st + '">' +
        '<button type="button" class="tc-front" data-act="toggle" aria-expanded="' + (open ? 'true' : 'false') + '" aria-controls="' + bodyId + '">' +
          '<span class="tc-top">' +
            '<span class="bq-chip ' + x.s + '">' + SUBJ[x.s].icon + ' ' + SUBJ[x.s].name + '</span>' +
            '<span class="bq-no">' + pad2(x.no) + '</span>' +
            '<span class="bq-area">' + esc(x.area) + '</span>' +
            '<span class="bq-ref" title="합격 요약집 대응 영역">📘 요약 #' + x.ref + '</span>' +
            '<span class="bq-badge tc-badge">' + badge + '</span>' +
          '</span>' +
          '<span class="tc-name">' + esc(x.t) + ' <span class="tc-en">' + esc(x.en) + '</span></span>' +
          '<span class="tc-hint"><span class="tc-hint-open">👆 터치해서 설명 보기</span><span class="tc-hint-close">👆 터치해서 접기</span></span>' +
        '</button>' +
        '<div class="tc-body" id="' + bodyId + '"><div class="tc-bodyin">' +
          '<p class="tc-def"><b class="tc-lab">한 줄 핵심 정의</b>' + esc(x.def) + '</p>' +
          (x.formula ? '<p class="tc-formula"><b class="tc-lab">🧮 계산식 · 핵심 숫자</b>' + esc(x.formula) + '</p>' : '') +
          (x.trap ? '<p class="tc-trap"><b class="tc-lab">시험 단골 함정 · 비교 포인트</b>' + esc(x.trap) + '</p>' : '') +
          (x.law ? '<p class="tc-law"><b class="tc-lab">공개 법령·일반 공식 근거</b>' + esc(x.law) + '</p>' : '') +
          '<div class="tc-actions">' +
            '<button type="button" class="abtn mem' + (st === 'memorized' ? ' on' : '') + '" data-act="mem">⭕ 외웠어요</button>' +
            '<button type="button" class="abtn rev' + (st === 'review' ? ' on' : '') + '" data-act="rev">🔁 다시 볼래요</button>' +
          '</div>' +
        '</div></div>' +
      '</article>';
  }

  function updateTermCount(n, q) {
    var el = $('termSearchCount');
    if (!el) return;
    if (q) el.textContent = fmtNum(n) + '개 찾음';
    else if (certMode) el.textContent = (termFilter === 'review' ? '다시 볼래요 ' : (SUBJ[certMode].icon + ' ' + CERT[certMode].full + ' ')) + fmtNum(n) + '개';
    else if (termFilter === 'all') el.textContent = '전체 ' + fmtNum(TERMS.length) + '개';
    else if (termFilter === 'review') el.textContent = '다시 볼래요 ' + fmtNum(n) + '개';
    else el.textContent = SUBJ[termFilter].icon + ' ' + SUBJ[termFilter].name + ' ' + fmtNum(n) + '개';
  }

  function updateTermProgress() {
    var c = termCounts();
    var total = c.total || TERMS.length;
    var pct = total ? Math.round((c.mem / total) * 100) : 0;
    var fill = $('termProgressFill'); if (fill) fill.style.width = pct + '%';
    var bar = $('termProgressBar'); if (bar) { bar.setAttribute('aria-valuemax', String(total)); bar.setAttribute('aria-valuenow', String(c.mem)); }
    var txt = $('termProgressText');
    if (txt) txt.textContent = '⭕ 외웠어요 ' + fmtNum(c.mem) + ' / ' + fmtNum(total) + ' · 🔁 다시 볼래요 ' + fmtNum(c.rev) + ' · 아직 안 본 용어 ' + fmtNum(total - c.marked);
    var rc = $('termChipReviewCount'); if (rc) rc.textContent = String(c.rev);
  }

  function updateTermChips() {
    var cnt = { fund: 0, sec: 0, der: 0, cim: 0 };
    TERMS.forEach(function (x) { if (cnt[x.s] != null) cnt[x.s]++; });
    var chips = document.querySelectorAll('#termFilters .chip');
    for (var i = 0; i < chips.length; i++) {
      var f = chips[i].getAttribute('data-tfilter');
      if (f === 'review') continue;
      var b = chips[i].querySelector('b');
      if (!b) continue;
      b.textContent = f === 'all' ? fmtNum(TERMS.length) : fmtNum(cnt[f] || 0);
    }
    var small = document.querySelector('#lmTabTerms small');
    if (small) {
      var scopedN = 0;
      TERMS.forEach(function (x) { if (!certMode || x.s === certMode) scopedN++; });
      small.textContent = fmtNum(certMode ? scopedN : TERMS.length) + '용어 · 사전 검색 · 인라인 팝업';
    }
  }

  function termsState(state) {
    var load = $('termLoading'), err = $('termError'), list = $('termList'), more = $('termMore'), empty = $('termEmpty');
    if (load) load.hidden = state !== 'loading';
    if (err) err.hidden = state !== 'error';
    if (list) list.hidden = state !== 'ready';
    if (state !== 'ready') { if (more) more.hidden = true; if (empty) empty.hidden = true; }
  }

  function renderTermList() {
    var list = $('termList');
    if (!list || !termsReady) return;
    var q = normQuery(termQuery);
    var ids = termFilteredIds();
    var showN = q ? Math.min(ids.length, Math.max(termShown, TERM_PAGE)) : Math.min(ids.length, termShown);
    if (q) showN = Math.min(ids.length, 60);
    var html = [];
    for (var i = 0; i < showN; i++) html.push(termCardHTML(TERM_BY_ID[ids[i]]));
    list.innerHTML = html.join('');
    var empty = $('termEmpty');
    if (empty) empty.hidden = ids.length > 0;
    var more = $('termMore');
    if (more) {
      var left = ids.length - showN;
      more.hidden = !(left > 0);
      var ml = $('termMoreLeft');
      if (ml) ml.textContent = left > 0 ? '(남은 ' + fmtNum(left) + '개)' : '';
    }
    updateTermProgress();
    updateTermCount(showN === ids.length ? ids.length : ids.length, q);
  }

  function toggleTermCard(id) {
    if (!TERM_BY_ID[id]) return;
    termOpen[id] = !termOpen[id];
    var card = document.querySelector('.tcard[data-tid="' + id + '"]');
    if (!card) return;
    card.classList.toggle('open', !!termOpen[id]);
    var btn = card.querySelector('.tc-front');
    if (btn) btn.setAttribute('aria-expanded', termOpen[id] ? 'true' : 'false');
  }

  function setTermStatus(id, st) {
    var x = TERM_BY_ID[id];
    if (!x) return;
    var it = termItemOf(id);
    var cur = (it.status === st) ? null : st;   /* 같은 버튼을 다시 누르면 '내 암기' 해제 */
    it.status = cur;
    it.last = kstToday();
    saveTs();
    var card = document.querySelector('.tcard[data-tid="' + id + '"]');
    if (card) {
      card.setAttribute('data-status', cur || 'new');
      var b = card.querySelector('.tc-badge');
      if (b) b.textContent = cur === 'memorized' ? '⭕ 외웠어요' : (cur === 'review' ? '🔁 다시 볼래요' : '새 용어');
      var bm = card.querySelector('[data-act="mem"]'); if (bm) bm.classList.toggle('on', cur === 'memorized');
      var br = card.querySelector('[data-act="rev"]'); if (br) br.classList.toggle('on', cur === 'review');
    }
    updateTermProgress();
    if (cur === 'memorized') toast('⭕ 외웠어요 — ' + x.t, 1800);
    else if (cur === 'review') toast('🔁 다시 볼래요 — ' + x.t, 1800);
    else toast('↩️ 암기 표시를 해제했습니다 — ' + x.t, 1800);
    if (termFilter === 'review' && cur !== 'review') renderTermList();
  }

  function setTermFilter(f) {
    termFilter = f;
    termShown = TERM_PAGE;
    var chips = document.querySelectorAll('#termFilters .chip');
    for (var i = 0; i < chips.length; i++) chips[i].classList.toggle('on', chips[i].getAttribute('data-tfilter') === f);
    renderTermList();
  }

  function applyTermSortUI() {
    var b1 = $('termSortSubject'), b2 = $('termSortAlpha'), sh = $('termShuffle');
    if (b1) { var on1 = !ts.shuffle && ts.sort === 'subject'; b1.classList.toggle('on', on1); b1.setAttribute('aria-pressed', on1 ? 'true' : 'false'); }
    if (b2) { var on2 = !ts.shuffle && ts.sort === 'alpha'; b2.classList.toggle('on', on2); b2.setAttribute('aria-pressed', on2 ? 'true' : 'false'); }
    if (sh) { sh.classList.toggle('on', !!ts.shuffle); sh.setAttribute('aria-pressed', ts.shuffle ? 'true' : 'false'); }
  }

  function setTermSort(s) {
    ts.sort = (s === 'alpha') ? 'alpha' : 'subject';
    ts.shuffle = false;
    saveTs();
    termShown = TERM_PAGE;
    applyTermSortUI();
    renderTermList();
  }

  function setTermQuery(v) {
    termQuery = v || '';
    termShown = TERM_PAGE;
    var clr = $('termSearchClear');
    if (clr) clr.classList.toggle('show', termQuery.length > 0);
    renderTermList();
  }

  function kickTermsLoad() {
    termsState('loading');
    var cntEl = $('termSearchCount'); if (cntEl) cntEl.textContent = '불러오는 중…';
    loadTerms().then(function () {
      termsState('ready');
      updateTermChips();
      renderTermList();
      termifyAll();
    }).catch(function () {
      termsState('error');
      var c = $('termSearchCount'); if (c) c.textContent = '불러오기 실패';
    });
  }

  function initTerms() {
    var list = $('termList');
    if (list) {
      list.addEventListener('click', function (e) {
        var t = e.target && e.target.closest ? e.target.closest('[data-act]') : null;
        if (!t) return;
        var card = t.closest('.tcard');
        if (!card) return;
        var id = card.getAttribute('data-tid');
        var act = t.getAttribute('data-act');
        if (act === 'toggle') toggleTermCard(id);
        else if (act === 'mem') setTermStatus(id, 'memorized');
        else if (act === 'rev') setTermStatus(id, 'review');
      });
    }
    var filters = $('termFilters');
    if (filters) filters.addEventListener('click', function (e) {
      var btn = e.target && e.target.closest ? e.target.closest('.chip') : null;
      if (!btn) return;
      setTermFilter(btn.getAttribute('data-tfilter') || 'all');
    });
    var inp = $('termSearch');
    if (inp) {
      inp.addEventListener('input', function () { setTermQuery(inp.value || ''); });
      inp.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && inp.value) { inp.value = ''; setTermQuery(''); }
      });
    }
    var clr = $('termSearchClear');
    if (clr) clr.addEventListener('click', function () {
      if (inp) { inp.value = ''; try { inp.focus(); } catch (e) {} }
      setTermQuery('');
    });
    var s1 = $('termSortSubject'), s2 = $('termSortAlpha');
    if (s1) s1.addEventListener('click', function () { setTermSort('subject'); });
    if (s2) s2.addEventListener('click', function () { setTermSort('alpha'); });
    var shuf = $('termShuffle');
    if (shuf) shuf.addEventListener('click', function () {
      if (!termsReady) return;
      ts.shuffle = !ts.shuffle;
      if (ts.shuffle) {
        var arr = TERMS.map(function (x) { return x.id; });
        for (var i = arr.length - 1; i > 0; i--) {
          var j = Math.floor(Math.random() * (i + 1));
          var tmp = arr[i]; arr[i] = arr[j]; arr[j] = tmp;
        }
        ts.order = arr;
      }
      saveTs();
      termShown = TERM_PAGE;
      applyTermSortUI();
      renderTermList();
      toast(ts.shuffle ? '🔀 용어 순서를 섞었습니다' : '🔀 원래 순서로 돌아왔습니다');
    });
    var reset = $('termReset');
    if (reset) reset.addEventListener('click', function () {
      if (!window.confirm('금융용어 터치 카드 기록(외웠어요·다시 볼래요)을 모두 지울까요?')) return;
      ts = { v: 1, sort: ts.sort, shuffle: false, order: null, items: {} };
      termOpen = {};
      saveTs();
      termFilter = 'all'; termQuery = ''; termShown = TERM_PAGE;
      if (inp) inp.value = '';
      var cl = $('termSearchClear'); if (cl) cl.classList.remove('show');
      var chips = document.querySelectorAll('#termFilters .chip');
      for (var i = 0; i < chips.length; i++) chips[i].classList.toggle('on', chips[i].getAttribute('data-tfilter') === 'all');
      applyTermSortUI();
      renderTermList();
      toast('♻️ 금융용어 터치 카드를 초기화했습니다');
    });
    var more = $('termMore');
    if (more) more.addEventListener('click', function () { termShown += TERM_PAGE; renderTermList(); });
    var retry = $('termRetry');
    if (retry) retry.addEventListener('click', function () { kickTermsLoad(); });
    applyTermSortUI();
    kickTermsLoad();
  }

  /* =====================================================================
     ⑤-3 💬 문제 풀이 인라인 용어 → 바텀시트 팝업
          · terms-1000.json 로드 후 문제·해설 텍스트에서 핵심 용어를 찾아
            <button class="kf-term-link"> 로 감싼다 (긴 용어 우선 · 문제당 최대 7개)
          · 기존 빈칸·정답 토글(button/input) 내부는 건드리지 않는다
     ===================================================================== */
  var INLINE_MAX = 7;
  var INLINE_STOP = {
    '가격': 1, '감사': 1, '개시': 1, '결산': 1, '공모': 1, '대주': 1, '등록': 1, '분할': 1, '사모': 1,
    '상환': 1, '선취': 1, '수시': 1, '시가': 1, '시간': 1, '영업': 1, '유지': 1, '융자': 1, '인가': 1,
    '전환': 1, '정기': 1, '정상': 1, '종가': 1, '주석': 1, '중간': 1, '추가': 1, '투자': 1, '평탄': 1,
    '합병': 1, '행사': 1, '호가': 1, '환매': 1, '증권': 1
  };
  var inlineIndex = null;
  var sheetCurId = null;
  var sheetLastFocus = null;

  function buildInlineTermIndex() {
    var map = {}, seen = {};
    function add(str, id) {
      str = String(str == null ? '' : str).trim();
      if (!str) return;
      var low = str.toLowerCase();
      if (seen[low]) return;
      var ascii = /^[A-Za-z0-9&]+$/.test(str);
      if (ascii) { if (low.length < 3) return; }
      else if (low.replace(/\s/g, '').length < 2) return;
      if (INLINE_STOP[low]) return;
      seen[low] = 1;
      var first = low.charAt(0);
      if (!map[first]) map[first] = [];
      map[first].push({ s: str, low: low, id: id, len: low.length, ascii: ascii });
    }
    TERMS.forEach(function (x) {
      var base = x.t.replace(/\s*\([^)]*\)\s*$/, '').trim();
      add(base, x.id);
      if (base !== x.t) add(x.t, x.id);
      (x.aliases || []).forEach(function (a) { add(a, x.id); });
    });
    Object.keys(map).forEach(function (k) { map[k].sort(function (a, b) { return b.len - a.len; }); });
    inlineIndex = map;
  }

  function findInlineMatches(text) {
    var out = [];
    if (!inlineIndex || !text) return out;
    var low = text.toLowerCase();
    var i = 0, n = low.length;
    while (i < n) {
      var arr = inlineIndex[low.charAt(i)];
      if (!arr) { i++; continue; }
      var hit = null;
      for (var k = 0; k < arr.length; k++) {
        var c = arr[k];
        if (i + c.len > n) continue;
        if (low.substr(i, c.len) !== c.low) continue;
        if (c.ascii) {
          var before = i > 0 ? low.charAt(i - 1) : '';
          var after = i + c.len < n ? low.charAt(i + c.len) : '';
          if (/[a-z0-9]/.test(before) || /[a-z0-9]/.test(after)) continue;
        }
        hit = c; break;
      }
      if (hit) { out.push({ start: i, end: i + hit.len, id: hit.id, len: hit.len }); i += hit.len; }
      else i++;
    }
    return out;
  }

  function collectTextNodes(root) {
    var nodes = [];
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null, false);
    var nd;
    while ((nd = walker.nextNode())) {
      if (!nd.nodeValue || !nd.nodeValue.trim()) continue;
      var p = nd.parentNode;
      if (!p) continue;
      if (p.closest && p.closest('button, input, textarea, select, script, style, a, .kf-term-link, .bslot, .bq-ref, .bq-hint')) continue;
      nodes.push(nd);
    }
    return nodes;
  }

  function termifyCard(card) {
    if (!card || !inlineIndex) return;
    var roots = [];
    if (card.classList.contains('bq')) {
      var qt = card.querySelector('.bq-text'), ex = card.querySelector('.bq-ex');
      if (qt) roots.push(qt);
      if (ex) roots.push(ex);
    } else if (card.classList.contains('pq')) {
      var pq = card.querySelector('.pq-q');
      if (pq) roots.push(pq);
    }
    if (!roots.length) return;
    var cands = [];
    roots.forEach(function (root) {
      var tns = collectTextNodes(root);
      tns.forEach(function (tn) {
        var ms = findInlineMatches(tn.nodeValue);
        for (var i = 0; i < ms.length; i++) cands.push({ node: tn, start: ms[i].start, end: ms[i].end, id: ms[i].id, len: ms[i].len });
      });
    });
    if (!cands.length) return;
    cands.sort(function (a, b) { return b.len - a.len || a.start - b.start; });
    var usedId = {}, usedSpanByNode = [], chosen = [];
    for (var i = 0; i < cands.length && chosen.length < INLINE_MAX; i++) {
      var c = cands[i];
      if (usedId[c.id]) continue;
      var overlap = false;
      for (var j = 0; j < chosen.length; j++) {
        var o = chosen[j];
        if (o.node === c.node && c.start < o.end && o.start < c.end) { overlap = true; break; }
      }
      if (overlap) continue;
      usedId[c.id] = 1;
      chosen.push(c);
    }
    var byNode = [];
    chosen.forEach(function (c) {
      var slot = null;
      for (var i = 0; i < byNode.length; i++) if (byNode[i].node === c.node) slot = byNode[i];
      if (!slot) { slot = { node: c.node, ms: [] }; byNode.push(slot); }
      slot.ms.push(c);
    });
    byNode.forEach(function (slot) {
      var node = slot.node;
      var text = node.nodeValue;
      var frag = document.createDocumentFragment();
      var last = 0;
      slot.ms.sort(function (a, b) { return a.start - b.start; });
      slot.ms.forEach(function (m) {
        if (m.start > last) frag.appendChild(document.createTextNode(text.slice(last, m.start)));
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'kf-term-link';
        b.setAttribute('data-term-id', m.id);
        b.setAttribute('aria-label', '용어 설명 보기: ' + text.slice(m.start, m.end));
        b.textContent = text.slice(m.start, m.end);
        frag.appendChild(b);
        last = m.end;
      });
      if (last < text.length) frag.appendChild(document.createTextNode(text.slice(last)));
      if (node.parentNode) node.parentNode.replaceChild(frag, node);
    });
  }

  function termifyAll() {
    if (!termsReady || !inlineIndex) return;
    var cards = document.querySelectorAll('#blankList .bq, #predList .pq');
    for (var i = 0; i < cards.length; i++) termifyCard(cards[i]);
  }

  function openTermSheet(id) {
    var x = TERM_BY_ID[id];
    if (!x) return;
    var ov = $('kfTermSheet');
    if (!ov) return;
    sheetCurId = id;
    sheetLastFocus = document.activeElement;
    var chip = $('kfSheetSubj');
    if (chip) { chip.className = 'bq-chip ' + x.s; chip.textContent = SUBJ[x.s].icon + ' ' + SUBJ[x.s].name; }
    var tag = $('kfSheetTag'); if (tag) tag.textContent = x.area || '';
    var ref = $('kfSheetRef'); if (ref) ref.textContent = '📘 #' + x.ref;
    var nm = $('kfSheetTerm'); if (nm) nm.textContent = x.t;
    var ab = $('kfSheetAbbr'); if (ab) { ab.textContent = x.en || ''; ab.hidden = !x.en; }
    var df = $('kfSheetDef'); if (df) df.textContent = x.def || '';
    var fb = $('kfSheetFormula'), ft = $('kfSheetFormulaTxt');
    if (fb) { if (x.formula) { fb.hidden = false; if (ft) ft.textContent = x.formula; } else fb.hidden = true; }
    var tb = $('kfSheetTrap'), tt = $('kfSheetTrapTxt');
    if (tb) { if (x.trap) { tb.hidden = false; if (tt) tt.textContent = x.trap; } else tb.hidden = true; }
    var db = $('kfSheetDict'); if (db) db.setAttribute('data-term-id', id);
    ov.hidden = false;
    document.body.classList.add('kf-sheet-open');
    window.requestAnimationFrame(function () { ov.classList.add('show'); });
    try { $('kfSheetClose').focus({ preventScroll: true }); } catch (e) {}
  }

  function closeTermSheet() {
    var ov = $('kfTermSheet');
    if (!ov || ov.hidden) return;
    ov.classList.remove('show');
    document.body.classList.remove('kf-sheet-open');
    window.setTimeout(function () { if (!ov.classList.contains('show')) ov.hidden = true; }, 180);
    sheetCurId = null;
    if (sheetLastFocus && sheetLastFocus.focus) { try { sheetLastFocus.focus({ preventScroll: true }); } catch (e) {} }
  }

  function showTermInDictionary(id) {
    var x = TERM_BY_ID[id];
    if (!x) return;
    closeTermSheet();
    if (currentView !== 'learn') openLearn('terms');
    var tab = $('lmTabTerms');
    if (tab && tab.getAttribute('aria-selected') !== 'true') { try { tab.click(); } catch (e) {} }
    ts.shuffle = false; ts.sort = 'subject';
    termFilter = 'all'; termQuery = x.t; termShown = TERM_PAGE;
    saveTs();
    var inp = $('termSearch'); if (inp) inp.value = x.t;
    var clr = $('termSearchClear'); if (clr) clr.classList.add('show');
    var chips = document.querySelectorAll('#termFilters .chip');
    for (var i = 0; i < chips.length; i++) chips[i].classList.toggle('on', chips[i].getAttribute('data-tfilter') === 'all');
    applyTermSortUI();
    renderTermList();
    termOpen[id] = true;
    var card = document.querySelector('#termList .tcard[data-tid="' + id + '"]');
    if (card) {
      card.classList.add('open');
      var btn = card.querySelector('.tc-front'); if (btn) btn.setAttribute('aria-expanded', 'true');
      try { card.scrollIntoView({ block: 'start' }); } catch (e) {}
    } else {
      var sec = $('termsSec'); if (sec) { try { sec.scrollIntoView({ block: 'start' }); } catch (e) {} }
    }
    toast('📖 사전에서 열었습니다 — ' + x.t, 1800);
  }

  function initTermSheet() {
    document.addEventListener('click', function (e) {
      var a = e.target && e.target.closest ? e.target.closest('.kf-term-link') : null;
      if (!a) return;
      var id = a.getAttribute('data-term-id');
      if (!id || !TERM_BY_ID[id]) return;
      e.preventDefault();
      openTermSheet(id);
    });
    var ov = $('kfTermSheet');
    if (ov) ov.addEventListener('click', function (e) {
      if (e.target === ov || (e.target && e.target.id === 'kfSheetOv')) closeTermSheet();
    });
    var x1 = $('kfSheetClose'), x2 = $('kfSheetClose2');
    if (x1) x1.addEventListener('click', closeTermSheet);
    if (x2) x2.addEventListener('click', closeTermSheet);
    var db = $('kfSheetDict');
    if (db) db.addEventListener('click', function () {
      var id = db.getAttribute('data-term-id');
      if (id) showTermInDictionary(id);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && sheetCurId) closeTermSheet();
    });
  }

  /* =====================================================================
     ⑤-4 🏢 금융권 지점·연수팀 단체(10인+) 패키지 문의 — 배너 · 모달 · 문구 복사
     ===================================================================== */
  function groupInqText() {
    return [
      '[금융자격증4종 합격 캠퍼스] 금융권 지점·연수팀 단체(10인+) 수강 문의',
      '· 기관/지점명 : ',
      '· 담당자 : ',
      '· 응시 인원(10인 이상) : ',
      '· 준비 자격 : (예: 펀드투자권유대행인 · 증권투자권유자문인력 · 투자자산운용사)',
      '· 희망 시작일 : ',
      '',
      '안녕하세요. 금융자격증4종 합격 캠퍼스 단체(10인+) 패키지를 문의드립니다.',
      '· 구성 : 15회/20회 모의고사 · 3과목 요약집 · 전용 코드 일괄 발급 · 웹앱 맞춤 견적',
      '· 연락처 : 061-684-2220 · etf21@naver.com'
    ].join('\n');
  }

  function openGroupInq() {
    var ov = $('groupInqOv');
    if (!ov) return;
    ov.hidden = false;
    document.body.classList.add('kf-sheet-open');
    var note = $('groupInqCopyNote'); if (note) note.textContent = '';
    try { $('groupInqClose').focus({ preventScroll: true }); } catch (e) {}
  }
  function closeGroupInq() {
    var ov = $('groupInqOv');
    if (!ov || ov.hidden) return;
    ov.hidden = true;
    document.body.classList.remove('kf-sheet-open');
  }

  function initGroupInquiry() {
    var btn = $('groupBannerBtn');
    if (btn) btn.addEventListener('click', openGroupInq);
    var ov = $('groupInqOv');
    if (ov) ov.addEventListener('click', function (e) { if (e.target === ov) closeGroupInq(); });
    var x = $('groupInqClose');
    if (x) x.addEventListener('click', closeGroupInq);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeGroupInq(); });
    var cp = $('groupInqCopy');
    if (cp) cp.addEventListener('click', function () {
      copyText(groupInqText(), function (ok) {
        var note = $('groupInqCopyNote');
        if (note) note.textContent = ok ? '✅ 단체 문의 문구를 복사했습니다 — 문자·메일·카톡에 붙여넣어 보내 주세요.' : '⚠️ 복사가 막혔습니다 — 길게 눌러 직접 복사해 주세요.';
        toast(ok ? '📋 단체 문의 문구 복사 완료' : '⚠️ 복사가 막혔습니다', 3000);
      });
    });
  }

  /* 학습 모드 전환 탭 — 기본 선택: 🗂️ 금융용어 터치 카드(사전) */
  function initLearnModes() {
    var tabs = Array.prototype.slice.call(document.querySelectorAll('#learnModes .lm-tab'));
    if (!tabs.length) return;
    function select(tab, focus) {
      tabs.forEach(function (t) {
        var on = t === tab;
        t.classList.toggle('on', on);
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        t.tabIndex = on ? 0 : -1;
        var panel = $(t.getAttribute('aria-controls'));
        if (panel) panel.hidden = !on;
      });
      if (focus) { try { tab.focus(); } catch (e) {} }
      if (currentView === 'learn' && !learnSelecting) onLearnTabChange(tab.id === 'lmTabBlank' ? 'blank' : 'terms');
    }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { select(t, false); });
      t.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          e.preventDefault();
          var n = (i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length;
          select(tabs[n], true);
        }
      });
    });
    var first = document.querySelector('#learnModes .lm-tab[aria-selected="true"]') || tabs[0];
    select(first, false);
  }


  /* =====================================================================
     ⑥ D-DAY · 목표 카운터
     ===================================================================== */
  var goalState = readJSON(GOAL_KEY, null) || { v: 1, goal: '' };
  function findGoal(id) { for (var i = 0; i < GOALS.length; i++) if (GOALS[i].id === id) return GOALS[i]; return null; }
  function goalList() {
    if (!certMode) return GOALS;
    return GOALS.filter(function (g) { return g.cert === certMode; });
  }
  function defaultGoal(list) {
    list = list || GOALS;
    for (var i = 0; i < list.length; i++) if ((daysLeft(list[i].date) || -1) >= 0) return list[i];
    return list[0];
  }
  function renderGoal() {
    var sel = $('goalExam');
    if (!sel) return;
    var list = goalList();
    var scope = certMode || 'all';
    if (sel.getAttribute('data-goal-scope') !== scope) {
      var html = '';
      list.forEach(function (g) { html += '<option value="' + g.id + '">' + esc(g.label) + ' · ' + g.date + '</option>'; });
      sel.innerHTML = html;
      sel.setAttribute('data-goal-scope', scope);
    }
    var cur = findGoal(goalState.goal);
    if (!cur || list.indexOf(cur) < 0) cur = defaultGoal(list);
    if (!certMode) goalState.goal = cur.id;
    sel.value = cur.id;
    var dl = daysLeft(cur.date);
    var dd = $('goalDday'), nm = $('goalExamName'), daily = $('goalDaily');
    if (dd) {
      if (dl == null) dd.textContent = '—';
      else if (dl > 0) dd.textContent = 'D-' + dl;
      else if (dl === 0) dd.textContent = 'D-DAY';
      else dd.textContent = 'D+' + Math.abs(dl);
    }
    if (nm) nm.textContent = cur.label + ' · ' + cur.date;
    if (daily) {
      var totalB = certMode ? 15 : BLANKS.length;
      if (dl != null && dl > 0) {
        var perDay = Math.max(1, Math.ceil(totalB / dl));
        daily.textContent = '남은 ' + dl + '일 · 하루 ' + perDay + '문항이면 ' + totalB + '문항 1회독 (하루 10문항이면 ' + Math.max(1, Math.ceil(totalB / 10)) + '일이면 1회독)';
      } else if (dl === 0) {
        daily.textContent = '오늘이 시험일입니다. 그동안 외운 문항과 오답 복습을 마지막으로 확인하세요.';
      } else {
        daily.textContent = '시험일이 지났습니다 — 다음 회차 일정은 금융투자협회 자격시험센터 공고를 확인하세요.';
      }
    }
    updateGoalToday();
  }
  function updateGoalToday() {
    var el = $('goalToday');
    if (!el) return;
    var list = goalList();
    var cur = findGoal(goalState.goal);
    if (!cur || list.indexOf(cur) < 0) cur = defaultGoal(list);
    var dl = daysLeft(cur.date);
    var totalB = certMode ? 15 : BLANKS.length;
    var perDay = (dl != null && dl > 0) ? Math.max(1, Math.ceil(totalB / dl)) : 1;
    var done = todayCount();
    el.textContent = '오늘 확인한 문항 ' + done + ' / 목표 ' + perDay + '문항' + (done >= perDay ? ' · ✅ 오늘 목표 달성!' : '');
  }
  function initGoal() {
    var sel = $('goalExam');
    if (sel) sel.addEventListener('change', function () {
      goalState.goal = sel.value; writeJSON(GOAL_KEY, goalState); renderGoal();
    });
    renderGoal();
  }

  /* =====================================================================
     ⑦ 자격증별 합격 예측시스템 — 무료 100문제 진단 / 유료 정밀 300문제 (predict300-meta.js · predict300-ui.js 별도 모듈)
        · 기존 12문항 예측 보드 → 자체 제작 100문항 게임 보드로 전면 교체 (2026-12-29)
        · app.js 는 자격증 독립 모드(certMode)와 UI 모듈을 연결하는 얇은 브리지만 담당
     ===================================================================== */
  function renderPred() {
    if (window.KOFIA_PREDICT100_UI && window.KOFIA_PREDICT100_UI.syncCert) {
      window.KOFIA_PREDICT100_UI.syncCert(certMode);
    }
  }
  function initPredict() {
    if (window.KOFIA_PREDICT100_UI && window.KOFIA_PREDICT100_UI.init) {
      window.KOFIA_PREDICT100_UI.init();
    }
  }

  /* =====================================================================
     ⑧ 유료 구독 · 수강 코드(KF-XXXX-XXXX) · 관리자 모드
     ===================================================================== */
  var PIN_SALT = 'wangpro:umilynn:adm:v1:';
  var PIN_SHA = '7ccfec0d089b74a0f63b477745aea5f445a8f75c76c92fa1d3c3837bfe964aa4';
  var ADM_SS = 'WANGPRO_KOFIA_ADMIN';
  var KEY_CUST = 'kofia.admin.customers.v1';
  var KEY_CODE = 'kofia.admin.codes.v1';
  var KEY_OPEN = 'kofia.paid.unlock.v1';
  var SEASON_END = '2027-12-31';
  var PRODUCTS = [
    { id: 's3s', label: '단과 시즌권 — 펀드·증권·파생 49,000원', name: '단과 시즌권(3종)', days: 0, fixed: SEASON_END },
    { id: 's4s', label: '단과 시즌권 — 투자자산운용사 79,000원', name: '단과 시즌권(투운사)', days: 0, fixed: SEASON_END },
    { id: 't3', label: '3종 통합 시즌권 — 펀드·증권·파생 99,000원', name: '3종 통합 시즌권', days: 0, fixed: SEASON_END },
    { id: 'all', label: '전 4종 올인원 시즌권 149,000원', name: '전 4종 올인원 시즌권', days: 0, fixed: SEASON_END },
    { id: 'pdf_b3', label: '합격요약집 PDF — 펀드·증권·파생 19,000원', name: '합격요약집 PDF(3종)', days: 30 },
    { id: 'pdf_m3', label: '실전모의고사 PDF — 펀드·증권·파생 29,000원', name: '실전모의고사 PDF(3종)', days: 30 },
    { id: 'pdf_b4', label: '합격요약집 PDF — 투자자산운용사 29,000원', name: '합격요약집 PDF(투운사)', days: 30 },
    { id: 'pdf_m4', label: '실전모의고사 PDF — 투자자산운용사 39,000원', name: '실전모의고사 PDF(투운사)', days: 30 }
  ];
  var admOn = false, admFails = 0, admLockUntil = 0;
  var custExpireTouched = false, codeExpireTouched = false;

  function productOf(id) {
    for (var i = 0; i < PRODUCTS.length; i++) if (PRODUCTS[i].id === id) return PRODUCTS[i];
    return PRODUCTS[0];
  }

  /* SHA-256 (관리자 PIN 해시 — 평문 PIN 저장 없음) */
  var sha256hex = (function () {
    var K = [
      0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
      0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
      0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
      0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
      0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
      0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
      0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
      0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
    ];
    function rotr(x, n) { return ((x >>> n) | (x << (32 - n))) >>> 0; }
    return function (str) {
      var bytes = [], i, c, c2, cp;
      str = String(str == null ? '' : str);
      for (i = 0; i < str.length; i++) {
        c = str.charCodeAt(i);
        if (c < 0x80) bytes.push(c);
        else if (c < 0x800) bytes.push(0xC0 | (c >> 6), 0x80 | (c & 63));
        else if (c < 0xD800 || c >= 0xE000) bytes.push(0xE0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
        else {
          i++; c2 = str.charCodeAt(i);
          cp = 0x10000 + ((c & 0x3FF) << 10) + (c2 & 0x3FF);
          bytes.push(0xF0 | (cp >> 18), 0x80 | ((cp >> 12) & 63), 0x80 | ((cp >> 6) & 63), 0x80 | (cp & 63));
        }
      }
      var len = bytes.length, bitLen = len * 8;
      var hi = Math.floor(bitLen / 4294967296), lo = (bitLen % 4294967296) >>> 0;
      bytes.push(0x80);
      while (bytes.length % 64 !== 56) bytes.push(0);
      bytes.push((hi >>> 24) & 255, (hi >>> 16) & 255, (hi >>> 8) & 255, hi & 255);
      bytes.push((lo >>> 24) & 255, (lo >>> 16) & 255, (lo >>> 8) & 255, lo & 255);
      var H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
      var W = [], t, off, s0, s1, S0, S1, ch, mj, t1, t2, a, b, cc, d, e, f, g, h;
      for (off = 0; off < bytes.length; off += 64) {
        for (t = 0; t < 16; t++) {
          W[t] = ((bytes[off + t * 4] << 24) | (bytes[off + t * 4 + 1] << 16) |
                  (bytes[off + t * 4 + 2] << 8) | bytes[off + t * 4 + 3]) >>> 0;
        }
        for (t = 16; t < 64; t++) {
          s0 = (rotr(W[t - 15], 7) ^ rotr(W[t - 15], 18) ^ (W[t - 15] >>> 3)) >>> 0;
          s1 = (rotr(W[t - 2], 17) ^ rotr(W[t - 2], 19) ^ (W[t - 2] >>> 10)) >>> 0;
          W[t] = (W[t - 16] + s0 + W[t - 7] + s1) >>> 0;
        }
        a = H[0]; b = H[1]; cc = H[2]; d = H[3]; e = H[4]; f = H[5]; g = H[6]; h = H[7];
        for (t = 0; t < 64; t++) {
          S1 = (rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)) >>> 0;
          ch = ((e & f) ^ ((~e) & g)) >>> 0;
          t1 = (h + S1 + ch + K[t] + W[t]) >>> 0;
          S0 = (rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)) >>> 0;
          mj = ((a & b) ^ (a & cc) ^ (b & cc)) >>> 0;
          t2 = (S0 + mj) >>> 0;
          h = g; g = f; f = e; e = (d + t1) >>> 0; d = cc; cc = b; b = a; a = (t1 + t2) >>> 0;
        }
        H[0] = (H[0] + a) >>> 0; H[1] = (H[1] + b) >>> 0; H[2] = (H[2] + cc) >>> 0; H[3] = (H[3] + d) >>> 0;
        H[4] = (H[4] + e) >>> 0; H[5] = (H[5] + f) >>> 0; H[6] = (H[6] + g) >>> 0; H[7] = (H[7] + h) >>> 0;
      }
      var out = '';
      for (i = 0; i < 8; i++) out += ('00000000' + H[i].toString(16)).slice(-8);
      return out;
    };
  })();

  function readList(key) {
    var o = readJSON(key, null);
    return (o && Array.isArray(o.items)) ? o : { v: 1, items: [] };
  }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  /* 유료 콘텐츠 열림 상태 */
  function readOpen() { var o = readJSON(KEY_OPEN, null); return (o && o.on) ? o : null; }
  function activeOpen() {
    var o = readOpen();
    if (!o) return null;
    if (o.until) { var dl = daysLeft(o.until); if (dl != null && dl < 0) { try { localStorage.removeItem(KEY_OPEN); } catch (e) {} return null; } }
    return o;
  }
  function setOpen(o) { writeJSON(KEY_OPEN, o); }
  function clearOpen() { try { localStorage.removeItem(KEY_OPEN); } catch (e) {} }

  function renderPaidUI() {
    var u = activeOpen();
    var bar = $('paidOpenBar'), box = $('paidUnlockedBox'), txt = $('paidOpenTxt'), until = $('paidUnlockUntil');
    if (u) {
      if (bar) bar.hidden = false;
      if (box) box.hidden = false;
      var suffix = u.source === 'admin' ? ' · 관리자 미리보기' : '';
      if (txt) txt.textContent = '✅ 유료 콘텐츠 열림 · 만료 ' + u.until + suffix;
      if (until) until.textContent = '만료 ' + u.until + suffix;
    } else {
      if (bar) bar.hidden = true;
      if (box) box.hidden = true;
    }
    var sw = $('kofiaAdmPreview'), swTxt = $('kofiaAdmPreviewTxt');
    if (sw) {
      sw.classList.toggle('on', !!u);
      sw.setAttribute('aria-checked', u ? 'true' : 'false');
    }
    if (swTxt) swTxt.textContent = u ? '열림' : '잠금';
  }

  /* 고객 상태 */
  function statusOfExpire(expire) {
    var dl = daysLeft(expire);
    if (dl == null) return { key: 'ok', label: '이용중', dl: null };
    if (dl < 0) return { key: 'bad', label: '만료', dl: dl };
    if (dl <= 7) return { key: 'warn', label: '만료임박', dl: dl };
    return { key: 'ok', label: '이용중', dl: dl };
  }

  function renderCust() {
    var st = readList(KEY_CUST);
    var items = st.items.slice().sort(function (a, b) {
      return String(a.expire || '9999-99-99').localeCompare(String(b.expire || '9999-99-99')) ||
             String(b.createdAt || '').localeCompare(String(a.createdAt || ''));
    });
    var total = items.length, active = 0, soon = 0;
    for (var i = 0; i < items.length; i++) {
      var s0 = statusOfExpire(items[i].expire);
      if (s0.key !== 'bad') active++;
      if (s0.key === 'warn') soon++;
    }
    var sum = $('kofiaCustSum');
    if (sum) sum.textContent = '전체 ' + total + '명 · 이용중 ' + active + '명 · 만료임박(7일내) ' + soon + '명';
    var list = $('kofiaCustList');
    if (!list) return;
    while (list.firstChild) list.removeChild(list.firstChild);
    if (!items.length) {
      list.appendChild(el('p', 'uadm-empty', '등록된 고객이 없습니다. 위 [➕ 고객 등록]으로 첫 고객을 추가하세요. (입금 확인 후 이름 · 상품 · 만료일만 적으면 됩니다)'));
      return;
    }
    for (var j = 0; j < items.length; j++) {
      var c = items[j], s = statusOfExpire(c.expire);
      var row = el('div', 'uadm-row' + (s.key === 'bad' ? ' exp' : ''));
      var main = el('div', 'uadm-rowmain');
      var top = el('div', 'uadm-rowtop');
      top.appendChild(el('b', 'uadm-name', c.name || '(이름 없음)'));
      top.appendChild(el('span', 'uadm-badge ' + s.key, s.label));
      if (c.productLabel) top.appendChild(el('span', 'uadm-prod', c.productLabel));
      main.appendChild(top);
      var meta = [];
      if (c.contact) meta.push('연락처 ' + c.contact);
      if (c.paid) meta.push('입금 ' + c.paid);
      if (c.expire) meta.push('만료 ' + c.expire + (s.dl == null ? '' : (s.dl >= 0 ? ' (D-' + s.dl + ')' : ' (' + Math.abs(s.dl) + '일 경과)')));
      main.appendChild(el('div', 'uadm-meta', meta.join(' · ') || '—'));
      if (c.memo) main.appendChild(el('div', 'uadm-memo', '메모 · ' + c.memo));
      row.appendChild(main);
      var btns = el('div', 'uadm-rowbtns');
      var b1 = el('button', 'uadm-btn sm gold', '🔓 코드 발급');
      b1.type = 'button'; b1.setAttribute('data-cust-code', c.id);
      var b2 = el('button', 'uadm-btn sm danger', '🗑 삭제');
      b2.type = 'button'; b2.setAttribute('data-cust-del', c.id);
      btns.appendChild(b1); btns.appendChild(b2);
      row.appendChild(btns);
      list.appendChild(row);
    }
  }

  function renderCodes() {
    var st = readList(KEY_CODE);
    var list = $('kofiaCodeList');
    if (!list) return;
    while (list.firstChild) list.removeChild(list.firstChild);
    if (!st.items.length) {
      list.appendChild(el('p', 'uadm-empty', '발급한 수강 코드가 없습니다. 위 [🎲 코드 발급]으로 코드를 만들면 여기에 표시됩니다.'));
      return;
    }
    for (var i = st.items.length - 1; i >= 0; i--) {
      var cd = st.items[i];
      var dl = daysLeft(cd.expire);
      var expired = dl != null && dl < 0;
      var bcls = expired ? 'bad' : (dl != null && dl <= 7 ? 'warn' : 'ok');
      var blbl = expired ? '만료' : (dl != null && dl <= 7 ? '만료임박' : '사용 가능');
      var row = el('div', 'uadm-row' + (expired ? ' exp' : ''));
      var main = el('div', 'uadm-rowmain');
      var top = el('div', 'uadm-rowtop');
      top.appendChild(el('span', 'uadm-code', cd.code));
      top.appendChild(el('span', 'uadm-badge ' + bcls, blbl));
      if (cd.productLabel) top.appendChild(el('span', 'uadm-prod', cd.productLabel));
      main.appendChild(top);
      main.appendChild(el('div', 'uadm-meta', '만료 ' + cd.expire + ' · 발급 ' + String(cd.createdAt || '').slice(0, 10) + (cd.holder ? ' · 대상 ' + cd.holder : '')));
      row.appendChild(main);
      var btns = el('div', 'uadm-rowbtns');
      var b1 = el('button', 'uadm-btn sm dark', '📋 고객 안내 문자 복사');
      b1.type = 'button'; b1.setAttribute('data-code-copy', cd.code);
      var b2 = el('button', 'uadm-btn sm danger', '🗑 폐기');
      b2.type = 'button'; b2.setAttribute('data-code-del', cd.code);
      btns.appendChild(b1); btns.appendChild(b2);
      row.appendChild(btns);
      list.appendChild(row);
    }
  }

  function guideText(cd) {
    var lines = [];
    lines.push('[금융자격증4종 합격 캠퍼스] 유료 콘텐츠 수강 코드 안내');
    lines.push('');
    lines.push('· 수강 코드 : ' + cd.code);
    if (cd.productLabel) lines.push('· 상품 : ' + cd.productLabel);
    lines.push('· 이용 만료일 : ' + cd.expire + '까지');
    lines.push('');
    lines.push('사용 방법');
    lines.push('1) https://wangpro.kr/kofia/#paidPlans 접속');
    lines.push("2) '🔓 이미 결제하셨나요? 수강 코드 입력' 칸에 위 코드 입력");
    lines.push('3) 이 브라우저에서 유료 콘텐츠가 열립니다');
    lines.push('');
    lines.push('※ 코드는 본인만 사용해 주세요. 문의는 안내드린 채널로 답장 주세요.');
    return lines.join('\n');
  }

  var ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  function randChars(n) {
    var out = '', arr = new Uint32Array(n), i;
    try { window.crypto.getRandomValues(arr); } catch (e) { for (i = 0; i < n; i++) arr[i] = Math.floor(Math.random() * 4294967296); }
    for (i = 0; i < n; i++) out += ALPHA.charAt(arr[i] % ALPHA.length);
    return out;
  }
  function uniqueCode(st) {
    for (var t = 0; t < 20; t++) {
      var c = 'KF-' + randChars(4) + '-' + randChars(4), dup = false;
      for (var i = 0; i < st.items.length; i++) if (st.items[i].code === c) dup = true;
      if (!dup) return c;
    }
    return 'KF-' + randChars(4) + '-' + randChars(4);
  }
  function issueCode(productId, expire, holder) {
    var st = readList(KEY_CODE);
    var p = productOf(productId);
    var ex = expire || (p.fixed ? p.fixed : addDaysYmd(kstToday(), p.days || 30));
    var cd = { code: uniqueCode(st), productId: p.id, productLabel: p.label, expire: ex, holder: holder || '', createdAt: new Date().toISOString() };
    st.items.push(cd);
    writeJSON(KEY_CODE, st);
    renderCodes();
    return cd;
  }

  function syncCustExpire(force) {
    var ex = $('kofiaCustExpire');
    if (!ex) return;
    if (!force && custExpireTouched) return;
    var paid = ($('kofiaCustPaid') && $('kofiaCustPaid').value) || kstToday();
    var p = productOf($('kofiaCustProduct') ? $('kofiaCustProduct').value : 'm1');
    ex.value = p.fixed ? p.fixed : addDaysYmd(paid, p.days || 30);
  }
  function syncCodeExpire(force) {
    var ex = $('kofiaCodeExpire');
    if (!ex) return;
    if (!force && codeExpireTouched) return;
    var p = productOf($('kofiaCodeProduct') ? $('kofiaCodeProduct').value : 'm1');
    ex.value = p.fixed ? p.fixed : addDaysYmd(kstToday(), p.days || 30);
  }
  function ensureDefaults() {
    var pd = $('kofiaCustPaid'); if (pd && !pd.value) pd.value = kstToday();
    var ce = $('kofiaCustExpire'); if (ce && !ce.value) syncCustExpire(true);
    var ke = $('kofiaCodeExpire'); if (ke && !ke.value) syncCodeExpire(true);
  }
  function fillProductSelects() {
    var html = '';
    PRODUCTS.forEach(function (p) { html += '<option value="' + p.id + '">' + esc(p.label) + '</option>'; });
    var a = $('kofiaCustProduct'); if (a && !a.options.length) a.innerHTML = html;
    var b = $('kofiaCodeProduct'); if (b && !b.options.length) b.innerHTML = html;
  }

  function addCustomer() {
    var nameEl = $('kofiaCustName'), msg = $('kofiaCustAddMsg');
    if (!nameEl || !msg) return;
    var name = String(nameEl.value || '').trim();
    if (!name) { msg.className = 'uadm-msg err'; msg.textContent = '이름은 필수입니다.'; try { nameEl.focus(); } catch (e) {} return; }
    var paid = ($('kofiaCustPaid').value || kstToday());
    var p = productOf($('kofiaCustProduct').value);
    var expire = $('kofiaCustExpire').value || (p.fixed ? p.fixed : addDaysYmd(paid, p.days || 30));
    var st = readList(KEY_CUST);
    st.items.push({
      id: 'c' + Date.now().toString(36) + Math.floor(Math.random() * 46656).toString(36),
      name: name,
      contact: String($('kofiaCustContact').value || '').trim(),
      productId: p.id, productLabel: p.label,
      paid: paid, expire: expire,
      memo: String($('kofiaCustMemo').value || '').trim(),
      createdAt: new Date().toISOString()
    });
    writeJSON(KEY_CUST, st);
    nameEl.value = ''; $('kofiaCustContact').value = ''; $('kofiaCustMemo').value = '';
    custExpireTouched = false; syncCustExpire(true);
    msg.className = 'uadm-msg';
    msg.textContent = '✅ ' + name + ' 님(' + p.label + ' · 만료 ' + expire + ') 등록 완료';
    renderCust();
    toast('👥 고객 등록 완료 · ' + name + ' (' + p.label + ')');
  }
  function tsvCell(v) { return String(v == null ? '' : v).replace(/[\t\r\n]+/g, ' ').trim(); }
  function custTsv() {
    var st = readList(KEY_CUST), msg = $('kofiaCustMsg');
    if (!st.items.length) { if (msg) { msg.className = 'uadm-msg err'; msg.textContent = '복사할 고객이 없습니다.'; } return; }
    var rows = ['이름\t연락처\t상품\t입금일\t만료일\t상태\t메모'];
    st.items.forEach(function (c) {
      rows.push([tsvCell(c.name), tsvCell(c.contact), tsvCell(c.productLabel), tsvCell(c.paid), tsvCell(c.expire), tsvCell(statusOfExpire(c.expire).label), tsvCell(c.memo)].join('\t'));
    });
    copyText(rows.join('\n'), function (ok) {
      if (msg) { msg.className = 'uadm-msg' + (ok ? '' : ' err'); msg.textContent = ok ? '📋 TSV 복사 완료 — ' + st.items.length + '명 (구글 시트 A1에 붙여넣기)' : '⚠️ 복사가 막혔습니다 — 다시 눌러 주세요'; }
      toast(ok ? '📋 고객 ' + st.items.length + '명 TSV 복사 완료 — 시트에 붙여넣기' : '⚠️ 복사 실패', 3200);
    });
  }
  function delCustomer(id) {
    var st = readList(KEY_CUST), c = null;
    for (var i = 0; i < st.items.length; i++) if (st.items[i].id === id) c = st.items[i];
    if (!c) return;
    if (!window.confirm('‘' + (c.name || '고객') + '’ 님을 고객 목록에서 삭제할까요? (이 브라우저 기록에서만 지워집니다)')) return;
    st.items = st.items.filter(function (x) { return x.id !== id; });
    writeJSON(KEY_CUST, st);
    renderCust();
    var m = $('kofiaCustMsg');
    if (m) { m.className = 'uadm-msg'; m.textContent = '🗑 ' + (c.name || '고객') + ' 님 삭제 완료'; }
  }
  function issueForCustomer(id) {
    var st = readList(KEY_CUST), c = null;
    for (var i = 0; i < st.items.length; i++) if (st.items[i].id === id) c = st.items[i];
    if (!c) return;
    var cd = issueCode(c.productId, c.expire, c.name);
    var msg = $('kofiaCustMsg');
    if (msg) { msg.className = 'uadm-msg'; msg.textContent = '🔓 ' + c.name + ' 님 수강 코드 발급: ' + cd.code + ' — 아래 목록에서 [📋 고객 안내 문자 복사]'; }
    var cm = $('kofiaCodeMsg');
    if (cm) { cm.className = 'uadm-msg'; cm.textContent = '✅ ' + c.name + ' 님 코드 발급: ' + cd.code + ' (' + cd.productLabel + ' · 만료 ' + cd.expire + ')'; }
    toast('🔓 ' + c.name + ' 님 코드 발급 · ' + cd.code, 3200);
  }
  function genCode() {
    var cd = issueCode($('kofiaCodeProduct').value, $('kofiaCodeExpire').value || '');
    var m = $('kofiaCodeMsg');
    if (m) { m.className = 'uadm-msg'; m.textContent = '✅ 수강 코드 발급: ' + cd.code + ' (' + cd.productLabel + ' · 만료 ' + cd.expire + ') — 아래 목록에서 [📋 고객 안내 문자 복사]'; }
    toast('🎲 수강 코드 발급 · ' + cd.code, 3200);
  }
  function copyGuide(code) {
    var st = readList(KEY_CODE), cd = null;
    for (var i = 0; i < st.items.length; i++) if (st.items[i].code === code) cd = st.items[i];
    if (!cd) return;
    copyText(guideText(cd), function (ok) {
      var m = $('kofiaCodeMsg');
      if (m) { m.className = 'uadm-msg' + (ok ? '' : ' err'); m.textContent = ok ? '📋 고객 안내 문자 복사 완료 (' + code + ') — 문자·카톡에 붙여넣기' : '⚠️ 복사가 막혔습니다 — 다시 눌러 주세요'; }
      toast(ok ? '📋 고객 안내 문자 복사 완료 · ' + code : '⚠️ 복사 실패', 3200);
    });
  }
  function delCode(code) {
    var st = readList(KEY_CODE);
    if (!window.confirm('수강 코드 ' + code + ' 를 폐기할까요? (이 기기에서 더 이상 열 수 없습니다)')) return;
    st.items = st.items.filter(function (x) { return x.code !== code; });
    writeJSON(KEY_CODE, st);
    renderCodes();
    var m = $('kofiaCodeMsg');
    if (m) { m.className = 'uadm-msg'; m.textContent = '🗑 ' + code + ' 폐기 완료'; }
    var u = readOpen();
    if (u && u.code === code) { clearOpen(); renderPaidUI(); }
  }
  function togglePreview() {
    if (!admOn) return; /* PIN 통과 전에는 동작하지 않는다 */
    var u = activeOpen(), msg = $('kofiaAdmPreviewMsg');
    if (u) {
      clearOpen(); renderPaidUI();
      if (msg) { msg.className = 'uadm-msg'; msg.textContent = '🔒 이 브라우저에서 유료 콘텐츠를 잠갔습니다.'; }
      toast('🔒 유료 콘텐츠 잠금 (이 브라우저)');
    } else {
      setOpen({ on: true, until: SEASON_END, code: 'ADMIN-PREVIEW', productId: 'se', productLabel: '관리자 미리보기', source: 'admin' });
      renderPaidUI();
      if (msg) { msg.className = 'uadm-msg'; msg.textContent = '🔓 이 브라우저에서 유료 콘텐츠를 열었습니다 · 만료 ' + SEASON_END + ' (관리자 미리보기)'; }
      toast('🔓 유료 콘텐츠 열림 · 관리자 미리보기');
    }
  }

  /* 고객 측 수강 코드 검증 */
  function normCode(v) {
    var s = String(v == null ? '' : v).toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (s.indexOf('KF') === 0) s = s.slice(2);
    if (s.length !== 8) return '';
    return 'KF-' + s.slice(0, 4) + '-' + s.slice(4);
  }
  function applyCode() {
    var inp = $('paidCodeInput'), msg = $('paidCodeMsg');
    var c = normCode(inp ? inp.value : '');
    if (!c) {
      if (msg) { msg.className = 'plk-msg err'; msg.textContent = '코드 형식이 맞지 않습니다. 예: KF-AB12-CD34'; }
      return;
    }
    var st = readList(KEY_CODE), cd = null;
    for (var i = 0; i < st.items.length; i++) if (st.items[i].code === c) cd = st.items[i];
    if (!cd) {
      if (msg) { msg.className = 'plk-msg err'; msg.textContent = '이 브라우저에서 발급된 수강 코드와 일치하지 않습니다. 코드를 다시 확인해 주세요.'; }
      return;
    }
    var dl = daysLeft(cd.expire);
    if (dl != null && dl < 0) {
      if (msg) { msg.className = 'plk-msg err'; msg.textContent = '만료된 수강 코드입니다 (만료일 ' + cd.expire + ').'; }
      return;
    }
    setOpen({ on: true, until: cd.expire, code: cd.code, productId: cd.productId, productLabel: cd.productLabel, source: 'code' });
    renderPaidUI();
    if (msg) { msg.className = 'plk-msg'; msg.textContent = '✅ 유료 콘텐츠가 열렸습니다 · 만료 ' + cd.expire + ' — 위쪽 [유료 콘텐츠 열림] 안내를 확인하세요.'; }
    if (inp) inp.value = '';
    toast('🔓 유료 콘텐츠 열림 · 만료 ' + cd.expire, 3200);
  }
  function lockThisDevice() {
    clearOpen(); renderPaidUI();
    var msg = $('paidCodeMsg');
    if (msg) { msg.className = 'plk-msg'; msg.textContent = '🔒 이 기기에서 유료 콘텐츠를 다시 잠갔습니다.'; }
    toast('🔒 유료 콘텐츠 잠금 (이 기기)');
  }

  /* 관리자 모달 · PIN */
  function openPanel() {
    var ov = $('kofiaAdmOv');
    if (!ov) return;
    ov.hidden = false;
    document.body.style.overflow = 'hidden';
    ensureDefaults();
    renderCust();
    renderCodes();
    renderPaidUI();
  }
  function closePanel() {
    var ov = $('kofiaAdmOv');
    if (ov) ov.hidden = true;
    if (!admOn && $('kofiaAdmPinOv') && $('kofiaAdmPinOv').hidden) document.body.style.overflow = '';
  }
  function openPin() {
    if (admOn) { openPanel(); return; }
    var ov = $('kofiaAdmPinOv');
    if (!ov) return;
    ov.hidden = false;
    $('kofiaPinErr').textContent = '';
    $('kofiaPinInput').value = '';
    document.body.style.overflow = 'hidden';
    setTimeout(function () { try { $('kofiaPinInput').focus(); } catch (e) {} }, 30);
  }
  function closePin() {
    var ov = $('kofiaAdmPinOv');
    if (ov) ov.hidden = true;
    if (!admOn) document.body.style.overflow = '';
  }
  function tryPin() {
    var now = Date.now(), err = $('kofiaPinErr');
    if (now < admLockUntil) {
      err.textContent = '잠금 중입니다. ' + Math.ceil((admLockUntil - now) / 1000) + '초 뒤에 다시 시도해 주세요.';
      return;
    }
    var v = String($('kofiaPinInput').value || '').replace(/\D/g, '');
    if (v.length === 6 && sha256hex(PIN_SALT + v) === PIN_SHA) {
      admFails = 0;
      try { sessionStorage.setItem(ADM_SS, '1'); } catch (e) {}
      closePin();
      unlockAdmin(true);
      return;
    }
    admFails++;
    if (admFails >= 5) {
      admLockUntil = now + 60000; admFails = 0;
      err.textContent = '5회 틀렸습니다. 1분 동안 잠깁니다.';
    } else {
      err.textContent = '관리자 PIN이 맞지 않습니다. (' + admFails + '회)';
    }
    $('kofiaPinInput').value = '';
    try { $('kofiaPinInput').focus(); } catch (e) {}
  }
  function unlockAdmin(openNow) {
    admOn = true;
    if ($('kofiaAdmBtn')) $('kofiaAdmBtn').classList.add('on');
    if (openNow) openPanel();
  }
  function lockAdmin() {
    admOn = false;
    try { sessionStorage.removeItem(ADM_SS); } catch (e) {}
    if ($('kofiaAdmBtn')) $('kofiaAdmBtn').classList.remove('on');
    closePanel();
    document.body.style.overflow = '';
  }

  function initAdmin() {
    fillProductSelects();
    renderPaidUI();
    renderCust();
    renderCodes();

    if ($('kofiaAdmBtn')) $('kofiaAdmBtn').addEventListener('click', openPin);
    if ($('kofiaAdmClose')) $('kofiaAdmClose').addEventListener('click', closePanel);
    if ($('kofiaAdmLock')) $('kofiaAdmLock').addEventListener('click', lockAdmin);
    if ($('kofiaPinX')) $('kofiaPinX').addEventListener('click', closePin);
    if ($('kofiaPinCancel')) $('kofiaPinCancel').addEventListener('click', closePin);
    if ($('kofiaPinOk')) $('kofiaPinOk').addEventListener('click', tryPin);
    if ($('kofiaPinInput')) $('kofiaPinInput').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); tryPin(); } });
    if ($('kofiaAdmPinOv')) $('kofiaAdmPinOv').addEventListener('click', function (e) { if (e.target === $('kofiaAdmPinOv')) closePin(); });
    if ($('kofiaAdmOv')) $('kofiaAdmOv').addEventListener('click', function (e) { if (e.target === $('kofiaAdmOv')) closePanel(); });

    /* 2026-12-27 — 푸터 저작권 문구(금융자격증4종 합격 캠퍼스 · wangpro.kr/kofia/) 5회 연속 탭(2.5초 이내) → 관리자 PIN 모달 (화면 노출 버튼 0) */
    var copyTaps = [], COPY_TAP_NEED = 5, COPY_TAP_MS = 2500;
    document.addEventListener('click', function (e) {
      var tc = e.target && e.target.closest ? e.target.closest('.foot-copy') : null;
      if (!tc) return;
      var nowT = Date.now();
      copyTaps.push(nowT);
      copyTaps = copyTaps.filter(function (x) { return nowT - x <= COPY_TAP_MS; });
      if (copyTaps.length >= COPY_TAP_NEED) { copyTaps = []; openPin(); }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      if ($('kofiaAdmPinOv') && !$('kofiaAdmPinOv').hidden) closePin();
      else if ($('kofiaAdmOv') && !$('kofiaAdmOv').hidden) closePanel();
    });

    if ($('kofiaCustAdd')) $('kofiaCustAdd').addEventListener('click', addCustomer);
    if ($('kofiaCustTsv')) $('kofiaCustTsv').addEventListener('click', custTsv);
    if ($('kofiaCustProduct')) $('kofiaCustProduct').addEventListener('change', function () { custExpireTouched = false; syncCustExpire(true); });
    if ($('kofiaCustPaid')) $('kofiaCustPaid').addEventListener('change', function () { syncCustExpire(false); });
    if ($('kofiaCustExpire')) $('kofiaCustExpire').addEventListener('change', function () { custExpireTouched = true; });
    if ($('kofiaCustList')) $('kofiaCustList').addEventListener('click', function (e) {
      var t = e.target;
      if (!t || !t.closest) return;
      var bDel = t.closest('[data-cust-del]'), bCode = t.closest('[data-cust-code]');
      if (bDel) delCustomer(bDel.getAttribute('data-cust-del'));
      else if (bCode) issueForCustomer(bCode.getAttribute('data-cust-code'));
    });

    if ($('kofiaAdmPreview')) $('kofiaAdmPreview').addEventListener('click', togglePreview);
    if ($('kofiaCodeGen')) $('kofiaCodeGen').addEventListener('click', genCode);
    if ($('kofiaCodeProduct')) $('kofiaCodeProduct').addEventListener('change', function () { codeExpireTouched = false; syncCodeExpire(true); });
    if ($('kofiaCodeExpire')) $('kofiaCodeExpire').addEventListener('change', function () { codeExpireTouched = true; });
    if ($('kofiaCodeList')) $('kofiaCodeList').addEventListener('click', function (e) {
      var t = e.target;
      if (!t || !t.closest) return;
      var bDel = t.closest('[data-code-del]'), bCopy = t.closest('[data-code-copy]');
      if (bDel) delCode(bDel.getAttribute('data-code-del'));
      else if (bCopy) copyGuide(bCopy.getAttribute('data-code-copy'));
    });

    if ($('paidCodeApply')) $('paidCodeApply').addEventListener('click', applyCode);
    if ($('paidCodeInput')) $('paidCodeInput').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); applyCode(); } });
    if ($('paidCodeLock')) $('paidCodeLock').addEventListener('click', lockThisDevice);

    var ses = false;
    try { ses = sessionStorage.getItem(ADM_SS) === '1'; } catch (e) {}
    if (ses) unlockAdmin(false);

    window.KOFIA_ADMIN = {
      state: function () { return { on: admOn, open: !!activeOpen() }; },
      codes: function () { return readList(KEY_CODE).items; },
      customers: function () { return readList(KEY_CUST).items; }
    };
  }

  /* =====================================================================
     ⑨ 계좌번호 · 입금 확인 문구 복사
     ===================================================================== */
  function paidConfirmText() {
    return [
      '[금융자격증4종 합격 캠퍼스] 입금 확인 요청',
      '· 상품 : (예: 단과 시즌권 49,000원 · 3종 통합 시즌권 99,000원 · 전 4종 올인원 시즌권 149,000원)',
      '· 입금자명 : (수험생 본인 이름)',
      '· 입금일 : ' + kstToday(),
      '· 입금 계좌 : 신한은행 110-554-361994 (예금주 유옥)',
      '',
      '※ 위 내용을 확인해 주시면 수강 코드(KF-XXXX-XXXX)를 안내해 드립니다.',
      '※ 정식 결제·이용약관은 사업자/통신판매업 등록 완료 후 정식 고지됩니다.'
    ].join('\n');
  }
  /* 🤝 친구 추천 양쪽 1만 원 — 카톡으로 보낼 추천 문구 (링크만 깔끔히 · 연락처 없음) */
  function referralCopyText() {
    return [
      '[금융자격증4종 합격 캠퍼스] 🤝 친구 추천 이벤트 — 양쪽 1만 원!',
      '펀드·증권·파생·투자자산운용사 — 합격 시리즈로 한 번에!',
      '',
      '🎟️ 단과·통합·올인원 시즌권(49,000원 이상) 결제 시',
      '· 추천인: 10,000원 할인쿠폰 또는 모바일 기프티콘',
      '· 신규 친구: 첫 시즌권 10,000원 즉시 할인 (양쪽 모두 1만 원!)',
      '',
      '📝 입금 시 입금자 메모에 "추천인 이름/뒷4자리"를 적어 주세요.',
      '   (예: 홍길동/1234 — 추천인 본인 이름/뒷4자리로)',
      '※ 단품 PDF(19,000원 / 29,000원) 제외 · 1단계 추천만 인정 · 월 최대 5회 · 결제 취소·환불 시 보상 회수',
      '',
      '👉 https://wangpro.kr/kofia/'
    ].join('\n');
  }
  /* 🔥 D-14 봉투 모의고사 3회 · 1+1 — 스터디 1+1 초대 문구 (링크만 · 개인번호 없음) */
  function liveMockCopyText() {
    return [
      '[금융자격증4종 합격 캠퍼스] 🔥 D-14 봉투 모의고사 3회 — 1+1 같이 풀기!',
      '펀드·증권·파생·투자자산운용사 시험 2주 전, 전국 온라인 실시간 봉투 모의고사 3회',
      '',
      '· 혼자 19,000원 → 친구랑 둘이 1+1 = 19,000원 (인당 9,500원!)',
      '· 봉투형 문제지·실전 OMR PDF + 타이머 실시간 3회',
      '· 대표 1인이 19,000원 입금 후 2명 동시 응시권 발급',
      '· 단과·통합·올인원 시즌권 구매자는 무료 포함!',
      '',
      '📝 입금 시 입금자명 옆에 팀원 이름(2명)을 적어 주세요.',
      '※ 예정 이벤트 · 각 시험 D-14 오픈 (예: 제48회 투운사 2027-02-21 시작 예정)',
      '',
      '👉 https://wangpro.kr/kofia/'
    ].join('\n');
  }
  function initCopyButtons() {
    var lmCopy = $('liveMockCopyBtn');
    if (lmCopy) lmCopy.addEventListener('click', function () {
      copyText(liveMockCopyText(), function (ok) {
        var note = $('liveMockCopyNote');
        if (note) note.textContent = ok ? '📋 복사 완료 — 카카오톡에 붙여넣어 스터디원에게 보내 주세요.' : '⚠️ 복사가 막혔습니다 — 다시 눌러 주세요.';
        toast(ok ? '📋 스터디 1+1 초대 문구 복사 완료 — 카카오톡에 붙여넣기' : '⚠️ 복사가 막혔습니다 — 다시 눌러 주세요', 3000);
      });
    });
    var refCopy = $('referralCopyBtn');
    if (refCopy) refCopy.addEventListener('click', function () {
      copyText(referralCopyText(), function (ok) {
        var note = $('referralCopyNote');
        if (note) note.textContent = ok ? '📋 복사 완료 — 카카오톡에 붙여넣어 친구에게 보내 주세요.' : '⚠️ 복사가 막혔습니다 — 다시 눌러 주세요.';
        toast(ok ? '📋 카톡 친구 추천 문구 복사 완료 — 카카오톡에 붙여넣기' : '⚠️ 복사가 막혔습니다 — 다시 눌러 주세요', 3000);
      });
    });
    var accts = document.querySelectorAll('[data-sup-copy]');
    for (var ai = 0; ai < accts.length; ai++) {
      (function (acct) {
        acct.addEventListener('click', function () {
          copyText(acct.getAttribute('data-sup-copy') || '110-554-361994', function (ok) {
            toast(ok ? '📋 계좌번호 복사 완료 — 신한은행 110-554-361994 (예금주 유옥)' : '⚠️ 복사가 막혔습니다 — 길게 눌러 복사해 주세요', 3000);
          });
        });
      })(accts[ai]);
    }
    var cf = $('paidConfirmCopy');
    if (cf) cf.addEventListener('click', function () {
      copyText(paidConfirmText(), function (ok) {
        toast(ok ? '📨 입금 확인 문구 복사 완료 — 안내 채널에 붙여넣기' : '⚠️ 복사가 막혔습니다 — 다시 눌러 주세요', 3000);
      });
    });
  }

  /* =====================================================================
     ⑩ 🎯 4대 자격증 배너 · 독립 학습 모드 (2026-12-26)
        · 상단 배너 클릭 → 해당 자격증 독립 학습 모드(전국 스코프 필터)
        · #cert-{key} 해시 + localStorage kofia.cert.v1 저장 · 새로고침 유지
        · 기존 #tab-{key} 딥링크 호환
     ===================================================================== */
  function readCertSaved() {
    var o = readJSON(CERT_KEY, null);
    var k = o && o.cert;
    return (k && CERT_KEYS.indexOf(k) >= 0 && CERT[k]) ? k : null;
  }
  function saveCertMode() {
    try { writeJSON(CERT_KEY, { cert: certMode || '' }); } catch (e) {}
  }
  function parseCertHash(h) {
    var m = /^#cert-(fund|sec|der|cim)$/.exec(String(h || ''));
    return m ? m[1] : null;
  }
  function parseTabHash(h) {
    var m = /^#tab-(fund|sec|der|cim)$/.exec(String(h || ''));
    return m ? m[1] : null;
  }
  function setCertHash(key) {
    var target = '#cert-' + key;
    if (location.hash === target) return;
    try { history.replaceState(null, '', location.pathname + location.search + target); }
    catch (e) { try { location.hash = target; } catch (e2) {} }
  }
  function clearCertHash() {
    if (!/^#cert-/.test(location.hash || '')) return;
    try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
  }
  function certCopyUrl() {
    var p = location.pathname.replace(/index\.html?$/i, '');
    return location.origin + p + '#cert-' + certMode;
  }
  function captureCertDefaults() {
    if (CERT_DEFAULTS) return;
    var items = document.querySelectorAll('.hero-stats .hs');
    var stats = [];
    for (var i = 0; i < items.length; i++) {
      var l = items[i].querySelector('[data-hs-l]'), v = items[i].querySelector('[data-hs-v]'), s = items[i].querySelector('[data-hs-s]');
      stats.push({ key: items[i].getAttribute('data-hs'), l: l ? l.textContent : '', v: v ? v.textContent : '', s: s ? s.textContent : '' });
    }
    CERT_DEFAULTS = {
      docTitle: document.title,
      heroH1: $('heroTitle') ? $('heroTitle').innerHTML : '',
      heroSub: $('heroSub') ? $('heroSub').textContent : '',
      heroLead: $('heroLead') ? $('heroLead').innerHTML : '',
      heroBadgeFree: $('heroBadgeFree') ? $('heroBadgeFree').textContent : '',
      stats: stats,
      examTitle: $('examTabsTitle') ? $('examTabsTitle').innerHTML : '',
      termsTitle: $('termsTitle') ? $('termsTitle').innerHTML : '',
      termsSub: $('termsSub') ? $('termsSub').innerHTML : '',
      lmTermsSmall: (document.querySelector('#lmTabTerms small') || {}).textContent || '',
      lmBlankSmall: (document.querySelector('#lmTabBlank small') || {}).textContent || '',
      blankTitle: $('blankTitle') ? $('blankTitle').innerHTML : '',
      blankSub: $('blankSub') ? $('blankSub').innerHTML : '',
      predictTitle: $('predictTitle') ? $('predictTitle').innerHTML : '',
      predictSub: $('predictSub') ? $('predictSub').textContent : '',
      mockStripTxt: $('mockStripTxt') ? $('mockStripTxt').innerHTML : ''
    };
  }

  function applyHeroCert(c) {
    var d = CERT_DEFAULTS;
    if (!d) return;
    var h1 = $('heroTitle');
    if (!h1) return;
    var items = document.querySelectorAll('.hero-stats .hs');
    if (c) {
      h1.innerHTML = c.h1;
      h1.classList.toggle('cert-long', c.key === 'cim');
      if ($('heroSub')) $('heroSub').textContent = c.sub;
      if ($('heroLead')) $('heroLead').innerHTML = c.lead;
      if ($('heroBadgeFree')) $('heroBadgeFree').textContent = '무료 암기노트 100선';
      for (var i = 0; i < items.length; i++) {
        var k = items[i].getAttribute('data-hs');
        var l = items[i].querySelector('[data-hs-l]'), v = items[i].querySelector('[data-hs-v]'), s = items[i].querySelector('[data-hs-s]');
        if (k === 'exp') { if (l) l.textContent = c.expLabel; if (v) v.textContent = c.expVal; if (s) s.textContent = c.expSub; }
        else if (k === 'rate') { if (l) l.textContent = '합격률'; if (v) v.textContent = c.rateVal; if (s) s.textContent = c.rateSub; }
        else if (k === 'free') { if (v) v.textContent = '100선'; if (s) s.textContent = c.freeSub; }
        else if (k === 'pred') { if (v) v.textContent = '100+300'; if (s) s.textContent = '무료 100 · 유료 300'; }
      }
    } else {
      h1.innerHTML = d.heroH1;
      h1.classList.remove('cert-long');
      if ($('heroSub')) $('heroSub').textContent = d.heroSub;
      if ($('heroLead')) $('heroLead').innerHTML = d.heroLead;
      if ($('heroBadgeFree')) $('heroBadgeFree').textContent = d.heroBadgeFree;
      for (var j = 0; j < items.length; j++) {
        var def = null;
        for (var q = 0; q < d.stats.length; q++) if (d.stats[q].key === items[j].getAttribute('data-hs')) def = d.stats[q];
        if (!def) continue;
        var l2 = items[j].querySelector('[data-hs-l]'), v2 = items[j].querySelector('[data-hs-v]'), s2 = items[j].querySelector('[data-hs-s]');
        if (l2) l2.textContent = def.l;
        if (v2) v2.textContent = def.v;
        if (s2) s2.textContent = def.s;
      }
    }
  }

  function applyCertLabels(c) {
    var d = CERT_DEFAULTS;
    if (!d) return;
    var scopeT = $('termScopeChip'), scopeB = $('blankScopeChip'), pn = $('paidCertNote');
    if (c) {
      if ($('examTabsTitle')) $('examTabsTitle').innerHTML = '📚 ' + c.full + ' 시험 한눈에';
      if ($('termsTitle')) $('termsTitle').innerHTML = '📖 금융용어 사전 · 터치 카드 <span class="count-badge">(' + c.full + ' 250용어)</span>';
      if ($('termsSub')) $('termsSub').innerHTML = c.icon + ' <b>' + c.full + ' 250용어</b> — 카드를 터치하면 핵심 정의 · 계산식 · 단골 함정이 펼쳐지고, 문제 풀이 중 <b>점선 밑줄 용어</b>를 터치하면 바로 설명 카드가 열립니다 · 100% 자체 작성 · 외부 전송 0';
      var lt = document.querySelector('#lmTabTerms small'); if (lt) lt.textContent = '250용어 · 사전 검색 · 인라인 팝업';
      var lb = document.querySelector('#lmTabBlank small'); if (lb) lb.textContent = '100문항';
      if ($('blankTitle')) $('blankTitle').innerHTML = '📝 무료 암기노트 400선 <span class="count-badge">' + c.full + ' 100선</span>';
      if ($('blankSub')) $('blankSub').innerHTML = c.icon + ' ' + c.full + ' 100문항 — 문항당 빈칸 2~3개 · 쪽수 표기 · 100% 자체 제작 · 외부 전송 0';
      if ($('predictSub')) $('predictSub').textContent = c.icon + ' ' + c.full + ' — 무료 100문제 진단 · 유료 정밀 300문제 예측(수강 코드)';
      if (pn) {
        pn.hidden = false;
        pn.innerHTML = '🎯 <b>' + c.full + ' 독립 학습 모드</b> — 무료: 암기노트 <b>100선</b> · 금융용어 <b>250용어</b> · 예측시스템 <b>100문제</b> / 유료: ' + c.paid + ' · ' + c.priceLine + ' · 전 4종 올인원 시즌권 149,000원';
      }
      if (scopeT) { scopeT.hidden = false; scopeT.textContent = '🔒 ' + c.full + ' 전용 · 250용어'; }
      if (scopeB) { scopeB.hidden = false; scopeB.textContent = '🔒 ' + c.full + ' 전용 · 100문항'; }
      if ($('mockStripTxt')) $('mockStripTxt').innerHTML = MOCK_STRIP[c.key] || MOCK_STRIP.all;
      document.title = c.full + ' — 금융자격증4종 합격 캠퍼스 | 합격 시리즈 · AI 스마트';
    } else {
      if ($('examTabsTitle')) $('examTabsTitle').innerHTML = d.examTitle;
      if ($('termsTitle')) $('termsTitle').innerHTML = d.termsTitle;
      if ($('termsSub')) $('termsSub').innerHTML = d.termsSub;
      var lt2 = document.querySelector('#lmTabTerms small'); if (lt2) lt2.textContent = d.lmTermsSmall;
      var lb2 = document.querySelector('#lmTabBlank small'); if (lb2) lb2.textContent = d.lmBlankSmall;
      if ($('blankTitle')) $('blankTitle').innerHTML = d.blankTitle;
      if ($('blankSub')) $('blankSub').innerHTML = d.blankSub;
      if ($('predictTitle')) $('predictTitle').innerHTML = d.predictTitle;
      if ($('predictSub')) $('predictSub').textContent = d.predictSub;
      if (pn) pn.hidden = true;
      if (scopeT) scopeT.hidden = true;
      if (scopeB) scopeB.hidden = true;
      if ($('mockStripTxt')) $('mockStripTxt').innerHTML = d.mockStripTxt;
      document.title = d.docTitle;
    }
  }

  function applyCertUI() {
    var c = certMode ? CERT[certMode] : null;
    var btns = document.querySelectorAll('#certBn .certbn-btn');
    for (var i = 0; i < btns.length; i++) {
      var on = !!c && btns[i].getAttribute('data-cert') === c.key;
      btns[i].classList.toggle('on', on);
      btns[i].setAttribute('aria-pressed', on ? 'true' : 'false');
    }
    var tools = $('certBnTools');
    if (tools) tools.hidden = !c;
    var now = $('certNowTxt');
    if (now) now.textContent = c ? (c.icon + ' ' + c.full + ' 독립 학습 모드') : '';
    var cb = $('certCopyBtn');
    if (cb) cb.textContent = c ? ('🔗 ' + c.full + ' 링크 복사') : '🔗 링크 복사';
    document.body.classList.toggle('cert-mode', !!c);
    if (c) document.body.setAttribute('data-cert', c.key); else document.body.removeAttribute('data-cert');

    applyHeroCert(c);
    applyCertLabels(c);
    applyQuickLabels(c);
    applyFundVideoVisibility(c);
    applyInvmgrVideoVisibility(c);

    if (c && examSelectByKey) examSelectByKey(c.key);

    /* 학습 스코프 초기화 — 다른 자격증의 검색·필터가 섞이지 않게 */
    filter = 'all';
    diffFilter = 'all';
    freqFilter = 'all';
    blankShown = BS_PAGE;
    termFilter = 'all';
    termQuery = '';
    termShown = TERM_PAGE;
    var inp = $('termSearch'); if (inp) inp.value = '';
    var clr = $('termSearchClear'); if (clr) clr.classList.remove('show');
    var bchips = document.querySelectorAll('#blankFilters .chip');
    for (var b = 0; b < bchips.length; b++) bchips[b].classList.toggle('on', bchips[b].getAttribute('data-filter') === 'all');
    var dchips = document.querySelectorAll('#diffFilters .chip');
    for (var dc = 0; dc < dchips.length; dc++) dchips[dc].classList.toggle('on', dchips[dc].getAttribute('data-dfilter') === 'all');
    var fchips = document.querySelectorAll('#freqFilters .chip');
    for (var fc = 0; fc < fchips.length; fc++) fchips[fc].classList.toggle('on', fchips[fc].getAttribute('data-ffilter') === 'all');
    var tchips = document.querySelectorAll('#termFilters .chip');
    for (var t = 0; t < tchips.length; t++) tchips[t].classList.toggle('on', tchips[t].getAttribute('data-tfilter') === 'all');

    applyTermSortUI();
    renderBlankList();
    if (termsReady) renderTermList();
    renderPred();
    renderGoal();
  }

  function setCertMode(key, opts) {
    opts = opts || {};
    if (!key || !CERT[key]) key = null;
    if (key === certMode && !opts.force) return;
    certMode = key;
    saveCertMode();
    if (!opts.noHash) {
      if (key) setCertHash(key); else clearCertHash();
    }
    applyCertUI();
  }

  function initCertMode() {
    captureCertDefaults();
    var btns = document.querySelectorAll('#certBn .certbn-btn');
    for (var i = 0; i < btns.length; i++) {
      (function (b) {
        b.addEventListener('click', function () {
          var key = b.getAttribute('data-cert');
          if (!CERT[key]) return;
          if (certMode === key) {
            setCertMode(null);
            toast('↩️ 전체 4대 자격증 보기로 돌아왔습니다');
          } else {
            setCertMode(key);
            toast(CERT[key].icon + ' ' + CERT[key].full + ' 독립 학습 모드');
          }
        });
      })(btns[i]);
    }
    var allBtn = $('certAllBtn');
    if (allBtn) allBtn.addEventListener('click', function () {
      setCertMode(null);
      toast('↩️ 전체 4대 자격증 보기로 돌아왔습니다');
    });
    var copyBtn = $('certCopyBtn');
    if (copyBtn) copyBtn.addEventListener('click', function () {
      if (!certMode) return;
      copyText(certCopyUrl(), function (ok) {
        toast(ok ? ('🔗 ' + CERT[certMode].full + ' 전용 링크 복사 완료') : '⚠️ 복사가 막혔습니다 — 주소창을 길게 눌러 복사해 주세요', 3000);
      });
    });

    window.addEventListener('hashchange', function () {
      var ck = parseCertHash(location.hash);
      if (ck) { if (ck !== certMode) setCertMode(ck, { noHash: true }); return; }
      var tk = parseTabHash(location.hash);
      if (tk) {
        if (certMode) { if (tk !== certMode) setCertMode(tk, { noHash: true }); }
        else if (examSelectByKey) examSelectByKey(tk);
      }
    });

    /* 초기 진입 : #cert-{key} > #tab-{key} > localStorage(kofia.cert.v1) */
    var ck0 = parseCertHash(location.hash);
    var tk0 = parseTabHash(location.hash);
    if (ck0) setCertMode(ck0, { noHash: true });
    else if (tk0) setCertMode(tk0, { noHash: true });
    else {
      var saved = readCertSaved();
      if (saved) { certMode = saved; applyCertUI(); }
    }
  }

  /* =====================================================================
     ⑪ ⚡ 3종 바로가기 배너 — 📖 용어 · 📘 요약집 · 📝 모의고사 문제집 (2026-12-26)
        · 전체 보기 / 독립 학습 모드 모두 표시 · 부제는 현재 선택 자격증 기준
        · 용어 → 금융용어 사전 탭 활성화 + 스크롤
        · 요약집 → #bookOv 모달 (자격증별 출간 현황 정직 표기 · 유료 PDF 직접 다운로드 없음)
        · 모의고사 → 무료 체험 빈칸 암기노트 탭 활성화 + 스크롤 (#mockStrip 정직 안내)
     ===================================================================== */
  function applyQuickLabels(c) {
    var k = (c && HOME_META[c.key]) ? c.key : 'all';
    var q = HOME_META[k];
    var ts = $('tileTermsSub'), bs = $('strBookSub'), ms = $('strMockSub');
    var bl = $('tileBlankSub'), pr = $('tilePredictSub'), ex = $('tileExamSub');
    if (ts) ts.textContent = q.terms;
    if (bs) bs.textContent = q.book;
    if (ms) ms.textContent = q.mock;
    if (bl) bl.textContent = q.blank;
    if (pr) pr.textContent = q.predict;
    if (ex) ex.textContent = q.exam;
    var b1 = $('strBtnBook'), b2 = $('strBtnMock'), b3 = $('strBtnPaid');
    if (b1) b1.setAttribute('aria-label', '합격요약집 — ' + q.book + ' · 상세 구성 보기');
    if (b2) b2.setAttribute('aria-label', '합격 실전모의고사 — ' + q.mock + ' · 문제집 구성과 해설 강의 보기');
    if (b3) b3.setAttribute('aria-label', '구독서비스 — 요약집 · 모의고사 · 시즌권 (1회 결제) · 가격표 보기');
  }

  function bookRowsHtml(rows) {
    if (!rows || !rows.length) return '';
    var h = '<ul class="bookrows">';
    for (var i = 0; i < rows.length; i++) h += '<li><span>' + esc(rows[i][0]) + '</span><b>' + esc(rows[i][1]) + '</b></li>';
    return h + '</ul>';
  }

  /* ---------- 📘 합격요약집 · 📝 실전모의고사 모달 안의 동영상 강의 목록 (2026-12-31) ----------
     · 사용자 지시: "합격 기본서 클릭 시 해당 책 아래 동영상 강의 나오게 · 합격 모의고사 클릭 시 해당 책 나오고 아래 강의 나오게"
     · 실제 확인된 유튜브 링크(FUND_LECTURES 11강 · INVMGR_LECTURES 요약 1~2강)만 연결
     · 미업로드 강의는 사실 그대로 표기 — 투운사 요약 전 16강 제작 완강 · 1~2강 유튜브 공개 · 3~16강 업로드 대기 (가짜·미확인 URL 0) ---------- */
  function bvlecFundRowsHtml() {
    var h = '';
    for (var i = 0; i < FUND_LECTURES.length; i++) {
      var L = FUND_LECTURES[i], st = fundLectureState(i);
      h += '<li class="bvlec-row is-' + st + '">'
        + '<span class="bvlec-ep">' + esc(L.ep) + '강</span>'
        + '<span class="bvlec-tx"><b class="bvlec-rng">' + esc(L.code) + (L.dur ? ' <small>· ' + esc(L.dur) + '</small>' : '') + '</b>'
        + '<small class="bvlec-part">' + esc(L.title) + '</small></span>';
      if (st === 'ready') h += '<button type="button" class="bvlec-go" data-fv-ep="' + esc(L.ep) + '">▶ 바로 보기</button>';
      else if (st === 'upcoming') h += '<button type="button" class="bvlec-go is-upcoming" data-fv-ep="' + esc(L.ep) + '">' + esc(L.at) + ' 공개 예정</button>';
      else h += '<span class="bvlec-state">' + (st === 'prep' ? '업로드 준비 중' : '순차 제작 중') + '</span>';
      h += '</li>';
    }
    return h;
  }
  function bvlecFundSectionHtml() {
    return '<section class="bvlec" aria-label="펀드 합격요약집 동영상 강의">'
      + '<h3 class="bvlec-title">🎬 펀드 합격요약집 동영상 강의 <span class="bvlec-count">전체 ' + FUND_LECTURES.length + '강</span></h3>'
      + '<p class="bvlec-sub">F-01~F-88 · 가로 16:9 · 요약집 코드 [F-XX]와 직결 · 누르면 앱 안에서 바로 재생됩니다.</p>'
      + '<ol class="bvlec-list">' + bvlecFundRowsHtml() + '</ol></section>';
  }
  function bvlecInvmgrBookSectionHtml() {
    var h = '<section class="bvlec" aria-label="투자자산운용사 합격요약집 동영상 강의">'
      + '<h3 class="bvlec-title">🎬 투자자산운용사 합격요약집 동영상 강의 <span class="bvlec-count">전 16강 제작 완강</span></h3>'
      + '<p class="bvlec-sub">C-01~C-48 · 전 16강 제작 완강 (1~2강 유튜브 공개 · 3~16강 업로드 대기) — 지금 볼 수 있는 강의는 누르면 앱 안에서 바로 재생됩니다.</p>'
      + '<ol class="bvlec-list">';
    for (var i = 0; i < INVMGR_SERIES.length; i++) {
      var L = INVMGR_SERIES[i];
      h += '<li class="bvlec-row ' + (L.id ? 'is-ready' : 'is-soon') + '">'
        + '<span class="bvlec-ep">요약 ' + esc(L.ep) + '강</span>'
        + '<span class="bvlec-tx"><b class="bvlec-rng">' + esc(L.code) + (L.dur ? ' <small>· ' + esc(L.dur) + '</small>' : '') + '</b>'
        + '<small class="bvlec-part">' + esc(L.title) + '</small></span>'
        + (L.id ? '<button type="button" class="bvlec-go" data-iv-ep="' + esc(L.ep) + '">▶ 바로 보기</button>' : '<span class="bvlec-state">업로드 대기</span>') + '</li>';
    }
    h += '</ol><p class="bvlec-sub bvlec-sub2">최신판 v5.2 · 합본 616쪽 (정오 31건·요약집 9건 반영) — 외부 서점 교체 진행 중</p></section>';
    return h;
  }
  function bvlecInvmgrMockSectionHtml() {
    var h = '<section class="bvlec" aria-label="투자자산운용사 실전모의고사 해설 동영상">'
      + '<h3 class="bvlec-title">🎬 투자자산운용사 실전모의고사 해설 동영상 <span class="bvlec-count">20회 100편 · 2,000문항 완강</span></h3>'
      + '<p class="bvlec-sub">실전모의고사 20회 100편 · 2,000문항 전수 제작 완강 — 유튜브에 순차 업로드 예정입니다. 요약 강의 1~2강은 지금 바로 볼 수 있습니다.</p>'
      + '<ol class="bvlec-list">';
    for (var j = 0; j < INVMGR_MOCK_ROUNDS.length; j++) {
      var R = INVMGR_MOCK_ROUNDS[j];
      h += '<li class="bvlec-row is-' + esc(R.state) + '">'
        + '<span class="bvlec-ep">' + esc(R.badge) + '</span>'
        + '<span class="bvlec-tx"><b class="bvlec-rng">100문항 전수 ' + esc(R.eps) + (R.time ? ' <small>· ' + esc(R.time) + '</small>' : '') + '</b>'
        + '<small class="bvlec-part">' + esc(R.round) + ' 1~100번 전 문항 풀이</small></span>'
        + '<span class="bvlec-state">' + esc(R.stateTxt) + '</span></li>';
    }
    h += '</ol><p class="bvlec-sub bvlec-sub2">지금 바로 볼 수 있는 요약 강의</p><div class="bvlec-quick">';
    for (var i = 0; i < INVMGR_LECTURES.length; i++) {
      var L = INVMGR_LECTURES[i];
      h += '<button type="button" class="bvlec-go" data-iv-ep="' + esc(L.ep) + '">▶ 요약 ' + esc(L.ep) + '강 <small>' + esc(L.code) + '</small></button>';
    }
    return h + '</div></section>';
  }
  function bvlecMockFundSectionHtml() {
    return '<section class="bvlec" aria-label="펀드 실전모의고사 해설 동영상">'
      + '<h3 class="bvlec-title">🎬 펀드 실전모의고사 해설 동영상</h3>'
      + '<p class="bvlec-empty">순차 공개 예정 — 펀드 실전모의고사 15회 해설 동영상은 아직 유튜브에 공개되지 않았습니다. 공개되는 대로 이 목록에서 바로 볼 수 있습니다.</p></section>'
      + '<section class="bvlec" aria-label="지금 볼 수 있는 펀드 동영상 강의">'
      + '<h3 class="bvlec-title">🎬 지금 바로 볼 수 있는 펀드 동영상 강의 <span class="bvlec-count">합격요약집 ' + FUND_LECTURES.length + '강</span></h3>'
      + '<p class="bvlec-sub">F-01~F-88 · 누르면 앱 안에서 바로 재생됩니다.</p>'
      + '<ol class="bvlec-list">' + bvlecFundRowsHtml() + '</ol></section>';
  }
  function bvlecSoonSectionHtml(full) {
    return '<section class="bvlec" aria-label="' + esc(full) + ' 동영상 강의">'
      + '<h3 class="bvlec-title">🎬 ' + esc(full) + ' 동영상 강의</h3>'
      + '<p class="bvlec-empty">순차 공개 예정 — ' + esc(full) + ' 동영상 강의는 아직 유튜브에 공개되지 않았습니다. 공개되는 대로 이 자리에서 바로 볼 수 있습니다.</p></section>';
  }
  function bvlecAllSectionHtml() {
    var h = '<section class="bvlec" aria-label="지금 바로 볼 수 있는 동영상 강의"><h3 class="bvlec-title">🎬 지금 바로 볼 수 있는 동영상 강의</h3><ol class="bvlec-list">';
    var Lf = FUND_LECTURES[0], stf = fundLectureState(0);
    if (Lf) {
      h += '<li class="bvlec-row is-' + stf + '"><span class="bvlec-ep">펀드 ' + esc(Lf.ep) + '강</span>'
        + '<span class="bvlec-tx"><b class="bvlec-rng">' + esc(Lf.code) + (Lf.dur ? ' <small>· ' + esc(Lf.dur) + '</small>' : '') + '</b>'
        + '<small class="bvlec-part">' + esc(Lf.title) + '</small></span>'
        + (stf === 'ready' ? '<button type="button" class="bvlec-go" data-fv-ep="' + esc(Lf.ep) + '">▶ 바로 보기</button>' : '<span class="bvlec-state">' + (stf === 'upcoming' ? esc(Lf.at) + ' 공개 예정' : '순차 공개 예정') + '</span>') + '</li>';
    }
    for (var i = 0; i < INVMGR_LECTURES.length; i++) {
      var L = INVMGR_LECTURES[i];
      if (!L.id) continue;
      h += '<li class="bvlec-row is-ready"><span class="bvlec-ep">투운사 ' + esc(L.ep) + '강</span>'
        + '<span class="bvlec-tx"><b class="bvlec-rng">' + esc(L.code) + (L.dur ? ' <small>· ' + esc(L.dur) + '</small>' : '') + '</b>'
        + '<small class="bvlec-part">' + esc(L.title) + '</small></span>'
        + '<button type="button" class="bvlec-go" data-iv-ep="' + esc(L.ep) + '">▶ 바로 보기</button></li>';
    }
    return h + '</ol><p class="bvlec-sub">자격증을 선택하면 그 자격증 책과 전체 강의 목록이 함께 열립니다.</p></section>';
  }

  function renderBookOv() {
    var body = $('bookOvBody'); if (!body) return;
    var eb = $('bookOvEyebrow'), tt = $('bookOvTitle');
    var key = certMode;
    if (key && BOOK_INFO[key]) {
      var b = BOOK_INFO[key], c = CERT[key];
      if (eb) eb.textContent = c.icon + ' ' + c.full + ' · 합격 요약집';
      if (tt) tt.textContent = b.name;
      var h = '<div class="bookstatus"><span class="bookbadge ' + (b.status === 'out' ? 'out' : 'prep') + '" id="bookOvBadge">' + esc(b.statusTxt) + '</span><span class="booklead" id="bookOvLead">' + b.lead + '</span></div>';
      h += '<div id="bookOvDetail">' + bookRowsHtml(b.rows) + '</div>';
      h += '<p class="booknote" id="bookOvNote">' + esc(b.note) + '</p>';
      if (b.status === 'out') {
        h += '<div class="bookpay"><b class="bookpay-k">💳 유료 구독 상품</b><p class="bookpay-n">요약집 PDF는 유료 구독 상품입니다. 입금 확인 후 안내받은 <b>수강 코드(KF-XXXX-XXXX)</b>를 입력하면 이 브라우저에서 열립니다. 무료 직접 다운로드·가짜 링크는 제공하지 않습니다.</p><button type="button" class="bookact bookact-main" id="bookOvOpen" data-book-act="paid">🔓 수강 코드 입력하고 바로 열기 ›</button></div>';
      } else {
        h += '<div class="bookfree"><b class="bookfree-k">🎁 지금 무료로 시작</b><p>요약집이 나오기 전에는 무료 ' + esc(c.full) + ' 금융용어 250개와 무료 암기노트 100선으로 먼저 시작해 보세요.</p><div class="bookfree-btns"><button type="button" class="bookact" data-book-act="terms">📖 ' + esc(c.full) + ' 용어 250</button><button type="button" class="bookact" data-book-act="free">📝 무료 암기노트 100선</button></div></div>';
      }
      /* 책 바로 아래 동영상 강의 목록 */
      if (key === 'fund') h += bvlecFundSectionHtml();
      else if (key === 'cim') h += bvlecInvmgrBookSectionHtml();
      else h += bvlecSoonSectionHtml(c.full);
      body.innerHTML = h;
    } else {
      if (eb) eb.textContent = '📘 합격 요약집 4종 현황';
      if (tt) tt.textContent = '합격 요약집 출간 현황';
      var a = '<p class="booknote booknote-top" id="bookOvAllNote">현재 <b>4종 출간</b> — 4대 자격증 합격요약집 전원 출간(총 <b>888쪽</b>): 펀드 완결판 182쪽 · 투자자산운용사 3과목 3권 312쪽 · 증권 196쪽 · 80코드 · 파생 198쪽 · 79코드 · SVG 손익도 19종. 자격증을 누르면 해당 요약집 안내로 이동합니다.</p><div class="booklist">';
      var order = ['fund', 'cim', 'sec', 'der'];
      for (var i = 0; i < order.length; i++) {
        var k = order[i], bi = BOOK_INFO[k], ci = CERT[k];
        a += '<button type="button" class="bookitem" data-book-act="cert" data-book-cert="' + k + '"><span class="bookitem-ico" aria-hidden="true">' + ci.icon + '</span><span class="bookitem-tx"><b>' + esc(ci.full) + '</b><small>' + esc(bi.sub) + '</small></span><span class="bookbadge ' + (bi.status === 'out' ? 'out' : 'prep') + '">' + esc(bi.statusTxt) + '</span><span class="bookitem-go" aria-hidden="true">›</span></button>';
      }
      a += '</div>' + bvlecAllSectionHtml();
      body.innerHTML = a;
    }
  }

  function openBookOv() {
    if (typeof closeMockOv === 'function') closeMockOv();
    renderBookOv();
    var ov = $('bookOv'); if (!ov) return;
    ov.hidden = false;
    document.body.classList.add('kf-sheet-open');
    try { $('bookOvClose').focus({ preventScroll: true }); } catch (e) {}
  }
  function closeBookOv() {
    var ov = $('bookOv'); if (!ov || ov.hidden) return;
    ov.hidden = true;
    document.body.classList.remove('kf-sheet-open');
  }

  /* ---------- 📝 합격 실전모의고사 전용 모달 (#mockOv · 2026-12-31) ----------
     · 홈 '합격 실전모의고사' 클릭 → 무료 암기노트·용어 탭 혼합 화면 대신 이 모달로 바로 입장
     · 위: 해당 자격증 모의고사 문제집 구성 + 바로 풀기(무료 암기노트 100선)
     · 아래: 해당 자격증 모의고사 해설 동영상 강의 목록 (미업로드 → 순차 공개 예정) ---------- */
  /* 📑 회차별 목차 그리드 (2026-12-31 개편) — ⭐ 제1회 = '제1회 무료 체험' 확장판 CBT(4지선다 100문항 · 기본서 해당 페이지 열기) → freecbt.js
     · 제2회~ 는 유료 회차(🔒 → 수강 코드 입력)
     · 아래 '무료 암기노트 100선(빈칸 암기)' 버튼은 기존 빈칸 학습으로 그대로 연결 */
  function mockLockBtn(n, R, key) {
    return '<button type="button" class="mkround" data-mock-act="round" data-mock-round="' + n + '" data-mock-cert="' + key + '" aria-label="제' + n + '회 실전모의고사 — 유료 회차 · 누르면 수강 코드 입력으로 이동">'
      + '<span class="mkround-no">제' + n + '회</span>'
      + '<span class="mkround-meta"><span class="mkround-q">' + R.qPerRound + '문항</span><span class="mkround-lock" aria-hidden="true">🔒</span></span></button>';
  }
  function mockTocHtml(key) {
    var R = MOCK_ROUNDS[key]; if (!R) return '';
    var c = CERT[key], totalQ = fmtNum(R.total * R.qPerRound);
    var h = '<section class="mktoc" id="mockToc" aria-label="' + esc(c.full) + ' 실전모의고사 회차별 목차">'
      + '<div class="mktoc-head"><h3 class="mktoc-title">📑 회차별 목차 <small>회차를 누르면 바로 응시</small></h3><span class="mktoc-total">' + R.total + '회 · ' + totalQ + '문항</span></div>';
    var vols = Math.ceil(R.total / R.perVol);
    for (var v = 0; v < vols; v++) {
      var from = v * R.perVol + 1, to = Math.min(R.total, (v + 1) * R.perVol);
      h += '<div class="mktoc-vol"><div class="mktoc-volh"><b>제' + (v + 1) + '권</b><span>제' + from + '~' + to + '회 · ' + fmtNum((to - from + 1) * R.qPerRound) + '문항</span></div>';
      if (v === 0) {
        /* ⭐ 제1회 = 무료 체험 확장판 CBT (골드 배지 · ▶ 바로 응시) */
        h += '<button type="button" class="mkfree1" id="mockRound1Free" data-mock-act="r1cbt" data-mock-cert="' + key + '" aria-label="' + esc(c.full) + ' 제1회 무료 체험 CBT — 4지선다 100문항 바로 응시">'
          + '<span class="mkfree1-ico" aria-hidden="true">🎁</span>'
          + '<span class="mkfree1-tx"><b>제1회 무료 체험 <span class="mkfree1-badge">CBT 100문항</span></b><small>실전 4지선다 · 정답·해설 · 기본서 해당 페이지 열기 · 오답 자동 저장</small></span>'
          + '<span class="mkfree1-go">▶ 바로 응시</span></button>';
        h += '<div class="mktoc-grid mktoc-grid-4" role="group" aria-label="제1권 제' + (from + 1) + '~' + to + '회">';
        for (var n2 = from + 1; n2 <= to; n2++) h += mockLockBtn(n2, R, key);
        h += '</div>';
      } else {
        h += '<div class="mktoc-grid" role="group" aria-label="제' + (v + 1) + '권 제' + from + '~' + to + '회">';
        for (var n = from; n <= to; n++) h += mockLockBtn(n, R, key);
        h += '</div>';
      }
      h += '</div>';
    }
    h += '<button type="button" class="mktoc-blank" id="mockOvFree" data-mock-act="free" aria-label="무료 암기노트 100선 빈칸 암기 바로 풀기">'
      + '<span class="mktoc-blank-ico" aria-hidden="true">📝</span>'
      + '<span class="mktoc-blank-tx"><b>무료 암기노트 100선 (빈칸 암기)</b><small>빈칸 채우기 100문항 — 4지선다 CBT 전에 빠르게 점검</small></span>'
      + '<span class="mktoc-blank-go">바로 풀기 ›</span></button>';
    h += '<p class="mktoc-note" id="mockTocNote">🎁 <b>제1회는 무료 체험 확장판 CBT</b>(4지선다 100문항) — 누구나 바로 응시하고 문항·해설마다 <b>기본서 해당 페이지</b>를 열 수 있습니다. 🔒 제2회~' + R.total + '회는 유료 실전모의고사 PDF 수록 — 회차를 누르면 수강 코드 입력 · 유료 안내로 바로 이동합니다.</p>'
      + '</section>';
    return h;
  }
  /* 권별 안내 줄(제1권·제2권…)은 회차별 목차 그리드로 바뀌었으므로 나머지 요약 줄만 남긴다 */
  function mockSummaryRows(rows) {
    var out = [];
    for (var i = 0; i < rows.length; i++) if (!/^제\d+권$/.test(rows[i][0])) out.push(rows[i]);
    return out;
  }

  function renderMockOv() {
    var body = $('mockOvBody'); if (!body) return;
    var eb = $('mockOvEyebrow'), tt = $('mockOvTitle');
    var key = certMode;
    if (key && MOCK_INFO[key]) {
      var m = MOCK_INFO[key], c = CERT[key];
      if (eb) eb.textContent = c.icon + ' ' + c.full + ' · 합격 실전모의고사';
      if (tt) tt.textContent = m.name;
      var h = '<div class="bookstatus"><span class="bookbadge out" id="mockOvBadge">' + esc(m.statusTxt) + '</span><span class="booklead" id="mockOvLead">' + m.lead + '</span></div>';
      h += mockTocHtml(key);
      h += '<div id="mockOvDetail">' + bookRowsHtml(mockSummaryRows(m.rows)) + '</div>';
      h += '<p class="booknote" id="mockOvNote">' + esc(m.note) + '</p>';
      if (key === 'fund') h += bvlecMockFundSectionHtml();
      else if (key === 'cim') h += bvlecInvmgrMockSectionHtml();
      else h += bvlecSoonSectionHtml(c.full);
      body.innerHTML = h;
    } else {
      if (eb) eb.textContent = '📝 합격 실전모의고사 4종 현황';
      if (tt) tt.textContent = '합격 실전모의고사 4종 — 13권 65회 6,500문항';
      var a = '<p class="booknote booknote-top" id="mockOvAllNote">현재 <b>4종 13권 65회 6,500문항 전원 완결</b> — 투자자산운용사 제1~4권 20회 2,000문항 · 펀드·증권·파생 제1~3권 15회 1,500문항. 자격증을 누르면 <b>회차별 목차(제1회~제15회·제20회)</b>가 열리고, <b>제1회 무료 체험 CBT(4지선다 100문항 · 기본서 해당 페이지 열기)</b>로 바로 응시하거나 유료 회차를 눌러 수강 코드 입력으로 이동합니다.</p><div class="booklist">';
      var order = ['fund', 'cim', 'sec', 'der'];
      for (var i = 0; i < order.length; i++) {
        var k = order[i], mi = MOCK_INFO[k], ci = CERT[k];
        a += '<button type="button" class="bookitem" data-mock-act="cert" data-mock-cert="' + k + '"><span class="bookitem-ico" aria-hidden="true">' + ci.icon + '</span><span class="bookitem-tx"><b>' + esc(ci.full) + '</b><small>' + esc(mi.sub) + '</small></span><span class="bookbadge out">' + esc(mi.statusTxt) + '</span><span class="bookitem-go" aria-hidden="true">›</span></button>';
      }
      a += '</div>' + bvlecAllSectionHtml();
      body.innerHTML = a;
    }
  }
  function openMockOv() {
    closeBookOv();
    renderMockOv();
    var ov = $('mockOv'); if (!ov) return;
    ov.hidden = false;
    document.body.classList.add('kf-sheet-open');
    try { $('mockOvClose').focus({ preventScroll: true }); } catch (e) {}
  }
  function closeMockOv() {
    var ov = $('mockOv'); if (!ov || ov.hidden) return;
    ov.hidden = true;
    document.body.classList.remove('kf-sheet-open');
  }
  function initMockOv() {
    var ov = $('mockOv');
    if (ov) {
      ov.addEventListener('click', function (e) {
        if (e.target === ov) { closeMockOv(); return; }
        var fv = e.target && e.target.closest ? e.target.closest('[data-fv-ep]') : null;
        if (fv) { var ep = parseInt(fv.getAttribute('data-fv-ep'), 10); if (ep) { closeMockOv(); openFundLecture(ep); return; } }
        var iv = e.target && e.target.closest ? e.target.closest('[data-iv-ep]') : null;
        if (iv) { var ep2 = parseInt(iv.getAttribute('data-iv-ep'), 10); if (ep2) { closeMockOv(); openInvmgrLecture(ep2); return; } }
        var t = e.target && e.target.closest ? e.target.closest('[data-mock-act]') : null;
        if (!t) return;
        var act = t.getAttribute('data-mock-act');
        if (act === 'cert') {
          var k = t.getAttribute('data-mock-cert');
          if (k && CERT[k]) { setCertMode(k); renderMockOv(); }
        } else if (act === 'free') { closeMockOv(); openLearn('blank', { push: true }); }
        else if (act === 'r1cbt') {
          /* 🎁 제1회 무료 체험 확장판 CBT — 4지선다 100문항 + 기본서 해당 페이지 열기 (freecbt.js) */
          var fc = t.getAttribute('data-mock-cert') || certMode;
          closeMockOv();
          if (window.FreeCBT) window.FreeCBT.open(fc);
        }
        else if (act === 'round') {
          /* 🔒 유료 회차 클릭 → 수강 코드 입력·유료 안내 화면으로 바로 이동 (유료 PDF 원문은 앱에 넣지 않음) */
          var rn = parseInt(t.getAttribute('data-mock-round'), 10);
          var rk = t.getAttribute('data-mock-cert') || certMode;
          var rc = (rk && CERT[rk]) ? CERT[rk] : null;
          closeMockOv();
          toast('🔒 ' + (rc ? rc.full + ' ' : '') + '제' + rn + '회 — 유료 실전모의고사 수록 · 수강 코드 입력으로 이동합니다', 3000);
          goPaidUnlock();
        }
        else if (act === 'paid') { closeMockOv(); goPaidPlans(); }
      });
    }
    var x1 = $('mockOvClose'), x2 = $('mockOvClose2');
    if (x1) x1.addEventListener('click', closeMockOv);
    if (x2) x2.addEventListener('click', closeMockOv);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeMockOv(); });
  }

  function flashSec(el) {
    if (!el) return;
    el.classList.remove('quickflash');
    void el.offsetWidth;
    el.classList.add('quickflash');
    setTimeout(function () { el.classList.remove('quickflash'); }, 1400);
  }
  function selectLearnTab(id) {
    var tab = $(id);
    if (tab && tab.getAttribute('aria-selected') !== 'true') { try { tab.click(); } catch (e) {} }
  }
  function goQuick(kind) {
    if (kind === 'terms') {
      openLearn('terms', { push: true });
      toast('📖 ' + (certMode ? CERT[certMode].full + ' 250용어' : '금융용어 1,000용어') + ' 사전으로 이동');
    } else if (kind === 'mock') {
      openMockOv();
    } else if (kind === 'book') {
      openBookOv();
    }
  }
  function goPaidPlans() {
    openView('paid', { push: true, fold: true });
  }
  /* 🔒 유료 회차 클릭 → 구독서비스 화면의 '수강 코드 입력' 칸을 펼쳐 바로 보여 준다 */
  function goPaidUnlock() {
    openView('paid', { push: true, fold: true, scrollTo: 'paidUnlockFold', flash: 'paidUnlockFold' });
  }

  function initQuickNav() {
    /* 3종 바로가기(용어·요약집·모의고사)는 2026-12-26 첫 화면 개편 후 3대 강점 카드·소형 타일·#bookOv 모달이 담당 */
    var ov = $('bookOv');
    if (ov) {
      ov.addEventListener('click', function (e) {
        if (e.target === ov) { closeBookOv(); return; }
        var t = e.target && e.target.closest ? e.target.closest('[data-book-act]') : null;
        var fv = e.target && e.target.closest ? e.target.closest('[data-fv-ep]') : null;
        if (fv) { var epF = parseInt(fv.getAttribute('data-fv-ep'), 10); if (epF) { closeBookOv(); openFundLecture(epF); return; } }
        var iv = e.target && e.target.closest ? e.target.closest('[data-iv-ep]') : null;
        if (iv) { var epI = parseInt(iv.getAttribute('data-iv-ep'), 10); if (epI) { closeBookOv(); openInvmgrLecture(epI); return; } }
        if (!t) return;
        var act = t.getAttribute('data-book-act');
        if (act === 'cert') {
          var k = t.getAttribute('data-book-cert');
          if (k && CERT[k]) { setCertMode(k); renderBookOv(); }
        } else if (act === 'terms') { closeBookOv(); goQuick('terms'); }
        else if (act === 'mock') { closeBookOv(); goQuick('mock'); }
        else if (act === 'free') { closeBookOv(); openLearn('blank', { push: true }); }
        else if (act === 'paid') { closeBookOv(); goPaidPlans(); }
      });
    }
    var x1 = $('bookOvClose'), x2 = $('bookOvClose2');
    if (x1) x1.addEventListener('click', closeBookOv);
    if (x2) x2.addEventListener('click', closeBookOv);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeBookOv(); });
    applyQuickLabels(certMode ? CERT[certMode] : null);
  }

  /* =====================================================================
     ⑫ 🏠 첫 화면 초단순 뷰 전환 (2026-12-26)
        · 홈(#homeView): 자격증 4버튼 + 3대 강점 큰 카드(요약집·실전모의고사·구독서비스) + 소형 배너 타일
        · 상세(#detailView · 상단 ← 홈으로): dv-learn(용어·빈칸·약점 진단) · dv-exam(시험 안내·D-DAY·통계)
          · dv-predict(예측 보드) · dv-paid(구독서비스 가격표·계좌) · dv-notice(독립 제작 고지)
        · 기존 딥링크(#termsSec · #blankNote · #examTabs · #predictBoard · #paidPlans · #copyNotice)
          는 해당 상세 화면을 바로 엽니다. · #cert-* / #tab-* 딥링크는 그대로 동작.
     ===================================================================== */
  var VIEW_META = {
    learn:   { anchor: '#termsSec',     title: '📖 금융용어 사전 · 터치 카드' },
    exam:    { anchor: '#examTabs',     title: '📚 4종 시험 안내 · D-DAY · 통계' },
    predict: { anchor: '#predictBoard', title: '🎯 자격증별 합격 예측시스템 — 무료 100 · 유료 300' },
    paid:    { anchor: '#paidPlans',    title: '💎 구독서비스 · 가격표 · 계좌' },
    referral:{ anchor: '#referral',     title: '🤝 친구 추천 이벤트 — 양쪽 1만 원!' },
    liveMock:{ anchor: '#liveMock',     title: '🔥 D-14 봉투 모의고사 3회 · 1+1' },
    notice:  { anchor: '#copyNotice',   title: '⚖️ 저작권 및 출처 고지' }
  };
  var LEARN_TITLES = {
    terms: '📖 금융용어 사전 · 터치 카드',
    blank: '📝 무료 암기노트 400선',
    diag:  '📊 과목별 약점 진단 · 오답 복습'
  };
  /* 해시(기존 앵커 id) → 상세 화면 매핑 */
  var ANCHOR_VIEW = {
    termsSec: { view: 'learn', tab: 'terms', hash: '#termsSec' },
    learnModes: { view: 'learn', tab: 'terms', hash: '#termsSec' },
    termsPanel: { view: 'learn', tab: 'terms', hash: '#termsSec' },
    blankNote: { view: 'learn', tab: 'blank', hash: '#blankNote' },
    blankPanel: { view: 'learn', tab: 'blank', hash: '#blankNote' },
    mockStrip: { view: 'learn', tab: 'blank', hash: '#blankNote' },
    diagCard: { view: 'learn', tab: 'diag', hash: '#blankNote' },
    examTabs: { view: 'exam', hash: '#examTabs' },
    goalSec: { view: 'exam', hash: '#examTabs' },
    predictBoard: { view: 'predict', hash: '#predictBoard' },
    paidPlans: { view: 'paid', hash: '#paidPlans' },
    paidUnlockFold: { view: 'paid', hash: '#paidPlans', fold: true },
    paidUnlockedBox: { view: 'paid', hash: '#paidPlans', fold: true },
    referral: { view: 'referral', hash: '#referral' },
    referralSec: { view: 'referral', hash: '#referral' },
    liveMock: { view: 'liveMock', hash: '#liveMock' },
    dvLiveMock: { view: 'liveMock', hash: '#liveMock' },
    copyNotice: { view: 'notice', hash: '#copyNotice' }
  };
  var currentView = null;   /* null = 홈 | 'learn' | 'exam' | 'predict' | 'paid' | 'notice' */
  var learnSelecting = false;   /* openLearn 이 프로그램적으로 탭을 바꾸는 동안 콜백 억제 */

  function setViewHash(hash) {
    try { history.replaceState(null, '', location.pathname + location.search + (hash || '')); } catch (e) {}
  }
  function pushViewHash(hash) {
    try { history.pushState({ kv: hash || '' }, '', location.pathname + location.search + (hash || '')); }
    catch (e) { try { if (hash) location.hash = hash; } catch (e2) {} }
  }
  function scrollTopNow() { try { window.scrollTo(0, 0); } catch (e) {} }
  function scrollToEl(elOrId) {
    var el = typeof elOrId === 'string' ? $(elOrId) : elOrId;
    if (!el) { scrollTopNow(); return; }
    try { el.scrollIntoView({ block: 'start' }); } catch (e) { try { el.scrollIntoView(); } catch (e2) {} }
  }

  function openView(name, opts) {
    opts = opts || {};
    var meta = VIEW_META[name];
    var home = $('homeView'), det = $('detailView');
    if (!meta || !home || !det) return;
    currentView = name;
    home.hidden = true;
    det.hidden = false;
    var dvs = document.querySelectorAll('#detailView .dv');
    for (var i = 0; i < dvs.length; i++) dvs[i].hidden = dvs[i].getAttribute('data-dv') !== name;
    if ($('dvTitle')) $('dvTitle').textContent = opts.title || meta.title;
    var hash = opts.hash || meta.anchor;
    if (opts.push) pushViewHash(hash); else setViewHash(hash);
    if (opts.fold && $('paidUnlockFold')) $('paidUnlockFold').open = true;
    if (opts.scrollTo) {
      (function (target, flash) {
        window.setTimeout(function () {
          scrollToEl(target);
          if (flash) flashSec(typeof flash === 'string' ? $(flash) : flash);
        }, 30);
      })(opts.scrollTo, opts.flash);
    } else {
      scrollTopNow();
    }
    var back = $('dvBack');
    if (back) { try { back.focus({ preventScroll: true }); } catch (e) {} }
  }

  function goHome(opts) {
    opts = opts || {};
    var home = $('homeView'), det = $('detailView');
    if (!home || !det) return;
    currentView = null;
    det.hidden = true;
    home.hidden = false;
    if (!opts.noHash) {
      try { history.pushState({ kv: '' }, '', location.pathname + location.search); } catch (e) {}
    }
    scrollTopNow();
  }

  function openLearn(tab, opts) {
    opts = opts || {};
    var t = (tab === 'blank' || tab === 'diag') ? 'blank' : 'terms';
    var title = LEARN_TITLES[tab] || LEARN_TITLES[t];
    var hash = t === 'blank' ? '#blankNote' : '#termsSec';
    learnSelecting = true;
    selectLearnTab(t === 'blank' ? 'lmTabBlank' : 'lmTabTerms');
    learnSelecting = false;
    if (t === 'blank' && !blankReady) kickBlanksLoad();
    var o = { title: title, hash: hash, push: !!opts.push };
    if (tab === 'diag') { o.scrollTo = 'diagCard'; o.flash = 'diagCard'; }
    else if (tab === 'blank') { o.scrollTo = 'learnModes'; o.flash = 'mockStrip'; }
    openView('learn', o);
  }

  function onLearnTabChange(tabId) {
    if ($('dvTitle')) $('dvTitle').textContent = LEARN_TITLES[tabId] || LEARN_TITLES.terms;
    setViewHash(tabId === 'blank' ? '#blankNote' : '#termsSec');
  }

  function routeAnchor(id) {
    if (ANCHOR_VIEW[id]) {
      var a = ANCHOR_VIEW[id];
      if (a.view === 'learn') openLearn(a.tab || 'terms', { push: true });
      else openView(a.view, { push: true, fold: !!a.fold });
      return true;
    }
    if (id === 'groupInquiry' || id === 'groupBannerBtn') { openGroupInq(); return true; }
    return false;
  }

  /* 해시 → 화면 (로드·hashchange·popstate 공용 · 히스토리 추가 없음) */
  function routeFromHash() {
    var h = location.hash || '';
    var ck = parseCertHash(h);
    if (ck) {
      if (ck !== certMode) setCertMode(ck, { noHash: true });
      if (currentView) goHome({ noHash: true });
      return;
    }
    var tk = parseTabHash(h);
    if (tk) {
      if (certMode) { if (tk !== certMode) setCertMode(tk, { noHash: true }); }
      else if (examSelectByKey) examSelectByKey(tk);
      if (currentView) goHome({ noHash: true });
      return;
    }
    var id = h.replace(/^#/, '');
    if (id === 'groupInquiry') { openGroupInq(); if (currentView) goHome({ noHash: true }); return; }
    if (id && ANCHOR_VIEW[id]) {
      var a = ANCHOR_VIEW[id];
      if (a.view === 'learn') openLearn(a.tab || 'terms');
      else openView(a.view, { fold: !!a.fold });
      return;
    }
    if (currentView) goHome({ noHash: true });
  }

  function initHomeViews() {
    var back = $('dvBack');
    if (back) back.addEventListener('click', function () { goHome(); });
    var brand = $('brandHome');
    if (brand) brand.addEventListener('click', function (e) { e.preventDefault(); if (currentView) goHome(); else scrollTopNow(); });
    /* 🔥 3대 강점 주력 카드 */
    var bBook = $('strBtnBook'), bMock = $('strBtnMock'), bPaid = $('strBtnPaid');
    if (bBook) bBook.addEventListener('click', function () { openBookOv(); });
    if (bMock) bMock.addEventListener('click', function () { openMockOv(); });
    if (bPaid) bPaid.addEventListener('click', function () { goPaidPlans(); });
    /* 🧩 소형 배너 타일 — 누르면 상세 화면 (그룹 문의 타일 #groupBannerBtn 은 initGroupInquiry 가 연결) */
    var tiles = document.querySelectorAll('#homeTiles .tile[data-tile]');
    for (var i = 0; i < tiles.length; i++) {
      (function (t) {
        var k = t.getAttribute('data-tile');
        if (k === 'group') return;
        t.addEventListener('click', function () {
          if (k === 'terms') openLearn('terms', { push: true });
          else if (k === 'blank') openLearn('blank', { push: true });
          else if (k === 'diag') openLearn('diag', { push: true });
          else if (k === 'predict') openView('predict', { push: true });
          else if (k === 'exam') openView('exam', { push: true });
          else if (k === 'referral') openView('referral', { push: true });
          else if (k === 'liveMock') openView('liveMock', { push: true });
          else if (k === 'notice') openView('notice', { push: true });
        });
      })(tiles[i]);
    }
    /* 내부 앵커 클릭 → 상세 화면 전환 (상세 안의 히어로 CTA · mockStrip 유료 안내 링크 등) */
    document.addEventListener('click', function (e) {
      var a = e.target && e.target.closest ? e.target.closest('a[href^="#"]') : null;
      if (!a) return;
      var href = a.getAttribute('href') || '';
      var id = href.replace(/^#/, '');
      if (!id) return;
      if (ANCHOR_VIEW[id] || id === 'groupInquiry') {
        e.preventDefault();
        routeAnchor(id);
      }
    });
    /* 상단 고정 도크(계좌 바 + 브랜드 바) 실제 높이를 CSS 변수로 — dvbar·탭 sticky 오프셋 정확히 */
    var syncDockH = function () {
      var tb = document.querySelector('.topbar');
      if (tb) document.documentElement.style.setProperty('--topdock-h', Math.round(tb.getBoundingClientRect().height) + 'px');
    };
    syncDockH();
    window.addEventListener('resize', syncDockH);
    window.addEventListener('load', syncDockH);
    window.addEventListener('hashchange', routeFromHash);
    window.addEventListener('popstate', routeFromHash);
    applyQuickLabels(certMode ? CERT[certMode] : null);
    routeFromHash();
    initMockOv();
  }

  /* =====================================================================
     ⑫ 🎬 1호 펀드 합격요약집 동영상 강의 배너 (2026-12-28)
        · 전체 보기 · 펀드 독립 학습 모드에서만 표시 (증권·파생·투운사 모드에서는 숨김)
        · 다음 강 공개 시 아래 FUND_LECTURES 의 url 한 줄만 채우면 '바로 보기'가 켜진다
        · url 있음 → ▶ 바로 보기(유튜브 새 탭) / url 없는 첫 강 → 업로드 준비 중 / 나머지 → 순차 제작 중
        · 편성 근거: reports/fund_lecture_series_plan_2026-12-28.md (1호 펀드 v3 · 전체 11강 88코드)
     ===================================================================== */
  var FUND_LECTURES = [
    { ep: 1, code: 'F-01~F-10', dur: '10:52', title: 'Ch.1 법규 — 자본시장법·집합투자기구 기초', id: 'c7kywK-M7P0', at: '', ts: 0, teacher: '3D 멘토' },
    { ep: 2, code: 'F-11~F-16', dur: '10:58', title: 'Ch.1 법규 — 보수·수수료 구조 · 금융소비자보호법 6대 판매원칙', id: 'AwIAggRiwwU', at: '', ts: 0, teacher: '3D 멘토' },
    { ep: 3, code: 'F-17~F-26', dur: '11:45', title: 'Ch.2 직무윤리·투자자분쟁예방 — 금지행위·이해상충·대행인·분쟁조정', id: '2exVIgWVNxs', at: '', ts: 0, teacher: '3D 멘토' },
    { ep: 4, code: 'F-27~F-35', dur: '10:45', title: 'Ch.3 펀드영업실무 — 설정·판매·기준가격·분배·환매·공시', id: '81jg3-MtDG4', at: '12/30 21:00', ts: 1798632000000, teacher: '3D 멘토' },
    { ep: 5, code: 'F-36~F-45', dur: '11:18', title: 'Ch.4 투자권유 실무 — 고객 정보 파악·성향분석·적합성·설명·숙려·상담', id: 'PkBpIARHZsY', at: '12/31 21:00', ts: 1798718400000, teacher: '3D 멘토' },
    { ep: 6, code: 'F-46~F-52', dur: '9:04', title: 'Ch.5 펀드 구성·이해(전반) — 주식형/채권형/혼합형·운용 스타일·MMF·ETF·레버리지·재간접·TDF', id: 'w7mgQOZxzB4', at: '1/1 21:00', ts: 1798804800000, teacher: '3D 멘토' },
    { ep: 7, code: 'F-53~F-58', dur: '8:22', title: 'Ch.5 펀드 구성·이해(후반) — ELF·ELS·DLS·환헤지·비용·과세·절세계좌·펀드 선택', id: 'oI6ScGmsk4Y', at: '1/2 21:00', ts: 1798891200000, teacher: '3D 멘토' },
    { ep: 8, code: 'F-59~F-66', dur: '11:30', title: 'Ch.6 펀드 평가 — 수익률·위험 측정·위험조정성과·듀레이션·ETF 평가·벤치마크', id: 'jQBffQ1JADQ', at: '1/3 21:00', ts: 1798977600000, teacher: '안교성 님' },
    { ep: 9, code: 'F-67~F-74', dur: '11:24', title: 'Ch.7 투자 관리 — 포트폴리오 이론·자산배분·경기국면·금리·환율·적립식·VaR', id: '_QGrpi48Qns', at: '1/4 21:00', ts: 1799064000000, teacher: '안교성 님' },
    { ep: 10, code: 'F-75~F-80', dur: '10:55', title: 'Ch.8 부동산펀드 관련 법규 — 부동산집합투자기구·리츠', id: 'rbJm1nx2cCg', at: '1/5 21:00', ts: 1799150400000, teacher: '유옥 대표 · 투자권유대행인 · 장미공인중개사' },
    { ep: 11, code: 'F-81~F-88', dur: '11:56', title: 'Ch.9 부동산펀드 영업실무 — 유형·NOI/Cap Rate·LTV/DSCR·실사·리스크·고객 설명·세제', id: 'HwcS9keZ6Z0', at: '1/6 21:00', ts: 1799236800000, teacher: '유옥 대표 · 투자권유대행인 · 장미공인중개사' }
  ];
  var FUND_BOOK_URL = 'https://etf21.upaper.kr/content/1238960';
  var FUND_CLIP_URL = 'https://www.inflearn.com/clip/2974';
  var fundLectureNow = -1;   /* 인앱 강의실 모달에 열려 있는 강의 인덱스(0-based) */
  function fundLectureWatch(L) { return 'https://www.youtube.com/watch?v=' + L.id; }
  function fundLectureEmbed(L) { return 'https://www.youtube-nocookie.com/embed/' + L.id + '?rel=0'; }
  function fundLectureUpcoming(L) { return !!(L && L.ts && Date.now() < L.ts); }
  /* 상태: 공개(scheduled 시각 지남) = ready / 공개 전 = upcoming / id 없는 첫 강 = prep / 나머지 = soon */
  function fundLectureState(i) {
    var L = FUND_LECTURES[i];
    if (L.id) return fundLectureUpcoming(L) ? 'upcoming' : 'ready';
    for (var k = 0; k < FUND_LECTURES.length; k++) {
      if (!FUND_LECTURES[k].id) return k === i ? 'prep' : 'soon';
    }
    return 'soon';
  }
  function renderFundVideo() {
    var sec = $('fundVideoBanner'); if (!sec) return;
    var firstReady = -1, firstPrep = -1, lastSoon = -1, firstUp = -1, lastUp = -1;
    for (var i = 0; i < FUND_LECTURES.length; i++) {
      var st = fundLectureState(i);
      if (st === 'ready' && firstReady < 0) firstReady = i;
      if (st === 'upcoming') { if (firstUp < 0) firstUp = i; lastUp = i; }
      if (st === 'prep') firstPrep = i;
      if (st === 'soon') lastSoon = i;
    }
    /* 대표 CTA · 썸네일 = 첫 공개 강의 → 인앱 강의실 모달 */
    if (firstReady >= 0) {
      var L0 = FUND_LECTURES[firstReady];
      var cta = $('fvbanCta'), thumb = $('fvbanThumb');
      if (cta) {
        cta.setAttribute('data-fv-ep', L0.ep);
        cta.innerHTML = '<span aria-hidden="true">▶</span> ' + esc(L0.ep) + '강 바로 보기 <small>' + esc(L0.code) + (L0.dur ? ' · ' + esc(L0.dur) : '') + '</small>';
      }
      if (thumb) {
        thumb.setAttribute('data-fv-ep', L0.ep);
        thumb.setAttribute('aria-label', '1호 펀드 합격요약집 동영상 강의 ' + L0.ep + '강 — 앱에서 바로 수강하기');
      }
    }
    /* 한 줄 안내 — 업로드 준비 중 / 순차 제작 중 / 공개 예정 */
    var line = $('fvbanLine');
    if (line) {
      var parts = [];
      if (firstPrep >= 0) {
        var P = FUND_LECTURES[firstPrep];
        parts.push(P.ep + '강(' + P.code + (P.dur ? ' · ' + P.dur : '') + ') 업로드 준비 중');
      }
      if (lastSoon > firstPrep) {
        var F = FUND_LECTURES[firstPrep + 1], S = FUND_LECTURES[lastSoon];
        parts.push(F.ep + '강~' + S.ep + '강(' + F.code.split('~')[0] + '~' + S.code.split('~').pop() + ') 순차 제작 중');
      }
      if (!parts.length && firstReady >= 0) {
        if (firstUp >= 0) {
          var U1 = FUND_LECTURES[firstUp], U2 = FUND_LECTURES[lastUp];
          parts.push(U1.ep + '강~' + U2.ep + '강은 ' + U1.at.split(' ')[0] + '~' + U2.at.split(' ')[0] + ' 매일 21:00 최초 공개(Premiere) 예정');
        } else parts.push('전체 ' + FUND_LECTURES.length + '강 공개');
      }
      line.textContent = parts.join(' · ');
    }
    /* 펼침 패널 — 전체 강의 편성 목록 (클릭 → 인앱 강의실 모달) */
    var list = $('fvbanList');
    if (list) {
      var h = '';
      for (var j = 0; j < FUND_LECTURES.length; j++) {
        var L2 = FUND_LECTURES[j], st2 = fundLectureState(j);
        h += '<li class="fvban-row is-' + st2 + '">'
          + '<span class="fvban-ep">' + esc(L2.ep) + '강</span>'
          + '<span class="fvban-tx2"><b class="fvban-rng">' + esc(L2.code) + (L2.dur ? ' <small>· ' + esc(L2.dur) + '</small>' : '') + '</b>'
          + '<small class="fvban-part">' + esc(L2.title) + (L2.teacher ? ' · ' + esc(L2.teacher) : '') + '</small></span>';
        if (st2 === 'ready') h += '<button type="button" class="fvban-go" data-fv-ep="' + esc(L2.ep) + '">▶ 바로 보기</button>';
        else if (st2 === 'upcoming') h += '<button type="button" class="fvban-go is-upcoming" data-fv-ep="' + esc(L2.ep) + '">' + esc(L2.at) + ' 공개 예정</button>';
        else if (st2 === 'prep') h += '<span class="fvban-state is-prep">업로드 준비 중</span>';
        else h += '<span class="fvban-state">순차 제작 중</span>';
        h += '</li>';
      }
      list.innerHTML = h;
    }
  }
  function applyFundVideoVisibility(c) {
    var sec = $('fundVideoBanner'); if (!sec) return;
    /* 전체 보기(null) · 펀드 모드만 표시 — 증권·파생·투운사 모드에서는 숨김 */
    sec.hidden = !!(c && c.key !== 'fund');
  }
  /* 🎬 인앱 강의실 모달 — youtube-nocookie.com/embed/{id}?rel=0 · 이전/다음 강 · 실전모의고사 · 합본 문제집 */
  function openFundLecture(ep) {
    var modal = $('fvlModal'); if (!modal) return;
    var idx = -1;
    for (var i = 0; i < FUND_LECTURES.length; i++) if (FUND_LECTURES[i].ep === ep) { idx = i; break; }
    if (idx < 0) return;
    var L = FUND_LECTURES[idx], wait = fundLectureUpcoming(L);
    fundLectureNow = idx;
    var box = $('fvlFrameBox'), frame = $('fvlFrame');
    if (box) box.classList.toggle('is-wait', wait);
    if (frame) {
      if (wait) frame.removeAttribute('src');
      else frame.src = fundLectureEmbed(L);
      frame.setAttribute('title', '1호 펀드 합격요약집 동영상 강의 ' + L.ep + '강 ' + L.code + ' — ' + L.title);
    }
    if ($('fvlWait')) $('fvlWait').hidden = !wait;
    if ($('fvlWaitBadge')) $('fvlWaitBadge').textContent = L.at + ' 공개 예정';
    if ($('fvlWaitT')) $('fvlWaitT').textContent = L.ep + '강 ' + L.code + ' — ' + L.title;
    if ($('fvlWaitS')) $('fvlWaitS').textContent = wait ? '최초 공개(Premiere) 예정 강입니다. 공개 시각이 되면 이 자리에서 바로 재생됩니다.' : '';
    if ($('fvlEp')) $('fvlEp').textContent = L.ep + '강';
    if ($('fvlTitle')) $('fvlTitle').textContent = L.ep + '강 ' + L.code + ' — ' + L.title;
    if ($('fvlCode')) $('fvlCode').textContent = L.code;
    if ($('fvlDur')) { $('fvlDur').textContent = L.dur || ''; $('fvlDur').hidden = !L.dur; }
    if ($('fvlTeacher')) $('fvlTeacher').textContent = L.teacher || '';
    var prev = $('fvlPrev'), next = $('fvlNext');
    if (prev) {
      prev.disabled = idx <= 0;
      prev.setAttribute('data-fv-ep', idx > 0 ? FUND_LECTURES[idx - 1].ep : '');
    }
    if (next) {
      next.disabled = idx >= FUND_LECTURES.length - 1;
      next.setAttribute('data-fv-ep', idx < FUND_LECTURES.length - 1 ? FUND_LECTURES[idx + 1].ep : '');
    }
    if ($('fvlBook')) $('fvlBook').href = FUND_BOOK_URL;
    if ($('fvlClip')) $('fvlClip').href = FUND_CLIP_URL;
    modal.hidden = false;
    document.body.classList.add('fvl-open');
    var x = $('fvlClose'); if (x) x.focus();
  }
  function closeFundLecture() {
    var modal = $('fvlModal'); if (!modal || modal.hidden) return;
    modal.hidden = true;
    var frame = $('fvlFrame'); if (frame) frame.removeAttribute('src');
    document.body.classList.remove('fvl-open');
    fundLectureNow = -1;
    var cta = $('fvbanCta'); if (cta && !$('fundVideoBanner').hidden) cta.focus();
  }
  function initFundVideo() {
    var sec = $('fundVideoBanner'); if (!sec) return;
    renderFundVideo();
    applyFundVideoVisibility(certMode ? CERT[certMode] : null);
    var more = $('fvbanMore'), list = $('fvbanList');
    if (more && list) {
      more.addEventListener('click', function () {
        var open = list.hidden;
        list.hidden = !open;
        more.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
    }
    /* 배너 CTA · 썸네일 · 강별 버튼 → 인앱 강의실 모달 */
    sec.addEventListener('click', function (e) {
      var t = e.target && e.target.closest ? e.target.closest('[data-fv-ep]') : null;
      if (!t) return;
      var ep = parseInt(t.getAttribute('data-fv-ep'), 10);
      if (!ep) return;
      if (t.tagName === 'A') e.preventDefault();
      openFundLecture(ep);
    });
    var modal = $('fvlModal');
    if (modal) {
      if ($('fvlClose')) $('fvlClose').addEventListener('click', closeFundLecture);
      if ($('fvlOv')) $('fvlOv').addEventListener('click', closeFundLecture);
      if ($('fvlPrev')) $('fvlPrev').addEventListener('click', function () {
        var ep = parseInt(this.getAttribute('data-fv-ep'), 10); if (ep) openFundLecture(ep);
      });
      if ($('fvlNext')) $('fvlNext').addEventListener('click', function () {
        var ep = parseInt(this.getAttribute('data-fv-ep'), 10); if (ep) openFundLecture(ep);
      });
      if ($('fvlExam')) $('fvlExam').addEventListener('click', function () {
        closeFundLecture();
        openMockOv();
      });
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && !modal.hidden) closeFundLecture();
      });
    }
  }

  /* =====================================================================
     ⑬ 🎬 3호 투자자산운용사 동영상 강의 배너·인앱 강의실 (2026-12-29)
        · 전체 보기 · 투운사(cim) 독립 학습 모드에서만 표시 (펀드·증권·파생 모드에서는 숨김)
        · 유튜브 공개 완료: 요약 1강 W4wcY8Zkz2s (11:58) · 요약 2강 aRQSXuQ26Eo (11:57) → 클릭 즉시 인앱 재생
        · 2027-01-01 현황: 합격요약집 요약 전 16강 제작 완강(1~2강 유튜브 공개 · 3~16강 업로드 대기) · 실전모의고사 20회 100편(2,000문항) 전수 제작 완강(유튜브 순차 업로드 예정)
        · 전 16강 편성은 아래 INVMGR_SERIES(제작 현황) · 실제 공개된 강의만 INVMGR_LECTURES(id 있음) → '▶ 바로 보기'가 켜진다
        · 편성 근거: reports/inv_mgr_lecture_series_plan_2026-12-28.md · reports/invmgr_mock_full100_plan_2026-12-29.md
     ===================================================================== */
  var INVMGR_LECTURES = [
    { ep: 1, code: 'C-01A~C-02D', dur: '11:58', title: '금융상품 4유형·집합투자기구 6종 — 금융상품 및 세제 UNIT 01~02', id: 'W4wcY8Zkz2s', teacher: '3D 금융 멘토 · 투자자산운용사 이론·법규·세제' },
    { ep: 2, code: 'C-03A~C-03E', dur: '11:57', title: '집합투자기구의 기관·기준가격·환매·보수 — 금융상품 및 세제 UNIT 03', id: 'aRQSXuQ26Eo', teacher: '안교성 님 · 투자자산운용사 계산문제 전담' }
  ];
  /* 합격요약집 요약 강의 전 16강 편성·제작 현황 (2027-01-01 전 16강 제작 완강) — id 있는 1~2강만 유튜브 공개, 3~16강은 업로드 대기(가짜 링크 0) */
  var INVMGR_SERIES = INVMGR_LECTURES.concat([
    { ep: 3, code: 'C-04A~C-04D', dur: '12:42', title: '금융소득 과세 — 15.4% 원천징수·2,000만 원 종합과세', id: '', teacher: '3D 금융 멘토 · 투자자산운용사 이론·법규·세제' },
    { ep: 4, code: 'C-05A~C-05E', dur: '12:34', title: '주식·펀드 매매차익 과세 — 양도소득세·증권거래세', id: '', teacher: '3D 금융 멘토 · 투자자산운용사 이론·법규·세제' },
    { ep: 5, code: 'C-06A~C-06D', dur: '12:20', title: '절세계좌 3종 — ISA·연금저축·IRP', id: '', teacher: '3D 금융 멘토 · 투자자산운용사 이론·법규·세제' },
    { ep: 6, code: 'C-42A~C-42F', dur: '11:53', title: '부동산 수익률 지표와 리츠·부동산 간접투자', id: '', teacher: '유옥 대표 · 투자권유대행인 · 장미공인중개사' },
    { ep: 7, code: 'C-07~C-12', dur: '12:26', title: '직무윤리·자본시장법규 — 인가·등록·투자일임·자문·신탁·금소법', id: '', teacher: '3D 금융 멘토 · 투자자산운용사 이론·법규·세제' },
    { ep: 8, code: 'C-13~C-18', dur: '11:54', title: '거시경제 — 국민소득·통화정책·재정정책·경기지표·금리·환율', id: '', teacher: '안교성 님 · 투자자산운용사 계산문제 전담' },
    { ep: 9, code: 'C-19~C-24', dur: '11:58', title: '포트폴리오 이론 — 분산투자·CML·CAPM', id: '', teacher: '안교성 님 · 투자자산운용사 계산문제 전담' },
    { ep: 10, code: 'C-25~C-30', dur: '11:43', title: '주식투자운용·전략 — 가치평가·DDM·RIM·듀퐁·EMH·스타일', id: '', teacher: '안교성 님 · 투자자산운용사 계산문제 전담' },
    { ep: 11, code: 'C-31~C-36', dur: '11:41', title: '채권투자운용·전략 — 가격·YTM·듀레이션·컨벡시티·면역', id: '', teacher: '안교성 님 · 투자자산운용사 계산문제 전담' },
    { ep: 12, code: 'C-37~C-40', dur: '11:50', title: '파생상품투자운용·전략 — 선물·옵션·스왑', id: '', teacher: '안교성 님 · 투자자산운용사 계산문제 전담' },
    { ep: 13, code: 'C-41', dur: '12:05', title: '대안투자 ① — 헤지펀드·사모펀드·인프라·원자재', id: '', teacher: '유옥 대표 · 투자권유대행인 · 장미공인중개사' },
    { ep: 14, code: 'C-46·C-48', dur: '11:27', title: '리스크 측정·관리 — VaR·CVaR·스트레스테스트', id: '', teacher: '안교성 님 · 투자자산운용사 계산문제 전담' },
    { ep: 15, code: 'C-43·C-44', dur: '11:49', title: '자산배분과 리밸런싱 — SAA·TAA·IPS·리스크패리티', id: '', teacher: '안교완 대표 · 완스타 · 22세 개업' },
    { ep: 16, code: 'C-45·C-47', dur: '11:42', title: '성과평가·성과귀속 — 샤프·트레이너·젠센 알파·Brinson·GIPS', id: '', teacher: '안교완 대표 · 완스타 · 22세 개업' }
  ]);
  /* 실전모의고사 100문항 전수 해설 — 20회 100편(EP01~EP100) · 2,000문항 전수 제작 완강 · 유튜브 순차 업로드 예정(id 없음) → 상태 표시만 (2027-01-01) */
  var INVMGR_MOCK_ROUNDS = [
    { round: '제1회', badge: '1회', eps: 'EP01~05', time: '완강 1시간 39분', state: 'upcoming', stateTxt: '업로드 대기' },
    { round: '제2회', badge: '2회', eps: 'EP06~10', time: '완강 1시간 39분', state: 'upcoming', stateTxt: '업로드 대기' },
    { round: '제3회', badge: '3회', eps: 'EP11~15', time: '완강 1시간 41분', state: 'upcoming', stateTxt: '업로드 대기' },
    { round: '제4회', badge: '4회', eps: 'EP16~20', time: '완강 1시간 48분', state: 'upcoming', stateTxt: '업로드 대기' },
    { round: '제5회', badge: '5회', eps: 'EP21~25', time: '완강 1시간 54분', state: 'upcoming', stateTxt: '업로드 대기' },
    { round: '제6회', badge: '6회', eps: 'EP26~30', time: '완강 2시간 2분', state: 'upcoming', stateTxt: '업로드 대기' },
    { round: '제7회', badge: '7회', eps: 'EP31~35', time: '완강 2시간 0분', state: 'upcoming', stateTxt: '업로드 대기' },
    { round: '제8회', badge: '8회', eps: 'EP36~40', time: '완강 2시간 2분', state: 'upcoming', stateTxt: '업로드 대기' },
    { round: '제9회', badge: '9회', eps: 'EP41~45', time: '완강 2시간 2분', state: 'upcoming', stateTxt: '업로드 대기' },
    { round: '제10회', badge: '10회', eps: 'EP46~50', time: '완강 2시간 2분', state: 'upcoming', stateTxt: '업로드 대기' },
    { round: '제11회', badge: '11회', eps: 'EP51~55', time: '완강 2시간 5분', state: 'upcoming', stateTxt: '업로드 대기' },
    { round: '제12회', badge: '12회', eps: 'EP56~60', time: '완강 2시간 4분', state: 'upcoming', stateTxt: '업로드 대기' },
    { round: '제13회', badge: '13회', eps: 'EP61~65', time: '완강 2시간 9분', state: 'upcoming', stateTxt: '업로드 대기' },
    { round: '제14회', badge: '14회', eps: 'EP66~70', time: '완강 2시간 7분', state: 'upcoming', stateTxt: '업로드 대기' },
    { round: '제15회', badge: '15회', eps: 'EP71~75', time: '완강 2시간 8분', state: 'upcoming', stateTxt: '업로드 대기' },
    { round: '제16회', badge: '16회', eps: 'EP76~80', time: '완강 2시간 9분', state: 'upcoming', stateTxt: '업로드 대기' },
    { round: '제17회', badge: '17회', eps: 'EP81~85', time: '완강 2시간 13분', state: 'upcoming', stateTxt: '업로드 대기' },
    { round: '제18회', badge: '18회', eps: 'EP86~90', time: '완강 2시간 14분', state: 'upcoming', stateTxt: '업로드 대기' },
    { round: '제19회', badge: '19회', eps: 'EP91~95', time: '완강 2시간 14분', state: 'upcoming', stateTxt: '업로드 대기' },
    { round: '제20회', badge: '20회', eps: 'EP96~100', time: '완강 2시간 15분', state: 'upcoming', stateTxt: '업로드 대기' }
  ];
  var invmgrLectureNow = -1;   /* 투운사 인앱 강의실 모달에 열려 있는 강의 인덱스(0-based) */
  function invmgrEmbed(L) { return 'https://www.youtube-nocookie.com/embed/' + L.id + '?rel=0&cc_load_policy=0&modestbranding=1&playsinline=1'; }
  function renderInvmgrVideo() {
    var sec = $('invmgrVideoBanner'); if (!sec) return;
    /* 대표 CTA · 썸네일 = 요약 1강 → 인앱 강의실 모달 */
    if (INVMGR_LECTURES.length) {
      var L0 = INVMGR_LECTURES[0];
      var cta = $('ivbanCta');
      if (cta) cta.innerHTML = '<span aria-hidden="true">▶</span> 요약 ' + esc(L0.ep) + '강 바로 보기 <small>' + esc(L0.code) + ' · ' + esc(L0.dur) + '</small>';
    }
    var line = $('ivbanLine');
    if (line) line.textContent = '요약 1~16강 제작 완강 (1~2강 유튜브 공개 · 3~16강 업로드 대기) · 실전모의고사 20회 100편(2,000문항) 전수 완강 · 유튜브 순차 업로드 예정';
    /* 펼침 패널 — 요약 16강 전 강(1~2강 바로 보기 · 3~16강 업로드 대기) + 실전모의고사 20회 100편 */
    var list = $('ivbanList');
    if (list) {
      var h = '';
      for (var i = 0; i < INVMGR_SERIES.length; i++) {
        var L = INVMGR_SERIES[i];
        h += '<li class="fvban-row ' + (L.id ? 'is-ready' : 'is-soon') + '">'
          + '<span class="fvban-ep">요약 ' + esc(L.ep) + '강</span>'
          + '<span class="fvban-tx2"><b class="fvban-rng">' + esc(L.code) + (L.dur ? ' <small>· ' + esc(L.dur) + '</small>' : '') + '</b>'
          + '<small class="fvban-part">' + esc(L.title) + (L.teacher ? ' · ' + esc(L.teacher) : '') + '</small></span>'
          + (L.id ? '<button type="button" class="fvban-go" data-iv-ep="' + esc(L.ep) + '">▶ 바로 보기</button>' : '<span class="fvban-state is-prep">업로드 대기</span>')
          + '</li>';
      }
      for (var j = 0; j < INVMGR_MOCK_ROUNDS.length; j++) {
        var R = INVMGR_MOCK_ROUNDS[j];
        h += '<li class="fvban-row is-' + esc(R.state) + '">'
          + '<span class="fvban-ep">' + esc(R.badge) + '</span>'
          + '<span class="fvban-tx2"><b class="fvban-rng">100문항 전수 ' + esc(R.eps) + '</b>'
          + '<small class="fvban-part">' + esc(R.round) + ' 1~100번 전 문항 풀이' + (R.time ? ' · ' + esc(R.time) : '') + '</small></span>'
          + '<span class="fvban-state' + (R.state === 'prep' ? ' is-prep' : '') + '">' + esc(R.stateTxt) + '</span></li>';
      }
      list.innerHTML = h;
    }
  }
  function applyInvmgrVideoVisibility(c) {
    var sec = $('invmgrVideoBanner'); if (!sec) return;
    /* 전체 보기(null) · 투운사(cim) 모드만 표시 — 펀드·증권·파생 모드에서는 숨김 */
    sec.hidden = !!(c && c.key !== 'cim');
  }
  /* 🎬 투운사 인앱 강의실 모달 — youtube-nocookie.com/embed/{id}?rel=0&cc_load_policy=0&modestbranding=1&playsinline=1 · 이전/다음 강 · 실전모의고사 */
  function openInvmgrLecture(ep) {
    var modal = $('ivlModal'); if (!modal) return;
    var idx = -1;
    for (var i = 0; i < INVMGR_LECTURES.length; i++) if (INVMGR_LECTURES[i].ep === ep) { idx = i; break; }
    if (idx < 0) return;
    var L = INVMGR_LECTURES[idx];
    if (!L.id) return;
    invmgrLectureNow = idx;
    var frame = $('ivlFrame');
    if (frame) {
      frame.src = invmgrEmbed(L);
      frame.setAttribute('title', '3호 투자자산운용사 동영상 강의 요약 ' + L.ep + '강 ' + L.code + ' — ' + L.title);
    }
    if ($('ivlEp')) $('ivlEp').textContent = '요약 ' + L.ep + '강';
    if ($('ivlTitle')) $('ivlTitle').textContent = '요약 ' + L.ep + '강 ' + L.code + ' — ' + L.title;
    if ($('ivlCode')) $('ivlCode').textContent = L.code;
    if ($('ivlDur')) { $('ivlDur').textContent = L.dur || ''; $('ivlDur').hidden = !L.dur; }
    if ($('ivlTeacher')) $('ivlTeacher').textContent = L.teacher || '';
    var prev = $('ivlPrev'), next = $('ivlNext');
    if (prev) {
      prev.disabled = idx <= 0;
      prev.setAttribute('data-iv-ep', idx > 0 ? INVMGR_LECTURES[idx - 1].ep : '');
    }
    if (next) {
      next.disabled = idx >= INVMGR_LECTURES.length - 1;
      next.setAttribute('data-iv-ep', idx < INVMGR_LECTURES.length - 1 ? INVMGR_LECTURES[idx + 1].ep : '');
    }
    modal.hidden = false;
    document.body.classList.add('fvl-open');
    var x = $('ivlClose'); if (x) x.focus();
  }
  function closeInvmgrLecture() {
    var modal = $('ivlModal'); if (!modal || modal.hidden) return;
    modal.hidden = true;
    var frame = $('ivlFrame'); if (frame) frame.removeAttribute('src');
    document.body.classList.remove('fvl-open');
    invmgrLectureNow = -1;
    var cta = $('ivbanCta'); if (cta && $('invmgrVideoBanner') && !$('invmgrVideoBanner').hidden) cta.focus();
  }
  function initInvmgrVideo() {
    var sec = $('invmgrVideoBanner'); if (!sec) return;
    renderInvmgrVideo();
    applyInvmgrVideoVisibility(certMode ? CERT[certMode] : null);
    var more = $('ivbanMore'), list = $('ivbanList');
    if (more && list) {
      more.addEventListener('click', function () {
        var open = list.hidden;
        list.hidden = !open;
        more.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
    }
    /* 배너 CTA · 썸네일 · 강별 버튼 → 인앱 강의실 모달 */
    sec.addEventListener('click', function (e) {
      var t = e.target && e.target.closest ? e.target.closest('[data-iv-ep]') : null;
      if (!t) return;
      var ep = parseInt(t.getAttribute('data-iv-ep'), 10);
      if (!ep) return;
      openInvmgrLecture(ep);
    });
    var modal = $('ivlModal');
    if (modal) {
      if ($('ivlClose')) $('ivlClose').addEventListener('click', closeInvmgrLecture);
      if ($('ivlOv')) $('ivlOv').addEventListener('click', closeInvmgrLecture);
      if ($('ivlPrev')) $('ivlPrev').addEventListener('click', function () {
        var ep = parseInt(this.getAttribute('data-iv-ep'), 10); if (ep) openInvmgrLecture(ep);
      });
      if ($('ivlNext')) $('ivlNext').addEventListener('click', function () {
        var ep = parseInt(this.getAttribute('data-iv-ep'), 10); if (ep) openInvmgrLecture(ep);
      });
      if ($('ivlExam')) $('ivlExam').addEventListener('click', function () {
        closeInvmgrLecture();
        openMockOv();
      });
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && !modal.hidden) closeInvmgrLecture();
      });
    }
  }

  /* =====================================================================
     🎧 음성 해설 바로 듣기 (공용 모듈 voice-explain.js · 완전 무료)
        — 문제풀이 · 무료 암기노트 400선 해설 · 오답·복습 모아보기(#blankList) 전체 카드
     ===================================================================== */
  function voiceTextForBlankCard(el) {
    var b = BLANK_BY_ID[el.getAttribute('data-qid')];
    if (!b) return null;
    var s = '';
    for (var p = 0; p < b.parts.length; p++) {
      var part = b.parts[p];
      if (part.t === 'text') s += part.v;
      else s += ((part.answers && part.answers[0]) || '');
    }
    return { sentence: s, explain: b.ex || '' };
  }
  function initVoiceExplain() {
    if (!window.VoiceExplain) return;
    window.VoiceExplain.mount({
      groups: [{
        key: 'blank400', container: '#blankList', item: '.bq',
        barLabel: '▶ 해설 전체 연속 듣기', btnHost: '.bq-head',
        scriptFor: voiceTextForBlankCard,
        onBeforeSpeak: function (el) {
          var ex = el.querySelector('.bq-ex');
          if (ex && ex.hidden) ex.hidden = false;
        }
      }]
    });
  }

  /* =====================================================================
     INIT
     ===================================================================== */
  function init() {
    initTabs();
    initCertMode();
    initQuickNav();
    initGoal();
    initLearnModes();
    initTerms();
    initTermSheet();
    initGroupInquiry();
    initVoiceExplain();
    initBlank();
    kickBlanksLoad();
    initPredict();
    initAdmin();
    initCopyButtons();
    initHomeViews();
    initFundVideo();
    initInvmgrVideo();
    /* 🔗 무료 체험 CBT(freecbt.js) → 유료 수강 코드 화면 · 인앱 강의실 연결 훅 */
    window.KofiaHook = {
      paidUnlock: goPaidUnlock,
      fundLecture: openFundLecture,
      invmgrLecture: openInvmgrLecture,
      closeCbt: function () { if (window.FreeCBT) window.FreeCBT.close(); }
    };
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

/* ══════════ 📋 환불·청약철회 규정 (2026-12-28) — 결제 전 안내 링크 → 푸터 접이식 열고 이동 ══════════ */
(function(){
  function openRefund(e){
    var a = e.target && e.target.closest ? e.target.closest('a[href="#refundPolicy"]') : null;
    if (!a) return;
    var d = document.getElementById('refundPolicy');
    if (!d) return;
    e.preventDefault();
    if (d.tagName === 'DETAILS') d.open = true;
    try { d.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (err) { d.scrollIntoView(); }
  }
  document.addEventListener('click', openRefund);
})();
