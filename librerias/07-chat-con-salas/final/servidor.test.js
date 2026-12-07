// servidor.test.js: las pruebas del servidor de Socket.IO, con node:test (npm test).
// Cada prueba conecta personas de mentira con socket.io-client, el mismo cliente de la página, pero en Node.

// PASO 11: Probar las salas con node:test
// El servidor se importa, no se corre: servidor.js solo escucha si lo corren, así que aquí escucha en el
// puerto 0 (el sistema elige uno libre). NIVEL=silent apaga pino: se pone antes de importar el servidor,
// por eso es un import() y no un import arriba. after() cierra todo al final: si queda algo abierto,
// node --test no termina.
// emitWithAck() es emit() con acuse, pero como promesa: se puede esperar con await.
// forceNew: cada persona con su propia conexión (si no, las que van a la misma dirección se comparten una).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { io as cliente } from 'socket.io-client';

process.env.NIVEL ??= 'silent';
const { servidor, io, wss } = await import('./servidor.js');
let base;
const abiertos = [];

before(() => new Promise((listo) => servidor.listen(0, () => listo((base = `http://localhost:${servidor.address().port}`)))));
after(() => {
  for (const socket of abiertos) socket.disconnect();
  wss.close();
  io.close();
});

/** Una persona conectada (o el error con que la rechazó el servidor) */
function persona(nombre) {
  const socket = cliente(base, { auth: { nombre }, forceNew: true, reconnection: false });
  abiertos.push(socket);
  return new Promise((listo, mal) => {
    socket.once('connect', () => listo(socket));
    socket.once('connect_error', mal);
  });
}

/** Lo próximo que llegue con ese evento */
const llega = (socket, evento) => new Promise((listo) => socket.once(evento, listo));

test('un mensaje llega a todos los de su sala, y a nadie más', async () => {
  const [ana, beto, caro] = await Promise.all([persona('Ana'), persona('Beto'), persona('Caro')]);
  await ana.emitWithAck('entrar', { sala: 'general' });
  await beto.emitWithAck('entrar', { sala: 'general' });
  await caro.emitWithAck('entrar', { sala: 'random' });
  let aCaro = 0;
  caro.on('mensaje', () => aCaro++);
  const aBeto = llega(beto, 'mensaje');
  assert.deepEqual(await ana.emitWithAck('mensaje', { sala: 'general', texto: '  hola  ' }), { ok: true });
  const mensaje = await aBeto;
  assert.equal(mensaje.de, 'Ana');
  assert.equal(mensaje.texto, 'hola');
  await new Promise((listo) => setTimeout(listo, 50));
  assert.equal(aCaro, 0);
});

test('al entrar a una sala llega lo último que se dijo ahí', async () => {
  const dani = await persona('Dani');
  const { ok, mensajes } = await dani.emitWithAck('entrar', { sala: 'general' });
  assert.ok(ok);
  assert.equal(mensajes.at(-1).texto, 'hola');
});

test('Zod rechaza una sala que no existe y un texto vacío', async () => {
  const eli = await persona('Eli');
  await eli.emitWithAck('entrar', { sala: 'ayuda' });
  const { ok, errores } = await eli.emitWithAck('mensaje', { sala: 'javascrip', texto: '   ' });
  assert.equal(ok, false);
  assert.deepEqual(errores.map((e) => e.campo), ['sala', 'texto']);
});

test('sin nombre no se puede conectar', async () => {
  await assert.rejects(persona('  '), { message: 'el nombre está vacío' });
});
// FIN PASO 11
