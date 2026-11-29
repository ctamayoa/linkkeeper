// Guarda el esqueleto de la app para que abra sin internet. Las llamadas al
// backend (otro dominio) no pasan por aquí ni se guardan.
'use strict';

const CACHE = 'linkkeeper-v1';
const ARCHIVOS = [
  './', 'index.html', 'app.js', 'styles.css', 'manifest.json',
  'icons/icon-192.png', 'icons/icon-512.png',
];

self.addEventListener('install', (evento) => {
  evento.waitUntil(
    caches.open(CACHE).then((c) => c.addAll(ARCHIVOS)).then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (evento) => {
  // Solo se borran cachés propias: el dominio se comparte con otras páginas.
  evento.waitUntil(
    caches.keys()
      .then((claves) => Promise.all(claves
        .filter((k) => k.startsWith('linkkeeper-') && k !== CACHE)
        .map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (evento) => {
  const pedido = evento.request;
  const url = new URL(pedido.url);
  if (pedido.method !== 'GET' || url.origin !== self.location.origin) return;

  // Se quita la consulta: así el link compartido no viaja al servidor de la página.
  url.search = '';
  const clave = url.href;
  if (!ARCHIVOS.some((a) => new URL(a, self.location.href).href === clave)) return;

  // Primero la red, para recibir actualizaciones; sin internet, la copia guardada.
  evento.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const r = await fetch(clave, { cache: 'no-cache' });
      if (r.ok) await cache.put(clave, r.clone());
      return r;
    } catch (err) {
      const guardada = await cache.match(clave);
      if (guardada) return guardada;
      throw err;
    }
  })());
});
