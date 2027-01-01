/* ============================================================
   gosi7/data/exam-stats.js — 회차별 모집인원·합격선·득점 구간별 인원수 분포
   출처: 인사혁신처 국가공무원 채용시스템 · 국회사무처 국회채용시스템 ·
         서울특별시/행정안전부 발표 · 법률저널(lec.co.kr) 인용 기사
   원칙: 공식 발표에서 확인한 숫자만 수록(지어낸 값 0건).
   ============================================================ */
window.GOSI7_EXAM_STATS = {
 "v": 1,
 "updatedAt": "2027-01-01",
 "buckets": {
  "g7": [
   "95↑",
   "90~95",
   "85~90",
   "80~85",
   "75~80",
   "70~75",
   "65~70",
   "60~65",
   "55~60",
   "50~55",
   "50↓"
  ],
  "asm8": [
   "90↑",
   "85~90",
   "80~85",
   "75~80",
   "70~75",
   "65~70",
   "60~65",
   "55~60",
   "50~55",
   "50↓"
  ],
  "asm8_2022": [
   "85~90",
   "80~85",
   "75~80",
   "70~75",
   "65~70",
   "60~65",
   "55~60",
   "50~55",
   "50↓"
  ]
 },
 "disclaimer": "모든 수치는 시행기관(인사혁신처·국회사무처·서울특별시·행정안전부)이 공개한 공식 통계와 이를 인용한 법률저널 기사에서 확인한 값만 수록했습니다. 과목별 개별 점수 분포는 시행기관이 공개하지 않아(공식 미공개) 시험 총점(평균) 구간별 분포만 보여 줍니다. 지어낸 수치는 0건입니다.",
 "exams": {
  "국가직 7급": {
   "name": "국가직 7급",
   "track": "행정(일반행정) 일반모집 · 전국",
   "scoreNote": "1차는 PSAT 3영역(언어논리·자료해석·상황판단) 평균, 2차는 전문 4과목(헌법·행정법·행정학·경제학) 평균을 100점 만점으로 표기합니다. 합격선은 가산점을 포함한 점수입니다.",
   "compareDefault": "r2",
   "years": {
    "2026": {
     "recruit": 179,
     "applied": 7699,
     "ratio": 43.0,
     "rounds": {
      "r1": {
       "name": "1차 PSAT",
       "applied": 4807,
       "pass": 1384,
       "cut": 88.0,
       "cutAlt": 85.33,
       "cutAltLabel": "지방인재",
       "bucketSet": "g7",
       "dist": {
        "counts": [
         177,
         629,
         911,
         815,
         519,
         528,
         339,
         207,
         93,
         51,
         18
        ],
        "total": 4807,
        "fail": 520,
        "failLabel": "과락(40↓)"
       },
       "basis": "1차 PSAT 3영역 평균(원점수) 기준 · 합격인원 1,384명(지방인재채용목표제 별도 합격선 85.33)"
      },
      "r2": {
       "name": "2차 전문과목",
       "target": 1418,
       "applied": 1213,
       "pass": 232,
       "cut": 72.0,
       "cutAlt": 70.0,
       "cutAltLabel": "지방인재",
       "bucketSet": "g7",
       "dist": {
        "counts": [
         0,
         1,
         13,
         46,
         102,
         105,
         99,
         118,
         82,
         67,
         42
        ],
        "total": 1213,
        "fail": 538,
        "failLabel": "과락(40↓)"
       },
       "basis": "2차 4과목 평균(100점) 기준 · 응시대상 1,418명 중 1,213명 응시, 232명 합격"
      }
     },
     "src": [
      {
       "label": "인사혁신처 국가공무원 채용시스템 — 2026년도 7급 공채 제1차시험 합격선 및 합격자 통계(2026-08-19, 통계 4857)",
       "url": "https://gongmuwon.gosi.kr/oprut/StrSrTestStatsLst.do?pstId=4857"
      },
      {
       "label": "인사혁신처 국가공무원 채용시스템 — 2026년도 7급 공채 제2차시험 합격선 및 합격자 통계(2026-10-28, 통계 4978)",
       "url": "https://gongmuwon.gosi.kr/oprut/StrSrTestStatsLst.do?pstId=4978"
      }
     ]
    },
    "2025": {
     "recruit": 153,
     "applied": 7725,
     "ratio": 50.5,
     "rounds": {
      "r1": {
       "name": "1차 PSAT",
       "applied": 4780,
       "pass": 1230,
       "cut": 92.0,
       "cutAlt": 89.33,
       "cutAltLabel": "지방인재",
       "bucketSet": "g7",
       "dist": {
        "counts": [
         394,
         946,
         936,
         673,
         378,
         409,
         245,
         149,
         69,
         34,
         13
        ],
        "total": 4780,
        "fail": 534,
        "failLabel": "과락(40↓)"
       },
       "basis": "1차 PSAT 3영역 평균(원점수) 기준 · 합격인원 1,230명(지방인재 89.33)"
      },
      "r2": {
       "name": "2차 전문과목",
       "applied": 1068,
       "pass": 181,
       "cut": 82.0,
       "cutAlt": 81.0,
       "cutAltLabel": "지방인재",
       "bucketSet": "g7",
       "dist": {
        "counts": [
         20,
         82,
         132,
         146,
         122,
         95,
         75,
         97,
         57,
         16,
         0
        ],
        "total": 1068,
        "fail": 226,
        "failLabel": "과락(40↓)"
       },
       "basis": "2차 4과목 평균(100점) 기준 · 1,068명 응시, 181명 합격"
      }
     },
     "src": [
      {
       "label": "인사혁신처 국가공무원 채용시스템 — 2025년도 7급 공채 제1차시험 합격선 및 합격자 통계(수정, 통계 4771)",
       "url": "https://gongmuwon.gosi.kr/oprut/StrSrTestStatsLst.do?pstId=4771"
      },
      {
       "label": "인사혁신처 국가공무원 채용시스템 — 2025년도 7급 공채 제2차시험 합격선 및 합격자 통계(통계 4818)",
       "url": "https://gongmuwon.gosi.kr/oprut/StrSrTestStatsLst.do?pstId=4818"
      },
      {
       "label": "법률저널 — 2025년 국가직 7급 2차…평균 1.24배수 선발, 직렬별 '편차 확대'(2025-10-30) · 일반행정 2차 합격선 82점",
       "url": "https://www.lec.co.kr/news/articleView.html?idxno=750925"
      }
     ]
    },
    "2024": {
     "recruit": 172,
     "applied": 8502,
     "ratio": 49.4,
     "rounds": {
      "r1": {
       "name": "1차 PSAT",
       "applied": 5303,
       "pass": 1214,
       "cut": 86.0,
       "cutAlt": 83.66,
       "cutAltLabel": "지방인재",
       "bucketSet": "g7",
       "dist": {
        "counts": [
         91,
         488,
         752,
         803,
         615,
         653,
         524,
         362,
         208,
         124,
         47
        ],
        "total": 5303,
        "fail": 636,
        "failLabel": "과락(40↓)"
       },
       "basis": "1차 PSAT 3영역 평균(원점수) 기준 · 합격인원 1,214명(지방인재 83.66)"
      },
      "r2": {
       "name": "2차 전문과목",
       "applied": 1009,
       "pass": 208,
       "cut": 85.0,
       "cutAlt": 83.0,
       "cutAltLabel": "지방인재",
       "bucketSet": "g7",
       "dist": {
        "counts": [
         5,
         68,
         125,
         126,
         118,
         88,
         73,
         69,
         54,
         41,
         14
        ],
        "total": 1009,
        "fail": 228,
        "failLabel": "과락(40↓)"
       },
       "basis": "2차 4과목 평균(100점) 기준 · 1,009명 응시, 208명 합격"
      }
     },
     "src": [
      {
       "label": "인사혁신처 국가공무원 채용시스템 — 2024년도 7급 공채 제1차시험 합격선 및 합격자 통계(통계 4580)",
       "url": "https://gongmuwon.gosi.kr/oprut/StrSrTestStatsLst.do?pstId=4580"
      },
      {
       "label": "인사혁신처 국가공무원 채용시스템 — 2024년도 7급 공채 제2차시험 합격선 및 합격자 통계(통계 4616)",
       "url": "https://gongmuwon.gosi.kr/oprut/StrSrTestStatsLst.do?pstId=4616"
      }
     ]
    },
    "2023": {
     "recruit": 192,
     "applied": 9822,
     "ratio": 51.2,
     "rounds": {
      "r1": {
       "name": "1차 PSAT",
       "applied": 6120,
       "pass": 1409,
       "cut": 86.66,
       "cutAlt": 84.0,
       "cutAltLabel": "지방인재",
       "bucketSet": "g7",
       "dist": {
        "counts": [
         87,
         513,
         962,
         934,
         657,
         750,
         566,
         422,
         180,
         142,
         40
        ],
        "total": 6120,
        "fail": 867,
        "failLabel": "과락(40↓)"
       },
       "basis": "1차 PSAT 3영역 평균(원점수) 기준 · 합격인원 1,409명(지방인재 84.00)"
      },
      "r2": {
       "name": "2차 전문과목",
       "applied": 1227,
       "pass": 241,
       "cut": 81.0,
       "cutAlt": 79.0,
       "cutAltLabel": "지방인재",
       "bucketSet": "g7",
       "dist": {
        "counts": [
         4,
         37,
         87,
         137,
         129,
         113,
         117,
         95,
         109,
         79,
         39
        ],
        "total": 1227,
        "fail": 281,
        "failLabel": "과락(40↓)"
       },
       "basis": "2차 4과목 평균(100점) 기준 · 1,227명 응시, 241명 합격"
      }
     },
     "src": [
      {
       "label": "인사혁신처 국가공무원 채용시스템 — 2023년도 7급 공채 제1차시험 합격선 및 합격자 통계(통계 4359)",
       "url": "https://gongmuwon.gosi.kr/oprut/StrSrTestStatsLst.do?pstId=4359"
      },
      {
       "label": "인사혁신처 국가공무원 채용시스템 — 2023년도 7급 공채 제2차시험 합격선 및 합격자 통계(통계 4386)",
       "url": "https://gongmuwon.gosi.kr/oprut/StrSrTestStatsLst.do?pstId=4386"
      }
     ]
    },
    "2022": {
     "recruit": 226,
     "applied": 11838,
     "ratio": 52.4,
     "rounds": {
      "r1": {
       "name": "1차 PSAT",
       "applied": 7703,
       "pass": null,
       "cut": 77.0,
       "cutAlt": null,
       "cutAltLabel": null,
       "bucketSet": "g7",
       "dist": null,
       "basis": "1차 PSAT 3영역 평균 · 합격선 77.00점(인사혁신처 보도자료). 응시 7,703명·과락 1,257명(법률저널 분석). 1차 합격인원과 구간별 분포는 공식 통계 미수록"
      },
      "r2": {
       "name": "2차 전문과목",
       "applied": 1340,
       "pass": 287,
       "cut": 81.0,
       "cutAlt": 79.0,
       "cutAltLabel": "지방인재",
       "bucketSet": "g7",
       "dist": {
        "counts": [
         2,
         53,
         122,
         136,
         163,
         159,
         133,
         122,
         93,
         72,
         29
        ],
        "total": 1340,
        "fail": 256,
        "failLabel": "과락(40↓)"
       },
       "basis": "2차 4과목 평균(100점) 기준 · 1,340명 응시, 287명 합격(지방인재 7명 포함)"
      }
     },
     "src": [
      {
       "label": "인사혁신처 보도자료 — 국가공무원 7급 공채 1차 시험 합격자 발표(2022-08-30), 일반행정 합격선 77.00점",
       "url": "https://www.mpm.go.kr/mpm/comm/newsPress/newsPressRelease/?boardId=bbs_0000000000000029&cntId=3456&mode=view"
      },
      {
       "label": "인사혁신처 국가공무원 채용시스템 — 2022년도 7급 공채 제2차시험 합격선 및 합격자 통계(통계 4219, HWP)",
       "url": "https://gongmuwon.gosi.kr/oprut/StrSrTestStatsLst.do?pstId=4219"
      },
      {
       "label": "법률저널 — 올 시행한 국가직 7급 PSAT, 평균 과락률 '뚝'(2022-09-15) · 일반행정 응시 7,703명·과락 1,257명·90점 이상 70명",
       "url": "https://www.lec.co.kr/news/articleView.html?idxno=739855"
      }
     ]
    }
   }
  },
  "국회 8급": {
   "name": "국회 8급",
   "track": "행정(일반) 일반모집",
   "scoreNote": "2025년부터 1차 PSAT(3영역 평균)와 2차 전문 4과목(헌법·경제학·행정법·행정학) 평균으로 분리 시행합니다. 2024년까지는 1·2차를 병합한 필기시험(100점 평균) 1회였습니다.",
   "compareDefault": "r2",
   "years": {
    "2026": {
     "recruit": 25,
     "applied": 1555,
     "ratio": 62.2,
     "takeRate": 54.4,
     "final": 26,
     "rounds": {
      "r1": {
       "name": "1차 PSAT",
       "applied": 846,
       "pass": 344,
       "cut": 75.0,
       "cutAlt": 73.33,
       "cutAltLabel": "지방인재",
       "bucketSet": "asm8",
       "dist": {
        "counts": [
         39,
         70,
         110,
         152,
         120,
         112,
         77,
         39,
         34,
         56
        ],
        "total": 809
       },
       "basis": "1차 PSAT 3영역 평균 · 응시 846명(응시율 54.4%) 중 성적분포 계 809명 · 합격 344명"
      },
      "r2": {
       "name": "2차 전문과목",
       "applied": 344,
       "pass": 34,
       "cut": 64.0,
       "cutAlt": 61.0,
       "cutAltLabel": "지방인재",
       "bucketSet": "asm8",
       "dist": {
        "counts": [
         0,
         0,
         2,
         1,
         11,
         16,
         28,
         40,
         44,
         202
        ],
        "total": 344
       },
       "basis": "2차 4과목 평균 · 1차 합격자 344명의 2차 성적분포 · 합격 34명"
      }
     },
     "src": [
      {
       "label": "국회사무처 국회채용시스템 — 2026년도 제24회 8급 공개경쟁채용시험 통계자료(2026-06-17)",
       "url": "https://gosi.assembly.go.kr/board/pdsList.do"
      },
      {
       "label": "법률저널 — 올 국회 8급 공무원시험 필기 관문 35명 통과(2026-04-24) · 1차 75/2차 64, 일반 344명·34명",
       "url": "https://www.lec.co.kr/news/articleView.html?idxno=751972"
      },
      {
       "label": "법률저널 — 올 국회 8급 공채 일반 26명·장애 1명 최종 합격(2026-05-15) · 최종 26명, 역대 경쟁률·합격선 연혁",
       "url": "https://www.lec.co.kr/news/articleView.html?idxno=752078"
      }
     ]
    },
    "2025": {
     "recruit": 27,
     "applied": 1920,
     "ratio": 71.1,
     "takeRate": 49.22,
     "final": 29,
     "rounds": {
      "r1": {
       "name": "1차 PSAT",
       "applied": 945,
       "pass": 360,
       "cut": 80.0,
       "cutAlt": 78.33,
       "cutAltLabel": "지방인재",
       "bucketSet": "asm8",
       "dist": {
        "counts": [
         62,
         137,
         179,
         141,
         132,
         101,
         63,
         50,
         38,
         23
        ],
        "total": 926
       },
       "basis": "1차 PSAT 3영역 평균 · 응시 945명(응시율 49.22%) 중 성적분포 계 926명 · 합격 360명"
      },
      "r2": {
       "name": "2차 전문과목",
       "applied": 360,
       "pass": 34,
       "cut": 80.0,
       "cutAlt": 77.0,
       "cutAltLabel": "지방인재",
       "bucketSet": "asm8",
       "dist": {
        "counts": [
         1,
         6,
         25,
         38,
         36,
         45,
         49,
         38,
         37,
         85
        ],
        "total": 360
       },
       "basis": "2차 4과목 평균 · 1차 합격자 360명의 2차 성적분포 · 합격 34명"
      }
     },
     "src": [
      {
       "label": "국회사무처 국회채용시스템 — 2025년도 제23회 8급 공개경쟁채용시험 통계자료(2025-06-13)",
       "url": "https://gosi.assembly.go.kr/board/pdsList.do"
      },
      {
       "label": "법률저널 — 올 국회 8급 공무원시험 필기 관문 38명 통과(2025-05-27) · 1차 80/2차 80",
       "url": "https://www.lec.co.kr/news/articleView.html?idxno=750013"
      },
      {
       "label": "법률저널 — '첫 PSAT 도입' 국회 8급 공채 일반 29명·장애 4명 최종 합격(2025-06-13)",
       "url": "https://www.lec.co.kr/news/articleView.html?idxno=750118"
      }
     ]
    },
    "2024": {
     "recruit": 27,
     "applied": 1898,
     "ratio": 70.3,
     "takeRate": 41.89,
     "final": 28,
     "rounds": {
      "r2": {
       "name": "필기(1·2차 병합)",
       "applied": 795,
       "pass": 40,
       "cut": 69.33,
       "cutAlt": null,
       "cutAltLabel": null,
       "bucketSet": "asm8",
       "dist": {
        "counts": [
         0,
         0,
         2,
         4,
         29,
         51,
         69,
         69,
         93,
         478
        ],
        "total": 795
       },
       "basis": "필기시험 100점 평균 · 응시 795명(응시율 41.89%) · 합격 40명 · 2024년까지 1·2차 병합 시행"
      }
     },
     "compareDefault": "r2",
     "src": [
      {
       "label": "국회사무처 국회채용시스템 — 2024년도 제22회 8급 공개채용시험 통계자료(2024-06-15)",
       "url": "https://gosi.assembly.go.kr/board/pdsList.do"
      },
      {
       "label": "법률저널 — 2024년도 제22회 국회 8급 공채 시험 통계자료(2024-06-17)",
       "url": "https://www.lec.co.kr/news/articleView.html?idxno=747006"
      }
     ]
    },
    "2023": {
     "recruit": 22,
     "applied": 1952,
     "ratio": 88.7,
     "ratioNote": "접수 1,952 ÷ 선발 22 계산(원 통계자료 표기 114.8:1은 산식과 불일치하여 계산값 사용)",
     "takeRate": 44.88,
     "rounds": {
      "r2": {
       "name": "필기(1·2차 병합)",
       "applied": 876,
       "pass": 31,
       "cut": 80.0,
       "cutAlt": 78.0,
       "cutAltLabel": "지방인재",
       "bucketSet": "asm8",
       "dist": {
        "counts": [
         2,
         6,
         20,
         55,
         61,
         99,
         94,
         79,
         81,
         379
        ],
        "total": 876
       },
       "basis": "필기시험 100점 평균 · 응시 876명(응시율 44.88%) · 합격 31명 · 1·2차 병합 시행"
      }
     },
     "compareDefault": "r2",
     "src": [
      {
       "label": "국회사무처 국회채용시스템 — 2023년도 제21회 8급 공개경쟁채용시험 필기시험 통계자료(2023-06-22)",
       "url": "https://gosi.assembly.go.kr/board/pdsList.do"
      }
     ]
    },
    "2022": {
     "recruit": 16,
     "applied": 2643,
     "ratio": 165.2,
     "ratioNote": "접수 2,643 ÷ 선발 16 계산(법률저널은 출원 2,709명 기준 169.3:1로 표기)",
     "rounds": {
      "r2": {
       "name": "필기(1·2차 병합)",
       "applied": 1142,
       "pass": 16,
       "cut": 74.67,
       "cutAlt": 72.0,
       "cutAltLabel": "지방인재",
       "bucketSet": "asm8_2022",
       "dist": {
        "counts": [
         1,
         2,
         16,
         60,
         72,
         122,
         134,
         153,
         582
        ],
        "total": 1142
       },
       "basis": "필기시험 100점 평균 · 성적분포 계 1,142명 · 합격 16명 · 2022년은 90점 이상 구간 미공개(85점 이상~90점 미만부터)"
      }
     },
     "compareDefault": "r2",
     "src": [
      {
       "label": "국회사무처 국회채용시스템 — 2022년도 제20회 8급 공개경쟁채용시험 통계자료",
       "url": "https://gosi.assembly.go.kr/board/pdsList.do"
      },
      {
       "label": "법률저널 — 올 국회 8급 공채 일반 26명·장애 1명 최종 합격(2026-05-15) · 최종 26명, 역대 경쟁률·합격선 연혁",
       "url": "https://www.lec.co.kr/news/articleView.html?idxno=752078"
      }
     ]
    }
   }
  },
  "국가직 9급": {
   "name": "국가직 9급",
   "track": "행정(일반행정 전국) 일반모집 · 전국",
   "scoreNote": "필기시험 5과목(국어·영어·한국사·행정법총론·행정학개론) 평균을 100점 만점으로 표기합니다. 합격선은 가산점을 포함한 점수입니다.",
   "compareDefault": "r2",
   "distStatus": "not_collected",
   "distStatusNote": "국가직 9급은 인사혁신처 '필기시험 합격자 통계' 원문에 득점 구간별 점수 분포가 있으나, 이 앱에는 아직 수록하지 않았습니다(시행기관 공개 자료). 아래 수치는 합격선·인원 통계만 옮긴 것입니다.",
   "years": {
    "2026": {
     "recruit": 265,
     "applied": 25923,
     "ratio": 97.8,
     "annualRatio": 28.6,
     "rounds": {
      "r2": {
       "name": "필기",
       "applied": 19693,
       "pass": 361,
       "cut": 90.0,
       "cutAlt": null,
       "cutAltLabel": null,
       "dist": null,
       "basis": "필기 5과목 평균 · 응시 19,693명 · 합격 361명"
      }
     },
     "src": [
      {
       "label": "인사혁신처 — 2026년도 국가공무원 9급 공개경쟁채용 필기시험 합격선(2026-05-08, 통계 4845)",
       "url": "https://gongmuwon.gosi.kr/oprut/StrSrTestStatsLst.do?pstId=4845"
      },
      {
       "label": "법률저널 — 올 국가직 9급 공무원시험 필기 4,712명 합격...일행 90점(2026-05-07)",
       "url": "https://www.lec.co.kr/news/articleView.html?idxno=752038"
      }
     ]
    },
    "2025": {
     "recruit": 342,
     "applied": 22447,
     "ratio": 65.6,
     "annualRatio": 24.3,
     "rounds": {
      "r2": {
       "name": "필기",
       "applied": 16893,
       "pass": 436,
       "cut": 93.0,
       "cutAlt": null,
       "cutAltLabel": null,
       "dist": null,
       "basis": "필기 5과목 평균 · 응시 16,893명 · 합격 436명"
      }
     },
     "src": [
      {
       "label": "인사혁신처 — 2025년도 국가공무원 9급 공개경쟁채용 필기시험 합격선(통계 4716)",
       "url": "https://gongmuwon.gosi.kr/oprut/StrSrTestStatsLst.do?pstId=4716"
      },
      {
       "label": "법률저널 — 올 국가직 9급 공무원시험 필기시험 합격선 등락은?(2025-05-09) · 일반행정 전국 93점(3점↑)",
       "url": "https://www.lec.co.kr/news/articleView.html?idxno=749926"
      }
     ]
    },
    "2024": {
     "recruit": 344,
     "applied": 26666,
     "ratio": 77.5,
     "annualRatio": 21.8,
     "rounds": {
      "r2": {
       "name": "필기",
       "applied": 19962,
       "pass": 468,
       "cut": 90.0,
       "cutAlt": null,
       "cutAltLabel": null,
       "dist": null,
       "basis": "필기 5과목 평균 · 응시 19,962명 · 합격 468명"
      }
     },
     "src": [
      {
       "label": "인사혁신처 — 2024년도 국가공무원 9급 공개경쟁채용 필기시험 합격선(통계 4485)",
       "url": "https://gongmuwon.gosi.kr/oprut/StrSrTestStatsLst.do?pstId=4485"
      }
     ]
    },
    "2023": {
     "recruit": 411,
     "applied": 30206,
     "ratio": 73.5,
     "annualRatio": 22.8,
     "rounds": {
      "r2": {
       "name": "필기",
       "applied": 23349,
       "pass": 603,
       "cut": 89.0,
       "cutAlt": null,
       "cutAltLabel": null,
       "dist": null,
       "basis": "필기 5과목 평균 · 응시 23,349명 · 합격 603명"
      }
     },
     "src": [
      {
       "label": "인사혁신처 — 2023년도 국가공무원 9급 공개경쟁채용 필기시험 합격선(통계 4302)",
       "url": "https://gongmuwon.gosi.kr/oprut/StrSrTestStatsLst.do?pstId=4302"
      }
     ]
    },
    "2022": {
     "recruit": 456,
     "applied": 42828,
     "ratio": 93.9,
     "annualRatio": 29.2,
     "rounds": {
      "r2": {
       "name": "필기",
       "applied": 32890,
       "pass": 528,
       "cut": 91.0,
       "cutAlt": null,
       "cutAltLabel": null,
       "dist": null,
       "basis": "필기 5과목 평균 · 응시 32,890명 · 합격 528명"
      }
     },
     "src": [
      {
       "label": "인사혁신처 — 2022년도 국가공무원 9급 공개경쟁채용 필기시험 합격선(통계 4126)",
       "url": "https://gongmuwon.gosi.kr/oprut/StrSrTestStatsLst.do?pstId=4126"
      }
     ]
    }
   }
  },
  "지방직 7급": {
   "name": "지방직 7급",
   "track": "서울특별시 일반행정(일반모집) — 대표 지역 기준",
   "scoreNote": "지방직 7급은 시·도별로 시험을 따로 봅니다. 아래 수치는 서울특별시 일반행정 일반모집 기준이며 다른 시·도의 합격선과 다릅니다. 2026년까지는 1차(국어·한국사/영어 대체)·2차 전문과목·면접, 2027년부터 PSAT 도입으로 개편됩니다.",
   "compareDefault": "r2",
   "distStatus": "not_public",
   "distStatusNote": "지방직 7급은 시·도별로 응시자 득점 구간 분포를 공개하지 않아(공식 미공개) 구간별 인원수를 수록하지 않았습니다.",
   "national": {
    "note": "전국 지방직 7급 공개경쟁채용시험 공채 합계(행정안전부 발표 · 법률저널 인용)",
    "byYear": {
     "2026": {
      "recruit": 498,
      "applied": 19554,
      "ratio": 39.3
     },
     "2025": {
      "recruit": 267,
      "applied": 19091,
      "ratio": 71.5
     },
     "2024": {
      "ratio": 70.9
     },
     "2023": {
      "ratio": 72.2
     },
     "2022": {
      "ratio": 64.3
     }
    }
   },
   "years": {
    "2026": {
     "recruit": 192,
     "applied": 7541,
     "ratio": 39.3,
     "rounds": {
      "r2": {
       "name": "필기 합격선",
       "applied": 3982,
       "pass": null,
       "cut": 90.0,
       "cutAlt": null,
       "cutAltLabel": null,
       "dist": null,
       "basis": "서울시 일반행정 필기 합격선(과목평균) · 응시 3,982명"
      }
     },
     "src": [
      {
       "label": "법률저널 — 올 서울시 7급 공무원시험 고득점자 급증...AI 부정행위?(2026-12-08) · 서울시 7급 일반행정 합격선 5년 추이(2022 89·2023 96·2024 94·2025 88·2026 90)",
       "url": "https://www.lec.co.kr/news/articleView.html?idxno=753156"
      },
      {
       "label": "법률저널 — 지방직 7급 공무원시험 39.3대 1 경쟁 속 31일 필기시험 실시(2026-10-28) · 행정안전부 발표(공채 498명·19,554명·39.3:1, 최근 5년 경쟁률)",
       "url": "https://www.lec.co.kr/news/articleView.html?idxno=752920"
      }
     ]
    },
    "2025": {
     "recruit": 63,
     "applied": 7402,
     "ratio": 117.5,
     "rounds": {
      "r2": {
       "name": "필기 합격선",
       "applied": 3916,
       "pass": 90,
       "cut": 88.0,
       "cutAlt": null,
       "cutAltLabel": null,
       "dist": null,
       "basis": "서울시 일반행정 필기 합격선 · 응시 3,916명 · 필기합격 90명"
      }
     },
     "src": [
      {
       "label": "법률저널 — 올 서울시 7급 공무원시험 고득점자 급증...AI 부정행위?(2026-12-08) · 서울시 7급 일반행정 합격선 5년 추이(2022 89·2023 96·2024 94·2025 88·2026 90)",
       "url": "https://www.lec.co.kr/news/articleView.html?idxno=753156"
      }
     ]
    },
    "2024": {
     "recruit": null,
     "applied": null,
     "ratio": null,
     "rounds": {
      "r2": {
       "name": "필기 합격선",
       "applied": null,
       "pass": null,
       "cut": 94.0,
       "cutAlt": null,
       "cutAltLabel": null,
       "dist": null,
       "basis": "서울시 일반행정 필기 합격선(법률저널 5년 추이)"
      }
     },
     "src": [
      {
       "label": "법률저널 — 올 서울시 7급 공무원시험 고득점자 급증...AI 부정행위?(2026-12-08) · 서울시 7급 일반행정 합격선 5년 추이(2022 89·2023 96·2024 94·2025 88·2026 90)",
       "url": "https://www.lec.co.kr/news/articleView.html?idxno=753156"
      }
     ]
    },
    "2023": {
     "recruit": null,
     "applied": null,
     "ratio": null,
     "rounds": {
      "r2": {
       "name": "필기 합격선",
       "applied": null,
       "pass": null,
       "cut": 96.0,
       "cutAlt": null,
       "cutAltLabel": null,
       "dist": null,
       "basis": "서울시 일반행정 필기 합격선(법률저널 5년 추이)"
      }
     },
     "src": [
      {
       "label": "법률저널 — 올 서울시 7급 공무원시험 고득점자 급증...AI 부정행위?(2026-12-08) · 서울시 7급 일반행정 합격선 5년 추이(2022 89·2023 96·2024 94·2025 88·2026 90)",
       "url": "https://www.lec.co.kr/news/articleView.html?idxno=753156"
      }
     ]
    },
    "2022": {
     "recruit": null,
     "applied": null,
     "ratio": null,
     "rounds": {
      "r2": {
       "name": "필기 합격선",
       "applied": null,
       "pass": null,
       "cut": 89.0,
       "cutAlt": null,
       "cutAltLabel": null,
       "dist": null,
       "basis": "서울시 일반행정 필기 합격선(법률저널 5년 추이)"
      }
     },
     "src": [
      {
       "label": "법률저널 — 올 서울시 7급 공무원시험 고득점자 급증...AI 부정행위?(2026-12-08) · 서울시 7급 일반행정 합격선 5년 추이(2022 89·2023 96·2024 94·2025 88·2026 90)",
       "url": "https://www.lec.co.kr/news/articleView.html?idxno=753156"
      }
     ]
    }
   }
  }
 }
};
