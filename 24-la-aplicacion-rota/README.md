# 24. La aplicación rota

![Sazón, un recetario de comida peruana roto a propósito: una grilla de fotos de platos con rótulos de cinta de pintor escritos a plumón sobre cada falla («No abre», «Tarda en abrir», «Cada letra tarda», «Guarda basura», «No suelta»); a la derecha, el Parte de cocina con las ocho fallas en lista, la primera abierta con su pista, y la carga marcada en rojo: 3.004 ms](captura.png)

Sazón es un recetario con 512 recetas peruanas que **ya está escrito, pero funciona mal**: tiene ocho fallas escondidas. «Guardar» no hace nada, Favoritas no abre, aparece un ingrediente que es código, los comentarios se quedan cargando, la página tarda tres segundos en aparecer, el buscador va a tirones, la memoria sube con cada receta y una caché no suelta nada. Las encuentras con las **DevTools** del navegador (Consola, Fuentes, Rendimiento y Memoria) y las arreglas una por una. Cada falla lleva encima una **cinta de pintor**, y el **Parte de cocina** mide cada una antes y después: cuando la arreglas, la cinta se despega.

- **Nivel:** Avanzado
- **Guía paso a paso:** [domina-js.pages.dev/proyectos/la-aplicacion-rota](https://domina-js.pages.dev/proyectos/la-aplicacion-rota)
- **Demo:** [pruébalo en el navegador](https://domina-js-proyectos.pages.dev/24-la-aplicacion-rota/final/)

## Qué vas a usar

- La **Consola**: leer un error, saltar a la línea y entender `TypeError` y `ReferenceError`.
- **Fuentes**: puntos de interrupción, también condicionales, y mirar las variables en pausa.
- `this` en los callbacks, la zona muerta temporal de `let` y `const`, y por qué no se toca `Array.prototype`.
- Promesas rechazadas, `try`/`catch` con `await` y un botón para reintentar.
- **Rendimiento**: tareas largas, diseño forzado, y `performance.mark` y `measure` para medir tu propio código.
- **Memoria**: instantáneas del montón, nodos desconectados, `AbortController` para soltar oyentes y `WeakMap` para no retener lo que ya no está.

## Cómo abrirlo

Abre `index.html` con doble clic: no necesita servidor. Luego abre las DevTools con `F12`. Funciona en Chrome, Edge, Firefox y Safari; la guía usa los nombres de los paneles de Chrome.

## Carpetas

- `inicial/`: la app rota, el punto de partida para seguir la guía.
- `final/`: la app arreglada.

## Créditos

- Fotos de los platos: Wikimedia Commons, con licencias Creative Commons o de dominio público (autor y enlace de cada una en `final/fotos/CREDITOS.md`).
- Fuentes: [Barlow](https://github.com/jpt/barlow) y [JetBrains Mono](https://github.com/JetBrains/JetBrainsMono), con licencia SIL Open Font License 1.1, y [Permanent Marker](https://fonts.google.com/specimen/Permanent+Marker), con licencia Apache 2.0 (ver `final/fuentes/`).
