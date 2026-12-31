/* تسجيل Service Worker */
if ('serviceWorker' in navigator &&
    (location.protocol === 'https:' || location.protocol === 'http:')) {
    window.addEventListener('load', function(){
        navigator.serviceWorker.register('./sw.js', {scope: './'})
            .then(function(reg){ console.log('[SW] Registered:', reg.scope); })
            .catch(function(err){ console.log('[SW] Failed:', err); });
    });
}

/* legacy blob sw - disabled
        var swCode = `// منصة القصبى - Service Worker v2.0

const CACHE_NAME = 'elkasaby-v2';

const STATIC_ASSETS = [
  '/',
  '/index.html',
  '/manifest.json',
  'https://cdnjs.cloudflare.com/ajax/libs/tailwindcss/2.2.19/tailwind.min.css',
  'https://giscus.app/client.js'
];

// ── Install: cache all static assets ──────────────
self.addEventListener('install', function(e) {
  e.waitUntil(
    caches.open(CACHE_NAME).then(function(cache) {
      console.log('[SW] Caching static assets');
      return cache.addAll(STATIC_ASSETS.map(url => new Request(url, {mode: 'no-cors'})));
    }).then(function() {
      return self.skipWaiting();
    })
  );
});

// ── Activate: clean old caches ────────────────────
self.addEventListener('activate', function(e) {
  e.waitUntil(
    caches.keys().then(function(keys) {
      return Promise.all(
        keys.filter(function(k) { return k !== CACHE_NAME; })
            .map(function(k) {
              console.log('[SW] Deleting old cache:', k);
              return caches.delete(k);
            })
      );
    }).then(function() {
      return self.clients.claim();
    })
  );
});

// ── Fetch: Cache-First for static, Network-First for API ──
self.addEventListener('fetch', function(e) {
  var url = e.request.url;

  // Skip non-GET and chrome-extension
  if (e.request.method !== 'GET') return;
  if (url.startsWith('chrome-extension')) return;

  // API calls (counterapi) — Network first, no cache
  if (url.includes('counterapi.dev')) {
    e.respondWith(
      fetch(e.request).catch(function() {
        return new Response('{}', {headers: {'Content-Type': 'application/json'}});
      })
    );
    return;
  }

  // PDF files — Cache first
  if (url.endsWith('.pdf')) {
    e.respondWith(
      caches.match(e.request).then(function(cached) {
        if (cached) return cached;
        return fetch(e.request).then(function(response) {
          if (response && response.status === 200) {
            var clone = response.clone();
            caches.open(CACHE_NAME).then(function(cache) { cache.put(e.request, clone); });
          }
          return response;
        });
      })
    );
    return;
  }

  // HTML/CSS/JS — Stale-while-revalidate
  e.respondWith(
    caches.match(e.request).then(function(cached) {
      var fetchPromise = fetch(e.request).then(function(response) {
        if (response && response.status === 200) {
          var clone = response.clone();
          caches.open(CACHE_NAME).then(function(cache) { cache.put(e.request, clone); });
        }
        return response;
      }).catch(function() {
        // If network fails and we have cache, return it
        if (cached) return cached;
        // Return offline fallback for HTML requests
        if (e.request.headers.get('accept') && e.request.headers.get('accept').includes('text/html')) {
          return caches.match('/index.html');
        }
      });
      // Return cached immediately, update in background
      return cached || fetchPromise;
    })
  );
});

// ── Background Sync for downloads tracking ────────
self.addEventListener('sync', function(e) {
  if (e.tag === 'sync-downloads') {
    console.log('[SW] Background sync: downloads');
  }
});

// ── Push Notifications (future) ───────────────────
self.addEventListener('push', function(e) {
  if (!e.data) return;
  var data = e.data.json();
  e.waitUntil(
    self.registration.showNotification(data.title || 'منصة القصبى', {
      body: data.body || 'تم إضافة مواصفة جديدة',
      icon: '/images/elkasaby_logo.png',
      badge: '/images/elkasaby_logo.png',
      dir: 'rtl',
      lang: 'ar',
      vibrate: [100, 50, 100],
      data: { url: data.url || '/' }
    })
  );
});

self.addEventListener('notificationclick', function(e) {
  e.notification.close();
  e.waitUntil(clients.openWindow(e.notification.data.url || '/'));
});
`;
*/

