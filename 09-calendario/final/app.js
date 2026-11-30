// ─────────────────────────────────────────────────────────────
// Calendario con eventos: Cartelera
// Proyecto 9 de domina-js: https://domina-js.pages.dev/proyectos
//
// El código va en el orden en que se construye en la guía.
// Cada parte empieza con «PASO n» y termina con «FIN PASO n».
// Una línea que termina en «// PASO n» se agrega más tarde, en ese paso,
// dentro de código que ya estaba escrito.
// ─────────────────────────────────────────────────────────────


// PASO 1: el estado, las categorías y los elementos
// Las fechas se guardan como texto 'AAAA-MM-DD' (por ejemplo '2026-12-24').
// Así se ordenan y se comparan con < y > sin convertir nada: '2026-12-09' < '2026-12-24'.

const IDIOMA = 'es-PE';
const CATEGORIAS = { personal: 'Personal', paseos: 'Paseos', estudio: 'Estudio', feriados: 'Feriados' };

const estado = {
  eventos: [],          // todos los eventos, tal como están en IndexedDB
  hoy: '',              // la fecha de hoy
  elegido: '',          // el día elegido: decide qué semana o qué mes se ve
  vista: 'semana',      // 'semana' o 'rueda'
  inicioSemana: 'auto', // 'auto' (según el idioma), '1' (lunes) o '7' (domingo)
  ocultas: new Set(),   // las categorías apagadas con las pulseras
  editando: null,       // el evento abierto en el formulario (null: uno nuevo)
  fotoNueva: undefined, // en el formulario: undefined (sin cambios), null (quitarla) o un archivo
  semanaPintada: '',    // para animar las columnas solo cuando cambia la semana
  giro: 0,              // el giro de la rueda, en grados
};

const $ = (selector) => document.querySelector(selector);
const mesTitulo = $('#mes-titulo');
const mini = $('#mini');
const selectSemana = $('#inicio-semana');
const pulseras = $('#pulseras');
const hoySeccion = $('#hoy');
const hoyTitulo = $('#hoy-titulo');
const hoyLista = $('#hoy-lista');
const lunaTitulo = $('#luna-titulo');
const lunaTexto = $('#luna-texto');
const fases = $('#fases');
const anterior = $('#anterior');
const siguiente = $('#siguiente');
const rango = $('#rango');
const rangoDetalle = $('#rango-detalle');
const botonesVista = document.querySelectorAll('[data-vista]');
const cartelTitulo = $('#cartel-titulo');
const cartelBajada = $('#cartel-bajada');
const cintas = $('#cintas');
const vistaSemana = $('#vista-semana');
const semana = $('#semana');
const viene = $('#viene');
const vistaRueda = $('#vista-rueda');
const rueda = $('#rueda');
const anillo = $('#anillo');
const disco = $('#disco');
const diaPanel = $('.dia-panel');
const diaTitulo = $('#dia-titulo');
const diaLista = $('#dia-lista');
const dialogo = $('#dialogo');
const formulario = $('#formulario');
const campos = formulario.elements;
const dialogoTitulo = $('#dialogo-titulo');
const notaVarios = $('#nota-varios');
const fotoVista = $('#foto-vista');
const fotoTexto = $('#foto-texto');
const fotoQuitar = $('#foto-quitar');
const botonEliminar = $('#eliminar');
const anuncio = $('#anuncio');
const plantillaDia = $('#plantilla-dia');
const plantillaCabeza = $('#plantilla-cabeza');
const plantillaActo = $('#plantilla-acto');

/** Crea un elemento con sus propiedades (y su dataset) y le agrega sus hijos */
function crear(etiqueta, { dataset, ...propiedades } = {}, ...hijos) {
  const elemento = document.createElement(etiqueta);
  Object.assign(elemento, propiedades);
  Object.assign(elemento.dataset, dataset);
  elemento.append(...hijos);
  return elemento;
}

const plural = (n, palabra) => `${n} ${palabra}${n === 1 ? '' : 's'}`;
const mayuscula = (texto) => texto.charAt(0).toUpperCase() + texto.slice(1);
const buscarEvento = (id) => estado.eventos.find((evento) => evento.id === id);

/** Avisa al lector de pantalla */
function anunciar(texto) {
  anuncio.textContent = texto;
}
// FIN PASO 1


// PASO 2: las fechas, con Temporal y con Date como plan B
// Temporal.PlainDate es una fecha de calendario, sin hora ni zona horaria:
// justo lo que es un día del calendario. Si el navegador todavía no trae
// Temporal, cada función hace lo mismo con Date, pero en UTC, para que la
// zona horaria no corra el día (con Date, «medianoche en Lima» es otro día en UTC).

const T = globalThis.Temporal; // undefined si el navegador no lo tiene

