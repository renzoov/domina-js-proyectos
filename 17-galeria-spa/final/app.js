// ─────────────────────────────────────────────────────────────
// Galería SPA con compresor: Gris con un acento
// Proyecto 17 de domina-js: https://domina-js.pages.dev/proyectos
//
// El código va en el orden en que se construye en la guía.
// Cada parte empieza con «PASO n» y termina con «FIN PASO n».
// Una línea que termina en «// PASO n» se agrega más tarde, en ese paso,
// dentro de código que ya estaba escrito.
// ─────────────────────────────────────────────────────────────

'use strict';


// PASO 1: los datos, los formatos y la lista
// Una foto es un objeto con su nombre, el archivo original (un Blob) y, cuando
// se comprime, su versión WebP. Las fotos de ejemplo vienen en la carpeta
// fotos/. Los pesos se muestran con Intl.NumberFormat y sus unidades: 3,1 MB,
// 402 kB. La lista es una tabla: cada fila sale de un <template>.

const EJEMPLOS = [
  { id: 'machu-picchu', nombre: 'Machu Picchu', lugar: 'Cusco, Perú' },
  { id: 'cusco', nombre: 'Plaza de Armas, Cusco', lugar: 'Cusco, Perú' },
  { id: 'arequipa', nombre: 'Catedral de Arequipa', lugar: 'Arequipa, Perú' },
  { id: 'huacachina', nombre: 'Huacachina', lugar: 'Ica, Perú' },
  { id: 'punta-hermosa', nombre: 'Punta Hermosa', lugar: 'Lima, Perú' },
  { id: 'kennedy', nombre: 'Parque Kennedy', lugar: 'Lima, Perú' },
  { id: 'luna', nombre: 'Luna llena', lugar: 'Desde Bélgica' },
  { id: 'ceviche', nombre: 'Ceviche', lugar: 'Lima, Perú' },
  { id: 'madrid', nombre: 'Plaza Mayor, Madrid', lugar: 'Madrid, España' },
  { id: 'teotihuacan', nombre: 'Teotihuacán', lugar: 'Estado de México' },
];
const FAVORITAS_DE_EJEMPLO = ['cusco', 'huacachina', 'luna', 'madrid'];

const CALIDAD = 80;           // la calidad WebP con que se comprime cada foto (de 10 a 100)
const LADO_MAXIMO = 1600;     // px: una foto más grande se achica a este lado mayor
const PESO_MAXIMO = 40e6;     // bytes: una foto más pesada que esto no se acepta

const estado = {
  fotos: EJEMPLOS.map((ejemplo) => ({ ...ejemplo, archivo: `fotos/${ejemplo.id}.jpg`, original: null, webp: null, estado: 'esperando', calidad: CALIDAD })),
  favoritas: new Set(),
  lista: 'todas',   // la lista que se ve: todas o favoritas
  elegida: null,    // el id de la foto que se ve en grande
};

const $ = (selector) => document.querySelector(selector);
const filas = $('#filas');
const plantillaFila = $('#plantilla-fila');
const vacio = $('#vacio');
const aviso = $('#aviso');

const kb = new Intl.NumberFormat('es', { style: 'unit', unit: 'kilobyte', maximumFractionDigits: 0 });
const mb = new Intl.NumberFormat('es', { style: 'unit', unit: 'megabyte', minimumFractionDigits: 1, maximumFractionDigits: 1 });
const porcentaje = new Intl.NumberFormat('es', { style: 'percent', maximumFractionDigits: 0, signDisplay: 'exceptZero' });

/** 3 100 000 bytes → «3,1 MB»; 402 000 → «402 kB» (un kilobyte son 1000 bytes, y un megabyte, un millón) */
function peso(bytes) {
  if (bytes == null) return '–';
  if (bytes >= 1e6) return mb.format(bytes / 1e6);
  return kb.format(bytes > 0 ? Math.max(1, bytes / 1000) : 0);
}

