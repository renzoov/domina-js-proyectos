// ─────────────────────────────────────────────────────────────
// Control de gastos con reactividad propia: Gastos del viaje
// Proyecto 10 de domina-js: https://domina-js.pages.dev/proyectos
//
// El código va en el orden en que se construye en la guía.
// Cada parte empieza con «PASO n» y termina con «FIN PASO n».
// Una línea que termina en «// PASO n» se agrega más tarde, en ese paso,
// dentro de código que ya estaba escrito.
// ─────────────────────────────────────────────────────────────

'use strict'; // modo estricto: escribir en un objeto congelado da error en vez de fallar callado


// PASO 1: los datos fijos, los formatos y los elementos
// Las categorías tienen su tope en soles, y la suma de los topes es el
// presupuesto del viaje. Las monedas se convierten a soles con una tasa:
// cuántos soles vale una unidad. Las fechas van como texto 'AAAA-MM-DD'.

const CATEGORIAS = {
  alojamiento: { nombre: 'Alojamiento', tope: 1100 },
  comida: { nombre: 'Comida', tope: 450 },
  paseos: { nombre: 'Paseos', tope: 250 },
  cultura: { nombre: 'Cultura', tope: 200 },
  transporte: { nombre: 'Transporte', tope: 200 },
};
const PRESUPUESTO = 2200;
const MONEDAS = ['PEN', 'MXN', 'EUR', 'USD'];
const TASAS_FIJAS = { PEN: 1, MXN: 0.19, EUR: 4.05, USD: 3.72 }; // el plan B, sin internet

const TRAMOS = [
  { clave: 'lima', ciudad: 'Lima', desde: '2026-03-02', hasta: '2026-03-03', foto: 'fotos/lima.jpg' },
  { clave: 'cdmx', ciudad: 'Ciudad de México', desde: '2026-03-04', hasta: '2026-03-07', foto: 'fotos/cdmx.jpg' },
  { clave: 'madrid', ciudad: 'Madrid', desde: '2026-03-08', hasta: '2026-03-11', foto: 'fotos/madrid.jpg' },
];

// fecha, concepto, categoría, moneda, monto y foto
const EJEMPLOS = [
  ['2026-03-02', 'Ceviche en Barranco', 'comida', 'PEN', 48, 'ceviche'],
  ['2026-03-02', 'Pisco sour', 'comida', 'PEN', 28, 'pisco-sour'],
  ['2026-03-03', 'Taxi al aeropuerto', 'transporte', 'PEN', 45, 'taxi'],
  ['2026-03-03', 'Lomo saltado', 'comida', 'PEN', 42, 'lomo-saltado'],
  ['2026-03-04', 'Tacos al pastor', 'comida', 'MXN', 120, 'tacos'],
  ['2026-03-04', 'Entrada a Teotihuacán', 'cultura', 'MXN', 100, 'teotihuacan'],
  ['2026-03-05', 'Trajinera en Xochimilco', 'paseos', 'MXN', 600, 'xochimilco'],
  ['2026-03-05', 'Mole poblano', 'comida', 'MXN', 260, 'mole'],
  ['2026-03-06', 'Palacio de Bellas Artes', 'cultura', 'MXN', 90, 'bellas-artes'],
  ['2026-03-08', 'Metro de Madrid, 10 viajes', 'transporte', 'EUR', 12.2, 'metro-madrid'],
  ['2026-03-08', 'Bocadillo de calamares', 'comida', 'EUR', 4.5, 'bocadillo'],
  ['2026-03-09', 'Museo del Prado', 'cultura', 'EUR', 15, 'prado'],
  ['2026-03-09', 'Chocolate con churros', 'comida', 'EUR', 6.8, 'churros'],
  ['2026-03-10', 'Mercado de San Miguel', 'comida', 'EUR', 23.4, 'san-miguel'],
  ['2026-03-10', 'Hotel en Gran Vía, 3 noches', 'alojamiento', 'EUR', 312, 'gran-via'],
  ['2026-03-11', 'Café y croissant', 'comida', 'EUR', 5.2, 'croissant'],
];

/** Intl escribe los montos: dinero(1920.66) → 'S/ 1,920.66', dinero(312, 'EUR') → '€ 312.00' */
const formatosDeDinero = new Map();
function dinero(monto, moneda = 'PEN') {
  if (!formatosDeDinero.has(moneda)) {
    formatosDeDinero.set(moneda, new Intl.NumberFormat('es-PE', { style: 'currency', currency: moneda, currencyDisplay: 'narrowSymbol' }));
  }
  return formatosDeDinero.get(moneda).format(monto);
}
const porciento = new Intl.NumberFormat('es-PE', { style: 'percent', maximumFractionDigits: 0 });
const porcientoFino = new Intl.NumberFormat('es-PE', { style: 'percent', minimumFractionDigits: 1, maximumFractionDigits: 1 });
const formatoDia = new Intl.DateTimeFormat('es-PE', { day: 'numeric', month: 'short', timeZone: 'UTC' });
/** '2026-03-10' → '10 mar' */
const diaYMes = (iso) => formatoDia.format(new Date(`${iso}T00:00Z`)).replace('.', '');

const $ = (selector) => document.querySelector(selector);
const deshacerBoton = $('#deshacer');
const deshacerCuenta = $('#deshacer-cuenta');
const archivoCSV = $('#archivo-csv');
const botonesVista = document.querySelectorAll('[data-vista]');
const vistaBillete = $('#vista-billete');
const vistaMetro = $('#vista-metro');
const anillo = $('#anillo');
const anilloTexto = $('#anillo-texto');
const porcentajeTexto = $('#porcentaje');
const totalNumero = $('#total');
const presupuestoTexto = $('#presupuesto');
const medidor = $('#medidor');
const micro = $('#micro');
const leyenda = $('#leyenda');
const tasasBillete = $('#tasas');
const serie = $('#serie');
const filtros = $('#filtros');
const buscar = $('#buscar');
const tramoSelect = $('#tramo');
const chipsCategorias = $('#chips-categorias');
const chipsMonedas = $('#chips-monedas');
const resultado = $('#resultado');
const ordenSelect = $('#orden');
const quitarFiltros = $('#quitar-filtros');
const sellos = $('#sellos');
const plano = $('#plano');
const aviso = $('#aviso');
const lineas = $('#lineas');
const metroTotal = $('#m-total');
const metroBarra = $('#m-barra');
const metroMarca = $('#m-marca');
const metroMeta = $('#m-meta');
const metroTasas = $('#m-tasas');
const lugarFiltros = $('#lugar-filtros');
const tabla = $('#tabla');
const anuncio = $('#anuncio');
const dialogo = $('#dialogo');
const formulario = $('#formulario');
const campos = formulario.elements;
const dialogoTitulo = $('#dialogo-titulo');
const equivale = $('#equivale');
const elegirCategoria = $('#elegir-categoria');
const botonEliminar = $('#eliminar');
const fotoVista = $('#foto-vista');
const fotoArchivo = $('#foto-archivo');
const fotoQuitar = $('#foto-quitar');
const plantillaSello = $('#plantilla-sello');
const plantillaFila = $('#plantilla-fila');

