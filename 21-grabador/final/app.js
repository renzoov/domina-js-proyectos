// ─────────────────────────────────────────────────────────────
// Grabador de pantalla y cámara: Cabina
// Proyecto 21 de domina-js: https://domina-js.pages.dev/proyectos
//
// El código va en el orden en que se construye en la guía.
// Cada parte empieza con «PASO n» y termina con «FIN PASO n».
// Una línea que termina en «// PASO n» se agrega más tarde, en ese paso,
// dentro de código que ya estaba escrito.
// ─────────────────────────────────────────────────────────────

'use strict';

const $ = (selector) => document.querySelector(selector);
const avisar = (texto) => { $('#estado').textContent = texto; };

const estado = {
  pantalla: null,   // la Fuente que va de fondo
  camara: null,     // la Fuente de tu cara
  microfono: null,  // la Fuente de tu voz
  // Dónde va tu cara: su centro, en fracciones del lienzo, y su tamaño, en fracciones del alto
  cara: { x: 0.83, y: 0.7, tam: 0.36, forma: 'circulo' },
  grabando: false,  // mientras graba, el lienzo no muestra ayudas
};


// PASO 1: un reloj que no se duerme, y las fuentes de ejemplo

// requestAnimationFrame se detiene cuando la pestaña no se ve, y eso pasa justo
// cuando grabas otra pestaña. Los timers de un Worker siguen corriendo.
const reloj = new Worker(URL.createObjectURL(new Blob(['setInterval(() => postMessage(0), 1000 / 30);'])));
const alTic = new Set();
reloj.addEventListener('message', () => {
  for (const tarea of alTic) tarea();
});

// Una fuente es un MediaStream con un <video> que lo reproduce.
// Al soltarla (con using, o llamando a [Symbol.dispose]) se apagan sus pistas.
class Fuente {
  constructor(flujo, nombre, alSoltar) {
    this.flujo = flujo;
    this.nombre = nombre;
    this.alSoltar = alSoltar;
    this.video = document.createElement('video');
    this.video.muted = true;
    this.video.playsInline = true;
    this.video.srcObject = flujo;
    this.video.play().catch(() => {});
  }

  get lista() {
    return this.video.videoWidth > 0;
  }

  [Symbol.dispose]() {
    for (const pista of this.flujo.getTracks()) pista.stop();
    this.video.srcObject = null;
    this.alSoltar?.();
  }
}

const imagenes = {};

function cargarImagen(src) {
  return new Promise((listo, falla) => {
    const imagen = new Image();
    imagen.onload = () => listo(imagen);
    imagen.onerror = falla;
    imagen.src = src;
  });
}

async function cargarFotos() {
  for (const [nombre, src] of Object.entries(FOTOS)) imagenes[nombre] = await cargarImagen(src);
  await document.fonts.load('800 46px Archivo');
  await document.fonts.load('500 21px Archivo');
}

// Dibuja una imagen (o un video) llenando la caja: lo que sobra se recorta parejo
function cubrir(ctx, imagen, x, y, ancho, alto) {
  const iw = imagen.videoWidth || imagen.naturalWidth || imagen.width;
  const ih = imagen.videoHeight || imagen.naturalHeight || imagen.height;
  const escala = Math.max(ancho / iw, alto / ih);
  const sw = ancho / escala;
  const sh = alto / escala;
  ctx.drawImage(imagen, (iw - sw) / 2, (ih - sh) / 2, sw, sh, x, y, ancho, alto);
}

const DIAS = [
  { foto: 'cusco', dia: 'DÍA 1', titulo: ['La Plaza de Armas', 'del Cusco'], plan: [['09:40', 'Llegada desde Lima'], ['11:00', 'Mate de coca y descanso'], ['15:30', 'La Catedral y la plaza'], ['S/ 70', 'Boleto turístico parcial']] },
  { foto: 'machu-picchu', dia: 'DÍA 3', titulo: ['Machu Picchu', 'al amanecer'], plan: [['06:10', 'Tren desde Ollantaytambo'], ['08:00', 'Entrada, circuito 2'], ['11:30', 'Bajada a Aguas Calientes'], ['S/ 152', 'Boleto con reserva']] },
  { foto: 'arequipa', dia: 'DÍA 6', titulo: ['Arequipa, la', 'ciudad blanca'], plan: [['07:20', 'Llega el bus de la noche'], ['10:00', 'La Catedral de sillar'], ['13:00', 'Almuerzo: rocoto relleno'], ['17:30', 'Atardecer en Yanahuara']] },
  { foto: 'huacachina', dia: 'DÍA 8', titulo: ['El oasis de', 'Huacachina'], plan: [['15:30', 'Tubulares por las dunas'], ['16:30', 'Sandboard en la duna'], ['18:05', 'Atardecer sobre la arena'], ['S/ 70', 'Tubular y tabla']] },
];

