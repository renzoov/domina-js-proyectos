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
import { usuarios } from './esquema.js'; // PASO 5
import { pedidos, lineas } from './esquema.js'; // PASO 8
import argon2 from 'argon2'; // PASO 5

const CLAVE_DE_PRUEBA = 'tornillo-flojo';
const USUARIOS = [
  { nombre: 'Ana Quispe', correo: 'ana@correo.pe' },
  { nombre: 'Beto Huamán', correo: 'beto@correo.pe' },
  { nombre: 'Caro Rojas', correo: 'caro@correo.pe' },
];

await db.insert(productos).values(PRODUCTOS).onConflictDoUpdate({
  target: productos.id,
  set: { nombre: sql`excluded.nombre`, precio: sql`excluded.precio`, stock: sql`excluded.stock` },
});

const clave = await argon2.hash(CLAVE_DE_PRUEBA); // PASO 5
for (const u of USUARIOS) { // PASO 5
  await db.insert(usuarios).values({ ...u, clave, creado: new Date() }).onConflictDoNothing(); // PASO 5
} // PASO 5
await db.delete(lineas); // PASO 8
await db.delete(pedidos); // PASO 8

console.log(`Listo: ${PRODUCTOS.length} productos`);
// FIN PASO 3