/** Crea un elemento con sus propiedades (y su dataset) y le agrega sus hijos */
function crear(etiqueta, { dataset, ...propiedades } = {}, ...hijos) {
  const elemento = document.createElement(etiqueta);
  Object.assign(elemento, propiedades);
  Object.assign(elemento.dataset, dataset);
  elemento.append(...hijos);
  return elemento;
}

const plural = (n, palabra) => `${n} ${palabra}${n === 1 ? '' : 's'}`;

/** La foto de un gasto: la suya o, si no tiene, la de su categoría */
const fotoDe = (gasto) => gasto.foto ?? `fotos/categoria-${gasto.categoria}.jpg`;

function anunciar(texto) {
  anuncio.textContent = texto;
}
// FIN PASO 1


// PASO 2: un objeto reactivo, con Proxy y Reflect
// Un Proxy envuelve un objeto y deja interceptar lo que se le hace: leer
// (get), escribir (set), borrar (deleteProperty) o listar sus claves
// (ownKeys). Cada trampa hace lo normal con Reflect, que tiene un método
// por cada operación, y además avisa. Los objetos de adentro se envuelven
// recién cuando alguien los lee, y cada objeto tiene un solo Proxy.

const CRUDO = Symbol('crudo');     // leer proxy[CRUDO] devuelve el objeto de verdad
const ITERAR = Symbol('iterar');   // una «clave» para quien recorre todas las claves
const proxies = new WeakMap();     // objeto → su Proxy

const esObjeto = (valor) => typeof valor === 'object' && valor !== null;

/** El objeto de verdad detrás de un Proxy (o el mismo valor, si no es uno) */
const crudo = (valor) => (esObjeto(valor) && valor[CRUDO]) || valor;

/** Lo que se guarda adentro nunca es un Proxy: así structuredClone puede copiarlo */
const sinProxies = (valor) => (Array.isArray(valor) ? valor.map(crudo) : crudo(valor));

function reactivo(objeto) {
  // Un objeto congelado no se envuelve: un Proxy no puede devolver otra cosa
  // en lugar de una propiedad que no se puede cambiar
  if (!esObjeto(objeto) || Object.isFrozen(objeto)) return objeto;
  if (proxies.has(objeto)) return proxies.get(objeto);

  const proxy = new Proxy(objeto, {
    get(objetivo, clave, receptor) {
      if (clave === CRUDO) return objetivo;
      rastrear(objetivo, clave); // PASO 3
      return reactivo(Reflect.get(objetivo, clave, receptor));
    },
    set(objetivo, clave, valor, receptor) {
      const nueva = !Object.hasOwn(objetivo, clave);
      const antes = objetivo[clave];
      const ok = Reflect.set(objetivo, clave, sinProxies(valor), receptor);
      if (nueva || antes !== crudo(valor)) avisar(objetivo, clave, nueva); // PASO 3
      return ok;
    },
    deleteProperty(objetivo, clave) {
      const ok = Reflect.deleteProperty(objetivo, clave);
      avisar(objetivo, clave, true); // PASO 3
      return ok;
    },
    ownKeys(objetivo) {
      rastrear(objetivo, ITERAR); // PASO 3
      return Reflect.ownKeys(objetivo);
    },
  });
  proxies.set(objeto, proxy);
  return proxy;
}
// FIN PASO 2


// PASO 3: los efectos, y redibujar una sola vez con queueMicrotask
// Un efecto es una función que lee el estado y pinta algo. Mientras corre,
// cada lectura queda anotada: qué objeto y qué clave leyó. Cuando una de
// esas claves cambia, el efecto vuelve a correr. No corre al instante:
// queueMicrotask lo deja para cuando termine el código de ahora, así diez
// cambios seguidos dan un solo redibujo.

const dependencias = new WeakMap(); // objeto → Map(clave → Set de efectos)
const pendientes = new Set();       // los efectos que tienen que volver a correr
let efectoActual = null;            // el efecto que está corriendo ahora
let programado = false;             // ¿ya hay una microtarea esperando?
let redibujos = 0;                  // cuántas veces corrieron los efectos (para mirar en la consola)

function rastrear(objetivo, clave) {
  if (!efectoActual) return; // una lectura fuera de un efecto no se anota
  let claves = dependencias.get(objetivo);
  if (!claves) dependencias.set(objetivo, (claves = new Map()));
  let efectos = claves.get(clave);
  if (!efectos) claves.set(clave, (efectos = new Set()));
  efectos.add(efectoActual);
}

function avisar(objetivo, clave, cambiaLaForma = false) {
  const claves = dependencias.get(objetivo);
  if (!claves) return;
  for (const efecto of claves.get(clave) ?? []) pendientes.add(efecto);
  if (cambiaLaForma) {
    // agregar o borrar una clave también le importa a quien recorre todas
    for (const efecto of claves.get(ITERAR) ?? []) pendientes.add(efecto);
    // y en un array, una posición nueva cambia su length sin pasar por set:
    // push(x) escribe gastos[16] y el array solo ya tiene length 17
    if (Array.isArray(objetivo)) for (const efecto of claves.get('length') ?? []) pendientes.add(efecto);
  }
  if (pendientes.size && !programado) {
    programado = true;
    queueMicrotask(correrPendientes);
  }
}

function correrPendientes() {
  programado = false;
  const lista = [...pendientes];
  pendientes.clear();
  for (const efecto of lista) efecto();
}

function efecto(fn) {
  const correr = () => {
    const anterior = efectoActual;
    efectoActual = correr;
    redibujos++;
    try {
      fn();
    } finally {
      efectoActual = anterior;
    }
  };
  correr();
  return correr;
}
// FIN PASO 3


// PASO 4: el estado, un descriptor y localStorage
// Cada gasto guarda su monto en su moneda. Lo que vale en soles depende de
// la tasa del día, así que no se guarda: es un getter que se calcula al
// leerlo. Object.defineProperty lo agrega con enumerable: false, y así no
// aparece en JSON.stringify, ni en Object.keys, ni en structuredClone.

const CLAVE = 'gastos-del-viaje';

function prepararGasto(gasto) {
  Object.defineProperty(gasto, 'enSoles', {
    get() {
      return this.monto * (estado.tasas[this.moneda] ?? 0);
    },
    enumerable: false,  // no se lista ni se copia
    configurable: true, // se puede volver a definir
  });
  return gasto;
}

function ejemplos() {
  return EJEMPLOS.map(([fecha, concepto, categoria, moneda, monto, foto]) => ({
    id: crypto.randomUUID(), fecha, concepto, categoria, moneda, monto, foto: `fotos/${foto}.jpg`,
  }));
}

function leerGastos() {
  try {
    const guardados = JSON.parse(localStorage.getItem(CLAVE));
    if (Array.isArray(guardados)) return guardados;
  } catch {
    // sin localStorage, o con algo roto adentro: los ejemplos
  }
  return ejemplos();
}

const estado = reactivo({
  gastos: leerGastos().map(prepararGasto),
  tasas: { ...TASAS_FIJAS },
  tasasFecha: null, // cuándo se trajeron las tasas (null: son las fijas)
  filtros: { texto: '', tramo: 'todo', categorias: [], monedas: [] },
  orden: 'reciente',
  vista: 'billete',
  historial: [],
});

