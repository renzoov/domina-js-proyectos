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
import express from 'express';
import { fileURLToPath } from 'node:url';
import { mirar } from './vista.js';
import { prisma, consultas } from './db.js'; // PASO 4
import bcrypt from 'bcrypt'; // PASO 6
import { randomBytes } from 'node:crypto'; // PASO 6

const app = express();
app.use(express.static(fileURLToPath(new URL('publico', import.meta.url))));
app.use(express.json());

app.get('/api/esquema', async (pedido, respuesta) => {
  respuesta.json(await mirar());
});
// FIN PASO 1

// PASO 4: Leer con Prisma
// prisma.libro es la tabla Libro, con sus métodos: findMany (varias filas), findUnique (una, por un
// campo @id o @unique), findFirst (la primera que cumpla), count, create, update, delete…
// include trae las filas relacionadas en la misma respuesta: los préstamos del libro, y de cada
// préstamo, su socio. where filtra (devuelto: null es «todavía no lo devolvieron») y select elige
// las columnas: del socio basta el nombre (su correo y su clave no salen de aquí).
// Lo que contesta es JSON tal cual: las fechas (DateTime) llegan a la página como texto ISO.
// /api/consultas: las últimas consultas que Prisma le mandó a SQLite (las anota db.js).
app.get('/api/libros', async (pedido, respuesta) => {
  const libros = await prisma.libro.findMany({
    orderBy: { titulo: 'asc' },
    include: {
      prestamos: {
        where: { devuelto: null },
        include: { socio: { select: { nombre: true } } },
      },
    },
  });
  // Un libro tiene a lo más un préstamo sin devolver: el de quien lo tiene ahora
  respuesta.json(libros.map(({ prestamos, ...libro }) => ({ ...libro, prestamo: prestamos[0] ?? null })));
});

app.get('/api/consultas', (pedido, respuesta) => {
  respuesta.json(consultas);
});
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
const DURACION_SESION = 7 * 24 * 60 * 60 * 1000; // una semana
const HASH_DE_NADIE = await bcrypt.hash('nadie-tiene-esta-clave', 10);

/** El valor de una cookie del pedido (las cookies llegan juntas: «a=1; sesion=xyz») */
function leerCookie(pedido, nombre) {
  for (const parte of (pedido.headers.cookie ?? '').split(';')) {
    const [clave, ...valor] = parte.trim().split('=');
    if (clave === nombre) return decodeURIComponent(valor.join('='));
  }
  return null;
}

/** El socio de la sesión del pedido, o null si no hay sesión o ya venció */
async function socioDeLaSesion(pedido) {
  const id = leerCookie(pedido, 'sesion');
  if (!id) return null;
  const sesion = await prisma.sesion.findUnique({
    where: { id },
    include: { socio: { select: { id: true, nombre: true, correo: true } } },
  });
  if (!sesion || sesion.expira < new Date()) return null;
  return sesion.socio;
}

app.post('/api/entrar', async (pedido, respuesta) => {
  const { correo, clave } = pedido.body ?? {};
  if (typeof correo !== 'string' || typeof clave !== 'string') {
    return respuesta.status(400).json({ error: 'Faltan el correo o la contraseña' });
  }
  const socio = await prisma.socio.findUnique({ where: { correo: correo.trim().toLowerCase() } });
  const coincide = await bcrypt.compare(clave, socio?.clave ?? HASH_DE_NADIE);
  if (!socio || !coincide) return respuesta.status(401).json({ error: 'El correo o la contraseña no coinciden' });

  const sesion = await prisma.sesion.create({
    data: { id: randomBytes(32).toString('base64url'), socioId: socio.id, expira: new Date(Date.now() + DURACION_SESION) },
  });
  respuesta.cookie('sesion', sesion.id, { httpOnly: true, sameSite: 'lax', maxAge: DURACION_SESION, path: '/' });
  respuesta.json({ id: socio.id, nombre: socio.nombre, correo: socio.correo });
});

// Quién entró, con los libros que tiene ahora
app.get('/api/yo', async (pedido, respuesta) => {
  const socio = await socioDeLaSesion(pedido);
  if (!socio) return respuesta.status(401).json({ error: 'No has entrado' });
  const prestamos = await prisma.prestamo.findMany({
    where: { socioId: socio.id, devuelto: null },
    include: { libro: true },
    orderBy: { creado: 'asc' },
  });
  respuesta.json({ ...socio, prestamos });
});

// Salir es borrar la fila: aunque alguien se hubiera copiado la cookie, ya no sirve
app.post('/api/salir', async (pedido, respuesta) => {
  const id = leerCookie(pedido, 'sesion');
  if (id) await prisma.sesion.deleteMany({ where: { id } });
  respuesta.clearCookie('sesion', { path: '/' });
  respuesta.status(204).end();
});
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
const MAXIMO_DE_LIBROS = 3;

class Rechazo extends Error {
  constructor(estado, mensaje) {
    super(mensaje);
    this.estado = estado;
  }
}

