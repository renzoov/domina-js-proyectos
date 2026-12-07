# Explorador de ciudades: el proyecto terminado

Un mapa donde «barselona» encuentra Barcelona: escribes el nombre de una ciudad, aunque sea con errores, y el mapa vuela hasta ella. Las ciudades que guardas quedan en el navegador. Usa tres librerías: **Leaflet** (el mapa), **Fuse.js** (buscar con errores) e **idb** (guardar en IndexedDB). Está escrito en **TypeScript** y se arma con **Vite**. Necesitas Node 20.19 o más nuevo (`node --version` te lo dice). Dentro de esta carpeta:

```sh
npm install        # una sola vez: baja las librerías, Vite, TypeScript, Vitest y ESLint a node_modules/
npm run dev        # abre la app en http://localhost:5173 y la recarga cada vez que guardas
npm test           # las pruebas de Vitest (src/*.test.ts)
npm run revisar    # tipos (tsc), estilo (ESLint) y pruebas, todo junto
npm run build      # arma la versión final en dist/
```

Para probarlo:

1. Corre `npm run dev`. El mapa necesita internet: las imágenes vienen de OpenStreetMap.
2. Escribe `barselona`. Aparecen las dos Barcelona, Barcelos y Marsella, con las letras que coinciden en amarillo y la que no, en rojo.
3. Con ↓ y ↑ cambias la marcada, y con Enter la eliges: el mapa vuela hasta ella y la nota explica el error.
4. Toca «Guardar»: Barcelona se suma a las guardadas de abajo y aparece como un punto blanco en el mapa. Recarga la página: sigue ahí.
5. Abajo a la derecha, «Bajo el capó» dice qué le pidió la app a cada librería y cuánto tardó. Cambia la tolerancia y vuelve a escribir.
6. En las DevTools, en *Application → IndexedDB → explorador → favoritas*, están las ciudades guardadas.

El código está en `src/`, ordenado como la guía: cada parte va entre `// PASO n` y `// FIN PASO n`, y `main.ts` junta todo.

Guía paso a paso: https://domina-js.pages.dev/librerias/explorador-de-ciudades

## Lo que no hace

- Busca solo entre las 84 ciudades de `src/ciudades.ts`: no le pregunta a ningún servicio de internet.
- No calcula rutas ni distancias.
- Las favoritas viven en este navegador: no se sincronizan con otro.