/** Cuánto cambia el peso: −87 % */
function cambio(antes, despues) {
  if (!antes || despues == null) return '–';
  return porcentaje.format(despues / antes - 1).replace('-', '−');
}

const buscarFoto = (id) => estado.fotos.find((foto) => foto.id === id);

/** Las fotos de la lista que se está viendo */
function fotosDeLaLista() {
  return estado.lista === 'favoritas' ? estado.fotos.filter((foto) => estado.favoritas.has(foto.id)) : estado.fotos;
}

function pintarLista() {
  const fotos = fotosDeLaLista();
  filas.replaceChildren(...fotos.map((foto) => {
    const fila = plantillaFila.content.firstElementChild.cloneNode(true);
    fila.dataset.id = foto.id;
    fila.querySelector('[data-enlace]').href = `#/${estado.lista}/${foto.id}`;
    fila.querySelector('[data-nombre]').textContent = foto.nombre;
    fila.querySelector('[data-miniatura]').src = foto.miniatura ?? foto.archivo;
    pintarFila(fila, foto);
    return fila;
  }));
  vacio.hidden = fotos.length > 0;
  vacio.textContent = estado.lista === 'favoritas' ? 'Todavía no marcaste ninguna favorita. Elige una foto y toca «Favorita».' : 'No hay fotos. Suelta algunas abajo.';
  $('#cuenta-todas').textContent = estado.fotos.length;
  $('#cuenta-favoritas').textContent = estado.favoritas.size;
}

/** Los números de una fila: se llama cada vez que una foto cambia */
function pintarFila(fila, foto) {
  fila.dataset.estado = foto.estado;
  if (foto.id === estado.elegida) fila.setAttribute('aria-current', 'true');
  else fila.removeAttribute('aria-current');
  fila.querySelector('[data-original]').textContent = peso(foto.original?.size);
  fila.querySelector('[data-webp]').textContent = foto.webp ? peso(foto.webp.size) : TEXTO_DEL_ESTADO[foto.estado];
  fila.querySelector('[data-ahorro]').textContent = cambio(foto.original?.size, foto.webp?.size);
  fila.querySelector('[data-barra]').style.width = foto.webp ? `${Math.max(2, (foto.webp.size / foto.original.size) * 100)}%` : '0';
}
const TEXTO_DEL_ESTADO = { esperando: '–', cargando: '–', 'en-cola': 'En cola', comprimiendo: 'Comprimiendo…', error: 'No se pudo', lista: '' };

function actualizarFoto(foto) {
  const fila = filas.querySelector(`tr[data-id="${CSS.escape(foto.id)}"]`);
  if (fila) pintarFila(fila, foto);
  pintarAhorro(); // PASO 6
  if (foto.id === estado.elegida) pintarVista(); // PASO 7
}

let temporizadorAviso;
function avisar(texto) {
  aviso.textContent = texto;
  aviso.hidden = false;
  clearTimeout(temporizadorAviso);
  temporizadorAviso = setTimeout(() => (aviso.hidden = true), 4200);
}

function arrancar() {
  cargarFavoritas(); // PASO 10
  pintarLista();
  window.addEventListener('hashchange', () => navegar()); // PASO 3
  navegar(); // PASO 3
  cargarEjemplos(); // PASO 2
}
// FIN PASO 1


// PASO 2: traer las fotos de ejemplo con fetch
// Para comprimir una foto hacen falta sus bytes, no solo un <img>. fetch()
// pide el archivo y .blob() entrega su contenido como un Blob, el mismo tipo
// de objeto que es un archivo que sueltas en la página. Se piden todas a la
// vez con Promise.allSettled: si una falla, las demás siguen.

