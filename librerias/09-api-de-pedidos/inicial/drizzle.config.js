// La configuración de drizzle-kit, el programa de la terminal que arma y aplica las migraciones:
// lee el esquema de esquema.js, deja las migraciones en drizzle/ y las aplica a tienda.db.
import { defineConfig } from 'drizzle-kit';

export default defineConfig({
  dialect: 'sqlite',
  schema: './esquema.js',
  out: './drizzle',
  dbCredentials: { url: process.env.BASE ?? 'tienda.db' },
});
