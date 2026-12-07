// Entre dos: un chat en tiempo real con salas.
// Primero con ws, con el latido y las salas a mano; después con Express y Socket.IO, que lo traen hecho.
// Zod revisa cada mensaje que llega y pino anota lo que pasa. Las dos versiones conviven en el mismo
// servidor: la página elige con cuál conectarse (/ws es la de ws; /socket.io/ es la de Socket.IO).
// Se corre con `npm run dev`, que es `node --watch servidor.js | pino-pretty` (Node 22.13 o más nuevo).

import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer, WebSocket } from 'ws';

// Lo que cambia de una computadora a otra viene de las variables de entorno
const PUERTO = Number(process.env.PUERTO ?? 3000);
const LATIDO_MS = Number(process.env.LATIDO_MS ?? 10_000); // cada cuánto se pregunta «¿sigues ahí?»
const CARPETA = fileURLToPath(new URL('publico', import.meta.url)); // la página: lo único que se entrega tal cual
// ¿Lo corrieron (node servidor.js) o lo importaron (las pruebas)? Solo si lo corrieron, escucha
const esPrincipal = Boolean(process.argv[1]) && resolve(process.argv[1]) === fileURLToPath(import.meta.url);

// EL SERVIDOR (ya está hecho): un servidor http de Node. Quién atiende cada pedido lo decide «atender»:
// hasta el paso 1, nadie (todo es un 404); en el paso 1, una función tuya; desde el paso 8, Express.
let atender = (pedido, respuesta) => respuesta.writeHead(404).end();
export const servidor = createServer((pedido, respuesta) => atender(pedido, respuesta));

// PASO 1: Entregar la página y abrir el WebSocket (ws)
// Un WebSocket empieza como un pedido http con «Upgrade: websocket»: el servidor contesta 101 y, desde
// ahí, por esa misma conexión los dos lados se mandan mensajes cuando quieren, sin pedir nada antes.
// noServer: true: ws no escucha solo; tú le pasas los pedidos de upgrade que van a /ws (los de
// /socket.io/ serán de Socket.IO, en el paso 9; los demás se cortan).
// enviar() manda un objeto como JSON, solo si la conexión está abierta: mandar a una cerrada da error.
const TIPOS = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
};

atender = async (pedido, respuesta) => {
  const { pathname } = new URL(pedido.url, 'http://localhost');
  // resolve() junta y limpia la ruta: si con «..» se sale de publico/, no se entrega
  const ruta = resolve(join(CARPETA, pathname === '/' ? 'index.html' : decodeURIComponent(pathname)));
  if (!ruta.startsWith(CARPETA + sep) || pedido.method !== 'GET') return respuesta.writeHead(404).end();
  try {
    const contenido = await readFile(ruta);
    respuesta.writeHead(200, { 'Content-Type': TIPOS[extname(ruta)] ?? 'application/octet-stream' });
    respuesta.end(contenido);
  } catch {
    respuesta.writeHead(404).end();
  }
};

export const wss = new WebSocketServer({ noServer: true });

servidor.on('upgrade', (pedido, socket, cabeza) => {
  const { pathname } = new URL(pedido.url, 'http://localhost');
  if (pathname === '/ws') wss.handleUpgrade(pedido, socket, cabeza, (ws) => wss.emit('connection', ws, pedido));
  else if (pathname !== '/socket.io/') socket.destroy();
});

function enviar(ws, dato) {
  if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(dato));
}

wss.on('connection', (ws) => {
  enviar(ws, { tipo: 'bienvenida', enLinea: wss.clients.size });
});
// FIN PASO 1

// PASO 4: Las salas, a mano
// ws no sabe de salas: solo tiene conexiones (wss.clients). Las salas las llevas tú: un Map de
// sala → Set de conexiones, y en cada conexión, su nombre y su sala.
// Cada mensaje que llega es texto: JSON.parse() puede fallar, y lo que sale puede ser cualquier cosa.
// Zod lo revisa (revisar(), del paso 2) antes de tocar nada; si está mal, el error vuelve solo a quien lo mandó.
// Al entrar a una sala, recibes lo último que se dijo ahí (el historial, en memoria: se pierde al reiniciar).
// registro.child() hace un registro que agrega los mismos datos a cada línea: aquí, el número de conexión.
import { registro } from './registro.js';
import { SALAS, Entrar, Mensaje, revisar } from './esquemas.js';

