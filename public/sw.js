// Minimal offline support: app shell and static files are cached as they are
// used. Pages fall back to the cached shell when the network is down.
const CACHE = 'team-easy-v1';
// Something shared from another app waits here until it is sent (DEV-04).
const SHARE_CACHE = 'te-share';

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE && k !== SHARE_CACHE).map((k) => caches.delete(k))),
      )
      .then(() => self.clients.claim()),
  );
});

// Android's share sheet posts here. Keep what came in, then open the page that sends it.
async function takeShare(request) {
  const data = await request.formData();
  const files = data.getAll('files').filter((f) => typeof f !== 'string');
  await caches.delete(SHARE_CACHE);
  const cache = await caches.open(SHARE_CACHE);
  const text = (k) => data.get(k) || '';
  await Promise.all(files.map((f, i) => cache.put(`/te-share/file/${i}`, new Response(f))));
  await cache.put('/te-share/meta', new Response(JSON.stringify({
    title: text('title'), text: text('text'), url: text('url'),
    files: files.map((f) => ({ name: f.name, type: f.type })),
  })));
  return Response.redirect('/share?stash=1', 303);
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method === 'POST' && url.origin === self.location.origin && url.pathname === '/share') {
    event.respondWith(takeShare(request).catch(() => Response.redirect('/share', 303)));
    return;
  }
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((res) => {
          // Only the app itself is the offline page, never a document that was opened.
          if ((res.headers.get('content-type') || '').includes('text/html')) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put('/', copy));
          }
          return res;
        })
        .catch(() => caches.match('/')),
    );
    return;
  }

  event.respondWith(
    caches.match(request).then(
      (hit) =>
        hit ||
        fetch(request).then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(request, copy));
          return res;
        }),
    ),
  );
});