// Una presentación de diapositivas, con su ventana y un puntero que se pasea
function dibujarDiapositiva(ctx, t) {
  const actual = Math.floor(t / 5) % DIAS.length;
  const entrada = 1 - (1 - Math.min(1, (t % 5) / 0.6)) ** 3;   // los primeros 0,6 s entra la diapositiva
  ctx.fillStyle = '#e9e4da';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.fillStyle = '#2b2a30';
  ctx.fillRect(0, 0, 1280, 40);
  ['#ff5f57', '#febc2e', '#28c840'].forEach((color, i) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(22 + i * 20, 20, 6, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.fillStyle = '#d8d4dc';
  ctx.font = '500 15px Archivo';
  ctx.fillText('Viaje al sur del Perú — Diapositivas', 90, 25);

  ctx.fillStyle = '#dcd5c8';
  ctx.fillRect(0, 40, 214, 680);
  DIAS.forEach((dia, i) => {
    const y = 60 + i * 112;
    cubrir(ctx, imagenes[dia.foto], 24, y, 166, 94);
    if (i !== actual) return;
    ctx.strokeStyle = '#e8742a';
    ctx.lineWidth = 4;
    ctx.strokeRect(22, y - 2, 170, 98);
  });

  const dia = DIAS[actual];
  const x0 = 244;
  const y0 = 68;
  ctx.save();
  ctx.globalAlpha = entrada;
  ctx.translate((1 - entrada) * 40, 0);
  ctx.shadowColor = 'rgba(40, 30, 20, .25)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 8;
  ctx.fillStyle = '#fff';
  ctx.fillRect(x0, y0, 1010, 626);
  ctx.shadowColor = 'transparent';
  cubrir(ctx, imagenes[dia.foto], x0, y0, 480, 626);
  const tx = x0 + 530;
  ctx.fillStyle = '#e8742a';
  ctx.font = '800 18px Archivo';
  ctx.fillText(dia.dia, tx, y0 + 90);
  ctx.fillStyle = '#1c1a1f';
  ctx.font = '800 46px Archivo';
  dia.titulo.forEach((linea, i) => ctx.fillText(linea, tx, y0 + 150 + i * 54));
  dia.plan.forEach(([hora, que], i) => {
    const y = y0 + 300 + i * 62;
    ctx.fillStyle = '#e6e0d6';
    ctx.fillRect(tx, y - 38, 420, 1.5);
    ctx.fillStyle = '#e8742a';
    ctx.font = '800 21px Archivo';
    ctx.fillText(hora, tx, y);
    ctx.fillStyle = '#2d2a30';
    ctx.font = '500 21px Archivo';
    ctx.fillText(que, tx + 86, y);
  });
  ctx.restore();

  const px = 760 + Math.sin(t * 0.8) * 260;
  const py = 420 + Math.sin(t * 1.3) * 160;
  ctx.fillStyle = '#111';
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(px, py);
  ctx.lineTo(px + 22, py + 16);
  ctx.lineTo(px + 10, py + 18);
  ctx.lineTo(px + 4, py + 30);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

// Un canvas que se redibuja con el reloj se convierte en un MediaStream con captureStream:
// para el resto del programa es igual que una pantalla compartida
function crearPantallaDeEjemplo() {
  const lienzo = document.createElement('canvas');
  lienzo.width = 1280;
  lienzo.height = 720;
  const ctx = lienzo.getContext('2d');
  const inicio = performance.now();
  const dibujar = () => dibujarDiapositiva(ctx, (performance.now() - inicio) / 1000);
  dibujar();
  alTic.add(dibujar);
  const fuente = new Fuente(lienzo.captureStream(30), 'La de ejemplo: «Viaje al sur del Perú»', () => alTic.delete(dibujar));
  fuente.ejemplo = true;
  return fuente;
}

// La cara de ejemplo es una foto que «respira», como alguien frente a la cámara
function crearCaraDeEjemplo() {
  const lienzo = document.createElement('canvas');
  lienzo.width = lienzo.height = 440;
  const ctx = lienzo.getContext('2d');
  const inicio = performance.now();
  const dibujar = () => {
    const t = (performance.now() - inicio) / 1000;
    const zoom = 1.05 + Math.sin(t * 1.3) * 0.02;
    ctx.save();
    ctx.translate(220 + Math.sin(t * 0.7) * 6, 220);
    ctx.scale(zoom, zoom);
    ctx.drawImage(imagenes.cara, -220, -220, 440, 440);
    ctx.restore();
  };
  dibujar();
  alTic.add(dibujar);
  const fuente = new Fuente(lienzo.captureStream(30), 'La de ejemplo (una foto)', () => alTic.delete(dibujar));
  fuente.ejemplo = true;
  return fuente;
}

function usarPantalla(fuente) {
  estado.pantalla?.[Symbol.dispose]();
  estado.pantalla = fuente;
  $('#pantalla-nombre').textContent = fuente.nombre;
  $('#pantalla-mini').srcObject = fuente.flujo;
  $('#pantalla-mini').play().catch(() => {});
  conectarAudioDePestana(); // PASO 5
}

function usarCamara(fuente) {
  estado.camara?.[Symbol.dispose]();
  estado.camara = fuente;
  $('#camara-nombre').textContent = fuente.nombre;
  $('#elegir-camara').textContent = fuente.ejemplo ? 'Usar mi cámara' : 'Volver a la foto'; // PASO 2
}

async function iniciar() {
  if (!globalThis.MediaStream || !HTMLCanvasElement.prototype.captureStream) {
    avisar('Este navegador no sabe convertir un canvas en video: prueba con Chrome, Edge, Firefox o Safari.');
    return;
  }
  await cargarFotos();
  usarPantalla(crearPantallaDeEjemplo());
  usarCamara(crearCaraDeEjemplo());
}
iniciar();

// FIN PASO 1


// PASO 2: tu pantalla y tu cámara de verdad

async function elegirPantalla() {
  try {
    // audio: true deja marcar «Compartir audio» cuando eliges una pestaña
    const flujo = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 30 }, audio: true });
    const pista = flujo.getVideoTracks()[0];
    const fuente = new Fuente(flujo, pista.label || 'Tu pantalla');
    // «Dejar de compartir», en la barra del navegador, termina la pista
    pista.onended = () => {
      if (estado.pantalla !== fuente) return;
      usarPantalla(crearPantallaDeEjemplo());
      avisar('Dejaste de compartir: volvió la pantalla de ejemplo.');
    };
    usarPantalla(fuente);
    avisar('');
  } catch (error) {
    avisar(error.name === 'NotAllowedError'
      ? 'Cancelaste: sigue la pantalla de ejemplo.'
      : `No se pudo compartir la pantalla (${error.message}).`);
  }
}

