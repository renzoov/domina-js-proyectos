// ─────────────────────────────────────────────────────────────
// Tarjetas de idiomas con voz: Karaoke
// Proyecto 14 de domina-js: https://domina-js.pages.dev/proyectos
//
// El código va en el orden en que se construye en la guía.
// Cada parte empieza con «PASO n» y termina con «FIN PASO n».
// Una línea que termina en «// PASO n» se agrega más tarde, en ese paso,
// dentro de código que ya estaba escrito.
// ─────────────────────────────────────────────────────────────

'use strict';


// PASO 1: el mazo de ejemplo, el estado y los elementos
// Cada tarjeta tiene la palabra en el idioma que aprendes, su traducción, cómo
// se pronuncia y una foto. Las cinco cajas son las de Leitner: las tarjetas que
// sabes suben de caja y vuelven cada vez más espaciadas.

const DIAS_POR_CAJA = { 1: 1, 2: 2, 3: 4, 4: 7, 5: 14 };

const MAZO_DE_EJEMPLO = {
  id: 'ingles-de-viaje',
  nombre: 'Inglés de viaje',
  idioma: 'en-US',
  tarjetas: [
    ['the beach', 'la playa', '/ðə biːtʃ/', 'playa'],
    ['the market', 'el mercado', '/ðə ˈmɑːrkɪt/', 'mercado'],
    ['the mountain', 'la montaña', '/ðə ˈmaʊntən/', 'montana'],
    ['the square', 'la plaza', '/ðə skwɛr/', 'plaza'],
    ['the taxi', 'el taxi', '/ðə ˈtæksi/', 'taxi'],
    ['the cathedral', 'la catedral', '/ðə kəˈθiːdrəl/', 'catedral'],
    ['the desert', 'el desierto', '/ðə ˈdɛzərt/', 'desierto'],
    ['the moon', 'la luna', '/ðə muːn/', 'luna'],
    ['the cake', 'el pastel', '/ðə keɪk/', 'pastel'],
    ['the fireworks', 'los fuegos artificiales', '/ðə ˈfaɪərwɜːrks/', 'fuegos'],
  ].map(([palabra, traduccion, ipa, foto]) => ({ palabra, traduccion, ipa, foto: `fotos/${foto}.jpg` })),
};

