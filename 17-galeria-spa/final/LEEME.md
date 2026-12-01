# Galería SPA con compresor: el proyecto terminado

Ábrelo con un servidor local (en VS Code, la extensión Live Server): con doble clic, el navegador no deja leer las fotos de ejemplo con `fetch` ni crear el Web Worker que las comprime.

- **La lista:** cada foto con su peso original, su peso en WebP y cuánto ahorra. Las diez fotos de ejemplo se comprimen solas al abrir la página.
- **Las rutas:** «Todas las fotos», «Favoritas» y «Subir» son páginas con su propia dirección (`#/todas`, `#/favoritas`, `#/subir`), y cada foto también (`#/todas/cusco`). El botón «atrás» del navegador funciona.
- **El antes y el después:** arrastra la línea sobre la foto grande (o usa las flechas del teclado) para comparar el original con la versión comprimida.
- **Calidad:** muévela y la foto se vuelve a comprimir mientras arrastras.
- **Subir:** suelta tus fotos en la zona de abajo, o en la página «Subir». No salen de tu computadora.
- **Favoritas y Descargar:** marca las que te gustan (se guardan en localStorage) y descarga la versión comprimida.

Si tu navegador no sabe crear WebP (Safari), las fotos se comprimen en JPEG, y la página lo avisa.

El código está en `app.js`, ordenado como la guía: cada parte va entre `// PASO n` y `// FIN PASO n`.

Guía paso a paso: https://domina-js.pages.dev/proyectos/galeria-spa
Demo en línea: https://domina-js-proyectos.pages.dev/17-galeria-spa/final/

## Llévalo más lejos

- **Guardar las fotos subidas** en IndexedDB, como los paseos del proyecto 16, para que sigan ahí al recargar.
- **Varios Workers a la vez:** con `navigator.hardwareConcurrency`, reparte la cola entre varios.
- **AVIF:** prueba `type: 'image/avif'` en `convertToBlob` y compara los pesos.
- **Descargar todo en un zip**, con el formato zip escrito a mano o con una librería.

Fotos de ejemplo: Wikimedia Commons, créditos en `fotos/CREDITOS.md`.
Fuente: Inter Tight, con licencia SIL Open Font License 1.1 (`fuentes/OFL.txt`).
