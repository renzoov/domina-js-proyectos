# Biblioteca de préstamos: el proyecto terminado

**El esquema vivo**: la Biblioteca del Barrio, con sus libros, socios y préstamos guardados en una base SQLite. **Prisma** describe las tablas en `prisma/schema.prisma`, las cambia con **migraciones** sin perder lo que había y hace las consultas. **bcrypt** guarda las contraseñas como un hash, y cada sesión es una fila de la tabla `Sesion`. La página muestra todo a la vez: el esquema, las tablas que hay de verdad en la base, las migraciones y la app de préstamos. Necesitas Node 22.18 o más nuevo (`node --version` te lo dice). Dentro de esta carpeta:

```sh
npm install                  # una sola vez: baja Prisma, bcrypt, Express y better-sqlite3 a node_modules/
npx prisma migrate deploy    # crea biblioteca.db y le aplica las 4 migraciones de prisma/migrations
npx prisma generate          # arma el cliente de Prisma en generado/
npx prisma db seed           # los 5 socios, los 16 libros y 5 préstamos
npm run dev                  # el servidor en http://localhost:3000
```

Para probarlo:

1. Abre http://localhost:3000. A la izquierda está el esquema; al medio, las cuatro tablas de la base, con cuántas filas tiene cada una; abajo, las cuatro migraciones, ya aplicadas. Toca una para ver su SQL. La de `vence` está editada a mano.
2. A la derecha, entra como `ana@barrio.pe`. Todos los socios de prueba tienen la contraseña `leer-mucho`. La tabla `Sesion` gana una fila, y en las DevTools, en *Application › Cookies*, está la cookie `sesion`, marcada HttpOnly.
3. Llévate un libro: al medio aparece el SQL que mandó Prisma para la transacción. Pide un cuarto libro: no te deja. Entra como `caro@barrio.pe`: tiene *Rayuela* vencido y no se puede llevar otro.
4. Devuelve un libro, renuévalo (hasta dos veces) y sal: la fila de la sesión se borra.
5. Cambia el esquema: agrega `telefono String?` a `Socio` y guarda. El renglón se pone amarillo, porque la base todavía no lo tiene. Corre `npx prisma migrate dev --name telefono` y míralo pasar a la base (después, `npx prisma generate`, para que el cliente lo conozca). Para volver atrás, borra el renglón y la carpeta de esa migración, y corre `npx prisma migrate reset` y `npx prisma db seed`: borra la base, la arma de nuevo con las migraciones que quedan y vuelve a poner los datos de prueba.
6. `npm run studio` abre Prisma Studio, para ver y editar las tablas en el navegador.

El código está ordenado como la guía: cada parte va entre `// PASO n` y `// FIN PASO n`, en `prisma/schema.prisma`, `prisma/semilla.js` y `servidor.js`. Ya están hechos `db.js` (el cliente de Prisma), `vista.js` (lo que la página muestra de la base), `prisma.config.js` y la página (`publico/`).

Guía paso a paso: https://domina-js.pages.dev/librerias/biblioteca-de-prestamos

## Lo que no hace

- Cualquier socio entra y se presta libros a sí mismo: no hay bibliotecaria ni permisos distintos.
- No hay registro de socios nuevos, ni cambio de contraseña, ni límite de intentos al entrar.
- Que un libro no salga dos veces lo cuida la transacción. Con muchos pedidos al mismo tiempo, una base como PostgreSQL lo aseguraría además con un índice único parcial.
- Los avisos de vencidos no se mandan: solo se listan en `/api/vencidos`.