async function cargarFoto(foto) {
  foto.estado = 'cargando';
  const respuesta = await fetch(foto.archivo);
  if (!respuesta.ok) throw new Error(`No se encontró ${foto.archivo} (${respuesta.status})`);
  foto.original = await respuesta.blob();
  foto.estado = 'esperando';
  actualizarFoto(foto);
  return foto;
}

async function cargarEjemplos() {
  const resultados = await Promise.allSettled(estado.fotos.filter((foto) => !foto.original).map(cargarFoto));
  const fallas = resultados.filter((r) => r.status === 'rejected');
  if (fallas.length) {
    console.warn(...fallas.map((r) => r.reason));
    avisar(location.protocol === 'file:' ? 'Abre la página con un servidor (Live Server): con doble clic el navegador no deja leer las fotos.' : `No se pudieron cargar ${fallas.length} fotos de ejemplo.`);
  }
  for (const foto of estado.fotos) if (foto.original && !foto.webp) encolar(foto); // PASO 6
}
// FIN PASO 2


// PASO 3: un router propio
// La página nunca se recarga: cada «página» es un hash en la dirección,
// como #/todas, #/favoritas/cusco o #/subir. Al cambiar el hash, el navegador
// avisa con el evento hashchange; el router busca la ruta que coincide,
// saca sus parámetros (:lista, :id) y pinta lo que corresponde. Los enlaces
// son <a href="#/..."> comunes, así que el botón «atrás» funciona solo.

const RUTAS = [
  { patron: '/subir', pagina: 'subir', titulo: 'Subir fotos' },
  { patron: '/:lista', pagina: 'lista' },
  { patron: '/:lista/:id', pagina: 'lista' },
];
const LISTAS = { todas: 'Todas las fotos', favoritas: 'Favoritas' };
const paginas = { lista: $('#pagina-lista'), subir: $('#pagina-subir'), perdida: $('#pagina-perdida') };
const titulo = $('#titulo');
const rutaTexto = $('#ruta');
const menu = $('#menu');

/** ¿La ruta coincide con el patrón? Devuelve sus parámetros, o null. '/:lista/:id' con '/todas/cusco' → { lista: 'todas', id: 'cusco' } */
function coincidir(patron, ruta) {
  const partes = patron.split('/');
  const trozos = ruta.split('/');
  if (partes.length !== trozos.length) return null;
  const parametros = {};
  for (let i = 0; i < partes.length; i++) {
    if (partes[i].startsWith(':')) parametros[partes[i].slice(1)] = decodeURIComponent(trozos[i]);
    else if (partes[i] !== trozos[i]) return null;
  }
  return parametros;
}

