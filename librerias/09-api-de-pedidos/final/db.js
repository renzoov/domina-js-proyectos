// La conexión con la base (ya está hecha): better-sqlite3 abre el archivo tienda.db y Drizzle
// escribe el SQL. Con schema, Drizzle conoce las tablas y sus relaciones (para db.query).
// verbose le pasa a registro.js cada sentencia que corre SQLite: así la página puede mostrarlas.
import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import * as esquema from './esquema.js';
import { anotarConsulta } from './registro.js';

const sqlite = new Database(process.env.BASE ?? 'tienda.db', { verbose: anotarConsulta });
// Que SQLite revise las references (las claves foráneas): por omisión no lo hace
sqlite.pragma('foreign_keys = ON');

export const db = drizzle({ client: sqlite, schema: esquema });
