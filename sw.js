// 휴대폰 데이터 절약: 큰 그림 요청을 절반 해상도 WebP(assets-m, tools/mobile-images.mjs로 만듦)로 바꿔 받는다.
// 휴대폰·데이터 절약일 때만 등록된다(src/ui/dataSaver.ts). 아무것도 캐시하지 않는다 — 브라우저 HTTP 캐시 그대로.
// 휴대폰용 파일이 없으면 원본을 받는다.
const DIRS = 'enemies|locations|investigators|npcs|allies|scenes|packs|props|ui'; // tools/mobile-images.mjs의 DIRS와 같게
const RE = new RegExp(`/assets/(?:${DIRS})/.+\\.(?:png|jpe?g)$`, 'i');

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url);
  if (u.origin !== self.location.origin || !RE.test(u.pathname)) return;
  const alt = u.pathname.replace('/assets/', '/assets-m/').replace(/\.(png|jpe?g)$/i, '.webp');
  e.respondWith(fetch(alt).then((r) => (r.ok ? r : fetch(e.request))).catch(() => fetch(e.request)));
});