async function elegirCamara() {
  try {
    const flujo = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480, facingMode: 'user' } });
    usarCamara(new Fuente(flujo, flujo.getVideoTracks()[0].label || 'Tu cámara'));
    avisar('');
  } catch (error) {
    const motivos = {
      NotAllowedError: 'No diste permiso para la cámara',
      NotFoundError: 'No encontramos una cámara',
      NotReadableError: 'Otra aplicación está usando la cámara',
    };
    avisar(`${motivos[error.name] ?? `La cámara falló (${error.message})`}: sigue la cara de ejemplo.`);
  }
}

$('#elegir-pantalla').addEventListener('click', elegirPantalla);
$('#elegir-camara').addEventListener('click', () => {
  if (estado.camara.ejemplo) elegirCamara();
  else usarCamara(crearCaraDeEjemplo());
});

// Los teléfonos no dejan compartir la pantalla
if (!navigator.mediaDevices?.getDisplayMedia) {
  $('#elegir-pantalla').disabled = true;
  $('#elegir-pantalla').title = 'Este navegador no deja compartir la pantalla';
}

// FIN PASO 2


// PASO 3: juntar la pantalla y tu cara en el lienzo

const lienzo = $('#lienzo');
const ctx = lienzo.getContext('2d');

// Dónde cabe algo de ancho × alto dentro de una caja, entero y centrado
function encajar(ancho, alto, cajaAncho, cajaAlto) {
  const escala = Math.min(cajaAncho / ancho, cajaAlto / alto);
  return {
    x: (cajaAncho - ancho * escala) / 2,
    y: (cajaAlto - alto * escala) / 2,
    ancho: ancho * escala,
    alto: alto * escala,
  };
}

// El recuadro de tu cara, en píxeles del lienzo
function recuadroCara() {
  const lado = estado.cara.tam * lienzo.height;
  return { x: estado.cara.x * lienzo.width - lado / 2, y: estado.cara.y * lienzo.height - lado / 2, lado };
}

