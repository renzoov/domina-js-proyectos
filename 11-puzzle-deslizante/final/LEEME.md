# Puzzle deslizante: el proyecto terminado

Abre `index.html` con doble clic. No necesita internet.

- Toca una pieza que esté en la fila o la columna del hueco: se desliza ella y las que tiene en medio. También puedes arrastrarla, o usar las flechas del teclado.
- Las piezas que ya están en su sitio llevan un triángulo dorado en la esquina.
- Mantén apretado «Ver el cromo entero» (o la barra espaciadora) para espiar la foto.
- A la izquierda, el mazo: elige otra foto. «Abrir un sobre» usa la tuya: elígela, suéltala sobre la página o pégala con Ctrl + V.
- Cambia el tamaño: 3 × 3, 4 × 4 o 5 × 5. Cada foto en cada tamaño tiene su récord.
- Al armarlo, el cromo se da vuelta con tu tiempo. Si es tu mejor marca, lleva la esquina «Récord nuevo».

La partida, tu foto y tus récords se guardan en tu navegador (localStorage): puedes cerrar la página y seguir después. Para empezar de cero, borra los datos del sitio (en Chrome: F12 › Application › Storage › Clear site data).

El código está en `app.js`, ordenado como la guía: cada parte va entre `// PASO n` y `// FIN PASO n`.

Guía paso a paso: https://domina-js.pages.dev/proyectos/puzzle-deslizante
Demo en línea: https://domina-js-proyectos.pages.dev/11-puzzle-deslizante/final/

## Llévalo más lejos

- Una pista: resolver el puzzle con búsqueda A* (con la distancia de Manhattan) y mostrar la próxima jugada.
- Deshacer con Ctrl + Z, guardando cada jugada en una pila.
- Guardar tu foto en IndexedDB como Blob, como en el proyecto 9, y tener varias fotos propias en el mazo.
- Un modo sin números y sin espiar, con su propia tabla de récords.

Fotos: Wikimedia Commons (CC BY-SA y CC0), créditos en `fotos/CREDITOS.md`.
Fuentes: Alfa Slab One, Archivo y Courier Prime, con licencia SIL Open Font License 1.1 (`fuentes/OFL.txt`).
