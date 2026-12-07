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

// Tu código va aquí

// FIN PASO 7
