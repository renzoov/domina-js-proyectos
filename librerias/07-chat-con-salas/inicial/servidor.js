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

// Tu código va aquí

// FIN PASO 1


// PASO 4: Las salas, a mano
// ws no sabe de salas: solo tiene conexiones (wss.clients). Las salas las llevas tú: un Map de
// sala → Set de conexiones, y en cada conexión, su nombre y su sala.
// Cada mensaje que llega es texto: JSON.parse() puede fallar, y lo que sale puede ser cualquier cosa.
// Zod lo revisa (revisar(), del paso 2) antes de tocar nada; si está mal, el error vuelve solo a quien lo mandó.
// Al entrar a una sala, recibes lo último que se dijo ahí (el historial, en memoria: se pierde al reiniciar).
// registro.child() hace un registro que agrega los mismos datos a cada línea: aquí, el número de conexión.

// Tu código va aquí

// FIN PASO 4


// PASO 5: El latido
// Si a alguien se le cae el wifi, TCP no avisa: para el servidor, la conexión sigue abierta, y los
// mensajes se le mandan a nadie. Por eso, cada LATIDO_MS, el servidor manda un ping a cada conexión.
// El navegador contesta pong solo (no hace falta código en la página). Quien no contestó el ping
// anterior está muerto: terminate() lo corta sin esperar (close() esperaría una respuesta que no llega).
// unref(): este reloj no mantiene vivo a Node por sí solo (así las pruebas terminan).

// Tu código va aquí

// FIN PASO 5


// PASO 8: Express, en lugar de tu función
// Express atiende los mismos pedidos que tu función del paso 1, con menos código: express.static()
// entrega la carpeta (con el tipo correcto, sin dejar salir de ella, y con caché), y cada ruta es
// app.get(camino, función). res.json() convierte y pone el Content-Type.
// Desde aquí, «atender» es app: el servidor http y el WebSocket siguen siendo los mismos.
// app.disable('x-powered-by'): no le cuentes a nadie qué usa tu servidor.

// Tu código va aquí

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

// Tu código va aquí

// FIN PASO 9
