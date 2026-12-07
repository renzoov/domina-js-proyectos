// Pruebas de Entre dos, el chat con salas, una por paso.
// Las corre herramientas/proyectos.mjs (en el repositorio de domina-js) con Playwright, con los archivos
// tal como quedan después de cada paso (y las librerías de final/node_modules, enlazadas):
//   - las del servidor (donde: 'node'), en Node, contra `node servidor.js`, con el WebSocket de Node
//     y, para Socket.IO, con socket.io-client;
//   - las de la página (donde: 'servidor'), en la página servida por ese servidor.

import { spawn, spawnSync } from 'node:child_process';
import { createServer } from 'node:net';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const SALAS = ['general', 'javascript', 'ayuda', 'random'];

/** Espera hasta que la condición se cumpla (o pase el tiempo); devuelve si se cumplió */
async function esperar(condicion, ms = 2000) {
  const fin = Date.now() + ms;
  while (!condicion() && Date.now() < fin) await new Promise((listo) => setTimeout(listo, 20));
  return Boolean(condicion());
}

/** Lo mismo, pero dentro de la página */
const esperarHasta = (condicion, ms = 3000) => `await (async () => {
  const fin = Date.now() + ${ms};
  while (!(${condicion}) && Date.now() < fin) await new Promise((listo) => setTimeout(listo, 20));
})()`;

/** Un WebSocket abierto a /ws, con la lista de lo que le llega (ya como objetos) */
function abrirWs(base) {
  const ws = new WebSocket(`${base.replace('http', 'ws')}/ws`);
  const llegados = [];
  ws.addEventListener('message', (evento) => {
    try {
      llegados.push(JSON.parse(evento.data));
    } catch {}
  });
  return new Promise((listo, mal) => {
    ws.addEventListener('open', () => listo({ ws, llegados, mandar: (dato) => ws.send(JSON.stringify(dato)) }), { once: true });
    ws.addEventListener('error', () => mal(new Error('no se abrió')), { once: true });
  });
}

const puertoLibre = () => new Promise((listo) => {
  const s = createServer().listen(0, '127.0.0.1', () => {
    const { port } = s.address();
    s.close(() => listo(port));
  });
});

const persona = (nombre) => `document.querySelector('#${nombre}')`;
const estado = (nombre) => `${persona(nombre)}.querySelector('.ch-estado').dataset.estado`;
const dijo = (nombre, texto) => `[...${persona(nombre)}.querySelectorAll('.mensajes .m p')].some((p) => p.textContent === ${JSON.stringify(texto)})`;
/** Ana escribe en su pestaña y lo manda con el formulario */
const escribe = (texto) => `(() => {
  const campo = ${persona('ana')}.querySelector('.texto');
  campo.value = ${JSON.stringify(texto)};
  campo.form.requestSubmit();
})()`;