function dibujarCara(video) {
  const { x, y, lado } = recuadroCara();
  const forma = new Path2D();
  if (estado.cara.forma === 'circulo') forma.arc(x + lado / 2, y + lado / 2, lado / 2, 0, Math.PI * 2);
  else forma.roundRect(x, y, lado, lado, lado * 0.12);

  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, .5)';
  ctx.shadowBlur = 28;
  ctx.shadowOffsetY = 10;
  ctx.fillStyle = '#ffd36b';
  ctx.fill(forma);
  ctx.restore();

  ctx.save();
  ctx.clip(forma);
  cubrir(ctx, video, x, y, lado, lado);
  ctx.restore();

  ctx.lineWidth = lado * 0.035;
  ctx.strokeStyle = '#ffd36b';
  ctx.stroke(forma);

  // Una línea punteada alrededor dice «se puede arrastrar». No sale en el video
  if (estado.grabando) return;
  const margen = lado * 0.06;
  const guia = new Path2D();
  if (estado.cara.forma === 'circulo') guia.arc(x + lado / 2, y + lado / 2, lado / 2 + margen, 0, Math.PI * 2);
  else guia.roundRect(x - margen, y - margen, lado + margen * 2, lado + margen * 2, lado * 0.16);
  ctx.save();
  ctx.setLineDash([lado * 0.05, lado * 0.04]);
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(255, 255, 255, .7)';
  ctx.stroke(guia);
  ctx.restore();
}

function componer() {
  ctx.fillStyle = '#0c0607';
  ctx.fillRect(0, 0, lienzo.width, lienzo.height);
  const pantalla = estado.pantalla;
  if (pantalla?.lista) {
    const caja = encajar(pantalla.video.videoWidth, pantalla.video.videoHeight, lienzo.width, lienzo.height);
    ctx.drawImage(pantalla.video, caja.x, caja.y, caja.ancho, caja.alto);
  }
  if (estado.camara?.lista && $('#usar-camara').checked) dibujarCara(estado.camara.video);
}
alTic.add(componer);

for (const opcion of document.querySelectorAll('[name="forma"]')) {
  opcion.addEventListener('change', () => { estado.cara.forma = opcion.value; });
}

// FIN PASO 3


// PASO 4: mover tu cara

// Mueve el centro de la cara sin que se salga del lienzo
function moverCara(x, y) {
  const medio = (estado.cara.tam * lienzo.height) / 2;
  const limiteX = medio / lienzo.width;
  const limiteY = medio / lienzo.height;
  estado.cara.x = Math.min(Math.max(x, limiteX), 1 - limiteX);
  estado.cara.y = Math.min(Math.max(y, limiteY), 1 - limiteY);
}

// El lienzo mide 1280 × 720, pero en la página se ve más chico:
// esto pasa del puntero (en píxeles de la página) a píxeles del lienzo
function aLienzo(evento) {
  const caja = lienzo.getBoundingClientRect();
  return {
    x: ((evento.clientX - caja.left) * lienzo.width) / caja.width,
    y: ((evento.clientY - caja.top) * lienzo.height) / caja.height,
  };
}

function sobreLaCara({ x, y }) {
  const recuadro = recuadroCara();
  return x >= recuadro.x && x <= recuadro.x + recuadro.lado && y >= recuadro.y && y <= recuadro.y + recuadro.lado;
}

let agarre = null;   // dónde agarraste la cara, mientras la arrastras

lienzo.addEventListener('pointerdown', (evento) => {
  const punto = aLienzo(evento);
  if (!sobreLaCara(punto)) return;
  agarre = { dx: punto.x - estado.cara.x * lienzo.width, dy: punto.y - estado.cara.y * lienzo.height };
  lienzo.setPointerCapture(evento.pointerId);
  lienzo.classList.add('arrastrando');
});

lienzo.addEventListener('pointermove', (evento) => {
  const punto = aLienzo(evento);
  if (!agarre) {
    lienzo.classList.toggle('sobre-cara', sobreLaCara(punto));
    return;
  }
  moverCara((punto.x - agarre.dx) / lienzo.width, (punto.y - agarre.dy) / lienzo.height);
});

function soltarCara() {
  agarre = null;
  lienzo.classList.remove('arrastrando');
}
lienzo.addEventListener('pointerup', soltarCara);
lienzo.addEventListener('pointercancel', soltarCara);