/** Los artículos del principio: «the beach» se busca y se ordena como «beach» */
const ARTICULO = /^(?:(?:the|an?|el|la|los|las|le|les|une?|des|il|lo|gli|der|die|das|os?|as)\s+|l['’])/iu;
const sinArticulo = (palabra) => palabra.replace(ARTICULO, '');

const estado = {
  mazos: new Map(), // id → Mazo
  mazo: null,       // el mazo que estás repasando
  sesion: null,     // el generador de la sesión (paso 5)
  actual: null,     // la tarjeta en pantalla
  puntos: 0,
  ocupado: false,   // mientras suena, escucha o pasa a la siguiente
  pausa: 1200,      // cuánto queda la respuesta en pantalla antes de pasar
  adelanto: 0,      // días que «adelantaste» para probar (paso 10)
};

const reglasPlural = new Intl.PluralRules('es');
const cuantas = (n) => `${n} ${reglasPlural.select(n) === 'one' ? 'tarjeta' : 'tarjetas'}`;
const esperar = (ms) => new Promise((listo) => setTimeout(listo, ms));

const $ = (selector) => document.querySelector(selector);
const fondo = $('#fondo');
const puntaje = $('.puntaje');
const puntosTexto = $('#puntos');
const progreso = $('#progreso');
const selectorMazo = $('#mazo');
const cajas = $('#cajas');
const verListaBoton = $('#ver-lista');
const abrirImportarBoton = $('#abrir-importar');
const tarjetaSeccion = $('#tarjeta');
const traduccion = $('#traduccion');
const letra = $('#letra');
const fantasma = $('#fantasma');
const relleno = $('#relleno');
const ipaTexto = $('#ipa');
const oidoTexto = $('#oido');
const escucharBoton = $('#escuchar');
const cantarBoton = $('#cantar');
const manualTexto = $('#manual-texto');
const sabiaBoton = $('#sabia');
const noSabiaBoton = $('#no-sabia');
const finSeccion = $('#fin');
const finTitulo = $('#fin-titulo');
const resumen = $('#resumen');
const proximaTexto = $('#proxima');
const repasarTodoBoton = $('#repasar-todo');
const adelantarBoton = $('#adelantar');
const dialogoLista = $('#lista');
const listaCuerpo = $('#lista-cuerpo');
const reiniciarBoton = $('#reiniciar');
const dialogoImportar = $('#importar');
const formImportar = $('#form-importar');
const archivoEntrada = $('#archivo');
const nombreMazo = $('#nombre-mazo');
const idiomaSelector = $('#idioma');
const errorImportar = $('#error-importar');
const aviso = $('#aviso');

/** Crea un elemento HTML con sus propiedades y sus hijos */
function crear(etiqueta, propiedades = {}, ...hijos) {
  const elemento = Object.assign(document.createElement(etiqueta), propiedades);
  elemento.append(...hijos);
  return elemento;
}

/** Vuelve a lanzar una animación de CSS: se quita la clase, se fuerza un dibujo y se pone otra vez */
function latir(elemento, clase) {
  elemento.classList.remove(clase);
  void elemento.offsetWidth;
  elemento.classList.add(clase);
}

/** Un aviso abajo, que se va solo a los 4 segundos (y lo lee un lector de pantalla) */
let avisoTimer = 0;
function avisar(texto) {
  aviso.textContent = texto;
  aviso.hidden = false;
  clearTimeout(avisoTimer);
  avisoTimer = setTimeout(() => (aviso.hidden = true), 4000);
}
// FIN PASO 1


// PASO 2: las fechas, con Temporal y con Date como plan B
// Una repetición cae en un día del calendario, sin hora: eso es un
// Temporal.PlainDate. Las fechas se guardan como texto ISO ('2026-12-01'), que
// además se ordena bien al compararlo. Si el navegador todavía no trae
// Temporal, cada función hace lo mismo con Date, en UTC.

const T = globalThis.Temporal; // undefined si el navegador no lo tiene
const comoDate = (iso) => new Date(`${iso}T00:00Z`); // la medianoche de ese día, en UTC

function hoyISO() {
  let hoy;
  if (T) hoy = T.Now.plainDateISO().toString();
  else {
    const ahora = new Date(); // la fecha local de tu computadora
    hoy = `${ahora.getFullYear()}-${String(ahora.getMonth() + 1).padStart(2, '0')}-${String(ahora.getDate()).padStart(2, '0')}`;
  }
  hoy = sumarDias(hoy, estado.adelanto); // PASO 10
  return hoy;
}

function sumarDias(iso, dias) {
  if (T) return T.PlainDate.from(iso).add({ days: dias }).toString();
  const fecha = comoDate(iso);
  fecha.setUTCDate(fecha.getUTCDate() + dias); // Date pasa solo al mes siguiente si hace falta
  return fecha.toISOString().slice(0, 10);
}

function diasEntre(desde, hasta) {
  if (T) return T.PlainDate.from(desde).until(hasta).days;
  return Math.round((comoDate(hasta) - comoDate(desde)) / 86_400_000);
}

const formatoDia = new Intl.DateTimeFormat('es', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
/** '2026-12-02' → 'miércoles, 2 de diciembre' */
const nombreDelDia = (iso) => formatoDia.format(comoDate(iso));
/** 1 → 'mañana', 2 → 'pasado mañana', 7 → 'dentro de 7 días' */
const formatoRelativo = new Intl.RelativeTimeFormat('es', { numeric: 'auto' });
const enDias = (dias) => formatoRelativo.format(dias, 'day');
// FIN PASO 2


// PASO 3: el Mazo, un objeto iterable
// Un mazo guarda sus tarjetas en un campo privado. Para recorrerlas desde
// afuera no hace falta exponer el array: el mazo es iterable, porque tiene un
// método [Symbol.iterator] que es un generador. Así funcionan for…of, el
// spread [...mazo] y Array.from(mazo). pendientes() es otro generador: da las
// tarjetas que tocan hoy, de a una y recién cuando se las piden.

class Mazo {
  #tarjetas;

  constructor({ id, nombre, idioma, tarjetas }) {
    this.id = id;
    this.nombre = nombre;
    this.idioma = idioma;
    // una tarjeta nueva empieza en la caja 1 y toca repasarla ya (proxima: null)
    this.#tarjetas = tarjetas.map((tarjeta) => ({ caja: 1, proxima: null, ...tarjeta }));
  }

  /** Lo que muestra la consola y String(mazo): '[object Mazo]' */
  get [Symbol.toStringTag]() {
    return 'Mazo';
  }

  get tamano() {
    return this.#tarjetas.length;
  }

  *[Symbol.iterator]() {
    yield* this.#tarjetas;
  }

  /** Las que tocan hoy (o antes), primero las de la caja 1 */
  *pendientes(hoy) {
    for (let caja = 1; caja <= 5; caja++) {
      for (const tarjeta of this) {
        if (tarjeta.caja === caja && (tarjeta.proxima === null || tarjeta.proxima <= hoy)) yield tarjeta;
      }
    }
  }

  /** Cuántas tarjetas hay en cada caja: [6, 5, 4, 5, 4] */
  porCaja() {
    const cuenta = [0, 0, 0, 0, 0];
    for (const { caja } of this) cuenta[caja - 1]++;
    return cuenta;
  }

  /** Un objeto simple con todo, para guardarlo: los campos privados no se copian solos */
  toJSON() {
    return { id: this.id, nombre: this.nombre, idioma: this.idioma, tarjetas: [...this] };
  }
}
// FIN PASO 3


// PASO 4: guardar los mazos en IndexedDB
// Cada mazo se guarda entero, con sus tarjetas y en qué caja está cada una.
// La primera vez que se abre la base, se siembra el mazo de ejemplo. Los
// pedidos de IndexedDB avisan con eventos: se envuelven en promesas para usar await.

let base = null; // la conexión con la base de datos

function abrirBase() {
  return new Promise((resolver, rechazar) => {
    const pedido = indexedDB.open('karaoke-de-idiomas', 1);
    // Solo corre la primera vez (o al subir la versión): crea el almacén y siembra el ejemplo
    pedido.onupgradeneeded = () => {
      const almacen = pedido.result.createObjectStore('mazos', { keyPath: 'id' });
      almacen.add(new Mazo(MAZO_DE_EJEMPLO).toJSON());
    };
    pedido.onsuccess = () => resolver(pedido.result);
    pedido.onerror = () => rechazar(pedido.error);
  });
}

/** Abre una transacción, hace un pedido al almacén y espera a que todo se guarde */
function operar(modo, pedir) {
  return new Promise((resolver, rechazar) => {
    const transaccion = base.transaction('mazos', modo);
    const pedido = pedir(transaccion.objectStore('mazos'));
    transaccion.oncomplete = () => resolver(pedido.result);
    transaccion.onerror = () => rechazar(transaccion.error);
  });
}

const leerMazos = () => operar('readonly', (almacen) => almacen.getAll());

async function guardarMazo(mazo) {
  // put crea o reemplaza. Se guarda mazo.toJSON(): IndexedDB copia los objetos
  // con structuredClone, que no conoce la clase Mazo ni su campo privado
  if (base) await operar('readwrite', (almacen) => almacen.put(mazo.toJSON()));
}
// FIN PASO 4


// PASO 5: la sesión, con un generador
// Una sesión de repaso es un generador: da una tarjeta con yield y se queda en
// pausa hasta que le contestan con next(true) (la sabías) o next(false). La que
// fallas vuelve a la caja 1 y al final de la cola; cuando la cola se vacía, el
// generador termina y devuelve el resumen con return.

function* repaso(fuente) {
  const cola = [...fuente]; // fuente puede ser cualquier iterable: el mazo entero o pendientes()
  const total = cola.length;
  const falladas = new Set();
  while (cola.length) {
    const tarjeta = cola.shift();
    const sabia = yield { tarjeta, numero: total - cola.length, total };
    if (sabia) {
      // si la fallaste en esta sesión, no sube: se queda en la caja 1 hasta mañana
      mover(tarjeta, falladas.has(tarjeta) ? 1 : tarjeta.caja + 1);
    } else {
      falladas.add(tarjeta);
      tarjeta.caja = 1;
      cola.push(tarjeta);
    }
  }
  return { total, acertadas: total - falladas.size };
}

/** Pone la tarjeta en su caja nueva y calcula cuándo vuelve */
function mover(tarjeta, caja) {
  tarjeta.caja = Math.min(caja, 5);
  tarjeta.proxima = sumarDias(hoyISO(), DIAS_POR_CAJA[tarjeta.caja]);
}

/** Empieza una sesión: con las tarjetas de hoy, o con todas */
function empezar(todas = false) {
  estado.sesion = repaso(todas ? estado.mazo : estado.mazo.pendientes(hoyISO()));
  siguiente();
}

/** Contesta la tarjeta actual (el primer next no lleva respuesta) y muestra la siguiente */
function siguiente(sabia) {
  const { value, done } = estado.sesion.next(sabia);
  if (done) {
    estado.actual = null;
    terminar(value); // PASO 10
    return;
  }
  estado.actual = value.tarjeta;
  mostrar(value); // PASO 6
}

function elegirMazo(id) {
  estado.mazo = estado.mazos.get(id) ?? estado.mazos.values().next().value;
  localStorage.setItem('karaoke-mazo', estado.mazo.id);
  selectorMazo.value = estado.mazo.id; // PASO 6
  empezar();
}

async function arrancar() {
  estado.adelanto = Number(localStorage.getItem('karaoke-adelanto')) || 0; // PASO 10
  let guardados;
  try {
    base = await abrirBase();
    guardados = await leerMazos();
  } catch (error) {
    // Por ejemplo, en una ventana privada de algunos navegadores
    console.warn('No se pudo abrir IndexedDB:', error);
    guardados = [MAZO_DE_EJEMPLO];
    avisar('No se pudo abrir la base de datos: tu avance no se guardará.');
  }
  for (const datos of guardados) estado.mazos.set(datos.id, new Mazo(datos));
  pintarSelector(); // PASO 6
  elegirMazo(localStorage.getItem('karaoke-mazo'));
}
// FIN PASO 5


// PASO 6: la tarjeta en pantalla
// La foto va de fondo, como el video de un karaoke. La palabra empieza borrosa:
// primero intentas decirla de memoria. Encima de la palabra apagada hay una
// copia con el degradado, recortada hasta --avance (de 0 a 1): cuando avanza,
// la palabra se pinta de izquierda a derecha.

/** El tono de color de una palabra, para el fondo de las tarjetas sin foto */
const tonoDe = (texto) => [...texto].reduce((suma, letra) => suma + letra.codePointAt(0), 0) % 360;

function mostrar({ tarjeta, numero, total }) {
  fondo.style.setProperty('--foto', tarjeta.foto ? `url("${tarjeta.foto}")` : 'none');
  fondo.style.setProperty('--tono', tonoDe(tarjeta.palabra));
  fondo.classList.toggle('sin-foto', !tarjeta.foto);
  latir(fondo, 'entra');

  traduccion.textContent = tarjeta.traduccion;
  fantasma.textContent = tarjeta.palabra;
  relleno.textContent = tarjeta.palabra;
  ipaTexto.textContent = tarjeta.ipa ?? '';
  letra.style.setProperty('--largo', Math.max(tarjeta.palabra.length, 6));
  letra.dataset.estado = 'oculta';
  fantasma.setAttribute('aria-hidden', 'true'); // si no, el lector de pantalla te dice la respuesta
  letra.classList.remove('acierto');
  ponerAvance(0);
  oidoTexto.textContent = '';
  oidoTexto.className = 'oido';

  progreso.textContent = `Tarjeta ${numero} de ${total} · caja ${tarjeta.caja}`;
  if (estado.adelanto) progreso.append(` · +${estado.adelanto} ${estado.adelanto === 1 ? 'día' : 'días'}`); // PASO 10
  tarjetaSeccion.hidden = false; // PASO 10
  finSeccion.hidden = true; // PASO 10
  pintarCajas();
}

function revelar() {
  letra.dataset.estado = 'revelada';
  fantasma.removeAttribute('aria-hidden');
}

/** Cuánto de la palabra está pintado: de 0 a 1 */
const ponerAvance = (avance) => letra.style.setProperty('--avance', avance);

function pintarCajas() {
  const cuenta = estado.mazo.porCaja();
  [...cajas.children].forEach((caja, i) => {
    caja.querySelector('b').textContent = cuenta[i];
    caja.classList.toggle('actual', estado.actual?.caja === i + 1);
  });
}

function pintarSelector() {
  selectorMazo.replaceChildren(...[...estado.mazos.values()].map((mazo) =>
    crear('option', { value: mazo.id, textContent: `${mazo.nombre} · ${cuantas(mazo.tamano)}` })));
}

selectorMazo.addEventListener('change', () => elegirMazo(selectorMazo.value));
// FIN PASO 6


// PASO 7: «La sabía» y «No la sabía»
// Contestar revela la palabra, la deja un momento en pantalla y le pasa la
// respuesta al generador. Después se guarda el mazo: la tarjeta cambió de caja.
// Mientras tanto, los botones quedan desactivados (estado.ocupado).

function ocupar(ocupado) {
  estado.ocupado = ocupado;
  for (const boton of [escucharBoton, cantarBoton, sabiaBoton, noSabiaBoton]) boton.disabled = ocupado;
}

function decir(texto, bien) {
  oidoTexto.textContent = texto;
  oidoTexto.className = `oido ${bien ? 'bien' : 'mal'}`;
}

function sumarPuntos(puntos) {
  estado.puntos += puntos;
  puntosTexto.textContent = estado.puntos;
  latir(puntaje, 'sube');
}

async function responder(sabia, puntos = 50, mensaje = sabia ? '¡Esa es!' : `Era «${estado.actual?.palabra}». Vuelve al final de la ronda.`) {
  const tarjeta = estado.actual;
  if (!tarjeta || estado.ocupado) return;
  ocupar(true);
  revelar();
  ponerAvance(1);
  if (sabia) {
    sumarPuntos(puntos);
    letra.classList.add('acierto');
  }
  decir(mensaje, sabia);
  await hablar(tarjeta.palabra); // PASO 8
  await esperar(estado.pausa);
  siguiente(sabia);
  latir(cajas.children[tarjeta.caja - 1], 'recibe');
  ocupar(false);
  await guardarMazo(estado.mazo);
}

sabiaBoton.addEventListener('click', () => responder(true));
noSabiaBoton.addEventListener('click', () => responder(false));
// FIN PASO 7


// PASO 8: escuchar la palabra, como en un karaoke
// speechSynthesis lee en voz alta un SpeechSynthesisUtterance, con la voz del
// idioma del mazo. Mientras suena, la palabra se pinta: --avance sube con el
// tiempo, y si la voz avisa por qué letra va (el evento boundary), salta ahí.

const sintesis = window.speechSynthesis; // undefined si el navegador no habla
let voces = [];
const cargarVoces = () => (voces = sintesis.getVoices());

/** La voz para un idioma: primero una del mismo país (en-US), si no, cualquiera del idioma (en-GB) */
function vozPara(idioma) {
  const lengua = idioma.split('-')[0];
  return voces.find((voz) => voz.lang.replace('_', '-') === idioma)
    ?? voces.find((voz) => voz.lang.startsWith(lengua))
    ?? null;
}

function hablar(texto) {
  if (!sintesis) return Promise.resolve(false);
  return new Promise((listo) => {
    sintesis.cancel(); // si estaba diciendo otra cosa, se calla
    const dicho = new SpeechSynthesisUtterance(texto);
    dicho.lang = estado.mazo.idioma;
    dicho.voice = vozPara(dicho.lang);
    dicho.rate = 0.85;

    const estimado = 400 + texto.length * 90; // cuánto calculamos que dura, en ms
    let inicio = performance.now();
    let avance = 0;
    let cuadro = 0;
    let terminado = false;
    const animar = () => {
      avance = Math.max(avance, Math.min((performance.now() - inicio) / estimado, 0.95));
      ponerAvance(avance);
      cuadro = requestAnimationFrame(animar);
    };
    const terminar = (bien) => {
      if (terminado) return;
      terminado = true;
      cancelAnimationFrame(cuadro);
      clearTimeout(tope);
      ponerAvance(1);
      listo(bien);
    };

    dicho.onstart = () => {
      inicio = performance.now();
      cuadro = requestAnimationFrame(animar);
    };
    // charIndex es dónde empieza la palabra que está diciendo, y charLength cuánto mide
    dicho.onboundary = (evento) => (avance = Math.max(avance, (evento.charIndex + (evento.charLength || 1)) / texto.length));
    dicho.onend = () => terminar(true);
    dicho.onerror = () => terminar(false);
    // Algunos navegadores no tienen voces, o nunca avisan que terminaron: un tope
    const tope = setTimeout(() => terminar(false), estimado + 3000);

    ponerAvance(0);
    sintesis.speak(dicho);
  });
}

escucharBoton.addEventListener('click', async () => {
  if (!estado.actual || estado.ocupado) return;
  ocupar(true);
  revelar();
  await hablar(estado.actual.palabra);
  ocupar(false);
});

if (sintesis) {
  cargarVoces();
  // las voces llegan un rato después de abrir la página
  sintesis.addEventListener('voiceschanged', cargarVoces);
} else {
  escucharBoton.hidden = true; // hidden, y no disabled: ocupar() no lo vuelve a activar
}
// FIN PASO 8


// PASO 9: «Cantarla»: el navegador te escucha
// SpeechRecognition convierte lo que dices en texto, con varias alternativas.
// Solo lo traen Chrome, Edge y Safari (Chrome con el prefijo webkit), y necesita
// internet. El plan B: si no está o falla, los botones «La sabía» y «No la sabía»
// pasan al frente. Para comparar lo que oyó con la palabra, Intl.Collator con
// sensitivity: 'base' ignora mayúsculas y tildes: 'Été' y 'ete' son iguales.

const Reconocimiento = window.SpeechRecognition ?? window.webkitSpeechRecognition;

/** Escucha una frase. La promesa da las alternativas que oyó, o falla con el código del error */
function escucharVoz(idioma) {
  return new Promise((resolver, rechazar) => {
    const oido = new Reconocimiento();
    oido.lang = idioma;
    oido.maxAlternatives = 5;
    let oidas = [];
    oido.onresult = (evento) => {
      oidas = Array.from(evento.results[0], (alternativa) => ({ texto: alternativa.transcript, confianza: alternativa.confidence }));
    };
    oido.onerror = (evento) => rechazar(evento.error); // 'not-allowed', 'network', 'no-speech'…
    oido.onend = () => resolver(oidas); // si ya falló, esto no cambia nada
    oido.start();
  });
}

/** Las palabras de un texto, en minúsculas: "L'école!" → ['l', 'école'] */
const palabrasDe = (texto) => texto.toLocaleLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];

const comparadores = new Map(); // un Intl.Collator por idioma: crearlo cuesta, usarlo no
function comparadorPara(idioma) {
  if (!comparadores.has(idioma)) comparadores.set(idioma, new Intl.Collator(idioma, { sensitivity: 'base' }));
  return comparadores.get(idioma);
}

/** ¿En lo que oyó están las palabras de la tarjeta, seguidas? El artículo no hace falta */
function coincide(oido, palabra, idioma) {
  const { compare } = comparadorPara(idioma);
  const buscadas = palabrasDe(sinArticulo(palabra));
  const dichas = palabrasDe(oido);
  return buscadas.length > 0 && dichas.some((_, inicio) =>
    buscadas.every((buscada, j) => dichas[inicio + j] !== undefined && compare(dichas[inicio + j], buscada) === 0));
}

/** Los puntos de un acierto: la confianza del reconocimiento, como en un karaoke */
const puntosDe = (confianza) => Math.max(60, Math.round((confianza || 0.8) * 100));

/** El plan B: sin micrófono, los botones de «la sabía» pasan al frente */
function sinMicro(motivo) {
  document.body.classList.add('sin-micro');
  cantarBoton.hidden = true;
  manualTexto.textContent = motivo;
}

const ERRORES_DEL_MICRO = {
  'not-allowed': 'No nos diste permiso para usar el micrófono. Dinos tú si la sabías:',
  'service-not-allowed': 'Tu navegador no permite reconocer la voz. Dinos tú si la sabías:',
  'audio-capture': 'No encontramos un micrófono. Dinos tú si la sabías:',
  network: 'El reconocimiento de voz no responde: necesita internet, y algunos navegadores lo traen apagado. Dinos tú si la sabías:',
  'language-not-supported': 'El reconocimiento no conoce este idioma. Dinos tú si la sabías:',
};

cantarBoton.addEventListener('click', async () => {
  const tarjeta = estado.actual;
  if (!tarjeta || estado.ocupado) return;
  ocupar(true);
  document.body.classList.add('escuchando');
  decir('Te escucho…', true);
  let acierto = null;
  try {
    const oidas = await escucharVoz(estado.mazo.idioma);
    acierto = oidas.find((oida) => coincide(oida.texto, tarjeta.palabra, estado.mazo.idioma));
    if (oidas.length && !acierto) decir(`Escuché «${oidas[0].texto}». Prueba otra vez, o escúchala primero.`, false);
    else if (!acierto) decir('No escuché nada. Acércate al micrófono y prueba otra vez.', false);
  } catch (error) {
    if (ERRORES_DEL_MICRO[error]) {
      sinMicro(ERRORES_DEL_MICRO[error]);
      decir('', true);
    } else {
      decir('No te escuché bien. Prueba otra vez.', false); // 'no-speech', 'aborted'
    }
  }
  document.body.classList.remove('escuchando');
  ocupar(false);
  if (acierto) responder(true, puntosDe(acierto.confianza), `Te escuché: «${acierto.texto}» · ${puntosDe(acierto.confianza)} %`);
});

if (!Reconocimiento) sinMicro('Tu navegador no reconoce la voz. Dinos tú si la sabías:');
// Brave trae SpeechRecognition, pero apagado: usa los servidores de Google, y Brave no los llama
navigator.brave?.isBrave().then((esBrave) => {
  if (esBrave) sinMicro('Brave no reconoce la voz: para cantarla, usa Chrome o Edge. Aquí, dinos tú si la sabías:');
});
// FIN PASO 9


// PASO 10: el final de la sesión
// Cuando el generador termina, devuelve el resumen. La pantalla del final dice
// cuántas acertaste y cuándo vuelve la próxima tarjeta. Como el generador de
// las tarjetas es un iterador, tiene los métodos de los iteradores (ES2025):
// map, filter y reduce, sin pasar por un array. «Adelantar un día» mueve el
// «hoy» de la aplicación, para ver la repetición espaciada sin esperar.

/** La fecha más cercana en que vuelve alguna tarjeta, y cuántas vuelven ese día */
function proximoRepaso(mazo) {
  const fecha = mazo[Symbol.iterator]()
    .map((tarjeta) => tarjeta.proxima)
    .filter(Boolean)
    .reduce((menor, proxima) => (proxima < menor ? proxima : menor), '9999-12-31');
  if (fecha === '9999-12-31') return null;
  const cuantasVuelven = mazo[Symbol.iterator]().filter((tarjeta) => tarjeta.proxima === fecha).toArray().length;
  return { fecha, cuantasVuelven };
}

function terminar({ total, acertadas }) {
  tarjetaSeccion.hidden = true;
  finSeccion.hidden = false;
  progreso.textContent = `${estado.mazo.nombre}: nada más por hoy`;
  resumen.textContent = total
    ? `Acertaste ${acertadas} de ${total} a la primera · ${estado.puntos} puntos`
    : 'Hoy no te toca ninguna tarjeta de este mazo.';
  const proximo = proximoRepaso(estado.mazo);
  proximaTexto.textContent = proximo
    ? `${proximo.cuantasVuelven === 1 ? 'Vuelve 1 tarjeta' : `Vuelven ${proximo.cuantasVuelven} tarjetas`} ${enDias(diasEntre(hoyISO(), proximo.fecha))}: el ${nombreDelDia(proximo.fecha)}.`
    : '';
  pintarCajas();
  finTitulo.focus();
}

repasarTodoBoton.addEventListener('click', () => empezar(true));

adelantarBoton.addEventListener('click', () => {
  estado.adelanto++;
  localStorage.setItem('karaoke-adelanto', estado.adelanto);
  avisar(`Ahora, para la aplicación, es ${nombreDelDia(hoyISO())}.`);
  empezar();
});
// FIN PASO 10


// PASO 11: la lista de palabras, en orden alfabético
// sort() compara los textos por su código Unicode: 'Écouter' quedaría después
// de la z, y 'école' después de 'ecole'. Intl.Collator compara como un
// diccionario del idioma del mazo, y numeric: true pone 'lección 2' antes que 'lección 10'.

function pintarLista() {
  const { compare } = new Intl.Collator(estado.mazo.idioma, { numeric: true });
  const hoy = hoyISO();
  const ordenadas = Array.from(estado.mazo).sort((a, b) => compare(sinArticulo(a.palabra), sinArticulo(b.palabra)));
  listaCuerpo.replaceChildren(...ordenadas.map((tarjeta) => {
    const dias = tarjeta.proxima ? diasEntre(hoy, tarjeta.proxima) : 0;
    return crear('tr', {},
      crear('td', { textContent: tarjeta.palabra }),
      crear('td', { textContent: tarjeta.traduccion }),
      crear('td', { className: 'caja', textContent: tarjeta.caja }),
      crear('td', { textContent: dias <= 0 ? 'hoy' : enDias(dias) }));
  }));
}

verListaBoton.addEventListener('click', () => {
  pintarLista();
  dialogoLista.showModal();
});

reiniciarBoton.addEventListener('click', async () => {
  if (!confirm(`¿Empezar «${estado.mazo.nombre}» de cero? Todas sus tarjetas vuelven a la caja 1.`)) return;
  for (const tarjeta of estado.mazo) {
    tarjeta.caja = 1;
    tarjeta.proxima = null;
  }
  estado.adelanto = 0;
  localStorage.removeItem('karaoke-adelanto');
  await guardarMazo(estado.mazo);
  dialogoLista.close();
  empezar();
});
// FIN PASO 11


// PASO 12: importar un mazo desde un archivo CSV
// Un CSV es texto: una tarjeta por línea y los campos separados por comas
// (o por punto y coma, como lo guarda Excel en español). Un campo entre
// comillas puede tener comas adentro, y "" es una comilla. La expresión
// regular encuentra cada campo; se arma con new RegExp para usar el separador.

/** Los campos de una línea: 'la clé,"la llave, la clave"' → ['la clé', 'la llave, la clave'] */
function campos(linea, separador = ',') {
  const campo = new RegExp(`(?:^|${separador})(?:"((?:[^"]|"")*)"|([^${separador}]*))`, 'g');
  return Array.from(linea.matchAll(campo), (m) => (m[1] !== undefined ? m[1].replaceAll('""', '"') : m[2].trim()));
}

function leerCSV(texto) {
  const lineas = texto.replace(/^﻿/, '').split(/\r?\n/).filter((linea) => linea.trim());
  const separador = lineas[0]?.includes(';') && !lineas[0].includes(',') ? ';' : ',';
  const tarjetas = new Map(); // por palabra: si una se repite, queda la última
  let saltadas = 0;
  lineas.forEach((linea, i) => {
    const [palabra = '', traduccion = '', ipa = ''] = campos(linea, separador);
    if (i === 0 && /^(palabra|word)$/i.test(palabra)) return; // la línea de títulos
    if (!palabra || !traduccion) {
      saltadas++;
      return;
    }
    tarjetas.set(palabra.toLocaleLowerCase(), { palabra, traduccion, ipa, foto: null });
  });
  return { tarjetas: [...tarjetas.values()], saltadas };
}

abrirImportarBoton.addEventListener('click', () => {
  errorImportar.textContent = '';
  dialogoImportar.showModal();
});

// El nombre del archivo sirve de nombre del mazo: 'frances.csv' → 'Frances'
archivoEntrada.addEventListener('change', () => {
  const nombre = archivoEntrada.files[0]?.name.replace(/\.\w+$/, '') ?? '';
  if (!nombreMazo.value) nombreMazo.value = nombre.charAt(0).toLocaleUpperCase() + nombre.slice(1);
});

formImportar.addEventListener('submit', async (evento) => {
  if (evento.submitter?.value === 'cancelar') return; // method="dialog": se cierra solo
  evento.preventDefault();
  try {
    const { tarjetas, saltadas } = leerCSV(await archivoEntrada.files[0].text());
    if (!tarjetas.length) throw new Error('No encontramos ninguna línea con palabra y traducción.');
    const mazo = new Mazo({ id: `mazo-${Date.now()}`, nombre: nombreMazo.value.trim(), idioma: idiomaSelector.value, tarjetas });
    estado.mazos.set(mazo.id, mazo);
    await guardarMazo(mazo);
    pintarSelector();
    dialogoImportar.close();
    formImportar.reset();
    elegirMazo(mazo.id);
    avisar(`Importaste ${cuantas(mazo.tamano)}${saltadas ? `. Saltamos ${saltadas} ${saltadas === 1 ? 'línea incompleta' : 'líneas incompletas'}` : ''}.`);
  } catch (error) {
    errorImportar.textContent = error.message;
  }
});
// FIN PASO 12


// ARRANQUE (desde el PASO 5): los mazos guardados y la primera sesión
arrancar();
