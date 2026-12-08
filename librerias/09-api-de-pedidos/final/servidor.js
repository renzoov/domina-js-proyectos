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
import { z } from 'zod'; // PASO 4
import { db } from './db.js'; // PASO 4
import { productos } from './esquema.js'; // PASO 4
import { usuarios } from './esquema.js'; // PASO 6
import { pedidos, lineas } from './esquema.js'; // PASO 9
import { asc, count, eq, and, gte, sql } from 'drizzle-orm'; // PASO 4
import argon2 from 'argon2'; // PASO 6
import { SignJWT, jwtVerify } from 'jose'; // PASO 7
import express from 'express'; // PASO 10

const rutas = [];

class Problema extends Error {
  constructor(estado, mensaje, campos) {
    super(mensaje);
    this.estado = estado;
    this.campos = campos;
  }
}

/** La ruta que calza con el método y el camino, y los valores de sus huecos */
function buscarRuta(metodo, camino) {
  for (const ruta of rutas) {
    if (ruta.metodo !== metodo) continue;
    const partes = ruta.ruta.split('/');
    const pedidas = camino.split('/');
    if (partes.length !== pedidas.length) continue;
    const params = {};
    if (partes.every((p, i) => (p.startsWith(':') ? (params[p.slice(1)] = decodeURIComponent(pedidas[i])) : p === pedidas[i]))) {
      return { ruta, params };
    }
  }
  return null;
}

async function leerJSON(pedido) {
  let texto = '';
  for await (const pedazo of pedido) {
    texto += pedazo;
    if (texto.length > 100_000) throw new Problema(413, 'El cuerpo es demasiado grande');
  }
  if (!texto) return {};
  try {
    return JSON.parse(texto);
  } catch {
    throw new Problema(400, 'El cuerpo no es JSON válido');
  }
}

/** Corre la ruta y devuelve { estado, datos }, también cuando algo sale mal */
async function correr(ruta, entrada, pedido) {
  try {
    if (ruta.token) entrada.usuario = await usuarioDelToken(pedido); // PASO 7
    return await ruta.hacer(entrada);
  } catch (error) {
    if (error instanceof Problema) return { estado: error.estado, datos: { error: error.message, campos: error.campos } };
    console.error(error);
    return { estado: 500, datos: { error: 'Algo falló en el servidor' } };
  }
}

function enviar(respuesta, estado, datos) {
  respuesta.writeHead(estado, { 'Content-Type': 'application/json; charset=utf-8' });
  respuesta.end(JSON.stringify(datos));
}

atender = async (pedido, respuesta) => {
  const url = new URL(pedido.url, 'http://localhost');
  if (!url.pathname.startsWith('/api/')) {
    if (pedido.method === 'GET' && (await entregarArchivo(PUBLICO, url.pathname, respuesta))) return;
    return enviar(respuesta, 404, { error: 'No existe' });
  }
  const encontrada = buscarRuta(pedido.method, url.pathname);
  if (!encontrada) return enviar(respuesta, 404, { error: `No existe ${pedido.method} ${url.pathname}` });
  try {
    pedido.cuerpo = pedido.method === 'POST' ? await leerJSON(pedido) : {};
  } catch (error) {
    return enviar(respuesta, error.estado, { error: error.message });
  }
  const entrada = { params: encontrada.params, query: Object.fromEntries(url.searchParams), cuerpo: pedido.cuerpo };
  const { estado, datos } = await correr(encontrada.ruta, entrada, pedido);
  enviar(respuesta, estado, datos);
};

// Lo que pasó hace poco, para la página (registro.js lo anota)
rutas.push({ metodo: 'GET', ruta: '/api/actividad', hacer: async () => ({ estado: 200, datos: actividad }) });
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
z.config(z.locales.es());

const Pagina = z.object({
  pagina: z.coerce.number().int().min(1).default(1),
  por: z.coerce.number().int().min(1).max(20).default(8),
});

