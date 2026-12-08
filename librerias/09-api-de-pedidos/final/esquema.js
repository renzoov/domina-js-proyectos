// Las tablas de la base, escritas con Drizzle: cada sqliteTable es una tabla, y cada columna, una
// función con su tipo. drizzle-kit lee este archivo para armar las migraciones (drizzle.config.js),
// y el servidor lo usa para escribir las consultas con nombres que existen.
import { sqliteTable, text, integer } from 'drizzle-orm/sqlite-core';

// PASO 2: La tabla de productos
// sqliteTable('productos', {...}) describe una tabla: el nombre que tiene en la base y sus columnas.
// text() e integer() son los tipos de SQLite; primaryKey() marca la columna que identifica cada
// fila, y notNull() prohíbe dejarla vacía. El id es el mismo de la tienda del proyecto 5 ('p01').
// El precio va en céntimos, como número entero: S/ 24.90 se guarda como 2490. Con decimales,
// 0.1 + 0.2 da 0.30000000000000004, y en una cuenta de dinero eso no puede pasar.
// Esto todavía no toca la base: la tabla nace cuando corres la migración (la guía te dice cómo).
import { relations } from 'drizzle-orm'; // PASO 8

export const productos = sqliteTable('productos', {
  id: text().primaryKey(),
  nombre: text().notNull(),
  seccion: text().notNull(),
  precio: integer().notNull(),
  stock: integer().notNull(),
  dibujo: text().notNull(),
  color: text().notNull(),
});
// FIN PASO 2

// PASO 5: La tabla de usuarios
// Quien compra necesita una cuenta. El correo lleva unique(): la base misma no deja que dos cuentas
// tengan el mismo (si lo intentas, el insert lanza un error). La columna clave guarda el hash de
// argon2, nunca la contraseña. creado usa { mode: 'timestamp' }: en la base es un número (segundos
// desde 1970), y Drizzle lo convierte en un Date de JavaScript al leerlo y al escribirlo.
export const usuarios = sqliteTable('usuarios', {
  id: integer().primaryKey({ autoIncrement: true }),
  nombre: text().notNull(),
  correo: text().notNull().unique(),
  clave: text().notNull(),
  creado: integer({ mode: 'timestamp' }).notNull(),
});
// FIN PASO 5

// PASO 8: Pedidos y líneas
// Un pedido es de un usuario (usuarioId apunta a usuarios.id con references) y tiene varias líneas:
// una por producto, con la cantidad y el precio de ese momento (si mañana el martillo sube, el
// pedido de hoy no cambia). El total va en céntimos, como los precios.
// relations() no crea nada en la base: le cuenta a Drizzle cómo se unen las tablas, para pedir un
// pedido «con sus líneas, y cada línea con su producto» en una sola consulta (db.query, paso 9).
export const pedidos = sqliteTable('pedidos', {
  id: integer().primaryKey({ autoIncrement: true }),
  usuarioId: integer().notNull().references(() => usuarios.id),
  total: integer().notNull(),
  creado: integer({ mode: 'timestamp' }).notNull(),
});

export const lineas = sqliteTable('lineas', {
  id: integer().primaryKey({ autoIncrement: true }),
  pedidoId: integer().notNull().references(() => pedidos.id),
  productoId: text().notNull().references(() => productos.id),
  cantidad: integer().notNull(),
  precio: integer().notNull(),
});

export const pedidosRelaciones = relations(pedidos, ({ many }) => ({ lineas: many(lineas) }));
export const lineasRelaciones = relations(lineas, ({ one }) => ({
  pedido: one(pedidos, { fields: [lineas.pedidoId], references: [pedidos.id] }),
  producto: one(productos, { fields: [lineas.productoId], references: [productos.id] }),
}));
// FIN PASO 8
