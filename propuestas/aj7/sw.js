/* La app del móvil (instalar.js). crear.py lo copia como «sw.js» junto a la tienda, con la huella de «sin-conexion.html».
   Solo toca las páginas: siempre pide la última a la tienda y, si no hay conexión, enseña «Sin conexión». No guarda productos, precios, cuentas ni pagos,
   y no ve las llamadas al servidor ni al banco: la app enseña lo mismo que la web en cada momento. */
const GUARDA = 'app-aj7-85f0e619'; const SIN = 'sin-conexion.html';
self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(caches.open(GUARDA).then((c) => c.add(new Request(SIN, { cache: 'reload' })))); });
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('app-aj7-') && k !== GUARDA).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => { const r = e.request; if (r.mode !== 'navigate' || r.method !== 'GET') return;
  e.respondWith(fetch(r, { cache: 'no-cache' }).catch(async () => (await caches.match(SIN)) || Response.error())); });