/** El hash → qué página mostrar y con qué parámetros */
function resolver(hash) {
  const ruta = hash.replace(/^#/, '').replace(/\/$/, '') || '/todas';
  for (const { patron, pagina, titulo } of RUTAS) {
    const parametros = coincidir(patron, ruta);
    if (!parametros) continue;
    if (pagina === 'lista' && !(parametros.lista in LISTAS)) continue; // /cualquiera no es una lista
    return { pagina, parametros, ruta, titulo: titulo ?? LISTAS[parametros.lista] };
  }
  return { pagina: 'perdida', parametros: {}, ruta, titulo: 'Esta página no existe' };
}

function navegar() {
  const destino = resolver(location.hash);
  if (animar(destino)) return; // PASO 4
  mostrar(destino);
}

function mostrar({ pagina, parametros, ruta, titulo: texto }) {
  const cambiaPagina = pagina !== estado.pagina || (pagina === 'lista' && parametros.lista !== estado.lista);
  estado.pagina = pagina;
  if (pagina === 'lista') estado.lista = parametros.lista;
  estado.elegida = parametros.id ?? (pagina === 'lista' ? null : estado.elegida);
  for (const [nombre, seccion] of Object.entries(paginas)) seccion.hidden = nombre !== pagina;
  document.querySelector('.fila-soltar').hidden = pagina !== 'lista';
  titulo.textContent = texto;
  rutaTexto.textContent = ruta;
  $('#ruta-perdida').textContent = `#${ruta}`;
  document.title = `${texto} · Compresor`;
  for (const enlace of menu.querySelectorAll('a')) {
    const activo = enlace.dataset.lista === (pagina === 'lista' ? estado.lista : pagina);
    if (activo) enlace.setAttribute('aria-current', 'page');
    else enlace.removeAttribute('aria-current');
  }
  pintarLista();
  if (parametros.id && !buscarFoto(parametros.id)) avisar('Esa foto ya no está: las fotos que subes se borran al recargar la página.');
  pintarVista(); // PASO 7
  // en el teléfono, la foto elegida está arriba: subir hasta ella
  if (parametros.id && matchMedia('(max-width: 760px)').matches) scrollTo({ top: 0, behavior: 'smooth' });
  // el foco va al título al cambiar de página, para que un lector de pantalla la anuncie
  if (cambiaPagina && estado.yaNavego) titulo.focus({ preventScroll: true });
  estado.yaNavego = true;
}
// FIN PASO 3


// PASO 4: transiciones animadas con View Transitions
// document.startViewTransition(cambio) toma una foto de la página, aplica el
// cambio y anima del antes al después. Lo que tiene view-transition-name
// se anima por separado: la página del medio (en estilos.css) y la miniatura
// de la foto que eliges, que viaja hasta la vista grande. Si el navegador no
// lo conoce, o la persona pidió menos movimiento, animar() devuelve false y
// navegar() hace el cambio sin animación.

const comparar = $('#comparar');

function animar(destino) {
  const reducir = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!document.startViewTransition || reducir || !estado.yaNavego) return false;
  // la miniatura de la fila (antes) y la foto grande (después) comparten nombre: así viaja de una a otra
  const id = destino.parametros.id;
  const miniatura = id && id !== estado.elegida && filas.querySelector(`tr[data-id="${CSS.escape(id)}"] img`);
  if (miniatura) miniatura.style.viewTransitionName = 'foto';
  const transicion = document.startViewTransition(() => {
    if (miniatura) miniatura.style.viewTransitionName = '';
    mostrar(destino);
    if (miniatura) comparar.style.viewTransitionName = 'foto';
  });
  // si llega otra navegación antes de terminar, esta se salta: no es un error
  transicion.ready.catch(() => {});
  transicion.finished.finally(() => (comparar.style.viewTransitionName = ''));
  return true;
}
// FIN PASO 4


// PASO 5: el compresor, en un Web Worker
// Comprimir una foto grande tarda: si lo hiciera la página, se congelaría.
// Un Web Worker es otro hilo, con su propio código: recibe la foto con
// postMessage, la comprime y devuelve el resultado. Su código es la función
// compresor(): la convertimos en texto, en un Blob, y el Worker la carga
// desde esa dirección. Por eso no puede usar nada de afuera de la función.
// Allí, createImageBitmap lee la foto, un OffscreenCanvas la dibuja más chica
// y convertToBlob la guarda como WebP. Safari no sabe crear WebP: entonces
// entrega un PNG, y en ese caso usamos JPEG. Un navegador sin OffscreenCanvas
// no puede dibujar dentro del Worker: ahí el plan B comprime en la página,
// con un <canvas> común (la página se traba un poco, pero funciona).

function compresor() {
  self.onmessage = async ({ data: { id, archivo, calidad, ladoMaximo } }) => {
    try {
      const imagen = await createImageBitmap(archivo);
      const escala = Math.min(1, ladoMaximo / Math.max(imagen.width, imagen.height));
      const ancho = Math.round(imagen.width * escala);
      const alto = Math.round(imagen.height * escala);
      const lienzo = new OffscreenCanvas(ancho, alto);
      lienzo.getContext('2d').drawImage(imagen, 0, 0, ancho, alto);
      const medidas = { ancho, alto, anchoOriginal: imagen.width, altoOriginal: imagen.height };
      imagen.close(); // libera la memoria de la foto grande
      let blob = await lienzo.convertToBlob({ type: 'image/webp', quality: calidad / 100 });
      if (blob.type !== 'image/webp') blob = await lienzo.convertToBlob({ type: 'image/jpeg', quality: calidad / 100 });
      self.postMessage({ id, blob, ...medidas });
    } catch (error) {
      self.postMessage({ id, error: error.message });
    }
  };
}

