// ─────────────────────────────────────────────────────────────
// Puzzle deslizante con tu foto: Cromos deslizantes
// Proyecto 11 de domina-js: https://domina-js.pages.dev/proyectos
//
// El código va en el orden en que se construye en la guía.
// Cada parte empieza con «PASO n» y termina con «FIN PASO n».
// Una línea que termina en «// PASO n» se agrega más tarde, en ese paso,
// dentro de código que ya estaba escrito.
// ─────────────────────────────────────────────────────────────

'use strict';


// PASO 1: la colección, los formatos y los elementos
// Cada foto es un cromo con su color de borde, como los equipos en los cromos
// de béisbol. El cromo «Tu foto» se agrega en el paso 9, cuando subes una.

const COLECCION = [
  { id: 'machu-picchu', nombre: 'Machu Picchu', lugar: 'Cusco, Perú', color: '#15803d' },
  { id: 'huacachina', nombre: 'Huacachina', lugar: 'Ica, Perú', color: '#c2410c' },
  { id: 'cusco', nombre: 'Plaza de Armas', lugar: 'Cusco, Perú', color: '#1d4ed8' },
  { id: 'arequipa', nombre: 'Arequipa', lugar: 'Arequipa, Perú', color: '#c8102e' },
  { id: 'punta-hermosa', nombre: 'Punta Hermosa', lugar: 'Lima, Perú', color: '#0e7490' },
  { id: 'teotihuacan', nombre: 'Teotihuacán', lugar: 'Estado de México', color: '#a16207' },
  { id: 'xochimilco', nombre: 'Xochimilco', lugar: 'Ciudad de México', color: '#be185d' },
  { id: 'madrid', nombre: 'Plaza Mayor', lugar: 'Madrid, España', color: '#1e3a8a' },
];
const TU_FOTO = { id: 'tu-foto', nombre: 'Tu foto', lugar: 'De tu propio sobre', color: '#6d28d9' };
const TAMAÑOS = [3, 4, 5];
const CLAVE_PARTIDA = 'cromos-partida';
const CLAVE_RECORDS = 'cromos-records';
const CLAVE_FOTO = 'cromos-tu-foto';
const CLAVE_NUMEROS = 'cromos-numeros';

/** 84 segundos → '1:24'; 3725 → '1:02:05' */
function reloj(segundos) {
  const total = Math.floor(segundos);
  const horas = Math.floor(total / 3600);
  const minutos = Math.floor(total / 60) % 60;
  const resto = String(total % 60).padStart(2, '0');
  return horas ? `${horas}:${String(minutos).padStart(2, '0')}:${resto}` : `${minutos}:${resto}`;
}
const tamañoTexto = (n) => `${n} × ${n}`;
const plural = (n, palabra) => `${n} ${palabra}${n === 1 ? '' : 's'}`;

const $ = (selector) => document.querySelector(selector);
const tablero = $('#tablero');
const marco = $('.marco');
const cromo = $('#cromo');
const cara = $('.cara');
const reverso = $('#reverso');
const titulo = $('#titulo');
const lugar = $('#lugar');
const serie = $('#serie b');
const entera = $('#entera');
const movimientosTexto = $('#movimientos');
const tiempoTexto = $('#tiempo');
const sitioTexto = $('#en-su-sitio');
const mazo = $('#mazo');
const archivo = $('#archivo');
const aviso = $('#aviso');
const soltar = $('#soltar');
const tamaños = $('#tamanos');
const mezclarBoton = $('#mezclar');
const verBoton = $('#ver');
const numerosCaja = $('#numeros');
const partidas = $('#partidas');
const sinPartidas = $('#sin-partidas');
const ahoraTamaño = $('#ahora-tamano');
const ahoraTiempo = $('#ahora-tiempo');
const ahoraMovimientos = $('#ahora-movimientos');
const selloRecord = $('#sello-record');
const completoFoto = $('#completo-foto');
const completoTiempo = $('#completo-tiempo');
const completoMovimientos = $('#completo-movimientos');
const completoRecord = $('#completo-record');
const otraVezBoton = $('#otra-vez');
const otraFotoBoton = $('#otra-foto');
const plantillaCromo = $('#plantilla-cromo');
const anuncio = $('#anuncio');

