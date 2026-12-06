# Acortador de enlaces: el punto de partida

El HTML y el CSS ya están hechos. Tú escribes el JavaScript en `servidor.js`, `publico/app.js` y `servidor.test.js`, paso a paso,
siguiendo la guía: https://domina-js.pages.dev/proyectos/acortador

Así queda cuando lo terminas: la carpeta `final/` del proyecto terminado. No tiene demo en línea, porque
es un servidor: corre en tu computadora.

Cada paso tiene su lugar en su archivo, entre `// PASO n` y `// FIN PASO n`.

Este proyecto es un servidor hecho con Node, sin librerías: necesitas Node 22.13 o más nuevo. Desde
esta carpeta, en una terminal, corre `npm run dev` (es `node --watch --env-file=.env servidor.js`) y abre
http://localhost:3000. La clave para entrar al panel está en el archivo `.env`.
