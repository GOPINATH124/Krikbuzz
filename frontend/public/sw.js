const SHELL_CACHE = 'krikbuzz-shell-v2';
const API_CACHE = 'krikbuzz-api-v2';
const MAX_API_ENTRIES = 12;

const SHELL_ASSETS = ['/', '/index.html', '/manifest.webmanifest', '/icon.svg'];

function shouldCacheApi(request) {
  if (request.method !== 'GET') return false;
  if (request.headers.get('Authorization')) return false;

  const url = new URL(request.url);
  if (url.pathname.startsWith('/ws')) return false;
  if (
    url.pathname.startsWith('/api/auth/') ||
    url.pathname.includes('/chat') ||
    url.pathname.includes('/ask') ||
    url.pathname.includes('/predictions') ||
    url.pathname.includes('/leaderboard') ||
    url.pathname.includes('/simulate')
  ) {
    return false;
  }

  return (
    url.pathname === '/api/matches' ||
    /^\/api\/matches\/[^/]+\/balls$/.test(url.pathname)
  );
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE).then((cache) => cache.addAll(SHELL_ASSETS))
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((k) => k !== SHELL_CACHE && k !== API_CACHE)
          .map((k) => caches.delete(k))
      )
    )
  );
  self.clients.claim();
});

async function trimCache(cacheName, maxItems) {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  if (keys.length > maxItems) {
    await Promise.all(keys.slice(0, keys.length - maxItems).map((k) => cache.delete(k)));
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.pathname.startsWith('/ws')) return;

  // Stale-while-revalidate for public match list and ball history (same or cross origin).
  if (shouldCacheApi(request)) {
    event.respondWith(
      caches.open(API_CACHE).then(async (cache) => {
        const cached = await cache.match(request);
        const networkPromise = fetch(request)
          .then((res) => {
            if (res.ok) {
              cache.put(request, res.clone());
              trimCache(API_CACHE, MAX_API_ENTRIES);
            }
            return res;
          })
          .catch(() => cached);

        return cached || networkPromise;
      })
    );
    return;
  }

  if (url.origin === self.location.origin && !url.pathname.startsWith('/api/')) {
    event.respondWith(
      caches
        .match(request)
        .then((cached) => cached || fetch(request).catch(() => caches.match('/index.html')))
    );
  }
});
