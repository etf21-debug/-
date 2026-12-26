/* ============================================================
   7급 행정직 · 국회 8급 통합 무료 독학 앱 (/gosi7/) — app.js
   · 모든 기록은 localStorage 전용 (서버 전송 0)
   · 광고·결제·후원·회원가입 없음
   ============================================================ */
(() => {
  'use strict';

  const STORAGE_KEY = 'gosi7.state.v1';
  const DAY = 86400000;
  const TIMER_DUR = { focus: 50 * 60, break: 10 * 60 };
  const RING_R = 96;
  const RING_C = 2 * Math.PI * RING_R;
  const DOW = ['일', '월', '화', '수', '목', '금', '토'];
  const CARE_IDS = ['water', 'meal', 'stretch', 'sleep'];
  const TAB_NAMES = ['home', 'subjects', 'predict', 'notes', 'info'];

  /* 일일 응원 한마디 — 부담·비교 없이 (28종 로테이션) */
  const DAILY_MSGS = [
    '혼자 버티는 시간이 헛되지 않아요.',
    '느린 속도도 방향이 맞으면 괜찮아요.',
    '다른 사람의 진도는 오늘의 내 숙제가 아니에요.',
    '고시원 방 안에서도 당신은 꽤 멀리 왔어요.',
    '안 외워지는 날은 쉬어가는 날이에요. 포기하는 날이 아니고요.',
    '오늘 한 끼는 꼭 챙겨 먹기로 해요. 시험은 몸이 버텨줘야 봐요.',
    '한 챕터가 안 잡히면 그 챕터만 다시 와도 돼요.',
    '지금 이 시간, 어딘가에서도 누군가 같은 불빛 아래 공부하고 있어요.',
    '틀린 문제는 약점이 아니라 내일의 점수예요.',
    '합격은 특별한 하루가 아니라 평범한 오늘들의 합이에요.',
    '잘 안 풀리는 문제는 일단 표시해 두고 넘어가도 괜찮아요.',
    '어제의 나와만 비교해요. 그거면 충분해요.',
    '집중이 안 되는 날은 10분만 앉아 있어도 성공이에요.',
    '물 한 잔, 스트레칭 한 번. 몸을 먼저 챙겨주세요.',
    '외우지 못한 밤이 쌓여서 어느 날 이해가 되는 순간이 와요.',
    '지금 불안한 건, 그만큼 간절하게 원하고 있다는 뜻이에요.',
    '하루 몫만 해요. 내일 몫은 내일의 나에게 맡겨요.',
    '책상 앞에 앉은 것만으로 오늘은 이미 시작된 거예요.',
    '모르는 게 많은 건 정상이에요. 시험 전까지 알면 되니까요.',
    '잘 쉬는 것도 공부의 일부예요. 오늘은 푹 자고 싶은 마음으로.',
    '기출 한 문제를 오래 들여다보는 게 열 문제 훑기보다 남아요.',
    '아무것도 안 한 것 같은 날이 있어요. 그래도 앉아 있던 시간은 남아요.',
    '이 앱은 당신을 아끼는 사람이 조용히 만들어 둔 작은 응원이에요.',
    '결과가 아니라 오늘 버틴 시간을 스스로 칭찬해 주세요.',
    '집중이 잘 되는 날은 욕심내지 말고 한 문제만 더.',
    '숨이 깊어지는 순간, 다시 시작하면 돼요.',
    '당신의 속도로, 당신의 10월까지.',
    '오늘도 여기까지 온 것, 정말 수고했어요.'
  ];

  /* 과목 카탈로그 — 공개된 시험 과목 범위의 단원 이름만 자체 정리 (교재·해설 복제 0) */
  const SUBJECTS = [
    {
      id: 'psat-korean', name: 'PSAT 언어논리', group: 'psat', tag: 'PSAT 기본', tagCls: '',
      desc: '국가직 1차 · 지방직 국어 대체 · 국회 8급 1차',
      units: [
        '글의 주제·요지·제목 파악',
        '문단 구조와 전개 방식',
        '논증의 전제·결론·숨은 전제',
        '논리적 오류와 반박·비판',
        '명제·조건문 논리',
        '배열·규칙·언어 추론',
        '어휘·한자·개념 관계',
        '지문 유형별 독해(인문·사회·과학·기술)'
      ]
    },
    {
      id: 'psat-data', name: 'PSAT 자료해석', group: 'psat', tag: 'PSAT 기본', tagCls: '',
      desc: '국가직 1차 · 지방직 국어 대체 · 국회 8급 1차',
      units: [
        '분수·비율·백분율 비교',
        '증가율·감소율·평균 계산',
        '표·그래프·도표 읽기',
        '통계 자료 해석(지수·분포)',
        '계산 테크닉(어림·대소 비교)',
        '경우의 수·확률 기초',
        '다중 조건·복합 자료',
        '시간 배분과 문항 선택'
      ]
    },
    {
      id: 'psat-sit', name: 'PSAT 상황판단', group: 'psat', tag: 'PSAT 기본', tagCls: '',
      desc: '국가직 1차 · 지방직 국어 대체 · 국회 8급 1차',
      units: [
        '법령·규정 적용(조문 읽기)',
        '조건·규칙 추론(퍼즐형)',
        '이해관계와 협상(게임 이론 기초)',
        '도덕·윤리적 판단',
        '사회·경제 상황의 수치 판단',
        '일정·작업 순서(스케줄링)',
        '우선순위·의사결정',
        '지문형 상황판단'
      ]
    },
    {
      id: 'constitution', name: '헌법', group: 'common', tag: '2차 공통', tagCls: '',
      desc: '국가직·지방직 2차 · 국회 8급 2차',
      units: [
        '헌법의 개념·수호·개정',
        '기본권 총론(주체·제한·보호)',
        '기본권 각론 — 평등·자유권',
        '기본권 각론 — 참정·생존·청구권',
        '국회(구성·권한·의사절차)',
        '대통령과 행정부',
        '법원과 헌법재판소',
        '지방자치와 경제·재정 헌법'
      ]
    },
    {
      id: 'adminlaw', name: '행정법', group: 'common', tag: '2차 공통', tagCls: '',
      desc: '국가직·지방직 2차 · 국회 8급 2차',
      units: [
        '법치행정과 행정법의 법원',
        '행정행위의 개념·종류·효력',
        '행정행위의 하자(무효·취소)',
        '행정입법(법규명령·행정규칙)',
        '행정절차·정보공개',
        '행정의 실효성 확보(강제·벌)',
        '행정구제(손해배상·손실보상·행정심판·소송)',
        '공무원법과 개별행정법(경찰·토지·환경 등)'
      ]
    },
    {
      id: 'admin', name: '행정학', group: 'common', tag: '2차 공통', tagCls: '',
      desc: '국가직·지방직 2차 · 국회 8급 2차',
      units: [
        '행정학의 기초와 이론(발전과정·접근법)',
        '정책학(정책과정·집행·평가)',
        '조직론 — 구조·동기·리더십',
        '인사행정론(공무원 제도·교육훈련)',
        '재무행정론(예산·회계)',
        '공공관리와 행정개혁(NPM·거버넌스)',
        '정보화·전자정부·행정윤리',
        '지방행정과 정부 간 관계'
      ]
    },
    {
      id: 'econ', name: '경제학', group: 'national', tag: '국가직 2차', tagCls: '',
      desc: '국가직 7급 2차 필수 · 지방직 선택(경제학원론) · 국회 8급 전공',
      units: [
        '수요·공급과 시장균형',
        '탄력성과 소비자·생산자 이론',
        '시장구조(완전경쟁·독점·과점)',
        '국민소득과 총수요·총공급',
        '화폐·금융과 중앙은행',
        '재정정책과 거시경제 정책',
        '국제무역과 환율',
        '실업·인플레이션·경제성장'
      ]
    },
    {
      id: 'local', name: '지방자치론', group: 'elective', tag: '지방직 선택', tagCls: 'tag-lav',
      desc: '지방직 7급 선택 1과목',
      units: [
        '지방자치의 이념과 변천',
        '지방자치단체의 종류·구역',
        '지방선거와 주민참여',
        '지방의회의 구성·권한',
        '지방자치단체장과 집행기관',
        '사무배분과 중앙·지방 관계',
        '지방재정(세입·세출·재정건전성)',
        '지방분권 개혁과 과제'
      ]
    },
    {
      id: 'region', name: '지역개발론', group: 'elective', tag: '지방직 선택', tagCls: 'tag-lav',
      desc: '지방직 7급 선택 1과목',
      units: [
        '지역개발의 개념과 지역문제',
        '지역개발 이론(성장거점·균형발전)',
        '지역경제 기초(입지·집적이익)',
        '지역개발 계획과 평가',
        '토지이용과 개발제도',
        '산업·혁신·지역클러스터',
        '인구·주택·정주환경',
        '지속가능발전과 지역격차 해소'
      ]
    }
  ];

  /* ============================================================
     🎯 2027 출제 확률 예측 보드 — 100% 무료 가상 포인트 (환전·베팅 없음)
     · 모든 투표·포인트·히스토리는 localStorage 전용 (외부 전송 0)
     · 초기 확률은 출제 중요도·최근 개정 이슈를 바탕으로 한 ‘초기 참고 확률’
     ============================================================ */
  const PRED_CATS = [
    { id: 'all', label: '전체' },
    { id: 'mine', label: '⭐ 내 예측' },
    { id: 'psat', label: 'PSAT' },
    { id: 'adminlaw', label: '행정법' },
    { id: 'constitution', label: '헌법' },
    { id: 'admin', label: '행정학' },
    { id: 'econ', label: '경제학' },
    { id: 'assembly', label: '국회 8급' }
  ];
  const PRED_CAT_LABEL = { psat: 'PSAT', adminlaw: '행정법', constitution: '헌법', admin: '행정학', econ: '경제학', assembly: '국회 8급' };
  const PRED_TIERS = [
    { min: 0, ico: '🌱', name: '예측 시작 전' },
    { min: 1, ico: '🔮', name: '입문 예언자' },
    { min: 5, ico: '🔥', name: '감각 상승중' },
    { min: 10, ico: '🏆', name: '출제 분석가' }
  ];
  const PRED_DEPTH = 400;
  const PRED_STAKES = [10, 25, 50, 100];
  const PRED_START_POINTS = 1000;
  const PRED_CHEER_POINTS = 50;

  const PREDICTIONS = [
    {
      id: 'psat-weight', cat: 'psat',
      title: '2027 PSAT 기본 — 문항별 차등배점(상 5·중 4·하 3점)이 실제 적용된다',
      detail: '2027년 처음 도입된 차등배점. 상·하 난이도 문항은 각각 전체의 15% 이내이고, 배점은 시험지에 표기될 예정이에요.',
      base: 94,
      rationale: '인사혁신처 「2027년도 공직적격성평가(PSAT) 시험계획 공고」(제2026-594호, 2026. 11. 5.)에 PSAT 기본의 상·중·하 배점이 5·4·3점으로 명시돼 있어요. 실제 시험지 적용 여부는 2027년 1월 최종 공고와 시험 당일 시험지에서 확인해요.',
      keyLaw: '공고 제2026-594호 — PSAT 기본 상·중·하 = 5·4·3점, 상·하 난이도 문항 비중 각 15% 이내, 배점은 시험지 표기 예정',
      checks: [
        '상 5점·하 3점 → 한 문항 차이로 최대 2점',
        '상·하 난이도 문항은 각 15% 이내 — 어려운 문항만 쏠리지 않아요',
        '시험지에 문항별 배점이 실제로 찍혀 있는지 확인'
      ],
      review: { subject: 'psat-data', unit: 7, label: 'PSAT 자료해석 · 시간 배분과 문항 선택' }
    },
    {
      id: 'psat-data-ratio', cat: 'psat',
      title: 'PSAT 자료해석 — ‘비율·지수 비교’ 계산형이 5문항 이상 출제된다',
      detail: '자료해석의 단골 계산 유형. 분수·백분율·증가율·지수 비교가 절반 가까이 차지해요.',
      base: 76,
      rationale: '공고에 자료해석은 ‘수치자료의 정리와 이해, 처리와 응용계산, 분석과 정보추출’을 묻는다고 적혀 있어요. 최근 7급 PSAT 자료해석에서 비율·증가율·지수 비교 계산형이 꾸준히 큰 비중을 차지했어요.',
      keyLaw: 'PSAT 공고 — 자료해석: 수치자료의 정리와 이해, 처리와 응용계산, 분석과 정보추출',
      checks: [
        '분수 대소 비교는 대각선 곱셈으로 빠르게',
        '증가율 = (나중 − 처음) ÷ 처음, 지수 = 기준연도 100으로 환산',
        '어림 계산으로 선지 2개를 먼저 지워요'
      ],
      review: { subject: 'psat-data', unit: 0, label: 'PSAT 자료해석 · 분수·비율·백분율 비교' }
    },
    {
      id: 'adminlaw-reexam', cat: 'adminlaw',
      title: '행정법 — 행정기본법 ‘처분의 재심사’(제37조)가 출제된다',
      detail: '2022년 시행 뒤 꾸준히 다뤄지는 규정. 신청 기간과 통지 기한의 숫자가 함정 포인트!',
      base: 72,
      rationale: '행정기본법 제37조는 행정심판·행정소송으로 다툴 수 없게 된 처분도 일정 사유가 있으면 재심사를 신청할 수 있게 해요. 2025. 3. 18. 개정(시행 2026. 3. 19.)으로 이의신청(제36조) 조문도 바뀌어 두 조문을 비교하는 지문이 나오기 좋아요.',
      keyLaw: '행정기본법 제37조 — 재심사 신청은 사유를 안 날부터 60일 이내(처분이 있은 날부터 5년 이내), 행정청은 90일(합의제 180일) 이내 결과 통지',
      checks: [
        '신청 기간: 사유를 안 날부터 60일 / 처분이 있은 날부터 5년',
        '행정청 통지: 90일(합의제 180일) 이내, 한 차례 같은 기간 연장 가능',
        '제재처분·행정상 강제·과태료 부과·공무원 징계는 재심사 대상에서 제외',
        '제36조 이의신청(처분 받은 날부터 30일, 14일 이내 통지)과 숫자를 바꿔 놓는 함정 주의'
      ],
      review: { subject: 'adminlaw', unit: 2, label: '행정법 · 행정행위의 하자(무효·취소)' }
    },
    {
      id: 'adminlaw-preclusion', cat: 'adminlaw',
      title: '행정법 — 행정기본법 ‘제재처분의 제척기간’(제23조, 5년)이 지문으로 나온다',
      detail: '위반행위가 끝난 날부터 5년. 예외 사유 4가지와 ‘다른 법률의 더 짧거나 긴 기간’이 포인트!',
      base: 66,
      rationale: '행정기본법 제23조는 제재처분(인허가의 정지·취소·철회, 등록 말소, 영업소 폐쇄, 정지를 갈음하는 과징금)의 제척기간을 위반행위 종료일부터 5년으로 정해요. 예외 사유와 다른 법률 우선 규정이 비교 지문으로 나오기 좋아요.',
      keyLaw: '행정기본법 제23조 — 제재처분은 위반행위가 종료된 날부터 5년이 지나면 불가(거짓·부정한 방법, 알고 있었거나 중대한 과실, 조사 기피, 안전·생명·환경 위해 시 예외)',
      checks: [
        '기산점 = 위반행위가 종료된 날 (여럿이 가담하면 최종 행위가 종료된 날)',
        '예외 4가지: 거짓·부정한 방법 / 알고 있었거나 중대한 과실 / 정당한 사유 없는 조사 기피 / 안전·생명·환경 위해',
        '다른 법률에 더 짧거나 긴 기간이 있으면 그 법률에 따름',
        '취소·철회된 제재처분의 재처분: 재결·판결 확정일부터 1년(합의제 2년)'
      ],
      review: { subject: 'adminlaw', unit: 5, label: '행정법 · 행정의 실효성 확보(강제·벌)' }
    },
    {
      id: 'adminlaw-procedure', cat: 'adminlaw',
      title: '행정법 — 행정절차법 ‘사전통지·청문·이유 제시’ 비교형이 출제된다',
      detail: '사전통지(제21조)·의견청취(제22조)·이유 제시(제23조)의 기한과 예외를 묶어 묻는 유형!',
      base: 77,
      rationale: '행정절차법 제21조(처분의 사전 통지), 제22조(의견청취), 제23조(처분의 이유 제시)는 매년 지문으로 등장하는 핵심 절차 조문이에요. 특히 ‘청문은 시작 10일 전까지 통지’가 단골 함정이에요.',
      keyLaw: '행정절차법 제21조~제23조 — 청문은 시작 10일 전까지 통지, 이유 제시 예외는 신청 내용 전부 인정·단순·반복·경미 처분·긴급 처분',
      checks: [
        '제21조 — 의무 부과·권익 제한 처분 전 사전 통지, 청문은 시작 10일 전까지',
        '제22조 — 인허가 취소, 신분·자격 박탈, 법인 설립허가 취소는 청문',
        '제23조 — 이유 제시 예외: 신청 내용 전부 인정, 단순·반복·경미, 긴급',
        '의견제출 기한은 10일 이상 고려(제21조 제3항)'
      ],
      review: { subject: 'adminlaw', unit: 4, label: '행정법 · 행정절차·정보공개' }
    },
    {
      id: 'adminlaw-enforcement', cat: 'adminlaw',
      title: '행정법 — ‘이행강제금 vs 과태료’ 비교 지문이 출제된다',
      detail: '이행강제금은 행정기본법(제31조), 과태료는 질서위반행위규제법 — 근거 법률부터 달라요.',
      base: 69,
      rationale: '이행강제금은 행정기본법 제31조에 따라 문서로 계고한 뒤 부과하고 의무 이행 시까지 반복 부과할 수 있어요. 과태료는 질서위반행위규제법에 따라 부과·징수하며 제척기간(제19조)·이의제기(제20조) 규정이 따로 있어요.',
      keyLaw: '행정기본법 제31조 — 이행강제금은 계고 후 부과·반복 부과 가능 / 과태료는 질서위반행위규제법(제19조 제척기간 5년, 제20조 이의제기 60일 이내)',
      checks: [
        '이행강제금: 계고 → 부과 → 반복 부과, 의무를 이행하면 새 부과는 즉시 중지(이미 부과한 건 징수)',
        '과태료: 질서위반행위규제법 — 제척기간 5년, 이의제기 60일 이내',
        '행정기본법 제23조 제재처분 제척기간 5년과 헷갈리지 않기'
      ],
      review: { subject: 'adminlaw', unit: 5, label: '행정법 · 행정의 실효성 확보(강제·벌)' }
    },
    {
      id: 'constitution-proportionality', cat: 'constitution',
      title: '헌법 — 기본권 제한의 ‘비례원칙(과잉금지)’ 심사기준이 출제된다',
      detail: '목적의 정당성 → 수단의 적합성 → 피해의 최소성 → 법익의 균형성. 네 단계를 순서대로!',
      base: 81,
      rationale: '헌법 제37조 제2항은 기본권 제한의 법률유보와 본질적 내용 침해 금지를 정하고, 헌법재판소는 비례원칙(과잉금지원칙)으로 이를 심사해요. 기본권 총론의 핵심이라 거의 매년 출제되는 영역이에요.',
      keyLaw: '헌법 제37조 제2항 — 기본권은 필요한 경우에 한하여 법률로 제한(본질적 내용 침해 금지) / 심사: 목적의 정당성·수단의 적합성·피해의 최소성·법익의 균형성',
      checks: [
        '네 단계 순서: 목적 정당성 → 수단 적합성 → 피해 최소성 → 법익 균형성',
        '수단 적합성은 ‘조금이라도 도움이 되는가’, 피해 최소성은 ‘덜 침해하는 수단이 있었나’',
        '기본권 제한은 법률로, 본질적 내용은 침해할 수 없어요'
      ],
      review: { subject: 'constitution', unit: 1, label: '헌법 · 기본권 총론(주체·제한·보호)' }
    },
    {
      id: 'constitution-legislation', cat: 'constitution',
      title: '헌법 — 국회 입법절차(법률안 제출·의결·공포) 문제가 2문항 이상 출제된다',
      detail: '국회 8급·7급 모두 겨냥하는 파트. 제출권자, 의결 정족수, 공포 기한을 숫자로 외워요.',
      base: 71,
      rationale: '법률안 제출권(헌법 제52조), 의결 정족수(제49조), 법률의 공포와 재의결(제53조)은 국회 단원의 단골 출제 포인트예요. 국회 8급은 국회사무처 시험이라 입법절차 비중이 특히 높아요.',
      keyLaw: '헌법 제49조 — 국회 의결은 재적의원 과반수 출석·출석의원 과반수 찬성 / 제53조 — 의결된 법률안은 15일 이내 공포, 재의결은 재적의원 과반수 출석·출석의원 2/3 이상',
      checks: [
        '법률안 제출권(제52조): 국회의원과 정부',
        '일반 의결 정족수: 재적의원 과반수 출석 + 출석의원 과반수 찬성',
        '공포: 의결 후 15일 이내 / 재의결: 재적 과반 출석 + 출석 2/3 이상 찬성'
      ],
      review: { subject: 'constitution', unit: 4, label: '헌법 · 국회(구성·권한·의사절차)' }
    },
    {
      id: 'admin-digital-ethics', cat: 'admin',
      title: '행정학 — ‘전자정부·AI 행정 윤리’ 관련 지문이 출제된다',
      detail: '디지털 정부와 알고리즘 행정의 책임성·투명성 — 최신 출제 키워드!',
      base: 74,
      rationale: '전자정부법과 디지털 정부 정책, AI를 활용한 행정(알고리즘 행정)의 윤리 문제는 행정학 정보화 단원의 최근 출제 포인트예요. 책임성·투명성·공정성·편향 관리가 핵심 키워드예요.',
      keyLaw: '전자정부법 — 전자정부는 정보통신기술로 행정의 효율성·투명성과 국민 편의를 높이는 정부 / AI 행정 윤리: 책임성·투명성·공정성·편향 관리',
      checks: [
        '전자정부 추진 원칙: 개방·공유·협업, 국민 중심',
        'AI 행정의 쟁점: 알고리즘 책임, 설명 가능성, 편향, 개인정보 보호',
        '신공공관리(NPM) · 뉴거버넌스 · 신공공서비스 구분'
      ],
      review: { subject: 'admin', unit: 6, label: '행정학 · 정보화·전자정부·행정윤리' }
    },
    {
      id: 'econ-elasticity-welfare', cat: 'econ',
      title: '경제학 — 미시 ‘탄력성·후생경제’ 계산형이 2문항 이상 출제된다',
      detail: '수요의 가격탄력성 계산, 소비자·생산자 잉여, 조세 부과의 자중손실!',
      base: 75,
      rationale: '탄력성과 소비자·생산자 이론, 후생경제(잉여·자중손실)는 국가직 7급 경제학의 단골 계산형 출제 영역이에요. 탄력성 공식과 조세 귀착·자중손실 그래프를 함께 묻는 유형이 꾸준해요.',
      keyLaw: '핵심 공식 — 가격탄력성 = (수량 변화율) ÷ (가격 변화율), 조세 부과 시 자중손실 = ½ × 세금 × 거래량 감소분',
      checks: [
        '탄력성 = %ΔQ ÷ %ΔP (절댓값이 1보다 크면 탄력적)',
        '소비자 잉여 = 수요곡선 아래·가격 위, 생산자 잉여 = 가격 아래·공급곡선 위',
        '조세의 초과부담(자중손실) = ½ × 세금 × ΔQ'
      ],
      review: { subject: 'econ', unit: 1, label: '경제학 · 탄력성과 소비자·생산자 이론' }
    },
    {
      id: 'econ-islm', cat: 'econ',
      title: '경제학 — 거시 ‘IS-LM과 통화정책’ 지문이 출제된다',
      detail: 'IS·LM 곡선의 이동과 기울기, 확장·긴축 통화정책의 효과 — 거시의 심장!',
      base: 83,
      rationale: 'IS-LM 모형과 중앙은행의 통화정책(기준금리·공개시장운영·지급준비율)은 거시경제학의 핵심 출제 영역이에요. 재정정책의 구축효과와 유동성 함정도 함께 묻혀요.',
      keyLaw: '거시 핵심 — IS: 재화시장 균형(이자율↓ → 투자↑ → 소득↑), LM: 화폐시장 균형(소득↑ → 거래적 화폐수요↑ → 이자율↑)',
      checks: [
        'IS 우하향(이자율과 국민소득은 반대), LM 우상향',
        '확장적 통화정책: LM 오른쪽 이동 → 이자율↓·소득↑',
        '유동성 함정에서는 통화정책이 무력하고 재정정책이 효과적'
      ],
      review: { subject: 'econ', unit: 3, label: '경제학 · 국민소득과 총수요·총공급' }
    },
    {
      id: 'assembly-order', cat: 'assembly',
      title: '국회 8급 — 2027 공고에서도 ‘오전 전공 → 오후 PSAT’ 하루 순서가 유지된다',
      detail: '2026년 국회 8급은 같은 날 오전 1교시에 2차 전공, 오후 2·3교시에 1차 PSAT을 봤어요. 2027년 공고는 아직 발표 전!',
      base: 78,
      rationale: '국회사무처 8급 행정직 공채는 전공(2차)과 PSAT(1차)을 같은 날에 봐요. 2027년 세부 공고가 나오면 날짜·과목·순서를 꼭 다시 확인해야 해요. (2026년 기준: 오전 1교시 2차 전공 100문항 115분 → 오후 2·3교시 1차 PSAT)',
      keyLaw: '국회 8급 — 2026 기준: 오전 1교시 2차 전공 100문항(115분) → 오후 2·3교시 1차 PSAT / 1차 불합격 시 같은 날 본 2차 성적도 무효',
      checks: [
        '1차 PSAT 불합격 시 2차 전공 성적도 인정되지 않아요',
        '2026년부터 총점 6할 조건 삭제 — 매 과목 4할 이상이면 15배수 선발',
        '영어·한능검 인정 기한: 5년 전 1월 1일 ~ 1차 시험 전날'
      ],
      review: { assembly: true, label: '국회 8급 고유 주의사항' }
    }
  ];

  /* ---------- DOM helpers ---------- */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const pad2 = n => String(n).padStart(2, '0');
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* ---------- KST 날짜 ---------- */
  function kstDate(base = new Date()) {
    const k = new Date(base.getTime() + 9 * 3600000);
    return { y: k.getUTCFullYear(), m: k.getUTCMonth() + 1, d: k.getUTCDate(), dow: k.getUTCDay(), h: k.getUTCHours(), min: k.getUTCMinutes() };
  }
  function todayKey(base = new Date()) {
    const p = kstDate(base);
    return `${p.y}-${pad2(p.m)}-${pad2(p.d)}`;
  }
  function ymdUtc(ymd) {
    const [y, m, d] = ymd.split('-').map(Number);
    return Date.UTC(y, m - 1, d);
  }
  function ddayOf(ymd) {
    const p = kstDate();
    const today = Date.UTC(p.y, p.m - 1, p.d);
    return Math.round((ymdUtc(ymd) - today) / DAY);
  }
  function shiftDayKey(key, delta) {
    const [y, m, d] = key.split('-').map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d) + delta * DAY);
    return `${dt.getUTCFullYear()}-${pad2(dt.getUTCMonth() + 1)}-${pad2(dt.getUTCDate())}`;
  }

  function fmtStudy(seconds) {
    const sec = Math.max(0, Math.floor(seconds || 0));
    if (sec === 0) return '0분';
    const m = Math.floor(sec / 60);
    if (m === 0) return '1분 미만';
    if (m < 60) return `${m}분`;
    return `${Math.floor(m / 60)}시간 ${m % 60}분`;
  }
  function fmtDate(ts) {
    const p = kstDate(new Date(ts));
    return `${p.y}. ${pad2(p.m)}. ${pad2(p.d)}.`;
  }

  /* ---------- 상태 ---------- */
  function defaultState() {
    return {
      v: 1,
      theme: 'light',
      track: 'all',
      elective: 'local',
      cert: { engScore: '', engValid: '', engPrereg: false, hisGrade: '', hisValid: '', hisPrereg: false },
      units: {},
      notes: [],
      study: {},
      sessions: {},
      care: {},
      careCelebrated: {},
      predict: defaultPredict(),
      timer: { mode: 'focus', remaining: TIMER_DUR.focus, running: false, endsAt: null, lastTick: null }
    };
  }
  let state = defaultState();

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const obj = JSON.parse(raw);
      if (!obj || typeof obj !== 'object') return;
      const d = defaultState();
      state = Object.assign(d, obj);
      state.cert = Object.assign(d.cert, obj.cert || {});
      state.timer = Object.assign(d.timer, obj.timer || {});
      state.predict = normalizePredict(obj.predict);
      if (!state.units || typeof state.units !== 'object') state.units = {};
      if (!Array.isArray(state.notes)) state.notes = [];
      if (!state.study || typeof state.study !== 'object') state.study = {};
      if (!state.sessions || typeof state.sessions !== 'object') state.sessions = {};
      if (!state.care || typeof state.care !== 'object') state.care = {};
      if (!state.careCelebrated || typeof state.careCelebrated !== 'object') state.careCelebrated = {};
      if (!['all', 'national', 'local', 'assembly'].includes(state.track)) state.track = 'all';
      if (!['econ', 'local', 'region'].includes(state.elective)) state.elective = 'local';
      if (state.theme !== 'dark') state.theme = 'light';
      if (!TIMER_DUR[state.timer.mode]) state.timer.mode = 'focus';
      if (typeof state.timer.remaining !== 'number' || !isFinite(state.timer.remaining)) state.timer.remaining = TIMER_DUR[state.timer.mode];
    } catch (e) { /* 저장소를 못 읽어도 기본 상태로 동작 */ }
  }
  function save() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) { /* private mode 등 */ }
  }

  /* ---------- 토스트 ---------- */
  let toastTimer = null;
  function toast(msg, ms = 2800) {
    const el = $('#toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('is-show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('is-show'), ms);
  }

  /* ---------- 테마 (2026-12-26 kofia 표준 초단순 개편 — 라이트 기본 · 수험생 도구 다크 설정 반영) ---------- */
  function applyTheme() {
    let dark = false;
    try {
      const tp = JSON.parse(localStorage.getItem('gosi7.tools.prefs.v1') || 'null');
      if (tp && tp.dark) dark = true;
    } catch (e) { /* 무시 */ }
    document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', dark ? '#171d21' : '#0f3b2e');
  }
  function toggleTheme() {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    save();
    applyTheme();
    toast(state.theme === 'dark' ? '다크 모드 — 밤에도 눈이 편해요 🌙' : '라이트 모드 ☀️');
  }

  /* ---------- 타이머 ---------- */
  let tickerId = null;
  let lastSaveAt = 0;
  let audioCtx = null;

  function stopTimerLoop() {
    if (tickerId != null) { clearInterval(tickerId); tickerId = null; }
  }
  function ensureTicker() {
    if (tickerId == null) tickerId = setInterval(onTick, 250);
  }
  function creditStudy(sec) {
    if (!(sec > 0)) return;
    const k = todayKey();
    state.study[k] = (state.study[k] || 0) + sec;
  }
  function unlockAudio() {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === 'suspended') audioCtx.resume();
    } catch (e) { /* 무음 환경이어도 동작 */ }
  }
  function playChime(notes) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const t0 = audioCtx.currentTime + 0.03;
      notes.forEach((f, i) => {
        const osc = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.value = f;
        const s = t0 + i * 0.24;
        g.gain.setValueAtTime(0.0001, s);
        g.gain.exponentialRampToValueAtTime(0.07, s + 0.03);
        g.gain.exponentialRampToValueAtTime(0.0001, s + 0.5);
        osc.connect(g);
        g.connect(audioCtx.destination);
        osc.start(s);
        osc.stop(s + 0.55);
      });
    } catch (e) { /* 무음 환경이어도 동작 */ }
  }

  function finishSession() {
    const t = state.timer;
    const doneMode = t.mode;
    stopTimerLoop();
    if (doneMode === 'focus') {
      const k = todayKey();
      state.sessions[k] = (state.sessions[k] || 0) + 1;
      t.mode = 'break';
      t.remaining = TIMER_DUR.break;
      toast('50분 집중 완료! 이제 10분 쉬어가요 ☕');
      playChime([523.25, 659.25]);
    } else {
      t.mode = 'focus';
      t.remaining = TIMER_DUR.focus;
      toast('휴식 끝! 물 한 잔 마시고 다시 시작해볼까요?');
      playChime([392.0, 523.25]);
    }
    t.running = false;
    t.endsAt = null;
    t.lastTick = null;
    save();
    renderTimer();
    renderStats();
  }

  function onTick() {
    const t = state.timer;
    if (!t || !t.running) return;
    const now = Date.now();
    const prev = typeof t.lastTick === 'number' ? t.lastTick : now;
    const target = Math.min(now, t.endsAt);
    const creditMs = Math.max(0, target - prev);
    if (t.mode === 'focus' && creditMs > 0) creditStudy(creditMs / 1000);
    t.lastTick = now;
    const leftMs = t.endsAt - now;
    if (leftMs <= 0) {
      t.remaining = 0;
      finishSession();
      return;
    }
    t.remaining = leftMs / 1000;
    renderTimer();
    renderStats();
    if (now - lastSaveAt > 2500) { lastSaveAt = now; save(); }
  }

  function startOrPauseTimer() {
    const t = state.timer;
    if (t.running) { pauseTimer(); return; }
    if (!(t.remaining > 0)) t.remaining = TIMER_DUR[t.mode];
    const now = Date.now();
    t.running = true;
    t.endsAt = now + t.remaining * 1000;
    t.lastTick = now;
    unlockAudio();
    ensureTicker();
    save();
    renderTimer();
    renderStats();
  }
  function pauseTimer() {
    const t = state.timer;
    if (!t.running) return;
    onTick();
    if (state.timer.running) {
      state.timer.running = false;
      state.timer.endsAt = null;
      state.timer.lastTick = null;
    }
    stopTimerLoop();
    save();
    renderTimer();
    renderStats();
  }
  function resetTimer() {
    const t = state.timer;
    if (t.running) onTick();
    t.running = false;
    t.endsAt = null;
    t.lastTick = null;
    t.remaining = TIMER_DUR[t.mode];
    stopTimerLoop();
    save();
    renderTimer();
    renderStats();
  }
  function setTimerMode(mode) {
    if (!TIMER_DUR[mode]) return;
    const t = state.timer;
    if (t.running) onTick();
    t.mode = mode;
    t.running = false;
    t.endsAt = null;
    t.lastTick = null;
    t.remaining = TIMER_DUR[mode];
    stopTimerLoop();
    save();
    renderTimer();
  }
  function initTimer() {
    const t = state.timer;
    if (!TIMER_DUR[t.mode]) t.mode = 'focus';
    if (typeof t.remaining !== 'number' || !isFinite(t.remaining)) t.remaining = TIMER_DUR[t.mode];
    if (t.running && t.endsAt) {
      const now = Date.now();
      const prev = typeof t.lastTick === 'number' ? t.lastTick : now;
      if (now >= t.endsAt) {
        if (t.mode === 'focus') creditStudy(Math.max(0, t.endsAt - prev) / 1000);
        t.remaining = 0;
        finishSession();
      } else {
        if (t.mode === 'focus') creditStudy(Math.max(0, now - prev) / 1000);
        t.lastTick = now;
        t.remaining = (t.endsAt - now) / 1000;
        ensureTicker();
      }
    } else {
      t.running = false;
      t.endsAt = null;
      t.lastTick = null;
      if (!(t.remaining > 0) || t.remaining > TIMER_DUR[t.mode]) t.remaining = TIMER_DUR[t.mode];
    }
  }

  function renderTimer() {
    const t = state.timer;
    const dur = TIMER_DUR[t.mode] || TIMER_DUR.focus;
    const rem = clamp(Number(t.remaining) || 0, 0, dur);
    const sec = Math.ceil(rem);
    const display = $('#timerDisplay');
    if (display) display.textContent = `${pad2(Math.floor(sec / 60))}:${pad2(sec % 60)}`;
    const label = $('#timerLabel');
    if (label) label.textContent = t.mode === 'focus' ? (t.running ? '집중하는 중' : '집중할 시간') : (t.running ? '쉬는 중' : '잠깐 쉬는 시간');
    const ring = $('#ringFg');
    if (ring) {
      ring.style.strokeDasharray = String(RING_C);
      ring.style.strokeDashoffset = String(RING_C * (1 - rem / dur));
    }
    const card = $('#timerCard');
    if (card) card.classList.toggle('is-break', t.mode === 'break');
    const btn = $('#timerStart');
    if (btn) {
      btn.textContent = t.running ? '일시정지' : (rem > 0 && rem < dur ? '계속하기' : (t.mode === 'focus' ? '시작' : '휴식 시작'));
      btn.setAttribute('aria-pressed', String(t.running));
    }
    $$('.seg-btn[data-mode]').forEach(b => {
      const on = b.getAttribute('data-mode') === t.mode;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', String(on));
    });
    const foot = $('#timerFoot');
    if (foot) {
      const k = todayKey();
      foot.textContent = `오늘 집중 ${state.sessions[k] || 0}회 · 공부 ${fmtStudy(state.study[k] || 0)}`;
    }
  }

  /* ---------- 오늘(홈) ---------- */
  function dayIndex() {
    const p = kstDate();
    const days = Math.floor(Date.UTC(p.y, p.m - 1, p.d) / DAY);
    return ((days % DAILY_MSGS.length) + DAILY_MSGS.length) % DAILY_MSGS.length;
  }
  function renderHero() {
    const p = kstDate();
    const el = $('#todayDate');
    if (el) el.textContent = `${p.y}년 ${p.m}월 ${p.d}일 ${DOW[p.dow]}요일`;
    const msg = $('#dailyMsg');
    if (msg) msg.textContent = DAILY_MSGS[dayIndex()];
  }
  function calcStreak() {
    let k = todayKey();
    if ((state.study[k] || 0) < 1) k = shiftDayKey(k, -1);
    let n = 0;
    while ((state.study[k] || 0) >= 1 && n < 4000) { n++; k = shiftDayKey(k, -1); }
    return n;
  }
  function renderStats() {
    const k = todayKey();
    const s = $('#statStudy'); if (s) s.textContent = fmtStudy(state.study[k] || 0);
    const st = $('#statStreak'); if (st) st.textContent = `${calcStreak()}일`;
    const nt = $('#statNotes'); if (nt) nt.textContent = `${state.notes.length}개`;
    const foot = $('#timerFoot');
    if (foot) foot.textContent = `오늘 집중 ${state.sessions[k] || 0}회 · 공부 ${fmtStudy(state.study[k] || 0)}`;
  }
  function renderDdays() {
    $$('[data-date]').forEach(el => {
      const ymd = el.getAttribute('data-date');
      let diff = 0;
      try { diff = ddayOf(ymd); } catch (e) { return; }
      const out = el.querySelector('[data-dday]');
      if (out) {
        out.textContent = diff > 0 ? `D-${diff}` : diff === 0 ? 'D-DAY' : `D+${Math.abs(diff)}`;
        out.classList.toggle('is-today', diff === 0);
        out.classList.toggle('is-past', diff < 0);
      }
      el.classList.toggle('is-past', diff < 0);
    });
  }
  function renderCare() {
    const k = todayKey();
    const c = state.care[k] || {};
    let count = 0;
    $$('#careList input[data-care]').forEach(inp => {
      const on = !!c[inp.dataset.care];
      inp.checked = on;
      if (on) count++;
    });
    const cnt = $('#careCount'); if (cnt) cnt.textContent = `${count} / 4`;
    const note = $('#careNote');
    if (note) {
      note.textContent = count === 4
        ? '오늘의 작은 케어 4/4 완료 — 스스로를 참 잘 챙겼어요 💜'
        : count > 0 ? `좋아요, ${count}개나 챙겼어요. 나머지도 천천히.` : '작은 것 하나만 체크해도 오늘을 잘 챙긴 거예요.';
    }
  }
  function onCareChange(e) {
    const inp = e.target.closest('input[data-care]');
    if (!inp) return;
    const k = todayKey();
    if (!state.care[k]) state.care[k] = {};
    state.care[k][inp.dataset.care] = inp.checked;
    const count = CARE_IDS.filter(id => state.care[k][id]).length;
    if (count === 4 && !state.careCelebrated[k]) {
      state.careCelebrated[k] = true;
      toast('오늘의 작은 케어 4/4 완료! 스스로를 잘 챙겼어요 💜');
    }
    save();
    renderCare();
  }

  /* ---------- 과목·체크 ---------- */
  function subjectById(id) { return SUBJECTS.find(s => s.id === id); }
  function subjectLabel(id) {
    const s = subjectById(id);
    if (!s) return id || '과목';
    if (id === 'econ') return '경제학·경제학원론';
    return s.name;
  }
  function subjectDisplay(s) {
    const tr = state.track;
    if (s.id === 'econ') {
      if (tr === 'local') return { name: '경제학원론', tag: '지방직 선택', tagCls: 'tag-lav', desc: '지방직 7급 선택 1과목' };
      if (tr === 'assembly') return { name: '경제학', tag: '국회 8급 전공', tagCls: 'tag-gold', desc: '국회 8급 2차 전공 · 오전 1교시 100문항(115분)' };
      if (tr === 'all') return { name: '경제학 · 경제학원론', tag: '국가직·국회 2차 / 지방직 선택', tagCls: '', desc: '국가직 2차 필수 · 국회 8급 전공 · 지방직 선택 1과목' };
      return { name: '경제학', tag: '국가직 2차 필수', tagCls: '', desc: '국가직 7급 2차 필기' };
    }
    if (tr === 'assembly') {
      if (s.group === 'psat') return { name: s.name, tag: '국회 8급 1차', tagCls: 'tag-lav', desc: '국회 8급 1차 PSAT · 영역별 20문항' };
      return { name: s.name, tag: '국회 8급 2차', tagCls: 'tag-gold', desc: '국회 8급 2차 전공 · 오전 1교시 100문항(115분)' };
    }
    return { name: s.name, tag: s.tag, tagCls: s.tagCls || '', desc: s.desc };
  }
  function visibleSubjects() {
    const tr = state.track;
    const el = state.elective;
    return SUBJECTS.filter(s => {
      if (tr === 'all') return true;
      if (tr === 'national' || tr === 'assembly') return s.id !== 'local' && s.id !== 'region';
      if (tr === 'local') {
        if (s.id === 'econ') return el === 'econ';
        if (s.id === 'local' || s.id === 'region') return el === s.id;
        return true;
      }
      return true;
    });
  }
  function countDone(sid) {
    const subj = subjectById(sid);
    if (!subj) return 0;
    const u = state.units[sid] || {};
    return subj.units.reduce((n, _, i) => n + (u[String(i)] && u[String(i)].done ? 1 : 0), 0);
  }
  function updateSubjectProgress(sid) {
    const subj = subjectById(sid);
    if (!subj) return;
    const card = $(`.subject-card[data-subject="${sid}"]`);
    if (!card) return;
    const done = countDone(sid);
    const total = subj.units.length;
    const pct = total ? Math.round((done / total) * 100) : 0;
    const c = card.querySelector('[data-prog-count]'); if (c) c.textContent = `${done}/${total}`;
    const p = card.querySelector('[data-prog-pct]'); if (p) p.textContent = `${pct}%`;
    const b = card.querySelector('[data-prog-bar]'); if (b) b.style.width = `${pct}%`;
  }
  function renderTrack() {
    $$('#trackSeg .seg-btn').forEach(b => {
      const on = b.getAttribute('data-track') === state.track;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-checked', String(on));
    });
    $$('#electiveSeg .seg-btn').forEach(b => {
      const on = b.getAttribute('data-elective') === state.elective;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-checked', String(on));
    });
    const er = $('#electiveRow');
    if (er) er.hidden = state.track !== 'local';
    const note = $('#trackNote');
    const notes = {
      all: '국가직 7급 · 지방직 7급 · 국회 8급에 필요한 과목을 모두 보여줘요. 국회 8급은 국가직 7급과 과목이 100% 겹쳐요 — PSAT 3영역 + 헌법 · 경제학 · 행정법 · 행정학.',
      national: '국가직 7급: PSAT 기본(2027. 7. 10. — 1차) + 헌법 · 행정법 · 행정학 · 경제학(2027. 10. 2. — 2차). 영어(TOEIC 700 등)·한능검 2급 이상.',
      local: '지방직 7급: PSAT 기본(국어 대체) + 헌법 · 행정법 · 행정학 + 선택 1과목(경제학원론 / 지방자치론 / 지역개발론). 2차 필기는 2027. 10. 16., 시도별 일정은 2월 시행계획 공고 확인.',
      assembly: '국회 8급(국회사무처 8급 행정직 공채): 국가직 7급과 과목이 100% 겹쳐요 — PSAT 3영역 + 헌법 · 경제학 · 행정법 · 행정학 + 영어 TOEIC 700 · 한능검 2급. 2027년 일정은 아직 공고 전이에요.'
    };
    if (note) note.textContent = notes[state.track] || '';
    const ac = $('#assemblyCard');
    if (ac) ac.hidden = !(state.track === 'assembly' || state.track === 'all');
  }
  function renderSubjects() {
    const list = $('#subjectList');
    if (!list) return;
    const subs = visibleSubjects();
    list.innerHTML = subs.map(s => {
      const disp = subjectDisplay(s);
      const done = countDone(s.id);
      const total = s.units.length;
      const pct = total ? Math.round((done / total) * 100) : 0;
      const u = state.units[s.id] || {};
      const rows = s.units.map((unitName, i) => {
        const id = String(i);
        const st = u[id];
        const isDone = !!(st && st.done);
        const lv = st && st.level;
        return `<li class="unit-row${isDone ? ' is-done' : ''}" data-subject="${s.id}" data-unit="${id}">
          <button type="button" class="unit-check" role="checkbox" aria-checked="${isDone}" aria-label="${esc(unitName)} 학습 완료">✓</button>
          <span class="unit-name">${esc(unitName)}</span>
          <span class="lvl" role="group" aria-label="${esc(unitName)} 이해도">
            <button type="button" data-level="상" class="${lv === '상' ? 'is-on' : ''}" aria-pressed="${lv === '상'}">상</button>
            <button type="button" data-level="중" class="${lv === '중' ? 'is-on' : ''}" aria-pressed="${lv === '중'}">중</button>
            <button type="button" data-level="하" class="${lv === '하' ? 'is-on' : ''}" aria-pressed="${lv === '하'}">하</button>
          </span>
        </li>`;
      }).join('');
      return `<article class="card subject-card" data-subject="${s.id}">
        <header class="subject-head">
          <div class="subject-title-wrap">
            <h3>${esc(disp.name)} <span class="subject-tag ${disp.tagCls}">${esc(disp.tag)}</span></h3>
            <p class="subject-desc">${esc(disp.desc)}</p>
          </div>
          <div class="subject-prog"><strong data-prog-count>${done}/${total}</strong><span data-prog-pct>${pct}%</span></div>
        </header>
        <div class="bar" aria-hidden="true"><span class="bar-fill" data-prog-bar style="width:${pct}%"></span></div>
        <ul class="unit-list">${rows}</ul>
      </article>`;
    }).join('');
    renderSummary();
  }
  function renderSummary() {
    const subs = visibleSubjects();
    let total = 0;
    let done = 0;
    const weak = [];
    subs.forEach(s => {
      total += s.units.length;
      const u = state.units[s.id] || {};
      const disp = subjectDisplay(s);
      s.units.forEach((unitName, i) => {
        const st = u[String(i)];
        if (st && st.done) done++;
        if (st && st.level === '하') weak.push({ subject: disp.name, unit: unitName });
      });
    });
    const pct = total ? Math.round((done / total) * 100) : 0;
    const pctEl = $('#summaryPct'); if (pctEl) pctEl.textContent = `${pct}%`;
    const bar = $('#summaryBar'); if (bar) bar.style.width = `${pct}%`;
    const note = $('#summaryNote');
    if (note) note.textContent = total ? `이 트랙 ${total}개 단원 중 ${done}개 학습 · 아직 안 본 단원 ${total - done}개` : '';
    const wl = $('#weakList');
    if (!wl) return;
    if (!weak.length) {
      wl.innerHTML = '<span class="chip chip-muted">이해도를 ‘하’로 표시하면 여기에 모여요</span>';
      return;
    }
    const shown = weak.slice(0, 10);
    wl.innerHTML = shown.map(w => `<span class="chip"><b>${esc(w.subject)}</b>${esc(w.unit)}</span>`).join('')
      + (weak.length > shown.length ? `<span class="chip chip-muted">+${weak.length - shown.length}개 더</span>` : '');
  }
  function onSubjectClick(e) {
    const li = e.target.closest('.unit-row');
    if (!li) return;
    const lvlBtn = e.target.closest('.lvl button');
    const chk = e.target.closest('.unit-check');
    if (!lvlBtn && !chk) return;
    const sid = li.getAttribute('data-subject');
    const uid = li.getAttribute('data-unit');
    if (!subjectById(sid)) return;
    if (!state.units[sid]) state.units[sid] = {};
    const cur = Object.assign({ done: false, level: null }, state.units[sid][uid] || {});
    if (lvlBtn) {
      const lv = lvlBtn.getAttribute('data-level');
      if (cur.done && cur.level === lv) {
        cur.level = null;
      } else {
        cur.done = true;
        cur.level = lv;
      }
    } else if (chk) {
      if (cur.done) { cur.done = false; cur.level = null; }
      else { cur.done = true; cur.level = cur.level || '중'; }
    }
    if (cur.done) state.units[sid][uid] = cur;
    else delete state.units[sid][uid];
    const stored = state.units[sid][uid];
    const isDone = !!(stored && stored.done);
    const lv = (stored && stored.level) || null;
    li.classList.toggle('is-done', isDone);
    const cb = li.querySelector('.unit-check');
    if (cb) cb.setAttribute('aria-checked', String(isDone));
    li.querySelectorAll('.lvl button').forEach(b => {
      const on = b.getAttribute('data-level') === lv;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-pressed', String(on));
    });
    save();
    updateSubjectProgress(sid);
    renderSummary();
  }

  /* ---------- 사전 자격 체크 ---------- */
  const DEADLINE = '2027-07-16';
  function setStatus(el, cls, label) {
    if (!el) return;
    el.className = 'cert-status' + (cls ? ` is-${cls}` : '');
    el.textContent = label;
  }
  function evalEnglish() {
    const c = state.cert;
    const raw = c.engScore === '' || c.engScore == null ? '' : String(c.engScore).trim();
    if (raw === '' && !c.engValid && !c.engPrereg) return { cls: '', label: '미입력', note: '' };
    if (raw === '' || !isFinite(Number(raw))) return { cls: 'warn', label: '점수 입력 필요', note: 'TOEIC 점수를 입력해 주세요.' };
    if (Number(raw) < 700) return { cls: 'bad', label: '기준 미달', note: 'TOEIC 700점 이상이 필요해요. (인사혁신처 인정 성적 기준)' };
    if (!c.engValid) return { cls: 'warn', label: '유효기간 확인 필요', note: '성적 유효기간(만료일)을 입력해 주세요.' };
    if (c.engValid < DEADLINE) return { cls: 'bad', label: '유효기간 만료 위험', note: '원서 마감일 2027. 7. 16.까지 성적이 유효해야 해요.' };
    if (!c.engPrereg) return { cls: 'warn', label: '사전등록 필요', note: '공식 사이트에 성적 사전등록을 마쳐 주세요.' };
    return { cls: 'ok', label: '준비 완료', note: '' };
  }
  function evalHistory() {
    const c = state.cert;
    if (!c.hisGrade && !c.hisPrereg && !c.hisValid) return { cls: '', label: '미입력', note: '' };
    if (!c.hisGrade) return { cls: 'warn', label: '등급 입력 필요', note: '취득 등급을 선택해 주세요.' };
    if (c.hisGrade === '3') return { cls: 'bad', label: '2급 이상 필요', note: '한국사능력검정시험 2급 이상이 필요해요.' };
    if (!c.hisValid) return { cls: 'warn', label: '유효기간 확인 필요', note: '성적 유효기간(만료일)을 입력해 주세요.' };
    if (c.hisValid < DEADLINE) return { cls: 'bad', label: '유효기간 만료 위험', note: '원서 마감일 2027. 7. 16.까지 성적이 유효해야 해요.' };
    if (!c.hisPrereg) return { cls: 'warn', label: '사전등록 필요', note: '공식 사이트에 성적 사전등록을 마쳐 주세요.' };
    return { cls: 'ok', label: '준비 완료', note: '' };
  }
  function renderCert() {
    const c = state.cert;
    const setVal = (sel, val) => { const el = $(sel); if (el && el.value !== val) el.value = val; };
    setVal('#engScore', c.engScore || '');
    setVal('#engValid', c.engValid || '');
    setVal('#hisGrade', c.hisGrade || '');
    setVal('#hisValid', c.hisValid || '');
    const ep = $('#engPrereg'); if (ep) ep.checked = !!c.engPrereg;
    const hp = $('#hisPrereg'); if (hp) hp.checked = !!c.hisPrereg;
    const e = evalEnglish();
    setStatus($('#engStatus'), e.cls, e.label);
    const en = $('#engNote');
    if (en) { en.hidden = !e.note; en.textContent = e.note || ''; }
    const h = evalHistory();
    setStatus($('#hisStatus'), h.cls, h.label);
    const hn = $('#hisNote');
    if (hn) { hn.hidden = !h.note; hn.textContent = h.note || ''; }
  }

  /* ---------- 오답노트 ---------- */
  const IMP_TXT = { high: '중요도 상', mid: '중요도 중', low: '중요도 하' };
  function buildSubjectOptions() {
    const sel = $('#noteSubject');
    if (sel) {
      sel.innerHTML = SUBJECTS.map(s => `<option value="${s.id}">${esc(subjectLabel(s.id))}</option>`).join('');
    }
    const flt = $('#noteFilter');
    if (flt) {
      flt.innerHTML = '<option value="all">전체 과목</option>' + SUBJECTS.map(s => `<option value="${s.id}">${esc(subjectLabel(s.id))}</option>`).join('');
    }
  }
  function onNoteSubmit(e) {
    e.preventDefault();
    const unitEl = $('#noteUnit');
    const reasonEl = $('#noteReason');
    const summaryEl = $('#noteSummary');
    const unit = unitEl.value.trim();
    const reason = reasonEl.value.trim();
    const summary = summaryEl.value.trim();
    if (!unit) { toast('단원·조문·판례를 적어 주세요'); unitEl.focus(); return; }
    if (!reason && !summary) { toast('틀린 이유나 핵심 정리 중 하나는 적어 주세요'); reasonEl.focus(); return; }
    const note = {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
      subject: $('#noteSubject').value || 'psat-korean',
      importance: $('#noteImportance').value || 'mid',
      unit: unit.slice(0, 80),
      reason: reason.slice(0, 500),
      summary: summary.slice(0, 500),
      createdAt: Date.now(),
      reviewed: false,
      reviewedAt: null
    };
    state.notes.unshift(note);
    save();
    unitEl.value = '';
    reasonEl.value = '';
    summaryEl.value = '';
    renderNotes();
    renderStats();
    toast('오답노트에 저장했어요 ✏️');
  }
  function renderNotes() {
    const wrapEl = $('#noteList');
    if (!wrapEl) return;
    const filter = $('#noteFilter') ? $('#noteFilter').value : 'all';
    const q = $('#noteSearch') ? $('#noteSearch').value.trim().toLowerCase() : '';
    const all = state.notes.slice().sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    const shown = all.filter(n => {
      if (filter !== 'all' && n.subject !== filter) return false;
      if (q) {
        const hay = `${n.unit || ''} ${n.reason || ''} ${n.summary || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    const unreviewed = all.filter(n => !n.reviewed).length;
    const cnt = $('#noteCount');
    if (cnt) cnt.textContent = `표시 ${shown.length} / 전체 ${all.length} · 복습 전 ${unreviewed}`;
    if (!all.length) {
      wrapEl.innerHTML = '<div class="empty-card"><strong>아직 오답노트가 비어 있어요</strong>오늘 틀린 문제 하나만 적어봐요. 틀린 이유를 남기면 내일의 점수가 돼요.</div>';
      return;
    }
    if (!shown.length) {
      wrapEl.innerHTML = '<div class="empty-card"><strong>조건에 맞는 오답이 없어요</strong>과목 필터나 검색어를 바꿔 보세요.</div>';
      return;
    }
    wrapEl.innerHTML = shown.map(n => {
      const imp = ['high', 'mid', 'low'].includes(n.importance) ? n.importance : 'mid';
      return `<article class="note-card imp-${imp}${n.reviewed ? ' is-reviewed' : ''}" data-id="${esc(n.id)}">
        <div class="note-head">
          <span class="badge badge-subject">${esc(subjectLabel(n.subject))}</span>
          <span class="badge badge-imp-${imp}">${IMP_TXT[imp]}</span>
          ${n.reviewed ? '<span class="badge badge-reviewed">✓ 복습 완료</span>' : ''}
          <span class="note-date">${fmtDate(n.createdAt)}</span>
        </div>
        <h3 class="note-unit">${esc(n.unit)}</h3>
        ${n.reason ? `<div class="note-sec"><h4>내가 틀린 이유</h4><p>${esc(n.reason)}</p></div>` : ''}
        ${n.summary ? `<div class="note-sec"><h4>핵심 정리</h4><p>${esc(n.summary)}</p></div>` : ''}
        <div class="note-actions">
          <button type="button" class="btn btn-ghost btn-sm" data-act="review" aria-pressed="${!!n.reviewed}">${n.reviewed ? '복습 완료 해제' : '✓ 복습 완료'}</button>
          <button type="button" class="btn btn-danger-ghost btn-sm" data-act="delete">삭제</button>
        </div>
      </article>`;
    }).join('');
  }
  function onNoteListClick(e) {
    const btn = e.target.closest('button[data-act]');
    if (!btn) return;
    const card = btn.closest('.note-card');
    if (!card) return;
    const id = card.getAttribute('data-id');
    const idx = state.notes.findIndex(n => n.id === id);
    if (idx < 0) return;
    const act = btn.getAttribute('data-act');
    if (act === 'review') {
      state.notes[idx].reviewed = !state.notes[idx].reviewed;
      state.notes[idx].reviewedAt = state.notes[idx].reviewed ? Date.now() : null;
      save();
      renderNotes();
      toast(state.notes[idx].reviewed ? '복습 완료로 표시했어요 👍' : '복습 완료를 해제했어요');
    } else if (act === 'delete') {
      const n = state.notes[idx];
      if (window.confirm(`이 오답노트를 삭제할까요?\n\n${n.unit || ''}`)) {
        state.notes.splice(idx, 1);
        save();
        renderNotes();
        renderStats();
        toast('오답노트를 삭제했어요');
      }
    }
  }

  /* ============================================================
     ❌ 온라인 CBT 오답정리 (gosi7.wrong.v1 — cbt.html 자동 누적)
     ============================================================ */
  const CBT_WRONG_KEY = 'gosi7.wrong.v1';
  const CBT_SUBJECT_LABEL = { adminlaw: '행정법', econ: '경제학', adminsci: '행정학', const: '헌법' };
  const CBT_SUBJECT_ORDER = ['adminlaw', 'econ', 'adminsci', 'const'];
  const CIRC_NUM = ['①', '②', '③', '④', '⑤', '⑥', '⑦', '⑧'];
  let cbtWrongFilter = 'all';

  function readCbtWrong() {
    try {
      const raw = localStorage.getItem(CBT_WRONG_KEY);
      if (!raw) return { v: 1, items: [], updatedAt: 0 };
      const o = JSON.parse(raw);
      if (o && Array.isArray(o.items)) return { v: 1, items: o.items.filter(x => x && x.id && x.subject && Array.isArray(x.choices)), updatedAt: o.updatedAt || 0 };
    } catch (e) { /* 무시 */ }
    return { v: 1, items: [], updatedAt: 0 };
  }
  function writeCbtWrong(store) {
    store.v = 1; store.updatedAt = Date.now();
    try { localStorage.setItem(CBT_WRONG_KEY, JSON.stringify(store)); } catch (e) { /* 무시 */ }
    return store;
  }
  function cbtOriginText(x) {
    if (x.exam === '모의고사' || x.mockRound) return `모의고사 ${x.mockRound || ''}회 ${x.qNo || ''}번`.replace(/\s+/g, ' ');
    if (x.year) return `${x.year} ${x.exam || ''}${x.book ? ' ' + x.book + '책형' : ''} · ${x.qNo || ''}번`.replace(/\s+/g, ' ').trim();
    return `${x.exam || '기출'} · ${x.qNo || ''}번`;
  }
  function cbtCorrectLabel(x) {
    const at = x.answerType || 'single';
    if (at === 'none') return '정답 없음';
    if (at === 'multiple') {
      return String(x.answerRaw || x.answer || '').split(/[^0-9]+/).filter(Boolean).map(n => CIRC_NUM[parseInt(n, 10) - 1] || n).join('');
    }
    const n = Number(x.answer);
    return isFinite(n) && n >= 1 ? (CIRC_NUM[n - 1] || String(n)) : '—';
  }
  function cbtMyLabel(x, mine) {
    if (!mine || !mine.length) return '미응답';
    return mine.slice().sort((a, b) => a - b).map(i => (i === x.choices.length ? '정답 없음' : (CIRC_NUM[i] || String(i + 1)))).join('');
  }
  function cbtShort(s, n) {
    const t = String(s || '').replace(/\s+/g, ' ').trim();
    return t.length > n ? t.slice(0, n - 1) + '…' : t;
  }
  function cbtDate(ts) {
    if (!ts) return '';
    const p = kstDate(new Date(ts));
    return `${pad2(p.m)}. ${pad2(p.d)}.`;
  }
  function renderCbtWrong() {
    const store = readCbtWrong();
    const items = store.items.slice().sort((a, b) => (b.lastWrongAt || 0) - (a.lastWrongAt || 0));
    const cnt = $('#cbtWrongCount');
    if (cnt) cnt.textContent = String(items.length);
    const filters = $('#cbtWrongFilters');
    if (filters) {
      const counts = {};
      items.forEach(x => { counts[x.subject] = (counts[x.subject] || 0) + 1; });
      const ids = ['all'].concat(CBT_SUBJECT_ORDER.filter(id => counts[id]));
      filters.innerHTML = ids.map(id => {
        const on = cbtWrongFilter === id;
        const label = id === 'all' ? '전체' : (CBT_SUBJECT_LABEL[id] || id);
        const n = id === 'all' ? items.length : counts[id];
        return `<button type="button" class="cbt-wrong-chip${on ? ' is-active' : ''}" data-wfilter="${id}" aria-pressed="${on}">${esc(label)} <b>${n}</b></button>`;
      }).join('');
    }
    const meta = $('#cbtWrongMeta');
    if (meta) meta.textContent = items.length ? `전체 ${items.length}문항 · 과목별 필터` : '자동 저장 · 이 브라우저에만';
    const list = $('#cbtWrongList');
    if (!list) return;
    if (!items.length) {
      list.innerHTML = '<div class="empty-card"><strong>아직 CBT 오답정리가 비어 있어요</strong>온라인 CBT 시험장에서 기출·모의고사에 응시하면 틀린 문제가 자동으로 여기에 쌓여요. <a class="inline-link" href="cbt.html">시험장 열기 →</a></div>';
      return;
    }
    const shown = cbtWrongFilter === 'all' ? items : items.filter(x => x.subject === cbtWrongFilter);
    if (!shown.length) {
      cbtWrongFilter = 'all';
      renderCbtWrong();
      return;
    }
    list.innerHTML = shown.map(x => {
      const mine = x.lastMyAnswer;
      const at = x.answerType || 'single';
      const cIdx = [];
      if (at === 'none') cIdx.push(x.choices.length);
      else if (at === 'multiple') String(x.answerRaw || x.answer || '').split(/[^0-9]+/).filter(Boolean).forEach(n => cIdx.push(parseInt(n, 10) - 1));
      else if (isFinite(Number(x.answer))) cIdx.push(Number(x.answer) - 1);
      const mySet = Array.isArray(mine) ? mine : [];
      const choicesHtml = x.choices.map((c, ci) => {
        const isAns = cIdx.indexOf(ci) >= 0;
        const isMine = mySet.indexOf(ci) >= 0;
        return `<li class="cbt-wrong-choice${isAns ? ' is-correct' : ''}${isMine ? ' is-mine' : ''}">
          <span class="cbt-wrong-choice-num">${CIRC_NUM[ci] || (ci + 1)}</span>
          <span class="cbt-wrong-choice-txt">${esc(c)}</span>
          ${isAns ? '<span class="cbt-wrong-tag is-ans">정답</span>' : ''}${isMine ? '<span class="cbt-wrong-tag is-mine">내 답</span>' : ''}
        </li>`;
      }).join('');
      return `<article class="cbt-wrong-item" data-wkey="${esc(x.key || (x.subject + ':' + x.id))}">
        <div class="cbt-wrong-item-head">
          <span class="badge badge-subject">${esc(CBT_SUBJECT_LABEL[x.subject] || x.subject)}</span>
          <span class="cbt-wrong-origin">${esc(cbtOriginText(x))}</span>
          <span class="cbt-wrong-cnt">${x.wrongCount || 1}회 틀림</span>
          <span class="cbt-wrong-date">${esc(cbtDate(x.lastWrongAt))}</span>
        </div>
        ${x.unit ? `<p class="cbt-wrong-unit">단원 · ${esc(x.unit)}</p>` : ''}
        <p class="cbt-wrong-stem">${esc(cbtShort(x.stem, 220))}</p>
        ${x.img ? `<img class="cbt-wrong-img" src="data/${esc(x.img)}" alt="원본 문제 이미지" loading="lazy" decoding="async">` : ''}
        <div class="cbt-wrong-ans">
          <span class="cbt-wrong-ans-bad">내 답 <b>${esc(cbtMyLabel(x, mine))}</b></span>
          <span class="cbt-wrong-ans-good">정답 <b>${esc(cbtCorrectLabel(x))}</b></span>
          ${x.lawNote ? '<span class="cbt-wrong-badge is-warn">⚠️ 개정 주의</span>' : ''}
          ${x.answerNote ? '<span class="cbt-wrong-badge is-gold">📌 정답 비고</span>' : ''}
          ${(x.sol || x.explanation) ? '<span class="cbt-wrong-badge">📘 풀이·해설</span>' : ''}
        </div>
        ${(x.lawNote || x.answerNote || x.sol || x.explanation) ? `<details class="cbt-wrong-detail"><summary>정답·해설·개정 주의 보기</summary>
          ${x.answerNote ? `<p class="cbt-wrong-note is-gold"><b>📌 정답 비고</b>${esc(x.answerNote)}</p>` : ''}
          ${x.lawNote ? `<p class="cbt-wrong-note is-warn"><b>⚠️ 개정 주의</b>${esc(x.lawNote)}</p>` : ''}
          ${(x.sol && x.sol.length) ? `<div class="cbt-wrong-note is-sol"><b>📘 풀이</b><ol>${x.sol.map(s => `<li>${esc(s)}</li>`).join('')}</ol></div>` : ''}
          ${x.explanation ? `<p class="cbt-wrong-note"><b>📘 해설</b>${esc(x.explanation)}</p>` : ''}
        </details>` : ''}
        <details class="cbt-wrong-detail"><summary>보기 전체 보기 (${x.choices.length}개)</summary><ol class="cbt-wrong-choices">${choicesHtml}</ol></details>
        <div class="cbt-wrong-actions">
          <a class="btn btn-ghost btn-sm" href="cbt.html?mode=wrong&subject=${esc(x.subject)}">이 과목 오답 다시 풀기 →</a>
          <button type="button" class="btn btn-danger-ghost btn-sm" data-wact="remove">제거</button>
        </div>
      </article>`;
    }).join('');
  }
  function onCbtWrongClick(e) {
    const flt = e.target.closest('[data-wfilter]');
    if (flt) {
      cbtWrongFilter = flt.getAttribute('data-wfilter') || 'all';
      renderCbtWrong();
      return;
    }
    const btn = e.target.closest('[data-wact="remove"]');
    if (!btn) return;
    const card = btn.closest('.cbt-wrong-item');
    if (!card) return;
    const key = card.getAttribute('data-wkey');
    const store = readCbtWrong();
    const idx = store.items.findIndex(x => (x.key || (x.subject + ':' + x.id)) === key);
    if (idx < 0) return;
    if (!window.confirm(`오답정리에서 이 문항을 제거할까요?\n\n${cbtShort(store.items[idx].stem, 60)}`)) return;
    store.items.splice(idx, 1);
    writeCbtWrong(store);
    renderCbtWrong();
    toast('오답정리에서 제거했어요 ✅');
  }
  function clearCbtWrong() {
    const store = readCbtWrong();
    if (!store.items.length) { toast('오답정리가 이미 비어 있어요'); return; }
    if (!window.confirm(`온라인 CBT 오답정리 ${store.items.length}문항을 모두 지울까요?\n지운 기록은 되돌릴 수 없어요.`)) return;
    writeCbtWrong({ v: 1, items: [], updatedAt: Date.now() });
    cbtWrongFilter = 'all';
    renderCbtWrong();
    toast('온라인 CBT 오답정리를 비웠어요');
  }
  function goCbtWrongSection() {
    activateTab('notes');
    setTimeout(() => {
      const el = $('#cbtWrongSection');
      if (el) { el.scrollIntoView({ behavior: 'smooth', block: 'start' }); flashEl(el); }
    }, 80);
  }

  /* ============================================================
     🎯 2027 출제 확률 예측 보드 — 로직
     ============================================================ */
  function defaultPredict() {
    return { v: 1, points: PRED_START_POINTS, positions: [], made: 0, cheer: {} };
  }
  function normalizePredict(raw) {
    const d = defaultPredict();
    const p = Object.assign(d, raw && typeof raw === 'object' ? raw : {});
    if (typeof p.points !== 'number' || !isFinite(p.points) || p.points < 0) p.points = PRED_START_POINTS;
    p.points = Math.floor(p.points);
    if (!Array.isArray(p.positions)) p.positions = [];
    const seen = {};
    p.positions = p.positions.filter(x => {
      if (!x || typeof x.id !== 'string' || seen[x.id]) return false;
      if (x.side !== 'yes' && x.side !== 'no') return false;
      if (typeof x.amount !== 'number' || !(x.amount > 0) || !PRED_STAKES.includes(x.amount)) return false;
      if (!PREDICTIONS.some(q => q.id === x.id)) return false;
      seen[x.id] = true;
      return true;
    }).map(x => ({ id: x.id, side: x.side, amount: x.amount, at: Number(x.at) || 0 }));
    if (typeof p.made !== 'number' || !isFinite(p.made) || p.made < 0) p.made = p.positions.length;
    p.made = Math.floor(p.made);
    if (!p.cheer || typeof p.cheer !== 'object') p.cheer = {};
    p.v = 1;
    return p;
  }
  function fmtP(n) {
    return `${Math.max(0, Math.floor(Number(n) || 0)).toLocaleString('ko-KR')} P`;
  }
  function predTierIndex(made) {
    let idx = 0;
    PRED_TIERS.forEach((t, i) => { if (made >= t.min) idx = i; });
    return idx;
  }
  function predTier(made) { return PRED_TIERS[predTierIndex(made)]; }
  function predPositionsFor(id) { return state.predict.positions.filter(p => p.id === id); }
  function predProb(q) {
    let y = 0;
    let n = 0;
    predPositionsFor(q.id).forEach(p => { if (p.side === 'yes') y += p.amount; else n += p.amount; });
    const p = (q.base * PRED_DEPTH + y * 100) / (PRED_DEPTH + y + n);
    return clamp(Math.round(p), 1, 99);
  }

  let predFilter = 'all';
  let predPending = null;

  function renderPredFilters() {
    const wrapEl = $('#predFilters');
    if (!wrapEl) return;
    const mine = state.predict.positions.length;
    wrapEl.innerHTML = PRED_CATS.map(c => {
      const on = predFilter === c.id;
      const label = c.id === 'mine' && mine ? `⭐ 내 예측 ${mine}` : c.label;
      return `<button type="button" class="pred-chip${on ? ' is-active' : ''}" data-pcat="${c.id}" aria-pressed="${on}">${esc(label)}</button>`;
    }).join('');
  }

  function renderPredCard(q) {
    const yes = predProb(q);
    const no = 100 - yes;
    const pos = predPositionsFor(q.id)[0];
    const catLabel = PRED_CAT_LABEL[q.cat] || q.cat;
    const shifted = yes !== q.base;
    let html = `<article class="pred-card" data-id="${esc(q.id)}" data-cat="${esc(q.cat)}">
      <div class="pred-top">
        <span class="pred-tag pred-tag-${esc(q.cat)}">${esc(catLabel)}</span>
        <span class="pred-pill">초기 참고 확률</span>
        ${pos ? `<span class="pred-myflag">내 예측 · ${pos.side === 'yes' ? '✅ YES' : '❌ NO'} · ${fmtP(pos.amount)}</span>` : ''}
      </div>
      <h3 class="pred-q">${esc(q.title)}</h3>
      <p class="pred-desc">${esc(q.detail)}</p>
      <div class="pred-gauge">
        <div class="pred-bar" role="img" aria-label="YES ${yes}% 대 NO ${no}%"><span class="pred-yes-fill" style="width:${yes}%"></span><span class="pred-no-fill" style="width:${no}%"></span></div>
        <div class="pred-pcts"><span class="pred-yes-pct">YES <b>${yes}%</b></span><span class="pred-no-pct">NO <b>${no}%</b></span></div>
        <p class="pred-base">초기 참고 ${q.base}%${shifted ? ` → 내 예측 반영 ${yes}%` : ''}</p>
      </div>`;
    if (pos) {
      html += `
      <div class="pred-pos">
        <span>내 예측 <strong>${pos.side === 'yes' ? '✅ YES' : '❌ NO'} · ${fmtP(pos.amount)}</strong></span>
        <button type="button" class="pred-cancel" data-pact="cancel">취소 · ${fmtP(pos.amount)} 환급</button>
      </div>
      <div class="pred-rationale">
        <h4>📘 출제 근거 · 복습 체크포인트</h4>
        <p class="pred-why">${esc(q.rationale)}</p>
        <p class="pred-law"><strong>핵심 조문 1줄</strong>${esc(q.keyLaw)}</p>
        <ul class="pred-checks">${q.checks.map(c => `<li>${esc(c)}</li>`).join('')}</ul>
        <button type="button" class="btn btn-ghost btn-sm pred-review-btn" data-pact="review">이 주제 핵심 체크 →</button>
      </div>`;
    } else {
      html += `
      <div class="pred-actions">
        <button type="button" class="pred-vote pred-vote-yes" data-pact="vote" data-side="yes">✅ YES · ${yes}%</button>
        <button type="button" class="pred-vote pred-vote-no" data-pact="vote" data-side="no">❌ NO · ${no}%</button>
      </div>
      <p class="pred-lock">🔒 예측에 참여하면 출제 근거와 복습 체크포인트가 열려요</p>`;
    }
    html += `</article>`;
    return html;
  }

  function renderPredict() {
    const pr = state.predict;
    const pts = $('#predPoints');
    if (pts) pts.textContent = fmtP(pr.points);
    const t = predTier(pr.made);
    const tier = $('#predTier');
    if (tier) tier.textContent = `${t.ico} ${t.name}`;
    const next = $('#predTierNext');
    if (next) {
      const nx = PRED_TIERS[predTierIndex(pr.made) + 1];
      if (!nx) next.textContent = '최고 배지 달성! 2027 시험 당일까지 감각 유지 🏆';
      else next.textContent = `${Math.max(0, nx.min - pr.made)}건 더 예측하면 ‘${nx.name}’ ${nx.ico}`;
    }
    const cheer = $('#predCheer');
    if (cheer) {
      const done = !!pr.cheer[todayKey()];
      cheer.disabled = done;
      cheer.textContent = done ? '✅ 오늘 응원 완료 (+50 P)' : '🎁 오늘의 응원 체크 +50 P';
    }
    renderPredFilters();
    const list = $('#predList');
    if (!list) return;
    const mine = pr.positions.length;
    const shown = PREDICTIONS.filter(q => {
      if (predFilter === 'mine') return !!predPositionsFor(q.id).length;
      if (predFilter === 'all') return true;
      return q.cat === predFilter;
    });
    const cnt = $('#predCount');
    if (cnt) cnt.textContent = `예측 ${shown.length} / 전체 ${PREDICTIONS.length} · 내 예측 ${mine}건 · 참여 누적 ${pr.made}건`;
    if (!shown.length) {
      list.innerHTML = predFilter === 'mine'
        ? '<div class="empty-card"><strong>아직 내 예측이 없어요</strong>마음이 가는 카드에서 YES 또는 NO를 골라 첫 예측을 남겨보세요. 1,000 P가 준비돼 있어요.</div>'
        : '<div class="empty-card"><strong>이 과목의 예측이 없어요</strong>다른 과목 필터를 골라 보세요.</div>';
      return;
    }
    list.innerHTML = shown.map(renderPredCard).join('');
  }

  function predCheer() {
    const k = todayKey();
    if (state.predict.cheer[k]) { toast('오늘 응원 체크는 이미 받았어요 — 내일 또 받아요 🎁'); return; }
    state.predict.cheer[k] = true;
    state.predict.points += PRED_CHEER_POINTS;
    save();
    renderPredict();
    toast(`오늘의 응원 체크 완료! +${PRED_CHEER_POINTS} P 받았어요 🎁`);
  }

  function refreshPredModal() {
    if (!predPending) return;
    const bal = state.predict.points;
    const balEl = $('#predModalBal');
    if (balEl) balEl.textContent = fmtP(bal);
    if (predPending.amount == null) {
      const pref = [50, 25, 10, 100].find(a => a <= bal);
      predPending.amount = pref != null ? pref : null;
    }
    const stakeWrap = $('#predStakes');
    if (stakeWrap) {
      $$('.pred-stake', stakeWrap).forEach(b => {
        const amt = Number(b.dataset.amount);
        const can = amt <= bal;
        b.disabled = !can;
        const on = predPending.amount === amt && can;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-checked', String(on));
      });
    }
    const confirm = $('#predConfirm');
    if (confirm) confirm.disabled = !(predPending.amount && predPending.amount <= bal);
    const note = $('#predModalNote');
    if (note) {
      note.textContent = bal < 10
        ? '포인트가 부족해요. ‘오늘의 응원 체크’로 +50 P를 받거나 내 예측을 취소해 환급받아요.'
        : '확정하면 포인트가 차감되고 출제 근거·복습 체크포인트가 열려요. 결과 확정 전까지 미정산이며, 언제든 취소·환급할 수 있어요.';
    }
  }

  function openPredModal(qid, side) {
    const q = PREDICTIONS.find(x => x.id === qid);
    if (!q) return;
    if (predPositionsFor(qid).length) { toast('이미 참여한 예측이에요. 먼저 취소하면 다시 고를 수 있어요'); return; }
    const modal = $('#predModal');
    if (!modal) return;
    predPending = { id: qid, side, amount: null };
    const sideEl = $('#predModalSide');
    if (sideEl) {
      sideEl.textContent = side === 'yes' ? '✅ YES 예측' : '❌ NO 예측';
      sideEl.className = 'pred-modal-side ' + (side === 'yes' ? 'is-yes' : 'is-no');
    }
    const title = $('#predModalTitle');
    if (title) title.textContent = q.title;
    refreshPredModal();
    modal.hidden = false;
    document.body.classList.add('pred-modal-open');
    const first = modal.querySelector('.pred-stake:not(:disabled)');
    if (first) first.focus();
  }

  function closePredModal() {
    const modal = $('#predModal');
    if (modal) modal.hidden = true;
    document.body.classList.remove('pred-modal-open');
    predPending = null;
  }

  function confirmPrediction() {
    if (!predPending) return;
    const q = PREDICTIONS.find(x => x.id === predPending.id);
    const amt = predPending.amount;
    if (!q) { closePredModal(); return; }
    if (!amt) { toast('걸 가상 포인트를 골라 주세요'); return; }
    if (predPositionsFor(q.id).length) { closePredModal(); toast('이미 참여한 예측이에요'); return; }
    if (amt > state.predict.points) { toast('포인트가 부족해요'); refreshPredModal(); return; }
    const side = predPending.side;
    const beforeTier = predTierIndex(state.predict.made);
    state.predict.points -= amt;
    state.predict.positions.push({ id: q.id, side, amount: amt, at: Date.now() });
    state.predict.made += 1;
    save();
    closePredModal();
    renderPredict();
    const afterTier = predTierIndex(state.predict.made);
    let msg = `${side === 'yes' ? '✅ YES' : '❌ NO'} · ${fmtP(amt)} 예측 완료! 출제 근거가 열렸어요`;
    if (afterTier > beforeTier) msg += ` · 배지 획득 ${PRED_TIERS[afterTier].ico} ${PRED_TIERS[afterTier].name}`;
    toast(msg, 3400);
  }

  function cancelPrediction(qid) {
    const idx = state.predict.positions.findIndex(p => p.id === qid);
    if (idx < 0) return;
    const pos = state.predict.positions[idx];
    state.predict.positions.splice(idx, 1);
    state.predict.points += pos.amount;
    save();
    renderPredict();
    toast(`예측을 취소했어요 · ${fmtP(pos.amount)} 환급 완료`);
  }

  function flashEl(el) {
    if (!el) return;
    el.classList.remove('is-flash');
    void el.offsetWidth;
    el.classList.add('is-flash');
    setTimeout(() => el.classList.remove('is-flash'), 2400);
  }

  function goPredReview(qid) {
    const q = PREDICTIONS.find(x => x.id === qid);
    if (!q || !q.review) return;
    const rv = q.review;
    if (rv.assembly) {
      if (state.track !== 'assembly' && state.track !== 'all') { state.track = 'all'; save(); renderTrack(); renderSubjects(); }
      openView('schedule');
      setTimeout(() => { const el = $('#assemblyCard'); if (el) { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); flashEl(el); } }, 80);
      toast('📍 국회 8급 고유 주의사항으로 이동했어요');
      return;
    }
    if (!visibleSubjects().some(s => s.id === rv.subject)) {
      state.track = 'all';
      save();
      renderTrack();
      renderSubjects();
    }
    activateTab('subjects');
    setTimeout(() => {
      const row = document.querySelector(`.unit-row[data-subject="${rv.subject}"][data-unit="${rv.unit}"]`);
      if (row) { row.scrollIntoView({ behavior: 'smooth', block: 'center' }); flashEl(row); }
    }, 80);
    toast(`📍 ${rv.label || '해당 단원'}로 이동했어요`);
  }

  /* ---------- 백업 · 복원 · 초기화 ---------- */
  function exportData() {
    const payload = { app: 'gosi7', version: 1, exportedAt: new Date().toISOString(), state, cbtWrong: readCbtWrong() };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const fname = `gosi7-backup-${todayKey().replace(/-/g, '')}.json`;
    a.href = url;
    a.download = fname;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    const bn = $('#backupNote');
    if (bn) bn.textContent = `백업 파일을 내려받았어요 (${fname}) — 새 기기에서 ‘JSON 불러오기’로 복원하세요.`;
    toast('JSON 백업 파일을 내려받았어요');
  }
  function onImportFile(e) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const incoming = parsed && parsed.state ? parsed.state : parsed;
        if (!incoming || typeof incoming !== 'object' || !incoming.units || !Array.isArray(incoming.notes)) throw new Error('bad');
        const d = defaultState();
        const merged = Object.assign(d, incoming);
        merged.cert = Object.assign(d.cert, incoming.cert || {});
        merged.timer = Object.assign(d.timer, incoming.timer || {});
        merged.notes = Array.isArray(incoming.notes) ? incoming.notes : [];
        merged.units = incoming.units && typeof incoming.units === 'object' ? incoming.units : {};
        merged.study = incoming.study && typeof incoming.study === 'object' ? incoming.study : {};
        merged.sessions = incoming.sessions && typeof incoming.sessions === 'object' ? incoming.sessions : {};
        merged.care = incoming.care && typeof incoming.care === 'object' ? incoming.care : {};
        merged.careCelebrated = incoming.careCelebrated && typeof incoming.careCelebrated === 'object' ? incoming.careCelebrated : {};
        merged.predict = normalizePredict(incoming.predict);
        if (!TIMER_DUR[merged.timer.mode]) merged.timer.mode = 'focus';
        if (typeof merged.timer.remaining !== 'number' || !isFinite(merged.timer.remaining)) merged.timer.remaining = TIMER_DUR[merged.timer.mode];
        if (!['all', 'national', 'local', 'assembly'].includes(merged.track)) merged.track = 'all';
        if (!['econ', 'local', 'region'].includes(merged.elective)) merged.elective = 'local';
        if (merged.theme !== 'dark') merged.theme = 'light';
        if (!window.confirm(`지금 기록을 백업 파일 내용으로 덮어쓸까요?\n(오답노트 ${merged.notes.length}개 · 공부 기록 ${Object.keys(merged.study).length}일)`)) {
          e.target.value = '';
          return;
        }
        stopTimerLoop();
        merged.timer.running = false;
        merged.timer.endsAt = null;
        merged.timer.lastTick = null;
        state = merged;
        if (parsed && parsed.cbtWrong && Array.isArray(parsed.cbtWrong.items)) {
          writeCbtWrong({ v: 1, items: parsed.cbtWrong.items.filter(x => x && x.id && x.subject && Array.isArray(x.choices)).slice(0, 2000), updatedAt: Date.now() });
        }
        save();
        applyTheme();
        initTimer();
        renderAll();
        toast('백업을 불러왔어요');
      } catch (err) {
        toast('백업 파일을 읽지 못했어요. 이 앱에서 내보낸 JSON인지 확인해 주세요');
      }
      e.target.value = '';
    };
    reader.readAsText(file);
  }
  function resetAll() {
    if (!window.confirm('이 기기에 저장된 모든 기록(공부 시간, 체크, 오답노트, CBT 오답정리, 자격 입력)을 지울까요?\n지운 기록은 되돌릴 수 없어요.')) return;
    stopTimerLoop();
    try { localStorage.removeItem(STORAGE_KEY); } catch (e) { /* 무시 */ }
    try { localStorage.removeItem(CBT_WRONG_KEY); } catch (e) { /* 무시 */ }
    cbtWrongFilter = 'all';
    state = defaultState();
    save();
    applyTheme();
    initTimer();
    renderAll();
    toast('모든 기록을 지웠어요. 처음부터 다시 시작해요');
  }

  /* =====================================================================
     ⑬ 🏠 첫 화면 초단순 뷰 전환 (2026-12-26 · kofia 표준 · sonhae 쌍둥이)
        · 홈(#homeView): 4과목 2×2 버튼 + 3대 강점 큰 카드 + 소형 배너 타일 8종(2×4)
        · 상세(#detailView · 상단 ← 홈으로): dv-book · dv-mock · dv-paid · dv-psat
          · dv-predict · dv-schedule · dv-notice · dv-today · dv-subjects · dv-notes · dv-info
        · 기존 딥링크(#subjects · #predict · #notes · #info · #bookSec · #cbtBanner
          · #studyDownloads · #officialPast · #copyNotice · #cbtWrongSection 등) 호환
     ===================================================================== */
  const VIEW_META = {
    book:     { anchor: '#bookSec',        title: '📘 합격기본서 · 요약집 — 상권 179쪽 · 하권 175쪽' },
    mock:     { anchor: '#mockSec',        title: '📝 합격 실전모의고사 — CBT 5,085문항 · 오답정리' },
    paid:     { anchor: '#paidSec',        title: '💎 구독서비스 — 현재 100% 무료 공개' },
    psat:     { anchor: '#psatSec',        title: '⏱️ 2027 PSAT 체험 — 25문항 · 60분' },
    predict:  { anchor: '#panel-predict',  title: '🎯 2027 출제 확률 예측 보드' },
    schedule: { anchor: '#ddayGrid',       title: '📅 시험 안내 · D-DAY — 7급 · 국회 8급 일정' },
    notice:   { anchor: '#copyNotice',     title: '⚖️ 독립 제작 고지 — 공개 기출 출처' },
    today:    { anchor: '#timerCard',      title: '⏱️ 오늘의 타이머 · 고시원 케어' },
    subjects: { anchor: '#subjectList',    title: '📚 과목 · 단원 체크' },
    notes:    { anchor: '#cbtWrongSection', title: '📝 오답노트 — 과목별 오답정리' },
    info:     { anchor: '#officialPast',   title: '🔗 무료 자료 · 일정 · 백업' }
  };
  const ANCHOR_VIEW = {
    home: null,
    book: 'book', booksec: 'book', studybanner: 'book', studydownloads: 'book', studydl: 'book',
    mock: 'mock', mocksec: 'mock', cbtbanner: 'mock', cbt: 'mock',
    paid: 'paid', paidsec: 'paid', paidplans: 'paid',
    psat: 'psat', psatsec: 'psat', psattitle: 'psat',
    predict: 'predict', panelpredict: 'predict', predlist: 'predict', predictboard: 'predict',
    schedule: 'schedule', ddaygrid: 'schedule', ddaytitle: 'schedule', timeline: 'schedule', assemblycard: 'schedule', certtitle: 'schedule',
    notice: 'notice', copynotice: 'notice',
    today: 'today', timercard: 'today', caretitle: 'today',
    subjects: 'subjects', subjectlist: 'subjects', summarytitle: 'subjects', trackseg: 'subjects',
    notes: 'notes', cbtwrongsection: 'notes', notelist: 'notes',
    info: 'info', officialpast: 'info', linkstitle: 'info', datatitle: 'info'
  };
  const SUBJ_KEYS = ['adminlaw', 'econ', 'adminsci', 'const'];
  const SUBJ_KEY = 'gosi7.subject.v1';
  const SUBJ_INFO = {
    adminlaw: { name: '행정법', icon: '⚖️', count: '1,506', cbt: 'cbt.html?subject=adminlaw', wrong: 'cbt.html?subject=adminlaw&mode=wrong' },
    econ:     { name: '경제학', icon: '💹', count: '720',   cbt: 'cbt.html?subject=econ',     wrong: 'cbt.html?subject=econ&mode=wrong' },
    adminsci: { name: '행정학', icon: '📊', count: '1,527', cbt: 'cbt.html?subject=adminsci', wrong: 'cbt.html?subject=adminsci&mode=wrong' },
    const:    { name: '헌법',   icon: '📜', count: '1,082', cbt: 'cbt.html?subject=const',    wrong: 'cbt.html?subject=const&mode=wrong' }
  };
  let currentView = null;    /* null = 홈 | book · mock · paid · psat · predict · schedule · notice · today · subjects · notes · info */
  let subjectMode = null;    /* null | 'adminlaw' | 'econ' | 'adminsci' | 'const' — 과목 집중 선택(강조 필터 · CBT 직링크) */

  function setViewHash(hash) {
    try { history.replaceState(null, '', location.pathname + location.search + (hash || '')); } catch (e) { /* 무시 */ }
  }
  function pushViewHash(hash) {
    try { history.pushState({ sv: hash || '' }, '', location.pathname + location.search + (hash || '')); }
    catch (e) { try { if (hash) location.hash = hash; } catch (e2) { /* 무시 */ } }
  }
  function scrollTopNow() { try { window.scrollTo(0, 0); } catch (e) { /* 무시 */ } }

  function openView(name, opts) {
    opts = opts || {};
    const meta = VIEW_META[name];
    const home = $('#homeView'), det = $('#detailView');
    if (!meta || !home || !det) return;
    currentView = name;
    home.hidden = true;
    det.hidden = false;
    $$('#detailView .dv').forEach(d => { d.hidden = d.getAttribute('data-dv') !== name; });
    const dt = $('#dvTitle');
    if (dt) dt.textContent = opts.title || meta.title;
    const hash = opts.hash || meta.anchor;
    if (opts.push) pushViewHash(hash); else setViewHash(hash);
    scrollTopNow();
    const back = $('#dvBack');
    if (back) { try { back.focus({ preventScroll: true }); } catch (e) { /* 무시 */ } }
    if (name === 'predict') renderPredict();
    if (name === 'notes') { renderNotes(); renderCbtWrong(); }
    if (name === 'today') { renderStats(); renderTimer(); renderCare(); }
  }

  function goHome(opts) {
    opts = opts || {};
    const home = $('#homeView'), det = $('#detailView');
    if (!home || !det) return;
    currentView = null;
    det.hidden = true;
    home.hidden = false;
    if (!opts.noHash) {
      try { history.pushState({ sv: '' }, '', location.pathname + location.search); } catch (e) { /* 무시 */ }
    }
    scrollTopNow();
  }

  function anchorKey(id) { return String(id || '').toLowerCase().replace(/[^a-z0-9]/g, ''); }
  function routeAnchor(id) {
    const key = anchorKey(id);
    if (!Object.prototype.hasOwnProperty.call(ANCHOR_VIEW, key)) return false;
    const v = ANCHOR_VIEW[key];
    if (v) openView(v, { push: true }); else goHome();
    return true;
  }

  /* 해시 → 화면 (로드·hashchange·popstate 공용 · 히스토리 추가 없음) */
  function routeFromHash() {
    const h = location.hash || '';
    const id = anchorKey(h.replace(/^#/, ''));
    if (id && Object.prototype.hasOwnProperty.call(ANCHOR_VIEW, id)) {
      const v = ANCHOR_VIEW[id];
      if (v) openView(v);
      else if (currentView) goHome({ noHash: true });
      return;
    }
    if (currentView) goHome({ noHash: true });
  }

  /* 🎯 4과목 집중 선택 — 누르면 그 과목만 강조 · CBT 직링크 (다시 누르면 해제 · localStorage) */
  function readSubjectSaved() {
    try {
      const o = JSON.parse(localStorage.getItem(SUBJ_KEY) || 'null');
      return (o && SUBJ_KEYS.indexOf(o.subject) >= 0) ? o.subject : null;
    } catch (e) { return null; }
  }
  function saveSubjectMode() {
    try { localStorage.setItem(SUBJ_KEY, JSON.stringify({ subject: subjectMode || '', updated: new Date().toISOString() })); } catch (e) { /* 무시 */ }
  }
  function applySubjectUI() {
    SUBJ_KEYS.forEach(k => {
      const b = $('#subjBtn-' + k);
      if (!b) return;
      const on = subjectMode === k;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    if (subjectMode) document.body.setAttribute('data-subject', subjectMode);
    else document.body.removeAttribute('data-subject');
    const info = subjectMode ? SUBJ_INFO[subjectMode] : null;
    const note = $('#subjModeNote');
    if (note) {
      if (info) {
        note.innerHTML = `<b>${info.icon} ${info.name} 선택됨</b> — ${info.name}만 강조 · 다시 누르면 해제<a href="${info.cbt}">${info.icon} ${info.name} CBT ${info.count}제 바로 응시 →</a>`;
        note.hidden = false;
      } else { note.textContent = ''; note.hidden = true; }
    }
    const tc = $('#tileCbt'), tw = $('#tileWrong'), tcs = $('#tileCbtSub'), tws = $('#tileWrongSub');
    if (tc) { tc.setAttribute('href', info ? info.cbt : 'cbt.html'); tc.classList.toggle('is-subj', !!info); }
    if (tcs) tcs.textContent = info ? `${info.name} ${info.count}제 응시` : '기출 4,835 · 모의 250';
    if (tw) { tw.setAttribute('href', info ? info.wrong : 'cbt.html?mode=wrong'); tw.classList.toggle('is-subj', !!info); }
    if (tws) tws.textContent = info ? `${info.name} 오답만 다시 풀기` : '틀린 문제 자동 누적';
  }
  function setSubjectMode(key) {
    subjectMode = (key && SUBJ_INFO[key]) ? key : null;
    saveSubjectMode();
    applySubjectUI();
  }

  /* ---------- 💳 입금 계좌번호 1탭 복사 (상단 고정 계좌 바 · 구독서비스 상세 공용) ---------- */
  function fallbackCopy(text, done) {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-1000px';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      done(!!ok);
    } catch (e) { done(false); }
  }
  function copySupAcct(ev) {
    const btn = ev && ev.currentTarget ? ev.currentTarget : null;
    const shown = btn ? (btn.getAttribute('data-sup-copy') || '') : '';
    const acct = shown.replace(/[^0-9]/g, '');
    if (!acct) return;
    const origLabel = btn ? btn.textContent : '📋 복사';
    const done = ok => {
      if (ok && btn) {
        btn.textContent = '✅ 복사 완료!';
        setTimeout(() => { btn.textContent = origLabel; }, 2200);
      }
      toast(ok ? `💳 계좌번호 복사 완료! (신한은행 ${shown} · 예금주 유옥)` : '⚠️ 복사가 막혔습니다 — 계좌번호를 길게 눌러 복사하세요', 3200);
    };
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        navigator.clipboard.writeText(acct).then(() => done(true), () => fallbackCopy(acct, done));
        return;
      }
    } catch (e) { /* 무시 */ }
    fallbackCopy(acct, done);
  }

  function initHomeViews() {
    const back = $('#dvBack');
    if (back) back.addEventListener('click', () => goHome());
    const brand = $('#brandHome');
    if (brand) brand.addEventListener('click', e => { e.preventDefault(); if (currentView) goHome(); else scrollTopNow(); });

    /* 🎯 4과목 2×2 버튼 */
    SUBJ_KEYS.forEach(k => {
      const b = $('#subjBtn-' + k);
      if (!b) return;
      b.addEventListener('click', () => {
        const info = SUBJ_INFO[k];
        if (subjectMode === k) { setSubjectMode(null); toast(`↩️ ${info.name} 선택 해제 — 전체 과목 보기`, 2200); }
        else { setSubjectMode(k); toast(`${info.icon} ${info.name} 선택 — ${info.name}만 강조 · CBT ${info.count}제 바로가기`, 2400); }
      });
    });

    /* 🔥 3대 강점 주력 카드 */
    const bBook = $('#strBtnBook'), bMock = $('#strBtnMock'), bPaid = $('#strBtnPaid');
    if (bBook) bBook.addEventListener('click', () => openView('book', { push: true }));
    if (bMock) bMock.addEventListener('click', () => openView('mock', { push: true }));
    if (bPaid) bPaid.addEventListener('click', () => openView('paid', { push: true }));

    /* 🧩 소형 배너 타일 — 상세 화면 전환 (직링크 타일 cbt·book1·book2·wrong 은 HTML 기본 이동) */
    $$('#homeTiles .tile[data-view]').forEach(t => {
      const k = t.getAttribute('data-tile');
      t.addEventListener('click', () => { if (VIEW_META[k]) openView(k, { push: true }); });
    });

    /* 상세 안의 버튼형 바로가기 ([data-open-view]) · 푸터 링크 */
    $$('#detailView [data-open-view], .foot-link[data-open-view]').forEach(b => {
      b.addEventListener('click', e => {
        const v = b.getAttribute('data-open-view');
        if (!VIEW_META[v]) return;
        e.preventDefault();
        openView(v, { push: true });
      });
    });

    /* 내부 앵커 클릭 → 상세 화면 전환 (href="#bookSec" · "#officialPast" 등) */
    document.addEventListener('click', e => {
      const a = e.target && e.target.closest ? e.target.closest('a[href^="#"]') : null;
      if (!a) return;
      if (a.hasAttribute('data-open-view')) return;
      const href = a.getAttribute('href') || '';
      const id = href.replace(/^#/, '');
      if (!id) return;
      if (Object.prototype.hasOwnProperty.call(ANCHOR_VIEW, anchorKey(id))) {
        e.preventDefault();
        routeAnchor(id);
      }
    });

    /* 상단 고정 도크(계좌 바 + 브랜드 바) 실제 높이 → CSS 변수 */
    const syncDockH = () => {
      const tb = document.querySelector('.topbar');
      if (tb) document.documentElement.style.setProperty('--topdock-h', Math.round(tb.getBoundingClientRect().height) + 'px');
    };
    syncDockH();
    window.addEventListener('resize', syncDockH);
    window.addEventListener('load', syncDockH);

    window.addEventListener('hashchange', routeFromHash);
    window.addEventListener('popstate', routeFromHash);

    const sv = readSubjectSaved();
    if (sv) { subjectMode = sv; applySubjectUI(); }

    routeFromHash();
  }

  /* ---------- 탭 (기존 호출 호환 — 새 뷰 라우터로 연결) ---------- */
  function activateTab(name, opts = {}) {
    if (!name || name === 'home') { if (currentView) goHome(); return; }
    if (VIEW_META[name]) openView(name, { push: false });
  }

  /* ---------- 날짜 넘어감 ---------- */
  let lastDayKey = '';
  function handleDayRollover() {
    const k = todayKey();
    if (k === lastDayKey) return;
    lastDayKey = k;
    renderHero();
    renderDdays();
    renderStats();
    renderTimer();
    renderCare();
    renderPredict();
  }

  function renderAll() {
    renderHero();
    renderDdays();
    renderStats();
    renderTimer();
    renderCare();
    renderCert();
    renderTrack();
    renderSubjects();
    renderNotes();
    renderPredict();
    renderCbtWrong();
  }

  /* ---------- 이벤트 ---------- */
  function bindEvents() {
    const tabs = $$('.tab[role="tab"]');
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => activateTab(t.dataset.tab));
      t.addEventListener('keydown', e => {
        if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(e.key)) return;
        e.preventDefault();
        let next = i;
        if (e.key === 'ArrowRight') next = (i + 1) % tabs.length;
        if (e.key === 'ArrowLeft') next = (i - 1 + tabs.length) % tabs.length;
        if (e.key === 'Home') next = 0;
        if (e.key === 'End') next = tabs.length - 1;
        activateTab(tabs[next].dataset.tab, { focus: true });
      });
    });

    const pastBtn = $('#studyBannerPast');
    if (pastBtn) pastBtn.addEventListener('click', () => {
      activateTab('info', { noScroll: true });
      setTimeout(() => {
        const el = $('#officialPast');
        if (el) { el.scrollIntoView({ behavior: 'smooth', block: 'start' }); flashEl(el); }
      }, 80);
      toast('📥 공식 기출문제 다운로드로 이동했어요');
    });

    const tt = $('#themeToggle'); if (tt) tt.addEventListener('click', toggleTheme);

    const ts = $('#timerStart'); if (ts) ts.addEventListener('click', startOrPauseTimer);
    const tr = $('#timerReset'); if (tr) tr.addEventListener('click', resetTimer);
    $$('.seg-btn[data-mode]').forEach(b => b.addEventListener('click', () => setTimerMode(b.dataset.mode)));

    const cl = $('#careList'); if (cl) cl.addEventListener('change', onCareChange);

    const seg = $('#trackSeg');
    if (seg) seg.addEventListener('click', e => {
      const b = e.target.closest('.seg-btn[data-track]');
      if (!b || state.track === b.dataset.track) return;
      state.track = b.dataset.track;
      save();
      renderTrack();
      renderSubjects();
    });
    const elg = $('#electiveSeg');
    if (elg) elg.addEventListener('click', e => {
      const b = e.target.closest('.seg-btn[data-elective]');
      if (!b || state.elective === b.dataset.elective) return;
      state.elective = b.dataset.elective;
      save();
      renderTrack();
      renderSubjects();
    });

    ['engScore', 'engValid', 'hisGrade', 'hisValid'].forEach(id => {
      const inp = $('#' + id);
      if (!inp) return;
      inp.addEventListener(inp.tagName === 'SELECT' ? 'change' : 'input', () => {
        state.cert[id] = inp.value;
        save();
        renderCert();
      });
    });
    ['engPrereg', 'hisPrereg'].forEach(id => {
      const inp = $('#' + id);
      if (!inp) return;
      inp.addEventListener('change', () => {
        state.cert[id] = inp.checked;
        save();
        renderCert();
      });
    });

    const sl = $('#subjectList'); if (sl) sl.addEventListener('click', onSubjectClick);

    const form = $('#noteForm'); if (form) form.addEventListener('submit', onNoteSubmit);
    const nf = $('#noteFilter'); if (nf) nf.addEventListener('change', renderNotes);
    const ns = $('#noteSearch'); if (ns) ns.addEventListener('input', renderNotes);
    const nl = $('#noteList'); if (nl) nl.addEventListener('click', onNoteListClick);

    const pf = $('#predFilters');
    if (pf) pf.addEventListener('click', e => {
      const b = e.target.closest('.pred-chip');
      if (!b) return;
      predFilter = b.getAttribute('data-pcat') || 'all';
      renderPredict();
    });
    const pl = $('#predList');
    if (pl) pl.addEventListener('click', e => {
      const btn = e.target.closest('[data-pact]');
      if (!btn) return;
      const card = btn.closest('.pred-card');
      if (!card) return;
      const qid = card.getAttribute('data-id');
      const act = btn.getAttribute('data-pact');
      if (act === 'vote') openPredModal(qid, btn.getAttribute('data-side'));
      else if (act === 'cancel') cancelPrediction(qid);
      else if (act === 'review') goPredReview(qid);
    });
    const pch = $('#predCheer'); if (pch) pch.addEventListener('click', predCheer);
    const pmodal = $('#predModal');
    if (pmodal) {
      pmodal.addEventListener('click', e => {
        if (e.target.closest('[data-pred-close]')) { closePredModal(); return; }
        const st = e.target.closest('.pred-stake');
        if (st && !st.disabled && predPending) {
          predPending.amount = Number(st.dataset.amount);
          refreshPredModal();
        }
      });
      document.addEventListener('keydown', e => {
        if (e.key === 'Escape' && !pmodal.hidden) closePredModal();
      });
    }
    const pconf = $('#predConfirm'); if (pconf) pconf.addEventListener('click', confirmPrediction);

    const ex = $('#exportBtn'); if (ex) ex.addEventListener('click', exportData);
    const imp = $('#importFile'); if (imp) imp.addEventListener('change', onImportFile);
    const rb = $('#resetBtn'); if (rb) rb.addEventListener('click', resetAll);

    const cwt = $('#cbtWrongTile');
    if (cwt) cwt.addEventListener('click', goCbtWrongSection);
    const cwf = $('#cbtWrongFilters');
    if (cwf) cwf.addEventListener('click', onCbtWrongClick);
    const cwl = $('#cbtWrongList');
    if (cwl) cwl.addEventListener('click', onCbtWrongClick);
    const cwc = $('#cbtWrongClear');
    if (cwc) cwc.addEventListener('click', clearCbtWrong);
    $$('[data-sup-copy]').forEach(b => b.addEventListener('click', copySupAcct));
    window.addEventListener('storage', e => { if (e.key === CBT_WRONG_KEY) renderCbtWrong(); });
    window.addEventListener('pageshow', () => renderCbtWrong());

    document.addEventListener('visibilitychange', () => { if (!document.hidden) { handleDayRollover(); renderDdays(); renderCbtWrong(); } });
    window.addEventListener('pagehide', save);
    window.addEventListener('beforeunload', save);
  }

  /* =====================================================================
     🎧 음성 해설 바로 듣기 (공용 모듈 voice-explain.js · 완전 무료)
        — 과목별 오답정리(#cbtWrongList) + 내 오답노트(#noteList)
     ===================================================================== */
  function voiceTextForNoteCard(el) {
    var id = el.getAttribute('data-id');
    var arr = state.notes || [];
    var n = null;
    for (var i = 0; i < arr.length; i++) if (arr[i].id === id) { n = arr[i]; break; }
    if (!n) return null;
    var ex = '';
    if (n.reason) ex += '내가 틀린 이유. ' + n.reason + ' ';
    if (n.summary) ex += '핵심 정리. ' + n.summary;
    return { stem: n.unit || '오답노트', explain: ex };
  }
  function initVoiceExplain() {
    if (!window.VoiceExplain) return;
    window.VoiceExplain.mount({
      groups: [
        {
          key: 'cbt-wrong', container: '#cbtWrongList', item: '.cbt-wrong-item',
          barLabel: '▶ 오답 전체 연속 듣기', btnHost: '.cbt-wrong-item-head',
          text: { stem: '.cbt-wrong-stem', answer: '.cbt-wrong-ans', explain: '.cbt-wrong-note' }
        },
        {
          key: 'own-notes', container: '#noteList', item: '.note-card',
          barLabel: '▶ 오답노트 전체 연속 듣기', btnHost: '.note-head',
          scriptFor: voiceTextForNoteCard
        }
      ]
    });
  }

  function init() {
    loadState();
    buildSubjectOptions();
    applyTheme();
    bindEvents();
    initVoiceExplain();
    initTimer();
    renderAll();
    initHomeViews();
    lastDayKey = todayKey();
    setInterval(() => { handleDayRollover(); renderDdays(); }, 30000);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
