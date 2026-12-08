// La semilla: los datos de prueba. Se corre con `node semilla.js`, después de las migraciones, y
// se puede correr las veces que quieras: deja la base siempre igual.
import { sql } from 'drizzle-orm';
import { db } from './db.js';
import { productos } from './esquema.js';
import { PRODUCTOS } from './productos.js';

// PASO 3: Llenar la base
// insert(tabla).values([...]) agrega varias filas en una sola sentencia. Si el producto ya estaba
// (porque corriste la semilla antes), onConflictDoUpdate lo pone de nuevo como en la lista en lugar
// de fallar: «excluded» es la fila que se quería insertar. Con eso, el stock vuelve a lo de siempre.
// await también funciona con better-sqlite3, que es síncrono: Drizzle deja que las consultas se
// esperen igual, para que el código se vea como con cualquier otra base.
// Los usuarios de prueba llegan en el paso 5: comparten la contraseña de CLAVE_DE_PRUEBA.

// Tu código va aquí

// FIN PASO 3
