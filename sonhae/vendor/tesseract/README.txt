손해평가사 2차 일일문제 채점기 — 📷 사진 찍어 채점용 로컬 OCR 자산 (2026-12-26)
====================================================================================
· 모든 파일은 이 사이트(같은 출처)에서만 내려받습니다. 사진·답안은 서버로 전송하지 않으며
  브라우저(Web Worker + WebAssembly) 안에서만 처리됩니다. 외부 API 호출 0 · 비용 0원.

파일 (tesseract.js v5.1.1 · tesseract.js-core v5.1.1 · tessdata_fast kor)
  tesseract.min.js                   tesseract.js@5.1.1 dist/tesseract.min.js   (66,695 B)  Apache-2.0
  worker.min.js                      tesseract.js@5.1.1 dist/worker.min.js      (123,724 B) Apache-2.0
  tesseract-core-simd-lstm.wasm.js   tesseract.js-core@5.1.1 (SIMD · LSTM 전용) (3,938,657 B) Apache-2.0
  tesseract-core-lstm.wasm.js        tesseract.js-core@5.1.1 (비-SIMD · LSTM 전용) (3,938,277 B) Apache-2.0
  kor.traineddata.gz                 tessdata_fast/main/kor.traineddata → gzip -9 (원본 1,677,415 B → 1,107,948 B) Apache-2.0
  LICENSE-tesseract.js.txt / LICENSE-tesseract.js-core.txt

출처
  https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/
  https://cdn.jsdelivr.net/npm/tesseract.js-core@5.1.1/
  https://raw.githubusercontent.com/tesseract-ocr/tessdata_fast/main/kor.traineddata

동작
  · 처음 사진을 찍을 때만 언어 데이터(kor.traineddata.gz, 1.1MB)와 코어를 내려받아
    브라우저 IndexedDB 캐시에 저장합니다.
  · 기기가 SIMD 를 지원하면 tesseract-core-simd-lstm.wasm.js, 아니면 tesseract-core-lstm.wasm.js 를 씁니다.