const aISO = (año, mes, dia) => `${año}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;
const comoDate = (iso) => new Date(`${iso}T00:00Z`); // la medianoche de ese día, en UTC
const primeroDelMes = (iso) => `${iso.slice(0, 8)}01`;
const numeroDeDia = (iso) => Number(iso.slice(8));

function hoyISO() {
  if (T) return T.Now.plainDateISO().toString();
  const ahora = new Date(); // la fecha local de tu computadora
  return aISO(ahora.getFullYear(), ahora.getMonth() + 1, ahora.getDate());
}

function sumarDias(iso, dias) {
  if (T) return T.PlainDate.from(iso).add({ days: dias }).toString();
  const fecha = comoDate(iso);
  fecha.setUTCDate(fecha.getUTCDate() + dias); // Date pasa solo al mes siguiente si hace falta
  return fecha.toISOString().slice(0, 10);
}

function sumarMeses(iso, meses) {
  // Temporal se queda en el último día si el mes nuevo es más corto: 31 de enero + 1 mes = 28 de febrero
  if (T) return T.PlainDate.from(iso).add({ months: meses }).toString();
  const [año, mes, dia] = iso.split('-').map(Number);
  const fecha = new Date(Date.UTC(año, mes - 1 + meses, 1));
  const diasDeEseMes = new Date(Date.UTC(fecha.getUTCFullYear(), fecha.getUTCMonth() + 1, 0)).getUTCDate();
  fecha.setUTCDate(Math.min(dia, diasDeEseMes));
  return fecha.toISOString().slice(0, 10);
}

/** 1 es lunes y 7 es domingo, como en Temporal (Date usa 0 para el domingo) */
function diaDeSemana(iso) {
  if (T) return T.PlainDate.from(iso).dayOfWeek;
  return comoDate(iso).getUTCDay() || 7;
}

function diasDelMes(iso) {
  if (T) return T.PlainDate.from(iso).daysInMonth;
  const [año, mes] = iso.split('-').map(Number);
  return new Date(Date.UTC(año, mes, 0)).getUTCDate(); // el día 0 del mes siguiente es el último de este
}

function diasEntre(desde, hasta) {
  if (T) return T.PlainDate.from(desde).until(hasta).days;
  return Math.round((comoDate(hasta) - comoDate(desde)) / 86_400_000);
}

/** El número de semana ISO: la semana 1 es la que tiene el primer jueves del año */
function semanaDelAño(iso) {
  if (T) return T.PlainDate.from(iso).weekOfYear;
  const jueves = sumarDias(iso, 4 - diaDeSemana(iso));
  return Math.floor(diasEntre(`${jueves.slice(0, 4)}-01-01`, jueves) / 7) + 1;
}
// FIN PASO 2


// PASO 3: Intl, los nombres y el día en que empieza la semana
// Intl.DateTimeFormat escribe fechas en el idioma que le pidas. Con timeZone
// 'UTC' lee la medianoche UTC de comoDate sin correrla de día.
// En qué día empieza la semana también depende del idioma y del país: en Perú
// y en México, el domingo; en España, el lunes. Intl.Locale lo sabe (weekInfo).

const formatos = {
  mes: new Intl.DateTimeFormat(IDIOMA, { month: 'long', year: 'numeric', timeZone: 'UTC' }),
  nombreMes: new Intl.DateTimeFormat(IDIOMA, { month: 'long', timeZone: 'UTC' }),
  diaCorto: new Intl.DateTimeFormat(IDIOMA, { weekday: 'short', timeZone: 'UTC' }),
  diaLargo: new Intl.DateTimeFormat(IDIOMA, { weekday: 'long', timeZone: 'UTC' }),
  largo: new Intl.DateTimeFormat(IDIOMA, { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }),
  diaYMes: new Intl.DateTimeFormat(IDIOMA, { day: 'numeric', month: 'long', timeZone: 'UTC' }),
};

/** formatear('2026-12-24', 'largo') → 'jueves, 24 de diciembre' */
function formatear(iso, formato) {
  return formatos[formato].format(comoDate(iso)).replaceAll('.', '');
}

/** 'jue 24': el día de la semana corto y el número */
const diaCorto = (iso) => `${formatear(iso, 'diaCorto')} ${numeroDeDia(iso)}`;

/** formatRange junta dos fechas sin repetir lo que comparten: «21–27 de diciembre» */
function rangoDeFechas(desde, hasta) {
  return formatos.diaYMes.formatRange(comoDate(desde), comoDate(hasta));
}

/** El primer día de la semana según el idioma del navegador: 1 (lunes) o 7 (domingo) */
function primerDiaDelIdioma() {
  const local = new Intl.Locale(navigator.language || IDIOMA);
  const info = local.getWeekInfo?.() ?? local.weekInfo; // algunos navegadores tienen uno, otros el otro
  return info?.firstDay ?? 1;
}

function primerDiaDeSemana() {
  return estado.inicioSemana === 'auto' ? primerDiaDelIdioma() : Number(estado.inicioSemana);
}

/** El primer día de la semana que contiene a iso */
function inicioDeSemana(iso) {
  return sumarDias(iso, -((diaDeSemana(iso) - primerDiaDeSemana() + 7) % 7));
}
// FIN PASO 3


// PASO 4: IndexedDB, una base de datos dentro del navegador
// localStorage solo guarda texto y bloquea la página mientras lee. IndexedDB
// guarda objetos de verdad (incluso archivos, como las fotos) y trabaja con
// pedidos que avisan cuando terminan. Aquí se envuelven en promesas para
// poder usar await.

const FERIADOS = [
  ['01-01', 'Año Nuevo'], ['05-01', 'Día del Trabajo'], ['06-07', 'Día de la Bandera'],
  ['06-29', 'San Pedro y San Pablo'], ['07-23', 'Día de la Fuerza Aérea'], ['07-28', 'Fiestas Patrias'],
  ['07-29', 'Fiestas Patrias'], ['08-06', 'Batalla de Junín'], ['08-30', 'Santa Rosa de Lima'],
  ['10-08', 'Combate de Angamos'], ['11-01', 'Todos los Santos'], ['12-08', 'Inmaculada Concepción'],
  ['12-09', 'Batalla de Ayacucho'], ['12-25', 'Navidad'],
];

/** Los eventos de ejemplo, alrededor de hoy, para que el cartel no empiece vacío */
function ejemplos() {
  const hoy = hoyISO();
  const año = Number(hoy.slice(0, 4));
  const en = (dias) => sumarDias(hoy, dias);
  // la próxima vez que llega una fecha: este año o, si ya pasó, el siguiente
  const proximo = (mesYDia) => (`${año}-${mesYDia}` >= hoy ? `${año}-${mesYDia}` : `${año + 1}-${mesYDia}`);

  const lista = [
    ['Cumpleaños de Ana', en(-9), null, '19:00', 'personal', 'pastel'],
    ['Clase de cerámica', en(-4), null, '10:00', 'estudio', 'ceramica'],
    ['Trote por la Costa Verde', en(-2), null, '07:00', 'personal', 'costa-verde'],
    ['Compras en el Kennedy', en(-1), null, '17:00', 'personal', 'kennedy'],
    ['Dentista', en(0), null, '16:30', 'personal', null],
    ['Leer sobre Intl', en(0), null, '21:00', 'estudio', null],
    ['Repasar Temporal', en(1), null, '20:00', 'estudio', 'cowork'],
    ['Paseo a Lunahuaná', en(2), null, null, 'paseos', 'lunahuana'],
    ['Chocolatada del barrio', en(3), null, '17:00', 'personal', 'chocolate'],
    ['Pagar la luz', en(4), null, '10:00', 'personal', null],
    ['Entregar el proyecto 9', en(5), null, '23:59', 'estudio', null],
    ['Circuito Mágico del Agua', en(6), null, '19:30', 'paseos', 'circuito'],
    ['Armar el árbol', en(8), null, '11:00', 'personal', 'arbol'],
    ['Playa en Punta Hermosa', en(10), null, '09:00', 'paseos', 'punta-hermosa'],
    ['Viaje a Cusco', en(12), en(15), null, 'paseos', 'cusco'],
    ['Machu Picchu', en(14), null, '06:00', 'paseos', 'machu-picchu'],
    ['Nochebuena en familia', proximo('12-24'), null, '21:00', 'personal', 'paneton'],
    ['Año Nuevo: fuegos', proximo('12-31'), null, '23:30', 'personal', 'fuegos'],
  ];
  for (const añoFeriado of [año, año + 1]) {
    for (const [mesYDia, titulo] of FERIADOS) lista.push([titulo, `${añoFeriado}-${mesYDia}`, null, null, 'feriados', null]);
  }

  return lista.map(([titulo, inicio, fin, hora, categoria, foto]) => ({
    id: crypto.randomUUID(),
    titulo,
    inicio,
    fin: fin ?? inicio,
    hora,             // 'HH:MM', o null si es de todo el día
    categoria,
    foto: foto && `fotos/${foto}.jpg`, // una dirección, un archivo (Blob) o null
  }));
}

let base = null; // la conexión con la base de datos

function abrirBase() {
  return new Promise((resolver, rechazar) => {
    const pedido = indexedDB.open('cartelera', 1);
    // Solo corre la primera vez (o al subir la versión): crea el almacén y siembra los ejemplos
    pedido.onupgradeneeded = () => {
      const almacen = pedido.result.createObjectStore('eventos', { keyPath: 'id' });
      for (const evento of ejemplos()) almacen.add(evento);
    };
    pedido.onsuccess = () => resolver(pedido.result);
    pedido.onerror = () => rechazar(pedido.error);
  });
}

/** Abre una transacción, hace un pedido al almacén y espera a que todo se guarde */
function operar(modo, pedir) {
  return new Promise((resolver, rechazar) => {
    const transaccion = base.transaction('eventos', modo);
    const pedido = pedir(transaccion.objectStore('eventos'));
    transaccion.oncomplete = () => resolver(pedido.result);
    transaccion.onerror = () => rechazar(transaccion.error);
  });
}

const leerEventos = () => operar('readonly', (almacen) => almacen.getAll());

async function guardarEvento(evento) {
  if (base) await operar('readwrite', (almacen) => almacen.put(evento)); // put crea o reemplaza
}

async function borrarEvento(id) {
  if (base) await operar('readwrite', (almacen) => almacen.delete(id));
}

/** Las fotos que subes son archivos (Blob): para mostrarlas, cada una necesita una URL */
const urlsDeFotos = new Map();

function urlDeFoto(evento) {
  if (!evento.foto) return null;
  if (typeof evento.foto === 'string') return evento.foto;
  if (!urlsDeFotos.has(evento.foto)) urlsDeFotos.set(evento.foto, URL.createObjectURL(evento.foto));
  return urlsDeFotos.get(evento.foto);
}
// FIN PASO 4


// PASO 5: los eventos de cada día, con Object.groupBy
// Un evento de varios días aparece en cada uno de sus días. ocurrencias()
// arma una lista con una entrada por día y evento, y Object.groupBy la
// agrupa por día: { '2026-12-27': [...], '2026-12-28': [...] }.
// Dentro de cada día, el primero es la cabeza de cartel.

function ocurrencias(desde, hasta) {
  const lista = [];
  for (const evento of estado.eventos) {
    if (estado.ocultas.has(evento.categoria)) continue;     // su pulsera está apagada
    if (evento.fin < desde || evento.inicio > hasta) continue; // no toca estos días
    const total = diasEntre(evento.inicio, evento.fin) + 1;
    const ultimo = evento.fin < hasta ? evento.fin : hasta;
    for (let dia = evento.inicio > desde ? evento.inicio : desde; dia <= ultimo; dia = sumarDias(dia, 1)) {
      lista.push({ dia, evento, numero: diasEntre(evento.inicio, dia) + 1, total });
    }
  }
  const porDia = Object.groupBy(lista, (ocurrencia) => ocurrencia.dia);
  for (const dia in porDia) porDia[dia].sort(porImportancia);
  return porDia;
}

/** Primero los que tienen foto, después los de varios días, después por hora */
function porImportancia(a, b) {
  return (Boolean(b.evento.foto) - Boolean(a.evento.foto))
    || (b.total - a.total)
    || (a.evento.hora ?? '').localeCompare(b.evento.hora ?? '');
}

/** Cuándo es un evento, en pocas palabras */
function cuando({ evento, numero, total }) {
  if (total > 1) return `${diaCorto(evento.inicio)} → ${diaCorto(evento.fin)}${numero ? ` · día ${numero} de ${total}` : ''}`;
  return evento.hora ?? 'Todo el día';
}

function pintar() {
  pintarMes(); // PASO 6
  pintarBarra(); // PASO 7
  vistaSemana.hidden = estado.vista !== 'semana'; // PASO 7
  vistaRueda.hidden = estado.vista !== 'rueda'; // PASO 7
  if (estado.vista === 'semana') pintarSemana(); // PASO 7
  if (estado.vista === 'rueda') pintarRueda(); // PASO 11
  pintarPulseras(); // PASO 10
  pintarHoy(); // PASO 10
  pintarLuna(); // PASO 10
}

/** Elige un día, vuelve a pintar y, si se pide, le pasa el foco */
function elegir(dia, enfocarEn = null) {
  estado.elegido = dia;
  pintar();
  enfocarEn?.querySelector(`[data-dia="${dia}"]`)?.focus();
}

async function arrancar() {
  estado.hoy = hoyISO();
  estado.elegido = estado.hoy;
  leerPreferencias(); // PASO 10
  try {
    base = await abrirBase();
    estado.eventos = await leerEventos();
  } catch (error) {
    // Por ejemplo, en una ventana privada de algunos navegadores
    console.warn('No se pudo abrir IndexedDB:', error);
    estado.eventos = ejemplos();
    anunciar('No se pudo abrir la base de datos: los cambios no se guardarán.');
  }
  pintar();
}
// FIN PASO 5


// PASO 6: la grilla del mes, con roving tabindex
// Una grilla de 42 días con Tab en cada uno sería un tormento. Con «roving
// tabindex» solo un día tiene tabindex="0" (el elegido) y los demás -1:
// Tab entra y sale de la grilla de una vez, y adentro se recorre con las
// flechas. role="grid", "row" y "gridcell" le dicen al lector de pantalla qué es.

const TECLAS = {
  ArrowLeft: (dia) => sumarDias(dia, -1),
  ArrowRight: (dia) => sumarDias(dia, 1),
  ArrowUp: (dia) => sumarDias(dia, -7),
  ArrowDown: (dia) => sumarDias(dia, 7),
  Home: (dia) => inicioDeSemana(dia),
  End: (dia) => sumarDias(inicioDeSemana(dia), 6),
  PageUp: (dia) => sumarMeses(dia, -1),
  PageDown: (dia) => sumarMeses(dia, 1),
};

function etiquetaDeDia(dia, cantidad) {
  return `${formatear(dia, 'largo')}${dia === estado.hoy ? ', hoy' : ''}, ${cantidad ? plural(cantidad, 'evento') : 'sin eventos'}`;
}

function pintarMes() {
  const primero = primeroDelMes(estado.elegido);
  const desde = inicioDeSemana(primero);
  const ultimoDelMes = sumarDias(primero, diasDelMes(primero) - 1);
  const semanas = Math.ceil((diasEntre(desde, ultimoDelMes) + 1) / 7);
  const porDia = ocurrencias(desde, sumarDias(desde, semanas * 7 - 1));
  const semanaVisible = estado.vista === 'semana' ? inicioDeSemana(estado.elegido) : null;

  mesTitulo.textContent = mayuscula(formatear(primero, 'mes'));

  const encabezado = crear('div', { role: 'row' });
  for (let i = 0; i < 7; i++) {
    const dia = sumarDias(desde, i);
    encabezado.append(crear('span', { role: 'columnheader', ariaLabel: formatear(dia, 'diaLargo'), textContent: formatear(dia, 'diaCorto').slice(0, 2) }));
  }

  const filas = [];
  for (let s = 0; s < semanas; s++) {
    const fila = crear('div', { role: 'row' });
    for (let i = 0; i < 7; i++) {
      const dia = sumarDias(desde, s * 7 + i);
      const lista = porDia[dia] ?? [];
      const celda = crear('div', {
        role: 'gridcell',
        tabIndex: dia === estado.elegido ? 0 : -1,
        ariaSelected: String(dia === estado.elegido),
        ariaLabel: etiquetaDeDia(dia, lista.length),
        textContent: numeroDeDia(dia),
        dataset: { dia },
      });
      celda.classList.toggle('otro-mes', dia.slice(0, 7) !== primero.slice(0, 7));
      celda.classList.toggle('hoy', dia === estado.hoy);
      celda.classList.toggle('con-evento', lista.length > 0);
      if (lista.length) celda.dataset.cat = lista[0].evento.categoria;
      if (semanaVisible && dia >= semanaVisible && dia <= sumarDias(semanaVisible, 6)) {
        celda.classList.add('en-semana');
        celda.classList.toggle('primero', dia === semanaVisible);
        celda.classList.toggle('ultimo', dia === sumarDias(semanaVisible, 6));
      }
      fila.append(celda);
    }
    filas.push(fila);
  }
  mini.replaceChildren(encabezado, ...filas);
}

/** Las flechas mueven el día elegido dentro de un contenedor (la grilla o la rueda) */
function navegarConTeclas(contenedor) {
  contenedor.addEventListener('keydown', (e) => {
    const dia = e.target.closest('[data-dia]')?.dataset.dia;
    const mover = TECLAS[e.key];
    if (!dia || !mover || e.shiftKey || e.altKey || e.ctrlKey || e.metaKey) return;
    e.preventDefault(); // que la página no se desplace
    elegir(mover(dia), contenedor);
  });
}

navegarConTeclas(mini);

mini.addEventListener('click', (e) => {
  const celda = e.target.closest('[role="gridcell"]');
  if (celda) elegir(celda.dataset.dia, mini);
});

$('#mes-anterior').addEventListener('click', () => elegir(sumarMeses(estado.elegido, -1)));
$('#mes-siguiente').addEventListener('click', () => elegir(sumarMeses(estado.elegido, 1)));
// FIN PASO 6


// PASO 7: el cartel de la semana
// Cada día es una columna hecha con un <template>: la cabeza de cartel arriba,
// con su foto (o la inicial enorme si no tiene), y el resto del line-up abajo.
// Las columnas solo se animan cuando cambia la semana, no con cada clic.

function pintarBarra() {
  const enSemana = estado.vista === 'semana';
  const desde = inicioDeSemana(estado.elegido);
  if (enSemana) {
    rango.textContent = rangoDeFechas(desde, sumarDias(desde, 6));
    rangoDetalle.textContent = `Semana ${semanaDelAño(sumarDias(desde, 3))} · ${sumarDias(desde, 6).slice(0, 4)}`;
  } else {
    rango.textContent = mayuscula(formatear(estado.elegido, 'mes'));
    rangoDetalle.textContent = plural(cuantosEnElMes(), 'evento');
  }
  anterior.ariaLabel = enSemana ? 'Semana anterior' : 'Mes anterior';
  siguiente.ariaLabel = enSemana ? 'Semana siguiente' : 'Mes siguiente';
  for (const boton of botonesVista) boton.ariaPressed = String(boton.dataset.vista === estado.vista);

  cartelTitulo.replaceChildren(`${mayuscula(formatear(estado.elegido, 'nombreMes'))} `, crear('span', { textContent: estado.elegido.slice(0, 4) }));
  cartelBajada.textContent = enSemana
    ? 'Cada día, su cabeza de cartel. Arrastra un evento a otro día y el cartel se reordena solo.'
    : 'El mes da la vuelta: el día elegido queda arriba. Arrastra una foto a otro día para mover su evento.';
  cintas.replaceChildren(
    crear('span', { textContent: enSemana ? 'Orden: foto primero' : 'Flechas: elegir día' }),
    crear('span', { textContent: 'Shift + ← →: mover evento' }),
  );
}

function cuantosEnElMes() {
  const desde = primeroDelMes(estado.elegido);
  const hasta = sumarDias(desde, diasDelMes(desde) - 1);
  return estado.eventos.filter((e) => !estado.ocultas.has(e.categoria) && e.inicio <= hasta && e.fin >= desde).length;
}

function pintarSemana() {
  const desde = inicioDeSemana(estado.elegido);
  const dias = Array.from({ length: 7 }, (_, i) => sumarDias(desde, i));
  const porDia = ocurrencias(dias[0], dias[6]);
  const esNueva = desde !== estado.semanaPintada;
  estado.semanaPintada = desde;
  semana.replaceChildren(...dias.map((dia, k) => crearColumna(dia, porDia[dia] ?? [], esNueva ? k : -1)));
  pintarViene(dias[6]);
}

function crearColumna(dia, lista, orden) {
  const columna = plantillaDia.content.firstElementChild.cloneNode(true);
  columna.dataset.dia = dia;
  if (orden >= 0) {
    columna.classList.add('entra');
    columna.style.setProperty('--k', orden);
  }
  columna.classList.toggle('es-hoy', dia === estado.hoy);
  columna.classList.toggle('elegido', dia === estado.elegido);
  columna.querySelector('[data-numero]').textContent = numeroDeDia(dia);
  columna.querySelector('[data-nombre]').textContent = formatear(dia, 'diaCorto');

  const [cabeza, ...resto] = lista;
  if (cabeza) {
    columna.dataset.cat = cabeza.evento.categoria;
    columna.querySelector('[data-cabeza]').append(crearCabeza(cabeza));
  } else {
    columna.querySelector('[data-cabeza]').append(crearLibre(dia));
  }
  columna.querySelector('[data-lineup]').append(...resto.map(crearActo));
  return columna;
}

function crearCabeza(ocurrencia) {
  const { evento, total } = ocurrencia;
  const boton = plantillaCabeza.content.firstElementChild.cloneNode(true);
  boton.dataset.evento = evento.id;
  boton.dataset.cat = evento.categoria;
  const foto = boton.querySelector('.cabeza-foto');
  const imagen = boton.querySelector('[data-foto]');
  const url = urlDeFoto(evento);
  if (url) {
    imagen.src = url;
  } else {
    imagen.remove();
    foto.classList.add('sin-foto');
    foto.dataset.inicial = evento.titulo.charAt(0);
  }
  boton.querySelector('[data-cinta]').textContent = total > 1 ? `${CATEGORIAS[evento.categoria]} · ${total} días` : CATEGORIAS[evento.categoria];
  const titulo = boton.querySelector('[data-titulo]');
  titulo.textContent = evento.titulo;
  // cuanto más corta la palabra más larga, más grande la letra: como en un cartel de verdad
  titulo.style.setProperty('--largo', Math.max(5, ...evento.titulo.split(' ').map((palabra) => palabra.length)));
  boton.querySelector('[data-cuando]').textContent = cuando(ocurrencia);
  return boton;
}

function crearActo(ocurrencia) {
  const item = plantillaActo.content.firstElementChild.cloneNode(true);
  const boton = item.querySelector('button');
  boton.dataset.evento = ocurrencia.evento.id;
  boton.dataset.cat = ocurrencia.evento.categoria;
  boton.querySelector('[data-titulo]').textContent = ocurrencia.evento.titulo;
  boton.querySelector('[data-cuando]').textContent = `${cuando(ocurrencia)} · ${CATEGORIAS[ocurrencia.evento.categoria]}`;
  return item;
}

function crearLibre(dia) {
  const boton = crear('button', { type: 'button', ariaLabel: `Agregar un evento el ${formatear(dia, 'largo')}`, dataset: { agregar: dia } });
  boton.innerHTML = '<svg class="icono" aria-hidden="true"><use href="#i-mas" /></svg>Día libre';
  return crear('div', { className: 'libre' }, boton);
}

/** Lo que viene: los tres eventos siguientes, después de la semana que se ve */
function pintarViene(ultimoDia) {
  const proximos = estado.eventos
    .filter((e) => e.inicio > ultimoDia && !estado.ocultas.has(e.categoria))
    .toSorted((a, b) => a.inicio.localeCompare(b.inicio) || (a.hora ?? '').localeCompare(b.hora ?? ''))
    .slice(0, 3);
  if (!proximos.length) {
    viene.replaceChildren(crear('p', { className: 'viene-vacio', textContent: 'Nada anotado después de esta semana.' }));
    return;
  }
  viene.replaceChildren(...proximos.map((evento) => {
    const total = diasEntre(evento.inicio, evento.fin) + 1;
    const url = urlDeFoto(evento);
    return crear('button',
      { type: 'button', className: 'tarjeta', dataset: { evento: evento.id, cat: evento.categoria } },
      ...(url ? [crear('img', { src: url, alt: '', loading: 'lazy' })] : []),
      crear('i', { className: 'cinta', textContent: CATEGORIAS[evento.categoria] }),
      crear('span', { className: 'texto' },
        crear('b', { textContent: evento.titulo }),
        crear('small', { textContent: `${mayuscula(formatear(evento.inicio, 'largo'))} · ${cuando({ evento, total })}` })),
    );
  }));
}

anterior.addEventListener('click', () => elegir(estado.vista === 'semana' ? sumarDias(estado.elegido, -7) : sumarMeses(estado.elegido, -1)));
siguiente.addEventListener('click', () => elegir(estado.vista === 'semana' ? sumarDias(estado.elegido, 7) : sumarMeses(estado.elegido, 1)));
$('#ir-hoy').addEventListener('click', () => elegir(estado.hoy));

semana.addEventListener('click', (e) => {
  const cabecera = e.target.closest('.dia-cabecera');
  if (cabecera) elegir(cabecera.closest('[data-dia]').dataset.dia);
});
// FIN PASO 7


// PASO 8: el formulario, en un <dialog>
// showModal() abre el diálogo encima de todo, atrapa el foco adentro y lo
// devuelve al cerrar. Con method="dialog", cualquier botón submit lo cierra
// y deja su value en dialogo.returnValue: 'guardar', 'cancelar' o 'eliminar'.
// Escape y el clic afuera (closedby="any") lo cierran con returnValue vacío.

/** '2026-12-24' → '24/12/2026': en el formulario, la fecha se escribe como día/mes/año */
function aDiaMesAño(iso) {
  const [año, mes, dia] = iso.split('-');
  return `${dia}/${mes}/${año}`;
}

/** '24/12/2026' → '2026-12-24', o null si no es una fecha que exista (como 31/02/2026) */
function deDiaMesAño(texto) {
  const partes = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(texto.trim());
  if (!partes) return null;
  const [dia, mes, año] = partes.slice(1).map(Number);
  if (mes < 1 || mes > 12 || dia < 1 || dia > diasDelMes(aISO(año, mes, 1))) return null;
  return aISO(año, mes, dia);
}

function abrirFormulario(evento = null, dia = estado.elegido) {
  estado.editando = evento;
  estado.fotoNueva = undefined;
  formulario.reset();
  dialogoTitulo.textContent = evento ? 'Editar evento' : 'Nuevo evento';
  botonEliminar.hidden = !evento;
  const datos = evento ?? { titulo: '', inicio: dia, fin: dia, hora: '09:00', categoria: 'personal' };
  campos.titulo.value = datos.titulo;
  campos.inicio.value = aDiaMesAño(datos.inicio);
  campos.fin.value = aDiaMesAño(datos.fin);
  campos.hora.value = datos.hora ?? '09:00';
  campos.todoElDia.checked = !datos.hora;
  campos.categoria.value = datos.categoria; // un grupo de radios se lee y se escribe con .value
  mostrarFoto(evento && urlDeFoto(evento));
  actualizarCampos();
  dialogo.showModal();
}

/** Lo que depende de otros campos: la hora, el mínimo de «Hasta» y el color */
function actualizarCampos() {
  const inicio = deDiaMesAño(campos.inicio.value);
  const fin = deDiaMesAño(campos.fin.value);
  const ejemplo = 'Escribe la fecha como día/mes/año, por ejemplo 24/12/2026.';
  campos.inicio.setCustomValidity(inicio ? '' : ejemplo);
  campos.fin.setCustomValidity(!fin ? ejemplo : inicio && fin < inicio ? '«Hasta» tiene que ser el mismo día de «Desde» o uno después.' : '');
  const variosDias = Boolean(inicio && fin && fin > inicio);
  campos.todoElDia.disabled = variosDias;
  campos.hora.disabled = variosDias || campos.todoElDia.checked;
  notaVarios.hidden = !variosDias;
  formulario.dataset.cat = campos.categoria.value;
}

function mostrarFoto(url) {
  fotoVista.hidden = !url;
  if (url) fotoVista.src = url;
  fotoQuitar.hidden = !url;
  fotoTexto.textContent = url ? 'Cambiar foto' : 'Elegir foto';
}

formulario.addEventListener('input', (e) => {
  // al escribir una fecha, las barras se ponen solas: 24122026 → 24/12/2026
  if (e.target.matches('[data-fecha]') && e.inputType?.startsWith('insert')) {
    const cifras = e.target.value.replace(/\D/g, '').slice(0, 8);
    e.target.value = [cifras.slice(0, 2), cifras.slice(2, 4), cifras.slice(4)].filter(Boolean).join('/');
  }
  // si «Desde» pasa a «Hasta», «Hasta» lo sigue
  const inicio = deDiaMesAño(campos.inicio.value);
  const fin = deDiaMesAño(campos.fin.value);
  if (e.target === campos.inicio && inicio && (!fin || fin < inicio)) campos.fin.value = campos.inicio.value;
  actualizarCampos();
});

// El botón del calendario abre el selector de fecha del navegador (showPicker),
// que está escondido al lado: lo que se elige ahí se copia como día/mes/año.
formulario.addEventListener('click', (e) => {
  const boton = e.target.closest('[data-calendario]');
  if (!boton) return;
  const texto = boton.previousElementSibling;
  const selector = boton.nextElementSibling;
  selector.value = deDiaMesAño(texto.value) ?? '';
  selector.onchange = () => {
    if (!selector.value) return;
    texto.value = aDiaMesAño(selector.value);
    texto.dispatchEvent(new Event('input', { bubbles: true })); // para que se revise como si se hubiera escrito
  };
  try {
    selector.showPicker();
  } catch {
    texto.focus(); // si el navegador no puede abrirlo, se escribe a mano
  }
});

campos.foto.addEventListener('change', () => {
  const archivo = campos.foto.files[0];
  if (!archivo) return;
  estado.fotoNueva = archivo; // un File es un Blob: IndexedDB lo guarda tal cual
  mostrarFoto(URL.createObjectURL(archivo));
});

fotoQuitar.addEventListener('click', () => {
  estado.fotoNueva = null;
  campos.foto.value = '';
  mostrarFoto(null);
});

dialogo.addEventListener('close', async () => {
  const accion = dialogo.returnValue;
  dialogo.returnValue = '';
  if (accion === 'guardar') await guardarFormulario();
  if (accion === 'eliminar') await eliminar(estado.editando);
});

async function guardarFormulario() {
  const datos = new FormData(formulario); // los campos desactivados no vienen
  const inicio = deDiaMesAño(datos.get('inicio'));
  const fin = deDiaMesAño(datos.get('fin'));
  const variosDias = fin > inicio;
  const evento = estado.editando ?? { id: crypto.randomUUID(), foto: null };
  Object.assign(evento, {
    titulo: datos.get('titulo').trim(),
    inicio,
    fin,
    hora: variosDias || datos.has('todoElDia') ? null : datos.get('hora') || null,
    categoria: datos.get('categoria'),
  });
  if (estado.fotoNueva !== undefined) evento.foto = estado.fotoNueva;
  if (!estado.editando) estado.eventos.push(evento);
  await guardarEvento(evento);
  anunciar(`Guardado: «${evento.titulo}», ${formatear(evento.inicio, 'largo')}.`);
  elegir(evento.inicio);
  enfocarEvento(evento.id);
}

async function eliminar(evento) {
  estado.eventos = estado.eventos.filter((otro) => otro !== evento);
  await borrarEvento(evento.id);
  anunciar(`Se eliminó «${evento.titulo}».`);
  pintar();
}

/** Después de volver a pintar, el foco vuelve al evento (si se ve) */
function enfocarEvento(id) {
  document.querySelector(`.principal [data-evento="${id}"]`)?.focus();
}

document.addEventListener('click', (e) => {
  if (e.target.closest('dialog')) return;
  const elEvento = e.target.closest('[data-evento]');
  if (elEvento) abrirFormulario(buscarEvento(elEvento.dataset.evento));
  const agregar = e.target.closest('[data-agregar]');
  if (agregar) abrirFormulario(null, agregar.dataset.agregar);
});

// En la grilla del mes, Enter (o la barra espaciadora) abre un evento nuevo en ese día
mini.addEventListener('keydown', (e) => {
  const celda = e.target.closest('[role="gridcell"]');
  if (!celda || (e.key !== 'Enter' && e.key !== ' ')) return;
  e.preventDefault();
  abrirFormulario(null, celda.dataset.dia);
});

$('#nuevo').addEventListener('click', () => abrirFormulario(null, estado.elegido));
$('#agregar-dia').addEventListener('click', () => abrirFormulario(null, estado.elegido));
// FIN PASO 8


// PASO 9: arrastrar y soltar
// Los eventos llevan draggable="true". Todo lo que tiene data-dia (las
// columnas, los días del mes, los de la rueda, la tarjeta de hoy) es un
// destino: dragover con preventDefault() le dice al navegador que ahí se
// puede soltar. Al soltar, el evento se corre los días que hay entre el día
// de origen y el de destino, así un viaje de cuatro días se mueve entero.

let arrastre = null;      // { id, desde }
let destinoActual = null; // el elemento iluminado

document.addEventListener('dragstart', (e) => {
  const elemento = e.target.closest?.('[data-evento]');
  const desde = elemento?.closest('[data-dia]')?.dataset.dia;
  if (!elemento || !desde) return;
  arrastre = { id: elemento.dataset.evento, desde };
  e.dataTransfer.effectAllowed = 'move';
  e.dataTransfer.setData('text/plain', buscarEvento(arrastre.id).titulo);
  // en el próximo cuadro: el navegador ya tomó la imagen que sigue al cursor
  requestAnimationFrame(() => elemento.classList.add('levantado'));
});

document.addEventListener('dragover', (e) => {
  if (!arrastre) return;
  const destino = e.target.closest?.('[data-dia]') ?? null;
  marcarDestino(destino);
  if (destino) {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  }
});

document.addEventListener('drop', async (e) => {
  const destino = e.target.closest?.('[data-dia]');
  if (!arrastre || !destino) return;
  e.preventDefault();
  const { id, desde } = arrastre;
  terminarArrastre();
  await moverEvento(id, diasEntre(desde, destino.dataset.dia));
});

// Si se suelta en otro lado o se aprieta Escape
document.addEventListener('dragend', terminarArrastre);

function marcarDestino(elemento) {
  if (elemento === destinoActual) return;
  destinoActual?.classList.remove('destino');
  elemento?.classList.add('destino');
  destinoActual = elemento;
}

function terminarArrastre() {
  arrastre = null;
  marcarDestino(null);
  document.querySelector('.levantado')?.classList.remove('levantado');
}

async function moverEvento(id, dias) {
  const evento = buscarEvento(id);
  if (!evento || !dias) return;
  evento.inicio = sumarDias(evento.inicio, dias);
  evento.fin = sumarDias(evento.fin, dias);
  await guardarEvento(evento);
  anunciar(`«${evento.titulo}» pasó al ${formatear(evento.inicio, 'largo')}.`);
  pintar();
}

// Sin mouse: Shift + flecha izquierda o derecha mueve el evento enfocado un día
document.addEventListener('keydown', async (e) => {
  const elemento = e.target.closest?.('[data-evento]');
  if (!elemento || !e.shiftKey || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
  e.preventDefault();
  const evento = buscarEvento(elemento.dataset.evento);
  estado.elegido = sumarDias(evento.inicio, e.key === 'ArrowLeft' ? -1 : 1);
  await moverEvento(evento.id, e.key === 'ArrowLeft' ? -1 : 1);
  enfocarEvento(evento.id);
});
// FIN PASO 9


// PASO 10: las pulseras, hoy, la luna y las preferencias
// Las pulseras son botones con aria-pressed: prendidas o apagadas. Cuentan
// los eventos del mes por categoría con Object.groupBy. La luna se calcula:
// cada 29,53 días se repite una luna nueva, así que basta saber cuándo hubo una.

function pintarPulseras() {
  const desde = primeroDelMes(estado.elegido);
  const hasta = sumarDias(desde, diasDelMes(desde) - 1);
  const delMes = estado.eventos.filter((e) => e.inicio <= hasta && e.fin >= desde);
  const porCategoria = Object.groupBy(delMes, (e) => e.categoria);
  for (const boton of pulseras.querySelectorAll('[data-cat]')) {
    const categoria = boton.dataset.cat;
    const cantidad = porCategoria[categoria]?.length ?? 0;
    boton.querySelector('[data-cuenta]').textContent = cantidad;
    boton.ariaPressed = String(!estado.ocultas.has(categoria));
    boton.ariaLabel = `${CATEGORIAS[categoria]}: ${plural(cantidad, 'evento')} este mes`;
  }
}

pulseras.addEventListener('click', (e) => {
  const categoria = e.target.closest('[data-cat]')?.dataset.cat;
  if (!categoria) return;
  if (estado.ocultas.has(categoria)) estado.ocultas.delete(categoria);
  else estado.ocultas.add(categoria);
  guardarPreferencias();
  pintar();
});

function pintarHoy() {
  hoySeccion.dataset.dia = estado.hoy; // también se puede soltar un evento aquí
  hoyTitulo.textContent = `Hoy · ${formatear(estado.hoy, 'diaLargo')} ${numeroDeDia(estado.hoy)}`;
  const lista = ocurrencias(estado.hoy, estado.hoy)[estado.hoy] ?? [];
  hoyLista.replaceChildren(...(lista.length ? lista.map(crearActo) : [crear('li', { className: 'nada', textContent: 'Nada anotado para hoy.' })]));
}

const SINODICO = 29.530588853;                  // días entre dos lunas nuevas
const LUNA_NUEVA = Date.UTC(2000, 0, 6, 18, 14); // una luna nueva conocida
const FASES = ['nueva', 'creciente', 'llena', 'menguante'];
const NOMBRES_FASE = { nueva: 'Luna nueva', creciente: 'Cuarto creciente', llena: 'Luna llena', menguante: 'Cuarto menguante' };

/** En qué parte del ciclo está la luna ese día: 0 nueva, 0,25 creciente, 0,5 llena, 0,75 menguante */
function cicloDeLuna(iso) {
  const dias = (Date.parse(`${iso}T00:00Z`) - LUNA_NUEVA) / 86_400_000; // al empezar ese día
  return (((dias % SINODICO) + SINODICO) % SINODICO) / SINODICO;
}

/** Los días del mes en que la luna pasa por una de sus cuatro fases */
function fasesDelMes(primero) {
  const encontradas = [];
  for (let i = 0; i < diasDelMes(primero); i++) {
    const dia = sumarDias(primero, i);
    const antes = cicloDeLuna(dia);                 // al empezar el día
    const despues = cicloDeLuna(sumarDias(dia, 1)); // al terminar
    FASES.forEach((fase, k) => {
      // la luna nueva es cuando el ciclo vuelve a empezar (pasa de 0,99 a 0,01)
      const cruzo = k === 0 ? despues < antes : antes < k / 4 && despues >= k / 4;
      if (cruzo) encontradas.push({ dia, fase });
    });
  }
  return encontradas;
}

function pintarLuna() {
  const lista = fasesDelMes(primeroDelMes(estado.elegido));
  const destacada = lista.find((f) => f.fase === 'llena') ?? lista[0];
  lunaTitulo.textContent = NOMBRES_FASE[destacada.fase];
  const coincide = ocurrencias(destacada.dia, destacada.dia)[destacada.dia]?.[0];
  lunaTexto.textContent = formatear(destacada.dia, 'largo') + (coincide ? ` · coincide con ${coincide.evento.titulo}` : '');
  fases.replaceChildren(...lista.map(({ dia, fase }) => crear('li',
    { className: fase === 'llena' ? 'llena-fila' : '', ariaLabel: `${NOMBRES_FASE[fase]}, ${formatear(dia, 'largo')}` },
    crear('span', { className: `fase ${fase}` }), numeroDeDia(dia))));
}

function leerPreferencias() {
  try {
    const guardadas = JSON.parse(localStorage.getItem('cartelera')) ?? {};
    estado.vista = guardadas.vista ?? estado.vista;
    estado.inicioSemana = guardadas.inicioSemana ?? estado.inicioSemana;
    estado.ocultas = new Set(guardadas.ocultas ?? []);
  } catch {
    // sin localStorage (o con algo roto adentro), se usan los valores de siempre
  }
  selectSemana.value = estado.inicioSemana;
  selectSemana.options[0].textContent = `${primerDiaDelIdioma() === 7 ? 'domingo' : 'lunes'} · auto`;
}

function guardarPreferencias() {
  try {
    localStorage.setItem('cartelera', JSON.stringify({ vista: estado.vista, inicioSemana: estado.inicioSemana, ocultas: [...estado.ocultas] }));
  } catch {
    // si no se puede guardar, la página sigue funcionando igual
  }
}

selectSemana.addEventListener('change', () => {
  estado.inicioSemana = selectSemana.value;
  guardarPreferencias();
  pintar();
});

for (const boton of botonesVista) {
  boton.addEventListener('click', () => {
    estado.vista = boton.dataset.vista;
    estado.semanaPintada = ''; // al volver a la semana, que entre animada
    guardarPreferencias();
    pintar();
  });
}
// FIN PASO 10


// PASO 11: la rueda del mes
// Cada día va en un ángulo: el día n del mes, en (n - 1) × 360° / días.
// El CSS los ubica con rotate(ángulo) translateY(-radio). Toda la rueda
// comparte --giro, un ángulo registrado con @property: al cambiarlo, la
// transición de CSS hace girar todo hasta dejar el día elegido arriba.

const SVG = 'http://www.w3.org/2000/svg';
const RADIO_CUENTAS = 45.2; // el mismo radio que .cuenta en el CSS, en % del ancho

/** Un punto del círculo, para el SVG: 0° arriba y en el sentido del reloj */
function punto(grados, radio) {
  const radianes = (grados * Math.PI) / 180;
  return `${(radio * Math.sin(radianes)).toFixed(2)} ${(-radio * Math.cos(radianes)).toFixed(2)}`;
}

function pintarRueda() {
  const primero = primeroDelMes(estado.elegido);
  const total = diasDelMes(primero);
  const paso = 360 / total;
  const dias = Array.from({ length: total }, (_, i) => sumarDias(primero, i));
  const ultimo = dias.at(-1);
  const porDia = ocurrencias(primero, ultimo);
  const angulo = (dia) => (numeroDeDia(dia) - 1) * paso;

  // El giro: el día elegido arriba, por el camino más corto desde el giro anterior
  const meta = -angulo(estado.elegido);
  estado.giro += ((((meta - estado.giro) % 360) + 540) % 360) - 180;
  rueda.style.setProperty('--giro', `${estado.giro}deg`);

  // La banda: un tramo por día, del color de su cabeza de cartel
  const tramos = dias.map((dia, i) => {
    const categoria = porDia[dia]?.[0].evento.categoria;
    return `${categoria ? `var(--${categoria})` : 'var(--s2)'} ${i * paso}deg ${(i + 1) * paso}deg`;
  });
  const banda = crear('div', { className: 'banda' });
  banda.style.setProperty('--tramos', `conic-gradient(from ${-paso / 2}deg, ${tramos.join(', ')})`);
  banda.style.setProperty('--medio', `${-paso / 2}deg`);
  banda.style.setProperty('--paso', `${paso}deg`);

  // Los viajes de varios días: un arco detrás de las fotos
  const arcos = document.createElementNS(SVG, 'svg');
  arcos.setAttribute('class', 'arcos');
  arcos.setAttribute('viewBox', '-50 -50 100 100');
  arcos.setAttribute('aria-hidden', 'true');
  for (const evento of estado.eventos) {
    if (evento.inicio === evento.fin || estado.ocultas.has(evento.categoria) || evento.fin < primero || evento.inicio > ultimo) continue;
    const desde = angulo(evento.inicio < primero ? primero : evento.inicio);
    const hasta = angulo(evento.fin > ultimo ? ultimo : evento.fin);
    const arco = document.createElementNS(SVG, 'path');
    arco.setAttribute('d', `M ${punto(desde, RADIO_CUENTAS)} A ${RADIO_CUENTAS} ${RADIO_CUENTAS} 0 ${hasta - desde > 180 ? 1 : 0} 1 ${punto(hasta, RADIO_CUENTAS)}`);
    arco.dataset.cat = evento.categoria;
    arcos.append(arco);
  }

  const piezas = [];
  for (const dia of dias) {
    const lista = porDia[dia] ?? [];
    const cabeza = lista[0];
    const aDelDia = `${angulo(dia)}deg`;

    const boton = crear('button', {
      type: 'button',
      className: 'r-dia en-anillo',
      tabIndex: dia === estado.elegido ? 0 : -1,
      ariaPressed: String(dia === estado.elegido),
      ariaLabel: etiquetaDeDia(dia, lista.length),
      dataset: { dia },
    }, crear('i', { textContent: numeroDeDia(dia) }), crear('small', { textContent: formatear(dia, 'diaCorto').charAt(0) }));
    boton.style.setProperty('--a', aDelDia);
    boton.classList.toggle('es-hoy', dia === estado.hoy);
    boton.classList.toggle('con-evento', Boolean(cabeza));
    piezas.push(boton);

    // la foto de la cabeza de cartel, como una cuenta alrededor del anillo
    const url = cabeza && urlDeFoto(cabeza.evento);
    if (url && cabeza.numero === 1) {
      const cuenta = crear('button', {
        type: 'button',
        className: 'cuenta en-anillo',
        draggable: true,
        ariaLabel: `${cabeza.evento.titulo}, ${formatear(dia, 'largo')}`,
        dataset: { evento: cabeza.evento.id, cat: cabeza.evento.categoria, dia },
      }, crear('img', { src: url, alt: '' }));
      cuenta.style.setProperty('--a', aDelDia);
      cuenta.classList.toggle('del-dia', dia === estado.elegido);
      piezas.push(cuenta);
    }

    // un punto por evento, por dentro del anillo
    lista.slice(0, 4).forEach(({ evento }, k) => {
      const pepa = crear('span', { className: 'pepa en-anillo', dataset: { cat: evento.categoria } });
      pepa.style.setProperty('--a', `${angulo(dia) + (k - (Math.min(lista.length, 4) - 1) / 2) * paso * 0.24}deg`);
      piezas.push(pepa);
    });
  }
  anillo.replaceChildren(banda, arcos, ...piezas);
  pintarDisco(porDia[estado.elegido] ?? []);
}

/** El disco del centro y el panel: el día elegido */
function pintarDisco(lista) {
  const cabeza = lista[0];
  const url = cabeza && urlDeFoto(cabeza.evento);
  disco.dataset.dia = estado.elegido; // también es un destino para soltar
  if (cabeza) disco.dataset.cat = cabeza.evento.categoria;
  else delete disco.dataset.cat;
  disco.classList.toggle('sin-foto', !url);
  disco.dataset.inicial = cabeza ? cabeza.evento.titulo.charAt(0) : '';

  disco.replaceChildren(
    ...(url ? [crear('img', { src: url, alt: '' })] : []),
    crear('div', { className: 'disco-arriba' },
      crear('small', { textContent: formatear(estado.elegido, 'diaLargo') }),
      crear('b', { textContent: formatear(estado.elegido, 'diaYMes') })),
    crear('div', { className: 'disco-abajo' }, ...(cabeza
      ? [crear('i', { className: 'cinta', textContent: `${CATEGORIAS[cabeza.evento.categoria]} · ${plural(lista.length, 'evento')}` }),
        crear('b', { textContent: cabeza.evento.titulo }),
        crear('small', { textContent: cuando(cabeza) })]
      : [crear('b', { textContent: 'Día libre' }), crear('small', { textContent: 'Suelta aquí un evento o agrega uno.' })])),
  );

  diaPanel.dataset.dia = estado.elegido;
  diaTitulo.replaceChildren(crear('small', { textContent: formatear(estado.elegido, 'diaLargo').toUpperCase() }), formatear(estado.elegido, 'diaYMes'));
  diaLista.replaceChildren(...(lista.length ? lista.map((ocurrencia) => {
    const { evento } = ocurrencia;
    const foto = urlDeFoto(evento);
    return crear('li', {}, crear('button',
      { type: 'button', className: 'fila-evento', draggable: true, dataset: { evento: evento.id, cat: evento.categoria } },
      crear('span', { className: 'miniatura' }, foto ? crear('img', { src: foto, alt: '' }) : evento.titulo.charAt(0)),
      crear('span', {}, crear('b', { textContent: evento.titulo }), crear('span', { textContent: `${cuando(ocurrencia)} · ${CATEGORIAS[evento.categoria]}` }))));
  }) : [crear('li', { className: 'dia-vacio', textContent: 'Nada anotado este día.' })]));
}

navegarConTeclas(anillo);

anillo.addEventListener('click', (e) => {
  const boton = e.target.closest('.r-dia');
  if (boton) elegir(boton.dataset.dia, anillo);
});
// FIN PASO 11


// PASO 12: exportar a .ics
// .ics (iCalendar) es el formato que entienden Google Calendar, Outlook y el
// calendario del teléfono. Es texto: una línea por dato, con saltos \r\n.
// Se arma el texto, se mete en un Blob y se descarga con un enlace temporal.
// Se exporta lo que dejan ver las pulseras.

const compacta = (iso) => iso.replaceAll('-', ''); // '2026-12-24' → '20261224'

/** En el texto de .ics, la barra, el punto y coma y la coma llevan una barra antes */
const escaparICS = (texto) => texto.replace(/[\\;,]/g, (signo) => `\\${signo}`).replace(/\n/g, '\\n');

/** Las líneas de más de 75 caracteres se cortan y siguen en la próxima con un espacio */
function doblar(linea) {
  const partes = [];
  while (linea.length > 74) {
    partes.push(linea.slice(0, 74));
    linea = ` ${linea.slice(74)}`;
  }
  partes.push(linea);
  return partes.join('\r\n');
}

function aICS(eventos) {
  const sello = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, ''); // 20261130T172500Z
  const lineas = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//domina-js//Cartelera//ES', 'CALSCALE:GREGORIAN'];
  for (const evento of eventos) {
    lineas.push('BEGIN:VEVENT', `UID:${evento.id}@domina-js`, `DTSTAMP:${sello}`);
    if (evento.hora) {
      // sin zona horaria: el calendario lo pone a esa hora donde estés
      lineas.push(`DTSTART:${compacta(evento.inicio)}T${evento.hora.replace(':', '')}00`, 'DURATION:PT1H');
    } else {
      // de todo el día: el final es el día siguiente al último, y no se incluye
      lineas.push(`DTSTART;VALUE=DATE:${compacta(evento.inicio)}`, `DTEND;VALUE=DATE:${compacta(sumarDias(evento.fin, 1))}`);
    }
    lineas.push(`SUMMARY:${escaparICS(evento.titulo)}`, `CATEGORIES:${CATEGORIAS[evento.categoria]}`, 'END:VEVENT');
  }
  lineas.push('END:VCALENDAR');
  return `${lineas.map(doblar).join('\r\n')}\r\n`;
}

function descargar(texto, nombre) {
  const archivo = new Blob([texto], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(archivo);
  const enlace = crear('a', { href: url, download: nombre });
  enlace.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000); // liberar la memoria cuando ya empezó la descarga
}

$('#exportar').addEventListener('click', () => {
  const visibles = estado.eventos
    .filter((evento) => !estado.ocultas.has(evento.categoria))
    .toSorted((a, b) => a.inicio.localeCompare(b.inicio));
  descargar(aICS(visibles), 'cartelera.ics');
  anunciar(`Se descargó cartelera.ics con ${plural(visibles.length, 'evento')}.`);
});
// FIN PASO 12


// ARRANQUE (desde el PASO 5): lo primero que corre al abrir la página
arrancar();