/** Un efecto: cada vez que cambia algún gasto, se guardan todos */
function guardarGastos() {
  const texto = JSON.stringify(estado.gastos); // leerlo entero lo anota todo
  try {
    localStorage.setItem(CLAVE, texto);
  } catch {
    // si no se puede guardar, la app sigue funcionando
  }
}
// FIN PASO 4


// PASO 5: las tasas de cambio, con fetch y una caché
// open.er-api.com da las tasas del día, gratis y sin clave. Se guardan en
// localStorage con la hora: durante 12 horas no se vuelven a pedir. Sin
// internet, quedan las últimas guardadas o, si no hay, las fijas.

const API_TASAS = 'https://open.er-api.com/v6/latest/PEN';
const CLAVE_TASAS = 'gastos-del-viaje:tasas';
const VIGENCIA = 12 * 60 * 60 * 1000; // 12 horas, en milisegundos

function leerTasasGuardadas() {
  try {
    return JSON.parse(localStorage.getItem(CLAVE_TASAS));
  } catch {
    return null;
  }
}

async function cargarTasas() {
  const guardadas = leerTasasGuardadas();
  if (guardadas) {
    estado.tasas = guardadas.tasas;
    estado.tasasFecha = guardadas.fecha;
    if (Date.now() - guardadas.fecha < VIGENCIA) return; // la caché todavía sirve
  }
  try {
    const respuesta = await fetch(API_TASAS, { signal: AbortSignal.timeout(8000) });
    if (!respuesta.ok) throw new Error(`La API respondió con el código ${respuesta.status}`);
    const { rates } = await respuesta.json();
    // la API dice cuántos dólares vale un sol; aquí se quiere al revés: cuántos soles vale un dólar
    const tasas = Object.fromEntries(MONEDAS.map((moneda) => [moneda, moneda === 'PEN' ? 1 : 1 / rates[moneda]]));
    const fecha = Date.now();
    try {
      localStorage.setItem(CLAVE_TASAS, JSON.stringify({ tasas, fecha }));
    } catch {
      // sin caché: la próxima vez se vuelven a pedir
    }
    estado.tasas = tasas;
    estado.tasasFecha = fecha;
  } catch (error) {
    console.warn('No se pudieron traer las tasas de cambio:', error);
  }
}

const relativo = new Intl.RelativeTimeFormat('es', { numeric: 'auto' });

/** 'hace 2 horas', 'hace 5 minutos', 'ahora' */
function hace(fecha) {
  const minutos = Math.round((fecha - Date.now()) / 60000);
  if (minutos === 0) return 'hace un momento';
  if (Math.abs(minutos) < 60) return relativo.format(minutos, 'minute');
  return relativo.format(Math.round(minutos / 60), 'hour');
}

/** Un efecto: las tasas, en el billete y en el panel del metro */
function pintarTasas() {
  const { tasas, tasasFecha } = estado;
  for (const lugar of [tasasBillete, metroTasas]) {
    const origen = tasasFecha
      ? crear('span', { textContent: `Tasas guardadas ${hace(tasasFecha)}` })
      : crear('span', { className: 'fijas', textContent: 'Tasas fijas (sin conexión)' });
    lugar.replaceChildren(origen, ...MONEDAS.filter((m) => m !== 'PEN').map((moneda) =>
      crear('span', { className: 'tasa' }, `1 ${moneda} = `, crear('em', { textContent: dinero(tasas[moneda]) }))));
    lugar.insertAdjacentHTML('afterbegin', '<svg class="icono" aria-hidden="true"><use href="#i-recarga" /></svg>');
  }
}
// FIN PASO 5


// PASO 6: el resumen, con Object.groupBy
// Object.groupBy reparte los gastos por categoría. Cada categoría suma sus
// soles y se compara con su tope. El total se escribe en tres partes con
// formatToParts: el símbolo, los enteros y los centavos, cada uno a su tamaño.

function totales(gastos = estado.gastos) {
  const porCategoria = Object.groupBy(gastos, (gasto) => gasto.categoria);
  const categorias = Object.entries(CATEGORIAS).map(([clave, { nombre, tope }], i) => {
    const suma = (porCategoria[clave] ?? []).reduce((total, gasto) => total + gasto.enSoles, 0);
    return { clave, nombre, tope, numero: i + 1, suma, exceso: Math.max(0, suma - tope), gastos: porCategoria[clave] ?? [] };
  });
  return { total: categorias.reduce((total, categoria) => total + categoria.suma, 0), categorias };
}

/** El total en tres partes: <small>S/</small>1,920<span>.66</span> */
function totalEnPartes(total) {
  const partes = formatosDeDinero.get('PEN').formatToParts(total);
  const juntar = (...tipos) => partes.filter((p) => tipos.includes(p.type)).map((p) => p.value).join('');
  return [crear('small', { textContent: juntar('currency') }), juntar('integer', 'group'), crear('span', { textContent: juntar('decimal', 'fraction') })];
}

/** Un efecto: el billete de arriba */
function pintarResumen() {
  const { total, categorias } = totales();
  const parte = total / PRESUPUESTO;
  const pasado = total > PRESUPUESTO;

  totalNumero.replaceChildren(...totalEnPartes(total));
  porcentajeTexto.textContent = porciento.format(parte);
  anilloTexto.classList.toggle('pasado', pasado);
  presupuestoTexto.replaceChildren('de un presupuesto de ', crear('b', { textContent: dinero(PRESUPUESTO) }),
    pasado ? ' · te pasaste por ' : ' · quedan ', crear('b', { className: pasado ? 'pasado' : '', textContent: dinero(Math.abs(PRESUPUESTO - total)) }));
  medidor.style.width = `${Math.min(parte, 1) * 100}%`;
  medidor.classList.toggle('pasado', pasado);

  const monedas = [...new Set(estado.gastos.map((gasto) => gasto.moneda))];
  micro.replaceChildren(crear('b', { textContent: estado.gastos.length }), ' GASTOS · ', crear('b', { textContent: monedas.length }), ` MONEDAS · ${monedas.join(' · ')}`);
  serie.textContent = String(Math.round(total)).padStart(7, '0');

  leyenda.replaceChildren(...categorias.map((c) => {
    const escala = Math.max(c.tope, c.suma);
    const item = crear('li', { className: c.exceso ? 'pasado' : '', dataset: { cat: c.clave } },
      crear('span', { className: 'nombre' }, crear('i', { className: 'rombo' }), c.nombre),
      crear('span', { className: 'pc', textContent: porcientoFino.format(total ? c.suma / total : 0) }),
      crear('span', { className: 'valor', textContent: dinero(c.suma) }),
      crear('span', { className: 'tope', title: `Tope: ${dinero(c.tope)}` },
        crear('b', { style: `width:${((c.suma - c.exceso) / escala) * 100}%` }),
        ...(c.exceso ? [crear('b', { className: 'exceso', style: `width:${(c.exceso / escala) * 100}%` })] : [])));
    if (c.exceso) {
      const alerta = crear('span', { className: 'alerta' }, `Excedido por ${dinero(c.exceso)} · tope ${dinero(c.tope)}`);
      alerta.insertAdjacentHTML('afterbegin', '<svg class="icono" aria-hidden="true"><use href="#i-alerta" /></svg>');
      item.append(alerta);
    }
    return item;
  }));

  pintarAnillo(categorias, total); // PASO 7
  pintarPanelMetro(total, monedas); // PASO 12
}
// FIN PASO 6


