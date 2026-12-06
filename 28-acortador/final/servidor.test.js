// Las pruebas de Cortito, con node:test y node:assert: sin librerías.
// Se corren con `npm test` (que es `node --test`): Node busca los archivos que terminan en .test.js.
// Cada corrida usa una base de datos en memoria y un puerto libre, así que no toca tu enlaces.db.

import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';

// PASO 13: probar el servidor con node:test
// Las funciones que validan se prueban solas, con muchos casos. El servidor se prueba entero: se
// levanta en un puerto libre (el 0 le dice al sistema «dame cualquiera») y se le pide con fetch.
process.env.BASE = ':memory:';
process.env.CLAVE_PANEL = 'clave-de-prueba';
const { servidor, validarDestino, validarClave } = await import('./servidor.js');

let base;
before(async () => {
  await new Promise((listo) => servidor.listen(0, '127.0.0.1', listo));
  base = `http://127.0.0.1:${servidor.address().port}`;
});
after(() => servidor.close());

/** Entra al panel y devuelve la cookie de la sesión */
async function entrar() {
  const respuesta = await fetch(`${base}/api/entrar`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ clave: 'clave-de-prueba' }),
  });
  assert.equal(respuesta.status, 204);
  return respuesta.headers.get('set-cookie').split(';')[0];
}

test('validarDestino acepta http y https, y los deja normalizados', () => {
  assert.deepEqual(validarDestino('https://es.wikipedia.org/wiki/Lima'), { url: 'https://es.wikipedia.org/wiki/Lima' });
  assert.equal(validarDestino('  HTTP://Ejemplo.com  ').url, 'http://ejemplo.com/');
});

test('validarDestino rechaza los enlaces que sirven para engañar', () => {
  for (const malo of ['javascript:alert(1)', 'data:text/html,<b>hola</b>', 'file:///C:/Windows', 'https://banco.com@malo.com/', 'http://localhost:3000/cusco', 'no es un enlace', '', 'https://x.com/' + 'a'.repeat(2000)]) {
    assert.ok(validarDestino(malo).error, `debería rechazar ${malo.slice(0, 40)}`);
  }
});

test('validarClave acepta minúsculas, cifras y guiones, y no las reservadas', () => {
  assert.equal(validarClave('viaje-2026'), null);
  for (const mala of ['', 'API', 'con espacio', '-guion', 'guion-', 'api', 'favicon.ico', 'a'.repeat(31), '../servidor.js']) {
    assert.ok(validarClave(mala), `debería rechazar «${mala}»`);
  }
});

test('GET /cusco redirige con 302 y le da su cookie al visitante', async () => {
  const respuesta = await fetch(`${base}/cusco`, { redirect: 'manual' });
  assert.equal(respuesta.status, 302);
  assert.match(respuesta.headers.get('location'), /^https:\/\/es\.wikipedia\.org\/wiki\/Cuzco/);
  assert.match(respuesta.headers.get('set-cookie'), /^visitante=[\w-]+; HttpOnly; SameSite=Lax/);
});

test('una clave que no existe da 404', async () => {
  const respuesta = await fetch(`${base}/colka`, { redirect: 'manual' });
  assert.equal(respuesta.status, 404);
});

test('sin sesión no se ve ni se crea nada, y con una clave mala tampoco se entra', async () => {
  assert.equal((await fetch(`${base}/api/enlaces`)).status, 401);
  const crear = await fetch(`${base}/api/enlaces`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"destino":"https://ejemplo.com"}' });
  assert.equal(crear.status, 401);
  const mala = await fetch(`${base}/api/entrar`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"clave":"otra"}' });
  assert.equal(mala.status, 401);
});

test('con sesión se crea un enlace, que redirige, y se borra', async () => {
  const cookie = await entrar();
  const pedir = (ruta, opciones = {}) => fetch(`${base}${ruta}`, { ...opciones, headers: { Cookie: cookie, 'Content-Type': 'application/json', ...opciones.headers }, redirect: 'manual' });
  const creado = await pedir('/api/enlaces', { method: 'POST', body: JSON.stringify({ destino: 'https://es.wikipedia.org/wiki/Colca', clave: 'colca' }) });
  assert.equal(creado.status, 201);
  assert.equal((await pedir('/api/enlaces', { method: 'POST', body: JSON.stringify({ destino: 'https://ejemplo.com', clave: 'colca' }) })).status, 409);
  assert.equal((await pedir('/api/enlaces', { method: 'POST', body: JSON.stringify({ destino: 'javascript:alert(1)' }) })).status, 400);
  assert.equal((await pedir('/colca')).headers.get('location'), 'https://es.wikipedia.org/wiki/Colca');
  const { clics } = await (await pedir('/api/enlaces/colca/clics')).json();
  assert.equal(clics, 1);
  assert.equal((await pedir('/api/enlaces/colca', { method: 'DELETE' })).status, 204);
  assert.equal((await pedir('/colca')).status, 404);
});

test('el servidor no entrega sus propios archivos, y manda la CSP', async () => {
  for (const ruta of ['/servidor.js', '/.env', '/enlaces.db', '/semilla.js', '/../servidor.js', '/%2e%2e/servidor.js']) {
    const respuesta = await fetch(`${base}${ruta}`, { redirect: 'manual' });
    assert.notEqual(respuesta.status, 200, `no debería entregar ${ruta}`);
  }
  const panel = await fetch(`${base}/`);
  assert.equal(panel.status, 200);
  assert.match(panel.headers.get('content-security-policy'), /default-src 'self'/);
});
// FIN PASO 13
