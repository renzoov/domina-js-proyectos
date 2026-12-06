// El Service Worker de Chamba: guarda la app en la caché del navegador para que abra sin internet.
// Está en public/ porque Vite copia esa carpeta tal cual: así el archivo se llama sw.js también
// después de npm run build, y es JavaScript (el navegador lo carga solo, sin pasar por Vite).

// PASO 13: que funcione sin conexión
// Al instalarse (install), el Service Worker guarda la página y las fotos. Vite le pone a cada
// archivo suyo un nombre con su huella («index-3f9a1c.js»), así que esos no se pueden escribir de
// antemano: se guardan la primera vez que se piden. Para cada pedido (fetch): la página se busca
// primero en la red y, sin conexión, en la caché; lo demás sale de la caché si ya está ahí.
// Al activarse una versión nueva (activate), se borran las cachés viejas.
const VERSION = 'chamba-v1';
const FOTOS = ['anticuchos', 'causa', 'ceramica', 'ceviche', 'churros', 'costa-verde', 'cowork', 'marinera', 'paneton', 'pisco-sour'];

self.addEventListener('install', (evento) => {
  const lista = ['./', './manifest.webmanifest', ...FOTOS.map((f) => `./fotos/${f}.jpg`)];
  evento.waitUntil(caches.open(VERSION).then((cache) => cache.addAll(lista)));
  self.skipWaiting();
});

self.addEventListener('activate', (evento) => {
  evento.waitUntil(
    caches.keys().then((nombres) => Promise.all(nombres.filter((n) => n !== VERSION).map((n) => caches.delete(n)))),
  );
  self.clients.claim();
});

async function primeroLaRed(pedido) {
  const cache = await caches.open(VERSION);
  try {
    const respuesta = await fetch(pedido);
    if (respuesta.ok) cache.put(pedido, respuesta.clone());
    return respuesta;
  } catch {
    return (await cache.match(pedido)) ?? (await cache.match('./'));
  }
}

async function primeroLaCache(pedido) {
  const guardada = await caches.match(pedido);
  if (guardada) return guardada;
  const respuesta = await fetch(pedido);
  if (respuesta.ok) (await caches.open(VERSION)).put(pedido, respuesta.clone());
  return respuesta;
}

self.addEventListener('fetch', (evento) => {
  const { request } = evento;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;
  evento.respondWith(request.mode === 'navigate' ? primeroLaRed(request) : primeroLaCache(request));
});
// FIN PASO 13
