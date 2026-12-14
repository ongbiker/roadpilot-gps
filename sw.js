// Service worker:
//  - app files: network-first (so updates reach the phone), cache fallback when offline
//  - map assets (tiles, style, fonts, sprites, map library): cache-first, filled while browsing
//    or by the in-app "Download this area" button
const SHELL = 'rp-shell-v2';
const TILES = 'rp-tiles-v1';
const SHELL_FILES = ['./', './index.html', './manifest.json'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(SHELL).then(c => c.addAll(SHELL_FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('rp-shell-') && k !== SHELL).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  const isMapAsset = /openfreemap\.org|unpkg\.com/.test(url.host);
  const isShell = url.origin === location.origin;

  if (isShell) {
    e.respondWith(
      fetch(e.request).then(res => {
        if (res.ok) { const copy = res.clone(); caches.open(SHELL).then(c => c.put(e.request, copy)); }
        return res;
      }).catch(() => caches.match(e.request))
    );
  } else if (isMapAsset) {
    e.respondWith(
      caches.match(e.request).then(hit => hit || fetch(e.request).then(res => {
        if (res.ok) { const copy = res.clone(); caches.open(TILES).then(c => c.put(e.request, copy)); }
        return res;
      }))
    );
  }
});
