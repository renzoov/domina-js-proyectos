// ─────────────────────────────────────────────────────────────
// El Service Worker de la Bitácora de paseos. Este archivo ya viene hecho:
// el paso 12 de la guía lo registra y explica cada parte.
//
// Un Service Worker es un script que el navegador corre aparte de la página.
// Se pone en el medio de cada pedido que hace la página, y puede contestarlo
// desde una caché. Así la aplicación abre aunque no haya conexión.
// ─────────────────────────────────────────────────────────────

// Si cambias algún archivo, sube la versión: así se arma una caché nueva
const CACHE = 'bitacora-v1';

const ARCHIVOS = [
  './',
  'index.html',
  'estilos.css',
  'app.js',
  'manifest.webmanifest',
  'iconos/icono-192.png',
  'iconos/icono-512.png',
  'fuentes/space-grotesk-latin.woff2',
  'fotos/costa-verde.jpg',
  'fotos/kennedy.jpg',
  'fotos/punta-hermosa.jpg',
  'fotos/lima.jpg',
];

// install: la primera vez, guarda todos los archivos en la caché
self.addEventListener('install', (evento) => {
  evento.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(ARCHIVOS)));
});

// activate: borra las cachés de versiones anteriores
self.addEventListener('activate', (evento) => {
  evento.waitUntil(
    caches.keys().then((claves) => Promise.all(claves.filter((clave) => clave !== CACHE).map((clave) => caches.delete(clave)))),
  );
});

// fetch: contesta desde la caché y, si no está ahí, va a la red
self.addEventListener('fetch', (evento) => {
  if (evento.request.method !== 'GET') return;
  evento.respondWith(caches.match(evento.request).then((guardada) => guardada ?? fetch(evento.request)));
});