// PASO 7: el anillo guilloché, en SVG
// El anillo es el gráfico: cada categoría ocupa un arco proporcional a lo
// que gastó dentro del presupuesto. Cada arco no es una línea sino cuatro
// ondas cruzadas, como las de un billete. Una onda es un camino de puntos
// alrededor del círculo cuyo radio sube y baja con un seno.

const SVG = 'http://www.w3.org/2000/svg';

/** Crea un elemento SVG: los atributos van con setAttribute */
function svg(etiqueta, atributos = {}, ...hijos) {
  const elemento = document.createElementNS(SVG, etiqueta);
  for (const [nombre, valor] of Object.entries(atributos)) elemento.setAttribute(nombre, valor);
  elemento.append(...hijos);
  return elemento;
}

/** Un punto del círculo: 0° arriba y en el sentido del reloj */
function punto(grados, radio) {
  const radianes = (grados * Math.PI) / 180;
  return [radio * Math.sin(radianes), -radio * Math.cos(radianes)];
}

/** Una onda entre dos ángulos: el radio oscila 9 unidades alrededor de 118 */
function onda(desde, hasta, fase) {
  const puntos = [];
  for (let grados = desde; grados <= hasta; grados += 1) {
    const radio = 118 + 9 * Math.sin(((grados * 18 + fase) * Math.PI) / 180);
    puntos.push(punto(grados, radio).map((n) => n.toFixed(1)).join(' '));
  }
  return `M ${puntos.join(' L ')}`;
}

function pintarAnillo(categorias, total) {
  const escala = 360 / Math.max(PRESUPUESTO, total); // grados por sol
  const tramos = [];
  let inicio = 0;
  for (const c of categorias) {
    const normal = (c.suma - c.exceso) * escala;
    if (normal > 0.5) tramos.push({ desde: inicio, hasta: inicio + normal, clase: '', cat: c.clave });
    inicio += normal;
    if (c.exceso) {
      tramos.push({ desde: inicio, hasta: inicio + c.exceso * escala, clase: 'exceso', cat: c.clave });
      inicio += c.exceso * escala;
    }
  }
  if (inicio < 359.5) tramos.push({ desde: inicio, hasta: 360, clase: 'vacio' });

  const guardas = svg('g', {}, svg('circle', { class: 'guarda', r: 98 }), svg('circle', { class: 'guarda', r: 140 }), svg('circle', { class: 'guarda', r: 102 }));
  const marcas = svg('g', { class: 'marcas' });
  for (let grados = 0; grados < 360; grados += 5) {
    const [x1, y1] = punto(grados, 133);
    const [x2, y2] = punto(grados, grados % 45 ? 136 : 139);
    marcas.append(svg('line', { x1, y1, x2, y2 }));
  }
  const ondas = tramos.flatMap((tramo, i) => [0, 90, 180, 270].map((fase) =>
    svg('path', {
      d: onda(tramo.desde, tramo.hasta, fase),
      class: `onda trazo ${tramo.clase}`,
      pathLength: 1,
      style: `--i:${i}`,
      ...(tramo.cat ? { 'data-cat': tramo.cat } : {}),
    })));
  anillo.replaceChildren(guardas, marcas, ...ondas);
}
// FIN PASO 7


// PASO 8: los sellos, ordenados sin mutar
// Cada gasto es un sello con su foto, hecho con un <template>. El orden sale
// de toSorted, que ordena una copia: sort() cambiaría el array del estado y
// dispararía todos los efectos que lo leen.

const ORDENES = {
  reciente: (a, b) => b.fecha.localeCompare(a.fecha),
  mayor: (a, b) => b.enSoles - a.enSoles,
  menor: (a, b) => a.enSoles - b.enSoles,
  nombre: (a, b) => a.concepto.localeCompare(b.concepto, 'es'),
};

/** Los gastos que se ven: filtrados y ordenados */
function visibles() {
  let lista = estado.gastos;
  lista = lista.filter(filtroActual()); // PASO 9
  return lista.toSorted(ORDENES[estado.orden]);
}

/** El código del sello: las iniciales y la fecha, como 'GV0310' */
function codigo(gasto) {
  const iniciales = gasto.concepto.split(/\s+/).filter((palabra) => palabra.length > 2).slice(0, 2).map((palabra) => palabra[0]).join('');
  return `${iniciales.toUpperCase().padEnd(2, 'X')}${gasto.fecha.slice(5, 7)}${gasto.fecha.slice(8)}`;
}

/** El gasto más grande de cada categoría pasada de su tope: id → exceso */
function sellosExcedidos() {
  const marcados = new Map();
  for (const c of totales().categorias) {
    if (!c.exceso) continue;
    const mayor = c.gastos.toSorted(ORDENES.mayor)[0];
    marcados.set(mayor.id, c.exceso);
  }
  return marcados;
}

/** La original de un gasto: <em>EUR</em> € 312.00 */
const original = (gasto) => [crear('em', { textContent: gasto.moneda }), dinero(gasto.monto, gasto.moneda)];

function crearSello(gasto, i, exceso) {
  const item = plantillaSello.content.firstElementChild.cloneNode(true);
  item.dataset.cat = gasto.categoria;
  item.style.setProperty('--i', i);
  const boton = item.querySelector('[data-gasto]');
  boton.dataset.gasto = gasto.id;
  boton.ariaLabel = `${gasto.concepto}, ${dinero(gasto.enSoles)}. Editar`;
  const foto = item.querySelector('.sello-foto');
  item.querySelector('[data-foto]').src = fotoDe(gasto);
  item.querySelector('[data-serie]').textContent = `Nº ${codigo(gasto)}`;
  item.querySelector('[data-meta]').textContent = `${CATEGORIAS[gasto.categoria].nombre} · ${diaYMes(gasto.fecha)}`;
  item.querySelector('[data-concepto]').textContent = gasto.concepto;
  item.querySelector('[data-original]').append(...original(gasto));
  item.querySelector('[data-soles]').textContent = dinero(gasto.enSoles);
  if (exceso) {
    item.classList.add('pasado');
    foto.append(crear('span', { className: 'excede' }, crear('b', { textContent: 'EXCEDE' }), crear('i', { textContent: `+ ${dinero(exceso)}` })));
  }
  return item;
}

/** Un efecto: los sellos de la vista Billete */
function pintarSellos() {
  if (estado.vista !== 'billete') return;
  const lista = visibles();
  const excedidos = sellosExcedidos();
  sellos.replaceChildren(...(lista.length
    ? lista.map((gasto, i) => crearSello(gasto, i, excedidos.get(gasto.id)))
    : [crear('li', { className: 'vacio', textContent: 'Ningún gasto cumple con estos filtros.' })]));
}

