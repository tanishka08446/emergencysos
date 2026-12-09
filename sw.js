/* ========================================================
   AURA — Service Worker (Offline PWA Support)
   Caches all app assets for offline access

   NOTE: All paths are resolved relative to this SW file's own URL
   so the app works correctly on BOTH localhost AND GitHub Pages
   (where the app lives at /emergencysos/ instead of /).
   ======================================================== */

const CACHE_VERSION = 'aura-v5';

// Detect the base path dynamically from the SW's own location
// e.g. on GitHub Pages: https://tanishka08446.github.io/emergencysos/sw.js
//      → BASE = '/emergencysos/'
// on localhost: http://localhost:5173/sw.js
//      → BASE = '/'
const BASE = self.location.pathname.replace(/sw\.js$/, '');

const ASSETS = [
    BASE,
    BASE + 'index.html',
    BASE + 'index.css',
    BASE + 'app.js',
    BASE + 'sound-detector.js',
    BASE + 'alarm.js',
    BASE + 'alert.js',
    BASE + 'firebase-config.js',
    BASE + 'hospital-data.js',
    BASE + 'police-data.js',
    BASE + 'road-accidents.js',
    BASE + 'manifest.json',
    BASE + 'icons/icon-192.png',
    BASE + 'icons/icon-512.png'
];

// Install: Pre-cache all critical assets
self.addEventListener('install', event => {
    event.waitUntil(
        caches.open(CACHE_VERSION)
            .then(cache => cache.addAll(ASSETS))
            .then(() => self.skipWaiting())
    );
});

// Activate: Clean up old caches and take control immediately
self.addEventListener('activate', event => {
    event.waitUntil(
        caches.keys().then(keys =>
            Promise.all(
                keys.filter(k => k !== CACHE_VERSION).map(k => caches.delete(k))
            )
        ).then(() => self.clients.claim())
    );
});

// Fetch: Network-first for HTML (always fresh), cache-first for assets
self.addEventListener('fetch', event => {
    // Skip non-GET and chrome-extension requests
    if (event.request.method !== 'GET') return;
    if (event.request.url.startsWith('chrome-extension')) return;
    // Skip cross-origin requests (APIs, fonts, etc.)
    if (!event.request.url.startsWith(self.location.origin)) return;

    const isHTML = event.request.headers.get('accept')?.includes('text/html');

    if (isHTML) {
        // Network-first for HTML pages: always try to get the latest version
        event.respondWith(
            fetch(event.request)
                .then(response => {
                    if (response.status === 200) {
                        const clone = response.clone();
                        caches.open(CACHE_VERSION).then(cache => cache.put(event.request, clone));
                    }
                    return response;
                })
                .catch(() => caches.match(BASE + 'index.html'))
        );
    } else {
        // Cache-first for all other assets (JS, CSS, images)
        event.respondWith(
            caches.match(event.request).then(cached => {
                if (cached) return cached;
                return fetch(event.request).then(response => {
                    if (response.status === 200) {
                        const clone = response.clone();
                        caches.open(CACHE_VERSION).then(cache => cache.put(event.request, clone));
                    }
                    return response;
                });
            })
        );
    }
});