/** Los datos ya revisados por el esquema, o un Problema 400 con lo que está mal en cada campo */
function validar(esquema, datos) {
  const resultado = esquema.safeParse(datos);
  if (resultado.success) return resultado.data;
  const campos = Object.fromEntries(resultado.error.issues.map((i) => [i.path.join('.') || '(todo)', i.message]));
  throw new Problema(400, 'Datos inválidos', campos);
}

rutas.push({
  metodo: 'GET',
  ruta: '/api/productos',
  hacer: async ({ query }) => {
    const { pagina, por } = validar(Pagina, query);
    const filas = await db.select().from(productos).orderBy(asc(productos.id)).limit(por).offset((pagina - 1) * por);
    const [{ total }] = await db.select({ total: count() }).from(productos);
    return { estado: 200, datos: { pagina, por, total, paginas: Math.ceil(total / por), productos: filas } };
  },
});

rutas.push({
  metodo: 'GET',
  ruta: '/api/productos/:id',
  hacer: async ({ params }) => {
    const producto = await db.select().from(productos).where(eq(productos.id, params.id)).get();
    if (!producto) throw new Problema(404, `No existe el producto ${params.id}`);
    return { estado: 200, datos: producto };
  },
});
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
const HASH_DE_NADIE = await argon2.hash('nadie-tiene-esta-clave');

const Registro = z.strictObject({
  nombre: z.string().trim().min(2).max(60),
  correo: z.string().trim().toLowerCase().pipe(z.email()),
  clave: z.string().min(10).max(200),
});

const Entrar = z.strictObject({
  correo: z.string().trim().toLowerCase(),
  clave: z.string().max(200),
});

const publico = ({ id, nombre, correo }) => ({ id, nombre, correo });

rutas.push({
  metodo: 'POST',
  ruta: '/api/registro',
  hacer: async ({ cuerpo }) => {
    const datos = validar(Registro, cuerpo);
    const ya = await db.select({ id: usuarios.id }).from(usuarios).where(eq(usuarios.correo, datos.correo)).get();
    if (ya) throw new Problema(409, 'Ya hay una cuenta con ese correo');
    const clave = await argon2.hash(datos.clave);
    const usuario = await db.insert(usuarios).values({ ...datos, clave, creado: new Date() }).returning().get();
    const salida = { usuario: publico(usuario) };
    salida.token = await firmar(usuario); // PASO 7
    return { estado: 201, datos: salida };
  },
});

rutas.push({
  metodo: 'POST',
  ruta: '/api/entrar',
  hacer: async ({ cuerpo }) => {
    const { correo, clave } = validar(Entrar, cuerpo);
    const usuario = await db.select().from(usuarios).where(eq(usuarios.correo, correo)).get();
    const coincide = await argon2.verify(usuario?.clave ?? HASH_DE_NADIE, clave);
    if (!usuario || !coincide) throw new Problema(401, 'El correo o la contraseña no coinciden');
    const salida = { usuario: publico(usuario) };
    salida.token = await firmar(usuario); // PASO 7
    return { estado: 200, datos: salida };
  },
});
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
const SECRETO = new TextEncoder().encode(process.env.SECRETO ?? 'solo-para-practicar-cambialo-en-produccion');
const DURACION = '15m';

function firmar(usuario) {
  return new SignJWT({ nombre: usuario.nombre })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(String(usuario.id))
    .setIssuedAt()
    .setExpirationTime(DURACION)
    .sign(SECRETO);
}

async function usuarioDelToken(pedido) {
  const [tipo, token] = (pedido.headers.authorization ?? '').split(' ');
  if (tipo !== 'Bearer' || !token) throw new Problema(401, 'Falta el token: primero entra con tu cuenta');
  try {
    const { payload } = await jwtVerify(token, SECRETO, { algorithms: ['HS256'] });
    return { id: Number(payload.sub), nombre: payload.nombre };
  } catch (error) {
    if (error.code === 'ERR_JWT_EXPIRED') throw new Problema(401, 'El token venció: vuelve a entrar');
    throw new Problema(401, 'El token no es válido');
  }
}

