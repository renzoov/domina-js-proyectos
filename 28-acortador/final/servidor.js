// Cortito: un servidor de enlaces cortos, hecho con Node y sin librerías.
// localhost:3000/cusco te lleva al enlace largo, y cada visita queda contada en node:sqlite.
// Se corre con `npm run dev`, que es `node --watch --env-file=.env servidor.js` (Node 22.13 o más nuevo).
// El panel (la carpeta publico/) muestra los enlaces, sus clics y los pedidos en vivo.

import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { ENLACES, clicsDeEjemplo } from './semilla.js';

// Lo que cambia de una computadora a otra viene de las variables de entorno: --env-file las lee de .env
const PUERTO = Number(process.env.PUERTO ?? 3000);
const BASE = process.env.BASE ?? 'enlaces.db'; // ':memory:' en las pruebas: una base que no toca el disco
const CLAVE_PANEL = process.env.CLAVE_PANEL ?? randomBytes(9).toString('base64url');
const CARPETA = fileURLToPath(new URL('publico', import.meta.url)); // lo único que se entrega tal cual
// ¿Lo corrieron (node servidor.js) o lo importaron (las pruebas)? Solo si lo corrieron, escucha
const esPrincipal = Boolean(process.argv[1]) && resolve(process.argv[1]) === fileURLToPath(import.meta.url);

// PASO 1: el servidor y sus rutas
// Cada ruta es un método y un camino, con partes que cambian (:clave). Lo que no es una ruta ni un
// archivo del panel es una clave corta: GET /cusco.
const TIPOS = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
};
const rutas = [];

/** Anota una ruta: ruta('GET', '/api/enlaces/:clave', atender) */
function ruta(metodo, camino, atender) {
  const partes = camino.split('/');
  rutas.push({ metodo, partes, atender });
}

/** La ruta que corresponde a este pedido, con sus partes variables: { clave: 'cusco' } */
function buscarRuta(metodo, camino) {
  const pedidas = camino.split('/');
  for (const r of rutas) {
    if (r.metodo !== metodo || r.partes.length !== pedidas.length) continue;
    const params = {};
    const coincide = r.partes.every((parte, i) => {
      if (parte.startsWith(':')) return (params[parte.slice(1)] = decodeURIComponent(pedidas[i])) !== '';
      return parte === pedidas[i];
    });
    if (coincide) return { atender: r.atender, params };
  }
  return null;
}

function responder(respuesta, estado, dato) {
  if (dato === undefined) return respuesta.writeHead(estado).end();
  respuesta.writeHead(estado, { 'Content-Type': 'application/json; charset=utf-8' });
  respuesta.end(JSON.stringify(dato));
}

/** Un archivo de publico/, o false si no hay. Nunca sale de esa carpeta: ni servidor.js, ni .env, ni la base */
async function servirArchivo(respuesta, camino) {
  const tipo = TIPOS[extname(camino === '/' ? '/index.html' : camino)];
  if (!tipo) return false;
  const archivo = resolve(CARPETA, '.' + (camino === '/' ? '/index.html' : decodeURIComponent(camino)));
  if (!archivo.startsWith(CARPETA + sep)) return false;
  try {
    const contenido = await readFile(archivo);
    respuesta.writeHead(200, { 'Content-Type': tipo });
    respuesta.end(contenido);
    return true;
  } catch {
    return false;
  }
}

async function atender(pedido, respuesta) {
  const url = new URL(pedido.url, 'http://localhost');
  ponerEncabezados(respuesta); // PASO 7
  anotar(pedido, respuesta, url); // PASO 8
  try {
    const encontrada = buscarRuta(pedido.method, url.pathname);
    if (encontrada) return await encontrada.atender(pedido, respuesta, encontrada.params);
    if (pedido.method === 'GET' && (await servirArchivo(respuesta, url.pathname))) return;
    if (pedido.method === 'GET' && !url.pathname.slice(1).includes('/')) return redirigir(pedido, respuesta, url.pathname.slice(1)); // PASO 3
    responder(respuesta, 404, { error: 'No existe esa dirección' });
  } catch (error) {
    console.error(error);
    if (!respuesta.headersSent) responder(respuesta, 500, { error: 'Algo falló en el servidor' });
  }
}
// FIN PASO 1

