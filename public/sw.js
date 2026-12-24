const CACHE_NAME = 'colorly-shell-v2';
const STATIC_ASSETS = [
  '/manifest.webmanifest',
  '/favicon.ico',
  '/favicon.svg',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/maskable-512.png',
  '/icons/apple-touch-icon-180.png',
];

// The page shown without a connection. It is public and holds nobody's data: the lists it shows are read from the device's
// own storage (src/features/offline). No other page and no API answer is ever cached.
const OFFLINE_CACHE = 'colorly-offline-v1';
const LOCALES = ['en', 'es'];
const offlinePath = (locale) => `/${locale}/offline`;

/** Saves the offline page in each language with the scripts and styles it needs, so it opens after a deploy too. */
async function saveOfflinePages() {
  const pages = await caches.open(OFFLINE_CACHE);
  const assets = await caches.open(CACHE_NAME);
  for (const locale of LOCALES) {
    const page = await fetch(offlinePath(locale), { credentials: 'omit', cache: 'no-store' });
    if (!page.ok || page.redirected) continue;
    const html = await page.clone().text();
    const files = new Set((html.match(/static\/[\w./~%-]+\.(?:js|css|woff2)/g) ?? []).map((file) => `/_next/${file}`));
    await Promise.all([...files].map(async (file) => (await assets.match(file)) ?? assets.add(file)));
    await pages.put(offlinePath(locale), page);
  }
}

/** No connection: the offline page in the language of the address, or the browser's own error when it is not saved yet. */
async function offlineAnswer(url) {
  const [, first] = url.pathname.split('/');
  const path = offlinePath(LOCALES.includes(first) ? first : LOCALES[0]);
  const page = await caches.match(path, { cacheName: OFFLINE_CACHE });
  if (!page) return Response.error();
  // Redirected, so the page's own address matches what it shows.
  return url.pathname === path ? page : Response.redirect(path);
}

self.addEventListener('message', (event) => {
  if (event.data === 'save-offline-pages') event.waitUntil(saveOfflinePages().catch(() => {}));
});

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(STATIC_ASSETS))
      .then(() => saveOfflinePages().catch(() => {}))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME && k !== OFFLINE_CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  // Never intercept auth or API endpoints.
  if (url.pathname.startsWith('/api/')) return;

  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).catch(() => offlineAnswer(url)));
    return;
  }

  const isStaticAsset =
    url.pathname.startsWith('/_next/static/') ||
    url.pathname.startsWith('/icons/') ||
    url.pathname === '/manifest.webmanifest' ||
    url.pathname === '/favicon.ico' ||
    url.pathname === '/favicon.svg';

  if (isStaticAsset) {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ||
          fetch(request).then((response) => {
            if (response.ok) {
              const copy = response.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
            }
            return response;
          }),
      ),
    );
  }
});
