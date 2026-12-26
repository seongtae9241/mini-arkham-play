// 휴대폰 데이터 절약 (휴대폰·데이터 절약일 때만 등록: src/ui/dataSaver.ts)
// 1) 큰 그림은 같은 그림의 작은 WebP(assets-m, tools/mobile-images.mjs)로 바꿔 받는다. 없으면 원본.
// 2) 한 번 받은 그림은 휴대폰에 저장해 두고 다시 받지 않는다. 공개 서버(GitHub Pages)는 배포할 때마다 모든 파일을
//    '바뀜'으로 표시해 그림을 통째로 다시 받게 되므로, 목록(assets-m/list.json: 경로 → 내용 해시)으로 정말 바뀐 그림만 새로 받는다.
const CACHE = 'arkham-img-1';
const BASE = new URL('./', self.location.href).pathname;
const IMG = /\.(?:png|jpe?g|webp)$/i;

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

let list = null;
let listAt = 0;
/** 목록: 1시간마다 확인 (안 바뀌었으면 서버가 304로 답해 거의 0바이트). 못 받으면 저장해 둔 것 */
function getList() {
  if (list && Date.now() - listAt < 3600e3) return list;
  listAt = Date.now();
  const url = `${BASE}assets-m/list.json`;
  list = (async () => {
    const c = await caches.open(CACHE);
    try {
      const r = await fetch(url, { cache: 'no-cache' });
      if (!r.ok) throw new Error(String(r.status));
      await c.put(url, r.clone());
      const l = await r.json();
      // 바뀌거나 없어진 그림은 지운다
      for (const k of await c.keys()) {
        const u = new URL(k.url), h = u.searchParams.get('h');
        if (h && l[u.pathname.slice(BASE.length)] !== h) await c.delete(k);
      }
      return l;
    } catch {
      const old = await c.match(url);
      listAt = 0;
      return old ? old.json() : {};
    }
  })();
  return list;
}

async function answer(req, u) {
  const l = await getList();
  const path = decodeURIComponent(u.pathname.slice(BASE.length));
  const alt = path.replace(/^assets\//, 'assets-m/').replace(/\.(png|jpe?g)$/i, '.webp');
  const use = l[alt] ? alt : path;
  const h = l[use];
  if (!h) return fetch(req);
  const key = `${self.location.origin}${BASE}${encodeURI(use)}?h=${h}`;
  const c = await caches.open(CACHE);
  const hit = await c.match(key);
  if (hit) return hit;
  const r = await fetch(key);
  if (!r.ok) return fetch(req);
  c.put(key, r.clone()).catch(() => {}); // 저장 공간이 모자라면 저장 없이 그대로
  return r;
}

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url);
  if (u.origin !== self.location.origin || !u.pathname.startsWith(`${BASE}assets/`) || !IMG.test(u.pathname)) return;
  e.respondWith(answer(e.request, u).catch(() => fetch(e.request)));
});
