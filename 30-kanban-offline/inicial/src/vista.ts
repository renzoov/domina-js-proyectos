// La vista: dibuja el tablero (las filas de pedidos) y el detalle de la tarea elegida.
// No cambia datos: recibe el tablero y lo muestra. Los cambios los hace main.ts.

import type { Tablero, Tarea } from './tipos';

// PASO 4: las filas del tablero
// Cada columna es una fila, como en la pantalla de una cocina: los pedidos entran por la izquierda.
// pintarFilas llena las cuatro filas que ya están en index.html (busca cada una por su data-columna)
// con un <chamba-tarea> por tarea, y pone el número de cada una. Si la fila tiene límite y está
// llena, lo dice. El filtro de la búsqueda deja solo las tareas cuyo título o número lo contienen.

// Tu código va aquí

// FIN PASO 4


// PASO 5: el detalle de una tarea
// Al elegir una tarea, el panel de la derecha muestra todo: la foto, cuánto lleva en Haciendo,
// quién la hace, cuándo vence y su lista. Los controles (las casillas de la lista, el botón para
// pasarla a la fila siguiente, el selector «Mover a», «Editar» y «Borrar») llevan data-accion:
// main.ts los escucha todos juntos, desde el panel. Sin tarea elegida, el panel muestra un resumen del tablero.

// Tu código va aquí

// FIN PASO 5
