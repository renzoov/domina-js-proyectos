// Pruebas de Cortito, una por paso.
// Las corre herramientas/proyectos.mjs (en el repositorio de domina-js), con los archivos tal como
// quedan después de cada paso:
//   - las del servidor (pasos 1 a 8 y 13, donde: 'node'), en Node, contra `node --env-file-if-exists=.env servidor.js`;
//   - las del panel (pasos 9 a 12, donde: 'servidor'), en la página servida por ese servidor.

import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const CLAVE = 'lomo-saltado-con-arroz'; // la de final/.env
const json = { 'Content-Type': 'application/json' };

/** Entra al panel y devuelve la cookie de la sesión ('' si todavía no se puede entrar) */
async function entrar(base) {
  const respuesta = await fetch(`${base}/api/entrar`, { method: 'POST', headers: json, body: JSON.stringify({ clave: CLAVE }) });
  return respuesta.status === 204 ? respuesta.headers.get('set-cookie').split(';')[0] : '';
}

/** Lee un stream de Server-Sent Events hasta que aparezca el texto (o pasen los ms) */
async function leerEventos(url, { hasta, encabezados = {}, ms = 3000, antes } = {}) {
  const corte = new AbortController();
  const reloj = setTimeout(() => corte.abort(), ms);
  let texto = '';
  let estado = 0;
  try {
    const respuesta = await fetch(url, { headers: encabezados, signal: corte.signal });
    estado = respuesta.status;
    await antes?.();
    for await (const trozo of respuesta.body.pipeThrough(new TextDecoderStream())) {
      texto += trozo;
      if (texto.includes(hasta)) break;
    }
  } catch {}
  clearTimeout(reloj);
  corte.abort();
  return { texto, estado };
}

/** Espera hasta que la condición se cumpla en la página (o pase el tiempo) */
const esperarHasta = (condicion, ms = 4000) => `await (async () => {
  const fin = Date.now() + ${ms};
  while (!(${condicion}) && Date.now() < fin) await new Promise((listo) => setTimeout(listo, 30));
})()`;

