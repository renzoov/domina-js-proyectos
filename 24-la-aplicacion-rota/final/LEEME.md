# La aplicación rota: la app arreglada

Abre `index.html` con doble clic en tu navegador. Es Sazón con **las ocho fallas arregladas**: ninguna cinta queda pegada, y el Parte de cocina marca las ocho en verde.

- **La grilla:** 512 recetas, nueve platos en las versiones de 57 cocineras y cocineros. Arriba se busca por plato, cocinera o ciudad, y se filtra por región.
- **El detalle:** un clic en una tarjeta. Las flechas `←` `→` pasan a la receta de al lado y `Esc` cierra. Trae los ingredientes, la preparación, tres recetas parecidas de otros platos y los comentarios.
- **Guardar y Favoritas:** «Guardar» la deja en Favoritas, que se recuerda en el navegador.
- **Los comentarios:** el «servidor» de mentira (`pedirComentarios`, en `datos.js`) falla la primera vez en una de cada siete recetas. La app avisa y deja reintentar.
- **El Parte de cocina:** «Medir todo» revisa las ocho fallas. Cada una muestra su medida, la pista para encontrarla en las DevTools, y lo que medía antes de arreglarla. En pantallas chicas va abajo y se pliega.

El código está en `app.js`. Las líneas rotas quedaron como comentarios `// ANTES DEL PASO n:`, y la línea que las arregla termina en `// PASO n`. `datos.js` (las recetas) y `parte.js` (el panel que mide) no se tocan en la guía.

Guía paso a paso: https://domina-js.pages.dev/proyectos/la-aplicacion-rota
Demo en línea: https://domina-js-proyectos.pages.dev/24-la-aplicacion-rota/final/

## Cómo mide el Parte

`parte.js` se carga antes que `app.js` para contar todo desde el principio:

- **Los errores** con los eventos `error` y `unhandledrejection` de `window`.
- **Los oyentes vivos** de `window` y `document`: envuelve `addEventListener` y `removeEventListener`, y escucha la señal de cada `AbortController`.
- **Los tiempos** con un `PerformanceObserver` que lee las medidas `sazon:preparar` y `sazon:ajustar` que deja `app.js`.

Para medir, el Parte usa la app como lo harías tú: abre recetas, aprieta botones y escribe en el buscador; después la deja como estaba. Los tiempos dependen de tu computadora: los umbrales (200 ms para preparar, 120 ms para ajustar las fotos) dejan mucho margen entre la versión rota y la arreglada.

## Llévalo más lejos

- **Una falla nueva para un amigo:** rompe algo a propósito y agrega su medición al arreglo `FALLAS` de `parte.js`, con su cinta y su pista.
- **Las parecidas sin bloquear nunca:** calcúlalas en un Web Worker, o guárdalas en un `Map` la primera vez que se abre cada receta.
- **Ver la caché en vivo:** muestra en el Parte cuántas entradas tiene `recetaDe`. Con un `WeakMap` no se puede contar: piensa por qué.
- **Lighthouse:** córrelo antes y después de arreglar la falla 5, y compara el «Total Blocking Time».

Fotos de los platos: Wikimedia Commons, créditos en `fotos/CREDITOS.md`.
Fuentes: Barlow y JetBrains Mono (SIL Open Font License 1.1) y Permanent Marker (Apache 2.0), en `fuentes/`.
