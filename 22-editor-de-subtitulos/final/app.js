// ─────────────────────────────────────────────────────────────
// Editor de subtítulos: Globo
// Proyecto 22 de domina-js: https://domina-js.pages.dev/proyectos
//
// El código va en el orden en que se construye en la guía.
// Cada parte empieza con «PASO n» y termina con «FIN PASO n».
// Una línea que termina en «// PASO n» se agrega más tarde, en ese paso,
// dentro de código que ya estaba escrito.
// ─────────────────────────────────────────────────────────────

'use strict';

const $ = (selector) => document.querySelector(selector);
const video = $('#video');

let ocultarAviso;
function avisar(texto) {
  const aviso = $('#estado');
  aviso.textContent = texto;
  aviso.classList.add('visible');
  clearTimeout(ocultarAviso);
  ocultarAviso = setTimeout(() => aviso.classList.remove('visible'), 4500);
}

const estado = {
  nombre: '',     // el nombre del video
  clave: '',      // con qué nombre se guardan sus subtítulos en el navegador (PASO 8)
  duracion: 0,    // cuánto dura el video, en segundos
  subs: [],       // los subtítulos, ordenados por cuándo empiezan
  elegido: null,  // el que se está editando
  picos: null,    // el volumen del sonido, para dibujar la onda (PASO 4)
};

// Cada vez que algo cambia se llama a pintar(), y pintar() hace todo lo que hay en este Set.
// Así cada paso agrega lo suyo (la lista, el video, la línea de tiempo…) sin tocar lo anterior.
const alPintar = new Set();
function pintar() {
  for (const tarea of alPintar) tarea();
}


// PASO 1: los subtítulos, sus tiempos y la lista

// Los tiempos van en segundos, redondeados al milésimo como en el .vtt:
// así 12.2 + 0.1 da 12.3 y no 12.299999999999999
const redondear = (segundos) => Math.round(segundos * 1000) / 1000;
const limitar = (valor, minimo, maximo) => Math.min(Math.max(valor, minimo), maximo);

// Como en el archivo .vtt: 00:00:12.200
function formatoVTT(segundos) {
  const ms = Math.round(segundos * 1000);
  const dos = (numero) => String(numero).padStart(2, '0');
  const horas = Math.floor(ms / 3600000);
  const minutos = Math.floor(ms / 60000) % 60;
  return `${dos(horas)}:${dos(minutos)}:${dos(Math.floor(ms / 1000) % 60)}.${String(ms % 1000).padStart(3, '0')}`;
}

// Más corto, con coma decimal: 0:12,2
function formatoCorto(segundos) {
  const decimas = Math.round(segundos * 10);
  return `${Math.floor(decimas / 600)}:${String(Math.floor(decimas / 10) % 60).padStart(2, '0')},${decimas % 10}`;
}

// Una duración: 2,7
const formatoSegundos = (segundos) => segundos.toFixed(1).replace('.', ',');

// Lee un tiempo escrito por una persona: 12,5 · 12.5 · 0:12,5 · 00:00:12.500
// Devuelve los segundos, o null si no se entiende
function leerTiempo(texto) {
  const partes = texto.trim().replace(',', '.').split(':');
  if (partes.length > 3) return null;
  // Solo la última parte (los segundos) puede tener decimales
  const bien = partes.every((parte, i) => (i === partes.length - 1 ? /^\d+(\.\d+)?$/ : /^\d+$/).test(parte));
  if (!bien) return null;
  return redondear(partes.reduce((total, parte) => total * 60 + Number(parte), 0));
}

let ultimoId = 0;

class Subtitulo {
  // El texto va escrito como en el .vtt: con <b> y <i>, &amp; en vez de &,
  // y un salto de línea (\n) entre una línea y la otra
  constructor(inicio, fin, texto = '') {
    this.id = ++ultimoId;
    this.inicio = redondear(inicio);
    this.fin = redondear(fin);
    this.texto = texto;
  }

  get duracion() {
    return this.fin - this.inicio;
  }

