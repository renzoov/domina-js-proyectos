// El Service Worker de Chamba: guarda la app en la caché del navegador para que abra sin internet.
// Está en public/ porque Vite copia esa carpeta tal cual: así el archivo se llama sw.js también
// después de npm run build, y es JavaScript (el navegador lo carga solo, sin pasar por Vite).

// PASO 13: que funcione sin conexión
// Al instalarse (install), el Service Worker guarda la página y las fotos. Vite le pone a cada
// archivo suyo un nombre con su huella («index-3f9a1c.js»), así que esos no se pueden escribir de
// antemano: se guardan la primera vez que se piden. Para cada pedido (fetch): la página se busca
// primero en la red y, sin conexión, en la caché; lo demás sale de la caché si ya está ahí.
// Al activarse una versión nueva (activate), se borran las cachés viejas.

// Tu código va aquí

// FIN PASO 13
