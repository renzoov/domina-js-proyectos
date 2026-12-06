// Pruebas de Tambo, el chat en tiempo real, una por paso.
// Las corre herramientas/proyectos.mjs (en el repositorio de domina-js) con Playwright, con los
// archivos tal como quedan después de cada paso:
//   - las de la parte A (pasos 1 a 7), en la página servida por http (BroadcastChannel y Web Locks
//     no funcionan con file://). La «otra pestaña» es un BroadcastChannel que abre la prueba;
//   - las del servidor (pasos 8 a 11, donde: 'node'), en Node, contra `node servidor.js`;
//   - la del paso 12 (donde: 'servidor'), en la página servida por servidor.js.

/** Espera hasta que la condición se cumpla (o pase el tiempo) */
const esperarHasta = (condicion, ms = 3000) => `await (async () => {
  const fin = Date.now() + ${ms};
  while (!(${condicion}) && Date.now() < fin) await new Promise((listo) => setTimeout(listo, 30));
})()`;

/** Otra pestaña de mentira: un canal con el mismo nombre, que anota lo que recibe */
const OTRA = `const otra = new BroadcastChannel('tambo');
  const recibidos = [];
  otra.onmessage = (evento) => recibidos.push(evento.data);`;

const persona = (nombre) => `[...document.querySelectorAll('#conectados .p')].find((p) => p.querySelector('.nom').textContent === '${nombre}')`;

/** Lee un stream de Server-Sent Events hasta que aparezca el texto (o pasen los ms) */
async function leerEventos(url, { hasta, encabezados = {}, ms = 3000, antes } = {}) {
  const corte = new AbortController();
  const reloj = setTimeout(() => corte.abort(), ms);
  let texto = '';
  let tipo = '';
  try {
    const respuesta = await fetch(url, { headers: encabezados, signal: corte.signal });
    tipo = respuesta.headers.get('content-type') ?? '';
    await antes?.();
    const decodificar = new TextDecoderStream();
    for await (const trozo of respuesta.body.pipeThrough(decodificar)) {
      texto += trozo;
      if (texto.includes(hasta)) break;
    }
  } catch {}
  clearTimeout(reloj);
  corte.abort();
  return { texto, tipo };
}

const enviarAl = (base, dato) => fetch(`${base}/enviar`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(dato) });
const mensaje = (persona, texto, extra = {}) => ({ tipo: 'mensaje', id: crypto.randomUUID(), sala: 'general', persona, texto, foto: null, hora: Date.now(), ...extra });