export const pruebas = [
  {
    paso: 1,
    donde: 'node',
    que: 'el servidor entrega la página de publico/ (y nada de afuera) y abre el WebSocket en /ws con una bienvenida',
    codigo: async (base) => {
      const pagina = await fetch(`${base}/`);
      const app = await fetch(`${base}/app.js`);
      const fuera = await Promise.all(['/servidor.js', '/%2e%2e/servidor.js', '/package.json'].map((r) => fetch(base + r)));
      const html = await pagina.text();
      const { ws, llegados } = await abrirWs(base);
      const llego = await esperar(() => llegados.some((d) => d.tipo === 'bienvenida' && d.enLinea >= 1));
      ws.close();
      return pagina.status === 200 && pagina.headers.get('content-type').startsWith('text/html') && html.includes('Entre dos')
        && app.headers.get('content-type').startsWith('text/javascript') && fuera.every((r) => r.status === 404) && llego;
    },
  },
  {
    paso: 2,
    donde: 'node',
    que: 'los esquemas de Zod: una sala que no existe y un texto vacío dan dos errores en castellano; lo bueno sale limpio',
    codigo: async (base, dir) => {
      const { Mensaje, Entrar, revisar, SALAS: salas } = await import(pathToFileURL(join(dir, 'esquemas.js')).href);
      const mal = revisar(Mensaje, { sala: 'javascrip', texto: '   ' });
      const bien = revisar(Mensaje, { sala: 'general', texto: '  hola  ' });
      const largo = revisar(Mensaje, { sala: 'general', texto: 'a'.repeat(501) });
      const nada = revisar(Entrar, null);
      return salas.join() === SALAS.join() && !mal.ok && mal.errores.map((e) => e.campo).join() === 'sala,texto'
        && mal.errores[0].mensaje.includes('javascrip') && mal.errores[1].mensaje === 'el texto está vacío'
        && bien.ok && bien.datos.texto === 'hola' && !largo.ok && largo.errores[0].mensaje.includes('500')
        && !nada.ok && nada.errores[0].campo === '(todo)';
    },
  },
  {
    paso: 3,
    donde: 'node',
    que: 'pino escribe una línea de JSON por cosa, con app: chat, sin el texto de los mensajes, y debug solo con NIVEL=debug',
    codigo: async (base, dir) => {
      const programa = `import('./registro.js').then(({ registro }) => { registro.info({ sala: 'general', texto: 'secreto' }, 'hola'); registro.debug('latido'); })`;
      const correr = (nivel) => spawnSync(process.execPath, ['--input-type=module', '-e', programa], { cwd: dir, encoding: 'utf8', env: { ...process.env, NIVEL: nivel } });
      const normal = correr('').stdout.trim().split('\n').filter(Boolean);
      const debug = correr('debug').stdout.trim().split('\n').filter(Boolean);
      const linea = JSON.parse(normal[0] ?? '{}');
      return normal.length === 1 && debug.length === 2 && linea.level === 30 && linea.msg === 'hola' && linea.app === 'chat'
        && linea.sala === 'general' && linea.texto === '[oculto]' && typeof linea.time === 'number';
    },
  },
  {
    paso: 4,
    donde: 'node',
    que: 'las salas a mano: el mensaje llega solo a los de su sala, el historial al entrar, y Zod rechaza lo que está mal',
    codigo: async (base) => {
      const ana = await abrirWs(base);
      const beto = await abrirWs(base);
      ana.mandar({ tipo: 'entrar', nombre: 'Ana', sala: 'general' });
      beto.mandar({ tipo: 'entrar', nombre: 'Beto', sala: 'random' });
      const salas = await esperar(() => ana.llegados.some((d) => d.tipo === 'salas' && d.salas.general.includes('Ana') && d.salas.random.includes('Beto')));
      ana.mandar({ tipo: 'mensaje', sala: 'general', texto: '  ¿hay alguien?  ' });
      const propio = await esperar(() => ana.llegados.some((d) => d.tipo === 'mensaje' && d.de === 'Ana' && d.texto === '¿hay alguien?'));
      beto.mandar({ tipo: 'mensaje', sala: 'general', texto: 'hola' }); // Beto no está en general
      beto.mandar({ tipo: 'mensaje', sala: 'random', texto: '' });
      ana.ws.send('esto no es JSON');
      const errores = await esperar(() => beto.llegados.filter((d) => d.tipo === 'error').length === 2 && ana.llegados.some((d) => d.tipo === 'error'));
      const deBeto = beto.llegados.filter((d) => d.tipo === 'error').map((d) => d.errores[0].campo).join();
      const aBeto = beto.llegados.some((d) => d.tipo === 'mensaje');
      beto.mandar({ tipo: 'entrar', nombre: 'Beto', sala: 'general' });
      const historial = await esperar(() => beto.llegados.some((d) => d.tipo === 'historial' && d.sala === 'general' && d.mensajes.some((m) => m.texto === '¿hay alguien?')));
      ana.ws.close();
      beto.ws.close();
      return salas && propio && errores && deBeto === 'sala,texto' && !aBeto && historial;
    },
  },
  {
    paso: 5,
    donde: 'node',
    que: 'el latido: el servidor manda ping, y corta a quien no contesta pong (y deja a quien sí)',
    codigo: async (base, dir) => {
      // Un servidor propio, con un latido corto (200 ms): esperar 10 segundos sería demasiado
      const puerto = await puertoLibre();
      const hijo = spawn(process.execPath, ['servidor.js'], { cwd: dir, env: { ...process.env, PUERTO: String(puerto), LATIDO_MS: '200', NIVEL: 'silent' }, stdio: 'ignore' });
      try {
        const listo = await (async () => {
          for (let i = 0; i < 40; i++) {
            try {
              await fetch(`http://127.0.0.1:${puerto}/`);
              return true;
            } catch {
              await new Promise((r) => setTimeout(r, 50));
            }
          }
          return false;
        })();
        if (!listo) return false;
        // El WebSocket de la librería ws, que deja apagar el pong automático (el del navegador, no)
        const { WebSocket: WsNode } = await import(pathToFileURL(join(dir, 'node_modules', 'ws', 'wrapper.mjs')).href);
        const abrir = (autoPong) => new Promise((ok) => {
          const ws = new WsNode(`ws://127.0.0.1:${puerto}/ws`, { autoPong });
          ws.pings = 0;
          ws.on('ping', () => ws.pings++);
          ws.on('close', () => (ws.cerrado = true));
          ws.on('open', () => ok(ws));
        });
        const [vivo, mudo] = await Promise.all([abrir(true), abrir(false)]);
        const cortado = await esperar(() => mudo.cerrado, 1500);
        const sigue = vivo.readyState === WsNode.OPEN && vivo.pings >= 2 && mudo.pings >= 1;
        vivo.close();
        return cortado && sigue;
      } finally {
        hijo.kill();
      }
    },
  },
  {
    paso: 6,
    donde: 'servidor',
    que: 'la página se conecta con cliente-ws.js: las dos pestañas dicen «conectado» y lo que Ana escribe le llega a Beto',
    codigo: `(async () => {
      ${esperarHasta(`${estado('ana')} === 'conectado' && ${estado('beto')} === 'conectado'`)}
      if (${estado('ana')} !== 'conectado' || ${estado('beto')} !== 'conectado') return false;
      ${escribe('Hola, Beto: ¿me lees?')}
      ${esperarHasta(dijo('beto', 'Hola, Beto: ¿me lees?'))}
      return ${dijo('beto', 'Hola, Beto: ¿me lees?')} && ${persona('beto')}.querySelector('.pie').textContent.includes('/ws');
    })()`,
  },
  {
    paso: 7,
    donde: 'servidor',
    que: 'al cortar la conexión de Beto, su pestaña reintenta sola, vuelve a su sala y le siguen llegando los mensajes',
    codigo: `(async () => {
      ${esperarHasta(`${estado('beto')} === 'conectado'`)}
      ${persona('beto')}.querySelector('.cortar').click();
      ${esperarHasta(`${estado('beto')} === 'reconectando'`, 1000)}
      const reintento = ${estado('beto')} === 'reconectando';
      ${esperarHasta(`${estado('beto')} === 'conectado'`, 3000)}
      if (${estado('beto')} !== 'conectado') return false;
      await new Promise((listo) => setTimeout(listo, 150));
      ${escribe('¿Volviste?')}
      ${esperarHasta(dijo('beto', '¿Volviste?'))}
      return reintento && ${dijo('beto', '¿Volviste?')};
    })()`,
  },
  {
    paso: 8,
    donde: 'node',
    que: 'Express atiende en lugar de la función del paso 1: la página, GET /api/salas en JSON y un 404 en JSON',
    codigo: async (base) => {
      const pagina = await fetch(`${base}/`);
      const salas = await fetch(`${base}/api/salas`);
      const nada = await fetch(`${base}/api/nada`);
      const fuera = await fetch(`${base}/%2e%2e/servidor.js`);
      const datos = salas.status === 200 ? await salas.json() : {};
      return pagina.status === 200 && (await pagina.text()).includes('Entre dos') && pagina.headers.has('etag')
        && salas.headers.get('content-type')?.startsWith('application/json') && SALAS.every((s) => Array.isArray(datos[s]))
        && nada.status === 404 && (await nada.json()).error !== undefined && fuera.status === 404
        && !pagina.headers.has('x-powered-by');
    },
  },
  {
    paso: 9,
    donde: 'node',
    que: 'Socket.IO: io.use() revisa el nombre, un mensaje llega solo a su sala y el acuse trae los errores de Zod',
    codigo: async (base, dir) => {
      const { io } = createRequire(join(dir, 'package.json'))('socket.io-client');
      const abiertos = [];
      const conectar = (nombre) => new Promise((ok, mal) => {
        const socket = io(base, { auth: { nombre }, forceNew: true, reconnection: false, timeout: 1500 });
        abiertos.push(socket);
        socket.once('connect', () => ok(socket));
        socket.once('connect_error', mal);
      });
      try {
        const sinNombre = await conectar('').then(() => '', (e) => e.message);
        const [ana, beto, caro] = await Promise.all([conectar('Ana'), conectar('Beto'), conectar('Caro')]);
        await ana.emitWithAck('entrar', { sala: 'general' });
        await beto.emitWithAck('entrar', { sala: 'general' });
        await caro.emitWithAck('entrar', { sala: 'ayuda' });
        let aCaro = 0;
        caro.on('mensaje', () => aCaro++);
        const aBeto = new Promise((ok) => beto.once('mensaje', ok));
        const acuse = await ana.emitWithAck('mensaje', { sala: 'general', texto: ' ¿y ahora? ' });
        const mensaje = await Promise.race([aBeto, new Promise((ok) => setTimeout(ok, 1500))]);
        const malo = await ana.emitWithAck('mensaje', { sala: 'javascrip', texto: '' });
        const historial = await caro.emitWithAck('entrar', { sala: 'general' });
        await new Promise((ok) => setTimeout(ok, 50));
        return sinNombre === 'el nombre está vacío' && acuse.ok && mensaje?.de === 'Ana' && mensaje.texto === '¿y ahora?' && aCaro === 0
          && !malo.ok && malo.errores.map((e) => e.campo).join() === 'sala,texto' && historial.mensajes.at(-1).texto === '¿y ahora?';
      } finally {
        for (const socket of abiertos) socket.disconnect();
      }
    },
  },
  {
    paso: 10,
    donde: 'servidor',
    que: 'con el interruptor en Socket.IO, las pestañas se conectan con cliente-io.js y se siguen hablando; al cortar, vuelven solas',
    codigo: `(async () => {
      document.querySelector('.transporte [data-con="io"]').click();
      ${esperarHasta(`${persona('beto')}.querySelector('.pie').textContent.includes('Socket.IO') && ${estado('ana')} === 'conectado' && ${estado('beto')} === 'conectado'`)}
      if (!${persona('beto')}.querySelector('.pie').textContent.includes('Socket.IO') || ${estado('beto')} !== 'conectado') return false;
      await new Promise((listo) => setTimeout(listo, 150));
      ${escribe('Ahora con Socket.IO')}
      ${esperarHasta(dijo('beto', 'Ahora con Socket.IO'))}
      if (!${dijo('beto', 'Ahora con Socket.IO')}) return false;
      ${persona('beto')}.querySelector('.cortar').click();
      ${esperarHasta(`${estado('beto')} !== 'conectado'`, 1000)}
      ${esperarHasta(`${estado('beto')} === 'conectado'`, 3000)}
      return ${estado('beto')} === 'conectado';
    })()`,
  },
  {
    paso: 11,
    donde: 'node',
    que: 'npm test (node --test) corre las cuatro pruebas del servidor, y pasan',
    codigo: async (base, dir) => {
      const r = spawnSync(process.execPath, ['--test'], { cwd: dir, encoding: 'utf8', env: { ...process.env, NIVEL: 'silent' } });
      const pasan = Number(r.stdout.match(/(?:ℹ|#) pass (\d+)/)?.[1] ?? 0);
      return r.status === 0 && pasan >= 4;
    },
  },
];
