/*!
 * 🛣️ 나만의 합격길 — 4대 PASS 공용 로드맵 (2026-12-30)
 * /assets/pass-roadmap.js  ·  /assets/pass-roadmap.css
 * ---------------------------------------------------------------------------
 * · S자 합격길 SVG 위를 실제로 달리는 내 자동차 🚗 (7관문 체크포인트)
 * · 관문 기준 점수 미달 → 한 관문 후진 + 오답 복습(오답 보스전) 배너
 * · 점수 오르락내리락 추세선(스파크라인 · 최근 15회)
 * · 합격 기준선/목표 도달 → 「내 위치 vs 실제 시험 합격률」 축하 카드 (공식 발표 수치)
 * · 만보기 스타일 오늘의 미션(문항 수 · 날짜 바뀌면 오늘 걸음 자동 초기화)
 * · 🏎️ 과목별 동시 출발 레이스 · 🏁 스터디 그룹별 동시 출발 레이스 (URL·코드 공유 · 가짜 참가자 0)
 * · localStorage 전용 · 로그인·서버 0원 · 외부 전송 0 · 쿠키 0
 * ---------------------------------------------------------------------------
 * 앱 구분: <body data-app="kofia|sonhae|pass|gosi7">
 */
(function () {
  'use strict';

  var APP = document.body.getAttribute('data-app') || '';
  var KEY = 'wproadmap.v1.' + APP;

  /* ================= 공통 관문(체크포인트) 정의 — 이순신 장군 명량대첩 여정 모티브 =================
     · 남해안 실제 지리 순서: 여수(선소) → 순천·고흥 → 보성 득량(得糧) → 보성군청 열선루 → 율포·장흥 → 강진·해남 → 진도 울돌목 */
  var GATE_META = [
    { ico: '🚩', name: '백의종군 출발 · 여수(선소)', short: '여수 선소', range: '0~30점',
      desc: '준비의 시작 — 진단 · 핵심 용어·기초 감 잡기',
      quote: '“이순신 장군이 거북선을 준비한 여수 선소처럼, 오늘의 작은 준비가 승리의 시작입니다.”',
      note: '여수 선소(船所) — 거북선을 만들고 준비한 자리. 합격길의 출발점입니다.' },
    { ico: '📜', name: '순천 · 고흥', short: '순천·고흥', range: '30~45점',
      desc: '흔들림 없는 기본기 — 기본서 · 합격요약집 · 빈칸 암기노트',
      quote: '“한 번 쓰러져도 다시 일어서 정비한 순천처럼, 흔들림 없는 기본기를 쌓는 구간입니다.”',
      note: '' },
    { ico: '🌾', name: '보성 득량(得糧) · 군량미 확보', short: '보성 득량', range: '45~60점',
      desc: '군량미 확보 — 연도별·단원별 기출 돌파! (득량=군량을 얻은 곳)',
      quote: '“득량(得糧)에서 군량미를 얻었듯, 기출로 실력이라는 진짜 군량을 쌓는 구간입니다.”',
      note: '득량(得糧) — ‘군량을 얻은 곳’이라는 지명 그대로입니다.' },
    { ico: '🔥', name: '보성군청 열선루 · “신에게는 아직 배가 있사옵니다”', short: '보성 열선루', range: '60점 합격선 컷',
      desc: '합격선 진입 — 실전 모의고사 (합격 기준 돌파!)',
      quote: '“신에게는 아직 배가 있사옵니다 — 12척의 배로 다시 일어섰습니다.”',
      note: '역사 사실 주석: 난중일기·장계 기준 수습한 전선은 12척, 후속 1척이 합류해 13척으로 출전 — 대중적으로는 12~13척으로 널리 알려져 있습니다.' },
    { ico: '⚔️', name: '율포 · 장흥 · 약점 보완', short: '율포·장흥', range: '60~70점',
      desc: '약점 보완 — 오답노트 · 오답 보스전 (점수 미달 후진 시 여기서 오답 재정비)',
      quote: '“한 번의 후진은 패배가 아닙니다 — 오답을 정비하고 다시 나아가는 구간입니다.”',
      note: '' },
    { ico: '🌊', name: '강진 · 해남 · 실전 대결 앞', short: '강진·해남', range: '70~80점',
      desc: '실전 완성 — 출제 예측 보드 · 시간 제한 CBT',
      quote: '“울돌목으로 들어서기 전 마지막 해안 진지 — 실전 감각을 완성하는 구간입니다.”',
      note: '' },
    { ico: '🏆', name: '진도 울돌목 · 명량대첩 대승!', short: '진도 울돌목', range: '80~100점',
      desc: '최종 봉투모의고사 완주 · 합격 깃발!',
      quote: '“필사즉생 필생즉사(必死則生 必生則死) — 끝까지 버티는 자가 이깁니다.”',
      note: '명량대첩(鳴梁大捷, 1597) — 진도 울돌목에서 13척으로 대승을 이룬 여정의 마지막 관문입니다.' }
  ];
  var NEED_BASE = [30, 45, 60, 65, 70, 80];   /* 1~6관문 통과 기준 (7관문=목표 점수) */
  var NODE_FRAC = [0.035, 0.19, 0.33, 0.47, 0.60, 0.73, 0.87];
  /* 관문 라벨이 도로 바깥으로 가도록 관문별 라벨 방향 (L=왼쪽 끝맞춤 · R=오른쪽 첫맞춤) */
  var LABEL_SIDE = ['L', 'R', 'R', 'L', 'L', 'R', 'L'];
  var LABEL_GAP = [26, 30, 48, 26, 36, 26, 30];
  var FINISH_FRAC = 0.985;
  var ROAD_D = 'M 132 598 C 132 528 264 556 264 476 C 264 404 126 436 126 356 C 126 284 264 312 264 232 C 264 162 170 160 150 82';
  var LANE_COLORS = ['#c9a96e', '#1d8a6a', '#e2725b', '#3b7dd8', '#8a6fb8', '#b8962b'];
  var RANK_MEDAL = ['🥇', '🥈', '🥉'];

  /* ================= 4대 앱 설정 ================= */
  var APPS = {
    kofia: {
      name: '금융자격증4종 합격 캠퍼스',
      sub: '펀드·증권·파생·투자자산운용사 4종',
      shareUrl: 'https://wangpro.kr/kofia/roadmap.html',
      hub: './game-hub.html',
      finalHref: './#liveMock',
      finalLabel: '🏆 최종 봉투 모의고사 도전',
      gates: [
        [ { t: '무료 3분 실력 진단 10문항 (투자자산운용사)', h: 'invmgr-test.html' },
          { t: '금융용어 사전 250용어 터치 카드', h: './#termsSec' },
          { t: '4종 시험 안내 · D-DAY 확인', h: './#examTabs' } ],
        [ { t: '무료 암기노트 400선 빈칸 채우기', h: './#blankNote' },
          { t: '금융용어 250용어 카드 반복', h: './#termsSec' },
          { t: '과목별 약점 진단 · 오답 복습', h: './#diagCard' } ],
        [ { t: '2027 출제동형 예측 100선 풀기', h: './#predictBoard' },
          { t: '무료 암기노트 400선 문제 풀기', h: './#blankNote' },
          { t: '60초 타임어택으로 풀이 속도 훈련', h: './game-hub.html' } ],
        [ { t: '합격 실전모의고사 응시 (무료 구간)', h: './#blankNote' },
          { t: 'D-14 봉투 모의고사 3회 확인', h: './#liveMock' },
          { t: '2027 출제예측 보드에서 취약 단원 점검', h: './#predictBoard' } ],
        [ { t: '오답 보스전 도전', h: './game-hub.html' },
          { t: '약점 진단 · 오답 복습', h: './#diagCard' },
          { t: '빈칸 암기노트 400선 오답 재회독', h: './#blankNote' } ],
        [ { t: 'D-14 봉투 모의고사 3회', h: './#liveMock' },
          { t: '2027 출제예측 보드 100선', h: './#predictBoard' },
          { t: '60초 타임어택 최고점 갱신', h: './game-hub.html' } ],
        [ { t: '최종 봉투 모의고사 완주', h: './#liveMock' },
          { t: '실전 모의고사 다시 풀어 90점 도전', h: './#blankNote' },
          { t: '투자자산운용사 3분 진단 10문항 재도전', h: 'invmgr-test.html' } ]
      ],
      sets: [
        { id: 'invmgr', label: '투자자산운용사 4과목', subs: [
          { id: 'ethics',   ico: '⚖️', name: '직무윤리·법규' },
          { id: 'analysis', ico: '📈', name: '투자분석' },
          { id: 'port',     ico: '🧺', name: '포트폴리오' },
          { id: 'deriv',    ico: '🌀', name: '파생·세제' }
        ] }
      ],
      defaultSet: 'invmgr',
      cutName: '투자자산운용사 합격 기준선',
      cutValue: 70,
      cutLabel: '투자자산운용사 합격 기준선 70점 — 과락(40점 미만) 없이 전 과목 평균 70점 이상',
      cutNote: '금융투자협회 자격시험 합격 기준 · 펀드·증권 대행인은 전체 60% 기준',
      statsTitle: '실제 시험 공식 발표 — 2025 PQI (금융투자협회 자격시험센터)',
      stats: [
        { name: '투자자산운용사 (2025)', v: '36.38%', pct: 36.38, detail: '응시 32,297명 · 취득 11,750명 · 연 4회 시행 (과락 40% · 전체 70%)' },
        { name: '펀드투자권유대행인 (2025)', v: '33.39%', pct: 33.39, detail: '응시 5,005명 · 취득 1,671명 · 연 2회 시행' },
        { name: '증권투자권유대행인 (2025)', v: '33.92%', pct: 33.92, detail: '응시 2,429명 · 취득 824명 · 연 2회 시행' },
        { name: '파생상품투자권유자문인력 (2025)', v: '33.74%', pct: 33.74, detail: '응시 9,725명 · 취득 3,281명 · 연 3회 시행' }
      ],
      statsSrc: '금융투자협회 PQI 2025 공식 통계 (wangpro.kr/kofia 게시 기준)',
      honest: '점수는 이 브라우저에 내가 기록한 모의 점수, 합격률은 실제 시험 응시자 대비 합격 비율입니다. 단위가 달라 단순 비교는 참고용입니다.'
    },
    sonhae: {
      name: '손해평가사 합격 캠퍼스',
      sub: '1차 객관식 75문항 · 2차 주관식',
      shareUrl: 'https://wangpro.kr/sonhae/roadmap.html',
      hub: './game-hub.html',
      finalHref: './#envelopeSec',
      finalLabel: '📦 봉투 모의고사 도전',
      gates: [
        [ { t: '1차 공식 기출 1회분(75문항) 풀어보기', h: './cbt.html' },
          { t: '손해평가사 시험 안내 · D-DAY 확인', h: './#tab-schedule' },
          { t: '1차 합격기본서 목차 훑기', h: './#bookSec' } ],
        [ { t: '1차 합격기본서 정독', h: './#bookSec' },
          { t: '2차 무료 빈칸 200문항 (빈칸 485개)', h: './blank.html' },
          { t: '상품별 암기 흐름도 (A4 21쪽)', h: './#flowmapSec' } ],
        [ { t: '1차 공식 기출 제1~12회 (900문항)', h: './cbt.html' },
          { t: '2차 큐넷 기출 12회 240문항', h: './cbt2.html' },
          { t: '2027 출제 확률 예측 보드', h: './#tab-predict' } ],
        [ { t: '1차 실전 모의고사 20회 1,500문항', h: './cbt.html' },
          { t: 'AI vs 수험생 100문제 예측 대결', h: './predict.html' },
          { t: '2차 실전 모의고사 20회 400문항', h: './cbt2.html' } ],
        [ { t: '오답 보스전 도전', h: './game-hub.html' },
          { t: '2차 사진 찍어 채점 (200문항)', h: './daily-grade.html' },
          { t: '2차 빈칸 200문항으로 약점 메우기', h: './blank.html' } ],
        [ { t: '1차 CBT 90분 시간 제한 응시', h: './cbt.html' },
          { t: '2차 CBT 서술형 시간 제한 응시', h: './cbt2.html' },
          { t: '2027 출제 확률 예측 보드', h: './#tab-predict' } ],
        [ { t: '봉투 모의고사 샘플 3종', h: './#envelopeSec' },
          { t: '2차 실전 모의고사 20회 완주', h: './cbt2.html' },
          { t: '1차 합격 실전모의고사 다시 풀기', h: './#mockSec' } ]
      ],
      sets: [
        { id: 's1', label: '1차 3과목', subs: [
          { id: 'sang', ico: '⚖️', name: '상법(보험편)' },
          { id: 'nong', ico: '🌾', name: '농어업재해보험법령' },
          { id: 'jae',  ico: '🌱', name: '재배학·원예작물학' }
        ] },
        { id: 's12', label: '1차 3과목 + 2차 샘플', subs: [
          { id: 'sang', ico: '⚖️', name: '상법(보험편)' },
          { id: 'nong', ico: '🌾', name: '농어업재해보험법령' },
          { id: 'jae',  ico: '🌱', name: '재배학·원예작물학' },
          { id: 's2',   ico: '✍️', name: '2차 손해평가실무(샘플)' }
        ] }
      ],
      defaultSet: 's1',
      cutName: '1차 합격 기준선',
      cutValue: 60,
      cutLabel: '1차 합격 기준선 60점 — 과목별 40점 이상 · 전 과목 평균 60점 이상',
      cutNote: '농어업재해보험법 시행령 · 큐넷 손해평가사',
      statsTitle: '실제 시험 공식 발표 — 2026년 제12회 (한국산업인력공단 Q-Net)',
      stats: [
        { name: '제12회 2차 (2026)', v: '11.77%', pct: 11.77, detail: '응시 7,582명 · 합격 893명 · 2026-11-18 발표 (전년 제11회 4.92%)' },
        { name: '제12회 1차 (2026)', v: '74.12%', pct: 74.12, detail: '응시 11,151명 · 합격 8,266명 · 2026-06-10 합격자 공고 (전년 74.91%)' }
      ],
      statsSrc: '한국산업인력공단 Q-Net 손해평가사 제12회 합격자 공고·채점 통계 (2026)',
      honest: '점수는 이 브라우저에 내가 기록한 모의 점수, 합격률은 실제 시험 응시자 대비 합격 비율입니다. 단위가 달라 단순 비교는 참고용입니다.'
    },
    pass: {
      name: '공인중개사·감정평가사 합격 캠퍼스',
      sub: '공인중개사 15개년 3,000문항 · 감정평가사 1차',
      shareUrl: 'https://wangpro.kr/pass/roadmap.html',
      hub: './game-hub.html',
      finalHref: './mock.html',
      finalLabel: '🏆 최종 봉투 모의고사 도전',
      gates: [
        [ { t: '오늘의 기출 10문제 (매일 일일학습)', h: './daily.html' },
          { t: '공인중개사 시험 안내 · D-DAY 확인', h: './#scheduleSec' },
          { t: '전과목 핵심 암기장 훑기', h: './mnemonics.html' } ],
        [ { t: '합격요약집 · 기본서 보기', h: './#bookSec' },
          { t: '빈칸 암기노트 (부동산학개론)', h: './blank.html' },
          { t: '전과목 핵심 암기장', h: './mnemonics.html' } ],
        [ { t: '단원별 문제풀이 15개년 3,000문항', h: './units.html' },
          { t: '기출 풀이 — 합격 실전모의고사 무료 체험', h: './#mockSec' },
          { t: 'AI vs 수험생 100문제 예측 대결', h: './predict.html' } ],
        [ { t: '과목별 실전모의고사 10회', h: './mock.html' },
          { t: '고난도 실전모의고사 2편 10회', h: './mock2.html' },
          { t: '감정평가사 1차 무료 기출', h: './#appraiserSec' } ],
        [ { t: '오답 보스전 도전', h: './game-hub.html' },
          { t: '단원별 취약 단원 집중', h: './units.html' },
          { t: '빈칸 암기노트로 오답 재확인', h: './blank.html' } ],
        [ { t: '과목별 실전모의고사 10회 시간 제한', h: './mock.html' },
          { t: '고난도 실전모의고사 10회', h: './mock2.html' },
          { t: '2027 출제 예측 보드', h: './predict.html' } ],
        [ { t: '최종 봉투 모의고사 — 과목별 10회 완주', h: './mock.html' },
          { t: '고난도 10회 완주 · 합격 깃발', h: './mock2.html' },
          { t: 'PASS 합격톡에서 합격 인증 보기', h: './talk.html' } ]
      ],
      sets: [
        { id: 'b1', label: '공인중개사 1차', subs: [
          { id: 'b1_realty', ico: '🏠', name: '부동산학개론' },
          { id: 'b1_law',    ico: '⚖️', name: '민법 및 민사특별법' }
        ] },
        { id: 'b2', label: '공인중개사 2차', subs: [
          { id: 'b2_broker', ico: '🧾', name: '공인중개사법령·중개실무' },
          { id: 'b2_public', ico: '📕', name: '부동산공법' },
          { id: 'b2_tax',    ico: '💰', name: '부동산공시법·세법' }
        ] },
        { id: 'a1', label: '감정평가사 1차', subs: [
          { id: 'a1_law',    ico: '⚖️', name: '민법' },
          { id: 'a1_theory', ico: '🏠', name: '부동산학원론' }
        ] },
        { id: 'b_all', label: '공인중개사 1·2차 합산 5과목', subs: [
          { id: 'b1_realty', ico: '🏠', name: '부동산학개론(1차)' },
          { id: 'b1_law',    ico: '⚖️', name: '민법(1차)' },
          { id: 'b2_broker', ico: '🧾', name: '중개사법(2차)' },
          { id: 'b2_public', ico: '📕', name: '부동산공법(2차)' },
          { id: 'b2_tax',    ico: '💰', name: '공시법·세법(2차)' }
        ] }
      ],
      defaultSet: 'b1',
      cutName: '합격 기준선',
      cutValue: 60,
      cutLabel: '합격 기준선 60점 — 매 과목 40점 이상 · 전 과목 평균 60점 이상',
      cutNote: '공인중개사법 시행령 제10조 · 감정평가법 시행령 제10조',
      statsTitle: '실제 시험 공식 발표 — 2026년 제37회 (한국산업인력공단 공고 제2026-198호)',
      stats: [
        { name: '공인중개사 1차 · 제37회 (2026)', v: '11.83%', pct: 11.83, detail: '응시 58,049명 · 합격 6,869명 (전년 23.51%)' },
        { name: '공인중개사 2차 · 제37회 (2026)', v: '24.51%', pct: 24.51, detail: '응시 29,032명 · 합격 7,118명 — 최종 합격 (전년 32.14%)' },
        { name: '감정평가사 1차 · 제37회 (2026)', v: '18.22%', pct: 18.22, detail: '응시 6,416명 · 합격 1,169명 (한국산업인력공단 공고 제2026-072호)' },
        { name: '감정평가사 2차 · 제37회 (2026)', v: '7.23%', pct: 7.23, detail: '응시 2,614명 · 합격 189명 · 합격선 49.66점 (공고 제2026-168호)' }
      ],
      statsSrc: '한국산업인력공단 큐넷 공고 (2026-12-02) · 감정평가사 공고 (2026)',
      honest: '점수는 이 브라우저에 내가 기록한 모의 점수, 합격률은 실제 시험 응시자 대비 합격 비율입니다. 단위가 달라 단순 비교는 참고용입니다.'
    },
    gosi7: {
      name: '공무원 합격 캠퍼스',
      sub: '7급 행정직 · 국회 8급',
      shareUrl: 'https://wangpro.kr/gosi7/roadmap.html',
      hub: './game-hub.html',
      finalHref: './cbt.html',
      finalLabel: '🏆 최종 CBT 완주 도전',
      gates: [
        [ { t: '과목·단원 체크 — 4과목 진도 점검', h: './#subjects' },
          { t: '7급 · 국회 8급 시험 안내 · D-DAY', h: './#schedule' },
          { t: '행정법 온라인 CBT 맛보기', h: './cbt.html?subject=adminlaw' } ],
        [ { t: '행정법 합격기본서 상·하권 (354쪽)', h: './#bookSec' },
          { t: '오늘의 타이머로 공부 시간 기록', h: './#today' },
          { t: '과목·단원 체크로 진도 관리', h: './#subjects' } ],
        [ { t: '행정법 CBT 1,506문항', h: './cbt.html?subject=adminlaw' },
          { t: '행정학 CBT 1,527문항', h: './cbt.html?subject=adminsci' },
          { t: '경제학 720문항 CBT', h: './cbt.html?subject=econ' } ],
        [ { t: '7급 · 국회 8급 실전 CBT 응시', h: './cbt.html' },
          { t: '2027 PSAT 체험 25문항 · 60분', h: './#psat' },
          { t: '2027 출제 확률 예측 보드', h: './#predict' } ],
        [ { t: '오답 보스전 도전', h: './game-hub.html' },
          { t: '오답노트 — 과목별 오답정리', h: './#notes' },
          { t: '헌법 CBT 1,082문항 재도전', h: './cbt.html?subject=const' } ],
        [ { t: '7급 실전 CBT (모의고사)', h: './#mock' },
          { t: '국회 8급 CBT 과목별 응시', h: './cbt.html' },
          { t: '2027 출제 확률 예측 보드', h: './#predict' } ],
        [ { t: '최종 봉투 모의고사 — CBT 전 과목 완주', h: './cbt.html' },
          { t: '2027 PSAT 체험 25문항 · 60분', h: './#psat' },
          { t: '무료 자료 · 일정 · 백업 확인', h: './#info' } ]
      ],
      sets: [
        { id: 'g7', label: '7급 · 국회 8급 4과목', subs: [
          { id: 'const',    ico: '📜', name: '헌법' },
          { id: 'adminlaw', ico: '⚖️', name: '행정법' },
          { id: 'adminsci', ico: '📊', name: '행정학' },
          { id: 'econ',     ico: '💹', name: '경제학' }
        ] }
      ],
      defaultSet: 'g7',
      cutName: '2026 국가직 7급 일반행정 1차 합격선',
      cutValue: 88,
      cutLabel: '2026 국가직 7급 일반행정 1차 합격선 88점 (지방인재 85.33점) — 100점 만점 원점수 평균',
      cutNote: '인사혁신처 2026년도 국가공무원 7급 공채 제1차시험 합격선 공고 · 선발 179명 · 응시 4,807명',
      statsTitle: '실제 시험 공식 발표 — 2026년 (인사혁신처 · 국회사무처)',
      stats: [
        { name: '2026 국가직 7급 일반행정', v: '1차 합격선 88점', pct: null, detail: '출원 7,699명 · 응시 4,807명 · 선발 179명 → 실질 경쟁률 26.9 : 1 · 2차 합격선 72점' },
        { name: '2026 국회 8급 (제24회) 일반', v: '1차 75점 · 2차 64점', pct: null, detail: '접수 1,555명 · 경쟁률 62.2 : 1 · 응시 846명(54.4%) → 실질 33.8 : 1 · 선발 25명 · 최종 26명' },
        { name: '2026 국가직 7급 전체 평균', v: '경쟁률 38.4 : 1', pct: null, detail: '선발 668명 · 지원 25,650명 · 응시 15,534명 (인사혁신처 2026-05-16 보도자료)' }
      ],
      statsSrc: '인사혁신처 2026년도 국가공무원 7급 공채 제1차시험 합격선 공고(2026-08) · 국회사무처 제24회 8급 최종합격자 공고(2026-05-15)',
      honest: '공무원 시험은 상대선발(경쟁)이라 합격률(%) 대신 최근 공식 합격선·실질 경쟁률로 비교합니다. 내 점수는 이 브라우저에 내가 기록한 모의 점수(100점 만점)입니다.'
    }
  };

  var CFG = APPS[APP];
  if (!CFG) return;
  /* 🍚 왕교수의 한 숟가락 응원 — 어릴 적 엄마가 한 숟가락 더 먹이려던 그 마음 */
  var PROF_MSG = '힘든 거 알아요. 그래도 딱 한 문제만 더 풀어보죠. 어릴 적 엄마가 한 숟가락 더 먹이려고 했던 그 마음으로. 그래도 한 문제 더 풀죠. 인생이 달라져요.';
  /* 오답 풀이 화면 직결 — 각 앱 game-hub.html의 오답 보스전 카드(#bossCard) */
  var WRONG_HREF = './game-hub.html#bossCard';
  var WRONG_LABEL = '오답 한 문제만 더 풀기 →';

  /* ================= ⛵ 판옥선 레이스 영상 · 누구나 참가 (공인 PASS 전용 · 2026-12-31) =================
     · 유튜브로 나가지 않고 앱 안에서 바로 보는 72초 영상 (pass/media/ 경량 MP4 · 포스터)
     · 누구나 익명 별명으로 참가 → 이 브라우저(localStorage) + ?join= 공유 링크로 합류
     · 영상 속 익명 3척(공-은·공-정·공-연)은 「체험 예시」 배지로 실제 참가자와 분리 */
  var IS_PASS = APP === 'pass';
  var RACE_VIDEO = 'media/gongin1_panokseon_race_72s_540.mp4';
  var RACE_POSTER = 'media/gongin1_panokseon_race_thumb_540.jpg';
  var JKEY = 'wproadmap.join.v1.' + APP;
  var JOIN_EXAMPLES = [
    { n: '공-은', s: 70 },
    { n: '공-정', s: 68 },
    { n: '공-연', s: 64 }
  ];
  var join = null, jGoal = 70;

  /* ================= 유틸 ================= */
  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function ymd(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  function todayStr() { return ymd(new Date()); }
  function yesterdayStr() { var d = new Date(); d.setDate(d.getDate() - 1); return ymd(d); }
  function toast(msg, ms) {
    var t = $('prToast'); if (!t) return;
    t.textContent = msg; t.hidden = false;
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { t.hidden = true; }, ms || 2400);
  }

  /* ================= 상태 (localStorage 전용) ================= */
  function defaultState() {
    return {
      v: 1, goal: 70, dday: '', pace: 'standard', vehicle: 'ship',
      score: 0, best: 0, history: [],
      cleared: 0, carFrac: NODE_FRAC[0],
      backCount: 0, retryCount: 0, missCount: 0, retreatPending: false, retreatInfo: null,
      cel: { cut: false, goal: false },
      missions: {},
      today: { date: todayStr(), done: 0, goal: 30, completed: false },
      streak: 0, completeDays: 0, totalDone: 0, lastComplete: '',
      subj: {}, subjSet: CFG.defaultSet,
      group: { name: '', nick: '나', members: [] },
      family: { from: '', text: '' },
      updated: 0
    };
  }
  var state = null;
  function loadState() {
    var s = null;
    try { s = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { s = null; }
    var d = defaultState();
    if (!s || typeof s !== 'object') return d;
    /* 기존 값 위에 기본값 병합 (버전이 올라가도 깨지지 않게) */
    Object.keys(d).forEach(function (k) { if (typeof s[k] === 'undefined' || s[k] === null) s[k] = d[k]; });
    if (!s.today || typeof s.today !== 'object') s.today = d.today;
    if (!s.cel || typeof s.cel !== 'object') s.cel = d.cel;
    if (!s.group || typeof s.group !== 'object') s.group = d.group;
    if (!Array.isArray(s.group.members)) s.group.members = [];
    if (!s.family || typeof s.family !== 'object') s.family = d.family;
    if (typeof s.family.text !== 'string') s.family.text = '';
    if (typeof s.family.from !== 'string') s.family.from = '';
    if (!Array.isArray(s.history)) s.history = [];
    if (!s.missions || typeof s.missions !== 'object') s.missions = {};
    if (!s.subj || typeof s.subj !== 'object') s.subj = {};
    s.goal = clamp(Math.round(Number(s.goal) || 70), 60, 90);
    s.score = clamp(Math.round(Number(s.score) || 0), 0, 100);
    s.best = clamp(Math.round(Number(s.best) || 0), 0, 100);
    s.cleared = clamp(Math.round(Number(s.cleared) || 0), 0, 7);
    if (typeof s.carFrac !== 'number' || !isFinite(s.carFrac)) s.carFrac = NODE_FRAC[0];
    if (!APPS[APP].sets.some(function (x) { return x.id === s.subjSet; })) s.subjSet = CFG.defaultSet;
    if (['relaxed', 'standard', 'intense'].indexOf(s.pace) < 0) s.pace = 'standard';
    if (s.vehicle !== 'car' && s.vehicle !== 'ship') s.vehicle = 'ship';
    return s;
  }
  function save() {
    try { state.updated = Date.now(); localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* 저장 공간 부족 무시 */ }
  }

  /* 날짜가 바뀌면 오늘 걸음(문항 수) 자동 초기화 · 누적 완주일·총 풀이 수는 유지 */
  function rolloverDay() {
    var t = todayStr();
    if (state.today.date !== t) {
      var g = state.today.goal || 30;
      state.today = { date: t, done: 0, goal: g, completed: false };
      if (state.lastComplete !== t && state.lastComplete !== yesterdayStr()) state.streak = 0;
    }
    if (state.lastComplete && state.lastComplete !== t && state.lastComplete !== yesterdayStr()) state.streak = 0;
  }

  /* ================= 관문 기준 ================= */
  function needs() {
    var g = state.goal;
    var n = NEED_BASE.map(function (b) { return Math.min(b, g); });
    n.push(g);   /* 7관문 = 목표 점수 */
    return n;
  }
  function computeCleared(score) {
    var n = needs(), c = 0;
    for (var i = 0; i < 7; i++) { if (score >= n[i]) c = i + 1; else break; }
    return c;
  }
  function fracFor(score, cleared) {
    if (cleared >= 7) return FINISH_FRAC;
    var n = needs(), cur = cleared;
    var prev = cur === 0 ? 0 : n[cur - 1];
    var to = n[cur];
    if (cur === 0 && score <= 0) return 0.004;   /* 출발 전에는 길 시작점에 (관문 1 번지지 않게) */
    var p = (to > prev) ? clamp((score - prev) / (to - prev), 0, 1) : 0;
    var a = NODE_FRAC[cur], b = (cur + 1 <= 6) ? NODE_FRAC[cur + 1] : FINISH_FRAC;
    return a + (b - a) * p;
  }
  function gateDoneCount(g) {
    var ms = CFG.gates[g], k = 0;
    for (var i = 0; i < ms.length; i++) if (state.missions['g' + g + 'm' + i]) k++;
    return k;
  }
  /* 미션 체크 보너스 — 현재 관문의 미션을 끝낼수록 자동차가 살짝 앞으로 (최대 구간의 22%) */
  function visualFrac() {
    var cur = Math.min(state.cleared, 6);
    var base = state.carFrac;
    if (state.cleared >= 7) return FINISH_FRAC;
    var total = CFG.gates[cur].length;
    var done = gateDoneCount(cur);
    var a = NODE_FRAC[cur], b = (cur + 1 <= 6) ? NODE_FRAC[cur + 1] : FINISH_FRAC;
    var nudge = total ? (done / total) * (b - a) * 0.22 : 0;
    return Math.min(FINISH_FRAC, base + nudge);
  }

  /* ================= SVG 좌표 ================= */
  var pathEl = null, pathLen = 0, nodesG = null;
  function pointAt(f) {
    f = clamp(f, 0, 1);
    if (pathEl && pathLen) { try { var p = pathEl.getPointAtLength(pathLen * f); return { x: p.x, y: p.y }; } catch (e) { /* fallback */ } }
    return { x: 56 + f * 278, y: 596 - f * 522 };
  }

  /* ================= 화면 뼈대 ================= */
  function shellHTML() {
    var goalChips = [[60, '60점 합격'], [70, '70점 안정'], [80, '80점 여유'], [90, '90점 수석']].map(function (g) {
      return '<button type="button" class="pr-chip" data-goal="' + g[0] + '" aria-pressed="false">' + g[1] + '</button>';
    }).join('');
    var paceChips = [['relaxed', '🐢 느긋 코스'], ['standard', '🚗 표준 코스'], ['intense', '🚀 단기 집중 코스']].map(function (p) {
      return '<button type="button" class="pr-chip" data-pace="' + p[0] + '" aria-pressed="false">' + p[1] + '</button>';
    }).join('');
    var dayChips = [[10, '가볍게 10문항'], [30, '표준 30문항'], [50, '빡세게 50문항']].map(function (d) {
      return '<button type="button" class="pr-chip" data-daygoal="' + d[0] + '" aria-pressed="false">' + d[1] + '</button>';
    }).join('');
    var famChips = [['엄마'], ['아빠'], ['엄마·아빠'], ['가족'], ['__custom', '직접 입력']].map(function (f) {
      return '<button type="button" class="pr-chip" data-famfrom="' + f[0] + '" aria-pressed="false">' + (f[1] || f[0]) + '</button>';
    }).join('');

    return '' +
    '<section class="pr-hero">' +
      '<p class="pr-eyebrow">🛣️ ' + esc(CFG.name) + ' · 나만의 합격길</p>' +
      '<h1 class="pr-title">출발선에서 <span>최종 봉투모의고사</span>까지<br>자동차로 합격 코스 정복</h1>' +
      '<p class="pr-lead" id="prHeroLead"><b>' + esc(CFG.sub) + '</b> — 점수를 기록하면 내 판옥선 ⛵가 합격의 길을 달립니다.</p>' +
      '<p class="pr-hero-note">로그인·서버 0원 · 이 브라우저(localStorage)에만 저장 · 외부 전송 0</p>' +
    '</section>' +

    /* ---------- ⛵ 판옥선 레이스 72초 영상 + 🏁 누구나 참가 (공인 PASS 전용) ---------- */
    (IS_PASS ? raceVideoJoinHTML() : '') +

    /* ---------- 1. 내 합격 목표 & 코스 설정 ---------- */
    '<section class="pr-card" id="prGoalCard" aria-labelledby="prGoalH">' +
      '<div class="pr-goal-head"><h2 class="pr-h2" id="prGoalH">🎯 내 합격 목표 &amp; 코스 설정</h2><span class="pr-goal-exam">' + esc(CFG.name) + '</span></div>' +
      '<div class="pr-field"><span class="pr-label">목표 점수</span><div class="pr-chips" id="prGoalChips">' + goalChips + '</div></div>' +
      '<div class="pr-field"><span class="pr-label">목표 D-Day (선택)</span><div class="pr-dday"><input type="date" id="prDday" aria-label="목표 D-Day 날짜"><b class="pr-dday-out" id="prDdayOut">날짜 선택 안 함</b></div></div>' +
      '<div class="pr-field"><span class="pr-label">코스 난이도 · 속도</span><div class="pr-chips" id="prPaceChips">' + paceChips + '</div><p class="pr-pace-note" id="prPaceNote"></p></div>' +
      '<div class="pr-field pr-scorebox"><span class="pr-label">현재 내 점수 (모의·문제 풀이 채점)</span>' +
        '<div class="pr-scoreline"><input type="range" id="prScoreRange" min="0" max="100" step="1" value="0" aria-label="현재 점수 슬라이더"><output class="pr-score-out" id="prScoreOut">0점</output></div>' +
        '<div class="pr-scorecommit"><input type="number" id="prScoreInput" min="0" max="100" inputmode="numeric" placeholder="0~100" aria-label="현재 점수 직접 입력"><button type="button" class="pr-btn pr-btn-gold" id="prScoreCommit">📈 점수 기록하기</button></div>' +
        '<p class="pr-hint">슬라이더를 움직이면 이동 아이콘이 미리 이동하고, 「점수 기록하기」를 누르면 기록·관문 판정! 기준 미달이면 한 관문 후진!</p>' +
      '</div>' +
    '</section>' +

    /* ---------- 2. S자 합격길 지도 ---------- */
    '<section class="pr-card pr-mapcard" id="prMapCard" aria-labelledby="prMapH">' +
      '<div class="pr-map-head"><div><span class="pr-map-k">현재 내 위치</span><b class="pr-map-gate" id="prMapGate">1관문 🏁 출발선 도전 중</b><span class="pr-map-need" id="prMapNeed"></span></div><div class="pr-map-score"><b id="prMapScore">0</b><span>점</span></div></div>' +
      '<h2 class="pr-h2" id="prMapH" hidden>🛣️ 나만의 합격길 지도</h2>' +
      '<div class="pr-vehicle" id="prVehicle" role="group" aria-label="이동 아이콘 선택"><span class="pr-veh-lab">이동 아이콘</span>' +
        '<button type="button" class="pr-vchip" data-vehicle="ship" aria-pressed="true">⛵ 판옥선·거북선</button>' +
        '<button type="button" class="pr-vchip" data-vehicle="car" aria-pressed="false">🚗 자동차</button></div>' +
      '<svg class="pr-map-svg" id="prMapSvg" viewBox="0 0 390 640" role="img" aria-label="S자 합격길 도로 — 관문 7개 체크포인트">' +
        '<path class="pr-road-out" d="' + ROAD_D + '"/>' +
        '<path class="pr-road-edge" d="' + ROAD_D + '"/>' +
        '<path class="pr-road" id="prPath" d="' + ROAD_D + '"/>' +
        '<path class="pr-road-dash" d="' + ROAD_D + '"/>' +
        '<path class="pr-road-done" id="prPathDone" d="' + ROAD_D + '"/>' +
        '<g id="prNodes"></g>' +
        '<g class="pr-flag" id="prFlag"><text text-anchor="middle">🏁</text><text class="pr-flag-tx" text-anchor="middle" dy="15">FINISH</text></g>' +
        '<g class="pr-car" id="prCar"><circle class="pr-car-bg" r="19"></circle><text class="pr-car-ico" id="prCarIco" text-anchor="middle" dy="8">⛵</text></g>' +
      '</svg>' +
      '<p class="pr-map-legend"><i><span class="pr-dot pr-dot-done"></span>통과</i><i><span class="pr-dot pr-dot-cur"></span>도전 중</i><i><span class="pr-dot pr-dot-lock"></span>잠김</i><i>👆 관문을 탭하면 미션 카드가 열립니다</i></p>' +
    '</section>' +

    /* ---------- 후진 배너 ---------- */
    '<section class="pr-backb" id="prBackBanner" role="alert" hidden>' +
      '<div class="pr-backb-top"><span class="pr-backb-ico">↩️</span><strong>기준 미달! 한 관문 후진 — 오답 풀고 재도전</strong></div>' +
      '<p id="prBackText"></p>' +
      '<div class="pr-backb-btns"><a class="pr-btn pr-btn-boss pr-btn-block" id="prBackBoss" href="' + esc(WRONG_HREF) + '">⚔️ 오답 보스전 바로가기 — 오답 풀고 재도전</a>' +
      '<button type="button" class="pr-btn pr-btn-ghost" id="prBackClose">✕ 닫기 — 점수 다시 기록하기</button></div>' +
    '</section>' +
    '<div class="pr-fam-mini" id="prBackFamily" hidden><span class="pr-fam-k">💌 <b id="prBackFamFrom">엄마·아빠</b>의 응원</span><p id="prBackFamText"></p>' +
      '<div class="pr-prof" id="prBackProf"><span class="pr-prof-k">🍚 왕교수의 응원</span><p>' + PROF_MSG + '</p><a class="pr-btn pr-btn-gold pr-btn-block" href="' + esc(WRONG_HREF) + '">' + WRONG_LABEL + '</a></div></div>' +

    /* ---------- 2-2. 가족 응원 (힘든 시기 · 엄마·아빠) ---------- */
    '<section class="pr-card pr-famcard" id="prFamilyCard" aria-labelledby="prFamH">' +
      '<h2 class="pr-h2" id="prFamH">💌 힘든 시기의 가족 응원</h2>' +
      '<p class="pr-sub">후진하거나 지칠 때, 엄마·아빠의 한마디가 다시 뛰게 합니다 — 이 폰(localStorage)에만 저장</p>' +
      '<div class="pr-fam-msg" id="prFamMsg" aria-live="polite"></div>' +
      '<div class="pr-prof" id="prProfBox"><span class="pr-prof-k">🍚 왕교수의 한 숟가락 응원</span><p>' + PROF_MSG + '</p><a class="pr-btn pr-btn-gold pr-btn-block pr-prof-btn" href="' + esc(WRONG_HREF) + '">' + WRONG_LABEL + '</a></div>' +
      '<div class="pr-field"><span class="pr-label">누가 보내는 응원인가요?</span><div class="pr-chips" id="prFamFrom">' + famChips + '</div>' +
        '<input type="text" id="prFamFromCustom" class="pr-fam-input" maxlength="12" placeholder="보낸 사람 (예: 할머니)" hidden></div>' +
      '<div class="pr-field"><label class="pr-label" for="prFamText">나만의 가족 응원 한 줄</label>' +
        '<input type="text" id="prFamText" class="pr-fam-input" maxlength="80" placeholder="예: 아들, 천천히 가도 괜찮다. 아빠가 응원한다!"></div>' +
      '<div class="pr-fam-btns">' +
        '<button type="button" class="pr-btn pr-btn-gold pr-btn-block" id="prFamSave">💾 이 응원 저장하기</button>' +
        '<button type="button" class="pr-btn pr-btn-out pr-btn-block" id="prFamAsk">💌 가족에게 응원 한 줄 부탁하기</button>' +
        '<button type="button" class="pr-btn pr-btn-ghost pr-btn-block" id="prFamReset">↺ 기본 응원으로 되돌리기</button>' +
      '</div>' +
      '<p class="pr-note">※ 저장은 이 폰(localStorage)에만 · 외부 전송 0건 · 실명·전화번호는 적지 마세요.</p>' +
    '</section>' +

    /* ---------- 3. 추세선 ---------- */
    '<section class="pr-card" id="prTrendCard" aria-labelledby="prTrendH">' +
      '<h2 class="pr-h2" id="prTrendH">📈 내 점수 오르락내리락 추세</h2>' +
      '<p class="pr-sub" id="prTrendSub">점수를 기록할 때마다 최근 15회 궤적이 그려집니다 — 후진도 정직하게 기록!</p>' +
      '<div id="prTrendWrap"></div>' +
      '<p class="pr-empty" id="prTrendEmpty">아직 기록이 없습니다 — 첫 점수를 기록해 자동차를 출발시키세요! 🚗</p>' +
      '<div class="pr-trend-stats">' +
        '<div class="pr-stat"><b id="prStatBest">0점</b><small>최고점</small></div>' +
        '<div class="pr-stat" id="prStatDeltaBox"><b id="prStatDelta">—</b><small>직전 대비</small></div>' +
        '<div class="pr-stat"><b id="prStatBack">0회</b><small>후진 횟수</small></div>' +
        '<div class="pr-stat"><b id="prStatRetry">0회</b><small>재도전 횟수</small></div>' +
      '</div>' +
    '</section>' +

    /* ---------- 4. 관문 카드 7개 ---------- */
    '<section class="pr-card" id="prGatesCard" aria-labelledby="prGatesH">' +
      '<h2 class="pr-h2" id="prGatesH">🗺️ 7개 관문 체크포인트</h2>' +
      '<p class="pr-sub">탭하면 미션 체크리스트와 실제 바로가기가 열립니다 · 관문마다 만보기 미션 3개</p>' +
      '<div class="pr-gates" id="prGates"></div>' +
    '</section>' +

    /* ---------- 5. 오늘의 미션 (만보기) ---------- */
    '<section class="pr-card" id="prTodayCard" aria-labelledby="prTodayH">' +
      '<div class="pr-today-top"><h2 class="pr-h2" id="prTodayH">👟 오늘의 미션 (만보기)</h2><span class="pr-today-badge" id="prTodayBadge" hidden>🎉 오늘 미션 완료!</span></div>' +
      '<p class="pr-sub">하루 목표 문항 수를 정하고 푼 만큼 눌러 주세요 — 날짜가 바뀌면 오늘 걸음은 자동 초기화!</p>' +
      '<div class="pr-chips" id="prDayChips">' + dayChips + '</div>' +
      '<div class="pr-prog" aria-hidden="true"><i id="prTodayBar"></i></div>' +
      '<div class="pr-prog-tx" id="prTodayTx">0 / 30문항 (0%)</div>' +
      '<div class="pr-today-ctl">' +
        '<button type="button" class="pr-cbtn" id="prMinus" aria-label="10문항 빼기">−</button>' +
        '<div class="pr-today-num"><span id="prTodayDone">0</span><small>오늘 푼 문항</small></div>' +
        '<button type="button" class="pr-cbtn gold" id="prPlus" aria-label="1문항 더하기">+</button>' +
        '<button type="button" class="pr-cbtn gold" id="prPlus10" aria-label="10문항 더하기">+10</button>' +
      '</div>' +
      '<div class="pr-today-stats">' +
        '<div class="pr-stat"><b id="prStreak">0일</b><small>🔥 연속 완주</small></div>' +
        '<div class="pr-stat"><b id="prCompleteDays">0일</b><small>🏁 누적 완주일</small></div>' +
        '<div class="pr-stat"><b id="prTotalDone">0문항</b><small>📚 총 풀이</small></div>' +
      '</div>' +
      '<p class="pr-note" id="prTodayNote"></p>' +
    '</section>' +

    /* ---------- 6. 과목별 동시 출발 레이스 ---------- */
    '<section class="pr-card" id="prSubjCard" aria-labelledby="prSubjH">' +
      '<h2 class="pr-h2" id="prSubjH">🏎️ 과목별 동시 출발 레이스</h2>' +
      '<p class="pr-sub">과목 점수를 넣으면 같은 출발선에서 레인을 달립니다 — 🥇1위 · 🥈2위 · 🥉3위 자동 정렬</p>' +
      '<div class="pr-sets" id="prSubjSets" role="tablist"></div>' +
      '<div class="pr-lanes" id="prSubjLanes"></div>' +
      '<div class="pr-race-foot">' +
        '<button type="button" class="pr-btn pr-btn-gold pr-btn-block" id="prSubjAvg">🚗 이 평균 점수로 내 자동차 이동</button>' +
        '<p class="pr-avg-note" id="prSubjAvgNote">과목 점수를 입력하면 평균이 표시됩니다</p>' +
      '</div>' +
      '<p class="pr-note">※ 과목별 자기 기록 점수 · 하단 「오답 복습」은 오답 보스전으로 이동합니다.</p>' +
    '</section>' +

    /* ---------- 7. 스터디 그룹별 동시 출발 레이스 ---------- */
    '<section class="pr-card" id="prGroupCard" aria-labelledby="prGroupH">' +
      '<h2 class="pr-h2" id="prGroupH">🏁 스터디 그룹별 동시 출발 레이스</h2>' +
      '<p class="pr-sub">가짜 참가자 0명 — 나 1명부터 정직하게 출발 · 로그인·서버 0원 · 초대 링크로 친구 자동차 합류</p>' +
      '<div class="pr-grow">' +
        '<label>스터디 그룹명 <input type="text" id="prGroupName" maxlength="20" placeholder="예: 손평 스터디 1그룹" autocomplete="off"></label>' +
        '<label>내 닉네임 <input type="text" id="prNick" maxlength="12" placeholder="나" autocomplete="off"></label>' +
      '</div>' +
      '<div class="pr-gbtns">' +
        '<button type="button" class="pr-btn pr-btn-block" id="prCodeCopy">📋 내 기록 코드 복사</button>' +
        '<button type="button" class="pr-btn pr-btn-gold pr-btn-block" id="prInvite">🔗 스터디원 초대 링크 공유</button>' +
        '<button type="button" class="pr-btn pr-btn-out pr-btn-block" id="prImportToggle" aria-expanded="false">➕ 스터디원 기록 추가/불러오기</button>' +
      '</div>' +
      '<div class="pr-import" id="prImportBox" hidden>' +
        '<textarea id="prImportText" rows="3" placeholder="받은 초대 링크 또는 기록 코드(PR1:...)를 붙여넣으세요" aria-label="받은 기록 코드"></textarea>' +
        '<button type="button" class="pr-btn pr-btn-gold pr-btn-block" id="prImportBtn">합류시키기</button>' +
        '<p class="pr-import-msg" id="prImportMsg" role="status"></p>' +
      '</div>' +
      '<div class="pr-lanes" id="prGroupLanes" style="margin-top:10px"></div>' +
      '<div class="pr-race-foot">' +
        '<button type="button" class="pr-btn pr-btn-gold pr-btn-block" id="prGroupRankCopy">🏁 그룹 순위 한눈에 복사</button>' +
      '</div>' +
      '<p class="pr-note">※ 닉네임만 공유(실명·전화번호 저장·전송 금지) · 현금화·경품 없음 · 점수는 각자 자기신고 기록입니다.</p>' +
    '</section>' +

    /* ---------- 8. 공유 ---------- */
    '<section class="pr-card" id="prShareCard" aria-labelledby="prShareH">' +
      '<h2 class="pr-h2" id="prShareH">📤 내 합격길 1초 공유</h2>' +
      '<div class="pr-share-box">' +
        '<p class="pr-share-text" id="prSharePreview"></p>' +
        '<button type="button" class="pr-btn pr-btn-gold pr-btn-block" id="prShareBtn">📤 내 합격길 공유하기 (카톡·밴드)</button>' +
      '</div>' +
      '<p class="pr-note">※ 개인정보·실명 저장·전송 0건 · 현금화·경품 없음 · 링크만 공유됩니다.</p>' +
    '</section>' +

    '<p class="pr-foot">🛣️ 나만의 합격길 — ' + esc(CFG.name) + ' · <a href="' + esc(CFG.hub) + '">🎮 공부 게임 허브</a> · <a href="./">← PASS 홈</a><br>모든 기록은 이 브라우저(localStorage)에만 저장되며 외부로 전송되지 않습니다. 서버비·로그인 0원. 합격률·합격선 수치는 각 시행기관 공식 발표 기준입니다.</p>' +

    /* ---------- 관문 바텀시트 ---------- */
    '<div class="pr-sheet" id="prSheet" hidden role="dialog" aria-modal="true" aria-labelledby="prSheetTitle">' +
      '<div class="pr-sheet-ov" id="prSheetOv"></div>' +
      '<div class="pr-sheet-box" role="document">' +
        '<div class="pr-sheet-head"><span class="pr-sheet-ico" id="prSheetIco">🏁</span><div class="pr-sheet-tt"><h3 id="prSheetTitle">관문</h3><small id="prSheetSmall"></small><p id="prSheetDesc"></p></div><button type="button" class="pr-sheet-x" id="prSheetX" aria-label="닫기">✕</button></div>' +
        '<div class="pr-sheet-status" id="prSheetStatus"></div>' +
        '<div class="pr-sheet-misshead"><b>👟 만보기 미션</b><span id="prSheetProg">0/3</span></div>' +
        '<div id="prSheetMissions"></div>' +
        '<div class="pr-sheet-actions">' +
          '<a class="pr-btn pr-btn-boss pr-btn-block" id="prSheetBoss" href="' + esc(WRONG_HREF) + '">⚔️ 오답 보스전 바로가기</a>' +
          '<button type="button" class="pr-btn pr-btn-ghost pr-btn-block" id="prSheetClose">닫기</button>' +
        '</div>' +
      '</div>' +
    '</div>' +

    /* ---------- 합격률 비교 축하 카드 ---------- */
    '<div class="pr-cel" id="prCel" hidden role="dialog" aria-modal="true" aria-labelledby="prCelTitle">' +
      '<div class="pr-cel-ov" id="prCelOv"></div>' +
      '<div class="pr-cel-box" role="document">' +
        '<button type="button" class="pr-cel-x" id="prCelX" aria-label="닫기">✕</button>' +
        '<div class="pr-cel-confetti" aria-hidden="true">🎉</div>' +
        '<h2 id="prCelTitle">목표 도달!</h2>' +
        '<p class="pr-cel-sub" id="prCelSub"></p>' +
        '<div class="pr-cel-vs" id="prCelVs"></div>' +
        '<div class="pr-cel-btns">' +
          '<a class="pr-btn pr-btn-gold pr-btn-block" id="prCelFinal" href="' + esc(CFG.finalHref) + '">' + esc(CFG.finalLabel) + '</a>' +
          '<button type="button" class="pr-btn pr-btn-block" id="prCelShare">📤 자랑하기 (공유)</button>' +
          '<button type="button" class="pr-btn pr-btn-ghost pr-btn-block" id="prCelClose">닫기</button>' +
        '</div>' +
      '</div>' +
    '</div>' +

    '<div class="pr-toast" id="prToast" role="status" aria-live="polite" hidden></div>';
  }

  /* ================= 렌더: 목표 카드 ================= */
  function updateGoalCard() {
    var chips = document.querySelectorAll('#prGoalChips [data-goal]');
    for (var i = 0; i < chips.length; i++) {
      var on = Number(chips[i].getAttribute('data-goal')) === state.goal;
      chips[i].classList.toggle('on', on);
      chips[i].setAttribute('aria-pressed', on ? 'true' : 'false');
    }
    var pc = document.querySelectorAll('#prPaceChips [data-pace]');
    for (var j = 0; j < pc.length; j++) {
      var onp = pc[j].getAttribute('data-pace') === state.pace;
      pc[j].classList.toggle('on', onp);
      pc[j].setAttribute('aria-pressed', onp ? 'true' : 'false');
    }
    $('prPaceNote').textContent = state.pace === 'relaxed' ? '🐢 느긋 코스 — 하루 10문항 · 천천히 기초부터'
      : state.pace === 'intense' ? '🚀 단기 집중 코스 — 하루 50문항 · 매일 1관문 도전'
      : '🚗 표준 코스 — 하루 30문항 · 3일에 1관문 페이스';

    var dd = $('prDday');
    if (dd && dd.value !== (state.dday || '')) dd.value = state.dday || '';
    $('prDdayOut').textContent = ddayText();

    var rng = $('prScoreRange');
    if (rng && document.activeElement !== rng) rng.value = state.score;
    var out = $('prScoreOut'); if (out) out.textContent = state.score + '점';
    var inp = $('prScoreInput');
    if (inp && document.activeElement !== inp) inp.value = state.score;
  }
  function ddayText() {
    if (!state.dday) return '날짜 선택 안 함';
    var d = new Date(state.dday + 'T00:00:00');
    if (isNaN(d.getTime())) return '날짜 선택 안 함';
    var t = new Date(); t.setHours(0, 0, 0, 0);
    var days = Math.round((d.getTime() - t.getTime()) / 86400000);
    if (days === 0) return 'D-DAY';
    return days > 0 ? 'D-' + days : 'D+' + (-days);
  }

  /* ================= 렌더: 지도 ================= */
  function buildMap() {
    pathEl = $('prPath');
    try { pathLen = pathEl.getTotalLength(); } catch (e) { pathLen = 0; }
    nodesG = $('prNodes');
    var html = '';
    for (var i = 0; i < 7; i++) {
      var pt = pointAt(NODE_FRAC[i]);
      var right = LABEL_SIDE[i] === 'R';
      var lx = right ? pt.x + LABEL_GAP[i] : pt.x - LABEL_GAP[i];
      var anchor = right ? 'start' : 'end';
      html += '<g class="pr-node" data-gate="' + i + '" role="button" tabindex="0" aria-label="' + (i + 1) + '관문 ' + GATE_META[i].name + ' 미션 열기">' +
        '<circle class="pr-node-ring" cx="' + pt.x + '" cy="' + pt.y + '" r="15"></circle>' +
        '<circle class="pr-node-hit" cx="' + pt.x + '" cy="' + pt.y + '" r="28"></circle>' +
        '<circle class="pr-node-dot" cx="' + pt.x + '" cy="' + pt.y + '" r="14"></circle>' +
        '<text class="pr-node-ico" x="' + pt.x + '" y="' + (pt.y + 5) + '" text-anchor="middle">' + GATE_META[i].ico + '</text>' +
        '<text class="pr-node-name" x="' + lx + '" y="' + (pt.y - 8) + '" text-anchor="' + anchor + '">' + (i + 1) + '. ' + GATE_META[i].short + '</text>' +
        '<text class="pr-node-need" x="' + lx + '" y="' + (pt.y + 8) + '" text-anchor="' + anchor + '">통과 기준 ' + NEED_BASE[i] + '점</text>' +
        '<text class="pr-node-state" x="' + lx + '" y="' + (pt.y + 22) + '" text-anchor="' + anchor + '">잠김</text>' +
      '</g>';
    }
    nodesG.innerHTML = html;
    /* 관문 라벨 뒤에 흰색 둥근 간판(pill) — 도로 위에서도 또렷하게 */
    try {
      var gl = nodesG.querySelectorAll('.pr-node');
      for (var k = 0; k < gl.length; k++) {
        var texts = gl[k].querySelectorAll('text.pr-node-name, text.pr-node-need, text.pr-node-state');
        var minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9, tt;
        for (tt = 0; tt < texts.length; tt++) {
          var bb = texts[tt].getBBox();
          minX = Math.min(minX, bb.x); minY = Math.min(minY, bb.y);
          maxX = Math.max(maxX, bb.x + bb.width); maxY = Math.max(maxY, bb.y + bb.height);
        }
        if (maxX > minX) {
          var rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
          rect.setAttribute('x', (minX - 6).toFixed(1));
          rect.setAttribute('y', (minY - 4).toFixed(1));
          rect.setAttribute('width', (maxX - minX + 12).toFixed(1));
          rect.setAttribute('height', (maxY - minY + 8).toFixed(1));
          rect.setAttribute('rx', '9');
          rect.setAttribute('class', 'pr-node-pill');
          gl[k].insertBefore(rect, texts[0]);
        }
      }
    } catch (e) { /* getBBox 미지원 환경 무시 */ }
    var fp = pointAt(FINISH_FRAC);
    var flag = $('prFlag');
    if (flag) flag.setAttribute('transform', 'translate(' + (fp.x + 4) + ',' + (fp.y - 34) + ')');
    var done = $('prPathDone');
    if (done && pathLen) { done.style.strokeDasharray = pathLen + ' ' + pathLen; done.style.strokeDashoffset = pathLen; }
    /* 첫 위치(애니메이션 없이) */
    var p0 = pointAt(visualFrac());
    $('prCar').style.transform = 'translate(' + p0.x + 'px,' + p0.y + 'px)';
  }

  function updateMap(animate) {
    var n = needs(), cleared = state.cleared, cur = Math.min(cleared, 6);
    var nodeEls = nodesG ? nodesG.querySelectorAll('.pr-node') : [];
    for (var i = 0; i < nodeEls.length; i++) {
      var el = nodeEls[i];
      var isDone = i < cleared;
      var isCur = (i === cleared && cleared < 7);
      el.classList.toggle('is-done', isDone);
      el.classList.toggle('is-cur', isCur);
      el.classList.toggle('is-lock', i > cleared);
      var needTx = el.querySelector('.pr-node-need');
      if (needTx) needTx.textContent = '통과 기준 ' + n[i] + '점';
      var stTx = el.querySelector('.pr-node-state');
      if (stTx) stTx.textContent = isDone ? '✓ 통과' : (isCur ? '도전 중' : '잠김');
    }
    var frac = visualFrac();
    var pt = pointAt(frac);
    var car = $('prCar');
    var done = $('prPathDone');
    if (car) {
      car.style.transition = animate ? '' : 'none';
      car.style.transform = 'translate(' + pt.x + 'px,' + pt.y + 'px)';
      if (!animate) { /* 강제 리플로 후 transition 복원 */ void car.getBoundingClientRect(); car.style.transition = ''; }
      car.classList.toggle('pr-car-back', !!state.retreatPending);
    }
    if (done && pathLen) {
      done.style.transition = animate ? '' : 'none';
      done.style.strokeDashoffset = String(pathLen * (1 - frac));
      if (!animate) { void done.getBoundingClientRect(); done.style.transition = ''; }
    }
    /* 머리말 */
    var gEl = $('prMapGate'), nEl = $('prMapNeed');
    if (cleared >= 7) {
      gEl.textContent = '🏆 ' + GATE_META[6].short + ' · 명량대첩 대승!';
      nEl.textContent = '목표 ' + state.goal + '점 달성 · 7개 관문 모두 통과!';
    } else {
      gEl.textContent = (cur + 1) + '관문 ' + GATE_META[cur].ico + ' ' + GATE_META[cur].short + ' 도전 중';
      var gap = n[cur] - state.score;
      nEl.textContent = '통과 기준 ' + n[cur] + '점 · 내 점수 ' + state.score + '점' + (gap > 0 ? ' (' + gap + '점 부족)' : ' (통과!)');
    }
    $('prMapScore').textContent = String(state.score);
  }

  /* ================= 렌더: 후진 배너 ================= */
  function updateBackBanner() {
    var b = $('prBackBanner'), tx = $('prBackText');
    if (!state.retreatPending || !state.retreatInfo) { b.hidden = true; updateFamily(); return; }
    var info = state.retreatInfo, n = needs();
    var cur = Math.min(state.cleared, 6);
    var vico = vehIco(), vname = state.vehicle === 'car' ? '자동차' : '판옥선';
    if (info.retreated) {
      tx.innerHTML = '현재 점수 <b>' + state.score + '점</b> · <b>' + esc(GATE_META[info.fromGate].short) + '</b> 통과 기준 <b>' + info.need + '점</b>에 ' + (info.need - state.score) + '점 부족!<br>' + vico + ' ' + vname + '가 <b>' + esc(GATE_META[cur].short) + '</b> 관문으로 한 칸 후진했습니다. 오답을 풀고 다시 도전하세요!';
    } else {
      tx.innerHTML = '현재 점수 <b>' + state.score + '점</b> · <b>' + esc(GATE_META[cur].short) + '</b> 통과 기준 <b>' + n[cur] + '점</b>에 ' + (n[cur] - state.score) + '점 부족! ' + vico + ' ' + vname + '는 ' + GATE_META[0].ico + ' 출발선에 있습니다. 오답을 풀고 다시 도전하세요!';
    }
    b.hidden = false;
    updateFamily();
  }

  /* ================= 렌더: 추세선 ================= */
  function updateTrend() {
    var h = state.history;
    var wrap = $('prTrendWrap'), empty = $('prTrendEmpty');
    if (!h.length) {
      wrap.innerHTML = ''; empty.hidden = false;
    } else {
      empty.hidden = true;
      wrap.innerHTML = trendSVG(h);
    }
    $('prTrendSub').textContent = '점수 기록 ' + h.length + '회 (최근 15회 표시) · 목표 ' + state.goal + '점 · 합격 기준선 ' + CFG.cutValue + '점';
    $('prStatBest').textContent = state.best + '점';
    var dEl = $('prStatDelta'), dBox = $('prStatDeltaBox');
    if (h.length >= 2) {
      var d = h[h.length - 1].s - h[h.length - 2].s;
      dEl.textContent = d > 0 ? '▲' + d + '점' : (d < 0 ? '▼' + Math.abs(d) + '점' : '±0점');
      dBox.classList.toggle('up', d > 0);
      dBox.classList.toggle('down', d < 0);
    } else {
      dEl.textContent = '—'; dBox.classList.remove('up'); dBox.classList.remove('down');
    }
    $('prStatBack').textContent = state.backCount + '회';
    $('prStatRetry').textContent = state.retryCount + '회';
  }
  function trendSVG(h) {
    var W = 320, H = 132, L = 10, R = 14, T = 14, B = 20;
    var plotH = H - T - B, plotW = W - L - R;
    function yOf(v) { return T + plotH * (1 - clamp(v, 0, 100) / 100); }
    function xOf(i) { return h.length === 1 ? (L + plotW) : (L + plotW * (i / (h.length - 1))); }
    var s = '<svg class="pr-trend-svg" id="prTrendSvg" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="내 점수 추세선 그래프">';
    /* 배경 눈금 */
    s += '<line x1="' + L + '" y1="' + yOf(0) + '" x2="' + (W - R) + '" y2="' + yOf(0) + '" stroke="#d9d2c0" stroke-width="1"/>';
    s += '<line x1="' + L + '" y1="' + yOf(100) + '" x2="' + (W - R) + '" y2="' + yOf(100) + '" stroke="#e7e0d2" stroke-width="1" stroke-dasharray="3 4"/>';
    /* 합격 기준선 */
    s += '<line x1="' + L + '" y1="' + yOf(CFG.cutValue) + '" x2="' + (W - R) + '" y2="' + yOf(CFG.cutValue) + '" stroke="#0f7a5a" stroke-width="1.4" stroke-dasharray="5 4"/>';
    s += '<text x="' + (L + 2) + '" y="' + (yOf(CFG.cutValue) - 4) + '" font-size="10" font-weight="800" fill="#0f7a5a">기준선 ' + CFG.cutValue + '점</text>';
    /* 목표 점수선 */
    s += '<line x1="' + L + '" y1="' + yOf(state.goal) + '" x2="' + (W - R) + '" y2="' + yOf(state.goal) + '" stroke="#b8962b" stroke-width="1.4" stroke-dasharray="7 4"/>';
    s += '<text x="' + (W - R) + '" y="' + (yOf(state.goal) - 4) + '" text-anchor="end" font-size="10" font-weight="800" fill="#8f6f2d">목표 ' + state.goal + '점</text>';
    /* 꺾은선 + 면 */
    var pts = h.map(function (x, i) { return { x: xOf(i), y: yOf(x.s), v: x.s }; });
    var poly = pts.map(function (p) { return p.x.toFixed(1) + ',' + p.y.toFixed(1); }).join(' ');
    if (pts.length >= 2) {
      var area = 'M ' + pts[0].x.toFixed(1) + ' ' + yOf(0) + ' ' + pts.map(function (p) { return 'L ' + p.x.toFixed(1) + ' ' + p.y.toFixed(1); }).join(' ') + ' L ' + pts[pts.length - 1].x.toFixed(1) + ' ' + yOf(0) + ' Z';
      s += '<path d="' + area + '" fill="rgba(11,61,46,.08)"/>';
      s += '<polyline id="prTrendLine" points="' + poly + '" fill="none" stroke="#0b3d2e" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/>';
    }
    pts.forEach(function (p, i) {
      var last = i === pts.length - 1;
      s += '<circle cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="' + (last ? 5 : 3.2) + '" fill="' + (last ? '#c9a96e' : '#0b3d2e') + '" stroke="' + (last ? '#0b3d2e' : '#fff') + '" stroke-width="1.5"/>';
    });
    if (pts.length) {
      var lp = pts[pts.length - 1];
      var lx = Math.min(Math.max(lp.x, L + 16), W - R - 4);
      /* 마지막 점이 목표선·기준선에 붙으면 값 라벨을 아래로 내려 겹침 방지 */
      var nearLine = Math.abs(lp.y - yOf(state.goal)) < 14 || Math.abs(lp.y - yOf(CFG.cutValue)) < 14;
      var ly = nearLine ? Math.min(H - 3, lp.y + 16) : Math.max(11, lp.y - 9);
      s += '<text x="' + lx.toFixed(1) + '" y="' + ly.toFixed(1) + '" text-anchor="' + (lp.x > W - 50 ? 'end' : 'middle') + '" font-size="12" font-weight="900" fill="#0b3d2e">' + lp.v + '점</text>';
    }
    s += '</svg>';
    return s;
  }

  /* ================= 렌더: 관문 카드 ================= */
  function updateGates() {
    var n = needs(), cleared = state.cleared, html = '';
    for (var i = 0; i < 7; i++) {
      var meta = GATE_META[i];
      var cls, label;
      if (i < cleared) { cls = 'is-done'; label = '✓ 통과'; }
      else if (i === cleared) { cls = 'is-cur'; label = '도전 중'; }
      else { cls = 'is-lock'; label = '잠김'; }
      var total = CFG.gates[i].length, done = gateDoneCount(i);
      html += '<button type="button" class="pr-gate ' + cls + '" data-gate="' + i + '" aria-label="' + (i + 1) + '관문 ' + meta.name + ' 미션 열기">' +
        '<span class="pr-gate-no">' + (i < cleared ? '✓' : (i + 1)) + '</span>' +
        '<span class="pr-gate-tx">' +
          '<b class="pr-gate-name">' + meta.ico + ' ' + meta.name + '<span class="pr-gate-range">' + meta.range + '</span></b>' +
          '<small class="pr-gate-meta">' + esc(meta.desc) + ' · 통과 기준 ' + n[i] + '점</small>' +
          '<small class="pr-gate-miss">미션 ' + done + '/' + total + ' 완료</small>' +
        '</span>' +
        '<span class="pr-gate-side"><span class="pr-gate-state">' + label + '</span><span aria-hidden="true">›</span></span>' +
      '</button>';
    }
    $('prGates').innerHTML = html;
  }

  /* ================= 렌더: 오늘의 미션 ================= */
  function updateToday() {
    var t = state.today;
    var chips = document.querySelectorAll('#prDayChips [data-daygoal]');
    for (var i = 0; i < chips.length; i++) {
      var on = Number(chips[i].getAttribute('data-daygoal')) === t.goal;
      chips[i].classList.toggle('on', on);
      chips[i].setAttribute('aria-pressed', on ? 'true' : 'false');
    }
    var pct = t.goal ? Math.min(100, Math.round(t.done / t.goal * 100)) : 0;
    $('prTodayDone').textContent = String(t.done);
    $('prTodayBar').style.width = pct + '%';
    $('prTodayTx').textContent = t.done + ' / ' + t.goal + '문항 (' + pct + '%)';
    $('prTodayBadge').hidden = !t.completed;
    $('prStreak').textContent = state.streak + '일';
    $('prCompleteDays').textContent = state.completeDays + '일';
    $('prTotalDone').textContent = state.totalDone + '문항';
    $('prTodayNote').textContent = t.completed
      ? '🎉 오늘 미션 완료! 내일도 이어가면 🔥 연속 ' + Math.max(1, state.streak) + '일 — 완주하면 자동차가 다음 관문으로 달릴 보너스 기운을 얻어요!'
      : '오늘 목표까지 ' + Math.max(0, t.goal - t.done) + '문항 남았습니다. 날짜가 바뀌면 오늘 걸음은 0으로 자동 초기화됩니다.';
  }

  /* ================= 렌더: 과목별 레이스 ================= */
  function currentSet() {
    var sets = CFG.sets;
    for (var i = 0; i < sets.length; i++) if (sets[i].id === state.subjSet) return sets[i];
    return sets[0];
  }
  function renderSubjRace() {
    var sets = CFG.sets, sh = '';
    for (var i = 0; i < sets.length; i++) {
      var on = sets[i].id === state.subjSet;
      sh += '<button type="button" class="pr-chip' + (on ? ' on' : '') + '" role="tab" aria-selected="' + (on ? 'true' : 'false') + '" data-subjset="' + esc(sets[i].id) + '">' + esc(sets[i].label) + '</button>';
    }
    $('prSubjSets').innerHTML = sh;

    var set = currentSet();
    var rows = set.subs.map(function (sub, idx) {
      var v = state.subj[sub.id];
      var has = typeof v === 'number' && isFinite(v);
      return { sub: sub, idx: idx, v: has ? clamp(Math.round(v), 0, 100) : null };
    });
    var scored = rows.filter(function (r) { return r.v !== null; }).sort(function (a, b) { return b.v - a.v || a.idx - b.idx; });
    var unscored = rows.filter(function (r) { return r.v === null; });
    var ordered = scored.concat(unscored);
    var leader = scored.length ? scored[0].v : null;
    var lowestId = scored.length >= 2 ? scored[scored.length - 1].sub.id : null;
    /* 공동 최저가 2명 이상이면 모두 표시하지 않고 마지막 1명만 */
    var rankOf = {};
    scored.forEach(function (r, i) { rankOf[r.sub.id] = i; });

    var lh = '';
    ordered.forEach(function (r) {
      var sub = r.sub, color = LANE_COLORS[r.idx % LANE_COLORS.length];
      var ranked = r.v !== null;
      var rk = ranked ? rankOf[sub.id] : -1;
      var medal = ranked ? (RANK_MEDAL[rk] || (rk + 1) + '위') : '·';
      var leftPct = ranked ? (3 + r.v * 0.91) : 3;
      var isLeader = ranked && rk === 0;
      var isFocus = sub.id === lowestId;
      var badges = '';
      if (isLeader) badges += '<span class="pr-badge-lead">🥇 1위 선두</span>';
      else if (ranked && leader !== null) badges += '<span class="pr-diff">1위 대비 −' + (leader - r.v) + '점 차 추격 중!</span>';
      if (isFocus) badges += '<a class="pr-focus" href="' + esc(WRONG_HREF) + '">⚠️ 집중 보완 과목 → 오답 복습</a>';
      if (!ranked) badges += '<span class="pr-goalpt">점수를 입력하면 출발합니다</span>';
      lh += '<div class="pr-lane' + (isLeader ? ' is-leader' : '') + (isFocus ? ' is-focus' : '') + '" data-subj="' + esc(sub.id) + '">' +
        '<div class="pr-lane-top">' +
          '<span class="pr-rank">' + medal + '</span>' +
          '<b class="pr-lane-name"><i class="pr-lane-dot" style="background:' + color + '"></i>' + sub.ico + ' ' + esc(sub.name) + '</b>' +
          '<span class="pr-lane-score">' + (ranked ? r.v + '점' : '—') + '</span>' +
          '<label class="pr-lane-in">점수 <input type="number" inputmode="numeric" min="0" max="100" data-subj-in="' + esc(sub.id) + '" value="' + (ranked ? r.v : '') + '" placeholder="0~100" aria-label="' + esc(sub.name) + ' 점수"></label>' +
        '</div>' +
        '<div class="pr-track"><span class="pr-track-fill" style="background:linear-gradient(90deg,' + hexA(color, .18) + ',' + hexA(color, .8) + ')" data-left="' + leftPct.toFixed(1) + '"></span><span class="pr-track-car" data-left="' + leftPct.toFixed(1) + '">' + vehIco() + '</span><span class="pr-track-flag">🏁</span></div>' +
        '<div class="pr-lane-badges">' + badges + '</div>' +
      '</div>';
    });
    $('prSubjLanes').innerHTML = lh || '<p class="pr-empty">과목이 없습니다</p>';
    animateTracks($('prSubjLanes'));

    /* 평균 안내 */
    var note = $('prSubjAvgNote'), btn = $('prSubjAvg');
    if (scored.length) {
      var avg = scored.reduce(function (a, r) { return a + r.v; }, 0) / scored.length;
      note.textContent = '입력한 ' + scored.length + '과목 평균 ' + Math.round(avg) + '점 (합격 기준선 ' + CFG.cutValue + '점 · 목표 ' + state.goal + '점)';
      btn.disabled = false;
    } else {
      note.textContent = '과목 점수를 입력하면 평균이 표시됩니다';
      btn.disabled = true;
    }
  }
  function hexA(hex, a) {
    var h = hex.replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
    return 'rgba(' + r + ',' + g + ',' + b + ',' + a + ')';
  }
  function animateTracks(root) {
    if (!root) return;
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        var cars = root.querySelectorAll('.pr-track-car');
        for (var i = 0; i < cars.length; i++) {
          var c = cars[i], d = c.getAttribute('data-left');
          c.style.left = d + '%';
          var f = c.parentNode.querySelector('.pr-track-fill');
          if (f) f.style.width = d + '%';
        }
      });
    });
  }

  /* ================= 렌더: 스터디 그룹 레이스 ================= */
  function groupRows() {
    var rows = [{ n: (state.group.nick || '나').slice(0, 12), s: state.score, b: state.backCount, self: true, t: 0 }];
    state.group.members.forEach(function (m) { rows.push({ n: m.n, s: m.s, b: m.b || 0, self: false, t: m.t || 0 }); });
    rows.sort(function (a, b) { return b.s - a.s || (a.self ? -1 : b.self ? 1 : a.t - b.t); });
    return rows;
  }
  function renderGroup() {
    var gname = $('prGroupName'), nick = $('prNick');
    if (gname && document.activeElement !== gname && gname.value !== (state.group.name || '')) gname.value = state.group.name || '';
    if (nick && document.activeElement !== nick && nick.value !== (state.group.nick || '')) nick.value = state.group.nick || '나';
    var rows = groupRows(), leader = rows.length ? rows[0].s : 0, html = '';
    rows.forEach(function (r, i) {
      var medal = RANK_MEDAL[i] || (i + 1) + '위';
      var leftPct = 3 + r.s * 0.91;
      var color = r.self ? '#c9a96e' : LANE_COLORS[(i + 1) % LANE_COLORS.length];
      var goalGap = Math.max(0, state.goal - r.s);
      var badges = '';
      if (i === 0) badges += '<span class="pr-badge-lead">🥇 1위 선두</span>';
      else badges += '<span class="pr-diff">1위와 ' + (leader - r.s) + '점 차</span>';
      if (goalGap === 0) badges += '<span class="pr-goalpt">🎯 목표 ' + state.goal + '점 달성!</span>';
      else badges += '<span class="pr-goalpt">목표까지 ' + goalGap + '점</span>';
      if (r.b) badges += '<span class="pr-goalpt">↩️ 후진 ' + r.b + '회</span>';
      html += '<div class="pr-lane' + (i === 0 ? ' is-leader' : '') + '" data-member="' + (r.self ? 'self' : i) + '">' +
        '<div class="pr-lane-top">' +
          '<span class="pr-rank">' + medal + '</span>' +
          '<b class="pr-lane-name"><i class="pr-lane-dot" style="background:' + color + '"></i>' + esc(r.n) + (r.self ? ' <small>(나)</small>' : '') + '</b>' +
          '<span class="pr-lane-score">' + r.s + '점</span>' +
        '</div>' +
        '<div class="pr-track"><span class="pr-track-fill" style="background:linear-gradient(90deg,' + hexA(color, .18) + ',' + hexA(color, .8) + ')" data-left="' + leftPct.toFixed(1) + '"></span><span class="pr-track-car" data-left="' + leftPct.toFixed(1) + '">' + vehIco() + '</span><span class="pr-track-flag">🏁</span></div>' +
        '<div class="pr-lane-badges">' + badges + '</div>' +
      '</div>';
    });
    $('prGroupLanes').innerHTML = html;
    animateTracks($('prGroupLanes'));
  }

  /* ================= 렌더: 공유 ================= */
  function shareText() {
    var cleared = state.cleared;
    var gateTx;
    if (cleared >= 7) gateTx = '🏆 최종 정복 완주!';
    else if (cleared > 0) gateTx = GATE_META[cleared - 1].ico + ' ' + GATE_META[cleared - 1].short + ' 통과!';
    else gateTx = GATE_META[0].ico + ' ' + GATE_META[0].short + ' 출발!';
    return '🚗 내 합격길 현황: ' + CFG.name + ' ' + state.score + '점 / ' + gateTx + ' (목표 ' + state.goal + '점) 👉 ' + CFG.shareUrl;
  }
  function updateShare() { $('prSharePreview').textContent = shareText(); }

  /* ================= 공유·복사 ================= */
  function copyFallback(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', '');
      ta.style.position = 'fixed'; ta.style.left = '-9999px'; ta.style.top = '0';
      document.body.appendChild(ta); ta.select(); ta.setSelectionRange(0, text.length);
      var ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch (e) { return false; }
  }
  function copyText(text, okMsg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { toast(okMsg || '📋 복사 완료 — 카톡·밴드에 붙여넣기!'); },
        function () { if (copyFallback(text)) toast(okMsg || '📋 복사 완료 — 카톡·밴드에 붙여넣기!'); else toast('⚠️ 복사가 막혔습니다 — 길게 눌러 복사해 주세요'); });
    } else {
      if (copyFallback(text)) toast(okMsg || '📋 복사 완료 — 카톡·밴드에 붙여넣기!'); else toast('⚠️ 복사가 막혔습니다 — 길게 눌러 복사해 주세요');
    }
  }
  function shareOut(text) {
    if (navigator.share) {
      try {
        navigator.share({ title: '🛣️ 나만의 합격길 — ' + CFG.name, text: text }).then(function () { toast('📤 공유 완료!'); },
          function () { copyText(text, '📋 복사 완료 — 카톡·밴드에 붙여넣기!'); });
        return;
      } catch (e) { /* 아래 복사로 */ }
    }
    copyText(text, '📋 복사 완료 — 카톡·밴드에 붙여넣기!');
  }

  /* ================= Base64URL (UTF-8) ================= */
  function b64uEncode(str) {
    var bytes = new TextEncoder().encode(str), bin = '';
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function b64uDecode(s) {
    s = s.replace(/-/g, '+').replace(/_/g, '/');
    while (s.length % 4) s += '=';
    var bin = atob(s), bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }
  function myRecord() {
    return { v: 1, a: APP, g: (state.group.name || '').slice(0, 20), n: (state.group.nick || '나').slice(0, 12), s: state.score, b: state.backCount, t: Date.now() };
  }
  function myCode() { return 'PR1:' + b64uEncode(JSON.stringify(myRecord())); }
  function inviteLink() {
    var rec = myRecord();
    return location.origin + location.pathname + '?group=' + encodeURIComponent(rec.g || '') + '&r=' + b64uEncode(JSON.stringify(rec));
  }
  function parseRecord(text) {
    try {
      if (!text) return null;
      text = String(text).trim();
      var m = /[?&]r=([A-Za-z0-9_\-]+)/.exec(text);
      var code = m ? m[1] : text;
      code = code.replace(/^PR1:/i, '').replace(/^#/, '').trim();
      if (!code || code.length > 600 || !/^[A-Za-z0-9_\-]+$/.test(code)) return null;
      var obj = JSON.parse(b64uDecode(code));
      if (!obj || typeof obj !== 'object') return null;
      var n = String(obj.n == null ? '' : obj.n).slice(0, 12).trim() || '스터디원';
      var s = Math.round(Number(obj.s));
      if (!isFinite(s)) return null;
      var b = Math.round(Number(obj.b) || 0);
      var g = String(obj.g == null ? '' : obj.g).slice(0, 20).trim();
      var t = Number(obj.t) || Date.now();
      return { n: n, s: clamp(s, 0, 100), b: clamp(b, 0, 999), g: g, t: t };
    } catch (e) { return null; }
  }
  function importRecord(rec, silent) {
    if (!rec) { if (!silent) toast('⚠️ 기록 코드를 읽을 수 없어요 — 링크·코드를 다시 확인해 주세요'); return false; }
    if (!state.group.name && rec.g) state.group.name = rec.g;
    var dup = state.group.members.some(function (m) { return m.n === rec.n && m.s === rec.s && m.t === rec.t; });
    if (dup) { if (!silent) toast('이미 합류한 스터디원입니다'); return false; }
    state.group.members.push({ n: rec.n, s: rec.s, b: rec.b, t: rec.t });
    if (state.group.members.length > 30) state.group.members = state.group.members.slice(-30);
    save(); renderGroup();
    toast('🎉 ' + rec.n + ' 님이 스터디 레이스에 합류! (' + rec.s + '점)');
    return true;
  }
  function groupRankText() {
    var rows = groupRows(), lines = ['🏁 [' + (state.group.name || '스터디 그룹') + '] 합격길 스터디 레이스'];
    rows.forEach(function (r, i) {
      var medal = RANK_MEDAL[i] || (i + 1) + '위';
      var gap = i === 0 ? ('목표까지 ' + Math.max(0, state.goal - r.s) + '점') : ('1위와 ' + (rows[0].s - r.s) + '점 차');
      lines.push((i + 1) + '위 ' + medal + ' ' + r.n + (r.self ? '(나)' : '') + ' — ' + r.s + '점 · ' + gap);
    });
    lines.push('※ 각자 모의 점수 자기신고 · 현금화·경품 없음 👉 ' + CFG.shareUrl);
    return lines.join('\n');
  }

  /* ================= 점수 기록 (전진·후진 핵심 로직) ================= */
  var _lastCommit = { v: null, t: 0 };
  function commitScore(raw, opts) {
    opts = opts || {};
    var n = Math.round(Number(raw));
    if (!isFinite(n)) { toast('0~100 사이 숫자를 입력해 주세요'); return false; }
    n = clamp(n, 0, 100);
    /* 입력창 change(포커스 이탈)와 버튼 클릭이 같은 값을 연속으로 기록하는 중복 방지 */
    if (_lastCommit.v === n && Date.now() - _lastCommit.t < 700) return false;
    _lastCommit = { v: n, t: Date.now() };
    var need = needs();
    var cur = Math.min(state.cleared, 6);
    var retreat = false, advanced = 0, miss = false;

    if (state.retreatPending) { state.retryCount++; state.retreatPending = false; }
    state.score = n;
    if (n > state.best) state.best = n;
    state.history.push({ t: Date.now(), s: n });
    if (state.history.length > 15) state.history = state.history.slice(-15);

    if (n < need[cur]) {
      /* 현재 관문 기준 미달 */
      miss = true; state.missCount++;
      if (state.cleared > 0) {
        var fromGate = cur;
        state.cleared = state.cleared - 1;
        state.backCount++;
        state.retreatPending = true;
        retreat = true;
        state.carFrac = NODE_FRAC[state.cleared];
        state.retreatInfo = { fromGate: fromGate, need: need[fromGate], retreated: true };
      } else {
        state.retreatPending = true;
        state.carFrac = fracFor(n, 0);
        state.retreatInfo = { fromGate: 0, need: need[0], retreated: false };
      }
    } else {
      var c = computeCleared(n);
      if (c > state.cleared) advanced = c - state.cleared;
      state.cleared = Math.max(state.cleared, c);
      state.carFrac = fracFor(n, state.cleared);
      state.retreatInfo = null;
    }
    save();
    updateGoalCard(); updateMap(true); updateTrend(); updateGates(); updateToday(); updateBackBanner(); updateShare(); renderGroup();

    if (retreat) toast('↩️ 기준 미달! 한 관문 후진 — 오답 풀고 재도전', 2800);
    else if (miss) toast('아직 출발선 — 기준 ' + need[0] + '점까지 ' + (need[0] - n) + '점! 오답 풀고 재도전', 2600);
    else if (advanced > 0) toast(vehIco() + ' 앞으로 전진! 관문 ' + advanced + '개 돌파 — 현재 ' + (state.cleared >= 7 ? '🏆 진도 울돌목 · 명량대첩 대승!' : (state.cleared + 1) + '관문 ' + GATE_META[Math.min(state.cleared, 6)].short + ' 도전 중'), 2600);
    else toast(vehIco() + ' 점수 ' + n + '점 기록 — ' + (state.vehicle === 'car' ? '자동차' : '판옥선') + '가 해당 위치로 이동!', 2000);

    checkCelebrate(opts.silentCel);
    return true;
  }

  /* ================= 합격률 비교 축하 카드 ================= */
  function checkCelebrate(silent) {
    var goalHit = state.score >= state.goal;
    var cutHit = state.score >= CFG.cutValue;
    var newGoal = goalHit && !state.cel.goal;
    var newCut = cutHit && !state.cel.cut;
    if (!newGoal && !newCut) return;
    state.cel.goal = state.cel.goal || goalHit;
    state.cel.cut = state.cel.cut || cutHit;
    save();
    if (silent) return;
    openCelebration(newGoal ? 'goal' : 'cut');
  }

  function openCelebration(level) {
    var goal = state.goal, cut = CFG.cutValue;
    $('prCelTitle').textContent = level === 'goal' ? '🎉 목표 ' + goal + '점 도달!' : '🎉 합격 기준선 ' + cut + '점 돌파!';
    var clearedNow = state.cleared;
    $('prCelSub').textContent = '내 모의 점수 ' + state.score + '점 · ' + (clearedNow >= 7 ? '🏆 진도 울돌목 · 명량대첩 대승! — 7개 관문 통과' : (clearedNow + 1) + '관문 ' + GATE_META[Math.min(clearedNow, 6)].short + ' 도전 중') + ' · 목표 ' + goal + '점';

    var cutGap = cut - state.score;
    var gapLine = cutGap > 0
      ? '⚠️ 실제 합격 기준선(' + cut + '점)까지 ' + cutGap + '점 부족 — 아직 갈 길이 있습니다! 오답 풀고 다시 도전!'
      : (cutGap === 0
        ? '✅ 실제 합격 기준선(' + cut + '점)에 정확히 도달했습니다! 최종 봉투모의고사까지 완주하세요!'
        : '✅ 실제 합격 기준선(' + cut + '점)을 ' + (state.score - cut) + '점 앞섰습니다! 최종 봉투모의고사까지 완주하세요!');

    var h = '';
    var fm = familyMsg('win');
    h += '<div class="pr-cel-fam"><b>💌 ' + esc(fm.from) + '의 응원' + (fm.custom ? '' : ' (기본 응원)') + '</b><span>“' + esc(fm.text) + '”</span></div>';
    h += '<h3>🎯 내 위치 vs 실제 시험 합격률</h3>';
    h += '<div class="pr-bar-row"><div class="pr-bar-lab"><span>내 모의 점수</span><b>' + state.score + '점 / 100점</b></div>' +
         '<div class="pr-bar"><i class="mine" style="width:' + state.score + '%"></i></div>' +
         '<div class="pr-bar-note">목표 ' + goal + '점 · 이 브라우저에 내가 기록한 점수</div></div>';
    h += '<div class="pr-bar-row"><div class="pr-bar-lab"><span>' + esc(CFG.cutName) + '</span><b>' + cut + '점</b></div>' +
         '<div class="pr-bar"><i class="cut" style="width:' + cut + '%"></i></div>' +
         '<div class="pr-bar-note">' + esc(CFG.cutLabel) + ' · ' + esc(CFG.cutNote) + '</div></div>';
    h += '<div class="pr-bar-row" style="margin-top:8px"><div class="pr-bar-note" style="font-size:12.5px;font-weight:800;color:' + (cutGap > 0 ? '#8a2f19' : '#0b5a43') + '">' + gapLine + '</div></div>';

    h += '<div class="pr-cel-stats"><b style="font-size:12.5px;color:#64726c">' + esc(CFG.statsTitle) + '</b>';
    CFG.stats.forEach(function (s) {
      h += '<div class="pr-cel-stat"><b>' + esc(s.name) + '</b><span class="v">' + esc(s.v) + '</span>';
      if (s.pct != null) h += '<div class="pr-bar"><i class="rate" style="width:' + Math.max(1, s.pct) + '%"></i></div>';
      h += '<small>' + esc(s.detail) + '</small></div>';
    });
    h += '</div>';
    h += '<p class="pr-cel-note">※ ' + esc(CFG.honest) + '<br>출처: ' + esc(CFG.statsSrc) + '</p>';
    $('prCelVs').innerHTML = h;
    $('prCel').hidden = false;
  }
  function closeCelebration() { $('prCel').hidden = true; }

  /* ================= 관문 바텀시트 ================= */
  var sheetGate = -1;
  function openGate(i) {
    sheetGate = i;
    var meta = GATE_META[i], n = needs();
    $('prSheetIco').textContent = meta.ico;
    $('prSheetTitle').textContent = (i + 1) + '관문 · ' + meta.name;
    $('prSheetSmall').textContent = meta.range + ' · 통과 기준 ' + n[i] + '점';
    $('prSheetDesc').innerHTML = esc(meta.desc) +
      (meta.quote ? '<span class="pr-sheet-quote">' + esc(meta.quote) + '</span>' : '') +
      (meta.note ? '<span class="pr-sheet-note">' + esc(meta.note) + '</span>' : '');
    drawGateSheet();
    $('prSheet').hidden = false;
  }
  function drawGateSheet() {
    var i = sheetGate; if (i < 0) return;
    var n = needs(), cleared = state.cleared, st = $('prSheetStatus');
    st.className = 'pr-sheet-status';
    if (i < cleared) {
      st.classList.add('ok');
      st.textContent = '✓ 이미 통과한 관문입니다 (내 점수 ' + state.score + '점 ≥ 기준 ' + n[i] + '점). 미션을 다시 점검해 보세요.';
    } else if (i === cleared) {
      if (state.score >= n[i]) { st.classList.add('ok'); st.textContent = '✓ 기준 통과! (내 점수 ' + state.score + '점 ≥ 기준 ' + n[i] + '점)'; }
      else {
        st.classList.add('miss');
        st.textContent = '↩️ 현재 이 관문 도전 중 — 내 점수 ' + state.score + '점 · 통과 기준 ' + n[i] + '점 (' + (n[i] - state.score) + '점 부족). 미션을 끝내고 오답을 푼 뒤 점수를 다시 기록하세요!';
      }
    } else {
      st.textContent = '🔒 아직 잠긴 관문입니다 (통과 기준 ' + n[i] + '점) — 앞 관문부터 차례로 통과하세요. 미리 보기는 OK!';
    }
    var ms = CFG.gates[i], html = '';
    ms.forEach(function (m, j) {
      var key = 'g' + i + 'm' + j, on = !!state.missions[key];
      html += '<div class="pr-miss"><input type="checkbox" id="prM' + i + '_' + j + '" data-miss="' + key + '"' + (on ? ' checked' : '') + '><label class="pr-miss-t" for="prM' + i + '_' + j + '">' + esc(m.t) + '</label><a class="pr-miss-go" href="' + esc(m.h) + '">바로가기 →</a></div>';
    });
    $('prSheetMissions').innerHTML = html;
    $('prSheetProg').textContent = gateDoneCount(i) + '/' + ms.length;
    var boss = $('prSheetBoss');
    boss.textContent = (i === cleared && state.score < n[i]) ? '⚔️ 오답 보스전 바로가기 — 오답 풀고 재도전' : '⚔️ 오답 보스전 바로가기';
  }
  function closeGate() { $('prSheet').hidden = true; sheetGate = -1; }

  /* ================= 이벤트 ================= */
  function bind() {
    var main = $('prApp') || document.querySelector('main');

    main.addEventListener('click', function (e) {
      var t = e.target;
      if (!t || !t.closest) return;

      var goalBtn = t.closest('[data-goal]');
      if (goalBtn && goalBtn.closest('#prGoalChips')) { setGoal(Number(goalBtn.getAttribute('data-goal'))); return; }

      var paceBtn = t.closest('[data-pace]');
      if (paceBtn && paceBtn.closest('#prPaceChips')) { setPace(paceBtn.getAttribute('data-pace')); return; }

      var dayBtn = t.closest('[data-daygoal]');
      if (dayBtn && dayBtn.closest('#prDayChips')) { setDayGoal(Number(dayBtn.getAttribute('data-daygoal'))); return; }

      var setBtn = t.closest('[data-subjset]');
      if (setBtn) { state.subjSet = setBtn.getAttribute('data-subjset'); save(); renderSubjRace(); return; }

      var vBtn = t.closest('[data-vehicle]');
      if (vBtn) { setVehicle(vBtn.getAttribute('data-vehicle')); return; }

      var fBtn = t.closest('[data-famfrom]');
      if (fBtn) { setFamFrom(fBtn.getAttribute('data-famfrom')); return; }
      if (t.closest('#prFamSave')) { saveFamily(); return; }
      if (t.closest('#prFamReset')) { resetFamily(); return; }
      if (t.closest('#prFamAsk')) { askFamily(); return; }

      if (t.closest('#prScoreCommit')) { doCommitFromInputs(); return; }

      var node = t.closest('[data-gate]');
      if (node) { openGate(Number(node.getAttribute('data-gate'))); return; }

      if (t.closest('#prSheetX') || t.closest('#prSheetClose') || t.closest('#prSheetOv')) { closeGate(); return; }

      if (t.closest('#prBackClose')) { $('prBackBanner').hidden = true; return; }

      if (t.closest('#prMinus')) { addToday(-10); return; }
      if (t.closest('#prPlus')) { addToday(1); return; }
      if (t.closest('#prPlus10')) { addToday(10); return; }

      if (t.closest('#prSubjAvg')) { applySubjAvg(); return; }

      if (t.closest('#prCodeCopy')) {
        if (!state.group.name) { toast('스터디 그룹명을 먼저 입력해 주세요'); return; }
        copyText(myCode(), '📋 내 기록 코드 복사 완료 — 스터디원이 붙여넣으면 합류!');
        return;
      }
      if (t.closest('#prInvite')) {
        if (!state.group.name) { toast('스터디 그룹명을 먼저 입력해 주세요'); return; }
        shareOut('🏁 [' + (state.group.name || '스터디') + '] 합격길 스터디 레이스 초대! 내 기록: ' + state.score + '점 👉 ' + inviteLink());
        return;
      }
      if (t.closest('#prImportToggle')) {
        var box = $('prImportBox'); box.hidden = !box.hidden;
        $('prImportToggle').setAttribute('aria-expanded', box.hidden ? 'false' : 'true');
        if (!box.hidden) { try { $('prImportText').focus(); } catch (e2) {} }
        return;
      }
      if (t.closest('#prImportBtn')) { doImportFromText(); return; }
      if (t.closest('#prGroupRankCopy')) { copyText(groupRankText(), '🏁 그룹 순위 복사 완료 — 스터디방에 붙여넣기!'); return; }
      if (t.closest('#prShareBtn')) { shareOut(shareText()); return; }

      /* ⛵ 판옥선 레이스 영상 · 누구나 참가 (공인 PASS 전용) */
      if (IS_PASS) {
        var jg = t.closest('[data-jgoal]');
        if (jg && jg.closest('#prJGoals')) { jGoal = Number(jg.getAttribute('data-jgoal')) || 70; updateJoinChips(); return; }
        if (t.closest('#prJGo')) { doJoin(); return; }
        if (t.closest('#prJCopyLink')) { copyMyJoinLink(); return; }
        if (t.closest('#prJShare')) { shareMyJoin(); return; }
        if (t.closest('#prJArriveGo')) { focusJoinForm(); return; }
        if (t.closest('#prVFull')) { openVideoFull(); return; }
      }

      if (t.closest('#prCelX') || t.closest('#prCelClose') || t.closest('#prCelOv')) { closeCelebration(); return; }
      if (t.closest('#prCelShare')) { shareOut(shareText()); return; }
    });

    main.addEventListener('input', function (e) {
      var t = e.target; if (!t) return;
      if (t.id === 'prScoreRange') {
        var v = clamp(Number(t.value) || 0, 0, 100);
        $('prScoreOut').textContent = v + '점';
        $('prScoreInput').value = v;
        previewCar(v);
      } else if (t.id === 'prScoreInput') {
        var v2 = clamp(Number(t.value) || 0, 0, 100);
        $('prScoreRange').value = v2; $('prScoreOut').textContent = v2 + '점';
        previewCar(v2);
      } else if (t.id === 'prGroupName') {
        state.group.name = String(t.value || '').slice(0, 20); save();
      } else if (t.id === 'prNick') {
        state.group.nick = String(t.value || '').slice(0, 12) || '나'; save(); renderGroup();
      } else if (t.id === 'prFamFromCustom') {
        state.family.from = String(t.value || '').slice(0, 12); save(); updateFamily();
      }
    });

    main.addEventListener('change', function (e) {
      var t = e.target; if (!t) return;
      if (t.id === 'prDday') { state.dday = t.value || ''; save(); updateGoalCard(); return; }
      if (t.id === 'prGroupName') { state.group.name = String(t.value || '').slice(0, 20); save(); return; }
      if (t.id === 'prNick') { state.group.nick = String(t.value || '').slice(0, 12) || '나'; save(); renderGroup(); return; }
      if (t.id === 'prScoreRange' || t.id === 'prScoreInput') {
        /* 슬라이더 놓음/숫자 입력 완료 → 기록 */
        doCommitFromInputs();
        return;
      }
      if (t.hasAttribute && t.hasAttribute('data-subj-in')) {
        setSubj(t.getAttribute('data-subj-in'), t.value);
        return;
      }
      if (t.hasAttribute && t.hasAttribute('data-miss')) {
        var key = t.getAttribute('data-miss');
        var was = !!state.missions[key];
        if (t.checked) state.missions[key] = true; else delete state.missions[key];
        save();
        updateGates(); updateMap(true); drawGateSheet();
        if (t.checked) {
          toast(was ? '이미 완료한 미션입니다' : '🎉 미션 완료! 자동차가 앞으로 한 칸 전진!', 2200);
          if (gateDoneCount(sheetGate) === CFG.gates[sheetGate].length) setTimeout(function () { toast('🏅 이 관문 미션 완주! 이제 점수로 관문을 뚫어 보세요!', 2600); }, 700);
        } else {
          toast('미션 취소 — 자동차가 한 칸 되돌아갑니다', 1800);
        }
        return;
      }
    });

    main.addEventListener('keydown', function (e) {
      var t = e.target; if (!t) return;
      if ((e.key === 'Enter' || e.key === ' ') && t.classList && t.classList.contains('pr-node')) {
        e.preventDefault(); openGate(Number(t.getAttribute('data-gate'))); return;
      }
      if (e.key === 'Enter' && t.id === 'prScoreInput') { e.preventDefault(); doCommitFromInputs(); return; }
      if (e.key === 'Enter' && t.id === 'prImportText') { e.preventDefault(); doImportFromText(); return; }
      if (IS_PASS && e.key === 'Enter' && t.id === 'prJNick') { e.preventDefault(); doJoin(); return; }
      if (e.key === 'Escape') { if (!$('prSheet').hidden) closeGate(); if (!$('prCel').hidden) closeCelebration(); }
    });
  }

  function doCommitFromInputs() {
    var inp = $('prScoreInput');
    var v = Number(inp && inp.value !== '' ? inp.value : $('prScoreRange').value);
    if (inp && inp.value === '' && !$('prScoreRange').value) { toast('0~100 사이 점수를 입력해 주세요'); return; }
    if (commitScore(v)) { if (inp) inp.blur(); }
  }

  /* 슬라이더 미리보기 — 기록 전 자동차만 살짝 따라 이동 (상태·기록은 그대로) */
  var previewFrac = null;
  function previewCar(v) {
    var cleared = computeCleared(v);
    previewFrac = fracFor(v, cleared);
    var pt = pointAt(previewFrac);
    var car = $('prCar'), done = $('prPathDone');
    if (car) car.style.transform = 'translate(' + pt.x + 'px,' + pt.y + 'px)';
    if (done && pathLen) done.style.strokeDashoffset = String(pathLen * (1 - previewFrac));
  }

  function setGoal(g) {
    if (g === state.goal) return;
    state.goal = g;
    /* 목표가 바뀌면 관문 기준·점수 상태를 다시 계산 (후진 카운트는 그대로) */
    state.cel.goal = false;
    var c = computeCleared(state.score);
    if (c >= state.cleared) state.cleared = c;
    /* 목표가 낮아져 기준이 낮아진 경우만 반영: 기준에 못 미치면 한 관문씩 내려감 */
    var n = needs();
    var guard = 0;
    while (state.cleared > 0 && state.score < n[state.cleared - 1] && guard++ < 8) state.cleared--;
    state.carFrac = fracFor(state.score, state.cleared);
    if (!state.retreatPending) state.retreatInfo = null;
    save();
    updateGoalCard(); updateMap(true); updateTrend(); updateGates(); updateBackBanner(); updateShare(); renderSubjRace(); renderGroup();
    toast('🎯 목표 ' + g + '점 설정 — 관문 기준이 다시 계산되었습니다');
  }
  function setPace(p) {
    state.pace = p;
    var g = p === 'relaxed' ? 10 : p === 'intense' ? 50 : 30;
    state.today.goal = g;
    if (!state.today.completed && state.today.done >= g) completeToday(false);
    save(); updateGoalCard(); updateToday();
    toast(p === 'relaxed' ? '🐢 느긋 코스 — 하루 10문항' : p === 'intense' ? '🚀 단기 집중 코스 — 하루 50문항' : '🚗 표준 코스 — 하루 30문항');
  }
  function setDayGoal(g) {
    state.today.goal = g;
    if (!state.today.completed && state.today.done >= g) completeToday(true);
    save(); updateToday();
  }
  function addToday(delta) {
    var t = state.today;
    if (delta > 0) {
      t.done += delta; state.totalDone += delta;
      if (!t.completed && t.done >= t.goal) completeToday(true);
      else { save(); updateToday(); }
    } else {
      var d = Math.max(0, t.done + delta);
      var actual = d - t.done;
      t.done = d; state.totalDone = Math.max(0, state.totalDone + actual);
      save(); updateToday();
    }
  }
  function completeToday(announce) {
    var t = state.today, today = todayStr();
    t.completed = true;
    state.completeDays++;
    if (state.lastComplete === yesterdayStr()) state.streak++;
    else if (state.lastComplete === today) { /* 같은 날 이미 완료 */ if (!state.streak) state.streak = 1; }
    else state.streak = 1;
    state.lastComplete = today;
    save(); updateToday();
    if (announce) toast('🎉 오늘 미션 완료! 🔥 연속 ' + state.streak + '일 — 자동차가 앞으로 달릴 보너스 기운!', 2800);
  }

  function setSubj(id, raw) {
    var v = String(raw == null ? '' : raw).trim();
    if (v === '') { delete state.subj[id]; save(); renderSubjRace(); return; }
    var n = Math.round(Number(v));
    if (!isFinite(n)) { toast('0~100 사이 숫자를 입력해 주세요'); renderSubjRace(); return; }
    state.subj[id] = clamp(n, 0, 100);
    save(); renderSubjRace();
    var set = currentSet(), nm = '';
    set.subs.forEach(function (s) { if (s.id === id) nm = s.name; });
    toast('🏎️ ' + nm + ' ' + state.subj[id] + '점 반영 — 레인 순위 재정렬!', 1800);
  }
  function applySubjAvg() {
    var set = currentSet(), vals = [];
    set.subs.forEach(function (s) { if (typeof state.subj[s.id] === 'number') vals.push(state.subj[s.id]); });
    if (!vals.length) { toast('과목 점수를 먼저 입력해 주세요'); return; }
    var avg = Math.round(vals.reduce(function (a, b) { return a + b; }, 0) / vals.length);
    $('prScoreInput').value = avg; $('prScoreRange').value = avg; $('prScoreOut').textContent = avg + '점';
    commitScore(avg);
  }

  function doImportFromText() {
    var txt = ($('prImportText').value || '').trim();
    var msg = $('prImportMsg');
    if (!txt) { msg.textContent = '받은 초대 링크나 기록 코드를 붙여넣어 주세요'; return; }
    var rec = parseRecord(txt);
    if (!rec) { msg.textContent = '⚠️ 코드를 읽을 수 없어요 — 초대 링크 전체를 붙여넣거나 PR1: 코드를 확인해 주세요'; return; }
    var ok = importRecord(rec, false);
    msg.textContent = ok ? '✅ ' + rec.n + ' 님 합류 완료! (' + rec.s + '점)' : '이미 합류한 스터디원입니다';
    if (ok) $('prImportText').value = '';
  }

  /* ================= 이동 아이콘 (판옥선·거북선 ⛵ ⇄ 자동차 🚗) ================= */
  function vehIco() { return state.vehicle === 'car' ? '🚗' : '⛵'; }
  function setVehicle(v) {
    if (v !== 'car' && v !== 'ship') return;
    if (state.vehicle === v) return;
    state.vehicle = v; save();
    updateVehicle(); renderSubjRace(); renderGroup(); updateBackBanner();
    toast(v === 'car' ? '🚗 이동 아이콘 — 자동차로 바꿨습니다' : '⛵ 이동 아이콘 — 판옥선·거북선으로 바꿨습니다', 1800);
  }
  function updateVehicle() {
    var ship = state.vehicle !== 'car';
    var card = $('prMapCard');
    if (card) { card.classList.toggle('is-ship', ship); card.classList.toggle('is-car', !ship); }
    var ico = $('prCarIco'); if (ico) ico.textContent = vehIco();
    var chips = document.querySelectorAll('#prVehicle [data-vehicle]');
    for (var i = 0; i < chips.length; i++) {
      var on = chips[i].getAttribute('data-vehicle') === state.vehicle;
      chips[i].classList.toggle('on', on); chips[i].setAttribute('aria-pressed', on ? 'true' : 'false');
    }
    var hl = $('prHeroLead');
    if (hl) hl.innerHTML = '<b>' + esc(CFG.sub) + '</b> — 점수를 기록하면 내 ' + (ship ? '판옥선 ⛵' : '자동차 🚗') + '가 합격의 길을 달립니다.';
  }

  /* ================= 가족 응원 (힘든 시기 · 엄마·아빠) ================= */
  var FAMILY_DEFAULT = {
    retreat: { from: '엄마·아빠', text: '한 걸음 물러난 건 포기한 게 아니야. 오늘 버틴 네가 제일 대단해. 천천히 다시 가보자!' },
    win: { from: '엄마·아빠', text: '끝까지 포기하지 않은 너의 노력을 온 가족이 진심으로 응원해!' },
    general: { from: '엄마·아빠', text: '천천히 가도 괜찮아. 매일 조금씩 버텨 주는 네가 이미 자랑스러워!' }
  };
  function familyMsg(kind) {
    if (state.family && state.family.text) return { from: state.family.from || '가족', text: state.family.text, custom: true };
    var d = FAMILY_DEFAULT[kind] || FAMILY_DEFAULT.general;
    return { from: d.from, text: d.text, custom: false };
  }
  function updateFamily() {
    var kind = state.retreatPending ? 'retreat' : (state.cleared >= 7 ? 'win' : 'general');
    var m = familyMsg(kind);
    var box = $('prFamMsg');
    if (box) box.innerHTML = '<span class="pr-fam-from">💌 ' + esc(m.from) + '의 응원' + (m.custom ? '' : ' · 기본 응원') + '</span><p class="pr-fam-text">“' + esc(m.text) + '”</p>';
    /* 후진(점수 미달) 배너 바로 아래 미니 카드 */
    var mini = $('prBackFamily');
    if (mini) {
      if (state.retreatPending) {
        var rm = familyMsg('retreat');
        $('prBackFamFrom').textContent = rm.from;
        $('prBackFamText').textContent = '“' + rm.text + '”';
        mini.hidden = false;
      } else { mini.hidden = true; }
    }
    var preset = ['엄마', '아빠', '엄마·아빠', '가족'].indexOf(state.family.from) >= 0 ? state.family.from : (state.family.from ? '__custom' : '');
    var chips = document.querySelectorAll('#prFamFrom [data-famfrom]');
    for (var i = 0; i < chips.length; i++) {
      var on = chips[i].getAttribute('data-famfrom') === preset;
      chips[i].classList.toggle('on', on);
      chips[i].setAttribute('aria-pressed', on ? 'true' : 'false');
    }
    var cu = $('prFamFromCustom');
    if (cu) {
      cu.hidden = preset !== '__custom';
      if (document.activeElement !== cu) cu.value = preset === '__custom' ? (state.family.from || '') : '';
    }
    var ti = $('prFamText');
    if (ti && document.activeElement !== ti) ti.value = state.family.text || '';
  }
  function setFamFrom(v) {
    if (v === '__custom') {
      var cu = $('prFamFromCustom');
      if (cu) { cu.hidden = false; try { cu.focus(); } catch (e) {} }
      if (['엄마', '아빠', '엄마·아빠', '가족'].indexOf(state.family.from) >= 0) state.family.from = '';
      save(); updateFamily();
      return;
    }
    state.family.from = v;
    var cu2 = $('prFamFromCustom'); if (cu2) { cu2.hidden = true; cu2.value = ''; }
    save(); updateFamily();
  }
  function saveFamily() {
    var ti = $('prFamText');
    var txt = String(ti ? ti.value : '').trim().slice(0, 80);
    if (!txt) { toast('가족 응원 한 줄을 먼저 입력해 주세요'); if (ti) { try { ti.focus(); } catch (e) {} } return; }
    var from = state.family.from;
    if (!from || ['엄마', '아빠', '엄마·아빠', '가족'].indexOf(from) < 0) {
      var cu = $('prFamFromCustom');
      from = (cu && cu.value ? cu.value : '').trim().slice(0, 12) || from || '가족';
    }
    state.family = { from: from, text: txt };
    save(); updateFamily();
    toast('💌 가족 응원 저장 완료 — 이 폰에만 저장됩니다');
  }
  function resetFamily() {
    state.family = { from: '', text: '' };
    save(); updateFamily();
    toast('↺ 기본 응원으로 되돌렸습니다');
  }
  function askFamily() {
    shareOut('💌 엄마·아빠, 저 합격길 걷고 있어요! 힘들 때 힘이 되는 한마디 응원 부탁해요. 👉 ' + CFG.shareUrl);
  }

  /* ================= ⛵ 판옥선 레이스 영상 + 🏁 누구나 참가 (공인 PASS 전용) ================= */
  function raceVideoJoinHTML() {
    var gateOpts = GATE_META.map(function (g, i) {
      return '<option value="' + (i + 1) + '">' + (i + 1) + '관문 · ' + esc(g.short) + '</option>';
    }).join('');
    var jGoals = [60, 70, 80, 90].map(function (g) {
      return '<button type="button" class="pr-chip" data-jgoal="' + g + '" aria-pressed="false">' + g + '점</button>';
    }).join('');
    return '' +
    /* ---------- ⛵ 판옥선 레이스 72초 영상 (앱 안에서 바로 재생) ---------- */
    '<section class="pr-card pr-vcard" id="prVideoCard" aria-labelledby="prVideoH">' +
      '<div class="pr-vhead"><span class="pr-vbadge">▶ 앱에서 바로 보는 72초 영상</span><span class="pr-vmeta">유튜브 안 거침 · 광고 0 · 로그인 0</span></div>' +
      '<h2 class="pr-h2" id="prVideoH">⛵ 제1회 공인1 명량대첩 판옥선 레이스</h2>' +
      '<p class="pr-sub">여수 선소에서 진도 울돌목까지 — 7관문 합격길을 달리는 72초 판옥선 레이스 영상을 공인 PASS 앱 안에서 바로 재생합니다.</p>' +
      '<div class="pr-vbox">' +
        '<video id="prRaceVideo" class="pr-video" controls playsinline preload="metadata" poster="' + RACE_POSTER + '" width="540" height="960" aria-label="제1회 공인1 명량대첩 판옥선 레이스 72초 영상">' +
          '<source src="' + RACE_VIDEO + '" type="video/mp4">' +
          '이 브라우저는 영상 재생을 지원하지 않습니다. <a href="' + RACE_VIDEO + '">영상 파일 내려받기</a>' +
        '</video>' +
      '</div>' +
      '<div class="pr-vlinks">' +
        '<button type="button" class="pr-vlink" id="prVFull">⛶ 전체화면 보기</button>' +
        '<a class="pr-vlink" href="' + RACE_VIDEO + '" download="공인1_판옥선레이스_72초.mp4">⬇ 영상 파일 저장</a>' +
      '</div>' +
      '<p class="pr-note">※ 유튜브로 나가지 않고 이 앱 안에서 바로 재생됩니다 · 영상 속 3척(공-은·공-연·공-정)은 <b>체험 예시</b>입니다.</p>' +
    '</section>' +

    /* ---------- 🏁 누구나 판옥선 레이스 참가하기 ---------- */
    '<section class="pr-card pr-jcard" id="prJoinCard" aria-labelledby="prJoinH">' +
      '<h2 class="pr-h2" id="prJoinH">🏁 누구나 판옥선 레이스 참가하기</h2>' +
      '<p class="pr-sub">로그인·서버비 0원 · 개인정보(실명·전화번호·이메일) 0건 — 익명 별명만 적고 내 판옥선을 출발시키세요!</p>' +
      '<div class="pr-jarrive" id="prJArrive" hidden><p id="prJArriveTx"></p><button type="button" class="pr-btn pr-btn-gold pr-btn-block" id="prJArriveGo">⛵ 나도 참가하기 — 내 판옥선 출발시키기</button></div>' +
      '<div class="pr-jform" id="prJForm">' +
        '<div class="pr-jfield"><label class="pr-label" for="prJNick">닉네임 · 익명 별명 (최대 12자)</label>' +
          '<input type="text" id="prJNick" class="pr-jin" maxlength="12" autocomplete="off" placeholder="예: 공-민 · 여수 수험생"></div>' +
        '<div class="pr-jfield"><span class="pr-label">목표 점수</span><div class="pr-chips" id="prJGoals">' + jGoals + '</div></div>' +
        '<div class="pr-jfield"><label class="pr-label" for="prJGate">현재 관문 (여수 선소 ~ 진도 울돌목)</label>' +
          '<select id="prJGate" class="pr-jin">' + gateOpts + '</select></div>' +
        '<div class="pr-jgrid">' +
          '<label>오늘 푼 문항 수 (선택)<input type="number" id="prJQ" class="pr-jin" inputmode="numeric" min="0" max="999" placeholder="예: 30"></label>' +
          '<label>오늘 점수 (선택)<input type="number" id="prJS" class="pr-jin" inputmode="numeric" min="0" max="100" placeholder="예: 72"></label>' +
        '</div>' +
        '<button type="button" class="pr-btn pr-btn-gold pr-btn-block" id="prJGo">⛵ 내 판옥선 출발시키기!</button>' +
        '<p class="pr-jstatus" id="prJStatus" role="status" aria-live="polite"></p>' +
      '</div>' +
      '<div class="pr-jout" id="prJOut" hidden>' +
        '<span class="pr-jout-k">🔗 내 배 링크 — 탭 한 번이면 친구·스터디원이 같은 레이스에 합류!</span>' +
        '<p class="pr-jlink" id="prJLink"></p>' +
        '<span class="pr-jout-k">💬 카톡·밴드 복사용 참가 문구</span>' +
        '<p class="pr-jtext" id="prJText"></p>' +
        '<div class="pr-jout-btns">' +
          '<button type="button" class="pr-btn pr-btn-out pr-btn-block" id="prJCopyLink">📋 내 배 링크 복사</button>' +
          '<button type="button" class="pr-btn pr-btn-gold pr-btn-block" id="prJShare">📤 공유하기 (카톡·밴드)</button>' +
        '</div>' +
      '</div>' +
      '<div class="pr-jboard-head"><h3>🏁 판옥선 레이스 참가 보드</h3><span class="pr-jcount" id="prJCount"></span></div>' +
      '<div class="pr-lanes" id="prJBoard"></div>' +
      '<p class="pr-note">※ 「내 배」= 이 폰에서 출발시킨 내 판옥선 · 「친구 링크」= 공유 링크(?join=)로 함께 들어온 친구 배 · 「체험 예시」= 영상 속 익명 3척(공-은 70 · 공-정 68 · 공-연 64)으로 실제 참가자가 아닙니다. 서버 없이 이 브라우저(localStorage)에만 저장·외부 전송 0건 · 실명·전화번호·이메일은 적지 마세요.</p>' +
    '</section>';
  }

  function joinStateLoad() {
    var d = { me: null, friends: [] };
    try {
      var s = JSON.parse(localStorage.getItem(JKEY) || 'null');
      if (s && typeof s === 'object') {
        if (s.me && typeof s.me === 'object') d.me = jNorm(s.me);
        if (Array.isArray(s.friends)) d.friends = s.friends.map(jNorm).filter(function (x) { return !!x; }).slice(-30);
      }
    } catch (e) { /* 무시 */ }
    return d;
  }
  function joinStateSave() { try { localStorage.setItem(JKEY, JSON.stringify(join)); } catch (e) { /* 무시 */ } }
  function cleanNick(raw) {
    return String(raw == null ? '' : raw).replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 12);
  }
  function jNorm(o) {
    if (!o || typeof o !== 'object') return null;
    var n = cleanNick(o.n); if (!n) return null;
    var goal = Math.round(Number(o.o)); if ([60, 70, 80, 90].indexOf(goal) < 0) goal = 70;
    var gate = Math.round(Number(o.g)); if (!isFinite(gate)) gate = 1; gate = clamp(gate, 1, 7);
    var q = Math.round(Number(o.q)); if (!isFinite(q)) q = 0; q = clamp(q, 0, 999);
    var sc = null;
    if (o.s !== null && typeof o.s !== 'undefined' && o.s !== '' && isFinite(Number(o.s))) sc = clamp(Math.round(Number(o.s)), 0, 100);
    var t = Number(o.t); if (!isFinite(t) || t <= 0) t = Date.now();
    return { n: n, o: goal, g: gate, q: q, s: sc, t: t };
  }
  function joinEncode(p) { return b64uEncode(JSON.stringify({ n: p.n, o: p.o, g: p.g, q: p.q, s: p.s, t: p.t })); }
  function joinDecode(code) {
    try {
      if (!code || code.length > 400 || !/^[A-Za-z0-9_\-]+$/.test(code)) return null;
      return jNorm(JSON.parse(b64uDecode(code)));
    } catch (e) { return null; }
  }
  function joinLink(p) { return location.origin + location.pathname + '?join=' + joinEncode(p); }
  function joinShareText(p) {
    var extra = ' · 목표 ' + p.o + '점';
    if (p.q) extra += ' · 오늘 ' + p.q + '문항';
    if (p.s !== null && typeof p.s === 'number') extra += ' (' + p.s + '점)';
    return '⛵ 제1회 공인1 명량대첩 판옥선 레이스 — ' + p.n + ' 님이 ' + p.g + '관문 ' + GATE_META[p.g - 1].short + '에서 출발!' + extra + ' 너도 판옥선 타고 합격길 달리자 👉 ' + joinLink(p);
  }
  function gateFromScore(s) {
    var c = 0;
    for (var i = 0; i < NEED_BASE.length; i++) { if (s >= NEED_BASE[i]) c = i + 1; else break; }
    return clamp(c + 1, 1, 7);
  }
  function updateJoinChips() {
    var els = document.querySelectorAll('#prJGoals [data-jgoal]');
    for (var i = 0; i < els.length; i++) {
      var on = Number(els[i].getAttribute('data-jgoal')) === jGoal;
      els[i].classList.toggle('on', on); els[i].setAttribute('aria-pressed', on ? 'true' : 'false');
    }
  }
  function fillJoinForm() {
    if (!IS_PASS || !join) return;
    var me = join.me;
    if (me) {
      jGoal = me.o;
      if ($('prJNick') && document.activeElement !== $('prJNick')) $('prJNick').value = me.n;
      if ($('prJGate')) $('prJGate').value = String(me.g);
      if ($('prJQ')) $('prJQ').value = me.q ? String(me.q) : '';
      if ($('prJS')) $('prJS').value = (me.s !== null && typeof me.s === 'number') ? String(me.s) : '';
    }
    updateJoinChips();
  }
  function doJoin() {
    if (!IS_PASS || !join) return;
    var nick = cleanNick($('prJNick') ? $('prJNick').value : '');
    if (!nick) { toast('익명 별명(닉네임)을 먼저 적어 주세요 — 예: 공-민'); try { $('prJNick').focus(); } catch (e) {} return; }
    if ((nick.match(/\d/g) || []).length >= 7 || nick.indexOf('@') >= 0) { toast('전화번호·이메일은 적지 마세요 — 익명 별명만!'); return; }
    var gate = clamp(Math.round(Number($('prJGate') ? $('prJGate').value : 1)) || 1, 1, 7);
    var qRaw = String($('prJQ') ? $('prJQ').value : '').trim();
    var q = qRaw === '' ? 0 : clamp(Math.round(Number(qRaw)) || 0, 0, 999);
    var sRaw = String($('prJS') ? $('prJS').value : '').trim();
    var sc = null;
    if (sRaw !== '' && isFinite(Number(sRaw))) sc = clamp(Math.round(Number(sRaw)), 0, 100);
    var prev = join.me;
    var p = { n: nick, o: jGoal, g: gate, q: q, s: sc, t: Date.now() };
    join.me = p;
    joinStateSave();
    renderJoin();
    if (prev) toast('🔄 ' + nick + ' 님의 판옥선을 새로 출발시켰습니다 — ' + gate + '관문 ' + GATE_META[gate - 1].short, 2600);
    else toast('⛵ ' + nick + ' 님의 판옥선이 ' + gate + '관문 ' + GATE_META[gate - 1].short + '에서 출발했습니다!', 2800);
  }
  function copyMyJoinLink() {
    if (!join || !join.me) { toast('먼저 ⛵ 내 판옥선 출발시키기! 를 눌러 주세요'); return; }
    copyText(joinLink(join.me), '📋 내 배 링크 복사 완료 — 카톡·밴드에 붙여넣기!');
  }
  function shareMyJoin() {
    if (!join || !join.me) { toast('먼저 ⛵ 내 판옥선 출발시키기! 를 눌러 주세요'); return; }
    shareOut(joinShareText(join.me));
  }
  function focusJoinForm() {
    var inp = $('prJNick'); if (!inp) return;
    try { inp.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) { try { inp.scrollIntoView(); } catch (e2) {} }
    setTimeout(function () { try { inp.focus(); } catch (e3) {} }, 250);
  }
  function openVideoFull() {
    var v = $('prRaceVideo'); if (!v) return;
    try {
      if (v.requestFullscreen) { v.requestFullscreen(); return; }
      if (v.webkitEnterFullscreen) { v.webkitEnterFullscreen(); return; }
      if (v.webkitRequestFullscreen) { v.webkitRequestFullscreen(); return; }
    } catch (e) { /* 아래 폴백 */ }
    try { window.open(v.currentSrc || RACE_VIDEO, '_blank', 'noopener'); } catch (e2) {}
  }
  function queryJoin() {
    var params; try { params = new URLSearchParams(location.search); } catch (e) { return; }
    var jq = params.get('join'); if (!jq) return;
    var p = joinDecode(jq); if (!p) return;
    var isMine = !!(join.me && join.me.n === p.n && join.me.t === p.t);
    if (isMine) return;
    var dup = join.friends.some(function (f) { return f.n === p.n && f.t === p.t; });
    if (!dup) join.friends.push(p);
    if (join.friends.length > 30) join.friends = join.friends.slice(-30);
    joinStateSave();
    var tx = $('prJArriveTx'), box = $('prJArrive');
    if (tx && box) {
      tx.innerHTML = '⛵ <b>' + esc(p.n) + '</b> 님이 <b>' + p.g + '관문 ' + esc(GATE_META[p.g - 1].short) + '</b>에서 판옥선을 출발시켰습니다! (목표 ' + p.o + '점' + (p.q ? ' · 오늘 ' + p.q + '문항' : '') + (p.s !== null && typeof p.s === 'number' ? ' · 오늘 ' + p.s + '점' : '') + ')';
      box.hidden = false;
    }
    setTimeout(function () { toast('⛵ ' + p.n + ' 님의 판옥선이 레이스 보드에 합류했습니다 — 나도 참가해 보세요!', 3200); }, 600);
  }
  function renderJoin() {
    if (!IS_PASS || !join) return;
    var b = $('prJBoard'); if (!b) return;
    var rows = [];
    if (join.me) rows.push({ n: join.me.n, o: join.me.o, g: join.me.g, q: join.me.q, s: join.me.s, t: join.me.t, kind: 'me' });
    join.friends.forEach(function (f) { rows.push({ n: f.n, o: f.o, g: f.g, q: f.q, s: f.s, t: f.t, kind: 'friend' }); });
    JOIN_EXAMPLES.forEach(function (x) { rows.push({ n: x.n, o: x.s, g: gateFromScore(x.s), q: 0, s: x.s, t: 0, kind: 'ex' }); });
    rows.sort(function (a, b2) {
      var ae = a.kind === 'ex' ? 1 : 0, be = b2.kind === 'ex' ? 1 : 0;
      if (ae !== be) return ae - be;
      return b2.g - a.g || b2.o - a.o || b2.q - a.q || a.t - b2.t;
    });
    var html = '', realRank = 0, fi = 0;
    rows.forEach(function (r) {
      var ex = r.kind === 'ex';
      if (!ex) realRank++;
      var medal, color;
      if (ex) { medal = '예시'; color = '#8aa3b8'; }
      else {
        medal = RANK_MEDAL[realRank - 1] || (realRank + '위');
        color = r.kind === 'me' ? '#c9a96e' : LANE_COLORS[(fi++) % LANE_COLORS.length];
      }
      var leftPct = 4 + ((r.g - 1) / 6) * 88;
      var nameBadge = r.kind === 'me' ? '<span class="pr-jbadge is-me">내 배</span>' : r.kind === 'friend' ? '<span class="pr-jbadge is-friend">친구 링크</span>' : '<span class="pr-jbadge is-ex">체험 예시 · 실제 참가자 아님</span>';
      var scoreTx = ex ? r.s + '점' : '목표 ' + r.o + '점';
      var badges = '<span class="pr-goalpt">' + r.g + '관문 · ' + esc(GATE_META[r.g - 1].short) + '</span>';
      if (ex) {
        badges += '<span class="pr-goalpt">영상 속 익명 3척 (실제 참가자 아님)</span>';
      } else {
        if (r.q) badges += '<span class="pr-goalpt">👟 오늘 ' + r.q + '문항</span>';
        if (r.s !== null && typeof r.s === 'number') badges += '<span class="pr-goalpt">🏅 오늘 ' + r.s + '점</span>';
      }
      html += '<div class="pr-lane pr-jlane' + (ex ? ' is-ex' : '') + (r.kind === 'me' ? ' is-me' : '') + ((realRank === 1 && !ex) ? ' is-leader' : '') + '" data-jrow="' + esc(r.kind) + '">' +
        '<div class="pr-lane-top">' +
          '<span class="pr-rank">' + medal + '</span>' +
          '<b class="pr-lane-name"><i class="pr-lane-dot" style="background:' + color + '"></i>' + esc(r.n) + nameBadge + '</b>' +
          '<span class="pr-lane-score">' + scoreTx + '</span>' +
        '</div>' +
        '<div class="pr-track"><span class="pr-track-fill" style="background:linear-gradient(90deg,' + hexA(color, .18) + ',' + hexA(color, .8) + ')" data-left="' + leftPct.toFixed(1) + '"></span><span class="pr-track-car" data-left="' + leftPct.toFixed(1) + '">⛵</span><span class="pr-track-flag">🏁</span></div>' +
        '<div class="pr-lane-badges">' + badges + '</div>' +
      '</div>';
    });
    b.innerHTML = html;
    animateTracks(b);
    var cnt = $('prJCount');
    if (cnt) cnt.textContent = '내 배 ' + (join.me ? 1 : 0) + '척 · 친구 링크 ' + join.friends.length + '척 · 체험 예시 3척(실제 참가자 아님)';

    var out = $('prJOut');
    if (out) {
      if (join.me) {
        out.hidden = false;
        if ($('prJLink')) $('prJLink').textContent = joinLink(join.me);
        if ($('prJText')) $('prJText').textContent = joinShareText(join.me);
        if ($('prJStatus')) $('prJStatus').textContent = '✅ ' + join.me.n + ' 님의 판옥선이 ' + join.me.g + '관문 ' + GATE_META[join.me.g - 1].short + '에서 출발했습니다! (목표 ' + join.me.o + '점' + (join.me.q ? ' · 오늘 ' + join.me.q + '문항' : '') + (join.me.s !== null && typeof join.me.s === 'number' ? ' · 오늘 ' + join.me.s + '점' : '') + ')';
      } else {
        out.hidden = true;
      }
    }
  }

  /* ================= 시작 ================= */
  function queryImport() {
    var params;
    try { params = new URLSearchParams(location.search); } catch (e) { return; }
    var gq = params.get('group'), rq = params.get('r');
    if (gq && !state.group.name) state.group.name = String(gq).slice(0, 20).trim();
    if (gq) { save(); }
    if (rq) {
      var rec = parseRecord('?r=' + rq);
      if (rec) {
        if (!state.group.name && rec.g) state.group.name = rec.g;
        var added = importRecord(rec, true);
        if (added) setTimeout(function () { toast('🎉 ' + rec.n + ' 님이 스터디 레이스에 합류! (' + rec.s + '점)', 3200); }, 500);
      }
    }
  }

  function init() {
    state = loadState();
    rolloverDay();
    var app = $('prApp') || document.querySelector('main');
    app.innerHTML = shellHTML();
    buildMap();
    bind();
    queryImport();
    if (IS_PASS) { join = joinStateLoad(); queryJoin(); fillJoinForm(); renderJoin(); }
    updateVehicle();
    updateGoalCard();
    updateMap(false);
    updateTrend();
    updateGates();
    updateToday();
    updateBackBanner();
    updateShare();
    renderSubjRace();
    renderGroup();
    save();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