const enSala = new Map(SALAS.map((sala) => [sala, new Set()]));
const historial = new Map(SALAS.map((sala) => [sala, []]));
let conexiones = 0;

/** Guarda el mensaje en el historial de su sala (los últimos 30) */
function guardar(enHistorial, mensaje) {
  const lista = enHistorial.get(mensaje.sala);
  lista.push(mensaje);
  if (lista.length > 30) lista.shift();
}

/** Quién está en cada sala: { general: ['Ana', 'Beto'], javascript: [], … } */
function quienesEstan() {
  return Object.fromEntries(SALAS.map((sala) => [sala, [...enSala.get(sala)].map((ws) => ws.nombre)]));
}

function avisarSalas() {
  const dato = { tipo: 'salas', salas: quienesEstan() };
  for (const ws of wss.clients) enviar(ws, dato);
}

function salirDeSala(ws) {
  if (ws.sala) enSala.get(ws.sala).delete(ws);
}

wss.on('connection', (ws, pedido) => {
  const log = registro.child({ conexion: ++conexiones, via: 'ws' });
  log.info({ ip: pedido.socket.remoteAddress }, 'se conectó');
  const error = (errores) => {
    log.warn({ errores }, 'mensaje rechazado');
    enviar(ws, { tipo: 'error', errores });
  };

  ws.on('message', (bruto) => {
    let datos;
    try {
      datos = JSON.parse(bruto);
    } catch {
      return error([{ campo: '(todo)', mensaje: 'no es JSON' }]);
    }
    if (datos?.tipo === 'entrar') {
      const r = revisar(Entrar, datos);
      if (!r.ok) return error(r.errores);
      salirDeSala(ws);
      ws.nombre = r.datos.nombre;
      ws.sala = r.datos.sala;
      enSala.get(ws.sala).add(ws);
      enviar(ws, { tipo: 'historial', sala: ws.sala, mensajes: historial.get(ws.sala) });
      avisarSalas();
      log.info({ nombre: ws.nombre, sala: ws.sala }, 'entró a una sala');
    } else if (datos?.tipo === 'mensaje') {
      const r = revisar(Mensaje, datos);
      if (!r.ok) return error(r.errores);
      if (r.datos.sala !== ws.sala) return error([{ campo: 'sala', mensaje: `no estás en «${r.datos.sala}»` }]);
      const mensaje = { sala: ws.sala, de: ws.nombre, texto: r.datos.texto, hora: Date.now() };
      guardar(historial, mensaje);
      for (const otro of enSala.get(ws.sala)) enviar(otro, { tipo: 'mensaje', ...mensaje });
      log.info({ sala: mensaje.sala, texto: mensaje.texto }, 'mensaje');
    } else {
      error([{ campo: 'tipo', mensaje: 'tiene que ser «entrar» o «mensaje»' }]);
    }
  });

  ws.on('close', (codigo) => {
    salirDeSala(ws);
    avisarSalas();
    log.info({ codigo }, 'se fue');
  });
});
// FIN PASO 4

// PASO 5: El latido
// Si a alguien se le cae el wifi, TCP no avisa: para el servidor, la conexión sigue abierta, y los
// mensajes se le mandan a nadie. Por eso, cada LATIDO_MS, el servidor manda un ping a cada conexión.
// El navegador contesta pong solo (no hace falta código en la página). Quien no contestó el ping
// anterior está muerto: terminate() lo corta sin esperar (close() esperaría una respuesta que no llega).
// unref(): este reloj no mantiene vivo a Node por sí solo (así las pruebas terminan).
wss.on('connection', (ws) => {
  ws.vivo = true;
  ws.on('pong', () => {
    ws.vivo = true;
  });
});

const latido = setInterval(() => {
  for (const ws of wss.clients) {
    if (!ws.vivo) {
      registro.warn({ nombre: ws.nombre ?? '(sin nombre)', via: 'ws' }, 'no contestó el latido: se corta');
      ws.terminate();
      continue;
    }
    ws.vivo = false;
    ws.ping();
  }
}, LATIDO_MS).unref();

wss.on('close', () => clearInterval(latido));
// FIN PASO 5

