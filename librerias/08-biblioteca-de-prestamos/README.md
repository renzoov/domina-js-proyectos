# 8. Biblioteca de préstamos

![El esquema vivo: a la izquierda, el schema.prisma con los modelos Socio, Libro, Prestamo y Sesion; al medio, las cuatro tablas de la base con sus columnas y cuántas filas tiene cada una, unidas por sus relaciones, y debajo el SQL que Prisma mandó para prestar un libro; a la derecha, la app de la biblioteca en papel claro, con Ana Quispe adentro, sus préstamos con fecha de devolución y el catálogo con las portadas; abajo, las cuatro migraciones aplicadas, la de vence marcada como editada a mano](captura.png)

**El esquema vivo.** La Biblioteca del Barrio, con libros, socios y préstamos en una base SQLite. **Prisma** describe las tablas en `schema.prisma`, las cambia con **migraciones** sin perder lo que había y hace las consultas, con transacciones. **bcrypt** guarda las contraseñas como un hash y cada sesión es una fila, en una cookie HttpOnly. La página muestra a la vez el esquema, las tablas que hay de verdad en la base, las migraciones y la app.

- **Nivel:** Avanzado
- **Guía paso a paso:** [domina-js.pages.dev/librerias/biblioteca-de-prestamos](https://domina-js.pages.dev/librerias/biblioteca-de-prestamos)
- **Sin demo en línea:** es un servidor de Node con una base de datos, corre en tu computadora.

## Qué vas a usar

- **Prisma**: `schema.prisma` (`model`, `@id`, `@default`, `@unique`, `@relation`, campos opcionales), `prisma migrate dev`, una migración editada a mano, `prisma generate`, `prisma db seed` y Prisma Studio.
- **Prisma Client**: `findMany()` con `include`, `select`, `where` y `orderBy`, `findUnique()`, `findFirst()`, `count()`, `create()`, `createMany()`, `upsert()`, `update()` con `increment`, `updateMany()`, `deleteMany()` y `$transaction()`, con el adaptador de better-sqlite3.
- **bcrypt**: `hash()` y `compare()`.
- **Sesiones**: un id al azar con `crypto.randomBytes()`, en una cookie `HttpOnly` y `SameSite=Lax`, y un middleware de Express que la revisa.

## Cómo abrirlo

Necesitas [Node](https://nodejs.org) 22.18 o más nuevo. En una terminal, dentro de `final/`:

```sh
npm install
npx prisma migrate deploy
npx prisma generate
npx prisma db seed
npm run dev       # http://localhost:3000
```

Si sigues la guía, empieza en `inicial/`: ahí las migraciones las creas tú.

## Carpetas

- `inicial/`: el punto de partida para seguir la guía.
- `final/`: el proyecto terminado.

## Créditos

- Fuentes: [Sora](https://github.com/sora-xor/sora-font) y [JetBrains Mono](https://github.com/JetBrains/JetBrainsMono), con licencia SIL Open Font License 1.1 (ver `final/publico/fuentes/`).
- Las portadas son dibujos simples hechos para el proyecto, no las de las ediciones reales.