ordenSelect.addEventListener('change', () => {
  estado.orden = ordenSelect.value;
});
// FIN PASO 8


// PASO 9: filtros que se combinan, con currificación
// Cada filtro es una función que recibe su configuración y devuelve OTRA
// función, que recibe un gasto y dice si pasa: porMonedas(['EUR']) es «pasa
// si es en euros». todos(...) las compone en una sola, que pasa si pasan
// todas. Agregar un filtro nuevo es escribir una función más.

const normalizar = (texto) => texto.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

const porTexto = (texto) => {
  const buscado = normalizar(texto.trim());
  return (gasto) => normalizar(gasto.concepto).includes(buscado);
};
const porTramo = (clave) => {
  const tramo = TRAMOS.find((t) => t.clave === clave);
  return (gasto) => !tramo || (gasto.fecha >= tramo.desde && gasto.fecha <= tramo.hasta);
};
const porCategorias = (categorias) => (gasto) => categorias.length === 0 || categorias.includes(gasto.categoria);
const porMonedas = (monedas) => (gasto) => monedas.length === 0 || monedas.includes(gasto.moneda);

/** Compone filtros: el gasto pasa si pasa todos */
const todos = (...pruebas) => (gasto) => pruebas.every((prueba) => prueba(gasto));

function filtroActual() {
  const { texto, tramo, categorias, monedas } = estado.filtros;
  return todos(porTexto(texto), porTramo(tramo), porCategorias(categorias), porMonedas(monedas));
}

/** Agrega el valor si no está, o lo quita si está: siempre un array nuevo */
const alternar = (lista, valor) => (lista.includes(valor) ? lista.filter((v) => v !== valor) : [...lista, valor]);

const hayFiltros = () => {
  const { texto, tramo, categorias, monedas } = estado.filtros;
  return Boolean(texto.trim() || tramo !== 'todo' || categorias.length || monedas.length);
};

/** Un efecto: los chips, el resultado y los campos de los filtros */
function pintarFiltros() {
  const { filtros: f, gastos } = estado;
  const porCategoria = Object.groupBy(gastos, (gasto) => gasto.categoria);
  chipsCategorias.replaceChildren(...Object.entries(CATEGORIAS).map(([clave, { nombre }]) =>
    crear('button', { type: 'button', className: 'chip', ariaPressed: String(f.categorias.includes(clave)), dataset: { cat: clave, filtroCategoria: clave } },
      crear('i', { className: 'rombo' }), nombre, crear('span', { className: 'cuenta', textContent: porCategoria[clave]?.length ?? 0 }))));
  chipsMonedas.replaceChildren(...MONEDAS.map((moneda) =>
    crear('button', { type: 'button', className: 'chip', ariaPressed: String(f.monedas.includes(moneda)), textContent: moneda, dataset: { filtroMoneda: moneda } })));

  const lista = visibles();
  const suma = lista.reduce((total, gasto) => total + gasto.enSoles, 0);
  resultado.replaceChildren(crear('b', { textContent: lista.length }), ` ${lista.length === 1 ? 'gasto' : 'gastos'} · `, crear('b', { textContent: dinero(suma) }));
  quitarFiltros.hidden = !hayFiltros();
  if (buscar.value !== f.texto) buscar.value = f.texto;
  tramoSelect.value = f.tramo;
  ordenSelect.value = estado.orden;
}

for (const tramo of TRAMOS) {
  tramoSelect.append(new Option(`${tramo.ciudad} (${diaYMes(tramo.desde)} – ${diaYMes(tramo.hasta)})`, tramo.clave));
}

buscar.addEventListener('input', () => {
  estado.filtros.texto = buscar.value;
});
tramoSelect.addEventListener('change', () => {
  estado.filtros.tramo = tramoSelect.value;
});
filtros.addEventListener('click', (e) => {
  const categoria = e.target.closest('[data-filtro-categoria]')?.dataset.filtroCategoria;
  const moneda = e.target.closest('[data-filtro-moneda]')?.dataset.filtroMoneda;
  if (categoria) estado.filtros.categorias = alternar(estado.filtros.categorias, categoria);
  if (moneda) estado.filtros.monedas = alternar(estado.filtros.monedas, moneda);
});
quitarFiltros.addEventListener('click', () => {
  estado.filtros = { texto: '', tramo: 'todo', categorias: [], monedas: [] };
  buscar.focus();
});
// FIN PASO 9


// PASO 10: deshacer, con structuredClone y Object.freeze
// Antes de cada cambio, recordar() guarda una copia profunda de los gastos:
// structuredClone copia el objeto de verdad (un Proxy no se puede copiar).
// En desarrollo, la copia se congela con Object.freeze: si algún código
// intenta cambiarla por error, el modo estricto lo avisa con un TypeError.

const DESARROLLO = location.protocol === 'file:' || ['localhost', '127.0.0.1'].includes(location.hostname);
const LIMITE_HISTORIAL = 30;

/** Congela un objeto y todo lo que tiene adentro (solo en desarrollo) */
function congelar(valor) {
  if (!DESARROLLO || !esObjeto(valor)) return valor;
  for (const adentro of Object.values(valor)) congelar(adentro);
  return Object.freeze(valor);
}

function recordar() {
  const copia = structuredClone(crudo(estado.gastos));
  estado.historial = [...estado.historial, congelar(copia)].slice(-LIMITE_HISTORIAL);
}

function deshacer() {
  const anterior = estado.historial.at(-1);
  if (!anterior) return;
  estado.historial = estado.historial.slice(0, -1);
  // una copia de la copia: la del historial está congelada, y esta se va a poder editar
  estado.gastos = structuredClone(crudo(anterior)).map(prepararGasto);
  anunciar('Se deshizo el último cambio.');
}

/** Un efecto: el botón Deshacer y su contador */
function pintarDeshacer() {
  const cuantos = estado.historial.length;
  deshacerCuenta.textContent = cuantos;
  deshacerBoton.disabled = cuantos === 0;
}

deshacerBoton.addEventListener('click', deshacer);

// Ctrl + Z (o Cmd + Z), salvo mientras se escribe en un campo
document.addEventListener('keydown', (e) => {
  if (e.key.toLowerCase() !== 'z' || !(e.ctrlKey || e.metaKey) || e.shiftKey) return;
  if (e.target.closest('input, select, textarea, dialog')) return;
  e.preventDefault();
  deshacer();
});
// FIN PASO 10


// PASO 11: agregar, editar y borrar, en un <dialog>
// El formulario es el mismo para agregar y para editar. Al editar,
// Object.assign cambia varias propiedades del gasto: son varios avisos,
// pero los efectos corren una sola vez, gracias a queueMicrotask.
// La fecha se escribe como día/mes/año. La foto es opcional: si no eliges
// una, el gasto lleva la de su categoría.

let editando = null;    // el gasto abierto en el formulario (null: uno nuevo)
let fotoElegida = null; // la foto del formulario (null: la de la categoría)

