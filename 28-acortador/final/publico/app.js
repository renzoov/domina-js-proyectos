// Cortito, el panel: lo que se ve en el navegador. Le pide todo al servidor (servidor.js) con fetch,
// y escucha los pedidos en vivo con EventSource. Hay dos vistas de lo mismo: la consola y el ovillo.

const $ = (selector) => document.querySelector(selector);
const SVG = 'http://www.w3.org/2000/svg';
const numero = new Intl.NumberFormat('es', { useGrouping: 'always' }); // «1.284»: en español, sin esto, 1284 va sin punto

const estado = {
  enlaces: [], // lo que devuelve GET /api/enlaces
  elegido: null, // la clave del enlace que se está mirando
  stats: null, // lo que devuelve GET /api/enlaces/:clave/clics (PASO 10)
  pedidos: 0, // cuántos pedidos llegaron por el stream en vivo (PASO 11)
};

/** Un elemento con su clase y su texto (siempre textContent: lo que viene del servidor es texto) */
function crear(etiqueta, clase, texto) {
  const nodo = document.createElement(etiqueta);
  if (clase) nodo.className = clase;
  if (texto !== undefined) nodo.textContent = texto;
  return nodo;
}

/** Un elemento de SVG con sus atributos */
function crearSvg(etiqueta, atributos = {}) {
  const nodo = document.createElementNS(SVG, etiqueta);
  for (const [nombre, valor] of Object.entries(atributos)) nodo.setAttribute(nombre, valor);
  return nodo;
}

/** El enlace corto completo, con la dirección de este servidor */
const corto = (clave) => `${location.host}/${clave}`;
const enlaceElegido = () => estado.enlaces.find((e) => e.clave === estado.elegido);
/** «wikipedia», «openstreetmap»: el nombre del sitio, sin www ni el país */
const sitioDe = (destino) => new URL(destino).hostname.split('.').at(-2) ?? '';

// PASO 9: el panel: entrar, listar, crear y borrar
// api() habla con el servidor y convierte sus errores en excepciones con el mensaje que mandó.
// Con un 401 (sin sesión), pide la clave del panel.
async function api(ruta, { metodo = 'GET', dato } = {}) {
  const respuesta = await fetch(ruta, {
    method: metodo,
    headers: dato ? { 'Content-Type': 'application/json' } : {},
    body: dato ? JSON.stringify(dato) : undefined,
  });
  if (respuesta.status === 401 && ruta !== '/api/entrar') {
    pedirClave();
    throw new Error('Entra al panel primero');
  }
  const cuerpo = respuesta.status === 204 ? null : await respuesta.json().catch(() => null);
  if (!respuesta.ok) throw new Error(cuerpo?.error ?? `El servidor contestó ${respuesta.status}`);
  return cuerpo;
}

function pedirClave() {
  if (!$('#entrar').open) $('#entrar').showModal();
}

$('#form-entrar').addEventListener('submit', async (evento) => {
  evento.preventDefault(); // el diálogo se cierra solo si la clave sirve
  try {
    await api('/api/entrar', { metodo: 'POST', dato: { clave: $('#clave-panel').value } });
    $('#entrar').close();
    $('#clave-panel').value = '';
    $('#error-entrar').textContent = '';
    await iniciar();
  } catch (error) {
    $('#error-entrar').textContent = error.message;
  }
});

async function iniciar() {
  const { dentro } = await api('/api/sesion');
  if (!dentro) return pedirClave();
  $('#salir').hidden = false;
  await cargar();
  conectarVivo(); // PASO 11
}

async function cargar() {
  estado.enlaces = await api('/api/enlaces');
  if (!enlaceElegido()) estado.elegido = estado.enlaces[0]?.clave ?? null;
  elegir(estado.elegido);
}

function crearMini(enlace) {
  const mini = crear('span', 'mini');
  if (enlace.foto) {
    const foto = crear('img');
    foto.src = enlace.foto;
    foto.alt = '';
    mini.append(foto);
  } else {
    mini.textContent = sitioDe(enlace.destino).slice(0, 3); // sin foto: las primeras letras del sitio
  }
  return mini;
}