const trabajador = new Worker(URL.createObjectURL(new Blob([`(${compresor})()`], { type: 'text/javascript' })));
const pendientes = new Map(); // id del pedido → las funciones de su promesa
let ultimoPedido = 0;

trabajador.addEventListener('message', ({ data }) => {
  const pedido = pendientes.get(data.id);
  pendientes.delete(data.id);
  if (data.error) pedido.rechazar(new Error(data.error));
  else pedido.resolver(data);
});

/** Comprime un Blob en el Worker. Devuelve una promesa con { blob, ancho, alto, anchoOriginal, altoOriginal } */
function comprimir(archivo, calidad = CALIDAD) {
  if (typeof OffscreenCanvas === 'undefined') return comprimirEnLaPagina(archivo, calidad);
  return new Promise((resolver, rechazar) => {
    const id = ++ultimoPedido;
    pendientes.set(id, { resolver, rechazar });
    trabajador.postMessage({ id, archivo, calidad, ladoMaximo: LADO_MAXIMO });
  });
}

/** El plan B: lo mismo que compresor(), pero en la página y con un <canvas> */
async function comprimirEnLaPagina(archivo, calidad) {
  const imagen = await createImageBitmap(archivo);
  const escala = Math.min(1, LADO_MAXIMO / Math.max(imagen.width, imagen.height));
  const lienzo = document.createElement('canvas');
  lienzo.width = Math.round(imagen.width * escala);
  lienzo.height = Math.round(imagen.height * escala);
  lienzo.getContext('2d').drawImage(imagen, 0, 0, lienzo.width, lienzo.height);
  const medidas = { ancho: lienzo.width, alto: lienzo.height, anchoOriginal: imagen.width, altoOriginal: imagen.height };
  imagen.close();
  const guardar = (tipo) => new Promise((listo) => lienzo.toBlob(listo, tipo, calidad / 100));
  let blob = await guardar('image/webp');
  if (blob?.type !== 'image/webp') blob = await guardar('image/jpeg');
  return { blob, ...medidas };
}
// FIN PASO 5


// PASO 6: la cola y el total ahorrado
// Las fotos se comprimen de a una: la cola es una lista, y procesarCola()
// saca la primera, la comprime con await y sigue con la siguiente. Mientras
// tanto la página responde, porque el trabajo pesado está en el Worker.
// Cada foto lista suma a «Ahorraste», y la barra muestra qué parte del peso
// original queda.

const cola = [];
let comprimidas = 0;  // cuántas de la tanda actual ya salieron
let procesando = false;
const colaTexto = $('#cola-texto');
const colaBarra = $('#cola-barra');

function encolar(foto) {
  foto.estado = 'en-cola';
  cola.push(foto);
  actualizarFoto(foto);
  procesarCola();
  pintarCola();
}

async function procesarCola() {
  if (procesando) return; // ya hay una vuelta en marcha: ella se encarga
  procesando = true;
  while (cola.length) {
    const foto = cola.shift();
    foto.estado = 'comprimiendo';
    actualizarFoto(foto);
    pintarCola();
    try {
      guardarResultado(foto, await comprimir(foto.original, foto.calidad));
    } catch (error) {
      console.warn(foto.nombre, error);
      foto.estado = 'error';
    }
    comprimidas++;
    actualizarFoto(foto);
  }
  procesando = false;
  comprimidas = 0;
  pintarCola();
}

