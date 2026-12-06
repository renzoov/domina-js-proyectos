// El almacén: guarda los tableros en IndexedDB, la base de datos que trae el navegador.
// Lo guardado queda en este equipo aunque cierres la pestaña, apagues la computadora o no haya internet.

import type { Tablero } from './tipos';

// PASO 7: guardar en IndexedDB
// IndexedDB es de antes de las promesas: cada pedido devuelve un IDBRequest que avisa con los eventos
// success y error. pedido() lo envuelve en una promesa, y desde ahí todo se usa con await.
// abrir() crea la base «chamba» la primera vez (onupgradeneeded) con un almacén «tableros» cuya clave
// es el id de cada tablero. Cada lectura o escritura va dentro de una transacción: «readonly» para
// leer, «readwrite» para escribir.

// Tu código va aquí

// FIN PASO 7
