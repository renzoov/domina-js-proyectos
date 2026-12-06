// Tambo, parte B: el servidor. Es Node sin librerías: node:http para la página, Server-Sent Events
// para el tiempo real y node:sqlite para el historial.
// Se corre desde esta carpeta con `node servidor.js` (Node 22.13 o más nuevo) y queda en http://localhost:3000.
// Otro puerto: PUERTO=4000 node servidor.js (en PowerShell: $env:PUERTO=4000; node servidor.js).

import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, resolve, sep } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import tambo from './guion.js';

const { PERSONAS, SALAS, historialInicial, ACTORES, correrGuion } = tambo;
const PUERTO = Number(process.env.PUERTO ?? 3000);
const CARPETA = import.meta.dirname;

// PASO 8: servir la página con node:http
// createServer() recibe una función que se llama con cada pedido: el pedido (qué ruta, qué método,
// qué encabezados) y la respuesta, que se escribe de a poco y se cierra con end().
// Las rutas de la API van en el objeto rutas; todo lo demás que se pida con GET es un archivo.
const TIPOS = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.woff2': 'font/woff2',
};

const rutas = {}; // 'GET /estado' → la función que la atiende (las agregan los pasos que siguen)

function responder(respuesta, codigo, cuerpo) {
  respuesta.writeHead(codigo, { 'Content-Type': 'application/json; charset=utf-8' });
  respuesta.end(JSON.stringify(cuerpo));
}

async function servirArchivo(ruta, respuesta) {
  const archivo = resolve(CARPETA, '.' + decodeURIComponent(ruta === '/' ? '/index.html' : ruta));
  const tipo = TIPOS[extname(archivo)];
  // resolve() deshace los «..»: si lo pedido queda fuera de la carpeta (/..%2F..%2Fsecreto.txt), no se sirve.
  // Y solo se sirven los tipos de la lista: ni la base de datos (tambo.db) ni nada que no sea de la página.
  if (!archivo.startsWith(CARPETA + sep) || !tipo) return responder(respuesta, 404, { error: 'No existe' });
  try {
    const datos = await readFile(archivo);
    respuesta.writeHead(200, { 'Content-Type': tipo });
    respuesta.end(datos);
  } catch {
    responder(respuesta, 404, { error: 'No existe' });
  }
}

async function atender(pedido, respuesta) {
  ponerEncabezados(respuesta); // PASO 11
  const url = new URL(pedido.url, 'http://localhost');
  const ruta = rutas[`${pedido.method} ${url.pathname}`];
  try {
    if (ruta) return await ruta(pedido, respuesta, url);
    if (pedido.method === 'GET') return await servirArchivo(url.pathname, respuesta);
    responder(respuesta, 405, { error: 'Método no permitido' });
  } catch (error) {
    console.error(error);
    if (!respuesta.headersSent) responder(respuesta, 500, { error: 'Algo falló en el servidor' });
  }
}

const servidor = createServer(atender);
// FIN PASO 8

// PASO 9: tiempo real con Server-Sent Events
// GET /eventos no termina nunca: la respuesta queda abierta y el servidor escribe en ella cada vez
// que pasa algo, con el formato de SSE («data: …» y una línea vacía). Mientras tanto, el event loop
// de Node sigue atendiendo a todos los demás: una conexión abierta no ocupa a nadie.
// POST /enviar recibe lo que manda una pestaña (un mensaje, un latido…) y se lo pasa a todas.
const clientes = new Set();

rutas['GET /eventos'] = (pedido, respuesta, url) => {
  respuesta.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' });
  respuesta.write('retry: 2000\n\n'); // si se corta, el navegador vuelve a intentar a los 2 segundos
  reenviarDesde(pedido.headers['last-event-id'] ?? url.searchParams.get('desde'), respuesta); // PASO 10
  clientes.add(respuesta);
  // Rosa y Lucho viven en el servidor: se presentan enseguida, sin esperar a su próximo latido
  for (const persona of ACTORES) respuesta.write(`data: ${JSON.stringify({ tipo: 'latido', persona, pestana: 'guion' })}\n\n`);
  pedido.on('close', () => clientes.delete(respuesta));
};