function guardarResultado(foto, { blob, ancho, alto, anchoOriginal, altoOriginal }) {
  if (foto.urlWebp) URL.revokeObjectURL(foto.urlWebp); // PASO 7
  foto.webp = blob;
  foto.urlWebp = URL.createObjectURL(blob); // PASO 7
  Object.assign(foto, { ancho, alto, anchoOriginal, altoOriginal, estado: 'lista' });
  if (blob.type !== 'image/webp' && !estado.avisoSinWebp) {
    estado.avisoSinWebp = true;
    avisar('Tu navegador no sabe crear WebP: las fotos se comprimen en JPEG.');
  }
}

function pintarCola() {
  const total = comprimidas + cola.length + (procesando ? 1 : 0);
  colaTexto.textContent = procesando ? `Comprimiendo ${comprimidas + 1} de ${total}` : 'Todo comprimido';
  colaBarra.style.width = procesando ? `${(comprimidas / total) * 100}%` : '100%';
}

function pintarAhorro() {
  const listas = estado.fotos.filter((foto) => foto.webp);
  const antes = listas.reduce((suma, foto) => suma + foto.original.size, 0);
  const despues = listas.reduce((suma, foto) => suma + foto.webp.size, 0);
  $('#ahorro-total').textContent = peso(antes - despues);
  $('#ahorro-detalle').textContent = listas.length ? `de ${peso(antes)} a ${peso(despues)}` : 'Todavía no hay fotos comprimidas';
  $('#medidor').style.width = antes ? `${(despues / antes) * 100}%` : '0';
  const pastilla = $('#pastilla');
  pastilla.dataset.ahorro = '';
  pastilla.innerHTML = `Ahorraste <b>${peso(antes - despues)}</b>`;
}
// FIN PASO 6


// PASO 7: el antes y el después
// La foto elegida se ve en grande, dos veces, una encima de la otra: abajo el
// original y arriba la versión comprimida, recortada con clip-path desde la
// línea. Un <input type="range"> invisible cubre la foto: arrastrarlo (o usar
// las flechas del teclado) mueve la línea. Las imágenes se muestran con
// URL.createObjectURL(blob), y cada dirección se libera con revokeObjectURL
// cuando ya no se usa: si no, el navegador guarda esos bytes hasta cerrar la
// pestaña. «Descargar» es un <a download> que apunta a esa misma dirección.

const imgOriginal = $('#img-original');
const imgWebp = $('#img-webp');
const corte = $('#corte');
const calidad = $('#calidad');
const descargar = $('#descargar');
const favorita = $('#favorita');