// PASO 2: la base de datos (node:sqlite)
// Dos tablas: los enlaces, y un clic por fila. Las consultas se preparan una vez y se usan muchas,
// siempre con «?»: los datos viajan aparte del SQL y nunca se mezclan con él.
const db = new DatabaseSync(BASE);
db.exec(`
  PRAGMA foreign_keys = ON;
  CREATE TABLE IF NOT EXISTS enlaces (
    clave   TEXT PRIMARY KEY,
    destino TEXT NOT NULL,
    titulo  TEXT,
    foto    TEXT,
    creado  INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS clics (
    id        INTEGER PRIMARY KEY,
    clave     TEXT NOT NULL REFERENCES enlaces (clave) ON DELETE CASCADE,
    fecha     INTEGER NOT NULL,
    visitante TEXT,
    origen    TEXT
  );
  CREATE INDEX IF NOT EXISTS clics_por_clave ON clics (clave, fecha);
`);

const sql = {
  todos: db.prepare(`
    SELECT e.clave, e.destino, e.titulo, e.foto, e.creado,
           COUNT(c.id) AS clics, COUNT(DISTINCT c.visitante) AS personas
    FROM enlaces e LEFT JOIN clics c ON c.clave = e.clave
    GROUP BY e.clave ORDER BY clics DESC, e.creado DESC`),
  uno: db.prepare('SELECT * FROM enlaces WHERE clave = ?'),
  crear: db.prepare('INSERT INTO enlaces (clave, destino, titulo, foto, creado) VALUES (?, ?, ?, ?, ?)'),
  clic: db.prepare('INSERT INTO clics (clave, fecha, visitante, origen) VALUES (?, ?, ?, ?)'),
  cuantos: db.prepare('SELECT COUNT(*) AS n FROM enlaces'),
};

/** La primera vez, con la base vacía, carga los enlaces de ejemplo y sus clics, todo junto */
function sembrar() {
  if (sql.cuantos.get().n > 0) return;
  const ahora = Date.now();
  db.exec('BEGIN');
  for (const e of ENLACES) sql.crear.run(e.clave, e.destino, e.titulo, e.foto, ahora - e.hace * 86_400_000);
  for (const c of clicsDeEjemplo(ahora)) sql.clic.run(c.clave, c.fecha, c.visitante, c.origen);
  db.exec('COMMIT');
}
sembrar();

ruta('GET', '/api/enlaces', (pedido, respuesta) => {
  if (!conSesion(pedido)) return responder(respuesta, 401, { error: 'Entra al panel primero' }); // PASO 5
  responder(respuesta, 200, sql.todos.all());
});
// FIN PASO 2

// PASO 3: redirigir y contar el clic
// 302 y no 301: un 301 el navegador lo recuerda para siempre, y la próxima vez ni pregunta (y no se
// cuenta). La cookie «visitante» dice si es alguien nuevo; HttpOnly: ningún script la puede leer.
const UN_ANO = 60 * 60 * 24 * 365;

function leerCookies(pedido) {
  const cookies = {};
  for (const par of (pedido.headers.cookie ?? '').split(';')) {
    const [nombre, ...valor] = par.trim().split('=');
    if (nombre) cookies[nombre] = decodeURIComponent(valor.join('='));
  }
  return cookies;
}

/** De dónde vino el clic: el sitio de la página que tenía el enlace, o «directo» */
function origenDe(referer) {
  try {
    return new URL(referer).hostname || 'directo';
  } catch {
    return 'directo';
  }
}

