// ─────────────────────────────────────────────────────────────
// Bitácora de paseos con GPS: Contra tu fantasma
// Proyecto 16 de domina-js: https://domina-js.pages.dev/proyectos
//
// El código va en el orden en que se construye en la guía.
// Cada parte empieza con «PASO n» y termina con «FIN PASO n».
// Una línea que termina en «// PASO n» se agrega más tarde, en ese paso,
// dentro de código que ya estaba escrito.
// ─────────────────────────────────────────────────────────────

'use strict';


// PASO 1: los datos, las pantallas y los formatos
// Un paseo es una lista de puntos: latitud, longitud, el momento (t, en ms
// desde que empezó) y la precisión del GPS en metros. Para los paseos de
// ejemplo guardamos solo las «paradas» por donde pasan y el ritmo de cada km;
// el paso 6 arma los puntos. La app tiene tres pantallas: en el teléfono se
// ve una a la vez, con las pestañas de abajo.

const PARADAS = {
  malecon: [[-12.1335, -77.0285], [-12.1318, -77.0305], [-12.1296, -77.0327], [-12.1271, -77.0352], [-12.1252, -77.0370], [-12.1228, -77.0390],
    [-12.1200, -77.0414], [-12.1175, -77.0433], [-12.1150, -77.0455], [-12.1122, -77.0476], [-12.1098, -77.0500], [-12.1080, -77.0520]],
  kennedy: [[-12.1209, -77.0310], [-12.1209, -77.0286], [-12.1227, -77.0286], [-12.1227, -77.0310], [-12.1209, -77.0310],
    [-12.1209, -77.0286], [-12.1227, -77.0286], [-12.1227, -77.0310], [-12.1209, -77.0310], [-12.1209, -77.0286]],
  puntaHermosa: [[-12.3290, -76.8250], [-12.3360, -76.8228], [-12.3440, -76.8190], [-12.3520, -76.8140], [-12.3600, -76.8095], [-12.3690, -76.8040]],
  lima: [[-12.0464, -77.0301], [-12.0480, -77.0318], [-12.0498, -77.0335], [-12.0516, -77.0347], [-12.0560, -77.0356], [-12.0600, -77.0365],
    [-12.0590, -77.0330], [-12.0560, -77.0310], [-12.0510, -77.0298], [-12.0470, -77.0290]],
};

// Los paseos guardados de ejemplo. inicio es un instante (ms desde 1970, en UTC)
// y ritmos dice cuántos segundos tardó en cada km.
const EJEMPLOS = [
  { id: 'ejemplo-malecon', nombre: 'Malecón de Miraflores', inicio: Date.UTC(2026, 10, 28, 22, 10), foto: 'fotos/costa-verde.jpg', paradas: 'malecon', ritmos: [764, 760, 782, 791] },
  { id: 'ejemplo-kennedy', nombre: 'Parque Kennedy', inicio: Date.UTC(2026, 10, 25, 23, 5), foto: 'fotos/kennedy.jpg', paradas: 'kennedy', ritmos: [771] },
  { id: 'ejemplo-punta-hermosa', nombre: 'Punta Hermosa', inicio: Date.UTC(2026, 10, 22, 14, 30), foto: 'fotos/punta-hermosa.jpg', paradas: 'puntaHermosa', ritmos: [711, 705, 720, 715, 700] },
  { id: 'ejemplo-lima', nombre: 'Centro de Lima', inicio: Date.UTC(2026, 10, 21, 16, 0), foto: 'fotos/lima.jpg', paradas: 'lima', ritmos: [790] },
];
// El paseo que se «reproduce» con el botón de ejemplo: el mismo malecón. Empieza más rápido que
// el sábado, se queda atrás en los km 2 y 3, y lo alcanza al final
const HOY_DE_EJEMPLO = { paradas: 'malecon', ritmos: [745, 790, 800, 740] };

const PRECISION_MAXIMA = 35; // metros: un punto con más error que esto se ignora
const MOVIMIENTO_MINIMO = 3; // metros: si no te moviste más que esto, no es un punto nuevo

const estado = {
  grabando: false,
  pausado: false,
  inicio: 0,          // cuándo empezó el paseo (ms)
  pausaTotal: 0,      // cuánto tiempo estuvo en pausa (ms)
  pausaDesde: 0,
  duracion: 0,        // el tiempo final, al terminar
  puntos: [],         // los puntos del paseo que se está grabando
  detener: () => {},  // apaga la fuente de los puntos: el GPS o el paseo de ejemplo
  reloj: () => Date.now(),
  paseos: [],         // los paseos guardados
  fantasma: null,     // el paseo contra el que compites
  ultimo: null,       // el último paseo terminado
};