function pintarVista() {
  const foto = buscarFoto(estado.elegida);
  const lista = Boolean(foto?.webp);
  comparar.classList.toggle('lista', lista);
  $('#vista').classList.toggle('sin-foto', !foto);
  calidad.disabled = !foto?.original;
  favorita.disabled = !foto;
  favorita.setAttribute('aria-pressed', String(Boolean(foto && estado.favoritas.has(foto.id))));
  if (!foto) {
    $('#vista-titulo').textContent = 'Elige una foto';
    $('#vista-detalle').textContent = estado.pagina === 'lista' ? 'Toca una foto de la lista para ver el antes y el después.' : 'Elige una foto en «Todas las fotos» o sube una tuya.';
    estado.vistaDe = null;
    imgOriginal.removeAttribute('src');
    imgWebp.removeAttribute('src');
    for (const id of ['#peso-original', '#peso-webp', '#peso-ahorro']) $(id).textContent = '–';
    $('#barra-webp').style.width = '0';
    descargar.removeAttribute('href');
    descargar.setAttribute('aria-disabled', 'true');
    return;
  }
  const formato = foto.webp?.type === 'image/jpeg' ? 'JPEG' : 'WebP';
  $('#vista-titulo').textContent = foto.nombre;
  $('#vista-detalle').textContent = [foto.anchoOriginal ? `${foto.anchoOriginal} × ${foto.altoOriginal}` : null, `JPEG → ${formato}`, foto.lugar].filter(Boolean).join(' · ');
  if (imgOriginal.getAttribute('src') !== (foto.miniatura ?? foto.archivo)) imgOriginal.src = foto.miniatura ?? foto.archivo;
  if (lista && imgWebp.getAttribute('src') !== foto.urlWebp) imgWebp.src = foto.urlWebp;
  if (!lista) imgWebp.removeAttribute('src');
  imgOriginal.alt = `${foto.nombre}, original`;
  imgWebp.alt = lista ? `${foto.nombre}, en ${formato}` : '';
  for (const nombre of ['#etiqueta-webp', '#peso-webp-nombre', '#barra-webp-nombre']) $(nombre).textContent = formato;
  $('#peso-original').textContent = peso(foto.original?.size);
  $('#peso-webp').textContent = lista ? peso(foto.webp.size) : TEXTO_DEL_ESTADO[foto.estado] || '–';
  $('#peso-ahorro').textContent = cambio(foto.original?.size, foto.webp?.size);
  $('#barra-webp').style.width = lista ? `${Math.max(1, (foto.webp.size / foto.original.size) * 100)}%` : '0';
  // la calidad se pone solo al cambiar de foto: si no, saltaría bajo tu dedo mientras la arrastras
  if (estado.vistaDe !== foto.id) {
    calidad.value = foto.calidad;
    $('#calidad-valor').textContent = foto.calidad;
  }
  estado.vistaDe = foto.id;
  descargar.toggleAttribute('href', lista);
  if (lista) {
    descargar.href = foto.urlWebp;
    descargar.download = `${foto.id}.${formato === 'JPEG' ? 'jpg' : 'webp'}`;
  }
  descargar.setAttribute('aria-disabled', String(!lista));
  descargar.lastChild.textContent = `Descargar ${formato}`;
}

corte.addEventListener('input', () => comparar.style.setProperty('--corte', `${corte.value}%`));
// FIN PASO 7


// PASO 8: la calidad en vivo
// Al mover «Calidad», la foto se vuelve a comprimir y la vista previa cambia
// mientras arrastras. El control manda decenas de eventos por segundo: si
// cada uno pidiera una compresión, la cola del Worker crecería sin parar.
// Por eso hay a lo más un pedido en marcha; si llegan valores nuevos mientras
// tanto, se guarda solo el último, y se comprime al terminar el anterior.

let recomprimiendo = false;
let calidadPendiente = null;

calidad.addEventListener('input', () => {
  $('#calidad-valor').textContent = calidad.value;
  const foto = buscarFoto(estado.elegida);
  if (!foto?.original) return;
  calidadPendiente = { foto, valor: Number(calidad.value) };
  recomprimir();
});

async function recomprimir() {
  if (recomprimiendo) return; // el pedido en marcha, al terminar, toma el último valor
  recomprimiendo = true;
  while (calidadPendiente) {
    const { foto, valor } = calidadPendiente;
    calidadPendiente = null;
    try {
      const resultado = await comprimir(foto.original, valor);
      foto.calidad = valor;
      guardarResultado(foto, resultado);
      actualizarFoto(foto);
    } catch (error) {
      console.warn(error);
    }
  }
  recomprimiendo = false;
}
// FIN PASO 8


// PASO 9: subir fotos arrastrándolas
// Una zona para soltar necesita tres eventos: dragover (con preventDefault,
// para que el navegador deje soltar), dragleave y drop, que trae los archivos
// en dataTransfer.files. El <input type="file"> hace lo mismo con un clic.
// Cada archivo es un File, que es un Blob con nombre: se puede comprimir
// igual que las fotos de ejemplo. Al terminar, la página muestra la primera.

const zonas = document.querySelectorAll('[data-soltar]');
let contadorSubidas = 0;