export const pruebas = [
  {
    paso: 1,
    donde: 'node',
    que: 'el servidor entrega el panel de publico/ con su tipo, y nada de afuera de esa carpeta',
    codigo: async (base) => {
      const panel = await fetch(`${base}/`);
      const css = await fetch(`${base}/estilos.css`);
      const fuera = await Promise.all(['/servidor.js', '/.env', '/semilla.js', '/../servidor.js', '/%2e%2e/servidor.js'].map((r) => fetch(base + r, { redirect: 'manual' })));
      const api = await fetch(`${base}/api/nada`);
      return panel.status === 200 && panel.headers.get('content-type').startsWith('text/html') && (await panel.text()).includes('Cortito')
        && css.headers.get('content-type').startsWith('text/css')
        && fuera.every((r) => r.status === 404)
        && api.status === 404 && (await api.json()).error !== undefined;
    },
  },
  {
    paso: 2,
    donde: 'node',
    que: 'la base de datos arranca con los seis enlaces de ejemplo y sus clics, contados con SQL',
    codigo: async (base) => {
      const cookie = await entrar(base); // desde el paso 5, hace falta la sesión
      const enlaces = await (await fetch(`${base}/api/enlaces`, { headers: { Cookie: cookie } })).json();
      const cusco = enlaces.find((e) => e.clave === 'cusco');
      return enlaces.length === 6 && enlaces[0].clave === 'cusco' && cusco.clics >= 1284
        && cusco.personas > 700 && cusco.personas < cusco.clics && cusco.foto === 'fotos/cusco.jpg'
        && enlaces.at(-1).clave === 'causa';
    },
  },
  {
    paso: 3,
    donde: 'node',
    que: 'GET /cusco redirige con 302, sin caché, y la cookie «visitante» (HttpOnly) cuenta personas',
    codigo: async (base) => {
      const primera = await fetch(`${base}/huacachina`, { redirect: 'manual' });
      const cookie = (primera.headers.get('set-cookie') ?? '').split(';')[0];
      const segunda = await fetch(`${base}/huacachina`, { redirect: 'manual', headers: { Cookie: cookie } });
      const falta = await fetch(`${base}/colka`, { redirect: 'manual' });
      const pagina = await falta.text();
      return primera.status === 302 && primera.headers.get('location').startsWith('https://es.wikipedia.org/wiki/Huacachina')
        && primera.headers.get('cache-control') === 'no-store'
        && /^visitante=[\w-]{16,}; HttpOnly; SameSite=Lax; Path=\/; Max-Age=31536000$/.test(primera.headers.get('set-cookie'))
        && segunda.status === 302 && segunda.headers.get('set-cookie') === null
        && falta.status === 404 && falta.headers.get('content-type').startsWith('text/html') && !pagina.includes('colka');
    },
  },
  {
    paso: 4,
    donde: 'node',
    que: 'validarDestino y validarClave rechazan javascript:, los usuarios antes de la @ y las claves reservadas',
    codigo: async (base, dir) => {
      const antes = process.env.BASE;
      process.env.BASE = ':memory:'; // que importar servidor.js no toque ningún archivo
      try {
        const { validarDestino, validarClave } = await import(`${pathToFileURL(join(dir, 'servidor.js')).href}?prueba=${Date.now()}`);
        return validarDestino('https://es.wikipedia.org/wiki/Lima').url === 'https://es.wikipedia.org/wiki/Lima'
          && validarDestino(' HTTP://Ejemplo.com ').url === 'http://ejemplo.com/'
          && ['javascript:alert(1)', 'data:text/html,hola', 'https://banco.com@malo.com', 'http://localhost:3000/x', 'nada', 'https://x.com/' + 'a'.repeat(2000)].every((m) => validarDestino(m).error)
          && validarClave('viaje-2026') === null
          && ['API', 'api', '-x', 'x-', 'con espacio', 'favicon.ico', 'a'.repeat(31)].every((c) => typeof validarClave(c) === 'string');
      } finally {
        if (antes === undefined) delete process.env.BASE;
        else process.env.BASE = antes;
      }
    },
  },
  {
    paso: 5,
    donde: 'node',
    que: 'con la clave del panel hay sesión (HttpOnly, SameSite=Strict): sin ella no se lista, ni se crea, ni se borra',
    codigo: async (base) => {
      const mala = await fetch(`${base}/api/entrar`, { method: 'POST', headers: json, body: '{"clave":"otra"}' });
      const sinSesion = await fetch(`${base}/api/enlaces`);
      const respuesta = await fetch(`${base}/api/entrar`, { method: 'POST', headers: json, body: JSON.stringify({ clave: CLAVE }) });
      const galleta = respuesta.headers.get('set-cookie') ?? '';
      const cookie = galleta.split(';')[0];
      const pedir = (ruta, opciones = {}) => fetch(base + ruta, { redirect: 'manual', ...opciones, headers: { Cookie: cookie, ...json, ...opciones.headers } });
      const crear = (dato, extra = {}) => pedir('/api/enlaces', { method: 'POST', body: JSON.stringify(dato), ...extra });
      const creado = await crear({ destino: 'https://es.wikipedia.org/wiki/Ca%C3%B1%C3%B3n_del_Colca', clave: 'Colca' });
      const repetido = await crear({ destino: 'https://ejemplo.com', clave: 'colca' });
      const malo = await crear({ destino: 'javascript:alert(1)' });
      const comoFormulario = await crear({ destino: 'https://ejemplo.com' }, { headers: { 'Content-Type': 'text/plain' } });
      const alAzar = await (await crear({ destino: 'https://ejemplo.com/algo' })).json();
      const lleva = (await pedir('/colca')).headers.get('location');
      const borrado = await pedir('/api/enlaces/colca', { method: 'DELETE' });
      await pedir(`/api/enlaces/${alAzar.clave}`, { method: 'DELETE' });
      const ajeno = await fetch(`${base}/api/enlaces/cusco`, { method: 'DELETE' });
      return mala.status === 401 && sinSesion.status === 401 && respuesta.status === 204
        && /^sesion=[\w-]{20,}; HttpOnly; SameSite=Strict; Path=\//.test(galleta)
        && creado.status === 201 && repetido.status === 409 && malo.status === 400 && comoFormulario.status === 400
        && /^[a-z0-9]{5}$/.test(alAzar.clave)
        && lleva === 'https://es.wikipedia.org/wiki/Ca%C3%B1%C3%B3n_del_Colca'
        && borrado.status === 204 && (await pedir('/colca')).status === 404 && ajeno.status === 401;
    },
  },
  {
    paso: 6,
    donde: 'node',
    que: 'las estadísticas: catorce días (con los vacíos en 0), personas distintas y de dónde vinieron',
    codigo: async (base) => {
      const cookie = await entrar(base);
      const stats = await (await fetch(`${base}/api/enlaces/ceviche/clics`, { headers: { Cookie: cookie } })).json();
      const nada = await fetch(`${base}/api/enlaces/colka/clics`, { headers: { Cookie: cookie } });
      const suma = stats.dias.reduce((t, d) => t + d.clics, 0);
      return stats.dias.length === 14 && /^\d{4}-\d\d-\d\d$/.test(stats.dias[0].dia) && stats.dias[0].clics === 0
        && suma === stats.clics && stats.clics >= 318 && stats.personas < stats.clics
        && stats.origenes[0].origen === 'web.whatsapp.com'
        && stats.consulta.includes('GROUP BY dia') && nada.status === 404;
    },
  },
  {
    paso: 7,
    donde: 'node',
    que: 'cada respuesta lleva la CSP, nosniff y Referrer-Policy, también las redirecciones',
    codigo: async (base) => {
      const revisar = (r) => /default-src 'self'/.test(r.headers.get('content-security-policy') ?? '') && /frame-ancestors 'none'/.test(r.headers.get('content-security-policy'))
        && r.headers.get('x-content-type-options') === 'nosniff' && r.headers.get('referrer-policy') === 'no-referrer';
      return revisar(await fetch(`${base}/`)) && revisar(await fetch(`${base}/machu`, { redirect: 'manual' })) && revisar(await fetch(`${base}/api/sesion`));
    },
  },
  {
    paso: 8,
    donde: 'node',
    que: 'los pedidos en vivo llegan por Server-Sent Events, con la cookie anotada sin su valor',
    codigo: async (base) => {
      const sinSesion = await fetch(`${base}/api/eventos`);
      const cookie = await entrar(base);
      const { texto, estado } = await leerEventos(`${base}/api/eventos`, {
        hasta: '"ruta":"/causa"',
        encabezados: { Cookie: cookie },
        antes: () => fetch(`${base}/causa`, { redirect: 'manual' }),
      });
      const linea = texto.split('\n').filter((l) => l.startsWith('data: ')).map((l) => JSON.parse(l.slice(6))).find((p) => p.ruta === '/causa');
      return sinSesion.status === 401 && estado === 200 && texto.startsWith('retry: ')
        && linea?.estado === 302 && linea.metodo === 'GET' && linea.destino.startsWith('https://es.wikipedia.org/wiki/Causa')
        && /^visitante=…; HttpOnly/.test(linea.cookie) && !texto.includes(cookie.split('=')[1]);
    },
  },
  {
    paso: 9,
    donde: 'servidor',
    que: 'el panel pide la clave, lista los enlaces, crea uno (y muestra el error del servidor) y lo borra',
    codigo: `(async () => {
      const pidio = document.querySelector('#entrar').open;
      document.querySelector('#clave-panel').value = '${CLAVE}';
      document.querySelector('#form-entrar').requestSubmit();
      ${esperarHasta("document.querySelectorAll('#lista .en').length === 6")}
      const primero = document.querySelector('#lista .en');
      const lista = primero.getAttribute('aria-current') === 'true' && primero.querySelector('.clave').textContent === '/cusco'
        && /^1\\.\\d{3}$/.test(primero.querySelector('.c').textContent) && !document.querySelector('#entrar').open
        && document.querySelector('#cuantos').textContent === 'Enlaces · 6';
      document.querySelector('#mostrar-nuevo').click();
      document.querySelector('#destino').value = 'javascript:alert(1)';
      document.querySelector('#nuevo').requestSubmit();
      ${esperarHasta("document.querySelector('#error-nuevo').textContent !== ''")}
      const error = document.querySelector('#error-nuevo').textContent.includes('http');
      document.querySelector('#destino').value = 'https://es.wikipedia.org/wiki/Arequipa';
      document.querySelector('#clave').value = 'arequipa';
      document.querySelector('#nuevo').requestSubmit();
      ${esperarHasta("document.querySelectorAll('#lista .en').length === 7")}
      const nuevo = document.querySelector('.en[aria-current="true"] .clave')?.textContent === '/arequipa' && document.querySelector('#nuevo').hidden;
      document.querySelector('#borrar').click();
      const confirma = document.querySelector('#confirmar').open && document.querySelector('#confirmar-titulo').textContent === '¿Borrar /arequipa?';
      document.querySelector('#confirmar').close('si');
      ${esperarHasta("document.querySelectorAll('#lista .en').length === 6")}
      return pidio && lista && error && nuevo && confirma && document.querySelectorAll('#lista .en').length === 6;
    })()`,
  },
  {
    paso: 10,
    donde: 'servidor',
    que: 'la consulta coloreada, el gráfico de barras en SVG y la tabla de los catorce días',
    codigo: `(async () => {
      document.querySelector('.en[data-clave="machu"]').click();
      ${esperarHasta("document.querySelector('#consulta').textContent.includes(\"'machu'\") && document.querySelectorAll('#filas tr').length === 14")}
      const barras = document.querySelectorAll('#barras rect.barra');
      return document.querySelector('#consulta .kw')?.textContent === 'const'
        && [...document.querySelectorAll('#consulta .kw')].some((s) => s.textContent === 'GROUP BY')
        && barras.length === 28 && [...barras].every((b) => Number(b.getAttribute('height')) >= 0)
        && /clics · .* personas/.test(document.querySelector('#resumen-clics').textContent)
        && document.querySelector('#origenes').textContent.startsWith('de dónde: web.whatsapp.com');
    })()`,
  },
  {
    paso: 11,
    donde: 'servidor',
    que: 'los pedidos llegan en vivo, cada uno con sus colores, y un 302 sube el contador de su enlace',
    codigo: `(async () => {
      ${esperarHasta("document.querySelector('#estado').classList.contains('vivo')")}
      const contador = () => Number(document.querySelector('.en[data-clave="ceviche"] .c').textContent.replace('.', ''));
      const antes = contador();
      await fetch('/ceviche', { redirect: 'manual' });
      ${esperarHasta("[...document.querySelectorAll('#log p')].some((p) => p.textContent.includes('/ceviche 302'))")}
      const linea = [...document.querySelectorAll('#log p')].findLast((p) => p.textContent.includes('/ceviche 302'));
      ${esperarHasta('contador() === antes + 1')}
      return linea.querySelector('.m').textContent === 'GET' && linea.querySelector('.s3').textContent === '302'
        && linea.querySelector('.h').textContent === 'Location' && contador() === antes + 1
        && document.querySelector('#estado-texto').textContent.startsWith('node:http');
    })()`,
  },
  {
    paso: 12,
    donde: 'servidor',
    que: 'el botón cambia a la vista «Ovillo»: el enlace largo, el ovillo, la etiqueta corta y todos los ovillos',
    codigo: `(async () => {
      document.querySelector('#cambiar-vista').click();
      const ovillo = !document.querySelector('#ovillo').hidden && document.querySelector('#consola').hidden
        && document.querySelector('#cambiar-vista').getAttribute('aria-pressed') === 'true';
      const elegido = estado.elegido;
      const bien = document.querySelector('#corto').textContent === location.host + '/' + elegido
        && document.querySelector('#largo').textContent.startsWith('https://')
        && document.querySelectorAll('#hilo circle').length >= 2 && document.querySelector('#hilo path.hebra')
        && document.querySelectorAll('#antes button').length === 6;
      const tamanos = [...document.querySelectorAll('#antes svg')].map((s) => Number(s.getAttribute('width')));
      document.querySelector('#antes button[data-clave="causa"]').click();
      ${esperarHasta("document.querySelector('#corto').textContent.endsWith('/causa')")}
      const otro = document.querySelector('#previa-titulo').textContent === 'Causa limeña · Wikipedia, la enciclopedia libre';
      document.querySelector('#cambiar-vista').click();
      return ovillo && bien && otro && tamanos[0] > tamanos.at(-1) && !document.querySelector('#consola').hidden;
    })()`,
  },
  {
    paso: 13,
    donde: 'node',
    que: 'npm test (node --test) corre las pruebas de servidor.test.js, y pasan todas',
    codigo: async (base, dir) => {
      const corrida = spawnSync(process.execPath, ['--test'], { cwd: dir, encoding: 'utf8', timeout: 5000, env: { ...process.env, NODE_NO_WARNINGS: '1' } });
      const pasan = Number(corrida.stdout.match(/ℹ pass (\d+)/)?.[1] ?? 0);
      const fallan = Number(corrida.stdout.match(/ℹ fail (\d+)/)?.[1] ?? 1);
      return corrida.status === 0 && pasan >= 8 && fallan === 0;
    },
  },
];
