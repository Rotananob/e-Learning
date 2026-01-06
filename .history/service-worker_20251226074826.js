// Improved service worker for Rotana E-Learning PWA
const CACHE_NAME = 'rotana-elearning-cache-v1';
const urlsToCache = [
  '/',
  '/index.html',
    '/oldversion.html',
  '/about-us.html',
  '/team.html',
  '/vision.html',
  '/dashboard.html',
  '/login.html',
  '/register.html',
  '/privacy-policy.html',
  '/manifest.json',
  '/assets/js/router.js'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(urlsToCache))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key)))
    ).then(() => self.clients.claim())
  );
});

// Helper: try fetch request, fallback to request + '.html' for navigations
async function fetchWithHtmlFallback(request) {
  try {
    const networkResponse = await fetch(request);
    if (networkResponse && networkResponse.ok) return networkResponse;
  } catch (e) {
    // continue to fallback
  }

  // If navigation, try appending .html and return the file directly (not a redirect)
  try {
    const url = new URL(request.url);
    if (url.origin === self.location.origin) {
      // Only for extensionless paths (no . in last segment)
      if (!/\.[^\/]+$/.test(url.pathname)) {
        const htmlPath = url.pathname.replace(/\/$/, '') + '.html';
        const htmlUrl = new URL(htmlPath, self.location.origin).href;
        // Fetch the .html file and return it directly
        const htmlResp = await fetch(htmlUrl, { credentials: 'same-origin' });
        if (htmlResp && htmlResp.ok) {
          // Return the .html file as a 200 response (not a redirect)
          return new Response(await htmlResp.blob(), {
            status: 200,
            statusText: 'OK',
            headers: {
              'Content-Type': htmlResp.headers.get('Content-Type') || 'text/html',
              'X-Served-By-ServiceWorker': 'true'
            }
          });
        }
      }
    }
  } catch (e) {}

  return null;
}

self.addEventListener('fetch', event => {
  const req = event.request;
  // navigation requests: try cache, then network, then html fallback
  if (req.mode === 'navigate') {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      const cached = await cache.match(req);
      if (cached) return cached;

      const networkResp = await fetchWithHtmlFallback(req) || await fetch(req).catch(()=>null);
      if (networkResp && networkResp.ok) {
        // cache page copy
        cache.put(req, networkResp.clone()).catch(()=>{});
        return networkResp;
      }

      // final fallback to cached index
      const indexCache = await cache.match('/index.html');
      return indexCache || new Response('Offline', { status: 503, statusText: 'Offline' });
    })());
    return;
  }

  // For other requests, respond from cache then network
  event.respondWith(
    caches.match(req).then(cached => cached || fetch(req).then(resp => {
      // optionally cache new GET requests for assets
      if (req.method === 'GET' && resp && resp.ok) {
        caches.open(CACHE_NAME).then(c => c.put(req, resp.clone()));
      }
      return resp;
    }).catch(()=> cached))
  );
});