// Con el teclado: un clic en «Mueve tu cara» la pasa a la esquina siguiente,
// y con el botón elegido, las flechas la mueven de a poco
const ESQUINAS = [[1, 1], [0, 1], [0, 0], [1, 0]];
let esquina = 0;
$('#mover-cara').addEventListener('click', () => {
  esquina = (esquina + 1) % ESQUINAS.length;
  const [x, y] = ESQUINAS[esquina];
  moverCara(x, y);
});

const FLECHAS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
$('#mover-cara').addEventListener('keydown', (evento) => {
  const flecha = FLECHAS[evento.key];
  if (!flecha) return;
  evento.preventDefault();
  const paso = evento.shiftKey ? 0.1 : 0.02;
  moverCara(estado.cara.x + flecha[0] * paso, estado.cara.y + flecha[1] * paso);
});

// FIN PASO 4


// PASO 5: tu voz y el audio de la pestaña

let mezcla = null;   // el AudioContext: se crea la primera vez que hace falta
let destino;         // lo que llega aquí es lo que se graba
let analizador;      // mide el nivel del micrófono
let nodoMicro = null;
let nodoPestana = null;

function prepararMezcla() {
  if (mezcla) return;
  mezcla = new AudioContext();
  destino = mezcla.createMediaStreamDestination();
  analizador = mezcla.createAnalyser();
  analizador.fftSize = 512;
}

async function encenderMicro() {
  prepararMezcla();
  mezcla.resume();
  try {
    const flujo = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
    estado.microfono = new Fuente(flujo, flujo.getAudioTracks()[0].label || 'Tu micrófono');
    nodoMicro = mezcla.createMediaStreamSource(flujo);
    nodoMicro.connect(analizador);
    nodoMicro.connect(destino);
    $('#micro-nombre').textContent = estado.microfono.nombre;
  } catch (error) {
    $('#usar-micro').checked = false;
    avisar(error.name === 'NotAllowedError'
      ? 'No diste permiso para el micrófono: el video se grabará sin tu voz.'
      : 'No encontramos un micrófono: el video se grabará sin tu voz.');
  }
}

function apagarMicro() {
  nodoMicro?.disconnect();
  nodoMicro = null;
  estado.microfono?.[Symbol.dispose]();
  estado.microfono = null;
  $('#micro-nombre').textContent = 'Apagado';
}

$('#usar-micro').addEventListener('change', (evento) => {
  if (evento.target.checked) encenderMicro();
  else apagarMicro();
});

// Si compartiste una pestaña con «Compartir audio», su pantalla trae una pista de audio
function conectarAudioDePestana() {
  nodoPestana?.disconnect();
  nodoPestana = null;
  const pista = estado.pantalla?.flujo.getAudioTracks()[0];
  const interruptor = $('#usar-audio');
  if (pista && interruptor.disabled) interruptor.checked = true;
  interruptor.disabled = !pista;
  $('#audio-nombre').textContent = pista ? 'El sonido de lo que compartes' : 'Al elegir una pestaña, marca «Compartir audio»';
  if (!pista || !interruptor.checked) return;
  prepararMezcla();
  nodoPestana = mezcla.createMediaStreamSource(new MediaStream([pista]));
  nodoPestana.connect(destino);   // solo a la grabación: en los parlantes ya se oye
}
$('#usar-audio').addEventListener('change', conectarAudioDePestana);

// Las barras del nivel: el promedio de cuánto se aleja la onda del centro
const barras = Array.from({ length: 16 }, () => document.createElement('i'));
$('#nivel').append(...barras);
const muestras = new Uint8Array(512);

function medirNivel() {
  let encendidas = 0;
  if (estado.microfono) {
    analizador.getByteTimeDomainData(muestras);
    let suma = 0;
    for (const muestra of muestras) suma += ((muestra - 128) / 128) ** 2;
    const nivel = Math.sqrt(suma / muestras.length);
    encendidas = Math.round(Math.min(1, nivel * 4) * barras.length);
  }
  barras.forEach((barra, i) => barra.classList.toggle('on', i < encendidas));
}
alTic.add(medirNivel);

// Las pistas de audio para una grabación: una copia de la mezcla, o ninguna
function pistasDeAudio() {
  if (!estado.microfono && !nodoPestana) return [];
  mezcla.resume();
  return destino.stream.getAudioTracks().map((pista) => pista.clone());
}

// FIN PASO 5


// PASO 6: la cuenta regresiva

const esperar = (ms, senal) => new Promise((listo, falla) => {
  const id = setTimeout(listo, ms);
  senal.addEventListener('abort', () => {
    clearTimeout(id);
    falla(senal.reason);
  }, { once: true });
});