function redirigir(pedido, respuesta, clave) {
  const enlace = sql.uno.get(clave);
  if (!enlace) {
    // Sin repetir la clave en la página: lo que viene en la dirección lo escribió cualquiera
    respuesta.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
    return respuesta.end('<!doctype html><html lang="es"><meta charset="utf-8"><title>No existe</title><p>Ese enlace corto no existe. Revisa que esté bien escrito.</p></html>');
  }
  let { visitante } = leerCookies(pedido);
  if (!/^[\w-]{16,40}$/.test(visitante ?? '')) {
    visitante = randomBytes(12).toString('base64url');
    respuesta.setHeader('Set-Cookie', `visitante=${visitante}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${UN_ANO}`);
  }
  sql.clic.run(clave, Date.now(), visitante, origenDe(pedido.headers.referer));
  respuesta.writeHead(302, { Location: enlace.destino, 'Cache-Control': 'no-store' });
  respuesta.end();
}
// FIN PASO 3

// PASO 4: validar el destino (que nadie use Cortito para engañar)
// Un acortador esconde adónde lleva el enlace: es justo lo que busca quien quiere engañar. Por eso
// solo acepta http y https, sin usuario ni contraseña antes de la @ y sin apuntar a sí mismo.
const RESERVADAS = new Set(['api', 'index.html', 'estilos.css', 'app.js', 'fotos', 'fuentes', 'favicon.ico', 'robots.txt']);

/** null si la clave sirve; si no, por qué */
export function validarClave(clave) {
  if (typeof clave !== 'string' || !/^[a-z0-9](?:[a-z0-9-]{0,28}[a-z0-9])?$/.test(clave)) {
    return 'La clave lleva de 1 a 30 letras minúsculas, cifras o guiones, sin guion al principio ni al final.';
  }
  if (RESERVADAS.has(clave)) return `«${clave}» la usa el servidor: elige otra.`;
  return null;
}

/** { url } con el enlace ya normalizado, o { error } */
export function validarDestino(texto) {
  if (typeof texto !== 'string' || !texto.trim() || texto.length > 2000) return { error: 'Escribe un enlace de hasta 2000 caracteres.' };
  let url;
  try {
    url = new URL(texto.trim());
  } catch {
    return { error: 'Eso no es un enlace completo: tiene que empezar con https://' };
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return { error: 'Solo enlaces http o https: nada de javascript:, data: ni file:.' };
  if (url.username || url.password) return { error: 'El enlace trae un usuario antes de la @, un truco para que parezca de otro sitio.' };
  if (!url.hostname.includes('.') || ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)) {
    return { error: 'El enlace apunta a esta misma computadora: un enlace corto tiene que llevar a un sitio público.' };
  }
  return { url: url.href };
}

/** Una clave al azar de 5 letras, sin las que se confunden (l, 1, o, 0) */
function claveNueva() {
  const letras = 'abcdefghijkmnpqrstuvwxyz23456789';
  let clave;
  do clave = Array.from(randomBytes(5), (b) => letras[b % letras.length]).join('');
  while (sql.uno.get(clave));
  return clave;
}
// FIN PASO 4

// PASO 5: entrar al panel, crear y borrar
// Solo quien sabe la clave del panel (en .env) crea y borra. Al entrar recibe una cookie de sesión:
// HttpOnly (ningún script la lee) y SameSite=Strict (otro sitio no puede mandarla en tu nombre).
const OCHO_HORAS = 8 * 60 * 60;
const sesiones = new Map(); // id de la sesión → cuándo vence

function conSesion(pedido) {
  const vence = sesiones.get(leerCookies(pedido).sesion);
  return vence !== undefined && vence > Date.now();
}

/** Compara las claves en tiempo constante: si no, lo que tarda en decir «no» da pistas */
function mismaClave(a, b) {
  const huella = (texto) => createHash('sha256').update(texto).digest();
  return timingSafeEqual(huella(a), huella(b));
}

/** El cuerpo como JSON, con tope: null si no es JSON, si es muy largo o si viene roto */
async function leerJson(pedido, tope = 4096) {
  // Un formulario de otro sitio no puede mandar application/json sin pedir permiso antes (CORS)
  if (!pedido.headers['content-type']?.startsWith('application/json')) return null;
  let texto = '';
  for await (const trozo of pedido) {
    texto += trozo;
    if (texto.length > tope) return null;
  }
  try {
    return JSON.parse(texto);
  } catch {
    return null;
  }
}

