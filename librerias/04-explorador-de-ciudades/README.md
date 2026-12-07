# 4. Explorador de ciudades

![El explorador: un mapa oscuro de España y el Mediterráneo, con Barcelona marcada en amarillo. Arriba, el buscador grande dice «barselona», y debajo está la ficha de Barcelona con el botón «Guardada» y la nota «Escribiste una «s» donde va una «c», y Fuse.js igual la encontró». Abajo, las ciudades guardadas (Lima, Cusco, Kioto, Lisboa, Barcelona) y el panel «Bajo el capó» con la última búsqueda de Fuse.js y la última operación de idb](captura.png)

Un mapa donde **«barselona» encuentra Barcelona**. Escribes el nombre de una ciudad, aunque sea con errores, y **Fuse.js** encuentra las que más se parecen, con las letras que coinciden marcadas. Al elegir una, el mapa de **Leaflet** vuela hasta ella. Las favoritas se guardan en IndexedDB con **idb**, y siguen ahí al volver.

- **Nivel:** Intermedio
- **Guía paso a paso:** [domina-js.pages.dev/librerias/explorador-de-ciudades](https://domina-js.pages.dev/librerias/explorador-de-ciudades)
- **Demo:** [domina-js-proyectos.pages.dev/librerias/04-explorador-de-ciudades/final/](https://domina-js-proyectos.pages.dev/librerias/04-explorador-de-ciudades/final/)

## Qué vas a usar

- **Leaflet**, para el mapa: las teselas de OpenStreetMap, marcadores hechos con CSS y `flyTo`.
- **Fuse.js**, para buscar con errores: el `threshold`, el parecido de cada resultado y qué letras coinciden.
- **idb**, para guardar en IndexedDB con promesas: un almacén, un índice y `upgrade()`.
- El patrón *combobox* de ARIA, para que la lista de resultados se use con el teclado y con un lector de pantalla.
- **Vite**, **TypeScript**, **Vitest** (con `fake-indexeddb`) y **ESLint**, como en los proyectos anteriores.

## Cómo abrirlo

Necesitas [Node](https://nodejs.org) 20.19 o más nuevo, e internet para ver el mapa. En una terminal, dentro de `final/` (o de `inicial/`, si sigues la guía):

```sh
npm install
npm run dev       # http://localhost:5173
```

`npm test` corre las pruebas, y `npm run build` arma la versión final en `dist/`. La demo en línea es esa carpeta.

## Carpetas

- `inicial/`: el punto de partida para seguir la guía.
- `final/`: el proyecto terminado.

## Créditos

- Mapa: © [OpenStreetMap](https://www.openstreetmap.org/copyright) y sus colaboradores, con licencia ODbL. Las teselas se usan según su [política de uso](https://operations.osmfoundation.org/policies/tiles/).
- Fuentes: [Manrope](https://github.com/googlefonts/manrope) y [JetBrains Mono](https://github.com/JetBrains/JetBrainsMono), con licencia SIL Open Font License 1.1 (ver `final/src/fuentes/`).