for (const moneda of MONEDAS) campos.moneda.append(new Option(moneda, moneda));
elegirCategoria.append(...Object.entries(CATEGORIAS).map(([clave, { nombre }], i) =>
  crear('label', { dataset: { cat: clave } },
    crear('input', { type: 'radio', name: 'categoria', value: clave, required: i === 0 }),
    crear('span', {}, crear('i', { className: 'rombo' }), nombre))));

/** '2026-03-10' → '10/03/2026' */
function aDiaMesAño(iso) {
  const [año, mes, dia] = iso.split('-');
  return `${dia}/${mes}/${año}`;
}

/** '10/03/2026' → '2026-03-10', o null si no es una fecha que exista */
function deDiaMesAño(texto) {
  const partes = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(texto.trim());
  if (!partes) return null;
  const [dia, mes, año] = partes.slice(1).map(Number);
  const diasDelMes = new Date(Date.UTC(año, mes, 0)).getUTCDate();
  if (mes < 1 || mes > 12 || dia < 1 || dia > diasDelMes) return null;
  return `${año}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;
}

function abrirFormulario(gasto = null) {
  editando = gasto;
  formulario.reset();
  dialogoTitulo.textContent = gasto ? 'Editar gasto' : 'Agregar gasto';
  botonEliminar.hidden = !gasto;
  const ultimo = estado.gastos.toSorted(ORDENES.reciente)[0];
  campos.concepto.value = gasto?.concepto ?? '';
  campos.fecha.value = aDiaMesAño(gasto?.fecha ?? ultimo?.fecha ?? new Date().toISOString().slice(0, 10));
  campos.moneda.value = gasto?.moneda ?? ultimo?.moneda ?? 'PEN';
  campos.monto.value = gasto?.monto ?? '';
  campos.categoria.value = gasto?.categoria ?? 'comida';
  fotoElegida = gasto?.foto ?? null;
  actualizarFormulario();
  dialogo.showModal();
}

/** La fecha, el color de la categoría y cuánto es en soles */
function actualizarFormulario() {
  campos.fecha.setCustomValidity(deDiaMesAño(campos.fecha.value) ? '' : 'Escribe la fecha como día/mes/año, por ejemplo 10/03/2026.');
  formulario.dataset.cat = campos.categoria.value;
  const monto = Number(campos.monto.value);
  equivale.textContent = monto > 0 && campos.moneda.value !== 'PEN' ? `≈ ${dinero(monto * estado.tasas[campos.moneda.value])}` : '';
  // la vista previa: la foto elegida o, si no hay, la de la categoría marcada
  fotoVista.src = fotoDe({ foto: fotoElegida, categoria: campos.categoria.value });
  fotoQuitar.hidden = !fotoElegida;
}

/**
 * Una foto de la cámara pesa varios megas, y localStorage guarda unos 5 MB en total.
 * Se dibuja más chica en un <canvas> y se guarda como texto: un data URL en JPEG.
 */
async function fotoAchicada(archivo, ancho = 480) {
  const imagen = await createImageBitmap(archivo);
  const escala = Math.min(1, ancho / imagen.width);
  const lienzo = document.createElement('canvas');
  lienzo.width = Math.round(imagen.width * escala);
  lienzo.height = Math.round(imagen.height * escala);
  lienzo.getContext('2d').drawImage(imagen, 0, 0, lienzo.width, lienzo.height);
  imagen.close();
  return lienzo.toDataURL('image/jpeg', 0.8);
}

fotoArchivo.addEventListener('change', async () => {
  const archivo = fotoArchivo.files[0];
  if (!archivo) return;
  try {
    fotoElegida = await fotoAchicada(archivo);
  } catch {
    anunciar('No se pudo leer esa imagen. Prueba con otra.');
  }
  fotoArchivo.value = '';
  actualizarFormulario();
});

fotoQuitar.addEventListener('click', () => {
  fotoElegida = null;
  actualizarFormulario();
});

formulario.addEventListener('input', (e) => {
  // al escribir la fecha, las barras se ponen solas: 10032026 → 10/03/2026
  if (e.target.matches('[data-fecha]') && e.inputType?.startsWith('insert')) {
    const cifras = e.target.value.replace(/\D/g, '').slice(0, 8);
    e.target.value = [cifras.slice(0, 2), cifras.slice(2, 4), cifras.slice(4)].filter(Boolean).join('/');
  }
  actualizarFormulario();
});

// El botón del calendario abre el selector del navegador, escondido al lado
formulario.addEventListener('click', (e) => {
  if (!e.target.closest('[data-calendario]')) return;
  const selector = formulario.querySelector('.selector-fecha');
  selector.value = deDiaMesAño(campos.fecha.value) ?? '';
  selector.onchange = () => {
    if (!selector.value) return;
    campos.fecha.value = aDiaMesAño(selector.value);
    actualizarFormulario();
  };
  try {
    selector.showPicker();
  } catch {
    campos.fecha.focus();
  }
});

dialogo.addEventListener('close', () => {
  const accion = dialogo.returnValue;
  dialogo.returnValue = '';
  if (accion === 'guardar') guardarFormulario();
  if (accion === 'eliminar') eliminar(editando);
});

function guardarFormulario() {
  const datos = new FormData(formulario);
  const cambios = {
    concepto: datos.get('concepto').trim(),
    fecha: deDiaMesAño(datos.get('fecha')),
    categoria: datos.get('categoria'),
    moneda: datos.get('moneda'),
    monto: Math.round(Number(datos.get('monto')) * 100) / 100,
    foto: fotoElegida,
  };
  recordar();
  if (editando) {
    Object.assign(editando, cambios); // seis cambios, un solo redibujo
  } else {
    estado.gastos.push(prepararGasto({ id: crypto.randomUUID(), ...cambios }));
  }
  anunciar(`Guardado: ${cambios.concepto}, ${dinero(cambios.monto, cambios.moneda)}.`);
}

function eliminar(gasto) {
  if (!gasto) return;
  recordar();
  estado.gastos = estado.gastos.filter((otro) => otro.id !== gasto.id);
  anunciar(`Se borró ${gasto.concepto}. Puedes deshacerlo.`);
}

document.addEventListener('click', (e) => {
  const boton = e.target.closest('[data-gasto]');
  if (!boton || e.target.closest('dialog')) return;
  abrirFormulario(estado.gastos.find((gasto) => gasto.id === boton.dataset.gasto));
});

$('#agregar').addEventListener('click', () => abrirFormulario());
// FIN PASO 11


// PASO 12: la vista Metro
// Los mismos datos, en un plano de metro: cada categoría es una línea, cada
// gasto una estación en el día en que fue y cada tramo del viaje una zona
// con la foto de su ciudad. El plano se arma con SVG desde los datos. Los
// filtros no se copian: el mismo elemento se muda al panel de la derecha.

const X_INICIO = 60;
const X_FIN = 690;

/** El día del viaje, de 0 al último, en el eje horizontal */
function escalaDeDias() {
  const fechas = [...TRAMOS.flatMap((t) => [t.desde, t.hasta]), ...estado.gastos.map((g) => g.fecha)].sort();
  const primero = Date.parse(fechas[0]);
  const dias = Math.max(1, (Date.parse(fechas.at(-1)) - primero) / 86_400_000);
  return (fecha) => X_INICIO + ((Date.parse(fecha) - primero) / 86_400_000 / dias) * (X_FIN - X_INICIO);
}

/** Un efecto: el plano, sus líneas y el aviso de la línea fuera de servicio */
function pintarPlano() {
  if (estado.vista !== 'metro') return;
  const x = escalaDeDias();
  const { categorias } = totales();
  const elegida = estado.filtros.categorias.length === 1 ? estado.filtros.categorias[0] : null;
  const pasan = new Set(visibles().map((gasto) => gasto.id));

  const zonas = TRAMOS.map((tramo, i) => {
    const izquierda = x(tramo.desde) - 26;
    const ancho = x(tramo.hasta) - x(tramo.desde) + 52;
    const centro = izquierda + ancho / 2;
    return svg('g', {},
      svg('rect', { class: 'plano-tramo', x: izquierda, y: 210, width: ancho, height: 440, rx: 18 }),
      svg('clipPath', { id: `foto-${i}` }, svg('circle', { cx: centro, cy: 108, r: 44 })),
      svg('image', { href: tramo.foto, x: centro - 44, y: 64, width: 88, height: 88, preserveAspectRatio: 'xMidYMid slice', 'clip-path': `url(#foto-${i})` }),
      svg('circle', { class: 'plano-foto', cx: centro, cy: 108, r: 46 }),
      svg('text', { class: 'plano-ciudad', x: centro, y: 176, 'text-anchor': 'middle' }, tramo.ciudad.toUpperCase()),
      svg('text', { class: 'plano-fechas', x: centro, y: 193, 'text-anchor': 'middle' }, `${diaYMes(tramo.desde)} – ${diaYMes(tramo.hasta)}`));
  });

  const vias = categorias.filter((c) => c.gastos.length).map((c, i) => {
    const y = 300 + i * 80;
    const ordenados = c.gastos.toSorted((a, b) => a.fecha.localeCompare(b.fecha));
    const vistos = {}; // cuántas estaciones hay ya en cada día, para correr las siguientes
    const estaciones = ordenados.map((gasto) => {
      vistos[gasto.fecha] = (vistos[gasto.fecha] ?? 0) + 1;
      return { gasto, x: x(gasto.fecha) + (vistos[gasto.fecha] - 1) * 18 };
    });
    const desde = estaciones[0].x - 24;
    const hasta = estaciones.at(-1).x + 24;
    const grupo = svg('g', { 'data-cat': c.clave, class: elegida && elegida !== c.clave ? 'atenuada' : '' },
      svg('path', { class: 'plano-linea', d: `M ${desde} ${y} H ${hasta}`, pathLength: 1 }));
    let final = hasta + 14;
    if (c.exceso) {
      grupo.append(svg('path', { class: 'plano-exceso', d: `M ${hasta + 6} ${y} H ${hasta + 58}` }),
        svg('text', { class: 'plano-exceso-texto', x: hasta + 8, y: y + 26 }, `+${dinero(c.exceso)}`));
      final = hasta + 70;
    }
    grupo.append(svg('text', { class: 'plano-monto', x: final, y: y + 4 }, dinero(c.suma)));
    for (const { gasto, x: xe } of estaciones) {
      const fuera = !pasan.has(gasto.id);
      const nombre = gasto.concepto.length > 22 ? `${gasto.concepto.slice(0, 21)}…` : gasto.concepto;
      grupo.append(
        svg('circle', { class: `plano-estacion${fuera ? ' fuera' : ''}`, cx: xe, cy: y, r: 7 }),
        svg('text', { class: `plano-nombre${fuera ? ' atenuada' : ''}`, x: xe + 4, y: y - 14, transform: `rotate(-38 ${xe + 4} ${y - 14})` }, nombre));
    }
    if (elegida === c.clave) {
      grupo.append(svg('circle', { class: 'plano-tren', r: 6 },
        svg('animateMotion', { dur: '5s', repeatCount: 'indefinite', path: `M ${desde} ${y} H ${hasta}` })));
    }
    return grupo;
  });
  plano.replaceChildren(...zonas, ...vias);

  // La leyenda: una fila por línea, que también filtra
  lineas.replaceChildren(crear('h3', { className: 'etiqueta' }, crear('span', { textContent: 'Líneas por categoría' }), crear('span', { textContent: 'En soles' })),
    ...categorias.map((c) => {
      const escala = Math.max(c.tope, c.suma) || 1;
      return crear('button', {
        type: 'button',
        className: `linea-fila${c.exceso ? ' pasado' : ''}${elegida && elegida !== c.clave ? ' atenuada' : ''}`,
        ariaPressed: String(estado.filtros.categorias.includes(c.clave)),
        dataset: { cat: c.clave, filtroCategoria: c.clave },
      },
      crear('span', { className: 'insignia', textContent: c.numero }),
      crear('span', { className: 'nombre', textContent: c.nombre }),
      crear('span', { className: 'via' },
        crear('b', { style: `width:${((c.suma - c.exceso) / escala) * 100}%` }),
        ...(c.exceso ? [crear('b', { className: 'exceso', style: `width:${(c.exceso / escala) * 100}%` })] : [])),
      crear('span', { className: 'valor', textContent: dinero(c.suma) }));
    }));

  // El aviso: la primera línea que pasó su tope está «fuera de servicio»
  const pasada = categorias.find((c) => c.exceso);
  aviso.hidden = !pasada;
  if (pasada) {
    const mayor = pasada.gastos.toSorted(ORDENES.mayor)[0];
    aviso.replaceChildren(
      crear('img', { src: fotoDe(mayor), alt: '' }),
      crear('div', { className: 'aviso-cuerpo' },
        crear('p', { className: 'rotulo', textContent: `Línea ${pasada.numero} · fuera de servicio` }),
        crear('h3', { textContent: `${pasada.nombre}, excedido` }),
        crear('p', { textContent: mayor.concepto }),
        crear('p', { className: 'cifras' }, crear('span', { textContent: `${dinero(pasada.suma)} de ${dinero(pasada.tope)}` }), crear('b', { textContent: `+${dinero(pasada.exceso)}` }))));
    aviso.querySelector('.rotulo').insertAdjacentHTML('afterbegin', '<svg class="icono" aria-hidden="true"><use href="#i-alerta" /></svg>');
  }
}