const $ = (selector) => document.querySelector(selector);
const vistas = document.querySelectorAll('.vista');
const pestanas = $('#pestanas');
const avisoFantasma = $('#aviso-fantasma');
const avisoTitulo = $('#aviso-titulo');
const avisoDetalle = $('#aviso-detalle');
const mapa = $('#mapa');
const mapaVacio = $('#mapa-vacio');
const leyendaFantasma = $('#leyenda-fantasma');
const distanciaSalida = $('#distancia');
const tiempoSalida = $('#tiempo');
const ritmoSalida = $('#ritmo');
const gpsSalida = $('#gps');
const pantallaSalida = $('#pantalla');
const empezarBoton = $('#empezar');
const pausarBoton = $('#pausar');
const terminarBoton = $('#terminar');
const ejemploBoton = $('#ejemplo');
const resultadoTitulo = $('#resultado-titulo');
const resultadoSub = $('#resultado-sub');
const mapaResultado = $('#mapa-resultado');
const resumen = $('#resumen');
const parcialesTabla = $('#parciales');
const parcialesCuerpo = $('#parciales-cuerpo');
const columnaFantasma = $('#columna-fantasma');
const exportarBoton = $('#exportar');
const listaPaseos = $('#lista-paseos');
const guardado = $('#guardado');
const instalarBoton = $('#instalar');
const aviso = $('#aviso');
const plantillaPaseo = $('#plantilla-paseo');