function pintarLista() {
  $('#cuantos').textContent = `Enlaces · ${estado.enlaces.length}`;
  $('#lista').replaceChildren(...estado.enlaces.map((enlace) => {
    const item = $('#tpl-enlace').content.firstElementChild.cloneNode(true);
    const boton = item.querySelector('.en');
    boton.querySelector('.mini').replaceWith(crearMini(enlace));
    boton.querySelector('.clave').textContent = `/${enlace.clave}`;
    boton.querySelector('.destino').textContent = enlace.destino;
    boton.querySelector('.c').textContent = numero.format(enlace.clics);
    boton.dataset.clave = enlace.clave;
    boton.setAttribute('aria-current', String(enlace.clave === estado.elegido));
    boton.setAttribute('aria-label', `/${enlace.clave}, ${numero.format(enlace.clics)} clics, lleva a ${enlace.destino}`);
    return item;
  }));
  const borrar = $('#borrar');
  borrar.disabled = !estado.elegido;
  borrar.textContent = estado.elegido ? `Borrar /${estado.elegido}…` : 'Borrar…';
}

function elegir(clave) {
  estado.elegido = clave;
  pintarLista();
  if (clave) cargarClics(clave); // PASO 10
  pintarOvillo(); // PASO 12
}

$('#lista').addEventListener('click', (evento) => {
  const boton = evento.target.closest('.en');
  if (boton) elegir(boton.dataset.clave);
});

$('#prefijo').textContent = `${location.host}/`;
$('#mostrar-nuevo').addEventListener('click', () => abrirNuevo(!$('#nuevo').hidden ? false : true));

function abrirNuevo(abrir = true) {
  $('#nuevo').hidden = !abrir;
  $('#mostrar-nuevo').setAttribute('aria-expanded', String(abrir));
  if (abrir) $('#destino').focus();
}

$('#nuevo').addEventListener('submit', async (evento) => {
  evento.preventDefault();
  try {
    const nuevo = await api('/api/enlaces', { metodo: 'POST', dato: { destino: $('#destino').value, clave: $('#clave').value } });
    $('#nuevo').reset();
    $('#error-nuevo').textContent = '';
    abrirNuevo(false);
    estado.elegido = nuevo.clave;
    await cargar();
  } catch (error) {
    $('#error-nuevo').textContent = error.message; // el servidor dice qué está mal
  }
});

$('#borrar').addEventListener('click', () => {
  $('#confirmar-titulo').textContent = `¿Borrar /${estado.elegido}?`;
  $('#confirmar').returnValue = '';
  $('#confirmar').showModal();
});

$('#confirmar').addEventListener('close', async () => {
  if ($('#confirmar').returnValue !== 'si') return;
  await api(`/api/enlaces/${encodeURIComponent(estado.elegido)}`, { metodo: 'DELETE' });
  estado.elegido = null;
  await cargar();
});

$('#salir').addEventListener('click', async () => {
  await api('/api/salir', { metodo: 'POST' });
  location.reload();
});
// FIN PASO 9

// PASO 10: las estadísticas: la consulta, el gráfico y la tabla
// El panel muestra la consulta que corrió el servidor, coloreada, y su resultado como barras de SVG.
// El gráfico se dibuja al tamaño real de su caja, y se vuelve a dibujar si la caja cambia.
async function cargarClics(clave) {
  const stats = await api(`/api/enlaces/${encodeURIComponent(clave)}/clics`);
  if (clave !== estado.elegido) return; // mientras llegaba, eligieron otro
  estado.stats = stats;
  pintarStats();
}

const PALABRAS_SQL = /\b(SELECT|FROM|WHERE|AND|GROUP BY|ORDER BY|AS|COUNT|DISTINCT|date)\b|('[^']*')|(\?)|(\b\d+\b)/g;

/** El SQL partido en trozos con su color: las palabras clave, los textos y los «?» */
function colorearSql(sql) {
  const trozos = [];
  let desde = 0;
  for (const m of sql.matchAll(PALABRAS_SQL)) {
    trozos.push(sql.slice(desde, m.index));
    trozos.push(crear('span', m[1] ? (m[1] === 'COUNT' || m[1] === 'date' ? 'fn' : 'kw') : m[2] ? 'st' : 'nu', m[0]));
    desde = m.index + m[0].length;
  }
  trozos.push(sql.slice(desde));
  return trozos;
}

function pintarConsulta(stats) {
  const sangria = stats.consulta.split('\n').map((l) => '  ' + l).join('\n');
  $('#consulta').replaceChildren(
    crear('span', 'kw', 'const'), ' porDia = db.', crear('span', 'fn', 'prepare'), '(', crear('span', 'st', '`'), '\n',
    ...colorearSql(sangria), crear('span', 'st', '`'), ');\n',
    'porDia.', crear('span', 'fn', 'all'), '(', crear('span', 'st', `'${stats.clave}'`), ', desde); ',
    crear('span', 'co', `// → ${stats.dias.length} filas`),
  );
}

