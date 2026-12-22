// IRONFORM service worker: lets the app open offline. The page itself is fetched fresh when online,
// so a new version on GitHub Pages reaches every phone. Sync requests to Google are never touched.
const CACHE = 'ironform-v34-3';
const MPCACHE = 'ironform-mp-1400';
const VOICECACHE = 'ironform-voice-1'; // recorded voice clips: names never change, so they are kept across app versions
// Cleanup below touches only caches named ironform-*, so other apps on bryan829bc.github.io keep their offline copies.
const CORE = ['./', './index.html', './config.js', './manifest.webmanifest', './icons/icon-180.png', './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('ironform-') && k !== CACHE && k !== MPCACHE && k !== VOICECACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || /(^|\.)google(usercontent)?\.com$/.test(url.hostname)) return;
  if (url.origin === location.origin && /\/(vendor|voice)\//.test(url.pathname) && !/clips\.json$/.test(url.pathname)) {
    // 3D library and recorded voice clips: saved copy first (they never change under the same name)
    e.respondWith(caches.open(/\/voice\//.test(url.pathname) ? VOICECACHE : CACHE).then(c => c.match(req).then(hit => hit || fetch(req).then(r => { if (r.ok) c.put(req, r.clone()); return r; }))));
    return;
  }
  if (req.mode === 'navigate' || url.origin === location.origin) {
    // page and own files: network first, fall back to the saved copy when offline
    e.respondWith(fetch(req).then(r => { if (r.ok) { const cp = r.clone(); caches.open(CACHE).then(c => c.put(req, cp)); } return r; })
      .catch(() => caches.match(req).then(r => r || caches.match('./index.html'))));
    return;
  }
  if (/@mediapipe\/tasks-vision@|\/mediapipe-models\//.test(url.href)) {
    // pose-tracking engine and model: fixed versions, so the saved copy is used and never downloaded twice
    e.respondWith(caches.open(MPCACHE).then(c => c.match(req).then(hit => hit || fetch(req).then(r => { if (r.ok) c.put(req, r.clone()); return r; }))));
    return;
  }
  if (/cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com/.test(url.hostname)) {
    // pose-tracking library and fonts: saved copy first, refreshed in the background
    e.respondWith(caches.open(CACHE).then(c => c.match(req).then(hit => {
      const net = fetch(req).then(r => { if (r && (r.ok || r.type === 'opaque')) c.put(req, r.clone()); return r; }).catch(() => hit);
      return hit || net;
    })));
  }
});
