// Rend le jeu jouable hors ligne. Changer VERSION à chaque mise à jour des fichiers.
const PREFIX = 'depart-aux-feux-', VERSION = PREFIX + '1';
const FILES = ['./', 'manifest.webmanifest', 'fonts/saira-500.woff2', 'fonts/saira-600.woff2', 'fonts/saira-800.woff2', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  // ne supprime que les anciens caches de ce jeu
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith(PREFIX) && k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  if (r.mode === 'navigate') {
    // la page : le réseau d'abord pour avoir la dernière version, sinon la copie locale
    e.respondWith(fetch(r).then(res => {
      if (res.ok) { const copy = res.clone(); e.waitUntil(caches.open(VERSION).then(c => c.put('./', copy))); return res; }
      return caches.match('./').then(m => m || res);
    }).catch(() => caches.match('./')));
    return;
  }
  e.respondWith(caches.match(r).then(m => m || fetch(r)));
});
