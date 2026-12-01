// 한 번 연 파일을 기기에 보관해 인터넷이 없어도 열리게 한다.
// 인터넷이 되면 항상 새 파일을 먼저 받고(고친 게임이 바로 보이게), 안 될 때만 보관해 둔 것을 쓴다.
const CACHE = 'mini-arcade-v2';

self.addEventListener('install', (e) => { self.skipWaiting(); });
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(
    caches.open(CACHE).then((cache) =>
      fetch(req).then((res) => {
        if (res && res.ok) cache.put(req, res.clone());
        return res;
      }).catch(() => cache.match(req, { ignoreSearch: true }).then((hit) => hit || Response.error()))
    )
  );
});
