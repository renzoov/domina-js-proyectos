// Todo o nada: la API de pedidos de la Ferretería Don Lucho (la tienda del proyecto 5).
// Drizzle lleva las tablas y las consultas, argon2 guarda las contraseñas, jose firma los tokens y
// Zod revisa lo que llega. El carrito se vuelve pedido dentro de una transacción: si falta una
// pieza, no se descuenta ninguna. Primero con node:http; al final, la misma API con Express.
// Se corre con `npm run dev` (Node 22.13 o más nuevo).
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import { conRegistro, entregarArchivo, actividad } from './registro.js';

// Lo que cambia de una computadora a otra viene de las variables de entorno
const PUERTO = Number(process.env.PUERTO ?? 3000);
const PUBLICO = fileURLToPath(new URL('publico', import.meta.url));

// EL SERVIDOR (ya está hecho): un servidor http de Node. Quién atiende cada petición lo decide
// «atender»: en el paso 1 es una función tuya; en el paso 10, Express. conRegistro (registro.js)
// anota cada petición a /api para que la página la muestre.
let atender = (pedido, respuesta) => respuesta.writeHead(404).end();
const servidor = createServer(conRegistro((pedido, respuesta) => atender(pedido, respuesta)));

// PASO 1: Las rutas, con node:http
// Una API es una lista de rutas: un método (GET para leer, POST para crear) y un camino, como
// /api/productos/:id, donde «:id» es un hueco que se llena con lo que venga (p07).
// Cada ruta tiene su función «hacer»: recibe lo que llegó (params, query, cuerpo y, más adelante,
// el usuario) y devuelve { estado, datos }. No sabe nada de node:http: por eso en el paso 10 la
// misma lista sirve para Express.
// Problema es un error que ya trae su código http: 400 (llegó algo mal), 401 (no sabemos quién
// eres), 404 (no existe), 409 (choca con lo que hay en la base). correr() lo convierte en
// respuesta; cualquier otro error es un 500, y su detalle no sale del servidor.
// leerJSON junta el cuerpo de la petición, que llega en pedazos (chunks), y lo convierte con
// JSON.parse. Con un límite: nadie puede mandarte un cuerpo de 1 GB.
// Las importaciones de las librerías llegan con los pasos que las usan: cada una, en su paso.

// Tu código va aquí

// FIN PASO 1


// PASO 4: Leer, con la pregunta revisada por Zod
// Zod describe la forma que deben tener los datos y la revisa: safeParse() devuelve { success, data }
// o { success: false, error } con cada problema (issues), su camino (path) y su mensaje. Con
// z.config(z.locales.es()), los mensajes salen en castellano.
// Lo que llega por la URL es texto («2»): z.coerce.number() lo convierte en número antes de revisar.
// default(1) pone el valor si no vino, y max(20) impide pedir 1.000.000 de filas de una vez.
// Para leer, Drizzle se escribe casi como SQL: select().from(tabla).where(…).orderBy(…).limit(…)
// .offset(…). Una página es «saltar (pagina - 1) × por filas y traer por». count() cuenta todas,
// para que la página sepa cuántas páginas hay. eq() es «igual a», y .get() trae una sola fila.

// Tu código va aquí

// FIN PASO 4


// PASO 6: Cuentas con argon2
// La base nunca guarda la contraseña: guarda su hash de argon2 (argon2id, la variante recomendada).
// argon2.hash() la mezcla con una sal al azar y, a propósito, usa mucha memoria (64 MiB) y tiempo:
// para ti es una espera de unos 100 ms; para quien se robó la base y prueba millones de claves por
// segundo con tarjetas gráficas, es un muro. Todo lo que necesita para verificar va dentro del texto
// del hash: $argon2id$v=19$m=65536,t=3,p=4$sal$hash. argon2.verify(hash, clave) rehace la cuenta.
// Al que se equivoca se le dice lo mismo si falla el correo o la contraseña, y verify corre siempre
// (con un hash de nadie si el correo no existe): si no, la respuesta rápida delataría quién tiene
// cuenta. Un correo repetido no llega al insert: se pregunta antes y se contesta 409.
// La respuesta lleva un token desde el paso 7.

// Tu código va aquí

// FIN PASO 6


// PASO 7: Tokens con jose
// Al entrar, el servidor firma un JWT: un texto en tres partes separadas por puntos (cabecera,
// contenido y firma). El contenido se lee con base64, no es secreto: lleva quién eres (sub) y hasta
// cuándo vale (exp). La firma es un HMAC del resto con SECRETO, que solo tiene el servidor: si
// alguien cambia el contenido, la firma deja de calzar.
// La página guarda el token y lo manda en cada petición, en la cabecera Authorization: Bearer <token>.
// jwtVerify revisa la firma y la fecha; si algo falla, lanza un error con su code (ERR_JWT_EXPIRED
// cuando venció). A diferencia de la cookie del proyecto 8, no hay que buscar nada en la base: el
// token se basta solo. El precio: no se puede anular antes de que venza. Por eso dura poco (15 min).
// En producción, SECRETO sale de una variable de entorno larga y al azar, nunca del código.
// Las rutas con «token: true» pasan por usuarioDelToken antes de correr (ver correr(), paso 1).
// Agrega también la línea del token en las respuestas de /api/registro y /api/entrar (paso 6).

// Tu código va aquí

// FIN PASO 7


// PASO 9: El carrito se vuelve pedido, todo o nada
// El pedido son varias escrituras que van juntas: descontar el stock de cada producto, guardar el
// pedido y guardar sus líneas. db.transaction() las hace todas o ninguna: si algo lanza un error
// a la mitad, SQLite deshace lo que ya se había hecho (ROLLBACK) y la base queda como estaba.
// Con better-sqlite3 la transacción es síncrona: la función no es async, cada consulta termina con
// .get(), .all() o .run(), y mientras corre no se mete ninguna otra petición. behavior: 'immediate'
// toma la base para escribir desde el principio (BEGIN IMMEDIATE).
// El descuento se hace en una sola sentencia que también revisa: «resta si el stock alcanza»
// (gte es ≥). Si no alcanzaba, no cambia ninguna fila y .returning().get() da undefined.
// El cliente dice qué y cuánto; el precio lo pone el servidor, leído de la base. Con strictObject,
// Zod rechaza cualquier campo de más, como un «precio» inventado.

// Tu código va aquí

// FIN PASO 9


// PASO 10: La misma API, con Express
// Express hace lo que escribiste a mano en el paso 1: buscar la ruta (con sus :huecos en
// pedido.params), leer la query (pedido.query) y el cuerpo en JSON (express.json(), en pedido.body),
// y entregar los archivos de publico/ (express.static). Las rutas son las mismas de la lista: cada
// una se registra con app.get o app.post y corre con la misma función correr().
// El último app.use, con cuatro parámetros, es el manejador de errores: ahí llega el JSON roto que
// no pudo leer express.json().
// Desde aquí, «atender» es app: el servidor http es el mismo, y nada de la API cambia por fuera.

// Tu código va aquí

// FIN PASO 10
