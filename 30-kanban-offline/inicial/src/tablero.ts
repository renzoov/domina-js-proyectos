// Los cambios del tablero, como funciones puras: reciben un tablero y devuelven otro nuevo, sin tocar
// el que recibieron. Por eso se pueden probar con Vitest sin navegador, y por eso deshacer es tan simple.

import type { ColumnaId, Tablero, Tarea } from './tipos';

// PASO 6: mover, editar y borrar sin tocar el tablero
// mover saca la tarea de su lugar y la pone en la columna destino, en la posición pedida (contando
// solo las tareas de esa columna). structuredClone copia el tablero entero, así el de antes queda
// intacto. Si la tarea cambia de columna, movidaEn vuelve a ahora: sus días en Haciendo empiezan de cero.
// La fila Haciendo tiene un límite: si ya está llena, mover lanza un error con el motivo.
// editar y borrar siguen la misma regla: copian, cambian la copia y la devuelven.

// Tu código va aquí

// FIN PASO 6


// PASO 10: deshacer
// Como cada cambio devuelve un tablero nuevo, deshacer es guardar los de antes en una pila.
// Historial guarda hasta 50: hacer() apila el actual antes de cambiarlo, deshacer() lo saca y
// rehacer() vuelve a aplicar lo deshecho. Un cambio nuevo borra lo que se podía rehacer.

// Tu código va aquí

// FIN PASO 10