export const pruebas = [
  {
    paso: 1,
    que: 'pinta los mensajes de #viaje-cusco, con su hora y su foto, y los números del marcador',
    codigo: `(() => {
      const mensajes = [...document.querySelectorAll('#mensajes .m')];
      const foco = (sala) => document.querySelector('.f[data-sala="' + sala + '"] .pt').textContent;
      return mensajes.length === 5
        && mensajes[0].querySelector('.x').textContent.includes('boletos del tren')
        && /^\\d\\d:\\d\\d$/.test(mensajes[0].querySelector('.t').textContent)
        && mensajes[1].querySelector('img.ft')?.getAttribute('src') === 'fotos/machu-picchu.jpg'
        && foco('general') === '02' && foco('recetas') === '04' && foco('fulbito') === '12' && foco('viaje-cusco') === '00'
        && document.querySelector('.f[data-sala="viaje-cusco"]').getAttribute('aria-current') === 'true'
        && document.querySelector('.f[data-sala="recetas"] small').textContent === 'Mati mandó una foto'
        && document.querySelector('#guia').textContent.includes('—')
        && document.querySelectorAll('#fotos img').length === 1;
    })()`,
  },
  {
    paso: 2,
    que: 'envía un mensaje (con <img> como texto, sin ejecutarlo) y cambia de sala con el marcador',
    codigo: `(async () => {
      entrada.value = '<img src=x onerror="window.roto = true"> ¿y el bloqueador?';
      formulario.requestSubmit();
      ${esperarHasta("document.querySelectorAll('#mensajes .m').length === 6")}
      const ultimo = document.querySelector('#mensajes .m:last-child');
      const bien = ultimo.querySelector('.x').textContent.startsWith('<img src=x') && !ultimo.querySelector('.x img')
        && ultimo.classList.contains('mio') && entrada.value === '' && !window.roto;
      document.querySelector('.f[data-sala="fulbito"]').click();
      const enFulbito = document.querySelector('#titulo-sala').textContent === '#fulbito'
        && document.querySelectorAll('#mensajes .m').length === 12
        && document.querySelector('.f[data-sala="fulbito"] .pt').textContent === '00'
        && entrada.placeholder === 'Escribe en #fulbito';
      document.querySelector('.f[data-sala="viaje-cusco"]').click();
      return bien && enFulbito && document.querySelectorAll('#mensajes .m').length === 6;
    })()`,
  },
  {
    paso: 3,
    que: 'recibe lo que manda otra pestaña y le manda lo que escribes, por un BroadcastChannel',
    codigo: `(async () => {
      await listo;
      ${OTRA}
      otra.postMessage({ tipo: 'mensaje', id: 'de-otra-pestana', sala: 'viaje-cusco', persona: 'carmen', texto: 'Hola desde otra pestaña', foto: null, hora: Date.now() });
      ${esperarHasta("document.querySelector('#mensajes .m:last-child .x').textContent === 'Hola desde otra pestaña'")}
      const llego = document.querySelector('#mensajes .m:last-child .x').textContent === 'Hola desde otra pestaña';
      entrada.value = 'Te leo';
      formulario.requestSubmit();
      ${esperarHasta("recibidos.some((d) => d.tipo === 'mensaje' && d.texto === 'Te leo')")}
      otra.close();
      return llego && recibidos.some((d) => d.tipo === 'mensaje' && d.texto === 'Te leo' && d.persona === 'ana')
        && document.querySelector('#conexion').dataset.conexion === 'pestanas';
    })()`,
  },
  {
    paso: 4,
    que: 'muestra quién está conectado con latidos, contesta a una pestaña nueva y cambia de persona',
    codigo: `(async () => {
      await listo;
      ${OTRA}
      otra.postMessage({ tipo: 'latido', persona: 'mati', pestana: 'prueba' });
      ${esperarHasta(`${persona('Mati')}?.querySelector('small').textContent === 'en línea'`)}
      const mati = ${persona('Mati')}.querySelector('small').textContent === 'en línea';
      const ana = ${persona('Ana')}.querySelector('small').textContent === 'tú · 1 pestaña';
      const contesto = recibidos.some((d) => d.tipo === 'latido' && d.persona === 'ana');
      const titulo = /^Conectados · \\d de 5$/.test(document.querySelector('#titulo-conectados').textContent);
      const marcador = /En vivo · \\d conectados/.test(document.querySelector('.f[aria-current="true"] small').textContent);
      quienSoy.value = 'rosa';
      quienSoy.dispatchEvent(new Event('change'));
      ${esperarHasta("recibidos.some((d) => d.tipo === 'adios' && d.persona === 'ana')")}
      const cambio = sessionStorage.getItem('tambo:yo') === 'rosa' && recibidos.some((d) => d.tipo === 'adios' && d.persona === 'ana')
        && recibidos.some((d) => d.tipo === 'latido' && d.persona === 'rosa');
      quienSoy.value = 'ana';
      quienSoy.dispatchEvent(new Event('change'));
      otra.postMessage({ tipo: 'adios', persona: 'mati', pestana: 'prueba' });
      ${esperarHasta(`${persona('Mati')}.classList.contains('fuera')`)}
      const seFue = ${persona('Mati')}.classList.contains('fuera');
      otra.close();
      return mati && ana && contesto && titulo && marcador && cambio && seFue;
    })()`,
  },
  {
    paso: 5,
    que: 'muestra «Mati y Carmen están escribiendo…» y avisa cuando escribes (no en cada tecla)',
    codigo: `(async () => {
      await listo;
      ${OTRA}
      otra.postMessage({ tipo: 'escribiendo', persona: 'mati', sala: 'viaje-cusco' });
      otra.postMessage({ tipo: 'escribiendo', persona: 'carmen', sala: 'viaje-cusco' });
      ${esperarHasta("document.querySelector('#quienes').textContent === 'Mati y Carmen están escribiendo…'")}
      const dos = document.querySelector('#quienes').textContent === 'Mati y Carmen están escribiendo…' && document.querySelector('#escribiendo').classList.contains('on');
      otra.postMessage({ tipo: 'mensaje', id: 'de-mati', sala: 'viaje-cusco', persona: 'mati', texto: 'Ya llegué', foto: null, hora: Date.now() });
      ${esperarHasta("document.querySelector('#quienes').textContent === 'Carmen está escribiendo…'")}
      const una = document.querySelector('#quienes').textContent === 'Carmen está escribiendo…';
      otra.postMessage({ tipo: 'escribiendo', persona: 'mati', sala: 'fulbito' });
      ${esperarHasta(`document.querySelector('.f[data-sala="fulbito"] small').textContent === 'Mati escribe…'`)}
      const enOtraSala = document.querySelector('.f[data-sala="fulbito"] small').textContent === 'Mati escribe…';
      for (const letra of 'hola') {
        entrada.value += letra;
        entrada.dispatchEvent(new Event('input'));
      }
      ${esperarHasta("recibidos.some((d) => d.tipo === 'escribiendo' && d.persona === 'ana')")}
      const avisos = recibidos.filter((d) => d.tipo === 'escribiendo' && d.persona === 'ana').length;
      entrada.value = '';
      otra.close();
      return dos && una && enOtraSala && avisos === 1;
    })()`,
  },
  {
    paso: 6,
    que: 'una sola pestaña líder (Web Locks) guarda el historial y corre a Rosa y Lucho',
    codigo: `(async () => {
      await listo;
      ${esperarHasta('estado.lider')}
      const { held } = await navigator.locks.query();
      const candado = held.some((c) => c.name === 'tambo-lider');
      enviar('Esto queda guardado');
      ${esperarHasta("(localStorage.getItem('tambo:historial') ?? '').includes('Esto queda guardado')")}
      const guardado = JSON.parse(localStorage.getItem('tambo:historial')).some((m) => m.texto === 'Esto queda guardado');
      ${esperarHasta(`!${persona('Rosa')}.classList.contains('fuera')`)}
      const rosa = !${persona('Rosa')}.classList.contains('fuera') && !${persona('Lucho')}.classList.contains('fuera');
      return estado.lider && candado && guardado && rosa && document.querySelector('#conexion').textContent.includes('líder');
    })()`,
  },
  {
    paso: 7,
    que: 'dice «hace 30 min» con Intl.RelativeTimeFormat y pasa lo último de las otras salas en la cinta',
    codigo: `(async () => {
      await listo;
      estado.escribiendo.clear();
      pintarConectados();
      const ahora = Date.now();
      const textos = [haceCuanto(ahora - 30 * 60_000, ahora), haceCuanto(ahora - 2 * 3_600_000, ahora), haceCuanto(ahora - 86_400_000, ahora), haceCuanto(ahora - 5_000, ahora)];
      const cinta = document.querySelector('#cinta').textContent;
      return JSON.stringify(textos) === JSON.stringify(['hace 30 min', 'hace 2 h', 'ayer', 'recién'])
        && document.querySelector('.f[data-sala="general"] small').textContent === 'Carmen · hace 30 min'
        && cinta.includes('#FULBITO') && cinta.includes('#GENERAL') && !cinta.includes('#VIAJE-CUSCO')
        && /esta pestaña es la líder · \\d+ mensajes/.test(cinta)
        && /^escribió (recién|hace \\d+ min)$/.test(${persona('Carmen')}.querySelector('small').textContent);
    })()`,
  },
  {
    paso: 8,
    donde: 'node',
    que: 'node servidor.js sirve la página con su tipo de archivo, y no deja salir de la carpeta',
    codigo: async (base) => {
      const pagina = await fetch(`${base}/`);
      const html = await pagina.text();
      const foto = await fetch(`${base}/fotos/ana.jpg`);
      const css = await fetch(`${base}/estilos.css`);
      const afuera = await fetch(`${base}/..%2F..%2Fpruebas.mjs`);
      const db = await fetch(`${base}/tambo.db`);
      const falta = await fetch(`${base}/no-existe.js`);
      return pagina.status === 200 && pagina.headers.get('content-type').startsWith('text/html') && html.includes('<h1>Tambo</h1>')
        && foto.headers.get('content-type') === 'image/jpeg' && (await foto.arrayBuffer()).byteLength > 10_000
        && css.headers.get('content-type').startsWith('text/css')
        && afuera.status === 404 && db.status === 404 && falta.status === 404;
    },
  },
  {
    paso: 9,
    donde: 'node',
    que: 'GET /eventos queda abierto y le llega a todos lo que entra por POST /enviar',
    codigo: async (base) => {
      const texto = `Por SSE ${Math.random()}`;
      const estado = await (await fetch(`${base}/estado`)).json();
      const recibido = await leerEventos(`${base}/eventos`, {
        hasta: texto,
        antes: async () => {
          await new Promise((listo) => setTimeout(listo, 100));
          const r = await enviarAl(base, mensaje('carmen', texto));
          if (r.status !== 204) throw new Error('no se envió');
        },
      });
      const linea = recibido.texto.split('\n').find((l) => l.startsWith('data:') && l.includes(texto));
      return estado.servidor === 'tambo' && recibido.tipo.startsWith('text/event-stream') && recibido.texto.startsWith('retry: 2000')
        && !!linea && JSON.parse(linea.slice(5)).persona === 'carmen';
    },
  },
  {
    paso: 10,
    donde: 'node',
    que: 'guarda los mensajes en node:sqlite, da el historial y reenvía lo perdido con Last-Event-ID',
    codigo: async (base) => {
      const { mensajes, ultimo } = await (await fetch(`${base}/historial`)).json();
      const texto = `Guardado ${Math.random()}`;
      await enviarAl(base, mensaje('mati', texto));
      const despues = await (await fetch(`${base}/historial`)).json();
      const perdido = await leerEventos(`${base}/eventos`, { hasta: texto, encabezados: { 'Last-Event-ID': String(ultimo) } });
      const conId = perdido.texto.split('\n\n').find((e) => e.includes(texto)) ?? '';
      return mensajes.length >= 29 && mensajes.some((m) => m.id === 'ejemplo-1') && Number.isInteger(ultimo) && ultimo >= 29
        && despues.mensajes.at(-1)?.texto === texto && despues.ultimo > ultimo
        && /^id: \d+$/m.test(conId);
    },
  },
  {
    paso: 11,
    donde: 'node',
    que: 'rechaza lo que no corresponde (400, 413), frena al que manda demasiado (429) y pone CSP',
    codigo: async (base) => {
      const desconocida = await enviarAl(base, mensaje('hacker', 'hola'));
      const sinSala = await enviarAl(base, mensaje('ana', 'hola', { sala: 'secreta' }));
      const largo = await enviarAl(base, mensaje('ana', 'a'.repeat(501)));
      const codigos = [];
      for (let i = 0; i < 6; i++) codigos.push((await enviarAl(base, mensaje('lucho', `Mensaje ${i}`))).status);
      const frenado = await enviarAl(base, mensaje('lucho', 'uno más'));
      const error = (await frenado.json()).error;
      const tramposo = `Hora falsa ${Math.random()}`;
      await enviarAl(base, mensaje('rosa', tramposo, { hora: 0, foto: '../../secreto', extra: 'x' }));
      const guardado = (await (await fetch(`${base}/historial`)).json()).mensajes.find((m) => m.texto === tramposo);
      const pagina = await fetch(`${base}/`);
      return desconocida.status === 400 && sinSala.status === 400 && largo.status === 413
        && JSON.stringify(codigos) === JSON.stringify([204, 204, 204, 204, 204, 429]) && frenado.status === 429 && error.startsWith('Más despacio')
        && guardado && guardado.hora > Date.now() - 60_000 && guardado.foto === null && !('extra' in guardado)
        && (pagina.headers.get('content-security-policy') ?? '').includes("default-src 'self'")
        && pagina.headers.get('x-content-type-options') === 'nosniff';
    },
  },
  {
    paso: 12,
    donde: 'servidor',
    que: 'servida por Node, la página usa el servidor: historial, EventSource y fetch',
    codigo: `(async () => {
      await listo;
      ${esperarHasta("estado.conexion === 'servidor'")}
      const conectada = estado.conexion === 'servidor' && document.querySelector('#conexion').textContent === 'Servidor en vivo';
      await fetch('enviar', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ tipo: 'mensaje', id: crypto.randomUUID(), sala: 'viaje-cusco', persona: 'carmen', texto: 'Llegó por el servidor', foto: null, hora: 0 }) });
      ${esperarHasta("document.querySelector('#mensajes .m:last-child .x')?.textContent === 'Llegó por el servidor'")}
      const llego = document.querySelector('#mensajes .m:last-child .x')?.textContent === 'Llegó por el servidor';
      const ok = await enviar('Lo mandé yo');
      ${esperarHasta("document.querySelector('#mensajes .m:last-child .x')?.textContent === 'Lo mandé yo'")}
      const mio = document.querySelector('#mensajes .m:last-child .x')?.textContent === 'Lo mandé yo';
      const historial = await (await fetch('historial')).json();
      const largo = await enviar('x'.repeat(501));
      ${esperarHasta("document.querySelector('#aviso').textContent !== ''")}
      return conectada && llego && ok === true && mio && historial.mensajes.some((m) => m.texto === 'Lo mandé yo')
        && largo === false && document.querySelector('#aviso').textContent.includes('muy largo')
        && document.querySelector('#cinta').textContent.includes('SERVIDOR');
    })()`,
  },
];
