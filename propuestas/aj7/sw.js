// Se quita solo: retira lo que esta dirección dejó guardado en el navegador. Se puede borrar a partir de abril de 2027.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('app-aj7-')).map((k) => caches.delete(k)))).then(() => self.registration.unregister())));
