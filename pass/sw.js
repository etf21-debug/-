/*!
 * 공인중개사 합격 캠퍼스 통합 PWA 서비스워커 — pass/sw.js (2026-12-25)
 * ---------------------------------------------------------------------------
 * · 범위(scope): /pass/  — 이 폴더 안의 같은 출처 GET 요청만 다룬다.
 *   외부 도메인(i.ytimg.com·law.go.kr·q-net.or.kr·script.google.com 등)과
 *   /pass/ 밖 경로는 event.respondWith() 를 호출하지 않고 브라우저에 그대로 맡긴다.
 * · HTML(문서 이동)         → 네트워크 우선(Network-First) + 캐시 폴백 → offline.html
 * · 정적 자산(css·js·png·svg·font) → Stale-While-Revalidate (캐시 즉시 + 뒤에서 갱신)
 * · 학습 데이터(JSON)       → 네트워크 우선 + 700KB 미만 응답만 캐시 폴백
 * · 캐시 이름에 버전을 넣고, 새 버전 활성화 시 옛 'pass-' 캐시만 정리한다.
 * · /pass/pdf/ 대용량 PDF, Range 요청, GET 외 메서드는 가로채지 않는다.
 */
'use strict';

const SCOPE_PATH = '/pass/';
const VERSION = 'passpwa-1231b';

const SHELL_CACHE = 'pass-shell-' + VERSION;
const HTML_CACHE  = 'pass-html-' + VERSION;
const ASSET_CACHE = 'pass-asset-' + VERSION;
const DATA_CACHE  = 'pass-data-' + VERSION;
const CURRENT_CACHES = [SHELL_CACHE, HTML_CACHE, ASSET_CACHE, DATA_CACHE];

const OFFLINE_URL = '/pass/offline.html';
const PRECACHE = [
  OFFLINE_URL,
  '/pass/',
  '/pass/privacy.html',
  '/pass/manifest.webmanifest',
  '/pass/icons/icon-192.png',
  '/pass/icons/icon-512.png',
  '/pass/icons/icon-maskable-512.png'
];

const HTML_MAX = 30;
const ASSET_MAX = 120;
const DATA_MAX = 40;
const DATA_MAX_BYTES = 700 * 1024;

const STATIC_RE = /\.(?:css|js|mjs|png|jpe?g|gif|svg|webp|ico|woff2?|ttf|otf|mp3|mp4|webm)$/i;
const DATA_RE = /^\/pass\/data\/.+\.json$/i;

/* ---------- 공통: 캐시 저장 + 오래된 항목 정리 ---------- */
async function trimmedPut(cache, req, res, max) {
  try {
    await cache.put(req, res);
    const keys = await cache.keys();
    if (keys.length > max) {
      for (let i = 0; i < keys.length - max; i++) await cache.delete(keys[i]);
    }
  } catch (e) { /* 용량 초과 등은 조용히 무시 */ }
}

/* waitUntil 이 비활성 상태여도 조용히 무시 */
function safeWait(ctx, p) {
  try { ctx.waitUntil(p); } catch (e) { /* 캐시 쓰기는 계속 진행됨 */ }
  return p;
}

/* ---------- install: 셸 선캐시 ---------- */
self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(SHELL_CACHE);
    await Promise.all(PRECACHE.map(async (url) => {
      try {
        const res = await fetch(new Request(url, { cache: 'reload' }));
        if (res && res.ok) await cache.put(url, res);
      } catch (e) { /* 개별 실패는 무시하고 설치는 계속 */ }
    }));
    await self.skipWaiting();
  })());
});

/* ---------- activate: 옛 'pass-' 캐시 정리 ---------- */
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.map((k) => {
      if (k.indexOf('pass-') === 0 && CURRENT_CACHES.indexOf(k) === -1) return caches.delete(k);
      return undefined;
    }));
    await self.clients.claim();
  })());
});

self.addEventListener('message', (event) => {
  const data = event.data || {};
  if (data.type === 'SKIP_WAITING') self.skipWaiting();
  if (data.type === 'GET_VERSION' && event.source) {
    event.source.postMessage({ type: 'VERSION', version: VERSION });
  }
});

