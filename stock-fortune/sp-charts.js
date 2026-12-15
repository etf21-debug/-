/* ============================================================================
   wangpro AI 주역 주식운세 — ① 나의 사주에 맞는 종목선택  ↔  ② 종목 실전 차트
   · 사주 4주(년·월·일·시) → 오행 과부족 → 주역 8괘·64괘 → 학습 관찰 종목
   · 종목 차트: 캔들 · 이동평균선(5·20·60·120) · 볼린저밴드(20,2σ)
                · 일목균형표(9/26/52 구름대) · 거래량(20일 평균) · 스토캐스틱(14,3,3)
   · 모든 계산은 이 파일 안에서만. 외부 요청 없음.
   ========================================================================== */
(function () {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };
  var ELEM_ORDER = ['목', '화', '토', '금', '수'];
  var DATA = window.OHLCV || null;

  /* ── 0. 음력 ↔ 양력 (한국천문연구원 만세력 표, 1900~2048) ─────────────── */
  var LUNAR_BASE_YEAR = 1900;
  var LUNAR_BASE_JDN = 2415051;
  var LUNAR_YEARS = [[0,5842,8],[384,1874,0],[738,3749,0],[1093,5706,5],[1476,1611,0],[1830,2715,0],[2185,5462,4],[2569,1386,0],[2923,2905,0],[3278,5970,2],[3662,1874,0],[4016,6949,6],[4400,2853,0],[4754,2635,0],[5108,4763,5],[5492,2733,0],[5847,1386,0],[6201,2921,2],[6585,2985,0],[6940,6994,7],[7324,3474,0],[7678,3365,0],[8032,6733,5],[8416,2390,0],[8770,693,0],[9124,5549,4],[9509,1748,0],[9863,3497,0],[10218,7570,2],[10602,3730,0],[10956,3366,6],[11339,1319,0],[11693,2647,0],[12048,4790,5],[12432,2778,0],[12787,1748,0],[13141,3753,3],[13525,1865,0],[13879,5779,7],[14263,2707,0],[14617,1323,0],[14971,2651,6],[15355,2413,0],[15710,2922,0],[16065,6996,4],[16449,2980,0],[16803,2889,0],[17157,6803,2],[17541,2709,0],[17895,5419,7],[18279,1325,0],[18633,2733,0],[18988,5482,5],[19372,3506,0],[19727,3492,0],[20081,7497,3],[20465,3402,0],[20819,6805,8],[21203,2710,0],[21557,1366,0],[21911,2741,6],[22295,2773,0],[22650,1746,0],[23004,3749,4],[23388,3749,0],[23743,3658,0],[24097,3222,3],[24480,2715,0],[24835,5462,7],[25219,1386,0],[25573,2905,0],[25928,5970,5],[26312,1874,0],[26666,1829,0],[27020,5707,4],[27404,2635,0],[27758,4779,8],[28142,685,0],[28496,1387,0],[28851,2921,6],[29235,3497,0],[29590,3474,0],[29944,6949,4],[30328,3365,0],[30682,6733,10],[31066,2646,0],[31420,694,0],[31774,5549,6],[32159,1748,0],[32513,3497,0],[32868,7570,5],[33252,3730,0],[33606,3366,0],[33960,2646,3],[34343,2647,0],[34698,4790,8],[35082,2906,0],[35437,1748,0],[35791,3785,5],[36175,1865,0],[36529,1683,0],[36883,5415,4],[37267,1323,0],[37621,2651,0],[37976,5466,2],[38360,874,0],[38714,6997,7],[39099,2980,0],[39453,2889,0],[39807,6803,5],[40191,2709,0],[40545,1325,0],[40899,2653,3],[41283,2733,0],[41638,5546,9],[42022,1490,0],[42376,3493,0],[42731,7498,5],[43115,3402,0],[43469,2709,0],[43823,5421,4],[44207,1366,0],[44561,2741,0],[44916,5546,2],[45300,1746,0],[45654,3749,6],[46038,3749,0],[46393,3658,0],[46747,3222,5],[47130,3227,0],[47485,1370,0],[47839,2773,3],[48223,2921,0],[48578,5970,11],[48962,1874,0],[49316,2853,0],[49670,5707,6],[50054,2635,0],[50408,1195,0],[50762,1371,5],[51146,1389,0],[51501,2921,0],[51856,6994,2],[52240,3474,0],[52594,7461,7],[52978,3365,0],[53332,2637,0],[53686,5293,5],[54070,694,0]];
  var LUNAR_LEAP_LEN = 29;

  function jdn(y, m, d) {
    var a = Math.floor((14 - m) / 12), yy = y + 4800 - a, mm = m + 12 * a - 3;
    return d + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4) - Math.floor(yy / 100) + Math.floor(yy / 400) - 32045;
  }
  function jdnToYmd(j) {
    var a = j + 32044, b = Math.floor((4 * a + 3) / 146097), c = a - Math.floor(146097 * b / 4);
    var d = Math.floor((4 * c + 3) / 1461), e = c - Math.floor(1461 * d / 4), m = Math.floor((5 * e + 2) / 153);
    var day = e - Math.floor((153 * m + 2) / 5) + 1;
    var month = m + 3 - 12 * Math.floor(m / 10);
    var year = 100 * b + d - 4800 + Math.floor(m / 10);
    return { y: year, m: month, d: day };
  }
  function lunarMonths(row) {
    var mask = row[1], leap = row[2], out = [];
    for (var m = 1; m <= 12; m++) {
      out.push({ m: m, leap: false, len: ((mask >> (m - 1)) & 1) ? 30 : 29 });
      if (m === leap) out.push({ m: m, leap: true, len: ((mask >> 12) & 1) ? 30 : 29 });
    }
    return out;
  }
  function lunarToSolar(ly, lm, ld, leap) {
    var i = ly - LUNAR_BASE_YEAR;
    if (i < 0 || i >= LUNAR_YEARS.length) return null;
    var row = LUNAR_YEARS[i], ms = lunarMonths(row), idx = -1, k;
    for (k = 0; k < ms.length; k++) { if (ms[k].m === lm && ms[k].leap === !!leap) { idx = k; break; } }
    if (idx < 0) return null;
    if (ld < 1 || ld > ms[idx].len) return null;
    var off = 0;
    for (k = 0; k < idx; k++) off += ms[k].len;
    return jdnToYmd(LUNAR_BASE_JDN + row[0] + off + (ld - 1));
  }
  function solarToLunar(y, m, d) {
    var target = jdn(y, m, d), i = -1, k;
    for (k = 0; k < LUNAR_YEARS.length; k++) {
      var start = LUNAR_BASE_JDN + LUNAR_YEARS[k][0];
      var next = (k + 1 < LUNAR_YEARS.length) ? LUNAR_BASE_JDN + LUNAR_YEARS[k + 1][0] : start + 400;
      if (target >= start && target < next) { i = k; break; }
    }
    if (i < 0) return null;
    var row = LUNAR_YEARS[i], ms = lunarMonths(row), rem = target - (LUNAR_BASE_JDN + row[0]);
    for (k = 0; k < ms.length; k++) {
      if (rem < ms[k].len) return { y: LUNAR_BASE_YEAR + i, m: ms[k].m, d: rem + 1, leap: ms[k].leap };
      rem -= ms[k].len;
    }
    return null;
  }

  /* ── 1. 오행 · 8괘 · 종목 사전 ─────────────────────────────────────────── */
  var TRIG = {
    '天': { h: '乾', nat: '하늘', el: '금', ko: '건(乾)', line: '큰 자본·우량주·결단의 자리' },
    '澤': { h: '兌', nat: '연못', el: '금', ko: '태(兌)', line: '소비·유통·기쁨의 자리' },
    '火': { h: '離', nat: '불', el: '화', ko: '리(離)', line: '빛·기술·AI의 자리' },
    '雷': { h: '震', nat: '우레', el: '목', ko: '진(震)', line: '시작·성장·중소형의 자리' },
    '風': { h: '巽', nat: '바람', el: '목', ko: '손(巽)', line: '확산·플랫폼·유통의 자리' },
    '水': { h: '坎', nat: '물', el: '수', ko: '감(坎)', line: '유동·채권·현금의 자리' },
    '山': { h: '艮', nat: '산', el: '토', ko: '간(艮)', line: '정지·부동산·자산 축적의 자리' },
    '地': { h: '坤', nat: '땅', el: '토', ko: '곤(坤)', line: '축적·배당·경작의 자리' }
  };
  var YANG_T = { 목: '雷', 화: '火', 토: '山', 금: '天', 수: '水' };
  var YIN_T = { 목: '風', 화: '火', 토: '地', 금: '澤', 수: '水' };
  var TRIG_ORDER = ['天', '澤', '火', '雷', '風', '水', '山', '地'];

  var STOCK_EL = {
    목: ['IWM'],
    화: ['QQQ', 'NVDA', 'TQQQ', 'PLTR'],
    토: ['SPY', '005930.KS'],
    금: ['AAPL', 'MSFT', 'TSLA'],
    수: ['TLT', 'SCHD']
  };
  var SHORT = {
    QQQ: 'QQQ', NVDA: 'NVDA', TQQQ: 'TQQQ', PLTR: 'PLTR', SPY: 'SPY',
    '005930.KS': '삼성전자', AAPL: 'AAPL', MSFT: 'MSFT', TSLA: 'TSLA',
    TLT: 'TLT', SCHD: 'SCHD', IWM: 'IWM'
  };
  var EL_STOCK_NOTE = {
    목: '木은 뻗어 나가는 성장의 기운 — 중소형·성장주(IWM)로 크는 힘을 받칩니다.',
    화: '火는 밝게 타오르는 확산의 기운 — AI·반도체·기술주(QQQ·NVDA·PLTR)가 그 자리입니다. 레버리지(TQQQ)는 불에 기름이라 비중을 따로 재야 합니다.',
    토: '土는 쌓고 중개하는 안정의 기운 — 시장 전체(SPY)·대표 제조(삼성전자)로 기반을 다집니다.',
    금: '金은 결단과 정밀의 기운 — 대형 우량(AAPL·MSFT)·기계(TSLA)로 규율과 실적을 봅니다.',
    수: '水는 흐르고 머무는 지혜의 기운 — 장기 국채(TLT)·배당(SCHD)으로 마르지 않는 물길을 만듭니다.'
  };
  var EL_TRIG_TEXT = {
    목: '진(震·우레)·손(巽·바람)',
    화: '리(離·불)',
    토: '간(艮·산)·곤(坤·땅)',
    금: '건(乾·하늘)·태(兌·연못)',
    수: '감(坎·물)'
  };

  function elBadge(el) { return '<span class="stk-el el-' + el + '">' + el + '</span>'; }
  function hasSym(s) { return !!(DATA && DATA.symbols && DATA.symbols[s]); }
  function symListOf(el) { return (STOCK_EL[el] || []).filter(hasSym); }

  /* ── 2. 사주 종목선택 ─────────────────────────────────────────────────── */
  var SP = { cal: 'solar', gender: 'M', leap: false };

  function spErr(msg) {
    var el = $('spErr');
    if (!el) return;
    el.textContent = msg || '';
    el.classList.toggle('show', !!msg);
  }

  function chartLines(bitsBottomToTop) {
    var h = '';
    for (var i = 0; i < 6; i++) {
      var yang = bitsBottomToTop.charAt(i) === '1';
      h += '<div class="glrow"><div class="gl' + (yang ? '' : ' broken') + '"></div></div>';
    }
    return h;
  }

  function renderSaju(v, ch, solar) {
    var box = $('spResult');
    var who = v.name ? esc(v.name) + ' 님' : '나';
    var dayEl = ch.dayEl;
    var yong = ch.yong.slice();
    var gi = ch.gi.slice();

    /* 4주 */
    var p = ch.p;
    var pillars = '<div class="saju-tbl">'
      + pillarBox('년주', p.yStem, p.yBranch)
      + pillarBox('월주', p.mStem, p.mBranch)
      + pillarBox('일주', p.dStem, p.dBranch)
      + (p.hStem === null
        ? '<div class="saju-p"><div class="pk">시주</div><div class="pv">모름</div><div class="pe">6글자</div></div>'
        : pillarBox('시주', p.hStem, p.hBranch))
      + '</div>';

    /* 오행 비중 */
    var obars = '<div class="obar">';
    ELEM_ORDER.forEach(function (E) {
      var pc = ch.pct[E], w = ch.w[E];
      var cls = ch.excess.indexOf(E) >= 0 ? ' excess' : (ch.lack.indexOf(E) >= 0 ? ' lack' : '');
      var tag = ch.excess.indexOf(E) >= 0 ? '과다' : (ch.lack.indexOf(E) >= 0 ? '부족' : '');
      obars += '<div class="obar-row' + cls + '">'
        + '<div class="obar-l">' + E + '<i>' + ELEM_H[E] + '</i></div>'
        + '<div class="obar-track"><div class="obar-fill f-' + E + '" style="width:' + Math.max(2, Math.min(100, pc)) + '%"></div>'
        + '<div class="obar-avg" style="left:20%"></div></div>'
        + '<div class="obar-v">' + fmt(pc, 0) + '%<span class="vt">' + tag + '</span></div>'
        + '</div>';
    });
    obars += '</div><div class="obar-note">점선은 균형 기준 20%입니다. 28% 이상은 넘치는 기운, 12% 이하는 모자란 기운으로 봅니다.</div>';

    /* 괘 — 상괘: 가장 강한 기운, 하괘: 보완할 기운 (성별로 음양 괘 선택) */
    var strongEl = ELEM_ORDER.slice().sort(function (a, b) { return ch.w[b] - ch.w[a]; })[0];
    var fillEl = yong[0] || GEN_BY[dayEl];
    var upT = (v.gender === 'F' ? YIN_T : YANG_T)[strongEl];
    var lowT = (v.gender === 'F' ? YIN_T : YANG_T)[fillEl];
    var hex = HEXMAP[upT + lowT] || HEXES[0];
    var bits = TRIGRAM_BITS[lowT] + TRIGRAM_BITS[upT];  /* 아래 효부터 위로 */

    var pillarsCard = '<div class="sp-card">'
      + '<div class="pf-head">① 사주 4주와 오행 비중</div>'
      + '<div class="sp-kv">' + who + ' · 양력 <b>' + solar.y + '-' + pad2(solar.m) + '-' + pad2(solar.d) + '</b>'
      + (v.cal === 'lunar' ? ' (음력 ' + v.ly + '-' + pad2(v.lm) + '-' + pad2(v.ld) + (v.leap ? ' 윤달' : '') + ')' : '')
      + (p.hStem === null ? ' · 출생시간 모름(시주 제외)' : ' · 시주 포함')
      + '</div>'
      + pillars + obars
      + '<div class="sp-kv" style="margin-top:8px;">일간 <b>' + STEM_K[p.dStem] + '(' + STEM_EL[p.dStem] + '·' + ELEM_H[STEM_EL[p.dStem]] + ')</b>'
      + ' · 신강·신약 <b>' + ch.strength + '</b> (일간을 돕는 기운 ' + fmt(ch.ratio * 100, 0) + '%)'
      + ' · 보완 <b>' + (yong.length ? yong.join('·') : '없음') + '</b>'
      + ' · 과다 <b>' + (ch.excess.length ? ch.excess.join('·') : '없음') + '</b></div>'
      + '</div>';

    /* 8괘 표 */
    var t8 = '<div class="trig8">';
    TRIG_ORDER.forEach(function (k) {
      var on = (k === upT || k === lowT);
      t8 += '<div class="' + (on ? 'on' : '') + '"><b>' + TRIG[k].h + '</b>'
        + '<small>' + TRIG[k].ko + '·' + TRIG[k].nat + '<br>' + TRIG[k].el + '(' + ELEM_H[TRIG[k].el] + ')</small></div>';
    });
    t8 += '</div>';

    /* 괘 카드 */
    var hexCard = '<div class="sp-card">'
      + '<div class="pf-head">② 주역 8괘 · 64괘 — 내 사주의 괘</div>'
      + '<div class="hex-mini">'
      + '<div class="gua-lines">' + chartLines(bits) + '</div>'
      + '<div style="min-width:0">'
      + '<div class="gua-num">제' + hex.n + '괘 · 상괘 ' + TRIG[upT].ko + ' ' + strongEl + ' · 하괘 ' + TRIG[lowT].ko + ' ' + fillEl + '</div>'
      + '<div class="gua-name">' + esc(hex.k) + '</div>'
      + '<div class="gua-han">' + esc(hex.h) + '</div>'
      + '<div class="gua-sag">' + esc(hex.s) + '</div>'
      + '</div></div>'
      + '<div class="sp-kv" style="margin-top:9px;">'
      + '<b>상괘 ' + TRIG[upT].ko + '</b>은 ' + TRIG[upT].nat + ' — ' + TRIG[upT].line + ', 내 사주에서 가장 넘치는 <b>' + strongEl + '(' + ELEM_H[strongEl] + ')</b> 기운입니다.<br>'
      + '<b>하괘 ' + TRIG[lowT].ko + '</b>은 ' + TRIG[lowT].nat + ' — ' + TRIG[lowT].line + ', 내게 모자라 채워야 할 <b>' + fillEl + '(' + ELEM_H[fillEl] + ')</b> 기운입니다.<br>'
      + '위가 세고 아래가 비면 흔들리므로, 주역은 <b>넘치는 기운을 쓰되 모자란 기운으로 받치는</b> 태도를 권합니다.'
      + (v.gender === 'F' ? ' (음의 괘 — 곤·손·리·태로 짝지었습니다)' : ' (양의 괘 — 건·진·감·간으로 짝지었습니다)')
      + '</div>'
      + '<div class="sp-kv" style="margin-top:6px;">타고난 재물의 결 — ' + esc(hex.wx) + '<br>주의할 심리 — ' + esc(hex.mind) + '</div>'
      + '<div class="sp-kv" style="margin-top:6px;">' + t8 + '</div>'
      + '</div>';

    /* 종목 카드 */
    var stk = '<div class="sp-card">'
      + '<div class="pf-head">③ 사주에 맞는 학습·관찰 종목</div>'
      + '<div class="sp-kv" style="margin-bottom:8px;">보완 기운 <b>' + (yong.length ? yong.join('·') : '—') + '</b>를 종목으로 옮긴 목록입니다. 종목을 누르면 아래 차트가 바로 그 종목으로 바뀝니다.</div>'
      + '<div class="stk-grid">';

    yong.forEach(function (E, idx) {
      var list = symListOf(E);
      if (!list.length) return;
      stk += '<div class="stk lead">'
        + '<div class="stk-h">' + elBadge(E) + '<span class="stk-t">' + E + '(' + ELEM_H[E] + ') · ' + (idx === 0 ? '1순위 보완' : '2순위 보완') + '</span>'
        + '<span class="stk-b rk1">채울 기운</span></div>'
        + '<div class="stk-why">' + esc(EL_STOCK_NOTE[E]) + '<br>' + esc(INDUSTRY[E]) + ' — 8괘 ' + esc(EL_TRIG_TEXT[E]) + '</div>'
        + '<div class="stk-btns">'
        + list.map(function (s) {
          return '<button type="button" class="stk-btn" data-sym="' + s + '">' + SHORT[s] + '<span>차트</span></button>';
        }).join('')
        + '</div></div>';
    });

    /* 과다 기운 — 관찰·주의 */
    ch.excess.forEach(function (E) {
      var list = symListOf(E);
      if (!list.length) return;
      stk += '<div class="stk warn">'
        + '<div class="stk-h">' + elBadge(E) + '<span class="stk-t">' + E + '(' + ELEM_H[E] + ') · 넘치는 기운</span>'
        + '<span class="stk-b rk-avoid">비중 주의</span></div>'
        + '<div class="stk-why">이미 ' + fmt(ch.pct[E], 0) + '%로 강한 기운입니다. 같은 결의 종목은 변동성도 함께 커지므로 <b>관찰용</b>으로만 두고, 비중은 보완 종목 쪽에 두는 편이 사주에 맞습니다.</div>'
        + '<div class="stk-btns">'
        + list.map(function (s) {
          return '<button type="button" class="stk-btn" data-sym="' + s + '">' + SHORT[s] + '<span>차트</span></button>';
        }).join('')
        + '</div></div>';
    });
    stk += '</div></div>';

    /* 읽는 법 */
    var guide = '<div class="strat" style="margin-top:10px;">'
      + '<h4>주역 원리로 읽는 법 — 상생·상극과 8괘</h4>'
      + '<ul style="margin:0;padding-left:16px;">'
      + '<li><b>상생(相生)</b> 목→화→토→금→수→목. 기운이 다음으로 도는 순서입니다. 내 사주에서 <b>모자란 기운을 낳아 주는 기운</b>이 곧 공부해야 할 산업입니다.</li>'
      + '<li><b>상극(相剋)</b> 목→토, 토→수, 수→화, 화→금, 금→목. 넘치는 기운은 이 순서로 다른 기운을 누릅니다. 그래서 과다한 오행의 산업은 <b>비중을 줄이는 자리</b>가 됩니다.</li>'
      + '<li><b>8괘</b>는 세 효의 음양으로 8가지 자연을 세운 것입니다. 건(乾)은 하늘·금, 태(兌)는 연못·금, 리(離)는 불·화, 진(震)은 우레·목, 손(巽)은 바람·목, 감(坎)은 물·수, 간(艮)은 산·토, 곤(坤)은 땅·토로 읽습니다.</li>'
      + '<li><b>64괘</b>는 이 8괘를 위아래로 겹친 것입니다. 내 사주의 괘는 <b>타고난 기운의 모양</b>이고, 매일의 괘는 <b>오늘의 때</b>입니다. 둘을 함께 보면 왜 오늘 그 종목이 끌렸는지 스스로 설명할 수 있습니다.</li>'
      + '<li>모든 풀이는 전통 상수(象數)를 교육용으로 옮긴 것이며, 종목은 매수 지시가 아니라 <b>공부할 순서</b>입니다.</li>'
      + '</ul></div>';

    box.innerHTML = pillarsCard + hexCard + stk + guide;
    box.style.display = 'block';
    try { box.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) { }

    /* 추천 종목 버튼 → 차트 */
    Array.prototype.forEach.call(box.querySelectorAll('.stk-btn'), function (b) {
      b.addEventListener('click', function () {
        var s = b.getAttribute('data-sym');
        if (!hasSym(s)) return;
        CH.sym = s;
        renderSymChips();
        drawChart();
        var sec = $('chart');
        if (sec) { try { sec.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) { } }
      });
    });
  }

  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  function runSaju() {
    spErr('');
    var birth = ($('spBirth').value || '').trim();
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(birth);
    if (!m) { spErr('생년월일을 선택해 주세요.'); $('spBirth').focus(); return; }
    var y = +m[1], mo = +m[2], da = +m[3];
    var dt = new Date(y, mo - 1, da);
    if (dt.getFullYear() !== y || dt.getMonth() !== mo - 1 || dt.getDate() !== da) { spErr('올바른 날짜가 아닙니다.'); return; }
    if (dt > new Date()) { spErr('생년월일이 오늘보다 뒤입니다.'); return; }
    if (y < 1900) { spErr('1900년 이후만 계산할 수 있습니다.'); return; }

    var solar = { y: y, m: mo, d: da };
    var stumble = null;
    if (SP.cal === 'lunar') {
      var conv = lunarToSolar(y, mo, da, SP.leap);
      if (!conv) { spErr('음력 ' + y + '년 ' + mo + '월 ' + da + '일' + (SP.leap ? ' 윤달' : '') + '을 찾을 수 없습니다. 날짜나 윤달 표시를 확인해 주세요.'); return; }
      stumble = { ly: y, lm: mo, ld: da, leap: SP.leap };
      solar = conv;
    }

    var noTime = $('spNoTime').checked;
    var tv = ($('spTime').value || '').trim();
    var hh = null, mi = null;
    if (!noTime && tv) {
      var tm = /^(\d{2}):(\d{2})$/.exec(tv);
      if (tm) { hh = +tm[1]; mi = +tm[2]; }
    }

    var ch = sajuChart(solar.y, solar.m, solar.d, hh, mi);
    var v = {
      name: ($('spName').value || '').trim(), cal: SP.cal, gender: SP.gender,
      ly: stumble ? stumble.ly : null, lm: stumble ? stumble.lm : null, ld: stumble ? stumble.ld : null,
      leap: !!SP.leap, noTime: noTime || hh === null
    };
    renderSaju(v, ch, solar);

    /* 기존 ③ 오늘의 괘 폼도 같은 생년월일로 맞춰 둔다 */
    try {
      $('fBirth').value = solar.y + '-' + pad2(solar.m) + '-' + pad2(solar.d);
      $('fTime').value = (hh === null ? '' : tv);
    } catch (e) { }

    try {
      localStorage.setItem('ws_sf_sp', JSON.stringify({
        name: v.name, birth: birth, cal: SP.cal, gender: SP.gender, time: tv, noTime: noTime, leap: SP.leap
      }));
    } catch (e) { }
  }

  /* ── 3. 지표 계산 ────────────────────────────────────────────────────── */
  var ICACHE = {};
  function sma(arr, n) {
    var out = new Array(arr.length), sum = 0, i;
    for (i = 0; i < arr.length; i++) {
      sum += arr[i];
      if (i >= n) sum -= arr[i - n];
      out[i] = (i >= n - 1) ? sum / n : null;
    }
    return out;
  }
  function smaSkip(arr, n) {
    var out = new Array(arr.length), i, j, sum, ok;
    for (i = 0; i < arr.length; i++) {
      if (i < n - 1) { out[i] = null; continue; }
      sum = 0; ok = true;
      for (j = i - n + 1; j <= i; j++) { if (arr[j] == null) { ok = false; break; } sum += arr[j]; }
      out[i] = ok ? sum / n : null;
    }
    return out;
  }
  function hhll(h, l, n) {
    var out = new Array(h.length), i, j, hi, lo;
    for (i = 0; i < h.length; i++) {
      if (i < n - 1) { out[i] = null; continue; }
      hi = -Infinity; lo = Infinity;
      for (j = i - n + 1; j <= i; j++) { if (h[j] > hi) hi = h[j]; if (l[j] < lo) lo = l[j]; }
      out[i] = { hi: hi, lo: lo };
    }
    return out;
  }
  function indicators(sym) {
    if (ICACHE[sym]) return ICACHE[sym];
    var S = DATA.symbols[sym], c = S.c, h = S.h, l = S.l, v = S.v, n = c.length, i;
    var ma = { 5: sma(c, 5), 20: sma(c, 20), 60: sma(c, 60), 120: sma(c, 120) };
    var mid = ma[20], up = new Array(n), dn = new Array(n), sd;
    for (i = 0; i < n; i++) {
      if (mid[i] == null) { up[i] = null; dn[i] = null; continue; }
      sd = 0;
      for (var j = i - 19; j <= i; j++) sd += Math.pow(c[j] - mid[i], 2);
      sd = Math.sqrt(sd / 20);
      up[i] = mid[i] + 2 * sd; dn[i] = mid[i] - 2 * sd;
    }
    var hi9 = hhll(h, l, 9), hi26 = hhll(h, l, 26), hi52 = hhll(h, l, 52);
    var conv = [], base = [], spanA = [], spanB = [];
    for (i = 0; i < n; i++) {
      conv[i] = hi9[i] ? (hi9[i].hi + hi9[i].lo) / 2 : null;
      base[i] = hi26[i] ? (hi26[i].hi + hi26[i].lo) / 2 : null;
      spanA[i] = (conv[i] != null && base[i] != null) ? (conv[i] + base[i]) / 2 : null;
      spanB[i] = hi52[i] ? (hi52[i].hi + hi52[i].lo) / 2 : null;
    }
    var rawK = new Array(n), h14 = hhll(h, l, 14);
    for (i = 0; i < n; i++) {
      if (!h14[i]) { rawK[i] = null; continue; }
      rawK[i] = (h14[i].hi === h14[i].lo) ? 50 : (c[i] - h14[i].lo) / (h14[i].hi - h14[i].lo) * 100;
    }
    var K = smaSkip(rawK, 3), D = smaSkip(K, 3);
    var vma = sma(v, 20);
    return (ICACHE[sym] = { S: S, n: n, ma: ma, bb: { mid: mid, up: up, dn: dn }, conv: conv, base: base, spanA: spanA, spanB: spanB, K: K, D: D, vma: vma });
  }

  /* ── 4. 차트 ─────────────────────────────────────────────────────────── */
  var CH = { sym: 'QQQ', range: 252, ma: true, bb: true, ichi: true, candle: true, idx: null };
  var UP = '#C0392B', DN = '#2B6CB0';

  function cssVar(name, fb) {
    var v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    return v || fb;
  }

  /* 라이트·다크 각각의 차트 색을 CSS 변수에서 읽어 온다.
     다크모드(그리고 안드로이드 강제 다크)에서 선이 배경에 묻히지 않게 하려면
     캔버스 색도 테마에 맞춰야 한다. */
  function palette() {
    return {
      up: cssVar('--ch-up', UP), dn: cssVar('--ch-dn', DN),
      volUp: cssVar('--ch-vol-up', 'rgba(192,57,43,.55)'),
      volDn: cssVar('--ch-vol-dn', 'rgba(43,108,176,.55)'),
      ma5: cssVar('--ch-ma5', '#B8860B'), ma20: cssVar('--ch-ma20', '#1D7A5F'),
      ma60: cssVar('--ch-ma60', '#2A5470'), ma120: cssVar('--ch-ma120', '#7C5FA8'),
      boll: cssVar('--ch-boll', 'rgba(169,133,42,.75)'),
      bollMid: cssVar('--ch-boll-mid', 'rgba(107,123,118,.7)'),
      conv: cssVar('--ch-conv', '#C0562E'), base: cssVar('--ch-base', '#2A5470'),
      cloudUp: cssVar('--ch-cloud-up', 'rgba(29,122,95,.13)'),
      cloudDn: cssVar('--ch-cloud-dn', 'rgba(176,58,46,.11)'),
      cloudUpLine: cssVar('--ch-cloud-up-line', 'rgba(29,122,95,.55)'),
      cloudDnLine: cssVar('--ch-cloud-dn-line', 'rgba(176,58,46,.5)'),
      cross: cssVar('--ch-cross', 'rgba(20,33,30,.45)'),
      panel: cssVar('--ch-panel', 'rgba(0,0,0,.015)'),
      lastLine: cssVar('--ch-lastline', 'rgba(192,57,43,.35)'),
      guide: cssVar('--ch-guide', 'rgba(176,58,46,.28)')
    };
  }

  function renderSymChips() {
    var box = $('chSyms');
    if (!box) return;
    if (!DATA) { box.innerHTML = '<div style="font-size:11px;color:var(--muted)">시세 데이터를 불러오지 못했습니다.</div>'; return; }
    var h = '';
    ELEM_ORDER.forEach(function (el) {
      var list = symListOf(el);
      if (!list.length) return;
      h += '<div class="ch-grp"><span class="ch-el el-' + el + '">' + el + '</span>';
      list.forEach(function (s) {
        h += '<button type="button" class="ch-sym' + (CH.sym === s ? ' on' : '') + '" data-sym="' + s + '">' + SHORT[s] + '</button>';
      });
      h += '</div>';
    });
    box.innerHTML = h;
    Array.prototype.forEach.call(box.querySelectorAll('.ch-sym'), function (b) {
      b.addEventListener('click', function () {
        CH.sym = b.getAttribute('data-sym');
        CH.idx = null;
        renderSymChips();
        drawChart();
        syncStkButtons();
      });
    });
  }
  function syncStkButtons() {
    Array.prototype.forEach.call(document.querySelectorAll('#spResult .stk-btn'), function (b) {
      b.classList.toggle('on', b.getAttribute('data-sym') === CH.sym);
    });
  }

  function fmtVol(v) { return fmt(v, 0); }

  function drawChart() {
    try { drawChartInner(); } catch (e) {
      var el = $('chRead');
      if (el) el.innerHTML = '차트를 그리지 못했습니다. 페이지를 새로 고침해 주세요. (' + (e && e.message ? e.message : e) + ')';
    }
  }

  function drawChartInner() {
    var cv = $('chCanvas');
    if (!cv) return;
    if (!DATA || !hasSym(CH.sym)) {
      var p = cv.parentElement;
      p.innerHTML = '<div style="padding:24px 12px;font-size:12px;color:var(--muted);text-align:center;">시세 데이터를 불러오지 못했습니다. 페이지를 새로 고침해 주세요.</div>';
      return;
    }
    var I = indicators(CH.sym), S = I.S, n = I.n;
    var wrap = cv.parentElement;
    var W = Math.max(260, wrap.clientWidth - 4);
    var mobile = W < 560;
    var H = mobile ? 392 : 452;
    var dpr = window.devicePixelRatio || 1;
    cv.width = Math.round(W * dpr);
    cv.height = Math.round(H * dpr);
    cv.style.height = H + 'px';
    var ctx = cv.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    var ink2 = cssVar('--ink-2', '#31433E'), muted = cssVar('--muted', '#6B7B76');
    var line = cssVar('--line', 'rgba(13,59,52,.14)'), card = cssVar('--card', '#FFFFFF');
    var P = palette();

    var padR = mobile ? 46 : 56, padL = 6, padT = 8, padB = 20;
    var plotW = W - padL - padR;
    var gap = 10;
    var bodyH = H - padT - padB;
    var hPrice = Math.round(bodyH * 0.56);
    var hVol = Math.round(bodyH * 0.17);
    var hSt = bodyH - hPrice - hVol - gap * 2;
    var pTop = padT, pBot = padT + hPrice;
    var vTop = pBot + gap, vBot = vTop + hVol;
    var sTop = vBot + gap, sBot = H - padB;

    var start = Math.max(0, n - CH.range);
    var extra = CH.ichi ? 26 : 0;
    var endX = (n - 1) + extra;
    var count = endX - start + 1;
    var xw = plotW / count;
    var X = function (i) { return padL + (i - start + 0.5) * xw; };
    var spanVal = function (arr, p) { var j = p - 26; return (j >= 0 && j < n) ? arr[j] : null; };

    /* ── 가격 범위 ── */
    var lo = Infinity, hi = -Infinity, i, p, val;
    for (p = start; p <= n - 1; p++) {
      if (S.l[p] < lo) lo = S.l[p];
      if (S.h[p] > hi) hi = S.h[p];
    }
    var addRange = function (arr, shift) {
      var to = shift ? endX : n - 1;
      for (var p2 = start; p2 <= to; p2++) {
        var j = p2 - (shift || 0);
        if (j < 0 || j >= n) continue;
        var v2 = arr[j];
        if (v2 == null) continue;
        if (v2 < lo) lo = v2;
        if (v2 > hi) hi = v2;
      }
    };
    if (CH.ma) { addRange(I.ma[5]); addRange(I.ma[20]); addRange(I.ma[60]); addRange(I.ma[120]); }
    if (CH.bb) { addRange(I.bb.up); addRange(I.bb.dn); }
    if (CH.ichi) { addRange(I.spanA, 26); addRange(I.spanB, 26); }

    var padp = (hi - lo) * 0.06 || hi * 0.02;
    var loP = lo - padp, hiP = hi + padp;
    var Y = function (v) { return pBot - (v - loP) / (hiP - loP) * (pBot - pTop); };

    /* ── 패널 배경 ── */
    ctx.fillStyle = card;
    ctx.fillRect(padL, pTop, plotW, pBot - pTop);
    ctx.fillStyle = P.panel;
    ctx.fillRect(padL, vTop, plotW, vBot - vTop);
    ctx.fillRect(padL, sTop, plotW, sBot - sTop);

    /* ── 가격 그리드 ── */
    ctx.font = '10px Pretendard, "Apple SD Gothic Neo", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    var step = niceStep(hiP - loP, 4);
    var g = Math.ceil(loP / step) * step;
    ctx.strokeStyle = line;
    ctx.lineWidth = 0.6;
    for (; g < hiP; g += step) {
      var gy = Y(g);
      ctx.beginPath(); ctx.moveTo(padL, gy); ctx.lineTo(padL + plotW, gy); ctx.stroke();
      ctx.fillStyle = muted;
      ctx.fillText(fmtNum(g, hiP < 200 ? 2 : 1), padL + plotW + 4, gy);
    }

    /* ── 구름대(일목) ── */
    if (CH.ichi) {
      for (p = start; p < endX; p++) {
        var a1 = spanVal(I.spanA, p), b1 = spanVal(I.spanB, p);
        var a2 = spanVal(I.spanA, p + 1), b2 = spanVal(I.spanB, p + 1);
        if (a1 == null || b1 == null || a2 == null || b2 == null) continue;
        ctx.beginPath();
        ctx.moveTo(X(p), Y(a1)); ctx.lineTo(X(p + 1), Y(a2));
        ctx.lineTo(X(p + 1), Y(b2)); ctx.lineTo(X(p), Y(b1));
        ctx.closePath();
        var bullish = (a1 + a2) >= (b1 + b2);
        ctx.fillStyle = bullish ? P.cloudUp : P.cloudDn;
        ctx.fill();
      }
      /* 선행스팬 경계 */
      drawLine(ctx, I.spanA, start, endX, X, Y, P.cloudUpLine, 1, [4, 3], spanVal, n);
      drawLine(ctx, I.spanB, start, endX, X, Y, P.cloudDnLine, 1, [4, 3], spanVal, n);
    }

    /* ── 볼린저 ── */
    if (CH.bb) {
      drawLine(ctx, I.bb.up, start, n - 1, X, Y, P.boll, 1, [3, 3], null, null, n);
      drawLine(ctx, I.bb.mid, start, n - 1, X, Y, P.bollMid, 1, [2, 3], null, null, n);
      drawLine(ctx, I.bb.dn, start, n - 1, X, Y, P.boll, 1, [3, 3], null, null, n);
    }

    /* ── 캔들 ── */
    var bw = Math.max(1, Math.min(9, xw * 0.62));
    for (p = start; p <= n - 1; p++) {
      var up = S.c[p] >= S.o[p];
      var col = up ? P.up : P.dn;
      ctx.strokeStyle = col;
      ctx.fillStyle = col;
      ctx.lineWidth = 1;
      var xc = X(p);
      ctx.beginPath(); ctx.moveTo(xc, Y(S.h[p])); ctx.lineTo(xc, Y(S.l[p])); ctx.stroke();
      if (!CH.candle) continue;
      var yo = Y(S.o[p]), yc = Y(S.c[p]);
      var top = Math.min(yo, yc), hgt = Math.max(1, Math.abs(yc - yo));
      ctx.fillRect(xc - bw / 2, top, bw, hgt);
    }
    if (!CH.candle) drawLine(ctx, S.c, start, n - 1, X, Y, P.up, 1.4, null, null, n);

    /* ── 이동평균선 ── */
    if (CH.ma) {
      drawLine(ctx, I.ma[5], start, n - 1, X, Y, P.ma5, 1.4, null, null, n);
      drawLine(ctx, I.ma[20], start, n - 1, X, Y, P.ma20, 1.4, null, null, n);
      drawLine(ctx, I.ma[60], start, n - 1, X, Y, P.ma60, 1.3, null, null, n);
      drawLine(ctx, I.ma[120], start, n - 1, X, Y, P.ma120, 1.2, null, null, n);
    }

    /* ── 일목 전환·기준 ── */
    if (CH.ichi) {
      drawLine(ctx, I.conv, start, n - 1, X, Y, P.conv, 1.3, null, null, n);
      drawLine(ctx, I.base, start, n - 1, X, Y, P.base, 1.3, [6, 3], null, null, n);
      /* 후행스팬: 26일 전 자리에 오늘 종가 */
      ctx.strokeStyle = P.bollMid; ctx.lineWidth = 1; ctx.setLineDash([2, 3]);
      ctx.beginPath();
      var started = false;
      for (p = start; p <= n - 27; p++) {
        var cv2 = S.c[p + 26];
        if (cv2 == null) continue;
        var xx = X(p), yy = Y(cv2);
        if (!started) { ctx.moveTo(xx, yy); started = true; } else ctx.lineTo(xx, yy);
      }
      ctx.stroke(); ctx.setLineDash([]);
    }

    /* ── 현재가 점선 ── */
    var last = S.c[n - 1];
    ctx.strokeStyle = P.lastLine; ctx.setLineDash([3, 3]); ctx.lineWidth = 0.8;
    ctx.beginPath(); ctx.moveTo(padL, Y(last)); ctx.lineTo(padL + plotW, Y(last)); ctx.stroke();
    ctx.setLineDash([]);

    /* ── 거래량 ── */
    var vmax = 0;
    for (p = start; p <= n - 1; p++) if (S.v[p] > vmax) vmax = S.v[p];
    if (I.vma[n - 1]) vmax = Math.max(vmax, I.vma[n - 1]);
    vmax = vmax * 1.1 || 1;
    var VY = function (v) { return vBot - v / vmax * (vBot - vTop); };
    for (p = start; p <= n - 1; p++) {
      ctx.fillStyle = S.c[p] >= S.o[p] ? P.volUp : P.volDn;
      var y0 = VY(S.v[p]);
      ctx.fillRect(X(p) - bw / 2, y0, Math.max(1, bw), vBot - y0);
    }
    drawLine(ctx, I.vma, start, n - 1, X, VY, P.ma5, 1.2, null, null, n);
    panelLabel(ctx, '거래량(천주) · 20일선', padL + 2, vTop + 7, card, muted);

    /* ── 스토캐스틱 ── */
    var SY = function (v) { return sBot - v / 100 * (sBot - sTop); };
    ctx.strokeStyle = P.guide; ctx.setLineDash([3, 3]); ctx.lineWidth = 0.8;
    [80, 20].forEach(function (lv) {
      ctx.beginPath(); ctx.moveTo(padL, SY(lv)); ctx.lineTo(padL + plotW, SY(lv)); ctx.stroke();
      ctx.fillStyle = muted; ctx.textAlign = 'left';
      ctx.fillText(String(lv), padL + plotW + 4, SY(lv));
    });
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(176,58,46,0.05)';
    ctx.fillRect(padL, sTop, plotW, SY(80) - sTop);
    ctx.fillRect(padL, SY(20), plotW, sBot - SY(20));
    drawLine(ctx, I.K, start, n - 1, X, SY, P.ma5, 1.3, null, null, n);
    drawLine(ctx, I.D, start, n - 1, X, SY, P.ma20, 1.3, null, null, n);
    panelLabel(ctx, '스토캐스틱 14,3,3 — %K(금) %D(녹)', padL + 2, sTop + 7, card, muted);

    /* ── x축 날짜 ── */
    ctx.fillStyle = muted; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    var ticks = mobile ? 3 : 5;
    for (var t = 0; t <= ticks; t++) {
      var idx = Math.round(start + (n - 1 - start) * t / ticks);
      if (idx > n - 1) idx = n - 1;
      var dstr = S.d[idx];
      var lab = CH.range > 130
        ? ('20' + dstr.slice(0, 2) + '.' + dstr.slice(2, 4))
        : (dstr.slice(2, 4) + '.' + dstr.slice(4, 6));
      var tx = Math.min(W - padR + 30, Math.max(padL + 14, X(idx)));
      ctx.fillText(lab, tx, sBot + 5);
    }

    /* ── 십자선 ── */
    if (CH.idx != null && CH.idx >= start && CH.idx <= n - 1) {
      var xi = X(CH.idx);
      ctx.strokeStyle = P.cross; ctx.lineWidth = 0.8; ctx.setLineDash([2, 2]);
      ctx.beginPath(); ctx.moveTo(xi, pTop); ctx.lineTo(xi, sBot); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = P.up;
      ctx.beginPath(); ctx.arc(xi, Y(S.c[CH.idx]), 2.6, 0, Math.PI * 2); ctx.fill();
    }

    updateReadout(I, CH.idx != null ? CH.idx : n - 1);
    updateNow(I);
    updateSig(I);
    updateLegend();
  }

  function panelLabel(ctx, text, x, y, card, muted) {
    ctx.save();
    ctx.font = '10px Pretendard, "Apple SD Gothic Neo", sans-serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    var w = ctx.measureText(text).width;
    ctx.globalAlpha = 0.84; ctx.fillStyle = card;
    ctx.fillRect(x - 2, y - 7, w + 5, 14);
    ctx.globalAlpha = 1; ctx.fillStyle = muted;
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  function niceStep(range, ticks) {
    var raw = range / ticks;
    var p10 = Math.pow(10, Math.floor(Math.log10(raw)));
    var n = raw / p10;
    var m = n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10;
    return m * p10;
  }
  function fmtNum(v, d) { return Number(v).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }); }

  function drawLine(ctx, arr, from, to, X, Y, color, width, dash, spanVal, n) {
    ctx.strokeStyle = color; ctx.lineWidth = width || 1;
    if (dash) ctx.setLineDash(dash); else ctx.setLineDash([]);
    ctx.beginPath();
    var started = false;
    for (var p = from; p <= to; p++) {
      var v = spanVal ? spanVal(arr, p) : ((p >= 0 && p < n) ? arr[p] : null);
      if (v == null) { started = false; continue; }
      var x = X(p), y = Y(v);
      if (!started) { ctx.moveTo(x, y); started = true; } else ctx.lineTo(x, y);
    }
    ctx.stroke(); ctx.setLineDash([]);
  }

  function updateReadout(I, idx) {
    var S = I.S, el = $('chRead'), i = idx;
    var chg = (i > 0) ? (S.c[i] / S.c[i - 1] - 1) * 100 : 0;
    var volPct = I.vma[i] ? S.v[i] / I.vma[i] * 100 : null;
    var ds = S.d[i];
    el.innerHTML = '<b>' + '20' + ds.slice(0, 2) + '-' + ds.slice(2, 4) + '-' + ds.slice(4, 6) + '</b> · 시 ' + fmtNum(S.o[i], 2)
      + ' 고 ' + fmtNum(S.h[i], 2) + ' 저 ' + fmtNum(S.l[i], 2) + ' 종 ' + fmtNum(S.c[i], 2)
      + ' <span class="' + (chg >= 0 ? 'up' : 'down') + '">(' + (chg >= 0 ? '+' : '') + fmt(chg, 2) + '%)</span>'
      + ' · 거래량 ' + fmtVol(S.v[i]) + '천주' + (volPct ? '(' + fmt(volPct, 0) + '%)' : '')
      + ' · %K ' + (I.K[i] != null ? fmt(I.K[i], 1) : '—') + ' %D ' + (I.D[i] != null ? fmt(I.D[i], 1) : '—');
  }
  function updateNow(I) {
    var S = I.S, n = I.n, i = n - 1, el = $('chNow');
    var chg = (S.c[i] / S.c[i - 1] - 1) * 100;
    el.innerHTML = '<b>' + esc(S.name) + '</b>'
      + '<span style="font-size:12px;font-weight:700;color:var(--ink)">' + fmtNum(S.c[i], 2) + '</span>'
      + '<span class="' + (chg >= 0 ? 'up' : 'down') + '" style="font-weight:800">' + (chg >= 0 ? '+' : '') + fmt(chg, 2) + '%</span>'
      + '<span style="font-size:10.5px">20' + S.d[i].slice(0, 2) + '-' + S.d[i].slice(2, 4) + '-' + S.d[i].slice(4, 6) + ' 종가 · ' + esc(S.role) + '</span>';
    var m = $('chAsOf');
    if (m) m.textContent = '기준 20' + S.d[i].slice(0, 2) + '-' + S.d[i].slice(2, 4) + '-' + S.d[i].slice(4, 6) + ' 종가 · Yahoo Finance 일간';
  }
  function updateLegend() {
    var el = $('chLeg'), h = '';
    if (CH.candle) h += '<span><i style="background:var(--ch-up)"></i>양봉</span><span><i style="background:var(--ch-dn)"></i>음봉</span>';
    if (CH.ma) h += '<span><i style="background:var(--ch-ma5)"></i>5일</span><span><i style="background:var(--ch-ma20)"></i>20일</span><span><i style="background:var(--ch-ma60)"></i>60일</span><span><i style="background:var(--ch-ma120)"></i>120일</span>';
    if (CH.bb) h += '<span><i style="background:var(--ch-boll)"></i>볼린저 ±2σ</span>';
    if (CH.ichi) h += '<span><i style="background:var(--ch-conv)"></i>전환선9</span><span><i style="background:var(--ch-base)"></i>기준선26</span><span><i style="background:var(--ch-cloud-up-line)"></i>구름(양운)</span><span><i style="background:var(--ch-cloud-dn-line)"></i>구름(음운)</span>';
    el.innerHTML = h;
  }

  function updateSig(I) {
    var S = I.S, n = I.n, i = n - 1, el = $('chSig');
    var rows = [], c = S.c[i];
    var ma5 = I.ma[5][i], ma20 = I.ma[20][i], ma60 = I.ma[60][i], ma120 = I.ma[120][i];
    /* ① 이평선 */
    var align = '혼조', acls = 'p-mid';
    if (ma5 > ma20 && ma20 > ma60 && ma60 > ma120) { align = '정배열'; acls = 'p-pos'; }
    else if (ma5 < ma20 && ma20 < ma60 && ma60 < ma120) { align = '역배열'; acls = 'p-neg'; }
    var gap20 = (c / ma20 - 1) * 100;
    var sl = (I.ma[20][i] / I.ma[20][i - 5] - 1) * 100;
    rows.push({
      k: '① 이평선', b: align, cls: acls,
      t: '5일 <b>' + fmtNum(ma5, 2) + '</b> · 20일 <b>' + fmtNum(ma20, 2) + '</b> · 60일 <b>' + fmtNum(ma60, 2) + '</b> · 120일 <b>' + fmtNum(ma120, 2) + '</b> — 현재가는 20일선 '
        + (gap20 >= 0 ? '<b>위 +' : '<b>아래 ') + fmt(Math.abs(gap20), 1) + '%</b>, 20일선은 5일 전보다 <b>' + (sl >= 0 ? '+' : '−') + fmt(Math.abs(sl), 1) + '%</b>(' + (sl >= 0 ? '상승' : '하락') + ')'
    });
    /* ② 볼린저 */
    var up = I.bb.up[i], mid = I.bb.mid[i], dn = I.bb.dn[i];
    var pb = (c - dn) / (up - dn);
    var bwv = (up - dn) / mid * 100;
    var bwp = null, cnt = 0, sum = 0;
    for (var q = i - 19; q <= i; q++) { if (q >= 0) { sum += (I.bb.up[q] - I.bb.dn[q]) / I.bb.mid[q] * 100; cnt++; } }
    if (cnt) bwp = sum / cnt;
    var pbWord = pb >= 0.85 ? '상단 밴드 접근' : pb >= 0.5 ? '중심선 위' : pb >= 0.15 ? '중심선 아래' : '하단 밴드 접근';
    var pbCls = pb >= 0.85 ? 'p-mid' : pb >= 0.5 ? 'p-pos' : pb >= 0.15 ? 'p-mid' : 'p-neg';
    rows.push({
      k: '② 볼린저', b: pbWord, cls: pbCls,
      t: '상단 <b>' + fmtNum(up, 2) + '</b> · 중심(20일) <b>' + fmtNum(mid, 2) + '</b> · 하단 <b>' + fmtNum(dn, 2) + '</b> — %b <b>' + fmt(pb, 2) + '</b>(0=하단, 1=상단), 밴드 폭 <b>' + fmt(bwv, 1) + '%</b>' + (bwp ? ' (20일 평균 ' + fmt(bwp, 1) + '% 대비 ' + (bwv >= bwp ? '확장' : '축소') + ')' : '')
    });
    /* ③ 일목 */
    var ca = I.spanA[i - 26], cb = I.spanB[i - 26];
    var conv = I.conv[i], base = I.base[i];
    var cloudPos = '구름대 자료 없음', cloudCls = 'p-mid';
    if (ca != null && cb != null) {
      var top = Math.max(ca, cb), bot = Math.min(ca, cb);
      if (c > top) { cloudPos = '구름 위'; cloudCls = 'p-pos'; }
      else if (c < bot) { cloudPos = '구름 아래'; cloudCls = 'p-neg'; }
      else { cloudPos = '구름 안'; cloudCls = 'p-mid'; }
    }
    var chikou = (i >= 26) ? (c - S.c[i - 26]) : null;
    rows.push({
      k: '③ 일목균형표', b: cloudPos, cls: cloudCls,
      t: '전환선(9) <b>' + fmtNum(conv, 2) + '</b> · 기준선(26) <b>' + fmtNum(base, 2) + '</b> · 구름 상단 <b>' + (ca != null ? fmtNum(Math.max(ca, cb), 2) : '—') + '</b> / 하단 <b>' + (ca != null ? fmtNum(Math.min(ca, cb), 2) : '—') + '</b> — '
        + (conv >= base ? '전환선이 기준선 위(단기 우위)' : '전환선이 기준선 아래(단기 열위)') + ', 구름은 <b>' + (ca != null && ca >= cb ? '양운(상승 구름)' : '음운(하락 구름)') + '</b>'
        + (chikou != null ? ', 후행스팬은 26일 전 종가보다 <b>' + (chikou >= 0 ? '위' : '아래') + '</b>' : '')
    });
    /* ④ 거래량 */
    var vr = I.vma[i] ? S.v[i] / I.vma[i] * 100 : 0;
    var vw = vr >= 150 ? '급증' : vr >= 110 ? '증가' : vr >= 75 ? '평균' : '한산';
    var vcls = vr >= 150 ? 'p-neg' : vr >= 110 ? 'p-pos' : vr >= 75 ? 'p-mid' : 'p-neg';
    rows.push({
      k: '④ 거래량', b: vw, cls: vcls,
      t: '오늘 <b>' + fmtVol(S.v[i]) + '천주</b> / 20일 평균 <b>' + fmtVol(I.vma[i] || 0) + '천주</b> = <b>' + fmt(vr, 0) + '%</b> — 종가는 전일보다 <b>' + (c >= S.c[i - 1] ? '+' : '−') + fmt(Math.abs(c / S.c[i - 1] - 1) * 100, 2) + '%</b>, ' + ((c >= S.c[i - 1] && vr >= 110) ? '가격 상승과 거래량 증가가 같은 방향(매수 유입)'
        : (c < S.c[i - 1] && vr >= 110) ? '가격 하락에 거래량이 늘어 매도 물량 출회'
        : (c >= S.c[i - 1] && vr < 75) ? '가격은 올랐지만 거래량이 한산해 힘이 약한 반등'
        : (c < S.c[i - 1] && vr < 75) ? '가격과 거래량 모두 잠잠한 조정'
        : '가격과 거래량이 평균 수준에서 함께 움직임')
    });
    /* ⑤ 스토캐스틱 */
    var K = I.K[i], D = I.D[i];
    var sw = K >= 80 ? '과매수' : K <= 20 ? '과매도' : '중립';
    var scls = K >= 80 ? 'p-neg' : K <= 20 ? 'p-pos' : 'p-mid';
    rows.push({
      k: '⑤ 스토캐스틱', b: sw, cls: scls,
      t: '%K <b>' + fmt(K, 1) + '</b> · %D <b>' + fmt(D, 1) + '</b> — ' + (K >= D ? '%K가 %D 위(단기 상승 모멘텀)' : '%K가 %D 아래(단기 하락 모멘텀)')
        + ', 80 이상 과매수 · 20 이하 과매도 구간(보조지표)'
    });

    var h = '<div class="ind-rows">';
    rows.forEach(function (r) {
      h += '<div class="ind-row"><span class="ib ' + r.cls + '">' + r.b + '</span><span class="it"><b>' + r.k + '</b> ' + r.t + '</span></div>';
    });
    h += '</div>';

    /* 종합 한 줄 */
    var trendWord = align === '정배열' ? '상승 추세(정배열)' : align === '역배열' ? '하락 추세(역배열)' : '추세 혼조';
    var killed = [];
    if (cloudPos === '구름 위') killed.push('구름대 위'); else if (cloudPos === '구름 아래') killed.push('구름대 아래');
    var sum = '<b>' + esc(S.name) + '</b>는 ' + trendWord + '이고, 현재가가 20일선 ' + (gap20 >= 0 ? '위' : '아래') + '·' + (killed.length ? killed[0] : '구름 안') + '이며, '
      + '거래량은 20일 평균의 ' + fmt(vr, 0) + '%, 스토캐스틱 %K는 ' + fmt(K, 1) + '(' + sw + ')입니다. '
      + (align === '정배열' && vr >= 110 ? '추세와 수급이 같은 방향을 가리키는 구간입니다.' : align === '역배열' ? '추세는 아직 아래를 향하고 있어 반등과 추세 전환을 구분해 볼 자리입니다.' : '신호가 엇갈리는 구간이라 지표 하나로 단정하기 어렵습니다.');
    el.innerHTML = h + '<div class="ind-sum">📌 ' + sum + '<br><span style="color:var(--muted);font-size:10.4px;">위 수치는 과거 데이터로 계산한 객관적 값이며, 매수·매도 판단은 아닙니다.</span></div>';
  }

  /* ── 5. 초기화 ───────────────────────────────────────────────────────── */
  function init() {
    /* 사주 폼 */
    var calChips = document.querySelectorAll('#spCal .chip');
    Array.prototype.forEach.call(calChips, function (b) {
      b.addEventListener('click', function () {
        SP.cal = b.getAttribute('data-cal');
        Array.prototype.forEach.call(calChips, function (x) { x.classList.toggle('on', x === b); });
        var lw = $('spLeapWrap');
        if (lw) lw.style.display = SP.cal === 'lunar' ? 'flex' : 'none';
      });
    });
    var gChips = document.querySelectorAll('#spGender .chip');
    Array.prototype.forEach.call(gChips, function (b) {
      b.addEventListener('click', function () {
        SP.gender = b.getAttribute('data-g');
        Array.prototype.forEach.call(gChips, function (x) { x.classList.toggle('on', x === b); });
      });
    });
    var leap = $('spLeap');
    if (leap) leap.addEventListener('change', function () { SP.leap = leap.checked; });
    var nt = $('spNoTime');
    if (nt) nt.addEventListener('change', function () { $('spTime').disabled = nt.checked; });
    $('spRun').addEventListener('click', runSaju);
    $('spBirth').addEventListener('keydown', function (e) { if (e.key === 'Enter') runSaju(); });

    try {
      var s = JSON.parse(localStorage.getItem('ws_sf_sp') || 'null');
      if (s) {
        if (s.name) $('spName').value = s.name;
        if (s.birth) $('spBirth').value = s.birth;
        if (s.time) $('spTime').value = s.time;
        if (s.noTime && nt) { nt.checked = true; $('spTime').disabled = true; }
        if (s.cal === 'lunar') {
          SP.cal = 'lunar';
          Array.prototype.forEach.call(calChips, function (x) { x.classList.toggle('on', x.getAttribute('data-cal') === 'lunar'); });
          if ($('spLeapWrap')) $('spLeapWrap').style.display = 'flex';
          if (s.leap && leap) { leap.checked = true; SP.leap = true; }
        }
        if (s.gender === 'F') {
          SP.gender = 'F';
          Array.prototype.forEach.call(gChips, function (x) { x.classList.toggle('on', x.getAttribute('data-g') === 'F'); });
        }
      }
    } catch (e) { }

    if (!DATA) {
      renderSymChips();
      return;
    }
    if (!hasSym(CH.sym)) CH.sym = Object.keys(DATA.symbols)[0];
    if (window.innerWidth < 760) {
      CH.range = 126;
      var rch = $('chRange').querySelectorAll('.chip');
      Array.prototype.forEach.call(rch, function (x) { x.classList.toggle('on', x.getAttribute('data-r') === '126'); });
    }
    renderSymChips();

    Array.prototype.forEach.call($('chRange').querySelectorAll('.chip'), function (b) {
      b.addEventListener('click', function () {
        CH.range = +b.getAttribute('data-r');
        Array.prototype.forEach.call($('chRange').querySelectorAll('.chip'), function (x) { x.classList.toggle('on', x === b); });
        drawChart();
      });
    });
    Array.prototype.forEach.call($('chTog').querySelectorAll('.chip'), function (b) {
      b.addEventListener('click', function () {
        var t = b.getAttribute('data-t');
        CH[t] = !CH[t];
        b.classList.toggle('on', CH[t]);
        if (t === 'ichi') CH.idx = null;
        drawChart();
      });
    });

    var cv = $('chCanvas');
    function posIndex(ev) {
      var r = cv.getBoundingClientRect();
      var x = (ev.clientX - r.left) / r.width * cv.width / (window.devicePixelRatio || 1);
      var I = indicators(CH.sym), n = I.n;
      var padL = 6, padR = (r.width < 560 ? 46 : 56);
      var plotW = r.width - padL - padR;
      var extra = CH.ichi ? 26 : 0;
      var start = Math.max(0, n - CH.range), endX = n - 1 + extra;
      var xw = plotW / (endX - start + 1);
      var idx = Math.round((x - padL) / xw - 0.5) + start;
      return Math.max(start, Math.min(n - 1, idx));
    }
    cv.addEventListener('click', function (ev) { CH.idx = posIndex(ev); drawChart(); });
    cv.addEventListener('pointermove', function (ev) {
      if (ev.pointerType === 'mouse' && ev.buttons === 0) { CH.idx = posIndex(ev); drawChart(); }
    });
    cv.addEventListener('pointerleave', function () { if (CH.idx != null) { CH.idx = null; drawChart(); } });

    var rt = null;
    window.addEventListener('resize', function () {
      clearTimeout(rt);
      rt = setTimeout(drawChart, 150);
    });

    /* 시스템 다크모드가 도중에 바뀌어도 차트 색을 다시 칠한다 */
    try {
      var mq = window.matchMedia('(prefers-color-scheme: dark)');
      var onScheme = function () { drawChart(); };
      if (mq.addEventListener) mq.addEventListener('change', onScheme);
      else if (mq.addListener) mq.addListener(onScheme);
    } catch (e) { }

    drawChart();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