/** Crea un elemento con sus propiedades (y su dataset) y le agrega sus hijos */
function crear(etiqueta, { dataset, ...propiedades } = {}, ...hijos) {
  const elemento = document.createElement(etiqueta);
  Object.assign(elemento, propiedades);
  Object.assign(elemento.dataset, dataset);
  elemento.append(...hijos);
  return elemento;
}

/** Lo lee un lector de pantalla, sin mostrarse */
function anunciar(texto) {
  anuncio.textContent = texto;
}

/** Un aviso a la vista, bajo el sobre (o nada, con '') */
function avisar(texto) {
  aviso.textContent = texto;
  aviso.hidden = !texto;
}
// FIN PASO 1


// PASO 2: el tablero es una matriz
// Una matriz es un array de filas, y cada fila es un array. tablero[fila][col]
// es el número de la pieza que está ahí, y el 0 es el hueco. Armado, un 4 × 4 es
//   [[1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12], [13, 14, 15, 0]]
// La pieza que va en (fila, col) es la número fila * n + col + 1.

/** El tablero armado, de n × n */
function armado(n) {
  return Array.from({ length: n }, (_, fila) =>
    Array.from({ length: n }, (_, col) => (fila * n + col + 1) % (n * n)));
}

/** Dónde está un número: { fila, col } */
function buscar(matriz, numero) {
  for (const [fila, valores] of matriz.entries()) {
    const col = valores.indexOf(numero);
    if (col !== -1) return { fila, col };
  }
  return null;
}

/** Cuántas piezas están en su sitio (el hueco no cuenta) */
function enSuSitio(matriz) {
  return matriz.flat().filter((numero, i) => numero !== 0 && numero === i + 1).length;
}

const estaArmado = (matriz) => enSuSitio(matriz) === matriz.length ** 2 - 1;

/** De una lista de n × n números, una matriz de n filas */
function enFilas(lista, n) {
  return Array.from({ length: n }, (_, fila) => lista.slice(fila * n, fila * n + n));
}
// FIN PASO 2


// PASO 3: un desorden que siempre tiene solución
// La mitad de los desórdenes posibles no se pueden armar: deslizar piezas nunca
// cambia la «paridad» del tablero. Se mide con las inversiones, los pares de
// piezas que están en el orden equivocado. Si un desorden sale imposible,
// basta con cambiar dos piezas de lugar para que tenga solución.