function pintarGrafico() {
  const svg = $('#barras');
  const stats = estado.stats;
  if (!stats) return;
  const ancho = svg.clientWidth;
  const alto = svg.clientHeight;
  if (ancho < 40 || alto < 60) return; // escondido (en la vista del ovillo) o demasiado chico
  const abajo = 18; // lugar para los días
  const maximo = Math.max(1, ...stats.dias.map((d) => d.clics));
  const paso = ancho / stats.dias.length;
  const barra = Math.max(4, paso * 0.62);
  const hijos = [crearSvg('line', { class: 'eje', x1: 0, x2: ancho, y1: alto - abajo, y2: alto - abajo })];
  stats.dias.forEach((d, i) => {
    const x = i * paso + (paso - barra) / 2;
    const alturaDe = (n) => ((alto - abajo - 16) * n) / maximo;
    const hoy = i === stats.dias.length - 1;
    hijos.push(crearSvg('rect', { class: hoy ? 'barra hoy' : 'barra', x, y: alto - abajo - alturaDe(d.clics), width: barra, height: alturaDe(d.clics), rx: 2 }));
    hijos.push(crearSvg('rect', { class: 'barra personas', x: x + barra * 0.3, y: alto - abajo - alturaDe(d.personas), width: barra * 0.4, height: alturaDe(d.personas), rx: 1 }));
    // En una caja angosta, solo un día de cada dos
    if (paso > 30 || i % 2 === stats.dias.length % 2) {
      const dia = crearSvg('text', { x: x + barra / 2, y: alto - 4, 'text-anchor': 'middle' });
      dia.textContent = d.dia.slice(8);
      hijos.push(dia);
    }
    if (d.clics === maximo) {
      const tope = crearSvg('text', { x: x + barra / 2, y: alto - abajo - alturaDe(d.clics) - 4, 'text-anchor': 'middle' });
      tope.textContent = numero.format(d.clics);
      hijos.push(tope);
    }
  });
  svg.replaceChildren(...hijos);
}
const observador = new ResizeObserver(pintarGrafico);
observador.observe($('#barras'));

function pintarStats() {
  const stats = estado.stats;
  pintarConsulta(stats);
  $('#resumen-clics').replaceChildren(crear('span', 'nu', `${numero.format(stats.clics)} clics`), ' · ', crear('span', 'fn', `${numero.format(stats.personas)} personas`));
  $('#t-grafico').textContent = `Clics por día de /${stats.clave} en las últimas dos semanas (barras azules) y personas distintas (violetas)`;
  pintarGrafico();
  $('#filas').replaceChildren(...stats.dias.toReversed().map((d) => {
    const fila = crear('tr');
    fila.append(crear('td', '', d.dia), crear('td', '', numero.format(d.clics)), crear('td', '', numero.format(d.personas)));
    return fila;
  }));
  const porcentaje = new Intl.NumberFormat('es', { style: 'percent' });
  $('#origenes').replaceChildren('de dónde: ', ...stats.origenes.flatMap((o, i) => [i ? ' · ' : '', crear('b', '', o.origen), ` ${porcentaje.format(o.clics / Math.max(1, stats.clics))}`]));
}
// FIN PASO 10

