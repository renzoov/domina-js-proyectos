// El almacén: guarda los tableros en IndexedDB, la base de datos que trae el navegador.
// Lo guardado queda en este equipo aunque cierres la pestaña, apagues la computadora o no haya internet.

import type { Tablero } from './tipos';

// PASO 7: guardar en IndexedDB
// IndexedDB es de antes de las promesas: cada pedido devuelve un IDBRequest que avisa con los eventos
// success y error. pedido() lo envuelve en una promesa, y desde ahí todo se usa con await.
// abrir() crea la base «chamba» la primera vez (onupgradeneeded) con un almacén «tableros» cuya clave
// es el id de cada tablero. Cada lectura o escritura va dentro de una transacción: «readonly» para
// leer, «readwrite» para escribir.
const NOMBRE = 'chamba';
const VERSION = 1;
const ALMACEN = 'tableros';

function pedido<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolver, rechazar) => {
    req.addEventListener('success', () => resolver(req.result));
    req.addEventListener('error', () => rechazar(req.error));
  });
}

let base: Promise<IDBDatabase> | null = null;

export function abrir(): Promise<IDBDatabase> {
  if (base) return base;
  const req = indexedDB.open(NOMBRE, VERSION);
  req.addEventListener('upgradeneeded', () => {
    req.result.createObjectStore(ALMACEN, { keyPath: 'id' });
  });
  base = pedido(req);
  return base;
}

export async function leerTableros(): Promise<Tablero[]> {
  const db = await abrir();
  return pedido(db.transaction(ALMACEN, 'readonly').objectStore(ALMACEN).getAll());
}

export async function leerTablero(id: string): Promise<Tablero | undefined> {
  const db = await abrir();
  return pedido(db.transaction(ALMACEN, 'readonly').objectStore(ALMACEN).get(id));
}

export async function guardarTablero(tablero: Tablero): Promise<void> {
  const db = await abrir();
  await pedido(db.transaction(ALMACEN, 'readwrite').objectStore(ALMACEN).put(tablero));
}
// FIN PASO 7
