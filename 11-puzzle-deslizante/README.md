# 11. Puzzle deslizante con tu foto

![Cromos deslizantes: el puzzle de 15 piezas dentro de un cromo rojo con la catedral de Arequipa, el mazo de cromos de viaje a la izquierda y el dorso con tus récords a la derecha](captura.png)

El rompecabezas de 15 piezas, en 3 × 3, 4 × 4 o 5 × 5, con fotos de viaje o con la tuya. Cada foto es un **cromo de colección**: con su color de borde, su récord y una esquina dorada para el que estás jugando. Las piezas se mueven con un toque, arrastrándolas o con las flechas, y el desorden **siempre tiene solución**. Al armarlo, el cromo se da vuelta y muestra tu tiempo.

Por dentro, el tablero es una **matriz** (un array de filas). Un desorden al azar no siempre se puede armar: la app cuenta las inversiones para saber si tiene solución, y si no la tiene, la arregla cambiando dos piezas de lugar.

- **Nivel:** Intermedio
- **Guía paso a paso:** [domina-js.pages.dev/proyectos/puzzle-deslizante](https://domina-js.pages.dev/proyectos/puzzle-deslizante)
- **Demo:** [pruébalo en el navegador](https://domina-js-proyectos.pages.dev/11-puzzle-deslizante/final/)

## Qué vas a usar

Matrices (arrays de arrays, `Array.from`, `flat`), Fisher-Yates y la paridad de las inversiones, `toReversed` y `toSorted`, Pointer Events con `setPointerCapture`, eventos de teclado, `setInterval` con `Date.now()` y `visibilitychange`, Canvas (`createImageBitmap`, `drawImage` con 9 argumentos y `toDataURL`), arrastrar y soltar archivos y pegarlos del portapapeles, `<template>`, `inert` y localStorage.

## Cómo abrirlo

Abre `index.html` con doble clic. No necesita internet.

## Carpetas

- `inicial/`: el punto de partida para seguir la guía.
- `final/`: el proyecto terminado.

## Créditos

- Fotos: Wikimedia Commons, con licencias CC BY-SA y CC0 (autores y enlaces en `final/fotos/CREDITOS.md`).
- Fuentes: [Alfa Slab One](https://fonts.google.com/specimen/Alfa+Slab+One), [Archivo](https://github.com/Omnibus-Type/Archivo) y [Courier Prime](https://github.com/quoteunquoteapps/CourierPrime), con licencia SIL Open Font License 1.1 (ver `final/fuentes/OFL.txt`).