async function conSocio(pedido, respuesta, siguiente) {
  const socio = await socioDeLaSesion(pedido);
  if (!socio) return respuesta.status(401).json({ error: 'Primero entra con tu correo y tu contraseña' });
  pedido.socio = socio;
  siguiente();
}

app.post('/api/prestamos', conSocio, async (pedido, respuesta) => {
  const libroId = Number(pedido.body?.libroId);
  const socioId = pedido.socio.id;
  try {
    const prestamo = await prisma.$transaction(async (tx) => {
      const libro = await tx.libro.findUnique({ where: { id: libroId } });
      if (!libro) throw new Rechazo(404, 'Ese libro no existe');
      const afuera = await tx.prestamo.findFirst({ where: { libroId, devuelto: null } });
      if (afuera) throw new Rechazo(409, `«${libro.titulo}» ya está prestado`);
      const activos = await tx.prestamo.count({ where: { socioId, devuelto: null } });
      if (activos >= MAXIMO_DE_LIBROS) throw new Rechazo(409, `Ya tienes ${MAXIMO_DE_LIBROS} libros: devuelve uno primero`);
      const vencidos = await tx.prestamo.count({ where: { socioId, devuelto: null, vence: { lt: new Date() } } }); // PASO 8
      if (vencidos) throw new Rechazo(409, 'Tienes un libro vencido: devuélvelo antes de llevarte otro'); // PASO 8
      return tx.prestamo.create({
        data: {
          socioId,
          libroId,
          vence: new Date(Date.now() + DIAS_DE_PRESTAMO * DIA), // PASO 8
        },
        include: { libro: true },
      });
    });
    respuesta.status(201).json(prestamo);
  } catch (error) {
    if (error instanceof Rechazo) return respuesta.status(error.estado).json({ error: error.message });
    throw error;
  }
});

app.post('/api/prestamos/:id/devolver', conSocio, async (pedido, respuesta) => {
  const { count } = await prisma.prestamo.updateMany({
    where: { id: Number(pedido.params.id), socioId: pedido.socio.id, devuelto: null },
    data: { devuelto: new Date() },
  });
  if (count === 0) return respuesta.status(404).json({ error: 'No tienes ese préstamo' });
  respuesta.status(204).end();
});
// FIN PASO 7

// PASO 8: La fecha de devolución
// Después de la migración «vence», cada préstamo tiene su fecha: 14 días desde que sale. Agrega tres
// líneas en la ruta de prestar (paso 7): la fecha al crear el préstamo, y la regla de que con un libro
// vencido no te llevas otro. En Prisma, los filtros de fechas y números se escriben como objetos:
// { lt: fecha } es «menor que» (lt, lte, gt, gte).
// /api/vencidos: los préstamos que siguen afuera y ya pasaron su fecha, el más atrasado primero.
const DIA = 24 * 60 * 60 * 1000;
const DIAS_DE_PRESTAMO = 14;

app.get('/api/vencidos', async (pedido, respuesta) => {
  const vencidos = await prisma.prestamo.findMany({
    where: { devuelto: null, vence: { lt: new Date() } },
    include: { socio: { select: { nombre: true } }, libro: { select: { titulo: true } } },
    orderBy: { vence: 'asc' },
  });
  respuesta.json(vencidos);
});
// FIN PASO 8

// PASO 9: Renovar
// Renovar es mover vence 7 días más, hasta 2 veces, y solo si no venció (un vencido se devuelve).
// update cambia una fila por su id; { increment: 1 } suma sobre lo que hay en la base, sin leerlo
// antes. La columna renovaciones llega con la migración «renovaciones», con @default(0): por eso
// los préstamos que ya existían la reciben en 0, sin editar la migración a mano.
const MAXIMO_DE_RENOVACIONES = 2;
const DIAS_DE_RENOVACION = 7;

app.post('/api/prestamos/:id/renovar', conSocio, async (pedido, respuesta) => {
  const prestamo = await prisma.prestamo.findFirst({
    where: { id: Number(pedido.params.id), socioId: pedido.socio.id, devuelto: null },
  });
  if (!prestamo) return respuesta.status(404).json({ error: 'No tienes ese préstamo' });
  if (prestamo.vence < new Date()) return respuesta.status(409).json({ error: 'Ya venció: hay que devolverlo' });
  if (prestamo.renovaciones >= MAXIMO_DE_RENOVACIONES) {
    return respuesta.status(409).json({ error: `Ya lo renovaste ${MAXIMO_DE_RENOVACIONES} veces` });
  }
  const renovado = await prisma.prestamo.update({
    where: { id: prestamo.id },
    data: { vence: new Date(prestamo.vence.getTime() + DIAS_DE_RENOVACION * DIA), renovaciones: { increment: 1 } },
    include: { libro: true },
  });
  respuesta.json(renovado);
});
// FIN PASO 9

// ARRANQUE (desde el PASO 1): escuchar
app.listen(PUERTO, () => console.log(`La Biblioteca del Barrio, en http://localhost:${PUERTO}`));
