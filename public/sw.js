const STATIC_CACHE = 'trendora-static-v1';
const IMAGE_CACHE = 'trendora-images-v1';
const IMAGE_CACHE_LIMIT = 80;
const APP_SHELL = new URL('./', self.registration.scope).href;
const IMAGE_HOSTS = new Set(['images.unsplash.com']);
const FONT_HOSTS = new Set(['fonts.googleapis.com', 'fonts.gstatic.com']);

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(STATIC_CACHE);
    try { await cache.add(APP_SHELL); } catch { /* The next navigation can fill the shell cache. */ }
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keep = new Set([STATIC_CACHE, IMAGE_CACHE]);
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith('trendora-') && !keep.has(key)).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

async function remember(cacheName, request, response, limit) {
  if (!response.ok && response.type !== 'opaque') return response;
  const cache = await caches.open(cacheName);
  await cache.put(request, response.clone());
  if (limit) {
    const keys = await cache.keys();
    await Promise.all(keys.slice(0, Math.max(0, keys.length - limit)).map(key => cache.delete(key)));
  }
  return response;
}

async function cacheFirst(request, cacheName, limit) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  return remember(cacheName, request, response, limit);
}

async function networkFirstNavigation(request) {
  try {
    const response = await fetch(request);
    if (response.ok) await remember(STATIC_CACHE, APP_SHELL, response.clone());
    return response;
  } catch {
    const cached = await caches.match(APP_SHELL);
    return cached || new Response('You are offline. Reconnect to load TRENDORA.', {
      status: 503,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });
  }
}

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin === self.location.origin) {
    if (url.pathname.includes('/api/')) return;
    if (url.pathname.includes('/assets/')) {
      event.respondWith(cacheFirst(request, STATIC_CACHE));
      return;
    }
    if (request.mode === 'navigate') {
      event.respondWith(networkFirstNavigation(request));
      return;
    }
    if (url.pathname.endsWith('/trendora-mark.svg')) {
      event.respondWith(cacheFirst(request, STATIC_CACHE));
    }
    return;
  }

  if (request.destination === 'image' && IMAGE_HOSTS.has(url.hostname)) {
    event.respondWith(cacheFirst(request, IMAGE_CACHE, IMAGE_CACHE_LIMIT));
    return;
  }
  if ((request.destination === 'style' || request.destination === 'font') && FONT_HOSTS.has(url.hostname)) {
    event.respondWith((async () => {
      const cache = await caches.open(STATIC_CACHE);
      try {
        const response = await fetch(request);
        return await remember(STATIC_CACHE, request, response);
      } catch {
        return (await cache.match(request)) || Response.error();
      }
    })());
  }
});