/* ---------- HTML: 네트워크 우선 + 캐시 폴백 → offline.html ---------- */
async function networkFirstHTML(req, ctx) {
  const cache = await caches.open(HTML_CACHE);
  try {
    const res = await fetch(req);
    if (res && res.ok) {
      safeWait(ctx, trimmedPut(cache, req, res.clone(), HTML_MAX));
      return res;
    }
    const cached = (await cache.match(req, { ignoreSearch: true })) || (await caches.match(req, { ignoreSearch: true }));
    return cached || res;
  } catch (e) {
    const cached = (await cache.match(req, { ignoreSearch: true })) || (await caches.match(req, { ignoreSearch: true }));
    if (cached) return cached;
    const off = await caches.match(OFFLINE_URL);
    if (off) return off;
    return new Response(
      '<!doctype html><html lang="ko"><meta charset="utf-8"><title>오프라인</title><p>인터넷 연결이 없어요. 연결 후 다시 시도해 주세요.</p></html>',
      { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
    );
  }
}

/* ---------- 학습 데이터 JSON: 네트워크 우선 + 작은 응답만 캐시 ---------- */
async function networkFirstData(req, ctx) {
  const cache = await caches.open(DATA_CACHE);
  try {
    const res = await fetch(req);
    if (res && res.ok) {
      const len = Number(res.headers.get('content-length') || 0);
      if (len > 0 && len < DATA_MAX_BYTES) {
        safeWait(ctx, trimmedPut(cache, req, res.clone(), DATA_MAX));
      } else if (!len) {
        /* Content-Length 헤더가 없으면 복제본 크기로 판단 */
        safeWait(ctx, res.clone().arrayBuffer().then((buf) => {
          if (buf && buf.byteLength < DATA_MAX_BYTES) {
            const ct = res.headers.get('content-type') || 'application/json; charset=utf-8';
            return trimmedPut(cache, req, new Response(buf, { status: 200, headers: { 'Content-Type': ct } }), DATA_MAX);
          }
          return undefined;
        }).catch(() => {}));
      }
      return res;
    }
    const cached = await cache.match(req);
    return cached || res;
  } catch (e) {
    const cached = await cache.match(req);
    if (cached) return cached;
    return Response.error();
  }
}

/* ---------- 정적 자산: Stale-While-Revalidate ---------- */
async function staleWhileRevalidate(req, ctx) {
  const cache = await caches.open(ASSET_CACHE);
  const cached = await cache.match(req);
  const network = fetch(req).then((res) => {
    if (res && res.ok && res.type === 'basic') {
      safeWait(ctx, trimmedPut(cache, req, res.clone(), ASSET_MAX));
    }
    return res;
  }).catch(() => null);
  if (cached) {
    safeWait(ctx, network.then(() => {}));
    return cached;
  }
  const res = await network;
  if (res) return res;
  return new Response('', { status: 504, statusText: 'Offline' });
}

/* ---------- fetch 라우터 ---------- */
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  let url;
  try { url = new URL(req.url); } catch (e) { return; }

  if (url.origin !== self.location.origin) return;             /* 외부 도메인 비간섭 */
  if (url.pathname.indexOf(SCOPE_PATH) !== 0) return;          /* /pass/ 밖은 손대지 않음 */
  if (url.pathname === '/pass/sw.js') return;                  /* 워커 스크립트 자체 제외 */
  if (url.pathname.indexOf(SCOPE_PATH + 'pdf/') === 0) return; /* 대용량 PDF 직접 전송 */
  if (req.headers.get('range')) return;                        /* 부분 요청 직접 전송 */

  const isHTML = req.mode === 'navigate' ||
    ((req.headers.get('accept') || '').indexOf('text/html') !== -1 && !STATIC_RE.test(url.pathname) && !DATA_RE.test(url.pathname));

  if (isHTML) {
    event.respondWith(networkFirstHTML(req, event));
    return;
  }
  if (DATA_RE.test(url.pathname)) {
    event.respondWith(networkFirstData(req, event));
    return;
  }
  if (STATIC_RE.test(url.pathname)) {
    event.respondWith(staleWhileRevalidate(req, event));
  }
});
