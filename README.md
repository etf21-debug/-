# 여수 소제지구 중흥S-클래스 우미린 · 모델하우스 방문예약 홍보 페이지

여수 소제지구 A3·A4블록 총 1,679세대 첫 분양 홍보 + 실시간 방문예약 접수 랜딩 페이지입니다.

- 라이브 주소 : https://etf21-debug.github.io/-/
- 게시 방식 : GitHub Pages (legacy, `gh-pages` 브랜치 루트)
- 방문예약 접수 : Google Forms `formResponse` 로 직접 POST → 응답 시트에 실시간 저장

## 파일

| 파일 | 설명 |
|---|---|
| `index.html` | 홈페이지 (반응형 랜딩 + 자체 예약 폼) |
| `hero.jpg` | 대표 안내 이미지 (분양 조건·조감도) |
| `event.jpg` | 12월 주말 경품 이벤트 안내 |
| `benefits.jpg` | 방문예약 고객 통큰 혜택 5종 |
| `daiso_giftcard.jpg` | 크리스마스 에디션 다이소 1만 원 기프트카드 실물 사진 |

## 수정할 때

사이트는 **`gh-pages` 브랜치** 내용으로 게시됩니다. `main`만 고치면 홈페이지에는 반영되지 않습니다.

```bash
# 1) 수정 후 main 에 커밋
git add -A && git commit -m "내용 수정"
git push origin main
# 2) 같은 내용을 게시 브랜치로도 올리기
git push origin main:gh-pages
```

반영까지 보통 30초~1분 걸립니다.

## 방문예약 폼 연동 값

- POST : `https://docs.google.com/forms/d/e/1FAIpQLScDHIuWwhwd6WhgMxJ3cf3X0-OOebKds62ZauBlDFMXCZus2w/formResponse`
- `entry.73784638` 성함 / `entry.241704857` 연락처 / `entry.2053286877` 방문 희망일 및 시간대
- `entry.405835318` 관심 타입·문의사항 / `entry.614854153` 개인정보 동의(`동의합니다`)

방문 희망일 선택지는 구글 폼 선택지와 글자까지 같아야 접수됩니다.

## 연락처

- 모델하우스 상담·방문예약 : 유옥 팀장 010-4605-2925
- 전매·매칭 : 학동 장미부동산 061-684-2220
- 견본주택 : 여수시 웅천동 1807-3번지