ruta('POST', '/api/entrar', async (pedido, respuesta) => {
  const dato = await leerJson(pedido);
  if (typeof dato?.clave !== 'string' || !mismaClave(dato.clave, CLAVE_PANEL)) return responder(respuesta, 401, { error: 'Esa no es la clave del panel' });
  const id = randomBytes(24).toString('base64url');
  sesiones.set(id, Date.now() + OCHO_HORAS * 1000);
  respuesta.setHeader('Set-Cookie', `sesion=${id}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${OCHO_HORAS}`);
  responder(respuesta, 204);
});

ruta('GET', '/api/sesion', (pedido, respuesta) => responder(respuesta, 200, { dentro: conSesion(pedido) }));

ruta('POST', '/api/salir', (pedido, respuesta) => {
  sesiones.delete(leerCookies(pedido).sesion);
  respuesta.setHeader('Set-Cookie', 'sesion=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0');
  responder(respuesta, 204);
});

ruta('POST', '/api/enlaces', async (pedido, respuesta) => {
  if (!conSesion(pedido)) return responder(respuesta, 401, { error: 'Entra al panel primero' });
  const dato = await leerJson(pedido);
  if (!dato) return responder(respuesta, 400, { error: 'Manda un JSON con { destino, clave }' });
  const clave = typeof dato.clave === 'string' && dato.clave.trim() ? dato.clave.trim().toLowerCase() : claveNueva();
  const errorClave = validarClave(clave);
  if (errorClave) return responder(respuesta, 400, { error: errorClave });
  const destino = validarDestino(dato.destino);
  if (destino.error) return responder(respuesta, 400, { error: destino.error });
  if (sql.uno.get(clave)) return responder(respuesta, 409, { error: `/${clave} ya existe: elige otra clave.` });
  sql.crear.run(clave, destino.url, new URL(destino.url).hostname, null, Date.now());
  responder(respuesta, 201, { ...sql.uno.get(clave), clics: 0, personas: 0 });
});

ruta('DELETE', '/api/enlaces/:clave', (pedido, respuesta, { clave }) => {
  if (!conSesion(pedido)) return responder(respuesta, 401, { error: 'Entra al panel primero' });
  // Con ON DELETE CASCADE, la base borra también sus clics
  const { changes } = db.prepare('DELETE FROM enlaces WHERE clave = ?').run(clave);
  if (!changes) return responder(respuesta, 404, { error: 'No existe ese enlace' });
  responder(respuesta, 204);
});
// FIN PASO 5

// PASO 6: las estadísticas de un enlace
// SQLite agrupa los clics por día y cuenta las personas distintas. El panel muestra el resultado y
// también la consulta misma, tal como corre.
export const CONSULTA_POR_DIA = `SELECT date(fecha / 1000, 'unixepoch', 'localtime') AS dia,
       COUNT(*) AS clics, COUNT(DISTINCT visitante) AS personas
FROM clics WHERE clave = ? AND fecha >= ?
GROUP BY dia ORDER BY dia`;
const porDia = db.prepare(CONSULTA_POR_DIA);
const origenes = db.prepare('SELECT origen, COUNT(*) AS clics FROM clics WHERE clave = ? GROUP BY origen ORDER BY clics DESC LIMIT 4');
const DIAS = 14;

/** «2026-12-06» de hace n días, en la hora de esta computadora, como date(…, 'localtime') */
function diaDeHace(n) {
  const dia = new Date();
  dia.setDate(dia.getDate() - n);
  return `${dia.getFullYear()}-${String(dia.getMonth() + 1).padStart(2, '0')}-${String(dia.getDate()).padStart(2, '0')}`;
}

