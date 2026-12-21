// 波子棋 moved to https://bryan829bc.github.io/chinese-checkers/. This worker only removes the old offline copy kept for this old address,
// then switches itself off. It leaves the new address's saved copies alone.
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k.indexOf('chinese-checkers-') === 0; }).map(function (k) {
      return caches.open(k).then(function (c) {
        return c.keys().then(function (reqs) {
          return Promise.all(reqs.filter(function (r) { return r.url.indexOf('/ironform-family/chinese-checkers/') !== -1; })
            .map(function (r) { return c.delete(r); }));
        });
      });
    }));
  }).then(function () { return self.registration.unregister(); }));
});
