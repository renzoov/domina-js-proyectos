# 9. API de pedidos para la tienda

![Todo o nada: a la izquierda, el catálogo de la Ferretería Don Lucho con el stock de cada producto y el carrito; al centro, el tubo de la transacción con cada sentencia que corrió SQLite (BEGIN IMMEDIATE, un update por producto, el insert del pedido y el de sus líneas, COMMIT) y el pedido guardado; a la derecha, la ruta de Drizzle con la parte que se corrió y la lista de lo que le llegó a la API](captura.png)

**Todo o nada.** La API de pedidos de la Ferretería Don Lucho, la tienda del proyecto 5. **Drizzle** describe las tablas en JavaScript, arma las migraciones con drizzle-kit y escribe las consultas; el carrito se vuelve pedido dentro de una **transacción**: si falta una pieza, no se descuenta ninguna. **argon2** guarda las contraseñas, **jose** firma los tokens JWT y **Zod** revisa todo lo que llega. La API se escribe primero con `node:http` y al final la atiende **Express**, sin cambiar las rutas. La página muestra cada sentencia que corre la base.

- **Nivel:** Avanzado
- **Guía paso a paso:** [domina-js.pages.dev/librerias/api-de-pedidos](https://domina-js.pages.dev/librerias/api-de-pedidos)
- **Sin demo en línea:** es un servidor de Node con una base de datos, corre en tu computadora.

## Qué vas a usar

- **Drizzle**: `sqliteTable()` con `text()`, `integer()`, `primaryKey()`, `notNull()`, `unique()`, `references()` y `relations()`; `drizzle-kit generate` y `drizzle-kit migrate`.
- **Consultas de Drizzle**: `select().from().where().orderBy().limit().offset()`, `count()`, `insert().values()` con `onConflictDoUpdate()` y `returning()`, `update().set()` con `sql`, `delete()`, `db.query` con `with`, y `db.transaction()` con better-sqlite3.
- **argon2**: `hash()` y `verify()`, con argon2id.
- **jose**: `SignJWT` y `jwtVerify()`, con HS256 y vencimiento.
- **Zod**: `z.object()`, `z.strictObject()`, `z.coerce`, `z.email()`, `refine()`, `safeParse()` y los mensajes en castellano con `z.locales.es()`.
- **node:http y Express**: una lista de rutas que atienden los dos.

## Cómo abrirlo

Necesitas [Node](https://nodejs.org) 22.13 o más nuevo. En una terminal, dentro de `final/`:

```sh
npm install
npx drizzle-kit migrate   # crea tienda.db con las 3 migraciones de drizzle/
node semilla.js           # los 40 productos y 3 cuentas de prueba
npm run dev               # http://localhost:3000
```

Si sigues la guía, empieza en `inicial/`: ahí las migraciones las creas tú.

## Carpetas

- `inicial/`: el punto de partida para seguir la guía.
- `final/`: el proyecto terminado.

## Créditos

- Fuentes: [Space Grotesk](https://github.com/floriankarsten/space-grotesk) y [JetBrains Mono](https://github.com/JetBrains/JetBrainsMono), con licencia SIL Open Font License 1.1 (ver `final/publico/fuentes/`).
- Los dibujos de los productos son los de la tienda del proyecto 5.