ruta('GET', '/api/enlaces/:clave/clics', (pedido, respuesta, { clave }) => {
  if (!conSesion(pedido)) return responder(respuesta, 401, { error: 'Entra al panel primero' });
  const enlace = sql.todos.all().find((e) => e.clave === clave);
  if (!enlace) return responder(respuesta, 404, { error: 'No existe ese enlace' });
  const desde = new Date(`${diaDeHace(DIAS - 1)}T00:00`).getTime();
  const filas = new Map(porDia.all(clave, desde).map((f) => [f.dia, f]));
  // Los días sin clics no salen en la consulta: se agregan con 0, para que el gráfico no tenga huecos
  const dias = Array.from({ length: DIAS }, (_, i) => filas.get(diaDeHace(DIAS - 1 - i)) ?? { dia: diaDeHace(DIAS - 1 - i), clics: 0, personas: 0 });
  responder(respuesta, 200, { clave, clics: enlace.clics, personas: enlace.personas, dias, origenes: origenes.all(clave), consulta: CONSULTA_POR_DIA });
});
// FIN PASO 6

// PASO 7: encabezados de seguridad
// Le dicen al navegador qué puede hacer la página: solo scripts y estilos de este mismo servidor (CSP),
// que no adivine el tipo de un archivo, que no la meta en un iframe de otro sitio y que no cuente
// de dónde viene la gente cuando sale del panel.
function ponerEncabezados(respuesta) {
  respuesta.setHeader('Content-Security-Policy', "default-src 'self'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
  respuesta.setHeader('X-Content-Type-Options', 'nosniff');
  respuesta.setHeader('Referrer-Policy', 'no-referrer');
  respuesta.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
}
// FIN PASO 7

// PASO 8: los pedidos en vivo (Server-Sent Events)
// Cada pedido que termina se anota y se manda al panel por un stream que no se cierra. Se anota el
// nombre de cada cookie, nunca su valor: una sesión anotada sería una sesión robada.
const oyentes = new Set();
const ultimos = []; // los 40 últimos, para el que recién abre el panel

function anotar(pedido, respuesta, url) {
  if (url.pathname === '/api/eventos' || /\.(css|js|jpg|svg|woff2)$/.test(url.pathname)) return;
  const inicio = performance.now();
  respuesta.on('finish', () => {
    const cookie = String(respuesta.getHeader('Set-Cookie') ?? '');
    const linea = {
      hora: Date.now(),
      metodo: pedido.method,
      ruta: url.pathname,
      estado: respuesta.statusCode,
      ms: Math.round(performance.now() - inicio),
      destino: respuesta.getHeader('Location') ?? null,
      cookie: cookie ? cookie.replace(/=[^;]*/, '=…') : null,
      origen: origenDe(pedido.headers.referer),
    };
    ultimos.push(linea);
    if (ultimos.length > 40) ultimos.shift();
    for (const oyente of oyentes) oyente.write(`data: ${JSON.stringify(linea)}\n\n`);
  });
}

ruta('GET', '/api/eventos', (pedido, respuesta) => {
  if (!conSesion(pedido)) return responder(respuesta, 401, { error: 'Entra al panel primero' });
  respuesta.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache' });
  respuesta.write('retry: 2000\n\n');
  // Los que ya pasaron van con otro nombre de evento: el panel los muestra, pero no los vuelve a contar
  for (const linea of ultimos) respuesta.write(`event: antes\ndata: ${JSON.stringify(linea)}\n\n`);
  oyentes.add(respuesta);
  pedido.on('close', () => oyentes.delete(respuesta));
});

// Un comentario cada 15 segundos, para que nadie en el camino corte la conexión por callada.
// unref(): este reloj solo no mantiene vivo a Node (así las pruebas terminan solas)
setInterval(() => {
  for (const oyente of oyentes) oyente.write(': sigo aquí\n\n');
}, 15_000).unref();
// FIN PASO 8

// ARRANQUE (desde el PASO 1): crear el servidor y, si lo corrieron, escuchar
export const servidor = createServer(atender);
if (esPrincipal) {
  servidor.listen(PUERTO, () => {
    console.log(`Cortito en http://localhost:${PUERTO}`);
    if (!process.env.CLAVE_PANEL) console.log(`No hay CLAVE_PANEL en .env: por esta vez, la clave es ${CLAVE_PANEL}`);
  });
}
