/**
 * Blood Connect Platform — Service Worker
 * Author: Narendra Krishnan K S (AIML)
 * PWA offline support with cache-first strategy for static assets
 */

const CACHE_NAME   = 'blood-connect-v1.2';
const OFFLINE_URL  = '/offline.html';

const STATIC_ASSETS = [
  '/',
  '/index.html',
  '/request.html',
  '/requests.html',
  '/compatibility.html',
  '/guide.html',
  '/faq.html',
  '/stories.html',
  '/contact.html',
  '/privacy.html',
  '/terms.html',
  '/offline.html',
  '/css/style.css',
  '/js/app.js',
  '/js/api.js',
  '/js/search.js',
  '/js/dashboard.js',
  '/manifest.json',
];

/* ── Install ─────────────────────────────────────────────── */
self.addEventListener('install', event => {
  console.log('[SW] Installing Blood Connect Service Worker');
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => {
      console.log('[SW] Caching static assets');
      return cache.addAll(STATIC_ASSETS.map(url => new Request(url, { cache: 'reload' })));
    }).then(() => self.skipWaiting())
  );
});

/* ── Activate ────────────────────────────────────────────── */
self.addEventListener('activate', event => {
  console.log('[SW] Activating Blood Connect Service Worker');
  event.waitUntil(
    caches.keys().then(cacheNames =>
      Promise.all(
        cacheNames.filter(name => name !== CACHE_NAME)
          .map(name => { console.log('[SW] Deleting old cache:', name); return caches.delete(name); })
      )
    ).then(() => self.clients.claim())
  );
});

/* ── Fetch ───────────────────────────────────────────────── */
self.addEventListener('fetch', event => {
  const { request } = event;
  const url = new URL(request.url);

  // Skip non-GET and cross-origin (API) requests
  if (request.method !== 'GET') return;
  if (url.origin !== self.location.origin) return;

  // API calls — network first, no cache fallback (live data)
  if (url.href.includes('script.google') || url.href.includes('googleapis')) {
    event.respondWith(
      fetch(request).catch(() => new Response(JSON.stringify([]), {
        headers: { 'Content-Type': 'application/json' }
      }))
    );
    return;
  }

  // Static assets — cache first, then network
  event.respondWith(
    caches.match(request).then(cached => {
      if (cached) return cached;

      return fetch(request).then(response => {
        if (!response || response.status !== 200 || response.type === 'opaque') return response;
        const responseClone = response.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(request, responseClone));
        return response;
      }).catch(() => {
        // Offline fallback for navigation requests
        if (request.headers.get('accept')?.includes('text/html')) {
          return caches.match(OFFLINE_URL);
        }
      });
    })
  );
});

/* ── Background Sync ─────────────────────────────────────── */
self.addEventListener('sync', event => {
  if (event.tag === 'sync-requests') {
    event.waitUntil(syncPendingRequests());
  }
});

async function syncPendingRequests() {
  console.log('[SW] Background sync: checking for pending requests');
  // Future: sync pending form submissions when back online
}

/* ── Push Notifications ──────────────────────────────────── */
self.addEventListener('push', event => {
  const data = event.data?.json() || {};
  const title   = data.title   || '🩸 Blood Connect Alert';
  const options = {
    body: data.body || 'A new blood request has been posted near you.',
    icon: '/icons/icon-192.png',
    badge: '/icons/badge-72.png',
    tag:   data.tag || 'blood-connect',
    data:  { url: data.url || '/' },
    vibrate: [100, 50, 100],
    actions: [
      { action: 'view', title: 'View Request' },
      { action: 'dismiss', title: 'Dismiss' }
    ]
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  if (event.action === 'view') {
    event.waitUntil(clients.openWindow(event.notification.data?.url || '/requests.html'));
  }
});
