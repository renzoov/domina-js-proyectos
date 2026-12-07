// El esquema vivo: la Biblioteca del Barrio, con sus libros, socios y préstamos en una base SQLite.
// Prisma lleva las tablas (prisma/schema.prisma), sus cambios (las migraciones) y las consultas;
// bcrypt guarda las contraseñas como un hash, y cada sesión es una fila de la tabla Sesion.
// La página muestra, al mismo tiempo, el esquema, las tablas de la base, las migraciones y la app.
// Se corre con `npm run dev` (Node 22.18 o más nuevo).

// Lo que cambia de una computadora a otra viene de las variables de entorno
const PUERTO = Number(process.env.PUERTO ?? 3000);

// PASO 1: Express, la página y el esquema
// Express entrega lo que está en publico/ (la página, ya hecha) con express.static, y con
// express.json() lee el cuerpo de los pedidos que mandan JSON (pedido.body).
// /api/esquema contesta con lo que muestra la página a la izquierda y abajo: el schema.prisma, las
// migraciones y las tablas que hay de verdad en la base. Eso lo arma mirar(), de vista.js, ya hecho.
// Las demás importaciones llegan en los pasos 4 y 6: db.js necesita el cliente de Prisma, y ese
// cliente recién existe cuando hay un esquema (paso 2).

// Tu código va aquí

// FIN PASO 1


// PASO 4: Leer con Prisma
// prisma.libro es la tabla Libro, con sus métodos: findMany (varias filas), findUnique (una, por un
// campo @id o @unique), findFirst (la primera que cumpla), count, create, update, delete…
// include trae las filas relacionadas en la misma respuesta: los préstamos del libro, y de cada
// préstamo, su socio. where filtra (devuelto: null es «todavía no lo devolvieron») y select elige
// las columnas: del socio basta el nombre (su correo y su clave no salen de aquí).
// Lo que contesta es JSON tal cual: las fechas (DateTime) llegan a la página como texto ISO.
// /api/consultas: las últimas consultas que Prisma le mandó a SQLite (las anota db.js).

// Tu código va aquí

// FIN PASO 4


// PASO 6: Entrar con contraseña
// La base nunca guarda la contraseña: guarda su hash de bcrypt (la semilla lo arma con bcrypt.hash).
// Para entrar, bcrypt.compare() hace el mismo cálculo con lo que escribiste y lo compara con el hash.
// Si coincide, se crea una sesión: una fila con un id al azar (32 bytes, imposible de adivinar),
// que viaja en una cookie HttpOnly (el JavaScript de la página no la puede leer) y SameSite=Lax
// (otro sitio no la puede usar para mandar pedidos a tu nombre).
// Al que se equivoca se le dice lo mismo si falla el correo o la contraseña: así no se puede averiguar
// quién es socio. Por lo mismo, compare() corre siempre, aunque el correo no exista (con un hash
// cualquiera): si no, la respuesta llegaría más rápido y eso también lo delataría.

// Tu código va aquí

// FIN PASO 6


// PASO 7: Prestar y devolver
// conSocio es un middleware: corre antes de la ruta y, si no hay sesión, contesta 401 y la ruta no
// corre. Si hay, deja al socio en pedido.socio. El socio sale de la sesión, nunca del cuerpo del
// pedido: si no, cualquiera podría llevarse libros a nombre de otro.
// Prestar son varias consultas que van juntas: ¿existe el libro?, ¿está libre?, ¿cuántos tiene el
// socio?, y recién entonces crear el préstamo. $transaction(async (tx) => …) las hace todas o
// ninguna: si algo lanza un error a la mitad, la base queda como estaba (ROLLBACK).
// Rechazo es un error con el código http que le toca: 404 si no existe, 409 si choca con una regla.
// Para devolver, updateMany con where { id, socioId, devuelto: null }: solo cambia el préstamo si
// es tuyo y sigue afuera; count dice cuántas filas cambió (0: no había ninguno así).
// Tres líneas de la ruta de prestar llegan en el paso 8, con la fecha de devolución.

// Tu código va aquí

// FIN PASO 7


// PASO 8: La fecha de devolución
// Después de la migración «vence», cada préstamo tiene su fecha: 14 días desde que sale. Agrega tres
// líneas en la ruta de prestar (paso 7): la fecha al crear el préstamo, y la regla de que con un libro
// vencido no te llevas otro. En Prisma, los filtros de fechas y números se escriben como objetos:
// { lt: fecha } es «menor que» (lt, lte, gt, gte).
// /api/vencidos: los préstamos que siguen afuera y ya pasaron su fecha, el más atrasado primero.

// Tu código va aquí

// FIN PASO 8


// PASO 9: Renovar
// Renovar es mover vence 7 días más, hasta 2 veces, y solo si no venció (un vencido se devuelve).
// update cambia una fila por su id; { increment: 1 } suma sobre lo que hay en la base, sin leerlo
// antes. La columna renovaciones llega con la migración «renovaciones», con @default(0): por eso
// los préstamos que ya existían la reciben en 0, sin editar la migración a mano.

// Tu código va aquí

// FIN PASO 9
