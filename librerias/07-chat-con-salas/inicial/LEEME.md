# Chat con salas: el punto de partida

La página (el HTML, el CSS y app.js) ya está hecha. Tú escribes el JavaScript en `servidor.js`, `esquemas.js`, `publico/cliente-io.js`, `publico/cliente-ws.js`, `registro.js` y `servidor.test.js`, paso a paso,
siguiendo la guía: https://domina-js.pages.dev/librerias/chat-con-salas

Así queda cuando lo terminas: la carpeta `final/` del proyecto terminado. No tiene demo en línea, porque
es un servidor: corre en tu computadora.

Cada paso tiene su lugar en su archivo, entre `// PASO n` y `// FIN PASO n`.

Este proyecto es un servidor de Node con librerías: necesitas Node 22.13 o más nuevo. Desde esta
carpeta, en una terminal, corre `npm install` (una sola vez) y después:

- `npm run dev`: arranca el servidor en http://localhost:3000, lo reinicia cada vez que guardas y
  muestra el registro de pino con colores (pino-pretty).
- `npm test`: corre las pruebas del servidor con node:test.