  // El texto como se lee, sin etiquetas
  get plano() {
    return this.texto.replace(/<[^>]*>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
  }

  // Cuántas letras hay que leer por segundo (los espacios cuentan; los saltos de línea, no)
  get letrasPorSegundo() {
    return this.plano.replace(/\n/g, '').length / this.duracion;
  }
}

const porId = (id) => estado.subs.find((sub) => sub.id === Number(id));

function ordenar() {
  estado.subs.sort((a, b) => a.inicio - b.inicio || a.fin - b.fin);
}

// Dos subtítulos se cruzan si uno empieza antes de que termine el otro: se verían juntos.
// Devuelve los que se cruzan y las «zonas» donde se pisan.
function cruces() {
  const subs = [...estado.subs].sort((a, b) => a.inicio - b.inicio);
  const cruzados = new Set();
  const zonas = [];
  for (let i = 0; i < subs.length; i++) {
    for (let j = i + 1; j < subs.length && subs[j].inicio < subs[i].fin; j++) {
      zonas.push({ inicio: subs[j].inicio, fin: Math.min(subs[i].fin, subs[j].fin) });
      cruzados.add(subs[i]);
      cruzados.add(subs[j]);
    }
  }
  return { cruzados, zonas };
}

function elegir(sub) {
  estado.elegido = sub;
  pintar();
}

// Pone en el contenedor un elemento por subtítulo, en orden. Reusa los que ya estaban (así no se
// pierde el foco del teclado ni un arrastre a medias) y saca los de los subtítulos que ya no están.
function porCadaSub(contenedor, elementos, crear, actualizar) {
  const vivos = new Set(estado.subs);
  for (const [sub, elemento] of elementos) {
    if (vivos.has(sub)) continue;
    elemento.remove();
    elementos.delete(sub);
  }
  estado.subs.forEach((sub, i) => {
    let elemento = elementos.get(sub);
    if (!elemento) {
      elemento = crear(sub);
      elementos.set(sub, elemento);
    }
    actualizar(elemento, sub, i);
    if (contenedor.children[i] !== elemento) contenedor.insertBefore(elemento, contenedor.children[i] ?? null);
  });
}

const vinetas = new Map();
let elegidoEnLista = null;

function crearVineta(sub) {
  const li = document.createElement('li');
  li.innerHTML = '<button type="button" class="vineta"><b class="n"></b><span class="t"></span><span class="x"></span><em hidden>SE CRUZA</em></button>';
  li.firstChild.dataset.id = sub.id;
  return li;
}

function pintarLista() {
  const { cruzados, zonas } = cruces();
  porCadaSub($('#lista'), vinetas, crearVineta, (li, sub, i) => {
    const boton = li.firstChild;
    boton.setAttribute('aria-current', sub === estado.elegido);
    boton.querySelector('.n').textContent = i + 1;
    boton.querySelector('.t').textContent = `${formatoCorto(sub.inicio)} → ${formatoCorto(sub.fin)}`;
    boton.querySelector('.x').textContent = sub.plano;
    boton.querySelector('em').hidden = !cruzados.has(sub);
  });
  $('#lista-vacia').hidden = estado.subs.length > 0;
  const cuantos = estado.subs.length === 1 ? '1 subtítulo' : `${estado.subs.length} subtítulos`;
  $('#cuenta').textContent = cuantos;
  $('#lista-resumen').textContent = zonas.length === 0 ? '' : zonas.length === 1 ? 'dos se pisan' : `${zonas.length} cruces`;
  // Si el elegido cambió, que se vea en la lista (sin mover la página, solo la lista)
  const lista = $('#lista');
  const li = vinetas.get(estado.elegido);
  if (estado.elegido !== elegidoEnLista && li && lista.scrollHeight > lista.clientHeight) {
    const fuera = li.offsetTop < lista.scrollTop || li.offsetTop + li.offsetHeight > lista.scrollTop + lista.clientHeight;
    if (fuera) lista.scrollTop = li.offsetTop - (lista.clientHeight - li.offsetHeight) / 2;
  }
  elegidoEnLista = estado.elegido;
}

function pintarArchivo() {
  $('#video-nombre').textContent = estado.nombre;
  $('#video-dura').textContent = formatoCorto(estado.duracion).replace(/,\d$/, '');
  $('#reloj-total').textContent = formatoVTT(estado.duracion);
}

alPintar.add(pintarLista);
alPintar.add(pintarArchivo);

$('#lista').addEventListener('click', (evento) => {
  const boton = evento.target.closest('.vineta');
  if (!boton) return;
  const sub = porId(boton.dataset.id);
  elegir(sub);
  irA(sub.inicio);   // PASO 2
});

function cargarEjemplo() {
  estado.nombre = EJEMPLO.nombre;
  estado.clave = 'ejemplo';   // PASO 8
  estado.duracion = EJEMPLO.duracion;
  estado.subs = EJEMPLO.subtitulos.map(([inicio, fin, texto]) => new Subtitulo(inicio, fin, texto));
  estado.elegido = estado.subs[4];
  estado.picos = leerPicos(EJEMPLO.picos);   // PASO 4
  recuperar();   // PASO 8
  video.currentTime = 12.3;   // PASO 2
  pintar();
}

// FIN PASO 1


// PASO 2: el video, y los subtítulos encima

// Una pista de subtítulos del propio video. En modo «hidden» el navegador no la dibuja, pero
// sabe qué subtítulos tocan en cada momento y avisa con «cuechange»: los dibujamos nosotros.
const pista = video.addTextTrack('subtitles', 'Español', 'es');
pista.mode = 'hidden';
const cues = new Map();   // cada subtítulo, con su VTTCue

function sincronizarPista() {
  const vivos = new Set(estado.subs);
  for (const [sub, cue] of cues) {
    if (vivos.has(sub)) continue;
    pista.removeCue(cue);
    cues.delete(sub);
  }
  for (const sub of estado.subs) {
    const cue = cues.get(sub);
    if (!cue) {
      const nuevo = new VTTCue(sub.inicio, sub.fin, sub.texto);
      pista.addCue(nuevo);
      cues.set(sub, nuevo);
    } else if (cue.startTime !== sub.inicio || cue.endTime !== sub.fin || cue.text !== sub.texto) {
      cue.startTime = sub.inicio;
      cue.endTime = sub.fin;
      cue.text = sub.texto;
    }
  }
}

function pintarEncima() {
  const ahora = video.currentTime;
  const activos = estado.subs.filter((sub) => sub.inicio <= ahora && ahora < sub.fin);
  $('#encima').replaceChildren(...activos.map((sub) => {
    const linea = document.createElement('p');
    // getCueAsHTML convierte el texto del .vtt en nodos (<b>, <i>…) sin pasar por innerHTML:
    // lo que traiga un archivo no puede ejecutar código
    linea.append(cues.get(sub).getCueAsHTML());
    linea.classList.toggle('elegido', sub === estado.elegido);
    linea.classList.toggle('cruzado', activos.length > 1);
    return linea;
  }));
}

alPintar.add(sincronizarPista);
alPintar.add(pintarEncima);
pista.addEventListener('cuechange', pintarEncima);
video.addEventListener('seeked', pintarEncima);

function irA(segundos) {
  video.currentTime = limitar(segundos, 0, estado.duracion);
  seguirCabezal();   // PASO 3
}

function reproducirOPausar() {
  if (video.paused || video.ended) video.play().catch(() => {});
  else video.pause();
}

function pintarBotonReproducir() {
  $('#reproducir use').setAttribute('href', video.paused ? '#i-play' : '#i-pausa');
  $('#reproducir span').textContent = video.paused ? 'Reproducir' : 'Pausa';
}

$('#reproducir').addEventListener('click', reproducirOPausar);
video.addEventListener('play', pintarBotonReproducir);
video.addEventListener('pause', pintarBotonReproducir);

// Lo que se mueve con el video (el reloj, el cabezal) se actualiza en cada cuadro de la pantalla
const alCuadro = new Set();
function cuadro() {
  for (const tarea of alCuadro) tarea();
  requestAnimationFrame(cuadro);
}
requestAnimationFrame(cuadro);

const reloj = $('#reloj');
alCuadro.add(() => {
  const texto = formatoVTT(video.currentTime);
  if (reloj.textContent !== texto) reloj.textContent = texto;
});

// Tu propio video: un enlace al archivo, que vive mientras esté abierta la página.
// El video no se sube a ningún lado.
let enlaceDelVideo = null;

function abrirVideo(archivo) {
  if (enlaceDelVideo) URL.revokeObjectURL(enlaceDelVideo);
  enlaceDelVideo = URL.createObjectURL(archivo);
  estado.nombre = archivo.name;
  estado.clave = `${archivo.name}:${archivo.size}`;   // PASO 8
  estado.subs = [];
  estado.elegido = null;
  estado.picos = null;   // PASO 4
  leerOnda(archivo);     // PASO 4
  recuperar();           // PASO 8
  video.src = enlaceDelVideo;
  pintar();
}

$('#abrir-video').addEventListener('click', () => $('#archivo-video').click());
$('#archivo-video').addEventListener('change', (evento) => {
  const archivo = evento.target.files[0];
  evento.target.value = '';   // así, elegir el mismo archivo otra vez también avisa
  if (archivo) abrirVideo(archivo);
});

async function medirDuracion() {
  // Los WebM que arma MediaRecorder (como los del proyecto 21) no dicen cuánto duran, y duration
  // da Infinity. Si le pedimos ir muy lejos, el navegador recorre el archivo y la encuentra.
  if (video.duration === Infinity) {
    video.currentTime = 1e9;
    while (!Number.isFinite(video.duration)) {
      await new Promise((listo) => video.addEventListener('durationchange', listo, { once: true }));
    }
    video.currentTime = 0;
  }
  estado.duracion = video.duration;
  capturarCuadros();   // PASO 4
  pintar();
}

video.addEventListener('loadedmetadata', medirDuracion);
if (video.readyState >= 1) medirDuracion();   // por si el video cargó antes que este código

video.addEventListener('error', () => {
  avisar('Este navegador no puede reproducir ese video. Prueba con un MP4 o un WebM.');
});

// FIN PASO 2


// PASO 3: la línea de tiempo

const MARGEN = 16;   // px antes del segundo 0 y después del final: así se ve la colita del primero
const linea = { zoom: 1, pxPorSegundo: 40 };
const pistaEl = $('#pista');
const pistaAncho = $('#pista-ancho');
const aX = (segundos) => MARGEN + segundos * linea.pxPorSegundo;
const aSegundos = (x) => (x - MARGEN) / linea.pxPorSegundo;

// Con zoom 1, el video entero entra en el ancho de la pista. El zoom máximo deja la línea
// en 30.000 px: un canvas más ancho que eso el navegador ya no lo dibuja.
const entra = () => (pistaEl.clientWidth - 2 * MARGEN) / Math.max(estado.duracion, 1);
const zoomMaximo = () => Math.max(1, Math.min(320, 30000 / Math.max(estado.duracion, 1)) / entra());

function medirLinea() {
  linea.zoom = limitar(linea.zoom, 1, zoomMaximo());
  linea.pxPorSegundo = entra() * linea.zoom;
  pistaAncho.style.width = `${aX(estado.duracion) + MARGEN}px`;
  $('#zoom-valor').textContent = linea.zoom === 1 ? 'Todo' : `×${Math.round(linea.zoom * 10) / 10}`;
  $('#zoom-menos').disabled = linea.zoom <= 1;
  $('#zoom-mas').disabled = linea.zoom >= zoomMaximo();
}

// La regla: un número cada tantos segundos, que queden a 70 px o más uno del otro
const PASOS_REGLA = [0.5, 1, 2, 5, 10, 15, 30, 60, 120, 300, 600, 900, 1800, 3600];

function formatoRegla(segundos) {
  const decimas = segundos % 1 ? `,${Math.round((segundos % 1) * 10)}` : '';
  return `${Math.floor(segundos / 60)}:${String(Math.floor(segundos % 60)).padStart(2, '0')}${decimas}`;
}

function pintarRegla() {
  const paso = PASOS_REGLA.find((p) => p * linea.pxPorSegundo >= 70) ?? 7200;
  const marcas = [];
  for (let k = 0; (k * paso) / 2 <= estado.duracion; k++) {
    const x = aX((k * paso) / 2);
    marcas.push(`<i class="${k % 2 ? '' : 'largo'}" style="left:${x}px"></i>`);
    if (k % 2 === 0) marcas.push(`<span style="left:${x}px">${formatoRegla((k * paso) / 2)}</span>`);
  }
  $('#regla').innerHTML = marcas.join('');
}

// Si un globo se cruza con el anterior, baja a la segunda fila para que se vean los dos
function filasDeGlobos() {
  const filas = new Map();
  let finDeLaPrimera = -Infinity;
  for (const sub of [...estado.subs].sort((a, b) => a.inicio - b.inicio)) {
    if (sub.inicio < finDeLaPrimera) {
      filas.set(sub, 2);
    } else {
      filas.set(sub, 1);
      finDeLaPrimera = sub.fin;
    }
  }
  return filas;
}

const globos = new Map();

function crearGlobo(sub) {
  const globo = document.createElement('button');
  globo.type = 'button';
  globo.className = 'globo';
  globo.dataset.id = sub.id;
  globo.innerHTML = '<b></b><span></span><i class="asa inicio" data-lado="inicio"></i><i class="asa fin" data-lado="fin"></i>';
  return globo;
}

function pintarGlobos() {
  const { cruzados, zonas } = cruces();
  const filas = filasDeGlobos();
  porCadaSub($('#globos'), globos, crearGlobo, (globo, sub, i) => {
    globo.style.left = `${aX(sub.inicio)}px`;
    globo.style.width = `${sub.duracion * linea.pxPorSegundo}px`;
    globo.classList.toggle('angosto', sub.duracion * linea.pxPorSegundo < 64);   // ahí solo entra el número
    globo.querySelector('b').textContent = i + 1;
    globo.querySelector('span').textContent = sub.plano;
    globo.classList.toggle('elegido', sub === estado.elegido);
    globo.classList.toggle('cruzado', cruzados.has(sub));
    globo.classList.toggle('fila-2', filas.get(sub) === 2);
    globo.setAttribute('aria-current', sub === estado.elegido);
    globo.setAttribute('aria-label', `Subtítulo ${i + 1}, de ${formatoCorto(sub.inicio)} a ${formatoCorto(sub.fin)}: ${sub.plano || 'sin texto'}`);
  });
  // Donde dos se pisan, un rayado cruzado: se ve aunque no se distingan los colores
  $('#zonas').replaceChildren(...zonas.map((zona) => {
    const marca = document.createElement('div');
    marca.className = 'zona';
    marca.style.left = `${aX(zona.inicio)}px`;
    marca.style.width = `${Math.max(2, (zona.fin - zona.inicio) * linea.pxPorSegundo)}px`;
    return marca;
  }));
}

function pintarLinea() {
  medirLinea();
  pintarRegla();
  pintarGlobos();
  pintarMiniaturas();   // PASO 4
  pintarOnda();         // PASO 4
}

alPintar.add(pintarLinea);
new ResizeObserver(() => pintarLinea()).observe(pistaEl);

$('#globos').addEventListener('click', (evento) => {
  const globo = evento.target.closest('.globo');
  if (!globo) return;
  if (evento.detail && seMovio) return;   // PASO 5
  const sub = porId(globo.dataset.id);
  elegir(sub);
  irA(sub.inicio);
});

// Un clic en la regla, las miniaturas o la onda lleva el video a ese segundo
pistaAncho.addEventListener('click', (evento) => {
  if (evento.target.closest('.globo')) return;
  irA(aSegundos(evento.clientX - pistaAncho.getBoundingClientRect().left));
});

// El cabezal sigue al video. Mientras se reproduce, la pista lo acompaña si se sale de la vista.
const cabezal = $('#cabezal');
function seguirCabezal() {
  const x = aX(video.currentTime);
  if (x < pistaEl.scrollLeft + 20 || x > pistaEl.scrollLeft + pistaEl.clientWidth - 40) pistaEl.scrollLeft = x - 60;
}
alCuadro.add(() => {
  cabezal.style.translate = `${aX(video.currentTime)}px`;
  if (!video.paused) seguirCabezal();
});

function cambiarZoom(factor) {
  linea.zoom = limitar(linea.zoom * factor, 1, zoomMaximo());
  pintarLinea();
  // Que el cabezal quede a la vista, en el medio
  pistaEl.scrollLeft = aX(video.currentTime) - pistaEl.clientWidth / 2;
}

$('#zoom-mas').addEventListener('click', () => cambiarZoom(2));
$('#zoom-menos').addEventListener('click', () => cambiarZoom(0.5));
// Con la rueda del mouse, la pista se desplaza de lado; con Ctrl, se acerca o se aleja
pistaEl.addEventListener('wheel', (evento) => {
  if (evento.ctrlKey || evento.metaKey) {
    evento.preventDefault();
    cambiarZoom(evento.deltaY < 0 ? 1.25 : 0.8);
  } else if (Math.abs(evento.deltaY) > Math.abs(evento.deltaX)) {
    evento.preventDefault();
    pistaEl.scrollLeft += evento.deltaY;
  }
}, { passive: false });

// FIN PASO 3


// PASO 4: las miniaturas y la onda del sonido

// Un canvas del tamaño que ocupa en la página, con más píxeles en pantallas de alta densidad
function prepararLienzo(lienzo) {
  const ancho = lienzo.clientWidth;
  const alto = lienzo.clientHeight;
  const escala = Math.min(devicePixelRatio || 1, 32000 / Math.max(ancho, 1));
  lienzo.width = Math.round(ancho * escala);
  lienzo.height = Math.round(alto * escala);
  const ctx = lienzo.getContext('2d');
  ctx.setTransform(escala, 0, 0, escala, 0, 0);
  return ctx;
}

// Dibuja una imagen (o un video, o un canvas) llenando la caja: lo que sobra se recorta parejo
function cubrir(ctx, imagen, x, y, ancho, alto) {
  const iw = imagen.videoWidth || imagen.width;
  const ih = imagen.videoHeight || imagen.height;
  const escala = Math.max(ancho / iw, alto / ih);
  const sw = ancho / escala;
  const sh = alto / escala;
  ctx.drawImage(imagen, (iw - sw) / 2, (ih - sh) / 2, sw, sh, x, y, ancho, alto);
}

// Para sacar fotos del video sin mover el de verdad, usamos un segundo <video> que nadie ve
const muestras = document.createElement('video');
muestras.muted = true;
muestras.preload = 'auto';
let cuadros = [];   // { segundo, lienzo }: una foto chica cada tanto
let tanda = 0;      // si se abre otro video a medias, la tanda anterior se abandona

const esperar = (elemento, evento) => new Promise((listo) => elemento.addEventListener(evento, listo, { once: true }));

async function capturarCuadros() {
  const esta = ++tanda;
  cuadros = [];
  muestras.src = video.currentSrc;
  await esperar(muestras, 'loadeddata');
  // Una por segundo, entre 8 y 60
  const total = limitar(Math.ceil(estado.duracion), 8, 60);
  for (let k = 0; k < total; k++) {
    const segundo = ((k + 0.5) * estado.duracion) / total;
    muestras.currentTime = segundo;
    await esperar(muestras, 'seeked');
    if (esta !== tanda) return;
    const lienzo = document.createElement('canvas');
    lienzo.width = 128;
    lienzo.height = 72;
    cubrir(lienzo.getContext('2d'), muestras, 0, 0, 128, 72);
    cuadros.push({ segundo, lienzo });
    if (k % 6 === 5) pintarMiniaturas();   // que vayan apareciendo
  }
  pintarMiniaturas();
}

function pintarMiniaturas() {
  const lienzo = $('#miniaturas');
  const ctx = prepararLienzo(lienzo);
  const alto = lienzo.clientHeight;
  const anchoFoto = (alto * 16) / 9;
  const final = aX(estado.duracion);
  if (!cuadros.length) return;
  for (let x = aX(0); x < final; x += anchoFoto) {
    // La foto más cercana al medio de este lugar
    const segundo = aSegundos(x + anchoFoto / 2);
    const cerca = cuadros.reduce((mejor, c) => (Math.abs(c.segundo - segundo) < Math.abs(mejor.segundo - segundo) ? c : mejor));
    cubrir(ctx, cerca.lienzo, x, 0, Math.min(anchoFoto, final - x), alto);
    ctx.fillStyle = '#000';
    ctx.fillRect(x, 0, 1, alto);
  }
}

// El sonido: el navegador decodifica el archivo entero y nos da las muestras (números de -1 a 1).
// De cada cincuentavo de segundo guardamos el pico, escalado para que el más fuerte sea 1.
const PICOS_POR_SEGUNDO = 50;

function picosDe(sonido) {
  const canales = Array.from({ length: sonido.numberOfChannels }, (_, i) => sonido.getChannelData(i));
  const porPico = Math.floor(sonido.sampleRate / PICOS_POR_SEGUNDO);
  const picos = new Float32Array(Math.ceil(sonido.length / porPico));
  let maximo = 0;
  for (let k = 0; k < picos.length; k++) {
    let pico = 0;
    for (const canal of canales) {
      for (let i = k * porPico, fin = Math.min(i + porPico, canal.length); i < fin; i++) {
        const valor = Math.abs(canal[i]);
        if (valor > pico) pico = valor;
      }
    }
    picos[k] = pico;
    if (pico > maximo) maximo = pico;
  }
  return maximo ? picos.map((pico) => pico / maximo) : picos;
}

// Los picos del ejemplo vienen escritos como letras: de '0' a 'z' (0 a 35, en base 36)
const leerPicos = (texto) => Float32Array.from(texto, (letra) => parseInt(letra, 36) / 35);

async function leerOnda(archivo) {
  try {
    const datos = await archivo.arrayBuffer();
    const sonido = await new OfflineAudioContext(1, 1, 44100).decodeAudioData(datos);
    if (estado.nombre !== archivo.name) return;   // mientras tanto se abrió otro
    estado.picos = picosDe(sonido);
  } catch {
    if (estado.nombre !== archivo.name) return;
    estado.picos = null;
    avisar('No pudimos leer el sonido de este video: la línea de tiempo va sin onda.');
  }
  pintar();
}

function pintarOnda() {
  const lienzo = $('#onda');
  const ctx = prepararLienzo(lienzo);
  const alto = lienzo.clientHeight;
  const medio = alto / 2;
  const picos = estado.picos;
  if (!picos) {
    ctx.fillStyle = '#2d3455';
    ctx.fillRect(aX(0), medio - 1, aX(estado.duracion) - aX(0), 2);
    return;
  }
  // Donde hay un subtítulo la onda va encendida; donde no, apagada:
  // así se ve si alguien habla y le falta su subtítulo
  const ocupados = [...estado.subs].sort((a, b) => a.inicio - b.inicio);
  let k = 0;
  const BARRA = 3;   // 2 px de barra y 1 de aire
  for (let x = aX(0); x < aX(estado.duracion); x += BARRA) {
    const desde = Math.floor(aSegundos(x) * PICOS_POR_SEGUNDO);
    const hasta = Math.max(desde + 1, Math.floor(aSegundos(x + BARRA) * PICOS_POR_SEGUNDO));
    let pico = 0;
    for (let p = desde; p < hasta && p < picos.length; p++) pico = Math.max(pico, picos[p]);
    const segundo = aSegundos(x + 1);
    while (k < ocupados.length && ocupados[k].fin <= segundo) k++;
    const conSubtitulo = ocupados.slice(k, k + 3).some((sub) => sub.inicio <= segundo && segundo < sub.fin);
    const barra = Math.max(2, pico * (alto - 6));
    ctx.fillStyle = conSubtitulo ? '#19b5fe' : 'rgba(25, 181, 254, .38)';
    ctx.fillRect(x, medio - barra / 2, 2, barra);
  }
}

// FIN PASO 4


// PASO 5: mover y estirar los globos

const MINIMO = 0.3;   // un subtítulo dura por lo menos esto, en segundos
const IMAN = 8;       // px: a esta distancia, un borde se pega al de otro globo o al cabezal
let arrastre = null;
let seMovio = false;

// Redondea a 0,05 s, salvo que esté cerca de un borde de otro globo o del cabezal: ahí se pega
function pegar(segundos, quien) {
  const bordes = [video.currentTime];
  for (const sub of estado.subs) if (sub !== quien) bordes.push(sub.inicio, sub.fin);
  const cerca = bordes.find((borde) => Math.abs(borde - segundos) * linea.pxPorSegundo <= IMAN);
  return cerca === undefined ? { segundos: Math.round(segundos * 20) / 20, pegado: false } : { segundos: cerca, pegado: true };
}

$('#globos').addEventListener('pointerdown', (evento) => {
  const globo = evento.target.closest('.globo');
  if (!globo || evento.button !== 0) return;
  const sub = porId(globo.dataset.id);
  arrastre = {
    sub,
    globo,
    lado: evento.target.dataset.lado ?? 'mover',   // 'inicio', 'fin' o 'mover'
    x: evento.clientX,
    inicio: sub.inicio,
    fin: sub.fin,
  };
  seMovio = false;
  // Desde ahora, los movimientos de este puntero le llegan al globo aunque se salga de él
  globo.setPointerCapture(evento.pointerId);
});

$('#globos').addEventListener('pointermove', (evento) => {
  if (!arrastre) return;
  const dx = evento.clientX - arrastre.x;
  if (!seMovio && Math.abs(dx) < 4) return;   // un clic que tiembla no es un arrastre
  if (!seMovio) {
    seMovio = true;
    arrastre.globo.classList.add('arrastrando');
    estado.elegido = arrastre.sub;
  }
  const { sub, lado, inicio, fin } = arrastre;
  const delta = dx / linea.pxPorSegundo;
  if (lado === 'mover') {
    // Se mueve entero: se pega por el principio o, si no, por el final
    const dura = fin - inicio;
    const porInicio = pegar(inicio + delta, sub);
    const porFin = pegar(fin + delta, sub);
    const nuevo = porInicio.pegado || !porFin.pegado ? porInicio.segundos : porFin.segundos - dura;
    sub.inicio = redondear(limitar(nuevo, 0, estado.duracion - dura));
    sub.fin = redondear(sub.inicio + dura);
  } else if (lado === 'inicio') {
    sub.inicio = redondear(limitar(pegar(inicio + delta, sub).segundos, 0, sub.fin - MINIMO));
  } else {
    sub.fin = redondear(limitar(pegar(fin + delta, sub).segundos, sub.inicio + MINIMO, estado.duracion));
  }
  pintar();
});

function soltar() {
  if (!arrastre) return;
  const { sub, lado, globo } = arrastre;
  globo.classList.remove('arrastrando');
  arrastre = null;
  if (!seMovio) return;   // fue un clic: lo atiende «click»
  // Recién al soltar se reordena la lista: mover el globo en el DOM a medio arrastre lo soltaría
  ordenar();
  pintar();
  // El video salta al borde que moviste, para que veas con qué cuadro empieza o termina
  irA(lado === 'fin' ? sub.fin - 0.04 : sub.inicio);
}

$('#globos').addEventListener('pointerup', soltar);
$('#globos').addEventListener('pointercancel', () => {
  if (!arrastre) return;
  arrastre.sub.inicio = arrastre.inicio;
  arrastre.sub.fin = arrastre.fin;
  seMovio = false;
  soltar();
  pintar();
});

// Con el teclado: sobre un globo, ← y → lo mueven; con Mayúsculas, estiran su final
$('#globos').addEventListener('keydown', (evento) => {
  const globo = evento.target.closest('.globo');
  if (!globo || !['ArrowLeft', 'ArrowRight'].includes(evento.key) || evento.altKey || evento.ctrlKey || evento.metaKey) return;
  evento.preventDefault();
  evento.stopPropagation();   // las flechas sueltas mueven el video (PASO 7); sobre un globo, el globo
  const sub = porId(globo.dataset.id);
  const paso = evento.key === 'ArrowLeft' ? -0.1 : 0.1;
  if (evento.shiftKey) {
    sub.fin = redondear(limitar(sub.fin + paso, sub.inicio + MINIMO, estado.duracion));
  } else {
    const dura = sub.duracion;
    sub.inicio = redondear(limitar(sub.inicio + paso, 0, estado.duracion - dura));
    sub.fin = redondear(sub.inicio + dura);
  }
  estado.elegido = sub;
  ordenar();
  pintar();
  globos.get(sub).focus();   // si cambió de lugar en la lista, el navegador le quitó el foco
});

// FIN PASO 5


// PASO 6: escribir el texto, con negrita y cursiva

// Dentro del editor, el texto es una lista de letras que saben si van en negrita o en cursiva:
// [{ c: '¡', b: false, i: false }, …], y un salto de línea es la letra '\n'.
// Leer el editor como letras, cambiarlas y volver a dibujarlo es más fácil y predecible
// que pelearse con las etiquetas que arma el navegador mientras escribes.
const editor = $('#texto');

// Las letras de cualquier nodo: el editor, un pedazo de él o lo que devuelve getCueAsHTML
function letrasDe(nodo, b = false, i = false, letras = []) {
  for (const hijo of nodo.childNodes) {
    if (hijo.nodeType === Node.TEXT_NODE) {
      //   es el espacio «que no corta» que mete el navegador al escribir dos espacios seguidos
      for (const c of hijo.data.replace(/ /g, ' ').split('')) letras.push({ c, b, i });
    } else if (hijo.nodeName === 'BR') {
      letras.push({ c: '\n', b: false, i: false });
    } else if (hijo.nodeType === Node.ELEMENT_NODE) {
      // Chrome y Safari meten cada línea nueva en un <div>
      const esBloque = hijo.nodeName === 'DIV' || hijo.nodeName === 'P';
      if (esBloque && letras.length && letras.at(-1).c !== '\n') letras.push({ c: '\n', b: false, i: false });
      const negrita = b || hijo.nodeName === 'B' || hijo.nodeName === 'STRONG';
      const cursiva = i || hijo.nodeName === 'I' || hijo.nodeName === 'EM';
      letrasDe(hijo, negrita, cursiva, letras);
    }
  }
  return letras;
}

// El texto de un .vtt, convertido en letras (con el lector del propio navegador)
const letrasDeVTT = (texto) => letrasDe(new VTTCue(0, 1, texto).getCueAsHTML());

// Sin espacios de más, sin líneas vacías (en un .vtt, una línea vacía termina el subtítulo)
function limpiarLetras(letras) {
  const limpias = [];
  for (const letra of letras) {
    const ultima = limpias.at(-1);
    if (letra.c === '\n') {
      while (limpias.at(-1)?.c === ' ') limpias.pop();
      if (limpias.length && limpias.at(-1).c !== '\n') limpias.push({ c: '\n', b: false, i: false });
    } else if (/\s/.test(letra.c)) {
      if (ultima && ultima.c !== ' ' && ultima.c !== '\n') limpias.push({ ...letra, c: ' ' });
    } else {
      limpias.push(letra);
    }
  }
  while (limpias.length && /\s/.test(limpias.at(-1).c)) limpias.pop();
  return limpias;
}

const escapar = (texto) => texto.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// Las letras, escritas como en el .vtt: los tramos con el mismo estilo, entre <b> o <i>
function vttDeLetras(letras) {
  const tramos = [];
  for (const letra of limpiarLetras(letras)) {
    const ultimo = tramos.at(-1);
    if (ultimo && ultimo.b === letra.b && ultimo.i === letra.i) ultimo.texto += letra.c;
    else tramos.push({ texto: letra.c, b: letra.b, i: letra.i });
  }
  return tramos.map(({ texto, b, i }) => {
    let vtt = escapar(texto);
    if (i) vtt = `<i>${vtt}</i>`;
    if (b) vtt = `<b>${vtt}</b>`;
    return vtt;
  }).join('');
}

// Dibuja las letras en el editor: cada tramo con el mismo estilo, un <br> por salto de línea
function dibujarLetras(letras) {
  const nodos = [];
  let tramo = null;
  for (const letra of letras) {
    if (letra.c === '\n') {
      nodos.push(document.createElement('br'));
      tramo = null;
    } else if (tramo && tramo.b === letra.b && tramo.i === letra.i) {
      tramo.texto += letra.c;
    } else {
      tramo = { texto: letra.c, b: letra.b, i: letra.i };
      nodos.push(tramo);
    }
  }
  editor.replaceChildren(...nodos.map((nodo) => {
    if (nodo instanceof Node) return nodo;
    let elemento = document.createTextNode(nodo.texto);
    for (const [activo, etiqueta] of [[nodo.i, 'i'], [nodo.b, 'b']]) {
      if (!activo) continue;
      const envoltorio = document.createElement(etiqueta);
      envoltorio.append(elemento);
      elemento = envoltorio;
    }
    return elemento;
  }));
  // Un salto de línea al final no se ve si no le sigue nada: otro <br> le da su línea
  if (letras.at(-1)?.c === '\n') editor.append(document.createElement('br'));
}

// Cuántas letras hay desde el principio del editor hasta un punto de la selección
function posicion(nodo, offset) {
  const rango = document.createRange();
  rango.setStart(editor, 0);
  rango.setEnd(nodo, offset);
  return letrasDe(rango.cloneContents()).length;
}

// El punto (nodo y offset) donde está la letra número «indice», en el editor ya dibujado
function puntoEn(indice) {
  let quedan = indice;
  const recorrido = document.createTreeWalker(editor, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  for (let nodo = recorrido.nextNode(); nodo; nodo = recorrido.nextNode()) {
    if (nodo.nodeType === Node.TEXT_NODE) {
      if (quedan <= nodo.length) return [nodo, quedan];
      quedan -= nodo.length;
    } else if (nodo.nodeName === 'BR') {
      if (quedan === 0) return [nodo.parentNode, [...nodo.parentNode.childNodes].indexOf(nodo)];
      quedan -= 1;
    }
  }
  return [editor, editor.childNodes.length];
}

function seleccionar(desde, hasta) {
  const rango = document.createRange();
  rango.setStart(...puntoEn(desde));
  rango.setEnd(...puntoEn(hasta));
  const seleccion = getSelection();
  seleccion.removeAllRanges();
  seleccion.addRange(rango);
}

// Desde qué letra y hasta cuál va la selección, si está en el editor
function seleccionEnEditor() {
  const seleccion = getSelection();
  if (!seleccion.rangeCount || !editor.contains(seleccion.anchorNode)) return null;
  const rango = seleccion.getRangeAt(0);
  return { desde: posicion(rango.startContainer, rango.startOffset), hasta: posicion(rango.endContainer, rango.endOffset) };
}

let subEnEditor = null;     // el subtítulo que muestra el editor
let textoEnEditor = null;   // y su texto, tal como lo escribimos nosotros

// Lo que hay en el editor pasa al subtítulo
function leerEditor() {
  const sub = estado.elegido;
  if (!sub) return;
  sub.texto = textoEnEditor = vttDeLetras(letrasDe(editor));
  pintar();
}

function alternar(formato) {
  const elegido = seleccionEnEditor();
  if (!elegido) return;
  let { desde, hasta } = elegido;
  const letras = letrasDe(editor);
  // Sin nada seleccionado, la palabra donde está el cursor
  if (desde === hasta) {
    while (desde > 0 && /\S/.test(letras[desde - 1].c)) desde--;
    while (hasta < letras.length && /\S/.test(letras[hasta].c)) hasta++;
  }
  const tramo = letras.slice(desde, hasta).filter((letra) => letra.c !== '\n');
  if (!tramo.length) return;
  // Si ya estaba todo en negrita, se le quita; si no, se le pone a todo
  const poner = !tramo.every((letra) => letra[formato]);
  for (const letra of tramo) letra[formato] = poner;
  dibujarLetras(letras);
  editor.focus();
  seleccionar(desde, hasta);
  leerEditor();
  pintarBotonesFormato();
}

// Escribe un texto donde está la selección (al pegar, o al apretar Enter)
function escribir(texto) {
  const elegido = seleccionEnEditor();
  if (!elegido) return;
  const { desde, hasta } = elegido;
  const letras = letrasDe(editor);
  const modelo = letras[desde - 1] ?? letras[hasta] ?? { b: false, i: false };   // el estilo de la letra de antes
  const nuevas = texto.replace(/\r\n?/g, '\n').split('').map((c) => ({ c, b: modelo.b, i: modelo.i }));
  letras.splice(desde, hasta - desde, ...nuevas);
  dibujarLetras(letras);
  seleccionar(desde + nuevas.length, desde + nuevas.length);
  leerEditor();
}

function pintarBotonesFormato() {
  const elegido = seleccionEnEditor();
  let b = false;
  let i = false;
  if (elegido) {
    const letras = letrasDe(editor);
    const { desde, hasta } = elegido;
    // Con el cursor quieto, manda la letra de antes (es el estilo con que vas a escribir)
    const tramo = (desde === hasta ? letras.slice(Math.max(0, desde - 1), desde) : letras.slice(desde, hasta)).filter((l) => l.c !== '\n');
    b = tramo.length > 0 && tramo.every((letra) => letra.b);
    i = tramo.length > 0 && tramo.every((letra) => letra.i);
  }
  $('#negrita').setAttribute('aria-pressed', b);
  $('#cursiva').setAttribute('aria-pressed', i);
}

editor.addEventListener('input', leerEditor);
editor.addEventListener('keydown', (evento) => {
  const tecla = evento.key.toLowerCase();
  if ((evento.ctrlKey || evento.metaKey) && !evento.altKey && (tecla === 'b' || tecla === 'i')) {
    evento.preventDefault();
    alternar(tecla);
  } else if (evento.key === 'Escape') {
    evento.preventDefault();
    editor.blur();   // vuelven a andar los atajos
  }
});
editor.addEventListener('beforeinput', (evento) => {
  const tipo = evento.inputType;
  if (tipo === 'formatBold' || tipo === 'formatItalic') {
    evento.preventDefault();
    alternar(tipo === 'formatBold' ? 'b' : 'i');
  } else if (tipo.startsWith('format') || tipo === 'insertFromDrop') {
    evento.preventDefault();   // subrayado, colores, arrastrar HTML: un .vtt solo lleva negrita y cursiva
  } else if (tipo === 'insertParagraph' || tipo === 'insertLineBreak') {
    evento.preventDefault();
    escribir('\n');
  }
});
// Al pegar, solo el texto: nada de los estilos de la página de donde vino
editor.addEventListener('paste', (evento) => {
  evento.preventDefault();
  escribir(evento.clipboardData.getData('text/plain'));
});
document.addEventListener('selectionchange', pintarBotonesFormato);

for (const [boton, formato] of [['#negrita', 'b'], ['#cursiva', 'i']]) {
  // Que apretar el botón no le quite la selección al editor
  $(boton).addEventListener('pointerdown', (evento) => evento.preventDefault());
  $(boton).addEventListener('click', () => alternar(formato));
}

function avisosDe(sub) {
  const avisos = [];
  for (const otro of estado.subs) {
    if (otro === sub) continue;
    const n = estado.subs.indexOf(otro) + 1;
    if (otro.inicio <= sub.inicio && sub.inicio < otro.fin) {
      avisos.push(`Empieza ${formatoSegundos(otro.fin - sub.inicio)} s antes de que termine el ${n}: se ven los dos juntos.`);
    } else if (sub.inicio < otro.inicio && otro.inicio < sub.fin) {
      avisos.push(`Termina ${formatoSegundos(sub.fin - otro.inicio)} s después de que empieza el ${n}: se ven los dos juntos.`);
    }
  }
  const lps = Math.round(sub.letrasPorSegundo);
  if (!sub.plano.trim()) avisos.push('Está vacío: escribe lo que se dice, o bórralo.');
  else if (lps > 21) avisos.push(`Se lee muy rápido: ${lps} letras por segundo. Lo cómodo es hasta 17: alárgalo o acorta el texto.`);
  else if (lps > 17) avisos.push(`Se lee un poco rápido: ${lps} letras por segundo. Lo cómodo es hasta 17.`);
  if (sub.duracion < 1) avisos.push('Dura menos de un segundo: casi no se alcanza a leer.');
  const lineas = sub.plano.split('\n').length;
  if (lineas > 2) avisos.push(`Tiene ${lineas} líneas: en pantalla caben dos.`);
  return avisos;
}

function pintarEditor() {
  const sub = estado.elegido;
  $('#editor-vacio').hidden = Boolean(sub);
  $('#editor-lleno').hidden = !sub;
  $('#editor-n').textContent = sub ? estado.subs.indexOf(sub) + 1 : '';
  $('#editor-de').textContent = sub ? `de ${estado.subs.length}` : '';
  if (!sub) {
    subEnEditor = null;
    return;
  }
  // El texto se vuelve a dibujar solo si cambió por otro lado: si no, se perdería el cursor
  if (sub !== subEnEditor || sub.texto !== textoEnEditor) {
    dibujarLetras(letrasDeVTT(sub.texto));
    subEnEditor = sub;
    textoEnEditor = sub.texto;
  }
  for (const campo of ['inicio', 'fin']) {
    const entrada = $(`#${campo}`);
    if (document.activeElement === entrada) continue;   // no le cambiamos el número a quien lo escribe
    entrada.value = formatoVTT(sub[campo]);
    entrada.removeAttribute('aria-invalid');
  }
  $('#dura').textContent = `${formatoSegundos(sub.duracion)} s`;
  const lps = sub.letrasPorSegundo;
  $('#lps').textContent = Math.round(lps);
  $('#lps').className = lps <= 17 ? 'bien' : lps <= 21 ? 'rapido' : 'muy-rapido';
  $('#avisos').replaceChildren(...avisosDe(sub).map((texto) => {
    const li = document.createElement('li');
    li.innerHTML = '<svg class="i" aria-hidden="true"><use href="#i-alerta"/></svg><span></span>';
    li.querySelector('span').textContent = texto;
    return li;
  }));
}

alPintar.add(pintarEditor);

// Los tiempos escritos a mano
function cambiarTiempo(campo, entrada) {
  const sub = estado.elegido;
  if (!sub) return;
  const segundos = leerTiempo(entrada.value);
  const inicio = campo === 'inicio' ? segundos : sub.inicio;
  const fin = campo === 'fin' ? segundos : sub.fin;
  let problema = null;
  if (segundos === null) problema = 'No entendimos ese tiempo. Escríbelo así: 12,5 o 0:12,5.';
  else if (inicio < 0 || fin > estado.duracion + 0.001) problema = 'Ese tiempo queda fuera del video.';
  else if (fin - inicio < MINIMO) problema = 'Tiene que terminar por lo menos 0,3 s después de empezar.';
  if (problema) {
    entrada.setAttribute('aria-invalid', 'true');
    avisar(problema);
    return;
  }
  entrada.removeAttribute('aria-invalid');
  sub[campo] = segundos;
  ordenar();
  pintar();
  entrada.value = formatoVTT(segundos);
}

for (const campo of ['inicio', 'fin']) {
  const entrada = $(`#${campo}`);
  entrada.addEventListener('change', () => cambiarTiempo(campo, entrada));
  entrada.addEventListener('keydown', (evento) => {
    if (evento.key !== 'Escape' || !estado.elegido) return;
    entrada.value = formatoVTT(estado.elegido[campo]);   // Esc deshace lo escrito
    entrada.removeAttribute('aria-invalid');
    entrada.blur();
  });
}

// FIN PASO 6


// PASO 7: los atajos J, K y L, y crear, dividir y borrar

// Como en los editores de video: L avanza, J retrocede y K frena.
// Apretar L otra vez va más rápido (×2, ×4), y J lo mismo hacia atrás.
let velocidad = 0;   // 1, 2 o 4 hacia adelante; -1, -2 o -4 hacia atrás; 0, quieto
let haciaAtras = 0;  // hacia atrás, el segundo al que va el video

function andar(sentido) {
  velocidad = Math.sign(velocidad) === sentido ? limitar(velocidad * 2, -4, 4) : sentido;
  if (velocidad > 0) {
    video.playbackRate = velocidad;
    video.play().catch(() => {});
  } else {
    haciaAtras = video.currentTime;
    video.pause();
  }
  pintarVelocidad();
}

function frenar() {
  velocidad = 0;
  video.pause();
  pintarVelocidad();
}

function pintarVelocidad() {
  const cartel = $('#velocidad');
  cartel.hidden = velocidad === 0 || velocidad === 1;
  cartel.textContent = velocidad < 0 ? `Atrás ×${-velocidad}` : `×${velocidad}`;
}

// Un video no se reproduce hacia atrás: en cada cuadro lo hacemos saltar un poco para atrás
let cuadroAnterior = performance.now();
alCuadro.add(() => {
  const ahora = performance.now();
  const pasado = (ahora - cuadroAnterior) / 1000;
  cuadroAnterior = ahora;
  if (velocidad >= 0) return;
  haciaAtras = Math.max(0, haciaAtras + velocidad * pasado);
  if (!video.seeking) video.currentTime = haciaAtras;   // mientras busca el cuadro anterior, esperamos
  seguirCabezal();
  if (haciaAtras === 0) frenar();
});

// Si el video se detiene o arranca por otro lado (el botón, el final), la velocidad lo acompaña.
// Los eventos llegan un rato después: si mientras tanto apretaste otra tecla, ya no valen.
video.addEventListener('pause', () => {
  if (velocidad > 0 && video.paused) frenar();
});
video.addEventListener('play', () => {
  if (velocidad > 0 || video.paused) return;
  velocidad = 1;
  video.playbackRate = 1;
  pintarVelocidad();
});

function nuevoAqui() {
  const inicio = redondear(video.currentTime);
  if (inicio > estado.duracion - MINIMO) {
    avisar('Ya estás al final del video: vuelve un poco para crear uno.');
    return;
  }
  // Dura 2 segundos, o menos si el siguiente empieza antes
  const siguiente = estado.subs.find((sub) => sub.inicio > inicio);
  let fin = Math.min(inicio + 2, estado.duracion);
  if (siguiente && siguiente.inicio - inicio >= MINIMO) fin = Math.min(fin, siguiente.inicio);
  const sub = new Subtitulo(inicio, fin);
  estado.subs.push(sub);
  ordenar();
  frenar();
  elegir(sub);
  const globo = globos.get(sub);
  globo.classList.add('nuevo');
  globo.addEventListener('animationend', () => globo.classList.remove('nuevo'), { once: true });
  editor.focus();
}

function marcar(campo) {
  const sub = estado.elegido;
  if (!sub) {
    avisar('Primero elige un subtítulo.');
    return;
  }
  const ahora = redondear(video.currentTime);
  if (campo === 'inicio' && ahora > sub.fin - MINIMO) {
    avisar('Para empezar aquí, tendría que terminar después: mueve primero el final (O).');
  } else if (campo === 'fin' && ahora < sub.inicio + MINIMO) {
    avisar('Para terminar aquí, tendría que empezar antes: mueve primero el comienzo (I).');
  } else {
    sub[campo] = ahora;
    ordenar();
    pintar();
  }
}

function borrar() {
  const sub = estado.elegido;
  if (!sub) return;
  const i = estado.subs.indexOf(sub);
  estado.subs.splice(i, 1);
  estado.elegido = estado.subs[i] ?? estado.subs[i - 1] ?? null;
  pintar();
  avisar(`Borraste el subtítulo ${i + 1}.`);
}

// Lo parte en dos donde está el video (o por la mitad), y el texto en el espacio más cercano
function dividir() {
  const sub = estado.elegido;
  if (!sub) return;
  if (sub.duracion < 2 * MINIMO) {
    avisar('Es muy corto para dividirlo.');
    return;
  }
  const ahora = video.currentTime;
  const dentro = ahora >= sub.inicio + MINIMO && ahora <= sub.fin - MINIMO;
  const corte = redondear(dentro ? ahora : (sub.inicio + sub.fin) / 2);
  const letras = letrasDeVTT(sub.texto);
  let donde = Math.round((letras.length * (corte - sub.inicio)) / sub.duracion);
  const espacios = letras.flatMap((letra, k) => (/\s/.test(letra.c) ? [k] : []));
  if (espacios.length) donde = espacios.reduce((mejor, k) => (Math.abs(k - donde) < Math.abs(mejor - donde) ? k : mejor));
  const nuevo = new Subtitulo(corte, sub.fin, vttDeLetras(letras.slice(donde)));
  sub.fin = corte;
  sub.texto = vttDeLetras(letras.slice(0, donde));
  estado.subs.push(nuevo);
  ordenar();
  elegir(nuevo);
}

$('#atras').addEventListener('click', () => andar(-1));
$('#adelante').addEventListener('click', () => andar(1));
$('#nuevo').addEventListener('click', nuevoAqui);
$('#dividir').addEventListener('click', dividir);
$('#borrar').addEventListener('click', borrar);

document.addEventListener('keydown', (evento) => {
  if (evento.defaultPrevented || evento.altKey || evento.ctrlKey || evento.metaKey) return;
  const donde = evento.target;
  if (donde.isContentEditable || donde.matches('input, textarea')) return;   // escribiendo, las letras son letras
  const enBoton = donde.matches('button');
  const tecla = evento.key.length === 1 ? evento.key.toLowerCase() : evento.key;
  if ((tecla === 'j' || tecla === 'k' || tecla === 'l') && evento.repeat) return;
  if (tecla === 'j') andar(-1);
  else if (tecla === 'k') frenar();
  else if (tecla === 'l') andar(1);
  else if (tecla === 'i') marcar('inicio');
  else if (tecla === 'o') marcar('fin');
  else if (tecla === ' ' && !enBoton) video.paused && velocidad === 0 ? andar(1) : frenar();
  else if (tecla === 'Enter' && !enBoton) nuevoAqui();
  else if (tecla === 'Delete' || tecla === 'Backspace') borrar();
  else if (tecla === 'ArrowLeft' || tecla === 'ArrowRight') {
    frenar();
    irA(video.currentTime + (tecla === 'ArrowLeft' ? -1 : 1) * (evento.shiftKey ? 1 : 0.1));
  } else if (tecla === 'Escape' && velocidad !== 0) frenar();
  else return;
  evento.preventDefault();
});

// FIN PASO 7


// PASO 8: descargar el .vtt, abrir uno, y guardar solo

function armarVTT() {
  const conTexto = estado.subs.filter((sub) => sub.plano.trim());
  const bloques = conTexto.map((sub, i) => `${i + 1}\n${formatoVTT(sub.inicio)} --> ${formatoVTT(sub.fin)}\n${sub.texto}`);
  return `WEBVTT\n\n${bloques.join('\n\n')}\n`;
}

function descargar() {
  const vacios = estado.subs.filter((sub) => !sub.plano.trim()).length;
  if (estado.subs.length === vacios) {
    avisar('Todavía no hay subtítulos con texto para descargar.');
    return;
  }
  const enlace = document.createElement('a');
  enlace.href = URL.createObjectURL(new Blob([armarVTT()], { type: 'text/vtt' }));
  enlace.download = `${estado.nombre.replace(/\.[^.]+$/, '') || 'subtitulos'}.vtt`;
  enlace.click();
  setTimeout(() => URL.revokeObjectURL(enlace.href), 1000);
  const afuera = vacios === 0 ? '' : vacios === 1 ? ' Uno vacío quedó afuera.' : ` ${vacios} vacíos quedaron afuera.`;
  avisar(`Descargaste ${enlace.download}.${afuera}`);
}

// Lee un .vtt: bloques separados por una línea vacía, cada uno con «inicio --> fin» y el texto
function leerVTT(texto) {
  const todo = texto.replace(/^﻿/, '').replace(/\r\n?/g, '\n');
  if (!/^WEBVTT(\s|$)/.test(todo)) return null;
  const subs = [];
  for (const bloque of todo.split(/\n{2,}/).slice(1)) {
    const filas = bloque.split('\n');
    const k = filas.findIndex((fila) => fila.includes('-->'));
    if (k === -1) continue;   // NOTE, STYLE o REGION: no son subtítulos
    const [, desde = '', hasta = ''] = filas[k].match(/^\s*(\S+)\s+-->\s+(\S+)/) ?? [];
    const inicio = leerTiempo(desde);
    const fin = leerTiempo(hasta);
    if (inicio === null || fin === null || fin <= inicio) continue;
    // El texto pasa por letras: queda solo la negrita y la cursiva, bien escritas
    subs.push(new Subtitulo(inicio, fin, vttDeLetras(letrasDeVTT(filas.slice(k + 1).join('\n')))));
  }
  return subs;
}

async function abrirVTT(archivo) {
  const subs = leerVTT(await archivo.text());
  if (!subs?.length) {
    avisar(`${archivo.name} no parece un .vtt: tiene que empezar con WEBVTT y tener tiempos como 00:00:01.000 --> 00:00:03.500.`);
    return;
  }
  estado.subs = subs;
  ordenar();
  estado.elegido = estado.subs[0];
  pintar();
  const tarde = subs.filter((sub) => sub.fin > estado.duracion + 0.001).length;
  avisar(`Abriste ${archivo.name}: ${subs.length === 1 ? '1 subtítulo' : `${subs.length} subtítulos`}.${tarde ? ` ${tarde} terminan después del final del video.` : ''}`);
}

$('#descargar').addEventListener('click', descargar);
$('#abrir-vtt').addEventListener('click', () => $('#archivo-vtt').click());
$('#archivo-vtt').addEventListener('change', (evento) => {
  const archivo = evento.target.files[0];
  evento.target.value = '';
  if (archivo) abrirVTT(archivo);
});
document.addEventListener('keydown', (evento) => {
  if ((evento.ctrlKey || evento.metaKey) && !evento.altKey && evento.key.toLowerCase() === 's') {
    evento.preventDefault();   // si no, el navegador guarda la página
    descargar();
  }
});

// Cada cambio queda guardado en el navegador, con el nombre y el tamaño del video:
// si cierras la pestaña y vuelves a abrir el mismo video, tus subtítulos siguen ahí
function guardar() {
  if (!estado.clave) return;
  const datos = {
    subtitulos: estado.subs.map((sub) => [sub.inicio, sub.fin, sub.texto]),
    elegido: estado.subs.indexOf(estado.elegido),
  };
  try {
    localStorage.setItem(`globo:${estado.clave}`, JSON.stringify(datos));
  } catch {
    // sin lugar, o con el almacenamiento bloqueado: se sigue editando igual
  }
}

function recuperar() {
  let datos = null;
  try {
    datos = JSON.parse(localStorage.getItem(`globo:${estado.clave}`));
  } catch {
    return;
  }
  if (!Array.isArray(datos?.subtitulos)) return;
  // Lo guardado se revisa como si viniera de afuera: tiempos que sean números y texto limpio
  estado.subs = datos.subtitulos
    .filter(([inicio, fin, texto]) => Number.isFinite(inicio) && Number.isFinite(fin) && fin > inicio && typeof texto === 'string')
    .map(([inicio, fin, texto]) => new Subtitulo(inicio, fin, vttDeLetras(letrasDeVTT(texto))));
  ordenar();
  estado.elegido = estado.subs[datos.elegido] ?? estado.subs[0] ?? null;
}

alPintar.add(guardar);

// FIN PASO 8


// ARRANQUE (desde el PASO 1): el ejemplo, listo para editar
cargarEjemplo();
