// db.js (ya está hecho): el cliente de Prisma, conectado a la base. Lo usan el servidor y la semilla.
// PrismaClient sale de generado/, que arma `npx prisma generate` a partir de schema.prisma: si cambias
// el esquema, genera de nuevo. Es TypeScript, y Node (22.18 o más nuevo) lo importa tal cual.
// Prisma no habla con SQLite por su cuenta: usa un adaptador, aquí el de better-sqlite3.
import { PrismaClient } from './generado/client.ts';
import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3';

// La misma dirección que usa prisma.config.js: la base es el archivo biblioteca.db de esta carpeta
export const URL_BASE = process.env.DATABASE_URL ?? 'file:./biblioteca.db';

export const prisma = new PrismaClient({
  adapter: new PrismaBetterSqlite3({ url: URL_BASE }),
  // Cada consulta que Prisma le manda a SQLite avisa con un evento: así la página muestra el SQL
  log: [{ emit: 'event', level: 'query' }],
});

/** Las últimas consultas, la más nueva primero: el SQL, sus valores y cuánto tardó */
export const consultas = [];
let numero = 0;
prisma.$on('query', (e) => {
  // Sin el «main.» ni las comillas invertidas que Prisma pone en cada nombre, para que se lea mejor
  const sql = e.query.replaceAll('`main`.', '').replaceAll('`', '').replaceAll(' AND 1=1', '');
  consultas.unshift({ n: ++numero, sql, valores: e.params, ms: Math.round(e.duration * 10) / 10 });
  consultas.length = Math.min(consultas.length, 12);
});
