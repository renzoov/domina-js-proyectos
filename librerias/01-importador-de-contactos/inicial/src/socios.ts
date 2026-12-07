// socios.ts: las filas del importador. Cada una sabe de qué línea vino, su id, sus datos limpios
// (si pasaron) y sus errores (si no). Son funciones puras: se prueban con Vitest, sin navegador.

import type { Campo, Crudo, Errores, Socio } from './esquema';
import type { FilaCsv } from './lector';

// PASO 5: las filas, revisadas y contadas
// crearFila junta lo que leyó Papa Parse, lo que dijo Zod y un id v7. Como el id empieza con la
// hora, todas las de una importación quedan ordenadas en el orden en que se leyeron.
// contar() dice cuántas hay en total, cuántas están listas y cuántos errores tiene cada campo:
// son los números de los filtros. Las descartadas no cuentan.

// Tu código va aquí

// FIN PASO 5


// PASO 9: corregir y descartar
// Corregir no cambia la fila: devuelve una nueva, con lo que escribió la persona, revisada otra vez
// por Zod. Si ahora pasa, queda lista; si no, trae los errores nuevos. Descartar la deja afuera de
// las cuentas y de la exportación, pero sigue ahí (por si te arrepientes).
// siguienteError busca la próxima fila con errores después de una, y si llega al final, vuelve a empezar.

// Tu código va aquí

// FIN PASO 9