// PASO 11: los pedidos en vivo (EventSource)
// Cada pedido que atiende el servidor llega por el stream: se pinta como una línea de consola con sus
// colores. Un 302 es un clic: el contador de ese enlace sube sin volver a preguntarle nada al servidor.
const formatoHora = new Intl.DateTimeFormat('es', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
let fuente;
let relojStats;

function conectarVivo() {
  fuente?.close();
  fuente = new EventSource('/api/eventos');
  fuente.addEventListener('open', () => pintarEstado('vivo'));
  fuente.addEventListener('error', () => pintarEstado('cortado'));
  fuente.addEventListener('message', (evento) => recibirPedido(JSON.parse(evento.data), true));
  // «antes»: los últimos pedidos, que el servidor repite al conectarse. Sus clics ya están en la base
  fuente.addEventListener('antes', (evento) => recibirPedido(JSON.parse(evento.data), false));
}

function pintarEstado(como) {
  const caja = $('#estado');
  caja.classList.toggle('vivo', como === 'vivo');
  caja.classList.toggle('cortado', como === 'cortado');
  $('#estado-texto').textContent = como === 'vivo' ? `node:http · escuchando en ${location.host} · enlaces.db` : 'sin conexión con el servidor · reintentando…';
}

/** La nota del final de la línea: adónde redirigió, qué cookie puso o por qué falló */
function notaDe(p) {
  const nota = [];
  if (p.destino) nota.push(crear('span', 'h', 'Location'), `: ${p.destino.length > 70 ? p.destino.slice(0, 70) + '…' : p.destino}`);
  if (p.cookie) nota.push(nota.length ? '  ' : '', crear('span', 'h', 'Set-Cookie'), `: ${p.cookie}`);
  if (!nota.length && p.estado === 404) nota.push(crear('span', 'g', p.ruta === '/favicon.ico' ? 'el navegador lo pide solo' : 'no existe'));
  if (!nota.length && p.estado === 401) nota.push(crear('span', 'g', 'sin sesión'));
  if (!nota.length) nota.push(crear('span', 'g', `${p.ms} ms`));
  return nota;
}

function recibirPedido(p, nuevo) {
  const log = $('#log');
  const alFinal = log.scrollHeight - log.scrollTop - log.clientHeight < 40;
  const linea = crear('p', nuevo ? 'nueva' : undefined);
  linea.append(
    crear('span', 't', formatoHora.format(p.hora)), ' ',
    crear('span', 'm', p.metodo), ' ',
    crear('span', 'r', p.ruta), ' ',
    crear('span', `s${String(p.estado)[0]}`, String(p.estado)), ' ',
    ...notaDe(p),
  );
  log.append(linea);
  while (log.children.length > 150) log.firstElementChild.remove();
  if (alFinal) log.scrollTop = log.scrollHeight;
  if (!nuevo) return;
  estado.pedidos++;
  $('#pedidos').textContent = `${numero.format(estado.pedidos)} desde que abriste`;
  if (p.metodo === 'GET' && p.estado === 302) contarClic(p.ruta.slice(1), Boolean(p.cookie));
}

/** Un clic más en ese enlace (y una persona más, si el servidor le puso su cookie por primera vez) */
function contarClic(clave, nuevo) {
  const enlace = estado.enlaces.find((e) => e.clave === clave);
  if (!enlace) return;
  enlace.clics++;
  if (nuevo) enlace.personas++;
  pintarLista();
  document.querySelector(`.en[data-clave="${clave}"] .c`)?.classList.add('sube');
  pintarOvillo(); // PASO 12
  // Las estadísticas se piden de nuevo medio segundo después del último clic, no en cada uno
  clearTimeout(relojStats);
  if (clave === estado.elegido) relojStats = setTimeout(() => cargarClics(clave), 500);
}
// FIN PASO 11

// PASO 12: la vista «Ovillo»
// La misma información, enrollada: el enlace largo entra como un hilo en un ovillo del tamaño de sus
// clics, con la etiqueta del enlace corto. Abajo, todos los ovillos, para elegir otro.
const LANAS = [['#79c0ff', '#a5d6ff'], ['#d2a8ff', '#ff7b72'], ['#7ee787', '#79c0ff'], ['#ffa657', '#ff7b72'], ['#ff7b72', '#d2a8ff'], ['#a5d6ff', '#7ee787']];

/** Siempre la misma lana para la misma clave */
function lanaDe(clave) {
  let suma = 0;
  for (const letra of clave) suma = (suma * 31 + letra.charCodeAt(0)) % 9973;
  return LANAS[suma % LANAS.length];
}

/** Un ovillo de radio r, centrado en (cx, cy): un círculo con vueltas de lana y su sombra */
function ovillo(clave, r, cx, cy, id = clave) {
  const [lana, hebra] = lanaDe(clave);
  const grupo = crearSvg('g', { class: 'bola' });
  grupo.append(crearSvg('circle', { cx, cy, r, fill: lana }));
  for (let i = 0; i < 6; i++) {
    grupo.append(crearSvg('ellipse', {
      cx, cy, rx: r * 0.94, ry: r * (0.18 + 0.13 * i), fill: 'none', stroke: hebra, 'stroke-width': Math.max(1.5, r * 0.06), opacity: 0.75,
      transform: `rotate(${35 + i * 27} ${cx} ${cy})`,
    }));
  }
  const sombra = crearSvg('radialGradient', { id: `sombra-${id}`, cx: '35%', cy: '30%', r: '75%' });
  sombra.append(crearSvg('stop', { offset: '0', 'stop-color': '#fff', 'stop-opacity': 0.25 }), crearSvg('stop', { offset: '1', 'stop-color': '#000', 'stop-opacity': 0.55 }));
  const defs = crearSvg('defs');
  defs.append(sombra);
  return [defs, grupo, crearSvg('circle', { cx, cy, r, fill: `url(#sombra-${id})` })];
}

function pintarOvillo() {
  const enlace = enlaceElegido();
  if (!enlace) return;
  $('#largo').textContent = enlace.destino;
  const [lana] = lanaDe(enlace.clave);
  const hilo = $('#hilo');
  hilo.replaceChildren(
    crearSvg('path', { class: 'hebra', d: 'M0 20 C 200 30, 160 200, 340 190 S 520 120, 600 190', stroke: lana }),
    ...ovillo(enlace.clave, 150, 710, 190),
  );
  const foto = $('#previa-foto');
  if (enlace.foto) {
    const img = crear('img');
    img.src = enlace.foto;
    img.alt = '';
    foto.replaceChildren(img);
  } else {
    foto.replaceChildren(new URL(enlace.destino).hostname.replace(/^www\./, ''));
  }
  $('#previa-sitio').textContent = `a dónde lleva · ${new URL(enlace.destino).hostname}`;
  $('#previa-titulo').textContent = enlace.titulo ?? new URL(enlace.destino).hostname;
  $('#corto').textContent = corto(enlace.clave);
  $('#corto-clics').textContent = `${numero.format(enlace.clics)} clics · ${numero.format(enlace.personas)} personas`;

  // Todos los ovillos: el área crece con los clics, así que el radio crece con la raíz cuadrada
  const maximo = Math.max(1, ...estado.enlaces.map((e) => e.clics));
  $('#antes').replaceChildren(...estado.enlaces.map((e) => {
    const r = Math.round(14 + 46 * Math.sqrt(e.clics / maximo));
    const dibujo = crearSvg('svg', { width: r * 2, height: r * 2, viewBox: `0 0 ${r * 2} ${r * 2}`, 'aria-hidden': 'true' });
    dibujo.append(...ovillo(e.clave, r, r, r, `chico-${e.clave}`)); // otro id: el grande ya usa el suyo
    const boton = crear('button');
    boton.type = 'button';
    boton.dataset.clave = e.clave;
    boton.setAttribute('aria-current', String(e.clave === enlace.clave));
    boton.append(dibujo, crear('b', '', `/${e.clave}`), crear('small', '', `${numero.format(e.clics)} clics`));
    return crear('li').appendChild(boton).parentNode;
  }));
}

$('#antes').addEventListener('click', (evento) => {
  const boton = evento.target.closest('button');
  if (boton) elegir(boton.dataset.clave);
});

function cambiarVista(aOvillo) {
  $('#consola').hidden = aOvillo;
  $('#ovillo').hidden = !aOvillo;
  $('#cambiar-vista').textContent = aOvillo ? 'Ver la consola' : 'Ver como ovillo';
  $('#cambiar-vista').setAttribute('aria-pressed', String(aOvillo));
  if (!aOvillo) pintarGrafico(); // estaba escondido: su caja medía 0
}
$('#cambiar-vista').addEventListener('click', () => cambiarVista($('#consola').hidden === false));

let relojAviso;
function avisarOvillo(texto) {
  $('#aviso-ovillo').textContent = texto;
  clearTimeout(relojAviso);
  relojAviso = setTimeout(() => ($('#aviso-ovillo').textContent = ''), 4_000);
}

$('#copiar').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(`http://${corto(estado.elegido)}`);
    avisarOvillo('Copiado.');
  } catch {
    avisarOvillo(`No pude copiarlo: es http://${corto(estado.elegido)}`);
  }
});

$('#compartir').addEventListener('click', async () => {
  const datos = { title: enlaceElegido().titulo ?? 'Cortito', url: `http://${corto(estado.elegido)}` };
  if (!navigator.canShare?.(datos)) return avisarOvillo('Este navegador no comparte: usa «Copiar».');
  try {
    await navigator.share(datos);
  } catch {
    // Cerraron la ventana de compartir: no pasa nada
  }
});

$('#otra-clave').addEventListener('click', () => {
  cambiarVista(false);
  abrirNuevo(true);
});
// FIN PASO 12

// ARRANQUE (desde el PASO 9): entrar (o pedir la clave) y cargar los enlaces
iniciar().catch(() => {});