function agregarArchivos(archivos) {
  const imagenes = [...archivos].filter((archivo) => archivo.type.startsWith('image/'));
  const grandes = imagenes.filter((archivo) => archivo.size > PESO_MAXIMO);
  const aceptadas = imagenes.filter((archivo) => archivo.size <= PESO_MAXIMO);
  if (imagenes.length < archivos.length) avisar('Solo se pueden subir imágenes: los otros archivos se dejaron afuera.');
  if (grandes.length) avisar(`${grandes.length === 1 ? 'Una foto pesa' : `${grandes.length} fotos pesan`} más de 40 MB: no se agregaron.`);
  if (!aceptadas.length) return [];
  const nuevas = aceptadas.map((archivo) => {
    const nombre = archivo.name.replace(/\.[^.]+$/, '');
    const base = nombre.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'foto';
    const foto = { id: `${base}-${++contadorSubidas}`, nombre, lugar: 'Subida por ti', original: archivo, webp: null, estado: 'esperando', calidad: CALIDAD };
    foto.miniatura = URL.createObjectURL(archivo);
    return foto;
  });
  estado.fotos.unshift(...nuevas);
  location.hash = `#/todas/${nuevas[0].id}`; // el router pinta la lista con las nuevas arriba
  pintarLista();
  for (const foto of nuevas) encolar(foto);
  return nuevas;
}

for (const zona of zonas) {
  zona.addEventListener('dragover', (evento) => {
    evento.preventDefault(); // sin esto, soltar abre la foto en la pestaña
    zona.classList.add('encima');
  });
  zona.addEventListener('dragleave', (evento) => {
    if (!zona.contains(evento.relatedTarget)) zona.classList.remove('encima');
  });
  zona.addEventListener('drop', (evento) => {
    evento.preventDefault();
    zona.classList.remove('encima');
    agregarArchivos(evento.dataTransfer.files);
  });
}
for (const elegir of document.querySelectorAll('[data-elegir]')) {
  elegir.addEventListener('change', () => {
    agregarArchivos(elegir.files);
    elegir.value = ''; // así se puede volver a elegir el mismo archivo
  });
}
// soltar fuera de las zonas no debe abrir la foto en la pestaña
window.addEventListener('dragover', (evento) => evento.preventDefault());
window.addEventListener('drop', (evento) => evento.preventDefault());
// FIN PASO 9


// PASO 10: favoritas, guardadas en localStorage
// Las favoritas son un Set de ids. localStorage guarda texto, así que se
// convierte a una lista con JSON. La primera vez, cuatro fotos de ejemplo ya
// vienen marcadas.

const CLAVE_FAVORITAS = 'galeria-favoritas';

function cargarFavoritas() {
  try {
    const guardadas = JSON.parse(localStorage.getItem(CLAVE_FAVORITAS));
    estado.favoritas = new Set(Array.isArray(guardadas) ? guardadas : FAVORITAS_DE_EJEMPLO);
  } catch {
    estado.favoritas = new Set(FAVORITAS_DE_EJEMPLO);
  }
}

favorita.addEventListener('click', () => {
  const id = estado.elegida;
  if (!id) return;
  if (estado.favoritas.has(id)) estado.favoritas.delete(id);
  else estado.favoritas.add(id);
  try {
    localStorage.setItem(CLAVE_FAVORITAS, JSON.stringify([...estado.favoritas]));
  } catch {} // en modo privado puede fallar: las favoritas duran hasta recargar
  // en la lista de favoritas, quitar una la saca de la tabla
  pintarLista();
  pintarVista();
  avisar(estado.favoritas.has(id) ? `${buscarFoto(id).nombre} está en Favoritas.` : `${buscarFoto(id).nombre} salió de Favoritas.`);
});
// FIN PASO 10


// ARRANQUE (desde el PASO 1): pinta la lista y, desde el paso 3, la página del hash
arrancar();
