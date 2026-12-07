// favoritas.ts: las ciudades guardadas, en IndexedDB, con idb. No toca la pantalla: Vitest lo prueba
// en Node, con una IndexedDB de mentira (fake-indexeddb), porque Node no trae una.
import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { Ciudad } from './ciudades';

// PASO 7: guardar en IndexedDB
// IndexedDB es la base de datos del navegador: guarda objetos (no solo texto, como localStorage),
// muchos, y sin trabar la página. Su API original avisa con eventos (onsuccess, onerror…); idb la
// envuelve en promesas, para usarla con await.
// - Una base tiene «almacenes» (object stores), como tablas. «favoritas» guarda una Favorita por
//   ciudad, y su clave es el id (keyPath): guardar dos veces la misma la reemplaza.
// - Un índice permite leerlas ordenadas por otra propiedad: aquí, por cuándo se guardaron.
// - upgrade() corre solo cuando la base es nueva (o cambia de versión): ahí se crean los almacenes,
//   y se ponen las favoritas iniciales. Si después las borras todas, no vuelven.
// - DBSchema describe la base para TypeScript: así db.put('favoritas', …) sabe qué recibe.

export interface Favorita {
  id: string;
  nombre: string;
  pais: string;
  lat: number;
  lng: number;
  /** Cuándo se guardó, en milisegundos (Date.now()) */
  guardada: number;
}

interface Esquema extends DBSchema {
  favoritas: { key: string; value: Favorita; indexes: { guardada: number } };
}

export type Base = IDBPDatabase<Esquema>;

const favorita = (c: Ciudad, guardada: number): Favorita =>
  ({ id: c.id, nombre: c.nombre, pais: c.pais, lat: c.lat, lng: c.lng, guardada });

export function abrir(nombre = 'explorador', iniciales: Ciudad[] = []): Promise<Base> {
  return openDB<Esquema>(nombre, 1, {
    upgrade(db, _version, _nueva, tx) {
      const almacen = db.createObjectStore('favoritas', { keyPath: 'id' });
      almacen.createIndex('guardada', 'guardada');
      iniciales.forEach((c, i) => tx.objectStore('favoritas').put(favorita(c, i)));
    },
  });
}

/** Todas las favoritas, de la más vieja a la más nueva */
export const listar = (db: Base): Promise<Favorita[]> => db.getAllFromIndex('favoritas', 'guardada');

export async function guardar(db: Base, c: Ciudad, cuando = Date.now()): Promise<Favorita> {
  const f = favorita(c, cuando);
  await db.put('favoritas', f);
  return f;
}

export const quitar = (db: Base, id: string): Promise<void> => db.delete('favoritas', id);
// FIN PASO 7
