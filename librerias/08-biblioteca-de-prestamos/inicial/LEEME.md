# Biblioteca de préstamos: el punto de partida

La página (el HTML, el CSS y app.js) ya está hecha. Tú escribes el JavaScript en `servidor.js`, `prisma/schema.prisma` y `prisma/semilla.js`, paso a paso,
siguiendo la guía: https://domina-js.pages.dev/librerias/biblioteca-de-prestamos

Así queda cuando lo terminas: la carpeta `final/` del proyecto terminado. No tiene demo en línea, porque
es un servidor: corre en tu computadora.

Cada paso tiene su lugar en su archivo, entre `// PASO n` y `// FIN PASO n`.

Este proyecto es un servidor de Node con librerías: necesitas Node 22.18 o más nuevo. Desde esta
carpeta, en una terminal, corre `npm install` (una sola vez) y después:

- `npm run dev`: arranca el servidor en http://localhost:3000 y lo reinicia cada vez que guardas.
- `npm run studio`: abre Prisma Studio, para ver y editar las tablas de la base en el navegador.

La base de datos todavía no existe: la creas tú con Prisma, desde el paso 2 (la guía te dice qué correr).
