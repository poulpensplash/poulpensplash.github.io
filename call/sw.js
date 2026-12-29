// Приложение «Связь»: страница обновляется из сети при каждом запуске, а тяжёлые файлы
// (размытие фона, иконки) берутся из кэша. Звонки идут мимо: WebSocket и WebRTC сюда не попадают.
const V = 'call-v15';
const SHELL = ['/call/', '/call/manifest.webmanifest', '/call/app/icon-192.png'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(V).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== V).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || !u.pathname.startsWith('/call/')) return;
  if (u.pathname.startsWith('/call/mp/') || u.pathname.startsWith('/call/app/')) {
    e.respondWith(caches.open(V).then(async (c) => (await c.match(e.request)) || fetch(e.request).then((r) => { if (r.ok) c.put(e.request, r.clone()); return r; })));
    return;
  }
  if (u.pathname.startsWith('/call/android/')) return; // файлы обновления Android-приложения: всегда из сети, мимо кэша
  if (e.request.mode === 'navigate' && (u.pathname === '/call/' || u.pathname === '/call/index.html')) {
    // свежая версия из сети, без сети — последняя сохранённая
    e.respondWith(fetch(e.request).then((r) => { if (r.ok) caches.open(V).then((c) => c.put('/call/', r.clone())); return r; }).catch(() => caches.match('/call/')));
  }
});