function apagarFocos() {
  for (const foco of document.querySelectorAll('#focos > span')) foco.classList.remove('on');
  $('#focos-texto').textContent = 'La cuenta regresiva antes de grabar';
}

async function cuentaRegresiva(senal) {
  // Como un try/finally: al salir de la función, termine bien o con un error, se apagan los focos
  using limpieza = new DisposableStack();
  limpieza.defer(apagarFocos);
  const focos = [...document.querySelectorAll('#focos > span:not(.punto)')];
  for (const [i, foco] of focos.entries()) {
    foco.classList.add('on');
    $('#focos-texto').textContent = `Empieza en ${focos.length - i}… (Esc cancela)`;
    await esperar(1000, senal);
  }
}

// FIN PASO 6


// PASO 7: grabar con MediaRecorder

// El primero que el navegador sepa grabar. El códec del audio (opus) se agrega solo si hay audio:
// Firefox no graba nada si le pides opus y no le das una pista de audio
const FORMATOS = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm', 'video/mp4'];
const formato = globalThis.MediaRecorder && FORMATOS.find((f) => MediaRecorder.isTypeSupported(f));

let grabadora = null;   // la MediaRecorder, mientras graba
let cuenta = null;      // el AbortController de la cuenta regresiva, mientras cuenta
let tiempo = { total: 0, desde: null };   // lo grabado sin contar las pausas

const transcurrido = () => tiempo.total + (tiempo.desde === null ? 0 : performance.now() - tiempo.desde);
const megas = (bytes) => new Intl.NumberFormat('es', { style: 'unit', unit: 'megabyte', maximumFractionDigits: 1 }).format(bytes / 1e6);

function formatoReloj(ms) {
  const s = Math.floor(ms / 1000);
  return [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60].map((n) => String(n).padStart(2, '0')).join(':');
}

