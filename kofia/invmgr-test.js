/* =====================================================================
   투자자산운용사 무료 3분 실력 진단기 — kofia/invmgr-test.js
   · 10문항 (1과목 3 · 2과목 3 · 3과목 4, 계산 3문항) — 전부 자체 제작 실전모의고사 원문
   · 3분 타이머(선택) · 즉시 채점 · 과목별/코드별 약점 진단
   · 로그인 없음 · 개인정보 수집 0 · 외부 전송 0 · 유료 API 0원
   ===================================================================== */
(function () {
  'use strict';

  var SUBJECTS = {
    1: { label: '1과목', short: '1과목 금융상품·세제', full: '1과목 금융상품 및 세제' },
    2: { label: '2과목', short: '2과목 투자운용Ⅱ', full: '2과목 투자운용 및 전략Ⅱ' },
    3: { label: '3과목', short: '3과목 투자운용Ⅰ', full: '3과목 투자운용 및 전략Ⅰ' }
  };

  /* 난이도 하·중·상 · 빈출 별점(★☆☆☆☆~★★★★★) · 정답 · 한 줄 해설 · 약점 코드 [C-XX]
     출처: 3호 투자자산운용사 실전모의고사 제1회~제3회 (100% 자체 제작) */
  var QUESTIONS = [
    {
      n: 1, round: 1, no: 4, subject: 1, code: 'C-02',
      codeTitle: '집합투자기구의 종류와 투자한도 핵심 숫자',
      topic: '증권집합투자기구 — 50% 초과',
      difficulty: '중', freq: 3, calc: false,
      question: '증권집합투자기구에 대한 설명으로 가장 옳은 것은?',
      options: [
        '집합투자재산의 60% 이상을 주식에 투자하는 기구',
        '집합투자재산의 50% 이상을 증권에 투자하는 기구',
        '집합투자재산 전부를 단기금융상품에만 투자하는 기구이다',
        '집합투자재산의 50%를 초과하여 증권에 투자하는 기구'
      ],
      answer: 3,
      exp: '증권집합투자기구는 집합투자재산의 50%를 ‘초과’하여 증권에 투자하는 기구입니다(자본시장법 제229조). ‘50% 이상’과 주식형 분류 기준인 60%는 함정입니다.'
    },
    {
      n: 2, round: 1, no: 8, subject: 1, code: 'C-03',
      codeTitle: '집합투자기구의 기관 · 기준가격 · 환매',
      topic: '기준가격 = 순자산총액 ÷ 총좌수 × 1,000',
      difficulty: '중', freq: 3, calc: true,
      question: '어떤 집합투자기구의 순자산총액이 1,800억 원이고 수익증권 총좌수가 1,500억 좌다. 1,000좌당 기준가격은?',
      options: ['900원', '1,200원', '1,333원', '1,800원'],
      answer: 1,
      exp: '기준가격 = 순자산총액 ÷ 총좌수 × 1,000 = 1,800억 ÷ 1,500억 × 1,000 = 1,200원입니다. 1,000좌당 표시이므로 ×1,000을 빠뜨리지 마세요.'
    },
    {
      n: 3, round: 1, no: 14, subject: 1, code: 'C-04',
      codeTitle: '금융소득 과세 — 15.4% 원천징수와 2,000만 원 종합과세',
      topic: '2026년 시행 고배당기업 배당소득 분리과세',
      difficulty: '중', freq: 2, calc: false,
      question: '2026년부터 시행되는 고배당기업 배당소득 분리과세의 대상 요건으로 옳은 것은?',
      options: [
        '배당성향이 20% 이상이면 규모와 관계없이 모든 상장법인이 해당한다',
        '배당총액이 1,000억 원을 넘는 모든 법인이 해당한다',
        '전년 대비 현금배당이 감소하지 않고 배당성향이 40% 이상인 상장법인',
        '무배당 법인이 배당을 시작하면 모두 해당한다'
      ],
      answer: 2,
      exp: '전년 대비 현금배당이 감소하지 않고 배당성향 40% 이상인 상장법인(또는 배당성향 25% 이상 + 배당 10% 이상 증가)이 대상입니다. 세율은 14·20·25·30% 4단계입니다.'
    },
    {
      n: 4, round: 1, no: 27, subject: 2, code: 'C-42',
      codeTitle: '부동산 투자와 리츠 — NOI · Cap Rate · LTV · DSCR',
      topic: '부동산 Cap Rate 계산',
      difficulty: '중', freq: 3, calc: true,
      question: 'NOI가 연 4,800만 원인 상업용 부동산의 가격이 8억 원이다. Cap Rate는?',
      options: ['4.8%', '6.0%', '8.0%', '16.7%'],
      answer: 1,
      exp: 'Cap Rate = NOI ÷ 가격 = 4,800만 원 ÷ 8억 원 = 0.06, 즉 6.0%입니다. 가격 ÷ NOI(16.7%)로 뒤집어 계산하지 않도록 주의하세요.'
    },
    {
      n: 5, round: 1, no: 41, subject: 2, code: 'C-45',
      codeTitle: '성과평가 지표 — 샤프 · 트레이너 · 젠센 알파 · 정보비율',
      topic: '시간가중수익률(TWR) vs 금액가중수익률(MWR)',
      difficulty: '중', freq: 3, calc: false,
      question: '시간가중수익률(TWR)과 금액가중수익률(MWR)에 대한 설명으로 가장 옳은 것은?',
      options: [
        'TWR은 투자자의 입출금 시점·규모에 큰 영향을 받는다',
        'MWR은 운용자의 종목선택 능력만을 평가하기에 적합하다',
        '두 지표는 계산 방식이 같고 이름만 다르다',
        'TWR은 현금흐름의 영향을 제거해 운용자 평가에 적합하고, MWR은 투자자의 실제 경험 수익률에 가깝다'
      ],
      answer: 3,
      exp: 'TWR은 기간별 수익률을 기하연결해 현금흐름의 영향을 제거하므로 운용자 평가에, MWR(IRR)은 입출금 시점·규모를 반영하므로 투자자의 실제 경험 수익률에 가깝습니다.'
    },
    {
      n: 6, round: 1, no: 42, subject: 2, code: 'C-46',
      codeTitle: '리스크 측정 — VaR · CVaR · 스트레스테스트',
      topic: '리스크 측정 — VaR(위험가치)',
      difficulty: '하', freq: 2, calc: false,
      question: 'VaR(위험가치)에 대한 설명으로 가장 옳은 것은?',
      options: [
        '어떠한 경우에도 이 값을 초과하는 손실이 절대 발생하지 않음을 보장하는 금액이다',
        '손실이 VaR를 초과한 꼬리 구간의 평균 손실이다',
        '포트폴리오의 기대수익률을 뜻한다',
        '주어진 신뢰수준과 보유기간에서 정상적 시장상황 하에 예상되는 최대 손실액이다'
      ],
      answer: 3,
      exp: 'VaR은 주어진 신뢰수준과 보유기간에서 ‘정상적 시장상황’ 하에 예상되는 최대 손실액입니다. 초과 손실이 절대 없다는 보장이 아니며, 꼬리 구간의 평균 손실은 CVaR입니다.'
    },
    {
      n: 7, round: 1, no: 59, subject: 3, code: 'C-11',
      codeTitle: '금소법 6대 판매원칙 — 제17조부터 제22조까지',
      topic: '금소법 설명의무(제19조) — 중요사항 설명 + 설명서 제공',
      difficulty: '중', freq: 2, calc: false,
      question: '금소법상 설명의무(제19조)에 대한 설명으로 옳은 것은?',
      options: [
        '상품 내용·투자위험·위험등급·수수료·청약철회 기한 등 중요사항을 이해할 수 있도록 설명하고 설명서를 제공한다',
        '고객이 설명을 요청하지 않으면 설명하지 않아도 된다',
        '설명의무 위반은 과태료 3천만 원 이하에 그친다',
        '이미 가입한 유사상품이 있으면 설명을 생략할 수 있다'
      ],
      answer: 0,
      exp: '제19조 설명의무는 상품 내용·투자위험·위험등급·수수료·청약철회 기한 등 중요사항을 이해할 수 있도록 설명하고 설명서를 제공·이해 확인하는 것입니다. 위반 시 과태료 1억 원 이하 + 과징금입니다.'
    },
    {
      n: 8, round: 1, no: 84, subject: 3, code: 'C-29',
      codeTitle: '효율적 시장가설(EMH) 3형태와 시장이상현상',
      topic: '효율적 시장가설(EMH) 3형태 — 약형·준강형·강형',
      difficulty: '중', freq: 1, calc: false,
      question: '효율적 시장가설(EMH)의 형태에 대한 설명으로 옳은 것은?',
      options: [
        '준강형이 성립하면 모든 공개정보가 가격에 반영되어 기본적 분석으로 초과수익을 얻기 어렵다',
        '약형이 성립하면 기본적 분석으로도 초과수익을 얻을 수 없다',
        '강형이 성립하면 내부정보를 이용해 초과수익을 얻을 수 있다',
        '약형은 공개되지 않은 내부정보까지 가격에 반영된다고 본다'
      ],
      answer: 0,
      exp: '준강형이 성립하면 모든 공개정보가 가격에 반영되어 기본적 분석으로 초과수익을 얻기 어렵습니다. 약형은 과거 가격·거래량, 강형은 내부정보까지 반영합니다.'
    },
    {
      n: 9, round: 1, no: 75, subject: 3, code: 'C-22',
      codeTitle: 'CAPM — 베타와 기대수익률',
      topic: 'CAPM 기대수익률 — 2.5% + 1.4 × (8.5% − 2.5%) = 10.9%',
      difficulty: '중', freq: 2, calc: true,
      question: '무위험수익률 2.5%, 시장포트폴리오 기대수익률 8.5%일 때 베타가 1.4인 자산의 CAPM 기대수익률은?',
      options: ['8.4%', '10.9%', '11.9%', '14.4%'],
      answer: 1,
      exp: 'E(Ri) = Rf + β × [E(Rm) − Rf] = 2.5% + 1.4 × (8.5% − 2.5%) = 2.5% + 8.4% = 10.9%입니다. 시장위험프리미엄 6%를 빼먹지 마세요.'
    },
    {
      n: 10, round: 3, no: 90, subject: 3, code: 'C-33',
      codeTitle: '듀레이션 — 맥컬레이 · 수정듀레이션과 가격민감도',
      topic: '듀레이션 — D* = D ÷ (1 + y/m), 쿠폰·만기·제로쿠폰 관계',
      difficulty: '중', freq: 2, calc: false,
      question: '듀레이션과 만기·쿠폰의 관계에 대한 설명으로 가장 적절한 것은?',
      options: [
        '쿠폰이 클수록 듀레이션이 길어진다',
        '만기가 길수록 듀레이션이 짧아진다',
        '수정듀레이션은 맥컬레이 듀레이션을 (1 + 만기수익률)로 나눈 값이다',
        '제로쿠폰채의 맥컬레이 듀레이션은 항상 만기보다 짧게 계산되는 특징이 있다'
      ],
      answer: 2,
      exp: '수정듀레이션 = 맥컬레이 듀레이션 ÷ (1 + YTM/m)입니다. 쿠폰이 클수록·만기가 짧을수록 듀레이션이 짧아지고, 제로쿠폰채의 맥컬레이 듀레이션은 만기와 같습니다.'
    }
  ];

  var TOTAL = QUESTIONS.length;      /* 10문항 × 10점 = 100점 */
  var TIME_LIMIT = 180;              /* 3분 */
  var SRC_LINE = '출처: wangpro.kr · 투자자산운용사 무료 3분 실력 진단기 (금융자격증4종 합격 캠퍼스)';
  var VIDEOS = {
    1: { title: '요약 1강', id: 'W4wcY8Zkz2s', sub: '금융상품 4유형·집합투자기구 6종 — 금융상품 및 세제 UNIT 01~02 · 11:58' },
    2: { title: '요약 2강', id: 'aRQSXuQ26Eo', sub: '집합투자기구의 기관·기준가격·환매·보수 — 금융상품 및 세제 UNIT 03 · 11:57' }
  };

  var state = { idx: 0, answers: [], timerOn: true, remain: TIME_LIMIT, timerId: null, timedOut: false, finished: false, result: null };
  var lastFocus = null;

  function $(id) { return document.getElementById(id); }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function stars5(f) { var s = ''; for (var i = 0; i < 5; i++) s += (i < f ? '★' : '☆'); return s; }
  function norm(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }

  /* ───────────── 화면 전환 ───────────── */
  function showView(name) {
    $('startView').hidden = (name !== 'start');
    $('quizView').hidden = (name !== 'quiz');
    $('resultView').hidden = (name !== 'result');
  }

  /* ───────────── 시작 ───────────── */
  function startQuiz() {
    stopTimer();
    state.idx = 0;
    state.answers = [];
    for (var i = 0; i < TOTAL; i++) state.answers.push(-1);
    state.timerOn = true;
    state.remain = TIME_LIMIT;
    state.timedOut = false;
    state.finished = false;
    state.result = null;
    updateTimerUI();
    setTimerToggleUI();
    showView('quiz');
    renderQuestion();
    startTimer();
    try { window.scrollTo(0, 0); } catch (e) {}
  }

  /* ───────────── 타이머 ───────────── */
  function startTimer() {
    stopTimer();
    if (!state.timerOn) return;
    state.timerId = window.setInterval(function () {
      if (state.finished) { stopTimer(); return; }
      state.remain -= 1;
      if (state.remain <= 0) {
        state.remain = 0;
        updateTimerUI();
        stopTimer();
        finish(true);
        return;
      }
      updateTimerUI();
    }, 1000);
  }
  function stopTimer() {
    if (state.timerId) { window.clearInterval(state.timerId); state.timerId = null; }
  }
  function updateTimerUI() {
    var wrap = $('timerWrap');
    var txt = $('timerTxt');
    if (!wrap || !txt) return;
    if (!state.timerOn) {
      wrap.classList.remove('low');
      txt.textContent = '타이머 꺼짐';
      return;
    }
    txt.textContent = pad2(Math.floor(state.remain / 60)) + ':' + pad2(state.remain % 60);
    if (state.remain <= 30) wrap.classList.add('low'); else wrap.classList.remove('low');
  }
  function setTimerToggleUI() {
    var btn = $('timerToggle');
    if (!btn) return;
    btn.setAttribute('aria-pressed', state.timerOn ? 'true' : 'false');
    btn.textContent = state.timerOn ? '타이머 끄기' : '타이머 켜기';
  }
  function toggleTimer() {
    if (state.finished) return;
    state.timerOn = !state.timerOn;
    if (state.timerOn) {
      if (state.remain <= 0) state.remain = TIME_LIMIT;
      startTimer();
    } else {
      stopTimer();
    }
    setTimerToggleUI();
    updateTimerUI();
  }

  /* ───────────── 문제 렌더 ───────────── */
  function renderQuestion() {
    var q = QUESTIONS[state.idx];
    var subj = SUBJECTS[q.subject];
    $('qNo').textContent = String(state.idx + 1);
    $('progressFill').style.width = (Math.round(((state.idx + 1) / TOTAL) * 100)) + '%';
    $('qSubj').textContent = subj.short;
    $('qCode').textContent = '[' + q.code + ']';
    $('qDiff').textContent = '난이도 ' + q.difficulty;
    var calcPill = $('qCalc');
    if (calcPill) calcPill.hidden = !q.calc;
    $('qStars').textContent = stars5(q.freq);
    $('qStars').setAttribute('aria-label', '빈출 별점 5점 만점에 ' + q.freq + '점');
    $('qSource').textContent = '3호 투자자산운용사 자체 제작 실전모의고사 제' + q.round + '회 ' + q.no + '번 · '
      + q.code + ' ' + q.codeTitle;
    $('qText').textContent = q.question;

    var list = $('optList');
    while (list.firstChild) list.removeChild(list.firstChild);
    for (var i = 0; i < q.options.length; i++) {
      (function (oi) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'opt' + (state.answers[state.idx] === oi ? ' sel' : '');
        b.setAttribute('role', 'radio');
        b.setAttribute('aria-checked', state.answers[state.idx] === oi ? 'true' : 'false');
        b.setAttribute('data-opt', String(oi));

        var mk = document.createElement('span');
        mk.className = 'opt-mark';
        mk.setAttribute('aria-hidden', 'true');
        mk.textContent = '①②③④'.charAt(oi);

        var tx = document.createElement('span');
        tx.className = 'opt-tx';
        tx.textContent = q.options[oi];

        b.appendChild(mk);
        b.appendChild(tx);
        b.addEventListener('click', function () { selectOption(oi); });
        list.appendChild(b);
      })(i);
    }

    $('prevBtn').disabled = (state.idx === 0);
    var next = $('nextBtn');
    next.disabled = (state.answers[state.idx] < 0);
    next.textContent = (state.idx === TOTAL - 1) ? '⚡ 즉시 채점하고 결과 보기' : '다음 문제 ›';
  }

  function selectOption(oi) {
    if (state.finished) return;
    state.answers[state.idx] = oi;
    var opts = $('optList').querySelectorAll('.opt');
    for (var i = 0; i < opts.length; i++) {
      var on = (i === oi);
      opts[i].classList.toggle('sel', on);
      opts[i].setAttribute('aria-checked', on ? 'true' : 'false');
    }
    $('nextBtn').disabled = false;
  }

  function nextQuestion() {
    if (state.answers[state.idx] < 0) return;
    if (state.idx < TOTAL - 1) {
      state.idx += 1;
      renderQuestion();
      try { window.scrollTo(0, 0); } catch (e) {}
    } else {
      finish(false);
    }
  }
  function prevQuestion() {
    if (state.idx <= 0) return;
    state.idx -= 1;
    renderQuestion();
    try { window.scrollTo(0, 0); } catch (e) {}
  }

  /* ───────────── 채점 ───────────── */
  function finish(timedOut) {
    if (state.finished) return;
    state.finished = true;
    state.timedOut = !!timedOut;
    stopTimer();
    computeResult();
    showView('result');
    renderResult();
    try { window.scrollTo(0, 0); } catch (e) {}
  }

  function computeResult() {
    var correct = 0, calcTotal = 0, calcCorrect = 0;
    var subj = {};
    for (var s = 1; s <= 3; s++) subj[s] = { total: 0, correct: 0 };
    var wrong = [];
    for (var i = 0; i < TOTAL; i++) {
      var q = QUESTIONS[i];
      var mine = state.answers[i];
      var ok = (mine === q.answer);
      subj[q.subject].total += 1;
      if (q.calc) calcTotal += 1;
      if (ok) { correct += 1; subj[q.subject].correct += 1; if (q.calc) calcCorrect += 1; }
      else wrong.push({ idx: i, q: q, mine: mine });
    }
    var score = correct * 10;
    var groups = {}, order = [];
    for (var w = 0; w < wrong.length; w++) {
      var code = wrong[w].q.code;
      if (!groups[code]) { groups[code] = { code: code, title: wrong[w].q.codeTitle, topics: [], count: 0, subject: wrong[w].q.subject }; order.push(code); }
      groups[code].topics.push(wrong[w].q.topic);
      groups[code].count += 1;
    }
    state.result = {
      correct: correct, score: score, calcTotal: calcTotal, calcCorrect: calcCorrect,
      subj: subj, wrong: wrong, groups: groups, groupOrder: order
    };
  }

  function scoreMessage(score) {
    if (score === 100) return '🏆 10문항 만점 — 약점 코드가 없습니다!';
    if (score >= 80) return '✅ 합격선(70점) 위 — 좋은 출발입니다';
    if (score >= 70) return '✅ 합격선 턱걸이 — 약점 코드 하나만 보완하면 안정권';
    if (score >= 50) return '📘 절반 이상 — 약점 코드부터 차근차근';
    return '🌱 지금이 시작점 — 공식 1장 PDF와 요약 1~2강으로 기초부터';
  }

  function renderResult() {
    var r = state.result;
    $('scoreNum').textContent = String(r.score);
    $('scoreMsg').textContent = scoreMessage(r.score);
    var note = '';
    if (state.timedOut) note += '⏰ 3분이 종료되어 풀이한 문항으로 즉시 채점했습니다. ';
    note += '계산 3문항 ' + r.calcCorrect + '/' + r.calcTotal + ' 정답 · 10문항 기준 참고 점수입니다. 실제 시험은 100문항·120분·70점 이상(과목별 40% 이상) 합격.';
    $('scoreNote').textContent = note;

    /* 과목별 점수 카드 */
    var subjBox = $('subjRes');
    while (subjBox.firstChild) subjBox.removeChild(subjBox.firstChild);
    var weakSubj = [];
    for (var s = 1; s <= 3; s++) {
      var st = r.subj[s];
      var pct = st.total ? Math.round((st.correct / st.total) * 100) : 0;
      var card = document.createElement('div');
      card.className = 'subj-card';
      var nm = document.createElement('span'); nm.textContent = SUBJECTS[s].short;
      var sc = document.createElement('b'); sc.textContent = pct + '점';
      var dt = document.createElement('small'); dt.textContent = st.correct + '/' + st.total + ' 정답';
      card.appendChild(nm); card.appendChild(sc); card.appendChild(dt);
      subjBox.appendChild(card);
      if (pct < 70) weakSubj.push(SUBJECTS[s].short + ' ' + st.correct + '/' + st.total);
    }

    /* 약점 과목 칩 */
    var sw = $('subjWeak');
    while (sw.firstChild) sw.removeChild(sw.firstChild);
    if (weakSubj.length) {
      sw.hidden = false;
      for (var ws = 0; ws < weakSubj.length; ws++) {
        var sp = document.createElement('span');
        sp.textContent = '약점 과목 · ' + weakSubj[ws];
        sw.appendChild(sp);
      }
    } else {
      sw.hidden = true;
    }

    /* 약점 코드 */
    var wl = $('weakList');
    while (wl.firstChild) wl.removeChild(wl.firstChild);
    if (!r.groupOrder.length) {
      var none = document.createElement('div');
      none.className = 'weak-none';
      none.textContent = '🎉 틀린 문항이 없어 약점 코드가 없습니다. 계산 공식 1장 PDF로 공식을 한 번 더 굳히고 실전모의고사로 넘어가세요.';
      wl.appendChild(none);
    } else {
      var ul = document.createElement('ul');
      ul.className = 'weak-list';
      for (var g = 0; g < r.groupOrder.length; g++) {
        var grp = r.groups[r.groupOrder[g]];
        var li = document.createElement('li');
        li.className = 'weak-item';
        var cp = document.createElement('span'); cp.className = 'code'; cp.textContent = '[' + grp.code + ']';
        var wt = document.createElement('span'); wt.className = 'wtx';
        var wb = document.createElement('b'); wb.textContent = grp.title;
        var wsm = document.createElement('small');
        wsm.textContent = grp.topics.join(' · ') + ' — ' + grp.count + '문항 오답 · 합격요약집 [' + grp.code + '] 복습';
        wt.appendChild(wb); wt.appendChild(wsm);
        li.appendChild(cp); li.appendChild(wt);
        ul.appendChild(li);
      }
      wl.appendChild(ul);
    }

    /* 문항별 정답·해설 */
    var rl = $('reviewList');
    while (rl.firstChild) rl.removeChild(rl.firstChild);
    for (var i = 0; i < TOTAL; i++) {
      (function (qi) {
        var q = QUESTIONS[qi];
        var mine = state.answers[qi];
        var ok = (mine === q.answer);
        var li = document.createElement('li');
        li.className = 'rv ' + (ok ? 'right' : 'wrong');

        var head = document.createElement('div'); head.className = 'rv-head';
        var no = document.createElement('span'); no.className = 'rv-no';
        no.textContent = 'Q' + q.n + ' · [' + q.code + '] · 난이도 ' + q.difficulty + ' · ' + stars5(q.freq) + (q.calc ? ' · 🧮 계산' : '');
        var res = document.createElement('span'); res.className = 'rv-res ' + (ok ? 'ok' : 'no');
        res.textContent = ok ? '정답' : '오답';
        head.appendChild(no); head.appendChild(res);

        var qp = document.createElement('p'); qp.className = 'rv-q'; qp.textContent = q.question;

        var ol = document.createElement('ul'); ol.className = 'rv-opts';
        for (var j = 0; j < q.options.length; j++) {
          var oli = document.createElement('li');
          var isCorrect = (j === q.answer);
          var isMine = (j === mine);
          if (isCorrect) oli.className = 'correct';
          else if (isMine) oli.className = 'mine-wrong';
          var om = document.createElement('span'); om.className = 'om'; om.textContent = '①②③④'.charAt(j);
          var ot = document.createElement('span'); ot.textContent = q.options[j];
          oli.appendChild(om); oli.appendChild(ot);
          if (isCorrect) { var tg = document.createElement('span'); tg.className = 'tag'; tg.textContent = '✓ 정답'; oli.appendChild(tg); }
          if (isMine && !isCorrect) { var tg2 = document.createElement('span'); tg2.className = 'tag'; tg2.textContent = '내 답 ✕'; oli.appendChild(tg2); }
          if (isMine && isCorrect) { var tg3 = document.createElement('span'); tg3.className = 'tag'; tg3.textContent = '내 답 ✓'; oli.appendChild(tg3); }
          ol.appendChild(oli);
        }

        var exp = document.createElement('p'); exp.className = 'rv-exp';
        var expB = document.createElement('b');
        expB.textContent = '정답 ' + '①②③④'.charAt(q.answer) + ' ' + q.options[q.answer] + ' — ';
        exp.appendChild(expB);
        exp.appendChild(document.createTextNode(q.exp));
        if (mine < 0) {
          var nonote = document.createElement('span'); nonote.textContent = ' (내 답: 없음 — 시간 종료)';
          exp.appendChild(nonote);
        }

        li.appendChild(head); li.appendChild(qp); li.appendChild(ol); li.appendChild(exp);
        if (window.TBRef && window.TBRef.btn) {
          var tbHtml = window.TBRef.btn('inv:' + q.n);
          if (tbHtml) { var tbWrap = document.createElement('div'); tbWrap.innerHTML = tbHtml; if (tbWrap.firstChild) li.appendChild(tbWrap.firstChild); }
        }
        rl.appendChild(li);
      })(i);
    }
  }

  /* ───────────── 강의 모달 ───────────── */
  function openVideo(ep) {
    var v = VIDEOS[ep];
    if (!v) return;
    lastFocus = document.activeElement;
    $('videoTitle').textContent = '투운사 합격요약집 ' + v.title;
    $('videoSub').textContent = v.sub;
    var frame = $('videoFrame');
    frame.src = 'https://www.youtube-nocookie.com/embed/' + v.id + '?rel=0&cc_load_policy=0&modestbranding=1&playsinline=1&autoplay=1';
    frame.setAttribute('title', '투자자산운용사 합격요약집 ' + v.title + ' — ' + v.sub);
    $('videoYtLink').href = 'https://www.youtube.com/watch?v=' + v.id;
    $('videoModal').hidden = false;
    try { $('videoClose').focus(); } catch (e) {}
  }
  function closeVideo() {
    var modal = $('videoModal');
    if (!modal || modal.hidden) return;
    var frame = $('videoFrame');
    if (frame) frame.src = '';
    modal.hidden = true;
    if (lastFocus && lastFocus.focus) { try { lastFocus.focus(); } catch (e) {} }
  }

  /* ───────────── 복사·공유 ───────────── */
  var toastTimer = null;
  function toast(msg, ms) {
    var el = $('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('on');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () { el.classList.remove('on'); }, ms || 2000);
  }
  function pageTitle() { return norm(document.title.split('—')[0] || document.title); }
  function pageUrl() {
    var c = document.querySelector('link[rel="canonical"]');
    var u = c ? c.href : location.href;
    u = String(u).split('#')[0].split('?')[0];
    return u + '?src=share';
  }
  function copyBody() {
    var lines = ['투자자산운용사 무료 3분 실력 진단 — 10문항 즉시 채점 · 약점 코드 [C-XX]'];
    if (state.finished && state.result && !$('resultView').hidden) {
      var r = state.result;
      var codes = [];
      for (var i = 0; i < r.groupOrder.length; i++) codes.push('[' + r.groupOrder[i] + ']');
      lines.push('내 점수: ' + r.score + '/100 · 계산 ' + r.calcCorrect + '/' + r.calcTotal + ' · 약점 코드: ' + (codes.length ? codes.join(' ') : '없음'));
    }
    lines.push('2027 대비 · 최신 법령 개정 반영 · 100% 자체 제작 · 로그인 없음');
    lines.push(SRC_LINE);
    lines.push(pageUrl());
    return lines.join('\n');
  }
  function shareBody() {
    return '투자자산운용사 무료 3분 실력 진단 — 10문항 즉시 채점 · 약점 코드 [C-XX] · 계산 공식 1장 PDF\n' + SRC_LINE;
  }
  function fallbackCopy(txt, done) {
    var ta = document.createElement('textarea');
    ta.value = txt;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed'; ta.style.top = '0'; ta.style.left = '-9999px'; ta.style.opacity = '0';
    document.body.appendChild(ta);
    var ok = false;
    try { ta.focus(); ta.select(); ta.setSelectionRange(0, ta.value.length); ok = document.execCommand('copy'); } catch (e) { ok = false; }
    try { document.body.removeChild(ta); } catch (e2) {}
    done(!!ok);
  }
  function copyText(txt, done) {
    if (navigator.clipboard && navigator.clipboard.writeText && window.isSecureContext) {
      navigator.clipboard.writeText(txt).then(function () { done(true); }, function () { fallbackCopy(txt, done); });
    } else {
      fallbackCopy(txt, done);
    }
  }
  function doCopy() {
    copyText(copyBody(), function (ok) {
      if (ok) toast('✅ 출처 포함 복사 완료!', 2000);
      else toast('⚠️ 복사가 차단되었습니다. 길게 눌러 복사해 주세요.', 2400);
    });
  }
  function doShare() {
    if (navigator.share) {
      try {
        navigator.share({ title: pageTitle(), text: shareBody(), url: pageUrl() }).then(function () {
          toast('✅ 공유 창을 열었습니다', 1800);
        }, function (err) {
          if (err && err.name === 'AbortError') return;
          copyText(copyBody(), function (ok) {
            if (ok) toast('✅ 출처 포함 복사 완료! (공유 미지원 → 복사)', 2200);
            else toast('⚠️ 공유·복사가 차단되었습니다.', 2400);
          });
        });
        return;
      } catch (e) {}
    }
    copyText(copyBody(), function (ok) {
      if (ok) toast('✅ 출처 포함 복사 완료! (공유 미지원 → 복사)', 2200);
      else toast('⚠️ 공유·복사가 차단되었습니다.', 2400);
    });
  }

  /* ───────────── 이벤트 연결 ───────────── */
  function bind() {
    if ($('startBtn')) $('startBtn').addEventListener('click', startQuiz);
    if ($('nextBtn')) $('nextBtn').addEventListener('click', nextQuestion);
    if ($('prevBtn')) $('prevBtn').addEventListener('click', prevQuestion);
    if ($('timerToggle')) $('timerToggle').addEventListener('click', toggleTimer);
    if ($('retryBtn')) $('retryBtn').addEventListener('click', function () {
      stopTimer();
      state.idx = 0; state.answers = []; state.finished = false; state.result = null;
      state.timerOn = true; state.remain = TIME_LIMIT; state.timedOut = false;
      showView('start');
      try { window.scrollTo(0, 0); } catch (e) {}
    });

    var vbtns = document.querySelectorAll('[data-video]');
    for (var v = 0; v < vbtns.length; v++) {
      (function (b) {
        b.addEventListener('click', function (e) {
          try { e.preventDefault(); } catch (e0) {}
          openVideo(b.getAttribute('data-video'));
        });
      })(vbtns[v]);
    }
    if ($('videoBackdrop') ) { /* noop */ }
    if ($('videoOv')) $('videoOv').addEventListener('click', closeVideo);
    if ($('videoClose')) $('videoClose').addEventListener('click', closeVideo);
    if ($('videoClose2')) $('videoClose2').addEventListener('click', closeVideo);

    var sbtns = document.querySelectorAll('[data-share]');
    for (var s = 0; s < sbtns.length; s++) {
      (function (b) {
        b.addEventListener('click', function (e) {
          try { e.preventDefault(); e.stopPropagation(); } catch (e0) {}
          if (b.getAttribute('data-share') === 'share') doShare(); else doCopy();
        });
      })(sbtns[s]);
    }

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeVideo();
      if (!e.shiftKey && !e.altKey && !e.ctrlKey && !e.metaKey) {
        if (!$('quizView').hidden && state.finished === false) {
          if (e.key === 'ArrowRight') { if (state.answers[state.idx] >= 0) nextQuestion(); }
          if (e.key === 'ArrowLeft') prevQuestion();
        }
      }
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bind);
  else bind();
})();