/** El panel de la derecha: lo llama pintarResumen */
function pintarPanelMetro(total, monedas) {
  const parte = total / PRESUPUESTO;
  metroTotal.replaceChildren(dinero(total), ' ', crear('span', {}, 'de ', crear('b', { textContent: dinero(PRESUPUESTO) }), ` · ${porciento.format(parte)}`));
  metroBarra.style.width = `${Math.min(parte, 1) * 100}%`;
  metroMarca.style.left = `${Math.min(parte, 1) * 100}%`;
  metroMeta.replaceChildren(
    crear('span', {}, total > PRESUPUESTO ? 'Te pasaste por ' : 'Quedan ', crear('b', { textContent: dinero(Math.abs(PRESUPUESTO - total)) })),
    crear('span', { textContent: `${plural(estado.gastos.length, 'gasto')} · ${plural(monedas.length, 'moneda')}` }));
}

/** Un efecto: la lista de la derecha */
function pintarTabla() {
  if (estado.vista !== 'metro') return;
  const lista = visibles();
  tabla.replaceChildren(...(lista.length ? lista.map((gasto, i) => {
    const fila = plantillaFila.content.firstElementChild.cloneNode(true);
    fila.dataset.cat = gasto.categoria;
    fila.style.setProperty('--i', i);
    fila.querySelector('[data-gasto]').dataset.gasto = gasto.id;
    fila.querySelector('[data-foto]').src = fotoDe(gasto);
    fila.querySelector('[data-concepto]').textContent = gasto.concepto;
    fila.querySelector('[data-meta]').textContent = `${CATEGORIAS[gasto.categoria].nombre} · ${diaYMes(gasto.fecha)}`;
    fila.querySelector('[data-original]').textContent = dinero(gasto.monto, gasto.moneda);
    fila.querySelector('[data-soles]').textContent = dinero(gasto.enSoles);
    return fila;
  }) : [crear('li', { className: 'vacio', textContent: 'Ningún gasto cumple con estos filtros.' })]));
}

