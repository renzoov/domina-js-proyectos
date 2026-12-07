# Importador de contactos: el punto de partida

El HTML, el CSS, los datos de ejemplo y las pruebas ya están hechos. Tú escribes el código en `src/esquema.ts`, `src/exportar.ts`, `src/ids.ts`, `src/lector.ts`, `src/main.ts`, `src/socios.ts` y `src/vista.ts`, paso a paso,
siguiendo la guía: https://domina-js.pages.dev/librerias/importador-de-contactos

Así queda cuando lo terminas: https://domina-js-proyectos.pages.dev/librerias/01-importador-de-contactos/final/

Cada paso tiene su lugar en su archivo, entre `// PASO n` y `// FIN PASO n`.
Además, desde el paso 6, cada paso agrega unas líneas en `src/main.ts`, que junta todo: la guía te dice cuáles.

Este proyecto se arma con Vite y está escrito en TypeScript: necesitas Node 20.19 o más nuevo.
Desde esta carpeta, en una terminal, corre `npm install` (una sola vez) y después:

- `npm run dev`: abre la app en http://localhost:5173 y la recarga cada vez que guardas.
- `npm test`: corre las pruebas de Vitest (los archivos `.test.ts`, que ya están hechos).
- `npm run revisar`: revisa los tipos (tsc) y el estilo (ESLint), y corre las pruebas.
- `npm run build` y `npm run preview`: arman la versión final en `dist/` y la muestran.
