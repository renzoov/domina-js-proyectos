// prisma.config.js (ya está hecho): dónde están el esquema, las migraciones, la semilla y la base.
// Lo leen los comandos de Prisma (npx prisma migrate dev, generate, db seed, studio).
import { defineConfig } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations', seed: 'node prisma/semilla.js' },
  datasource: { url: process.env.DATABASE_URL ?? 'file:./biblioteca.db' },
});