rutas['GET /estado'] = (pedido, respuesta) => responder(respuesta, 200, { servidor: 'tambo', conectados: clientes.size });

rutas['POST /enviar'] = async (pedido, respuesta) => {
  let dato = await leerJson(pedido);
  if (dato === null) return responder(respuesta, 400, { error: 'Eso no es JSON, o es demasiado largo' });
  const error = validar(dato); // PASO 11
  if (error) return responder(respuesta, error.codigo, { error: error.texto }); // PASO 11
  dato = limpiar(dato); // PASO 11
  publicar(dato);
  respuesta.writeHead(204).end();
};

/** Lee el cuerpo del pedido, de a trozos, sin pasar de 4 KB: nadie puede mandar un mensaje de 1 GB */
async function leerJson(pedido, limite = 4_096) {
  let texto = '';
  for await (const trozo of pedido) {
    texto += trozo;
    if (texto.length > limite) return null;
  }
  try {
    return JSON.parse(texto);
  } catch {
    return null;
  }
}

function emitir(dato, id) {
  const evento = `${id ? `id: ${id}\n` : ''}data: ${JSON.stringify(dato)}\n\n`;
  for (const cliente of clientes) cliente.write(evento);
}

function publicar(dato) {
  let id = null;
  if (dato.tipo === 'mensaje') id = guardar(dato); // PASO 10
  if (dato.tipo === 'mensaje' && id === null) return; // PASO 10
  emitir(dato, id);
}

// Un comentario (una línea que empieza con «:») cada 15 segundos, para que nadie en el camino
// cierre la conexión por estar callada
setInterval(() => {
  for (const cliente of clientes) cliente.write(': sigo aquí\n\n');
}, 15_000);

// Ahora el guion de Rosa y Lucho lo corre el servidor: ya no hace falta una pestaña líder
function empezarGuion() {
  correrGuion({
    escribiendo: (persona, sala) => publicar({ tipo: 'escribiendo', persona, sala }),
    enviar: (mensaje) => publicar({ tipo: 'mensaje', ...mensaje }),
    latido: (persona) => publicar({ tipo: 'latido', persona, pestana: 'guion' }),
  });
}
// FIN PASO 9

// PASO 10: el historial en node:sqlite, y ponerse al día al reconectar
// DatabaseSync abre (o crea) la base de datos en un archivo. Es síncrona: cada consulta frena el
// event loop un instante, pero para un chat chico son microsegundos. Las consultas se preparan
// una vez y se usan muchas, con «?» en lugar de los valores: así nadie puede colar SQL en un mensaje.
const db = new DatabaseSync(join(CARPETA, 'tambo.db'));
db.exec(`CREATE TABLE IF NOT EXISTS mensajes (
  n       INTEGER PRIMARY KEY AUTOINCREMENT,
  id      TEXT NOT NULL UNIQUE,
  sala    TEXT NOT NULL,
  persona TEXT NOT NULL,
  texto   TEXT NOT NULL,
  foto    TEXT,
  hora    INTEGER NOT NULL
)`);
const insertar = db.prepare('INSERT OR IGNORE INTO mensajes (id, sala, persona, texto, foto, hora) VALUES (?, ?, ?, ?, ?, ?)');
const desde = db.prepare('SELECT * FROM mensajes WHERE n > ? ORDER BY n LIMIT 500');
const ultimos = db.prepare('SELECT * FROM (SELECT * FROM mensajes ORDER BY n DESC LIMIT 500) ORDER BY n');
const contar = db.prepare('SELECT count(*) AS total FROM mensajes');

/** Guarda un mensaje y devuelve su número (el id del evento), o null si ya estaba */
function guardar(m) {
  const { changes, lastInsertRowid } = insertar.run(m.id, m.sala, m.persona, m.texto, m.foto ?? null, m.hora);
  return changes ? Number(lastInsertRowid) : null;
}