/** Un efecto: qué vista se ve, y dónde van los filtros */
function pintarVista() {
  const enMetro = estado.vista === 'metro';
  vistaBillete.hidden = enMetro;
  vistaMetro.hidden = !enMetro;
  for (const boton of botonesVista) boton.ariaPressed = String(boton.dataset.vista === estado.vista);
  if (enMetro && filtros.parentElement !== lugarFiltros) lugarFiltros.append(filtros);
  if (!enMetro && filtros.parentElement !== vistaBillete) sellos.before(filtros);
}

for (const boton of botonesVista) {
  boton.addEventListener('click', () => {
    estado.vista = boton.dataset.vista;
  });
}
lineas.addEventListener('click', (e) => {
  const categoria = e.target.closest('[data-filtro-categoria]')?.dataset.filtroCategoria;
  if (categoria) estado.filtros.categorias = alternar(estado.filtros.categorias, categoria);
});
// FIN PASO 12


// PASO 13: exportar e importar CSV
// CSV es texto: una fila por línea y las celdas separadas por comas. Si una
// celda tiene una coma, un salto o comillas, va entre comillas, y sus
// comillas se escriben dobles. Leerlo es recorrer el texto letra por letra
// recordando si se está dentro de unas comillas.

const COLUMNAS = ['fecha', 'concepto', 'categoria', 'moneda', 'monto'];

const celdaCSV = (valor) => {
  const texto = String(valor);
  return /[",\r\n]/.test(texto) ? `"${texto.replaceAll('"', '""')}"` : texto;
};

function aCSV(gastos) {
  const filas = gastos.map((gasto) => COLUMNAS.map((columna) => celdaCSV(gasto[columna])).join(','));
  return `${[COLUMNAS.join(','), ...filas].join('\r\n')}\r\n`;
}

/** El texto de un CSV → un array de filas, cada una un array de celdas */
function leerCSV(texto) {
  const filas = [];
  let fila = [];
  let celda = '';
  let entreComillas = false;
  for (let i = 0; i < texto.length; i++) {
    const letra = texto[i];
    if (entreComillas) {
      if (letra === '"' && texto[i + 1] === '"') { celda += '"'; i++; }
      else if (letra === '"') entreComillas = false;
      else celda += letra;
    } else if (letra === '"') {
      entreComillas = true;
    } else if (letra === ',') {
      fila.push(celda);
      celda = '';
    } else if (letra === '\n' || letra === '\r') {
      if (letra === '\r' && texto[i + 1] === '\n') i++;
      fila.push(celda);
      filas.push(fila);
      fila = [];
      celda = '';
    } else {
      celda += letra;
    }
  }
  if (celda || fila.length) filas.push([...fila, celda]);
  return filas.filter((f) => f.some((c) => c.trim()));
}

/** Las filas de un CSV → gastos válidos, y cuántas filas no se pudieron leer */
function gastosDeCSV(texto) {
  const [cabecera = [], ...filas] = leerCSV(texto.replace(/^﻿/, ''));
  const indice = Object.fromEntries(COLUMNAS.map((columna) => [columna, cabecera.map((c) => normalizar(c.trim())).indexOf(columna)]));
  if (Object.values(indice).includes(-1)) return { gastos: [], errores: filas.length || 1 };
  const nombres = Object.fromEntries(Object.entries(CATEGORIAS).map(([clave, { nombre }]) => [normalizar(nombre), clave]));
  const gastos = [];
  let errores = 0;
  for (const fila of filas) {
    const valor = (columna) => (fila[indice[columna]] ?? '').trim();
    const fecha = /^\d{4}-\d{2}-\d{2}$/.test(valor('fecha')) ? valor('fecha') : deDiaMesAño(valor('fecha'));
    const categoria = CATEGORIAS[normalizar(valor('categoria'))] ? normalizar(valor('categoria')) : nombres[normalizar(valor('categoria'))];
    const moneda = valor('moneda').toUpperCase();
    const monto = Number(valor('monto').replace(',', '.'));
    if (!fecha || !categoria || !MONEDAS.includes(moneda) || !(monto > 0) || !valor('concepto')) {
      errores++;
      continue;
    }
    gastos.push({ id: crypto.randomUUID(), fecha, concepto: valor('concepto'), categoria, moneda, monto, foto: null });
  }
  return { gastos, errores };
}

function descargar(texto, nombre, tipo) {
  const url = URL.createObjectURL(new Blob([texto], { type: tipo }));
  crear('a', { href: url, download: nombre }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

$('#exportar').addEventListener('click', () => {
  const lista = visibles();
  // ﻿ al principio: así Excel lee bien las tildes
  descargar(`﻿${aCSV(lista)}`, 'gastos-del-viaje.csv', 'text/csv;charset=utf-8');
  anunciar(`Se descargó un CSV con ${plural(lista.length, 'gasto')}.`);
});

archivoCSV.addEventListener('change', async () => {
  const archivo = archivoCSV.files[0];
  if (!archivo) return;
  const { gastos, errores } = gastosDeCSV(await archivo.text());
  archivoCSV.value = ''; // para poder elegir el mismo archivo otra vez
  if (gastos.length) {
    recordar();
    estado.gastos = [...estado.gastos, ...gastos.map(prepararGasto)];
  }
  anunciar(`Se importaron ${plural(gastos.length, 'gasto')}${errores ? ` (${errores} ${errores === 1 ? 'fila no se pudo leer' : 'filas no se pudieron leer'})` : ''}.`);
});
// FIN PASO 13


// ARRANQUE (desde el PASO 4): cada efecto corre una vez ahora, y otra vez cuando cambie lo que leyó
efecto(guardarGastos);
efecto(pintarTasas); // PASO 5
cargarTasas(); // PASO 5
efecto(pintarResumen); // PASO 6
efecto(pintarSellos); // PASO 8
efecto(pintarFiltros); // PASO 9
efecto(pintarDeshacer); // PASO 10
efecto(pintarVista); // PASO 12
efecto(pintarPlano); // PASO 12
efecto(pintarTabla); // PASO 12