// Los números, con Intl: 3,8 km, 6 m, 4,7 km/h
const unDecimal = new Intl.NumberFormat('es', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const enKm = (metros) => unDecimal.format(metros / 1000);
const kilometros = new Intl.NumberFormat('es', { style: 'unit', unit: 'kilometer', minimumFractionDigits: 1, maximumFractionDigits: 1 });
const metros = new Intl.NumberFormat('es', { style: 'unit', unit: 'meter', maximumFractionDigits: 0 });
const kmPorHora = new Intl.NumberFormat('es', { style: 'unit', unit: 'kilometer-per-hour', maximumFractionDigits: 1 });

/** Crea un elemento HTML con sus propiedades y sus hijos */
function crear(etiqueta, propiedades = {}, ...hijos) {
  const elemento = Object.assign(document.createElement(etiqueta), propiedades);
  elemento.append(...hijos);
  return elemento;
}

/** Un aviso abajo, que se va solo a los 4 segundos (y lo lee un lector de pantalla) */
let avisoTimer = 0;
function avisar(texto) {
  aviso.textContent = texto;
  aviso.hidden = false;
  clearTimeout(avisoTimer);
  avisoTimer = setTimeout(() => (aviso.hidden = true), 4000);
}

/** Muestra una pantalla (en el teléfono, las otras se esconden) y marca su pestaña */
function mostrarVista(nombre) {
  for (const vista of vistas) vista.classList.toggle('activa', vista.dataset.vista === nombre);
  for (const pestana of pestanas.children) {
    if (pestana.dataset.vista === nombre) pestana.setAttribute('aria-current', 'page');
    else pestana.removeAttribute('aria-current');
  }
}

pestanas.addEventListener('click', (evento) => {
  const pestana = evento.target.closest('[data-vista]');
  if (pestana) mostrarVista(pestana.dataset.vista);
});

async function arrancar() {
  mostrarVista('grabar');
  pintarBotones(); // PASO 5
  observarMapas(); // PASO 4
  await cargarPaseos(); // PASO 8
  registrarServicio(); // PASO 12
}
// FIN PASO 1


// PASO 2: el tiempo, con Temporal
// Un instante (el momento en que empezaste) es un Temporal.Instant; para
// mostrarlo, se pasa a tu zona horaria. Una duración (48 minutos y 12
// segundos) es un Temporal.Duration, que sabe repartir los milisegundos en
// horas, minutos y segundos. Si el navegador no trae Temporal, Date hace lo mismo.

const T = globalThis.Temporal; // undefined si el navegador no lo tiene
const zona = T ? T.Now.timeZoneId() : Intl.DateTimeFormat().resolvedOptions().timeZone;

function aFecha(ms, opciones) {
  if (T) return T.Instant.fromEpochMilliseconds(ms).toZonedDateTimeISO(zona).toLocaleString('es', opciones);
  return new Date(ms).toLocaleString('es', { ...opciones, timeZone: zona });
}
/** 'sáb, 28 nov' */
const dia = (ms) => aFecha(ms, { weekday: 'short', day: 'numeric', month: 'short' });
/** 'sábado 28 de noviembre' */
const diaLargo = (ms) => aFecha(ms, { weekday: 'long', day: 'numeric', month: 'long' }).replace(',', '');

/** 2892000 ms → '48:12'; con horas, '1:04:12' */
function reloj(ms) {
  let horas, minutos, segundos;
  if (T) {
    ({ hours: horas, minutes: minutos, seconds: segundos } = T.Duration.from({ milliseconds: Math.max(0, Math.round(ms)) })
      .round({ largestUnit: 'hour', smallestUnit: 'second', roundingMode: 'floor' }));
  } else {
    const total = Math.floor(Math.max(0, ms) / 1000);
    [horas, minutos, segundos] = [Math.floor(total / 3600), Math.floor((total % 3600) / 60), total % 60];
  }
  const dos = (n) => String(n).padStart(2, '0');
  return horas ? `${horas}:${dos(minutos)}:${dos(segundos)}` : `${minutos}:${dos(segundos)}`;
}

/** El ritmo es cuánto tardas en un km: 761000 ms → '12:41' */
const ritmo = (msPorKm) => (Number.isFinite(msPorKm) && msPorKm > 0 ? reloj(msPorKm) : '–');
// FIN PASO 2


// PASO 3: la distancia entre dos puntos, con la fórmula de Haversine
// La Tierra es (casi) una esfera: entre dos puntos no se mide en línea
// recta, sino por el arco de un círculo máximo. La fórmula de Haversine da
// ese arco a partir de las latitudes y longitudes, en radianes.

const RADIO_TIERRA = 6_371_000; // metros
const radianes = (grados) => (grados * Math.PI) / 180;

function distanciaEntre(a, b) {
  const dLat = radianes(b.lat - a.lat);
  const dLon = radianes(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(radianes(a.lat)) * Math.cos(radianes(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * RADIO_TIERRA * Math.asin(Math.sqrt(h));
}

/** La distancia recorrida hasta cada punto: [0, 10, 21, …] */
function acumulados(puntos) {
  const lista = [0];
  for (let i = 1; i < puntos.length; i++) lista.push(lista[i - 1] + distanciaEntre(puntos[i - 1], puntos[i]));
  return lista;
}

const distanciaTotal = (puntos) => acumulados(puntos).at(-1);
// FIN PASO 3


// PASO 4: el recorrido en SVG, sin mapas
// Para dibujar, cada punto (latitud, longitud) se convierte en (x, y). Un
// grado de longitud mide menos a medida que te alejas del ecuador, así que la
// longitud se multiplica por el coseno de la latitud. Después todo se escala
// para que entre en el SVG. Un ResizeObserver vuelve a dibujar cuando el SVG
// cambia de tamaño: al girar el teléfono, o al cambiar de pestaña.

const SVG = 'http://www.w3.org/2000/svg';
function crearSvg(etiqueta, atributos = {}) {
  const elemento = document.createElementNS(SVG, etiqueta);
  for (const [nombre, valor] of Object.entries(atributos)) elemento.setAttribute(nombre, valor);
  return elemento;
}

/** Convierte varias líneas de puntos a coordenadas de pantalla, todas con la misma escala */
function proyectar(lineas, ancho, alto, margen = 24) {
  const todos = lineas.flat();
  if (!todos.length) return lineas.map(() => []);
  const coseno = Math.cos(radianes(todos.reduce((suma, p) => suma + p.lat, 0) / todos.length));
  const xy = (p) => [p.lon * coseno, -p.lat]; // -lat: en la pantalla, la y crece hacia abajo
  const planos = todos.map(xy);
  const [minX, maxX] = [Math.min(...planos.map((p) => p[0])), Math.max(...planos.map((p) => p[0]))];
  const [minY, maxY] = [Math.min(...planos.map((p) => p[1])), Math.max(...planos.map((p) => p[1]))];
  const escala = Math.min((ancho - 2 * margen) / (maxX - minX || 1e-9), (alto - 2 * margen) / (maxY - minY || 1e-9));
  const dx = (ancho - (maxX - minX) * escala) / 2;
  const dy = (alto - (maxY - minY) * escala) / 2;
  return lineas.map((linea) => linea.map((p) => {
    const [x, y] = xy(p);
    return [dx + (x - minX) * escala, dy + (y - minY) * escala];
  }));
}

const comoRuta = (puntos) => puntos.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('');

/** Dibuja tu recorrido y el del fantasma (y dónde va el fantasma) */
function dibujar(svg, yo, fantasma = [], marca = null) {
  const { width, height } = svg.getBoundingClientRect();
  if (!width) return; // está escondido: lo dibujará el ResizeObserver cuando aparezca
  svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
  const [pantallaYo, pantallaFantasma, [puntoFantasma] = []] = proyectar([yo, fantasma, marca ? [marca] : []], width, height);
  svg.replaceChildren();
  // el fantasma va encima, punteado: si caminan por el mismo lugar, se ven los dos
  if (pantallaYo.length > 1) svg.append(crearSvg('path', { class: 'yo', d: comoRuta(pantallaYo) }));
  if (pantallaFantasma.length > 1) svg.append(crearSvg('path', { class: 'fantasma', d: comoRuta(pantallaFantasma) }));
  if (pantallaYo.length) {
    const [x, y] = pantallaYo.at(-1);
    svg.append(crearSvg('circle', { class: 'punto-yo', cx: x, cy: y, r: 8 }));
  }
  // el fantasma, después: un anillo que no tapa tu punto aunque vayan juntos
  if (puntoFantasma) svg.append(crearSvg('circle', { class: 'punto-fantasma', cx: puntoFantasma[0], cy: puntoFantasma[1], r: 13 }));
}

function pintarMapa() {
  const fantasma = [];
  let marca = null;
  if (estado.fantasma) fantasma.push(...estado.fantasma.puntos); // PASO 9
  if (estado.fantasma && estado.grabando) marca = puntoDelFantasma(tiempoActivo()); // PASO 9
  dibujar(mapa, estado.puntos, fantasma, marca);
  mapaVacio.hidden = estado.puntos.length > 0;
}

function observarMapas() {
  const observador = new ResizeObserver(() => {
    pintarMapa();
    if (estado.ultimo) pintarResultado(); // PASO 10
  });
  observador.observe(mapa);
  observador.observe(mapaResultado);
}
// FIN PASO 4


// PASO 5: grabar con watchPosition
// navigator.geolocation.watchPosition(recibir, error, opciones) le pide al
// GPS una posición cada vez que te mueves, hasta que llames a clearWatch.
// Cada posición trae su precisión: los puntos con mucho error, o que casi no
// se movieron del anterior, se ignoran. El tiempo descuenta las pausas.

const OPCIONES_GPS = { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 };

/** Cuánto lleva el paseo, sin las pausas */
function tiempoActivo() {
  const ahora = estado.reloj();
  return ahora - estado.inicio - estado.pausaTotal - (estado.pausado ? ahora - estado.pausaDesde : 0);
}

/** Empieza a grabar. detener apaga la fuente de los puntos; reloj dice qué hora es */
function iniciarGrabacion(detener, reloj = () => Date.now()) {
  Object.assign(estado, { grabando: true, pausado: false, puntos: [], pausaTotal: 0, duracion: 0, detener, reloj });
  estado.inicio = reloj();
  pintarBotones();
  pintarCifras();
  pintarMapa();
  encenderPantalla(); // PASO 7
}

function empezar() {
  if (!navigator.geolocation) return avisar('Tu navegador no puede usar el GPS.');
  const id = navigator.geolocation.watchPosition(recibir, errorGps, OPCIONES_GPS);
  iniciarGrabacion(() => navigator.geolocation.clearWatch(id));
  gpsSalida.textContent = 'GPS: buscando señal…';
}

function recibir(posicion) {
  const { latitude: lat, longitude: lon, accuracy: precision } = posicion.coords;
  gpsSalida.textContent = `GPS ±${metros.format(precision)}`;
  if (!estado.grabando || estado.pausado || precision > PRECISION_MAXIMA) return;
  // timestamp es el momento en que el GPS midió la posición (puede llegar un poco después)
  const t = Math.round((posicion.timestamp ?? estado.reloj()) - estado.inicio - estado.pausaTotal);
  const punto = { lat, lon, t, precision: Math.round(precision) };
  const anterior = estado.puntos.at(-1);
  if (anterior && distanciaEntre(anterior, punto) < MOVIMIENTO_MINIMO) return;
  estado.puntos.push(punto);
  pintarCifras();
  pintarMapa();
}

const ERRORES_GPS = {
  1: 'No diste permiso para usar tu ubicación.',
  2: 'No encontramos tu ubicación. ¿Estás bajo techo?',
  3: 'El GPS tarda en responder; seguimos intentando.',
};

function errorGps(error) {
  gpsSalida.textContent = ERRORES_GPS[error.code] ?? 'El GPS dio un error.';
  if (error.code !== 1) return; // los otros errores pasan solos
  estado.detener();
  estado.grabando = false;
  pintarBotones();
  avisar(ERRORES_GPS[1]);
  soltarPantalla(); // PASO 7
}

function pausar() {
  const ahora = estado.reloj();
  if (estado.pausado) estado.pausaTotal += ahora - estado.pausaDesde;
  else estado.pausaDesde = ahora;
  estado.pausado = !estado.pausado;
  pintarBotones();
  pintarCifras();
}

async function terminar() {
  if (!estado.grabando) return;
  if (estado.pausado) pausar(); // cierra la pausa, para que no cuente
  // el tiempo del último punto: el mismo que suman los parciales
  const duracion = estado.puntos.at(-1)?.t ?? Math.round(tiempoActivo());
  estado.detener();
  estado.grabando = false;
  estado.duracion = duracion;
  pintarBotones();
  pintarCifras();
  soltarPantalla(); // PASO 7
  if (estado.puntos.length < 2) return avisar('El paseo fue muy corto para guardarlo.');
  const paseo = {
    id: `paseo-${estado.inicio}`,
    nombre: `Paseo del ${diaLargo(estado.inicio)}`,
    inicio: estado.inicio,
    duracion,
    puntos: estado.puntos,
    distancia: distanciaTotal(estado.puntos),
  };
  await guardarPaseo(paseo); // PASO 8
  mostrarResultado(paseo); // PASO 10
}

function pintarBotones() {
  empezarBoton.hidden = ejemploBoton.hidden = estado.grabando;
  pausarBoton.hidden = terminarBoton.hidden = !estado.grabando;
  pausarBoton.lastChild.textContent = estado.pausado ? 'Seguir' : 'Pausar';
  pausarBoton.querySelector('use').setAttribute('href', estado.pausado ? '#i-play' : '#i-pausa');
}

function pintarCifras() {
  const distancia = distanciaTotal(estado.puntos);
  const t = estado.grabando ? tiempoActivo() : estado.duracion; // al terminar, queda el tiempo final
  distanciaSalida.textContent = enKm(distancia);
  tiempoSalida.textContent = reloj(t);
  ritmoSalida.textContent = distancia > 50 ? ritmo((t / distancia) * 1000) : '–';
  pintarAviso(distancia, t); // PASO 9
}

empezarBoton.addEventListener('click', empezar);
pausarBoton.addEventListener('click', pausar);
terminarBoton.addEventListener('click', terminar);
// El tiempo corre aunque no llegue un punto nuevo
setInterval(() => {
  if (estado.grabando && !estado.pausado) {
    pintarCifras();
    pintarMapa(); // PASO 9
  }
}, 500);
// FIN PASO 5


// PASO 6: un paseo de ejemplo, para probar sin salir a caminar
// trazar() arma un recorrido con un punto cada 10 m entre las paradas, y a
// cada punto le pone su tiempo según el ritmo del km en que cae. simular() lo
// reproduce: con un reloj que corre 30 veces más rápido, le pasa a recibir()
// cada punto cuando llega su hora, como si viniera del GPS.

function trazar(paradas, ritmos) {
  const puntos = [];
  let recorrido = 0;
  let t = 0;
  for (let i = 0; i < paradas.length - 1; i++) {
    const a = { lat: paradas[i][0], lon: paradas[i][1] };
    const b = { lat: paradas[i + 1][0], lon: paradas[i + 1][1] };
    const pasos = Math.max(1, Math.round(distanciaEntre(a, b) / 10));
    const tramo = distanciaEntre(a, b) / pasos;
    for (let j = i === 0 ? 0 : 1; j <= pasos; j++) {
      if (j > 0) {
        t += tramo * ritmos[Math.min(Math.floor(recorrido / 1000), ritmos.length - 1)]; // metros × s/km = ms
        recorrido += tramo;
      }
      puntos.push({ lat: a.lat + ((b.lat - a.lat) * j) / pasos, lon: a.lon + ((b.lon - a.lon) * j) / pasos, t: Math.round(t), precision: 6 });
    }
  }
  return puntos;
}

function simular(velocidad = 30) {
  const ruta = trazar(PARADAS[HOY_DE_EJEMPLO.paradas], HOY_DE_EJEMPLO.ritmos);
  const arranque = Date.now();
  const reloj = () => arranque + (Date.now() - arranque) * velocidad;
  let i = 0;
  const id = setInterval(() => {
    const ahora = tiempoActivo();
    while (i < ruta.length && ruta[i].t <= ahora) {
      const punto = ruta[i++];
      // la marca de tiempo es la del punto: así no importa cuán rápido corra el reloj
      recibir({ coords: { latitude: punto.lat, longitude: punto.lon, accuracy: 4 + (i % 5) }, timestamp: estado.inicio + estado.pausaTotal + punto.t });
    }
    if (i >= ruta.length) terminar();
  }, 100);
  iniciarGrabacion(() => clearInterval(id), reloj);
  avisar(`Paseo de ejemplo por el malecón, ${velocidad} veces más rápido.`);
}

ejemploBoton.addEventListener('click', () => simular());
const ejemploResultado = $('#ejemplo-resultado');
ejemploResultado.hidden = false;
ejemploResultado.addEventListener('click', () => {
  mostrarVista('grabar');
  simular();
});
// FIN PASO 6


// PASO 7: la pantalla siempre encendida
// En el navegador, el GPS solo trabaja mientras la página está a la vista: si
// la pantalla se apaga, el paseo deja de grabarse. Por eso, mientras grabas,
// la app pide un candado de Wake Lock. Al cambiar de pestaña el candado se
// suelta solo; al volver, se pide otra vez.

let candado = null;

async function encenderPantalla() {
  if ('wakeLock' in navigator) {
    try {
      candado = await navigator.wakeLock.request('screen');
      candado.addEventListener('release', () => {
        candado = null;
        pintarPantalla();
      });
    } catch {
      candado = null; // por ejemplo, con la batería baja
    }
  }
  pintarPantalla();
}

async function soltarPantalla() {
  await candado?.release();
  candado = null;
  pintarPantalla();
}

function pintarPantalla() {
  pantallaSalida.textContent = candado ? 'Pantalla encendida' : 'La pantalla puede apagarse';
}

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && estado.grabando && !candado) encenderPantalla();
});
// FIN PASO 7


// PASO 8: guardar los paseos en IndexedDB
// Cada paseo, con todos sus puntos, se guarda en el almacén «paseos». La
// primera vez se siembran los ejemplos. Y como el navegador puede borrar los
// datos de un sitio si se queda sin espacio, navigator.storage.persist() le
// pide que no lo haga. La lista de Paseos muestra cada uno con su foto o, si
// no tiene, con su recorrido en miniatura.

let base = null;

/** Un paseo de ejemplo, con sus puntos ya armados */
function paseoDeEjemplo({ id, nombre, inicio, foto, paradas, ritmos }) {
  const puntos = trazar(PARADAS[paradas], ritmos);
  return { id, nombre, inicio, foto, ejemplo: true, puntos, distancia: distanciaTotal(puntos), duracion: puntos.at(-1).t };
}

function abrirBase() {
  return new Promise((resolver, rechazar) => {
    const pedido = indexedDB.open('bitacora-de-paseos', 1);
    pedido.onupgradeneeded = () => {
      const almacen = pedido.result.createObjectStore('paseos', { keyPath: 'id' });
      for (const ejemplo of EJEMPLOS) almacen.add(paseoDeEjemplo(ejemplo));
    };
    pedido.onsuccess = () => resolver(pedido.result);
    pedido.onerror = () => rechazar(pedido.error);
  });
}

/** Abre una transacción, hace un pedido al almacén y espera a que todo se guarde */
function operar(modo, pedir) {
  return new Promise((resolver, rechazar) => {
    const transaccion = base.transaction('paseos', modo);
    const pedido = pedir(transaccion.objectStore('paseos'));
    transaccion.oncomplete = () => resolver(pedido.result);
    transaccion.onerror = () => rechazar(transaccion.error);
  });
}

async function guardarPaseo(paseo) {
  estado.paseos.unshift(paseo);
  if (base) await operar('readwrite', (almacen) => almacen.put(paseo));
  pintarPaseos();
}

async function cargarPaseos() {
  try {
    base = await abrirBase();
    estado.paseos = (await operar('readonly', (almacen) => almacen.getAll())).toSorted((a, b) => b.inicio - a.inicio);
  } catch (error) {
    console.warn('No se pudo abrir IndexedDB:', error);
    estado.paseos = EJEMPLOS.map(paseoDeEjemplo);
    avisar('No se pudo abrir la base de datos: tus paseos no se guardarán.');
  }
  elegirFantasma(localStorage.getItem('bitacora-fantasma') ?? EJEMPLOS[0].id); // PASO 9
  pintarPaseos();
  await pedirPersistencia();
}

async function pedirPersistencia() {
  if (!navigator.storage?.persist) return;
  const aSalvo = (await navigator.storage.persisted()) || (await navigator.storage.persist());
  guardado.textContent = aSalvo
    ? 'Tus paseos están a salvo: el navegador no los borrará para hacer espacio.'
    : 'Si el navegador se queda sin espacio, podría borrar tus paseos. Exporta a GPX los que quieras conservar.';
}

/** La miniatura de un paseo: su foto, o su recorrido dibujado */
function miniatura(paseo) {
  if (paseo.foto) return crear('img', { src: paseo.foto, alt: '' });
  const svg = crearSvg('svg', { viewBox: '0 0 64 52', 'aria-hidden': 'true' });
  const [linea] = proyectar([paseo.puntos], 64, 52, 6);
  svg.append(crearSvg('path', { d: comoRuta(linea) }));
  return svg;
}

function pintarPaseos() {
  listaPaseos.replaceChildren(...estado.paseos.map((paseo) => {
    const elemento = plantillaPaseo.content.firstElementChild.cloneNode(true);
    elemento.querySelector('[data-miniatura]').append(miniatura(paseo));
    elemento.querySelector('[data-nombre]').textContent = paseo.ejemplo ? `${paseo.nombre} (ejemplo)` : paseo.nombre;
    elemento.querySelector('[data-detalle]').textContent =
      `${dia(paseo.inicio)} · ${kilometros.format(paseo.distancia / 1000)} · ${ritmo((paseo.duracion / paseo.distancia) * 1000)}\u00a0min/km`;
    const radio = elemento.querySelector('input');
    radio.value = paseo.id;
    radio.checked = paseo.id === estado.fantasma?.id;
    return elemento;
  }));
}
// FIN PASO 8


// PASO 9: el fantasma
// El fantasma es un paseo guardado. Para saber si vas adelante, la pregunta
// es: ¿cuánto tardó el fantasma en llegar a la distancia que llevas tú? Se
// busca entre qué dos puntos suyos cae esa distancia y se interpola el
// tiempo. Si tardó más que tú, vas adelante. Y para dibujarlo, se busca dónde
// estaba el fantasma en el mismo minuto del paseo.

const acumuladosGuardados = new WeakMap(); // paseo → sus distancias acumuladas, calculadas una vez
function acumuladosDe(paseo) {
  if (!acumuladosGuardados.has(paseo)) acumuladosGuardados.set(paseo, acumulados(paseo.puntos));
  return acumuladosGuardados.get(paseo);
}

/** Cuánto tardó un paseo en llegar a esta distancia, o null si nunca llegó */
function tiempoEn(paseo, distancia) {
  const acumulado = acumuladosDe(paseo);
  if (distancia > acumulado.at(-1)) return null;
  const i = acumulado.findIndex((d) => d >= distancia);
  if (i <= 0) return paseo.puntos[0].t;
  const fraccion = (distancia - acumulado[i - 1]) / (acumulado[i] - acumulado[i - 1] || 1);
  return paseo.puntos[i - 1].t + fraccion * (paseo.puntos[i].t - paseo.puntos[i - 1].t);
}

/** Dónde estaba el fantasma en este momento de su paseo */
function puntoDelFantasma(t) {
  const { puntos } = estado.fantasma;
  const i = puntos.findIndex((punto) => punto.t >= t);
  if (i === -1) return puntos.at(-1);
  if (i === 0) return puntos[0];
  const a = puntos[i - 1];
  const b = puntos[i];
  const fraccion = (t - a.t) / (b.t - a.t || 1);
  return { lat: a.lat + (b.lat - a.lat) * fraccion, lon: a.lon + (b.lon - a.lon) * fraccion };
}

/** 42000 → '42 s'; 65000 → '1 min 05 s' */
function cuantoTiempo(ms) {
  const segundos = Math.round(Math.abs(ms) / 1000);
  return segundos < 60 ? `${segundos} s` : `${Math.floor(segundos / 60)} min ${String(segundos % 60).padStart(2, '0')} s`;
}

function elegirFantasma(id) {
  estado.fantasma = estado.paseos.find((paseo) => paseo.id === id) ?? null;
  if (estado.fantasma) localStorage.setItem('bitacora-fantasma', estado.fantasma.id);
  leyendaFantasma.textContent = estado.fantasma ? `${estado.fantasma.nombre} · ${dia(estado.fantasma.inicio)}` : 'Sin fantasma';
  pintarCifras();
  pintarMapa();
}

function pintarAviso(distancia, t) {
  const fantasma = estado.fantasma;
  let titulo, detalle, situacion = 'neutro';
  if (!fantasma) {
    [titulo, detalle] = ['Sin fantasma', 'Elige un paseo en Paseos para competir contra él.'];
  } else if (!estado.grabando || distancia < 20) {
    titulo = `Contra: ${fantasma.nombre}`;
    detalle = `${kilometros.format(fantasma.distancia / 1000)} en ${reloj(fantasma.duracion)} · ${ritmo((fantasma.duracion / fantasma.distancia) * 1000)}\u00a0min/km`;
  } else {
    const suyo = tiempoEn(fantasma, distancia);
    if (suyo === null) {
      [titulo, detalle, situacion] = ['El fantasma ya terminó', 'Ya caminaste más que su paseo entero.', 'adelante'];
    } else {
      const diferencia = suyo - t; // positiva: llegaste antes que él
      situacion = diferencia >= 0 ? 'adelante' : 'atras';
      titulo = `Vas ${cuantoTiempo(diferencia)} ${diferencia >= 0 ? 'adelante' : 'atrás'}`;
      detalle = `de tu paseo del ${dia(fantasma.inicio)}`;
    }
  }
  avisoTitulo.textContent = titulo;
  avisoDetalle.textContent = detalle;
  avisoFantasma.dataset.estado = situacion;
}

listaPaseos.addEventListener('change', (evento) => elegirFantasma(evento.target.value));
// FIN PASO 9


// PASO 10: el resultado, kilómetro por kilómetro
// parciales() calcula cuánto tardó un paseo en cada km, con tiempoEn() del
// paso anterior: el km 2 es el tiempo hasta los 2000 m menos el tiempo hasta
// los 1000 m. Al terminar, la tabla pone tus km al lado de los del fantasma,
// y el más rápido de cada fila se pinta de amarillo.

function parciales(paseo) {
  const lista = [];
  let anterior = 0;
  for (let km = 1; km * 1000 <= paseo.distancia; km++) {
    const t = tiempoEn(paseo, km * 1000);
    lista.push({ km: String(km), ms: t - anterior });
    anterior = t;
  }
  const resto = paseo.distancia - lista.length * 1000;
  if (resto > 50) lista.push({ km: enKm(paseo.distancia), ms: paseo.puntos.at(-1).t - anterior }); // hasta el último punto
  return lista;
}

/** ¿Quién ganó? Se comparan los tiempos en la distancia del paseo más corto */
function comparar(paseo, fantasma) {
  const distancia = Math.min(paseo.distancia, fantasma.distancia);
  return tiempoEn(fantasma, distancia) - tiempoEn(paseo, distancia); // positiva: ganaste
}

function mostrarResultado(paseo) {
  estado.ultimo = paseo;
  pintarResultado();
  mostrarVista('resultado');
  resultadoTitulo.focus();
}

function pintarResultado() {
  const paseo = estado.ultimo;
  const fantasma = estado.fantasma === paseo ? null : estado.fantasma;
  if (fantasma) {
    const diferencia = comparar(paseo, fantasma);
    resultadoTitulo.textContent = diferencia >= 0 ? '¡Le ganaste!' : 'Te ganó el fantasma';
    resultadoSub.textContent = `A ${fantasma.nombre}, por ${cuantoTiempo(diferencia)}.`;
  } else {
    resultadoTitulo.textContent = 'Paseo guardado';
    resultadoSub.textContent = 'Elige un fantasma en Paseos para competir la próxima vez.';
  }
  resumen.textContent = `${diaLargo(paseo.inicio)} · ${kilometros.format(paseo.distancia / 1000)} en ${reloj(paseo.duracion)} · ${kmPorHora.format(paseo.distancia / paseo.duracion * 3600)}`;
  const mios = parciales(paseo);
  const suyos = fantasma ? parciales(fantasma) : [];
  columnaFantasma.textContent = fantasma ? dia(fantasma.inicio) : 'Fantasma';
  parcialesCuerpo.replaceChildren(...mios.map(({ km, ms }, i) => {
    const suyo = suyos[i];
    const gane = suyo && ms <= suyo.ms;
    return crear('tr', {},
      crear('td', { textContent: km }),
      crear('td', { textContent: ritmo(ms), className: gane ? 'mejor' : '' }),
      crear('td', { textContent: suyo ? ritmo(suyo.ms) : '–', className: suyo && !gane ? 'mejor' : '' }));
  }));
  parcialesTabla.hidden = false;
  exportarBoton.disabled = false;
  dibujar(mapaResultado, paseo.puntos, fantasma?.puntos ?? []);
}
// FIN PASO 10


// PASO 11: exportar a GPX, con un template tag
// GPX es el formato de recorridos que entienden casi todas las apps: un XML
// con un <trkpt> por punto. Al armar XML con texto, lo que viene de afuera
// (el nombre del paseo) hay que escaparlo: un & o un < lo romperían. La
// etiqueta xml`` escapa cada valor que va en ${}, salvo lo que ya es xml``.

class Xml {
  constructor(texto) { this.texto = texto; }
  toString() { return this.texto; }
}

const ENTIDADES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' };
function escaparXml(valor) {
  if (valor instanceof Xml) return valor.texto;
  if (Array.isArray(valor)) return valor.map(escaparXml).join('');
  return String(valor).replace(/[&<>"']/g, (caracter) => ENTIDADES[caracter]);
}

function xml(partes, ...valores) {
  return new Xml(partes.reduce((texto, parte, i) => texto + escaparXml(valores[i - 1]) + parte));
}

/** Un instante en el formato de GPX: '2026-12-01T22:03:00Z' */
const instante = (ms) => (T ? T.Instant.fromEpochMilliseconds(Math.round(ms)).toString() : new Date(ms).toISOString());

function aGpx(paseo) {
  const puntos = paseo.puntos.map((p) =>
    xml`      <trkpt lat="${p.lat.toFixed(6)}" lon="${p.lon.toFixed(6)}"><time>${instante(paseo.inicio + p.t)}</time></trkpt>
`);
  return String(xml`<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="Bitácora de paseos" xmlns="http://www.topografix.com/GPX/1/1">
  <metadata><name>${paseo.nombre}</name><time>${instante(paseo.inicio)}</time></metadata>
  <trk>
    <name>${paseo.nombre}</name>
    <trkseg>
${puntos}    </trkseg>
  </trk>
</gpx>
`);
}

/** 'Paseo del martes 1 de diciembre' → 'paseo-del-martes-1-de-diciembre' */
const nombreDeArchivo = (texto) => texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

function descargar(paseo) {
  const archivo = new Blob([aGpx(paseo)], { type: 'application/gpx+xml' });
  const enlace = crear('a', { href: URL.createObjectURL(archivo), download: `${nombreDeArchivo(paseo.nombre)}.gpx` });
  enlace.click();
  setTimeout(() => URL.revokeObjectURL(enlace.href), 1000);
}

exportarBoton.addEventListener('click', () => estado.ultimo && descargar(estado.ultimo));
// FIN PASO 11


// PASO 12: que funcione sin conexión y se instale
// sw.js (ya viene hecho) es un Service Worker: guarda los archivos de la app
// en una caché y los entrega aunque no haya internet. Aquí se registra. Solo
// funciona servido por http (con Live Server, por ejemplo), no con file://.
// Con el manifest, el navegador ofrece instalar la app; en Chrome y Edge,
// beforeinstallprompt deja mostrar un botón propio para eso.

async function registrarServicio() {
  if (!('serviceWorker' in navigator) || !location.protocol.startsWith('http')) return null;
  try {
    return await navigator.serviceWorker.register('sw.js');
  } catch (error) {
    console.warn('No se pudo registrar el Service Worker:', error);
    return null;
  }
}

let pedidoDeInstalar = null;
window.addEventListener('beforeinstallprompt', (evento) => {
  evento.preventDefault(); // en lugar de la barra del navegador, nuestro botón
  pedidoDeInstalar = evento;
  instalarBoton.hidden = false;
});

instalarBoton.addEventListener('click', async () => {
  instalarBoton.hidden = true;
  await pedidoDeInstalar?.prompt();
  pedidoDeInstalar = null;
});
// FIN PASO 12


// ARRANQUE (desde el PASO 1): las pantallas y, desde el paso 8, los paseos guardados
arrancar();