if (contar.get().total === 0) for (const m of historialInicial()) guardar(m);

rutas['GET /historial'] = (pedido, respuesta) => {
  const filas = ultimos.all();
  responder(respuesta, 200, { mensajes: filas.map(({ n, ...m }) => m), ultimo: filas.at(-1)?.n ?? 0 });
};

/** Le manda a una conexión nueva los mensajes que se perdió: los que vienen después del número que trae */
function reenviarDesde(ultimo, respuesta) {
  const n = Number(ultimo);
  if (!ultimo || !Number.isInteger(n)) return;
  for (const { n: id, ...m } of desde.all(n)) respuesta.write(`id: ${id}\ndata: ${JSON.stringify({ tipo: 'mensaje', ...m })}\n\n`);
}
// FIN PASO 10

// PASO 11: no confiar en lo que llega
// Cualquiera puede mandar cualquier cosa a POST /enviar, no solo tu página: con curl, con un script…
// Así que el servidor revisa todo: quién, dónde, qué tan largo y qué tan seguido. Y arma el mensaje
// de nuevo con solo los campos que conoce, con la hora del servidor. Los encabezados de seguridad le
// dicen al navegador que solo cargue lo de este mismo sitio (CSP) y que no adivine tipos de archivo.
const TIPOS_DE_DATO = ['mensaje', 'escribiendo', 'latido', 'adios'];
const LIMITE = { mensajes: 5, segundos: 10 };
const recientes = new Map(); // persona → horas de sus últimos mensajes
const mal = (codigo, texto) => ({ codigo, texto });

function validar(dato) {
  if (typeof dato !== 'object' || !TIPOS_DE_DATO.includes(dato.tipo)) return mal(400, 'Eso no es algo que Tambo entienda');
  if (!Object.hasOwn(PERSONAS, dato.persona)) return mal(400, 'Esa persona no está en Tambo');
  if (dato.tipo === 'latido' || dato.tipo === 'adios') {
    return typeof dato.pestana === 'string' && dato.pestana.length <= 40 ? null : mal(400, 'Falta la pestaña');
  }
  if (!SALAS.includes(dato.sala)) return mal(400, 'Esa sala no existe');
  if (dato.tipo === 'escribiendo') return null;
  if (typeof dato.id !== 'string' || dato.id.length > 40) return mal(400, 'Falta el id del mensaje');
  if (typeof dato.texto !== 'string' || !dato.texto.trim()) return mal(400, 'El mensaje está vacío');
  if (dato.texto.length > 500) return mal(413, 'El mensaje es muy largo: como mucho, 500 letras');
  const ahora = Date.now();
  const suyos = (recientes.get(dato.persona) ?? []).filter((h) => ahora - h < LIMITE.segundos * 1000);
  if (suyos.length >= LIMITE.mensajes) return mal(429, `Más despacio: como mucho, ${LIMITE.mensajes} mensajes cada ${LIMITE.segundos} segundos`);
  recientes.set(dato.persona, [...suyos, ahora]);
  return null;
}

function limpiar({ tipo, persona, pestana, sala, id, texto }) {
  if (tipo === 'latido' || tipo === 'adios') return { tipo, persona, pestana };
  if (tipo === 'escribiendo') return { tipo, persona, sala };
  return { tipo, id, sala, persona, texto: texto.trim(), foto: null, hora: Date.now() };
}

function ponerEncabezados(respuesta) {
  respuesta.setHeader('Content-Security-Policy', "default-src 'self'; img-src 'self' data:; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'");
  respuesta.setHeader('X-Content-Type-Options', 'nosniff');
  respuesta.setHeader('Referrer-Policy', 'no-referrer');
}
// FIN PASO 11

// ARRANQUE (desde el PASO 8): abrir el servidor
servidor.listen(PUERTO, () => console.log(`Tambo está en http://localhost:${PUERTO}`));
empezarGuion(); // PASO 9