/** Fisher-Yates: una copia del array, mezclada */
function barajar(lista) {
  const copia = [...lista];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

/** Cuántos pares de piezas están al revés: un número mayor antes que uno menor */
function inversiones(lista) {
  const piezas = lista.filter((numero) => numero !== 0);
  let total = 0;
  for (let i = 0; i < piezas.length; i++) {
    for (let j = i + 1; j < piezas.length; j++) {
      if (piezas[i] > piezas[j]) total++;
    }
  }
  return total;
}

/**
 * ¿Se puede armar? Con n impar, si las inversiones son pares. Con n par cuenta
 * también la fila del hueco, contada desde abajo: la suma tiene que ser impar.
 */
function tieneSolucion(lista, n) {
  if (n % 2 === 1) return inversiones(lista) % 2 === 0;
  const filaDesdeAbajo = n - Math.floor(lista.indexOf(0) / n);
  return (inversiones(lista) + filaDesdeAbajo) % 2 === 1;
}

/** Un desorden de n × n que tiene solución y no está ya armado */
function mezclar(n) {
  const numeros = armado(n).flat();
  let lista;
  do {
    lista = barajar(numeros);
    if (!tieneSolucion(lista, n)) {
      // cambiar dos piezas (no el hueco) de lugar da vuelta la paridad
      const [a, b] = [0, 1, 2].filter((i) => lista[i] !== 0);
      [lista[a], lista[b]] = [lista[b], lista[a]];
    }
  } while (estaArmado(enFilas(lista, n)));
  return enFilas(lista, n);
}
// FIN PASO 3


// PASO 4: el estado y las piezas en pantalla
// Toda la partida vive en un objeto, estado, y pintar() lo pasa a la pantalla.
// Las piezas se crean una vez por partida y después solo cambian de lugar:
// pintar() les pone --fila y --col, y el CSS las mueve (y las anima) con transform.

const estado = {
  cromo: 'arequipa', // el id de la foto
  n: 4,
  tablero: [],
  movimientos: 0,
  segundos: 0,
  armado: false,
};
const piezas = new Map(); // número → su <button>

/** Los datos de un cromo, por su id */
const cromoDe = (id) => [TU_FOTO, ...COLECCION].find((c) => c.id === id) ?? COLECCION[0];

/** La foto de un cromo */
function fotoDe(id) {
  if (id === TU_FOTO.id && tuFoto) return tuFoto; // PASO 9
  return `fotos/${id}.jpg`;
}

/** Crea las piezas de la partida: cada una muestra su parte de la foto */
function armarPiezas() {
  const { n } = estado;
  piezas.clear();
  tablero.dataset.n = n;
  tablero.style.setProperty('--n', n);
  tablero.replaceChildren();
  for (let numero = 1; numero < n * n; numero++) {
    const fila = Math.floor((numero - 1) / n);
    const col = (numero - 1) % n;
    const pieza = crear('button', { type: 'button', className: 'pieza', dataset: { numero } },
      crear('span', { textContent: numero, ariaHidden: 'true' }));
    pieza.style.backgroundPosition = `${(col / (n - 1)) * 100}% ${(fila / (n - 1)) * 100}%`;
    piezas.set(numero, pieza);
    tablero.append(pieza);
  }
}

function pintar() {
  const { n } = estado;
  const elegido = cromoDe(estado.cromo);
  const foto = fotoDe(estado.cromo);
  document.documentElement.style.setProperty('--c', elegido.color);
  titulo.textContent = elegido.nombre;
  lugar.textContent = elegido.lugar;
  serie.textContent = tamañoTexto(n);
  tablero.style.setProperty('--foto', `url("${foto}")`);
  if (entera.getAttribute('src') !== foto) entera.src = foto;
  estado.tablero.forEach((valores, fila) => valores.forEach((numero, col) => {
    if (!numero) return;
    const pieza = piezas.get(numero);
    const enSuLugar = numero === fila * n + col + 1;
    pieza.style.setProperty('--fila', fila);
    pieza.style.setProperty('--col', col);
    pieza.classList.toggle('en-su-sitio', enSuLugar);
    pieza.ariaLabel = `Pieza ${numero}${enSuLugar ? ', en su sitio' : ''}`;
  }));
  movimientosTexto.textContent = estado.movimientos;
  sitioTexto.textContent = `${enSuSitio(estado.tablero)}/${n * n - 1}`;
  tiempoTexto.textContent = reloj(estado.segundos); // PASO 8
  tamaños.querySelector(`[value="${n}"]`).checked = true; // PASO 10
  ahoraTamaño.textContent = `${n}×${n}`; // PASO 11
  ahoraMovimientos.textContent = estado.movimientos; // PASO 11
  ahoraTiempo.textContent = reloj(estado.segundos); // PASO 11
}

/** Una partida nueva con el cromo y el tamaño del estado */
function nuevaPartida() {
  detenerReloj(); // PASO 8
  estado.tablero = mezclar(estado.n);
  estado.movimientos = 0;
  estado.segundos = 0;
  estado.armado = false;
  armarPiezas();
  pintar();
  voltear(false); // PASO 11
  guardarPartida(); // PASO 10
}

/** Al abrir la página: la partida guardada o una nueva */
function empezar() {
  if (cargarPartida()) return; // PASO 10
  nuevaPartida();
}
// FIN PASO 4


// PASO 5: mover con un toque
// Se puede tocar cualquier pieza que esté en la fila o en la columna del hueco:
// se desliza ella y también las que tiene entre ella y el hueco. Cada pieza que
// se mueve cuenta como un movimiento.

/** Las casillas desde (fila, col) hasta el hueco, sin el hueco; [] si no están alineadas */
function caminoAlHueco(matriz, fila, col) {
  const hueco = buscar(matriz, 0);
  if (hueco.fila !== fila && hueco.col !== col) return [];
  const pasoFila = Math.sign(hueco.fila - fila);
  const pasoCol = Math.sign(hueco.col - col);
  const casillas = [];
  for (let f = fila, c = col; f !== hueco.fila || c !== hueco.col; f += pasoFila, c += pasoCol) {
    casillas.push({ fila: f, col: c });
  }
  return casillas;
}

/** Desliza hacia el hueco la pieza de (fila, col) y las de en medio. Devuelve cuántas se movieron */
function deslizar(matriz, fila, col) {
  const camino = caminoAlHueco(matriz, fila, col);
  let hueco = buscar(matriz, 0);
  // empezando por la más cercana: cada pieza pasa al hueco, y el hueco a su casilla
  for (const casilla of camino.toReversed()) {
    matriz[hueco.fila][hueco.col] = matriz[casilla.fila][casilla.col];
    matriz[casilla.fila][casilla.col] = 0;
    hueco = casilla;
  }
  return camino.length;
}

/** Una jugada: mueve, cuenta y vuelve a pintar. Devuelve si algo se movió */
function jugar(fila, col) {
  if (estado.armado) return false;
  const movidas = deslizar(estado.tablero, fila, col);
  if (!movidas) return false;
  estado.movimientos += movidas;
  arrancarReloj(); // PASO 8
  pintar();
  guardarPartida(); // PASO 10
  if (estaArmado(estado.tablero)) terminar(); // PASO 11
  return true;
}

function alTocar(evento) {
  if (evento.detail > 0) return; // los clics del mouse y los toques los maneja el arrastre // PASO 7
  const pieza = evento.target.closest('.pieza');
  if (!pieza) return;
  const { fila, col } = buscar(estado.tablero, Number(pieza.dataset.numero));
  jugar(fila, col);
}

tablero.addEventListener('click', alTocar);
mezclarBoton.addEventListener('click', nuevaPartida);
// FIN PASO 5


// PASO 6: el teclado
// La flecha dice hacia dónde va la pieza: con ←, la que está a la derecha del
// hueco se desliza a la izquierda. Cada flecha es cuánto hay que sumarle a la
// fila y a la columna del hueco para llegar a la pieza que se mueve.

const FLECHAS = {
  ArrowLeft: [0, 1],
  ArrowRight: [0, -1],
  ArrowUp: [1, 0],
  ArrowDown: [-1, 0],
};

function alTeclear(evento) {
  const [df, dc] = FLECHAS[evento.key] ?? [];
  // en los botones de tamaño, las flechas cambian la opción
  if (df === undefined || evento.target instanceof HTMLInputElement || evento.altKey || evento.ctrlKey || evento.metaKey) return;
  const hueco = buscar(estado.tablero, 0);
  const fila = hueco.fila + df;
  const col = hueco.col + dc;
  if (fila < 0 || col < 0 || fila >= estado.n || col >= estado.n) return;
  evento.preventDefault();
  jugar(fila, col);
}

document.addEventListener('keydown', alTeclear);
// FIN PASO 6


// PASO 7: arrastrar, con Pointer Events
// Los Pointer Events son los mismos para el mouse, el dedo y el lápiz. Al apretar
// una pieza que puede moverse, se arrastra con las que tiene hasta el hueco, solo
// hacia el hueco y nunca más de una casilla. setPointerCapture hace que la pieza
// siga recibiendo los eventos aunque el puntero se salga de ella. Al soltar, si
// pasó un tercio de la casilla, la jugada cuenta; si casi no se movió, fue un toque.

let arrastre = null;

function alApretar(evento) {
  const pieza = evento.target.closest('.pieza');
  if (!pieza || !evento.isPrimary || evento.button > 0 || estado.armado) return;
  const { fila, col } = buscar(estado.tablero, Number(pieza.dataset.numero));
  const camino = caminoAlHueco(estado.tablero, fila, col);
  if (!camino.length) return;
  const hueco = buscar(estado.tablero, 0);
  pieza.setPointerCapture(evento.pointerId);
  arrastre = {
    fila,
    col,
    grupo: camino.map((c) => piezas.get(estado.tablero[c.fila][c.col])),
    df: Math.sign(hueco.fila - fila),
    dc: Math.sign(hueco.col - col),
    x: evento.clientX,
    y: evento.clientY,
    // una casilla: el ancho de la pieza más el espacio entre piezas
    casilla: pieza.offsetWidth + parseFloat(getComputedStyle(tablero).getPropertyValue('--hueco')),
    avance: 0,
    distancia: 0,
  };
  for (const p of arrastre.grupo) p.classList.add('arrastrando');
}

function alArrastrar(evento) {
  if (!arrastre) return;
  const dx = evento.clientX - arrastre.x;
  const dy = evento.clientY - arrastre.y;
  // cuánto avanzó en la dirección del hueco, entre 0 y una casilla
  const avance = Math.min(Math.max(dx * arrastre.dc + dy * arrastre.df, 0), arrastre.casilla);
  arrastre.avance = avance;
  arrastre.distancia = Math.max(arrastre.distancia, Math.hypot(dx, dy));
  for (const p of arrastre.grupo) p.style.translate = `${arrastre.dc * avance}px ${arrastre.df * avance}px`;
}

function soltarPieza(evento) {
  if (!arrastre) return;
  const { grupo, fila, col, avance, casilla, distancia } = arrastre;
  arrastre = null;
  for (const p of grupo) {
    p.classList.remove('arrastrando');
    p.style.translate = '';
  }
  const fueUnToque = distancia < 6;
  if (evento.type === 'pointerup' && (fueUnToque || avance > casilla / 3)) jugar(fila, col);
}

tablero.addEventListener('pointerdown', alApretar);
tablero.addEventListener('pointermove', alArrastrar);
tablero.addEventListener('pointerup', soltarPieza);
tablero.addEventListener('pointercancel', soltarPieza);
// FIN PASO 7


// PASO 8: los movimientos y el tiempo
// El reloj arranca con el primer movimiento. No suma de a un segundo con
// setInterval: los intervalos se atrasan, y en una pestaña escondida casi no
// corren. Guarda cuándo empezó y, en cada tic, resta con Date.now().

let inicio = 0;
let intervalo = null;

function arrancarReloj() {
  if (intervalo) return;
  inicio = Date.now() - estado.segundos * 1000; // si ya llevaba tiempo, sigue desde ahí
  intervalo = setInterval(tic, 250);
}

function detenerReloj() {
  clearInterval(intervalo);
  intervalo = null;
}

function tic() {
  estado.segundos = (Date.now() - inicio) / 1000;
  tiempoTexto.textContent = reloj(estado.segundos);
  ahoraTiempo.textContent = reloj(estado.segundos); // PASO 11
}

/** Si cambias de pestaña, el reloj se pausa; sigue con el próximo movimiento */
function alEsconder() {
  if (!document.hidden || !intervalo) return;
  tic();
  detenerReloj();
  guardarPartida(); // PASO 10
}

document.addEventListener('visibilitychange', alEsconder);
// FIN PASO 8


// PASO 9: tu foto, con Canvas
// La foto que elijas (o sueltes, o pegues) se recorta al cuadrado, por el centro,
// y se achica a 800 × 800 en un <canvas>. Así todas las fotos se cortan igual en
// piezas, y la tuya pesa poco para guardarla en localStorage como texto (una data URL).

let tuFoto = null; // la data URL de tu foto, o null

/** Recorta al cuadrado y achica: devuelve una data URL JPEG */
async function cuadrada(imagenArchivo, lado = 800) {
  const imagen = await createImageBitmap(imagenArchivo);
  const corte = Math.min(imagen.width, imagen.height);
  const lienzo = document.createElement('canvas');
  lienzo.width = lienzo.height = Math.min(lado, corte);
  // drawImage con 9 argumentos: la imagen, qué parte de ella (x, y, ancho, alto)
  // y en qué parte del lienzo se dibuja
  lienzo.getContext('2d').drawImage(imagen,
    (imagen.width - corte) / 2, (imagen.height - corte) / 2, corte, corte,
    0, 0, lienzo.width, lienzo.height);
  imagen.close();
  return lienzo.toDataURL('image/jpeg', 0.85);
}

async function abrirSobre(imagenArchivo) {
  if (!imagenArchivo?.type.startsWith('image/')) {
    avisar('Eso no es una imagen. Prueba con una foto JPG, PNG o WebP.');
    return;
  }
  try {
    tuFoto = await cuadrada(imagenArchivo);
  } catch {
    avisar('No se pudo abrir esa imagen. Prueba con otra.');
    return;
  }
  try {
    localStorage.setItem(CLAVE_FOTO, tuFoto);
    avisar('');
  } catch {
    avisar('Tu foto no cabe en el almacenamiento del navegador: se va a usar hasta que cierres la página.');
  }
  estado.cromo = TU_FOTO.id;
  nuevaPartida();
  pintarColeccion(); // PASO 10
  anunciar('Tu foto ya es un cromo. Las piezas están mezcladas.');
}

/** ¿Lo que se arrastra sobre la página trae archivos? */
const traeArchivos = (evento) => evento.dataTransfer?.types.includes('Files');

archivo.addEventListener('change', () => {
  abrirSobre(archivo.files[0]);
  archivo.value = ''; // para poder elegir la misma foto otra vez
});

document.addEventListener('dragenter', (evento) => {
  if (!traeArchivos(evento)) return;
  evento.preventDefault();
  soltar.hidden = false;
});
document.addEventListener('dragover', (evento) => {
  if (traeArchivos(evento)) evento.preventDefault(); // sin esto, no se puede soltar
});
document.addEventListener('dragleave', (evento) => {
  if (!evento.relatedTarget) soltar.hidden = true; // salió de la ventana
});
document.addEventListener('drop', (evento) => {
  if (!traeArchivos(evento)) return;
  evento.preventDefault();
  soltar.hidden = true;
  abrirSobre(evento.dataTransfer.files[0]);
});
document.addEventListener('paste', (evento) => {
  const imagen = [...evento.clipboardData.files].find((a) => a.type.startsWith('image/'));
  if (imagen) abrirSobre(imagen);
});
// FIN PASO 9


// PASO 10: la colección, el tamaño y la partida guardada
// El mazo de la izquierda se arma con la plantilla <template>. La partida se
// guarda en localStorage con cada jugada, y al volver se revisa antes de usarla:
// un tablero roto haría una partida imposible.

function pintarColeccion() {
  const cromos = tuFoto ? [TU_FOTO, ...COLECCION] : COLECCION;
  const records = leerRecords(); // PASO 11
  mazo.replaceChildren(...cromos.map((uno) => {
    const carta = plantillaCromo.content.firstElementChild.cloneNode(true);
    const boton = carta.querySelector('button');
    boton.style.setProperty('--c', uno.color);
    boton.dataset.cromo = uno.id;
    boton.ariaPressed = String(uno.id === estado.cromo);
    carta.querySelector('[data-nombre]').textContent = uno.nombre;
    carta.querySelector('[data-foto]').src = fotoDe(uno.id);
    carta.querySelector('[data-record]').textContent = recordDelCromo(records, uno.id); // PASO 11
    return carta;
  }));
}

function elegirCromo(id) {
  if (id === estado.cromo && !estado.armado) return;
  estado.cromo = id;
  nuevaPartida();
  pintarColeccion();
  anunciar(`${cromoDe(id).nombre}: las piezas están mezcladas.`);
}

function guardarPartida() {
  localStorage.setItem(CLAVE_PARTIDA, JSON.stringify(estado));
}

/** ¿Es una partida que se puede jugar? Un tablero n × n con los números de 0 a n² − 1 */
function esPartida(guardada) {
  if (!guardada || !TAMAÑOS.includes(guardada.n) || !Array.isArray(guardada.tablero)) return false;
  const { n, tablero: matriz } = guardada;
  if (matriz.length !== n || matriz.some((fila) => !Array.isArray(fila) || fila.length !== n)) return false;
  const numeros = matriz.flat().toSorted((a, b) => a - b);
  if (!numeros.every((numero, i) => numero === i)) return false;
  return guardada.cromo === TU_FOTO.id ? Boolean(tuFoto) : COLECCION.some((c) => c.id === guardada.cromo);
}

/** Vuelve a la partida guardada. Devuelve true si la cargó */
function cargarPartida() {
  let guardada;
  try {
    guardada = JSON.parse(localStorage.getItem(CLAVE_PARTIDA));
  } catch {
    return false;
  }
  if (!esPartida(guardada)) return false;
  estado.cromo = guardada.cromo;
  estado.n = guardada.n;
  if (guardada.armado) return false; // ya la habías armado: una nueva, con la misma foto
  Object.assign(estado, guardada);
  armarPiezas();
  pintar();
  return true;
}

mazo.addEventListener('click', (evento) => {
  const boton = evento.target.closest('[data-cromo]');
  if (boton) elegirCromo(boton.dataset.cromo);
});
tamaños.addEventListener('change', (evento) => {
  estado.n = Number(evento.target.value);
  nuevaPartida();
  anunciar(`Tamaño ${tamañoTexto(estado.n)}: las piezas están mezcladas.`);
});
numerosCaja.addEventListener('change', () => {
  tablero.classList.toggle('sin-numeros', !numerosCaja.checked);
  localStorage.setItem(CLAVE_NUMEROS, numerosCaja.checked ? 'si' : 'no');
});
// FIN PASO 10


// PASO 11: completar el cromo
// Al armarlo, el reloj se detiene, la partida se compara con tu récord de esa
// foto en ese tamaño, y el cromo se da vuelta. El récord es el menor tiempo y,
// si empatan, el de menos movimientos. «Ver el cromo entero» deja espiar la foto
// mientras lo mantienes apretado (o la barra espaciadora).

function leerRecords() {
  try {
    return JSON.parse(localStorage.getItem(CLAVE_RECORDS)) ?? {};
  } catch {
    return {};
  }
}

const claveRecord = (id, n) => `${id}:${n}`;
const esMejor = (partida, record) => !record || partida.segundos < record.segundos
  || (partida.segundos === record.segundos && partida.movimientos < record.movimientos);
const recordTexto = (record) => (record ? `${reloj(record.segundos)} · ${plural(record.movimientos, 'mov.')}` : '—');

/** El mejor récord de un cromo, en cualquier tamaño, para su carta del mazo */
function recordDelCromo(records, id) {
  const suyos = TAMAÑOS.filter((n) => records[claveRecord(id, n)]);
  return suyos.length ? `Récord ${suyos.map((n) => `${n}×${n}`).join(' · ')}` : 'Sin armar';
}

function terminar() {
  tic();
  detenerReloj();
  estado.armado = true;
  const partida = { segundos: Math.floor(estado.segundos), movimientos: estado.movimientos };
  const records = leerRecords();
  const clave = claveRecord(estado.cromo, estado.n);
  const esRecord = esMejor(partida, records[clave]);
  if (esRecord) {
    records[clave] = partida;
    localStorage.setItem(CLAVE_RECORDS, JSON.stringify(records));
  }
  guardarPartida();
  completoFoto.src = fotoDe(estado.cromo);
  completoTiempo.textContent = reloj(partida.segundos);
  completoMovimientos.textContent = partida.movimientos;
  completoRecord.textContent = recordTexto(records[clave]);
  selloRecord.hidden = !esRecord;
  pintarRecords();
  pintarColeccion();
  // se da vuelta cuando la última pieza termina de llegar
  setTimeout(() => voltear(true), 450);
  anunciar(`¡Cromo completo! ${reloj(partida.segundos)} y ${plural(partida.movimientos, 'movimiento')}.${esRecord ? ' Es tu récord.' : ''}`);
}

/** Muestra la cara (false) o el reverso (true) del cromo */
function voltear(alReves) {
  cromo.classList.toggle('volteado', alReves);
  cara.inert = alReves;
  reverso.inert = !alReves;
  if (alReves) otraVezBoton.focus({ preventScroll: true });
}

/** La tabla del dorso: tus récords, del más rápido al más lento */
function pintarRecords() {
  const records = Object.entries(leerRecords())
    .map(([clave, record]) => {
      const [id, n] = clave.split(':');
      return { id, n: Number(n), ...record };
    })
    .filter((r) => r.id !== TU_FOTO.id || tuFoto)
    .toSorted((a, b) => a.segundos - b.segundos || a.movimientos - b.movimientos);
  partidas.replaceChildren(...records.map((r) => crear('tr',
    { className: r.id === estado.cromo && r.n === estado.n ? 'esta' : '' },
    crear('td', { textContent: cromoDe(r.id).nombre }),
    crear('td', { textContent: `${r.n}×${r.n}` }),
    crear('td', { textContent: reloj(r.segundos) }),
    crear('td', { textContent: r.movimientos }))));
  sinPartidas.hidden = records.length > 0;
}

/** Espiar la foto entera mientras se mantiene apretado */
function espiar(si) {
  marco.classList.toggle('viendo', si);
  verBoton.ariaPressed = String(si);
}

/** La barra espaciadora espía, salvo en un botón o una casilla (ahí aprieta) */
const espaciadoraLibre = (evento) => evento.key === ' ' && (evento.target === verBoton || !evento.target.closest?.('button, input, label'));

verBoton.addEventListener('pointerdown', () => espiar(true));
for (const tipo of ['pointerup', 'pointerleave', 'pointercancel']) verBoton.addEventListener(tipo, () => espiar(false));
document.addEventListener('keydown', (evento) => {
  if (!espaciadoraLibre(evento)) return;
  evento.preventDefault();
  espiar(true);
});
document.addEventListener('keyup', (evento) => {
  if (evento.key === ' ') espiar(false);
});
otraVezBoton.addEventListener('click', () => {
  nuevaPartida();
  anunciar('Las piezas están mezcladas otra vez.');
});
otraFotoBoton.addEventListener('click', () => {
  voltear(false);
  mazo.querySelector('button')?.focus();
});
// FIN PASO 11


// ARRANQUE (desde el PASO 4): la partida guardada o una nueva
tuFoto = localStorage.getItem(CLAVE_FOTO); // PASO 9
numerosCaja.checked = localStorage.getItem(CLAVE_NUMEROS) !== 'no'; // PASO 10
tablero.classList.toggle('sin-numeros', !numerosCaja.checked); // PASO 10
empezar();
pintarColeccion(); // PASO 10
pintarRecords(); // PASO 11