rutas.push({ metodo: 'GET', ruta: '/api/yo', token: true, hacer: async ({ usuario }) => ({ estado: 200, datos: usuario }) });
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
const Pedido = z.strictObject({
  items: z
    .array(z.strictObject({ id: z.string().regex(/^p\d{2}$/), cantidad: z.int().min(1).max(20) }))
    .min(1)
    .max(20)
    .refine((items) => new Set(items.map((i) => i.id)).size === items.length, 'Cada producto va una sola vez'),
});

rutas.push({
  metodo: 'POST',
  ruta: '/api/pedidos',
  token: true,
  hacer: async ({ cuerpo, usuario }) => {
    const { items } = validar(Pedido, cuerpo);
    const pedido = db.transaction(
      (tx) => {
        const filas = [];
        for (const { id, cantidad } of items) {
          const producto = tx
            .update(productos)
            .set({ stock: sql`${productos.stock} - ${cantidad}` })
            .where(and(eq(productos.id, id), gte(productos.stock, cantidad)))
            .returning()
            .get();
          if (!producto) {
            const hay = tx.select().from(productos).where(eq(productos.id, id)).get();
            if (!hay) throw new Problema(404, `No existe el producto ${id}`);
            throw new Problema(409, `Solo quedan ${hay.stock} de «${hay.nombre}»`);
          }
          filas.push({ productoId: id, cantidad, precio: producto.precio });
        }
        const total = filas.reduce((suma, f) => suma + f.precio * f.cantidad, 0);
        const nuevo = tx.insert(pedidos).values({ usuarioId: usuario.id, total, creado: new Date() }).returning().get();
        tx.insert(lineas).values(filas.map((f) => ({ ...f, pedidoId: nuevo.id }))).run();
        return { ...nuevo, lineas: filas };
      },
      { behavior: 'immediate' },
    );
    return { estado: 201, datos: pedido };
  },
});

// Tus pedidos, con sus líneas y el producto de cada una: db.query usa las relations del paso 8
rutas.push({
  metodo: 'GET',
  ruta: '/api/pedidos',
  token: true,
  hacer: async ({ usuario }) => {
    const lista = await db.query.pedidos.findMany({
      where: (p, { eq }) => eq(p.usuarioId, usuario.id),
      orderBy: (p, { desc }) => desc(p.id),
      with: { lineas: { with: { producto: { columns: { nombre: true, dibujo: true, color: true } } } } },
    });
    return { estado: 200, datos: lista };
  },
});
// FIN PASO 9

// PASO 10: La misma API, con Express
// Express hace lo que escribiste a mano en el paso 1: buscar la ruta (con sus :huecos en
// pedido.params), leer la query (pedido.query) y el cuerpo en JSON (express.json(), en pedido.body),
// y entregar los archivos de publico/ (express.static). Las rutas son las mismas de la lista: cada
// una se registra con app.get o app.post y corre con la misma función correr().
// El último app.use, con cuatro parámetros, es el manejador de errores: ahí llega el JSON roto que
// no pudo leer express.json().
// Desde aquí, «atender» es app: el servidor http es el mismo, y nada de la API cambia por fuera.
const app = express();
app.use(express.json({ limit: '100kb' }));
for (const ruta of rutas) {
  app[ruta.metodo.toLowerCase()](ruta.ruta, async (pedido, respuesta) => {
    const entrada = { params: pedido.params, query: pedido.query, cuerpo: pedido.body ?? {} };
    const { estado, datos } = await correr(ruta, entrada, pedido);
    respuesta.status(estado).json(datos);
  });
}
app.use('/api', (pedido, respuesta) => respuesta.status(404).json({ error: `No existe ${pedido.method} ${pedido.originalUrl.split('?')[0]}` }));
app.use(express.static(PUBLICO));
app.use((error, pedido, respuesta, siguiente) => {
  respuesta.status(error.status ?? 500).json({ error: error.type === 'entity.parse.failed' ? 'El cuerpo no es JSON válido' : 'Algo falló en el servidor' });
});
atender = app;
// FIN PASO 10

// ARRANQUE (desde el PASO 1): escuchar
servidor.listen(PUERTO, () => console.log(`La API de Don Lucho, en http://localhost:${PUERTO}`));
