// Mover las tareas con el mouse (arrastrar y soltar) y con el teclado.
// Las dos formas terminan igual: llaman a alMover con la tarea, la fila y la posición.

import type { ColumnaId, Tablero } from './tipos';

export type AlMover = (id: string, columna: ColumnaId, posicion: number) => boolean;

// PASO 8: arrastrar y soltar
// Cada tarjeta es draggable. Al empezar a arrastrar (dragstart) se guarda su id en dataTransfer.
// Mientras pasa sobre una fila (dragover), preventDefault() dice «aquí se puede soltar», y una raya
// muestra dónde caería: antes de la primera tarjeta cuyo centro está a la derecha del mouse.
// Al soltar (drop), se lee el id y se llama a alMover. Como las filas se vuelven a dibujar,
// los eventos se escuchan en la raíz, una sola vez, y se busca la tarjeta con closest().

// Tu código va aquí

// FIN PASO 8


// PASO 9: mover con el teclado
// Arrastrar no sirve sin mouse, así que hay otra forma: con la tarjeta enfocada, Espacio la toma,
// las flechas izquierda y derecha la mueven dentro de su fila, arriba y abajo la cambian de fila,
// y Espacio (o Enter) la suelta. Escape la devuelve a donde estaba. Cada paso se anuncia en voz
// alta con anunciar(), para quien usa lector de pantalla, y el foco sigue a la tarjeta.

// Tu código va aquí

// FIN PASO 9