// PASO 8: Express, en lugar de tu función
// Express atiende los mismos pedidos que tu función del paso 1, con menos código: express.static()
// entrega la carpeta (con el tipo correcto, sin dejar salir de ella, y con caché), y cada ruta es
// app.get(camino, función). res.json() convierte y pone el Content-Type.
// Desde aquí, «atender» es app: el servidor http y el WebSocket siguen siendo los mismos.
// app.disable('x-powered-by'): no le cuentes a nadie qué usa tu servidor.
import express from 'express';

const app = express();
app.disable('x-powered-by');
app.use(express.static(CARPETA));
app.get('/api/salas', (pedido, respuesta) => respuesta.json(quienesEstan()));
app.use((pedido, respuesta) => respuesta.status(404).json({ error: `No existe ${pedido.path}` }));
atender = app;
// FIN PASO 8

// PASO 9: Socket.IO, con salas de verdad
// Socket.IO se monta sobre el mismo servidor http, en /socket.io/. Trae lo que hiciste a mano:
//   - el latido (pingInterval y pingTimeout), y del lado de la página, la reconexión;
//   - las salas: socket.join(sala), socket.leave(sala) e io.to(sala).emit(): manda solo a esa sala;
//   - eventos con nombre, en vez de { tipo }: socket.on('mensaje', …);
//   - acuses de recibo: el último argumento de emit() es una función que el servidor llama para contestar.
// io.use() corre antes de conectar: aquí, Zod revisa el nombre que viene en handshake.auth. Si falla,
// la conexión no se abre y la página recibe connect_error con ese mensaje.
// socket.data guarda lo tuyo (nombre, sala) en cada conexión; fetchSockets() dice quién está en una sala.
import { Server } from 'socket.io';

export const io = new Server(servidor, { pingInterval: LATIDO_MS, pingTimeout: LATIDO_MS / 2 });
const historialIo = new Map(SALAS.map((sala) => [sala, []]));
const Nombre = Entrar.pick({ nombre: true });
const Sala = Entrar.pick({ sala: true });

io.use((socket, seguir) => {
  const r = revisar(Nombre, socket.handshake.auth);
  if (!r.ok) return seguir(new Error(r.errores[0].mensaje));
  socket.data.nombre = r.datos.nombre;
  seguir();
});

async function avisarSalasIo() {
  const salas = {};
  for (const sala of SALAS) salas[sala] = (await io.in(sala).fetchSockets()).map((otro) => otro.data.nombre);
  io.emit('salas', salas);
}

io.on('connection', (socket) => {
  const log = registro.child({ socket: socket.id, via: 'socket.io' });
  log.info({ nombre: socket.data.nombre }, 'se conectó');

  socket.on('entrar', (datos, responder) => {
    const contestar = typeof responder === 'function' ? responder : () => {};
    const r = revisar(Sala, datos);
    if (!r.ok) return contestar({ ok: false, errores: r.errores });
    if (socket.data.sala) socket.leave(socket.data.sala);
    socket.data.sala = r.datos.sala;
    socket.join(r.datos.sala);
    contestar({ ok: true, mensajes: historialIo.get(r.datos.sala) });
    avisarSalasIo();
    log.info({ sala: r.datos.sala }, 'entró a una sala');
  });

  socket.on('mensaje', (datos, responder) => {
    const contestar = typeof responder === 'function' ? responder : () => {};
    const r = revisar(Mensaje, datos);
    if (!r.ok) {
      log.warn({ errores: r.errores }, 'mensaje rechazado');
      return contestar({ ok: false, errores: r.errores });
    }
    if (!socket.rooms.has(r.datos.sala)) return contestar({ ok: false, errores: [{ campo: 'sala', mensaje: `no estás en «${r.datos.sala}»` }] });
    const mensaje = { sala: r.datos.sala, de: socket.data.nombre, texto: r.datos.texto, hora: Date.now() };
    guardar(historialIo, mensaje);
    io.to(mensaje.sala).emit('mensaje', mensaje);
    contestar({ ok: true });
    log.info({ sala: mensaje.sala, texto: mensaje.texto }, 'mensaje');
  });

  socket.on('disconnect', (motivo) => {
    avisarSalasIo();
    log.info({ motivo }, 'se fue');
  });
});
// FIN PASO 9

// ARRANQUE (desde el PASO 1): si lo corrieron, escuchar
if (esPrincipal) {
  servidor.listen(PUERTO, () => console.log(`Entre dos, en http://localhost:${PUERTO}`));
}
