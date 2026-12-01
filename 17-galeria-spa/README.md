# 17. Galería SPA con compresor

![Compresor, una galería en grises con un solo acento azul: a la izquierda el menú y lo que ahorraste, al centro la tabla de fotos con su peso original, su peso en WebP y cuánto ahorra cada una, y a la derecha la Plaza de Armas del Cusco partida en dos, el original y la WebP, con la calidad, los pesos y el botón para descargarla](captura.png)

Una galería de fotos que es una sola página: tiene su **propio router**, con direcciones como `#/todas/cusco` o `#/favoritas`, y anima el paso de una página a otra con **View Transitions**. Las fotos se comprimen a WebP **en tu navegador**, en un Web Worker, sin subirse a ningún lado. Puedes comparar el antes y el después con una línea que se arrastra, mover la calidad y ver el cambio en vivo, y descargar el resultado.

Trae diez fotos de ejemplo, JPEG grandes como los de una cámara, y puedes soltar las tuyas.

- **Nivel:** Avanzado
- **Guía paso a paso:** [domina-js.pages.dev/proyectos/galeria-spa](https://domina-js.pages.dev/proyectos/galeria-spa)
- **Demo:** [pruébalo en el navegador](https://domina-js-proyectos.pages.dev/17-galeria-spa/final/)

## Qué vas a usar

`fetch` y `Blob`, un router propio con `hashchange` y rutas con parámetros, `document.startViewTransition` y `view-transition-name`, un Web Worker creado desde un Blob, `createImageBitmap`, `OffscreenCanvas` y `convertToBlob`, `postMessage` envuelto en promesas, `URL.createObjectURL` y `revokeObjectURL`, arrastrar y soltar con `DataTransfer`, `Intl.NumberFormat` con unidades y `localStorage`.

## Cómo abrirlo

Hay que servirlo por http: con doble clic (`file://`), el navegador no deja leer las fotos con `fetch` ni crear el Web Worker. En VS Code, instala la extensión Live Server, haz clic derecho en `index.html` y elige «Open with Live Server».

## Carpetas

- `inicial/`: el punto de partida para seguir la guía.
- `final/`: el proyecto terminado.

## Créditos

- Fotos de ejemplo: Wikimedia Commons, con licencias Creative Commons (autor y enlace de cada una en `final/fotos/CREDITOS.md`).
- Fuente: [Inter Tight](https://github.com/rsms/inter), con licencia SIL Open Font License 1.1 (ver `final/fuentes/OFL.txt`).
