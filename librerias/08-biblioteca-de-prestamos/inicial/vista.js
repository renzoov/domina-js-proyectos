// vista.js (ya está hecho): lo que la página muestra del esquema, mirado desde afuera de Prisma.
// Lee prisma/schema.prisma y las carpetas de prisma/migrations, y abre la base con better-sqlite3 (solo
// para leer) para ver qué tablas y columnas tiene de verdad, cuántas filas, y qué migraciones aplicó
// Prisma (las anota en su tabla _prisma_migrations). Así la página puede mostrar la diferencia entre
// lo que dice el esquema y lo que hay en la base: lo que falta migrar.
import { existsSync } from 'node:fs';
import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import Database from 'better-sqlite3';

const RAIZ = fileURLToPath(new URL('.', import.meta.url));
const ARCHIVO_BASE = join(RAIZ, 'biblioteca.db');

/** Las tablas de la base: cada una con sus columnas y cuántas filas tiene */
function tablasDeLaBase() {
  if (!existsSync(ARCHIVO_BASE)) return { tablas: [], aplicadas: [] };
  const db = new Database(ARCHIVO_BASE, { readonly: true });
  try {
    const nombres = db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite%' AND substr(name, 1, 1) <> '_' ORDER BY name").pluck().all();
    const tablas = nombres.map((nombre) => ({
      nombre,
      columnas: db.prepare('SELECT name, type, "notnull" AS obligatoria FROM pragma_table_info(?)').all(nombre)
        .map((c) => ({ nombre: c.name, tipo: c.type, obligatoria: Boolean(c.obligatoria) })),
      filas: db.prepare(`SELECT COUNT(*) FROM "${nombre}"`).pluck().get(),
    }));
    const hayRegistro = db.prepare("SELECT 1 FROM sqlite_master WHERE name = '_prisma_migrations'").get();
    const aplicadas = hayRegistro ? db.prepare('SELECT migration_name FROM _prisma_migrations WHERE finished_at IS NOT NULL').pluck().all() : [];
    return { tablas, aplicadas };
  } finally {
    db.close();
  }
}

/** Todo junto: el esquema, las migraciones (con si ya se aplicaron) y las tablas de la base */
export async function mirar() {
  const esquema = await readFile(join(RAIZ, 'prisma', 'schema.prisma'), 'utf8');
  const carpeta = join(RAIZ, 'prisma', 'migrations');
  const { tablas, aplicadas } = tablasDeLaBase();
  const entradas = existsSync(carpeta) ? await readdir(carpeta, { withFileTypes: true }) : [];
  const migraciones = [];
  for (const e of entradas.filter((e) => e.isDirectory()).sort((a, b) => a.name.localeCompare(b.name))) {
    const sql = await readFile(join(carpeta, e.name, 'migration.sql'), 'utf8').catch(() => '');
    migraciones.push({ nombre: e.name, sql, aplicada: aplicadas.includes(e.name) });
  }
  return { esquema, migraciones, tablas };
}