// La duración corta, para las tiras: 2:05
function formatoCorto(ms) {
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

// 'video/webm;codecs=vp9,opus' → 'webm VP9'
function describir(tipo) {
  const [contenedor, codecs] = tipo.split(';codecs=');
  return contenedor.slice(6) + (codecs ? ` ${codecs.split(',')[0].toUpperCase()}` : '');
}

function mostrarGrabando(si) {
  estado.grabando = si;
  $('#grabar-texto').textContent = si ? 'Detener' : 'Grabar';
  $('#grabar-icono').setAttribute('href', si ? '#i-detener' : '#i-grabar');
  $('#pausa').disabled = !si;
  $('#pausa-texto').textContent = 'Pausa';
  $('#etiqueta').hidden = !si;
  $('#etiqueta').classList.remove('pausa');
  $('#etiqueta-texto').textContent = 'GRABANDO';
  $('#focos .punto').classList.toggle('on', si);
  $('#focos-texto').textContent = si ? 'Grabando' : 'La cuenta regresiva antes de grabar';
}

async function grabar() {
  // Todo lo que se arma para esta grabación se anota en la pila,
  // y se desarma solo al salir de la función: al detener, o si algo falla
  using recursos = new DisposableStack();

  const audio = pistasDeAudio();
  const flujo = new MediaStream([lienzo.captureStream(30).getVideoTracks()[0], ...audio]);
  recursos.defer(() => {
    for (const pista of flujo.getTracks()) pista.stop();
  });

  const tipo = audio.length && formato.startsWith('video/webm;') ? `${formato},opus` : formato;
  const nueva = new MediaRecorder(flujo, { mimeType: tipo, videoBitsPerSecond: 4_000_000 });
  const trozos = [];
  let bytes = 0;
  nueva.addEventListener('dataavailable', (evento) => {
    trozos.push(evento.data);
    bytes += evento.data.size;
  });
  const terminada = new Promise((listo, falla) => {
    nueva.addEventListener('stop', listo);
    nueva.addEventListener('error', (evento) => falla(evento.error));
  });
  recursos.defer(() => {
    if (nueva.state !== 'inactive') nueva.stop();
  });

  grabadora = nueva;
  recursos.defer(() => { grabadora = null; });
  tiempo = { total: 0, desde: performance.now() };
  recursos.defer(() => { tiempo = { total: transcurrido(), desde: null }; });

  const mostrarReloj = () => {
    $('#reloj').textContent = formatoReloj(transcurrido());
    $('#datos').textContent = `${megas(bytes)} · ${describir(nueva.mimeType || formato)} · 30 cuadros/s`;
  };
  alTic.add(mostrarReloj);
  recursos.defer(() => alTic.delete(mostrarReloj));
  mostrarGrabando(true);
  recursos.defer(() => mostrarGrabando(false));

  using tira = new Tira(); // PASO 8
  nueva.start(1000);   // un trozo cada segundo: si algo falla, lo grabado hasta ahí no se pierde
  await terminada;
  const archivo = new Blob(trozos, { type: nueva.mimeType || formato });
  tira.terminar(archivo, transcurrido()); // PASO 8
  return archivo;
}

function pausar() {
  if (!grabadora) return;
  if (grabadora.state === 'recording') {
    grabadora.pause();
    tiempo = { total: transcurrido(), desde: null };
  } else {
    grabadora.resume();
    tiempo.desde = performance.now();
  }
  const enPausa = grabadora.state === 'paused';
  $('#pausa-texto').textContent = enPausa ? 'Seguir' : 'Pausa';
  $('#etiqueta-texto').textContent = enPausa ? 'EN PAUSA' : 'GRABANDO';
  $('#etiqueta').classList.toggle('pausa', enPausa);
}

async function alPulsarGrabar() {
  if (grabadora) return grabadora.stop();   // grabando: detener
  if (cuenta) return cuenta.abort();        // contando: cancelar
  cuenta = new AbortController();
  $('#grabar-texto').textContent = 'Cancelar';
  try {
    await cuentaRegresiva(cuenta.signal);
  } catch {
    $('#grabar-texto').textContent = 'Grabar';
    avisar('Cancelaste la cuenta regresiva.');
    return;
  } finally {
    cuenta = null;
  }
  try {
    await grabar();
    avisar('Listo: tu tira está en la columna de las tiras.');
  } catch (error) {
    avisar(`La grabación se cortó: ${error.message}`);
  }
}

$('#grabar').addEventListener('click', alPulsarGrabar);
$('#pausa').addEventListener('click', pausar);

if (formato) {
  $('#datos').textContent = `Listo para grabar · ${describir(formato)}`;
} else {
  $('#grabar').disabled = true;
  $('#datos').textContent = 'Este navegador no puede grabar';
  avisar('A este navegador le falta MediaRecorder: prueba con Chrome, Edge, Firefox o Safari 14.1 o más nuevo.');
}

// FIN PASO 7


// PASO 8: las tiras de fotos

const tiras = [];
let tomas = 0;

// Una tira se arma mientras grabas: cada tanto saca una foto chica del lienzo.
// Es desechable: al soltarla deja de sacar fotos, y si la grabación falló, se va.
class Tira {
  constructor() {
    this.numero = ++tomas;
    this.cuadros = [];
    this.cada = 1000;           // cada cuánto saca una foto (se duplica si junta demasiadas)
    this.ultima = -Infinity;
    this.li = document.createElement('li');
    this.li.className = 'grabando';
    this.li.innerHTML = `
      <button class="tira" type="button" disabled>${'<span class="cuadro"></span>'.repeat(4)}</button>
      <p><b>Toma ${this.numero}</b><span>grabando…</span></p>
      <div class="acciones"><span class="vivo"><i></i>Grabando</span></div>`;
    this.li.querySelector('.tira').setAttribute('aria-label', `Toma ${this.numero}, grabándose`);
    $('#lista-tiras').prepend(this.li);
    $('#sin-tiras').hidden = true;
    this.mirar = () => this.sacarFoto();
    alTic.add(this.mirar);
  }

  sacarFoto() {
    const ahora = transcurrido();
    if (ahora - this.ultima < this.cada) return;
    this.ultima = ahora;
    const chico = document.createElement('canvas');
    chico.width = 256;
    chico.height = 144;
    chico.getContext('2d').drawImage(lienzo, 0, 0, chico.width, chico.height);
    this.cuadros.push(chico.toDataURL('image/jpeg', 0.75));
    // Con 32 fotos se queda con una de cada dos, y desde ahí saca la mitad:
    // así una grabación de una hora no junta miles
    if (this.cuadros.length === 32) {
      this.cuadros = this.cuadros.filter((_, i) => i % 2 === 0);
      this.cada *= 2;
    }
    this.pintarCuadros();
  }

  // Cuatro fotos repartidas de punta a punta: la primera, la última y dos en el medio
  elegidos() {
    const n = this.cuadros.length;
    if (n <= 4) return this.cuadros;
    return [0, 1, 2, 3].map((k) => this.cuadros[Math.round((k * (n - 1)) / 3)]);
  }

  pintarCuadros() {
    const elegidos = this.elegidos();
    this.li.querySelectorAll('.cuadro').forEach((cuadro, i) => {
      if (!elegidos[i]) return;
      const foto = cuadro.querySelector('img') ?? cuadro.appendChild(new Image());
      foto.alt = '';
      foto.src = elegidos[i];
    });
  }

  terminar(archivo, duracion) {
    this.terminada = true;
    this.archivo = archivo;
    this.duracion = duracion;
    this.url = URL.createObjectURL(archivo);
    this.nombre = `cabina-toma-${this.numero}.${archivo.type.includes('mp4') ? 'mp4' : 'webm'}`;
    this.li.className = '';
    this.li.querySelector('p span').textContent = `${formatoCorto(duracion)} · ${megas(archivo.size)}`;
    const tira = this.li.querySelector('.tira');
    tira.disabled = false;
    tira.setAttribute('aria-label', `Ver la toma ${this.numero}`);
    tira.addEventListener('click', () => ver(this));
    this.li.querySelector('.acciones').innerHTML = `
      <a class="boton amarillo bajar"><svg class="i"><use href="#i-bajar"/></svg>Descargar</a>
      <button class="boton gris recuperar" type="button" hidden>Recuperar</button>
      <button class="quitar" type="button">Descartar</button>`;
    const bajar = this.li.querySelector('.bajar');
    bajar.href = this.url;
    bajar.download = this.nombre;
    bajar.addEventListener('click', () => { this.descargada = true; }); // PASO 9
    this.li.querySelector('.quitar').addEventListener('click', () => this.descartar(true));
    this.li.querySelector('.recuperar').addEventListener('click', () => this.descartar(false));
    tiras.push(this);
  }

  // Nada desaparece: la tira descartada queda con su sello, y se puede recuperar
  descartar(si) {
    this.descartada = si;
    this.li.classList.toggle('descartada', si);
    if (si) this.li.querySelector('.tira').insertAdjacentHTML('beforeend', '<b class="sello">DESCARTADA</b>');
    else this.li.querySelector('.sello').remove();
    this.li.querySelector('.bajar').hidden = si;
    this.li.querySelector('.quitar').hidden = si;
    this.li.querySelector('.recuperar').hidden = !si;
    this.li.querySelector(si ? '.recuperar' : '.quitar').focus();
  }

  [Symbol.dispose]() {
    alTic.delete(this.mirar);
    if (this.terminada) return;
    this.li.remove();
    tomas--;
    $('#sin-tiras').hidden = tiras.length > 0;
  }
}

function ver(tira) {
  $('#ver-titulo').textContent = `Toma ${tira.numero} · ${formatoCorto(tira.duracion)}`;
  $('#ver-video').src = tira.url;
  $('#ver-bajar').href = tira.url;
  $('#ver-bajar').download = tira.nombre;
  $('#ver-bajar').onclick = () => { tira.descargada = true; };
  $('#ver').showModal();
  $('#ver-video').play().catch(() => {});
}

$('#ver-cerrar').addEventListener('click', () => $('#ver').close());
$('#ver').addEventListener('close', () => {
  $('#ver-video').pause();
  $('#ver-video').removeAttribute('src');
});

// FIN PASO 8


// PASO 9: atajos, y que no se pierda nada

addEventListener('keydown', (evento) => {
  if ($('#ver').open) return;
  if (evento.key === ' ' && grabadora) {
    evento.preventDefault();   // si no, la barra también «aprieta» el botón elegido
    if (!evento.repeat) pausar();
  }
  if (evento.key === 'Escape') {
    if (cuenta) cuenta.abort();
    else if (grabadora) grabadora.stop();
  }
});
addEventListener('keyup', (evento) => {
  if (evento.key === ' ' && grabadora) evento.preventDefault();
});

// Mientras grabas otra pestaña, el título de esta dice cuánto llevas
function mostrarTitulo() {
  const titulo = grabadora
    ? `${grabadora.state === 'paused' ? 'En pausa' : '● Grabando'} ${formatoReloj(transcurrido())} · Cabina`
    : 'Cabina · Grabador de pantalla y cámara';
  if (document.title !== titulo) document.title = titulo;
}
alTic.add(mostrarTitulo);

// Antes de cerrar la pestaña, el navegador pregunta si hay algo sin guardar
addEventListener('beforeunload', (evento) => {
  if (grabadora || tiras.some((tira) => !tira.descargada && !tira.descartada)) evento.preventDefault();
});

// FIN PASO 9
