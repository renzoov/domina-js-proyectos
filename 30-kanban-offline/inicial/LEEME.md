# Kanban offline: el punto de partida

El HTML, el CSS, los datos de ejemplo y las pruebas ya están hechos. Tú escribes el código en `src/tipos.ts`, `public/sw.js`, `src/almacen.ts`, `src/archivo.ts`, `src/arrastre.ts`, `src/componentes/chamba-tarea.ts`, `src/fechas.ts`, `src/main.ts`, `src/sincronia.ts`, `src/tablero.ts` y `src/vista.ts`, paso a paso,
siguiendo la guía: https://domina-js.pages.dev/proyectos/kanban-offline

Así queda cuando lo terminas: https://domina-js-proyectos.pages.dev/30-kanban-offline/final/

Cada paso tiene su lugar en su archivo, entre `// PASO n` y `// FIN PASO n`.
Además, desde el paso 4, cada paso agrega unas líneas en `src/main.ts`, que junta todo: la guía te dice cuáles.

Este proyecto se arma con Vite y está escrito en TypeScript: necesitas Node 20.19 o más nuevo.
Desde esta carpeta, en una terminal, corre `npm install` (una sola vez) y después:

- `npm run dev`: abre la app en http://localhost:5173 y la recarga cada vez que guardas.
- `npm test`: corre las pruebas de Vitest (los archivos `.test.ts`, que ya están hechos).
- `npm run revisar`: revisa los tipos (tsc) y el estilo (ESLint), y corre las pruebas.
- `npm run build` y `npm run preview`: arman la versión final en `dist/` y la muestran. Ahí funciona
  el Service Worker: puedes probar la app sin conexión e instalarla.
