// ─────────────────────────────────────────────────────────────
// Bóveda de secretos: Cielo de bits
// Proyecto 19 de domina-js: https://domina-js.pages.dev/proyectos
//
// El código va en el orden en que se construye en la guía.
// Cada parte empieza con «PASO n» y termina con «FIN PASO n».
// Una línea que termina en «// PASO n» se agrega más tarde, en ese paso,
// dentro de código que ya estaba escrito.
// ─────────────────────────────────────────────────────────────

'use strict';


// PASO 1: letras al azar, con getRandomValues
// azar(n) da un número entre 0 y n - 1 con crypto.getRandomValues, que pide
// el azar al sistema operativo. Un byte va de 0 a 255; si n no divide a 256,
// los primeros valores saldrían un poco más seguido, así que los bytes que
// se pasan del último múltiplo de n se descartan y se pide otro.

const LETRAS = {
  minusculas: 'abcdefghijklmnopqrstuvwxyz',
  mayus: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  numeros: '0123456789',
  simbolos: '!@#$%&*+-=?^_~.:',
};
const PARECIDAS = /[Il1O0o]/g;

const estado = {
  modo: 'letras',
  largo: 16,
  palabras: 6,
  mayus: true,
  numeros: true,
  simbolos: true,
  parecidas: false,
  clave: '',
  bits: 0,
};

const $ = (selector) => document.querySelector(selector);

/** Las letras que puede usar la contraseña, según las casillas */
function alfabeto() {
  let letras = LETRAS.minusculas;
  if (estado.mayus) letras += LETRAS.mayus;
  if (estado.numeros) letras += LETRAS.numeros;
  if (estado.simbolos) letras += LETRAS.simbolos;
  if (estado.parecidas) letras = letras.replace(PARECIDAS, '');
  return letras;
}

/** Un número entero al azar, de 0 a n - 1 (n hasta 256), sin preferir a ninguno */
function azar(n) {
  const limite = 256 - (256 % n);
  const byte = new Uint8Array(1);
  do crypto.getRandomValues(byte);
  while (byte[0] >= limite);
  return byte[0] % n;
}

function generarLetras(largo, letras) {
  return Array.from({ length: largo }, () => letras[azar(letras.length)]).join('');
}

/** Cómo se arma la clave en cada modo (el paso 4 agrega «palabras») */
const generadores = {
  letras: () => generarLetras(estado.largo, alfabeto()),
};

function nuevaClave() {
  estado.clave = generadores[estado.modo]();
  estado.bits = entropia[estado.modo](); // PASO 2
  guardarEnHistorial(); // PASO 5
  pintar();
}

function pintar() {
  $('#clave').textContent = estado.clave;
  pintarFuerza(); // PASO 2
  dibujarCielo(); // PASO 3
  pintarHistorial(); // PASO 5
}

// Las opciones: cada cambio arma una clave nueva
$('#largo').addEventListener('input', (evento) => {
  const valor = Number(evento.target.value);
  if (estado.modo === 'letras') estado.largo = valor;
  else estado.palabras = valor;
  $('#largo-valor').textContent = valor;
  nuevaClave();
});
for (const opcion of ['mayus', 'numeros', 'simbolos', 'parecidas']) {
  $(`#${opcion}`).addEventListener('change', (evento) => {
    estado[opcion] = evento.target.checked;
    nuevaClave();
  });
}
$('#otra').addEventListener('click', nuevaClave);
// FIN PASO 1


// PASO 2: la fuerza, en bits
// Si cada letra sale de un alfabeto de N letras, cada una suma log2(N) bits,
// y la clave entera, largo × log2(N). Cada bit duplica los intentos que
// necesita alguien que prueba todas las claves; en promedio acierta a la
// mitad, así que tarda 2^(bits - 1) intentos.

const entropia = {
  letras: () => estado.largo * Math.log2(alfabeto().length),
};

const INTENTOS_POR_SEGUNDO = 1e9;
const numero = new Intl.NumberFormat('es');
const UNIDADES = [
  [31557600, 'año', 'años'],
  [86400, 'día', 'días'],
  [3600, 'hora', 'horas'],
  [60, 'minuto', 'minutos'],
  [1, 'segundo', 'segundos'],
];

/** Cuánto tarda en adivinarla alguien que prueba mil millones de claves por segundo */
function tiempoParaRomper(bits) {
  const segundos = 2 ** (bits - 1) / INTENTOS_POR_SEGUNDO;
  if (segundos < 1) return 'menos de un segundo';
  const anios = segundos / 31557600;
  if (anios >= 1e12) return 'más de un billón de años';
  if (anios >= 1e6) return `${numero.format(Math.floor(anios / 1e6))} millones de años`;
  const [unidad, una, varias] = UNIDADES.find(([u]) => segundos >= u);
  const cuantas = Math.floor(segundos / unidad);
  return `${numero.format(cuantas)} ${cuantas === 1 ? una : varias}`;
}

function nivel(bits) {
  if (bits < 50) return ['debil', 'débil'];
  if (bits < 72) return ['buena', 'buena'];
  return ['fuerte', 'muy fuerte'];
}

function pintarFuerza() {
  const [clase, texto] = nivel(estado.bits);
  $('#bits').textContent = Math.round(estado.bits);
  $('#nivel').className = `nivel ${clase}`;
  $('#nivel').textContent = texto;
  $('#tiempo').textContent = `Tardaría ${tiempoParaRomper(estado.bits)} en adivinarla, a mil millones de intentos por segundo.`;
}

// Para comparar: 8 letras minúsculas
const BITS_COMPARAR = 8 * Math.log2(26);
$('#comparar').textContent = `${Math.round(BITS_COMPARAR)} bits · ${tiempoParaRomper(BITS_COMPARAR)}`;
// FIN PASO 2


// PASO 3: el cielo: una estrella por bit
// Las estrellas salen de un generador de números «pseudoaleatorio» con
// semilla: la misma clave da siempre el mismo cielo. Ese azar es solo para
// el dibujo; la clave sigue saliendo de getRandomValues.
// Las letras (o palabras) de la clave son estrellas doradas, unidas por una
// línea: la constelación.

/** Un número de 32 bits a partir de un texto (FNV-1a) */
function semillaDe(texto) {
  let h = 2166136261;
  for (const letra of texto) h = Math.imul(h ^ letra.codePointAt(0), 16777619);
  return h >>> 0;
}

/** Un generador con semilla (mulberry32): cada llamada da un número entre 0 y 1 */
function sembrar(semilla) {
  let a = semilla;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function estrellas(cantidad, aleatorio) {
  return Array.from({ length: cantidad }, () => {
    const i = document.createElement('i');
    const tamano = [1.5, 2, 2, 2.5, 3, 4][Math.floor(aleatorio() * 6)];
    i.style.cssText = `left:${(aleatorio() * 98 + 1).toFixed(2)}%;top:${(aleatorio() * 98 + 1).toFixed(2)}%;--t:${tamano}px;--r:${(aleatorio() * 1.2).toFixed(2)}s`;
    return i;
  });
}

/** Las partes de la clave que forman la constelación: letras o palabras */
const partesDe = (clave) => (estado.modo === 'palabras' ? clave.split('-') : [...clave]);

function dibujarCielo() {
  const aleatorio = sembrar(semillaDe(estado.clave));
  const total = Math.round(estado.bits);
  const partes = partesDe(estado.clave);
  // La constelación ocupa la parte de arriba: abajo está la clave
  const puntos = partes.map((_, i) => [
    6 + ((i + 0.5) / partes.length) * 86 + (aleatorio() - 0.5) * (40 / partes.length),
    10 + aleatorio() * 58,
  ]);
  $('#estrellas').replaceChildren(...estrellas(Math.max(0, total - partes.length), aleatorio));
  $('#nombres').replaceChildren(...partes.map((parte, i) => {
    const b = document.createElement('b');
    b.style.cssText = `left:${puntos[i][0].toFixed(2)}%;top:${puntos[i][1].toFixed(2)}%;--r:${(0.3 + i * 0.08).toFixed(2)}s`;
    const nombre = document.createElement('span');
    nombre.textContent = parte;
    b.append(nombre);
    return b;
  }));
  const linea = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
  linea.setAttribute('points', puntos.map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`).join(' '));
  $('#constelacion').replaceChildren(linea);
  const estrellasEnTotal = Math.max(total, partes.length);
  $('#leyenda').innerHTML = `Cada estrella es <b>1 bit</b> de azar · <b>${estrellasEnTotal}</b> en este cielo`;
}

// El cielo chico de la tarjeta «Para comparar»
$('#mini').replaceChildren(...estrellas(Math.round(BITS_COMPARAR), sembrar(26)));
// FIN PASO 3


// PASO 4: claves de palabras
// Una frase de palabras al azar es más fácil de recordar y de dictar.
// Cada palabra sale de una lista de 256: suma log2(256) = 8 bits.
// Al final van dos números (de 00 a 99), que suman log2(100), unos 6,6.

const PALABRAS = [
  'abeja', 'abrigo', 'aceite', 'acero', 'agua', 'águila', 'aguja', 'ají', 'alba', 'alfombra', 'alpaca', 'altar',
  'ancla', 'anís', 'antena', 'anzuelo', 'araña', 'árbol', 'arcilla', 'arena', 'arroz', 'atún', 'avena', 'azúcar',
  'balsa', 'banco', 'barco', 'barro', 'bastón', 'baúl', 'bigote', 'bosque', 'bota', 'botón', 'brasa', 'brújula',
  'búho', 'burro', 'caballo', 'cabra', 'cacao', 'café', 'caja', 'calle', 'cama', 'camino', 'campana', 'canela',
  'cangrejo', 'canoa', 'capa', 'caracol', 'carbón', 'carta', 'casco', 'castillo', 'cebolla', 'cedro', 'cereza', 'ceviche',
  'chala', 'charco', 'choclo', 'cielo', 'cine', 'cinta', 'circo', 'cobre', 'cohete', 'cometa', 'concha', 'condor',
  'conejo', 'copa', 'coral', 'corona', 'cuerda', 'cueva', 'cuy', 'dado', 'delfín', 'diente', 'disco', 'dragón',
  'duna', 'durazno', 'eco', 'espejo', 'esponja', 'estrella', 'faro', 'fideo', 'flauta', 'flecha', 'foca', 'fresa',
  'fruta', 'fuego', 'gallo', 'galleta', 'garza', 'gato', 'globo', 'gorra', 'gota', 'granizo', 'grillo', 'guante',
  'guitarra', 'hacha', 'helado', 'hielo', 'hierro', 'higo', 'hoja', 'hongo', 'huevo', 'humo', 'iglesia', 'imán',
  'isla', 'jabón', 'jaguar', 'jardín', 'jarra', 'jirafa', 'juego', 'kiosco', 'ladrillo', 'lago', 'lámpara', 'lana',
  'lápiz', 'lechuza', 'león', 'libro', 'lima', 'limón', 'llama', 'llave', 'lluvia', 'lobo', 'loro', 'luna',
  'maíz', 'mango', 'manta', 'mapa', 'mar', 'martillo', 'medusa', 'melón', 'mesa', 'miel', 'mochila', 'molino',
  'mono', 'montaña', 'mora', 'mosca', 'muela', 'muro', 'nariz', 'naranja', 'nido', 'niebla', 'nieve', 'nube',
  'nuez', 'oasis', 'ola', 'olivo', 'olla', 'oro', 'oruga', 'oso', 'oveja', 'pala', 'paloma', 'palta',
  'pan', 'papa', 'papel', 'paraguas', 'pato', 'peine', 'pera', 'perro', 'pez', 'piano', 'piedra', 'pino',
  'pisco', 'plato', 'playa', 'pluma', 'polilla', 'pozo', 'puente', 'puerta', 'pulpo', 'queso', 'quena', 'quinua',
  'radio', 'rama', 'rana', 'ratón', 'reloj', 'remo', 'río', 'roca', 'rosa', 'rueda', 'sal', 'salsa',
  'sandía', 'sapo', 'selva', 'semilla', 'serpiente', 'silla', 'sol', 'sombrero', 'sopa', 'taco', 'tambor', 'tapir',
  'taza', 'techo', 'tejado', 'tela', 'tigre', 'tijera', 'tinta', 'toro', 'torre', 'tortuga', 'trébol', 'tren',
  'trigo', 'trompo', 'tucán', 'tuna', 'uva', 'vaca', 'vela', 'ventana', 'viento', 'violín', 'volcán', 'yuca',
  'zanahoria', 'zapato', 'zorro', 'zumo',
];

function generarFrase(cuantas) {
  const palabras = Array.from({ length: cuantas }, () => PALABRAS[azar(PALABRAS.length)]);
  const numeros = String(azar(100)).padStart(2, '0');
  return [...palabras, numeros].join('-');
}

generadores.palabras = () => generarFrase(estado.palabras);
entropia.palabras = () => estado.palabras * Math.log2(PALABRAS.length) + Math.log2(100);

/** Cambia de modo: el deslizador pasa a contar palabras, y las casillas no aplican */
function ponerModo(modo) {
  estado.modo = modo;
  const palabras = modo === 'palabras';
  const deslizador = $('#largo');
  deslizador.min = palabras ? 3 : 8;
  deslizador.max = palabras ? 10 : 32;
  deslizador.value = palabras ? estado.palabras : estado.largo;
  $('#largo-valor').textContent = deslizador.value;
  $('#titulo-largo').textContent = palabras ? 'Palabras' : 'Largo';
  $('#chips').disabled = palabras;
  $(`input[name="modo"][value="${modo}"]`).checked = true;
}

for (const radio of document.querySelectorAll('input[name="modo"]')) {
  radio.addEventListener('change', () => {
    ponerModo(radio.value);
    nuevaClave();
  });
}
// FIN PASO 4


// PASO 5: las últimas claves
// Las últimas 12 se guardan en memoria, nunca en localStorage: al recargar
// la página se pierden, y así no quedan contraseñas escritas en el disco.
// La que está en uso va encerrada en un círculo; tocar otra la vuelve a usar.

const historial = { claves: [], cuenta: 0, actual: -1 };

function guardarEnHistorial() {
  historial.cuenta += 1;
  historial.claves.push({ n: historial.cuenta, clave: estado.clave, bits: estado.bits, modo: estado.modo });
  if (historial.claves.length > 12) historial.claves.shift();
  historial.actual = historial.claves.length - 1;
}

function pintarHistorial() {
  $('#historial').replaceChildren(...historial.claves.map((guardada, i) => {
    const li = document.createElement('li');
    const boton = document.createElement('button');
    boton.type = 'button';
    boton.dataset.i = i;
    boton.innerHTML = `<small>${String(guardada.n).padStart(2, '0')}</small>${Math.round(guardada.bits)}<br />bits`;
    boton.setAttribute('aria-label', `Clave ${guardada.n}: ${Math.round(guardada.bits)} bits`);
    boton.classList.toggle('debil', guardada.bits < 50);
    if (i === historial.actual) boton.setAttribute('aria-current', 'true');
    li.append(boton);
    return li;
  }));
}

$('#historial').addEventListener('click', (evento) => {
  const boton = evento.target.closest('button[data-i]');
  if (!boton) return;
  const guardada = historial.claves[Number(boton.dataset.i)];
  historial.actual = Number(boton.dataset.i);
  estado.clave = guardada.clave;
  estado.bits = guardada.bits;
  if (guardada.modo !== estado.modo) ponerModo(guardada.modo);
  pintar();
});
// FIN PASO 5


// PASO 6: copiar, y que se borre solo
// navigator.clipboard.writeText copia; 30 segundos después, la página
// escribe un texto vacío para borrar lo copiado. El navegador solo deja
// escribir en el portapapeles si la pestaña tiene el foco: si no lo tiene,
// espera a que vuelvas.

const SEGUNDOS_EN_PORTAPAPELES = 30;
const portapapeles = { reloj: 0, quedan: 0 };
let esconderAviso = 0;

/** Muestra el aviso de abajo. Sin la cuenta regresiva, se esconde solo a los 5 segundos */
function avisar(texto, conAnillo = false) {
  const aviso = $('#aviso');
  aviso.querySelector('span').innerHTML = texto;
  aviso.classList.toggle('sin-anillo', !conAnillo);
  aviso.hidden = false;
  clearTimeout(esconderAviso);
  if (!conAnillo) esconderAviso = setTimeout(() => { aviso.hidden = true; }, 5000);
}

function pintarCuenta(que) {
  const resto = portapapeles.quedan / SEGUNDOS_EN_PORTAPAPELES;
  $('#aviso').style.setProperty('--resto', resto);
  avisar(`<b>${que}.</b> Se borra del portapapeles en 0:${String(portapapeles.quedan).padStart(2, '0')}`, true);
}

async function borrarPortapapeles() {
  if (!document.hasFocus()) {
    window.addEventListener('focus', borrarPortapapeles, { once: true });
    avisar('Se borrará del portapapeles cuando vuelvas a esta pestaña.');
    return;
  }
  try {
    await navigator.clipboard.writeText('');
    avisar('Listo: se borró del portapapeles.');
  } catch {
    avisar('No se pudo borrar el portapapeles: bórralo copiando otra cosa.');
  }
}

async function copiar(texto, que) {
  try {
    await navigator.clipboard.writeText(texto);
  } catch {
    avisar('El navegador no dejó copiar. Selecciona el texto y cópialo a mano.');
    return false;
  }
  clearInterval(portapapeles.reloj);
  portapapeles.quedan = SEGUNDOS_EN_PORTAPAPELES;
  pintarCuenta(que);
  portapapeles.reloj = setInterval(() => {
    portapapeles.quedan -= 1;
    if (portapapeles.quedan > 0) return pintarCuenta(que);
    clearInterval(portapapeles.reloj);
    borrarPortapapeles();
  }, 1000);
  return true;
}

$('#copiar-clave').addEventListener('click', () => copiar(estado.clave, 'Contraseña copiada'));
// FIN PASO 6


// PASO 7: el mensaje en bytes, y bytes en base64
// Web Crypto cifra bytes (Uint8Array), no texto. TextEncoder convierte el
// texto a UTF-8: una «é» ocupa 2 bytes. El paquete junta el texto y la foto
// en un solo Uint8Array: 4 bytes con el largo del texto, el texto y la foto.
// Para que entre en un enlace, los bytes se escriben en base64url: solo
// letras, números, «-» y «_».

const codificador = new TextEncoder();
const decodificador = new TextDecoder();

/** Bytes → base64url. Con toBase64 (ES2026) si el navegador lo tiene; si no, con btoa */
function aBase64(bytes) {
  if (typeof bytes.toBase64 === 'function') return bytes.toBase64({ alphabet: 'base64url', omitPadding: true });
  let binario = '';
  for (let i = 0; i < bytes.length; i += 0x8000) binario += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binario).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** base64url → bytes. Con Uint8Array.fromBase64 si existe; si no, con atob */
function desdeBase64(texto) {
  if (typeof Uint8Array.fromBase64 === 'function') return Uint8Array.fromBase64(texto, { alphabet: 'base64url' });
  const binario = atob(texto.replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(binario, (letra) => letra.charCodeAt(0));
}

function empaquetar(texto, foto = new Uint8Array(0)) {
  const letras = codificador.encode(texto);
  const paquete = new Uint8Array(4 + letras.length + foto.length);
  new DataView(paquete.buffer).setUint32(0, letras.length);
  paquete.set(letras, 4);
  paquete.set(foto, 4 + letras.length);
  return paquete;
}

function desempaquetar(paquete) {
  const largo = new DataView(paquete.buffer, paquete.byteOffset).getUint32(0);
  const texto = decodificador.decode(paquete.subarray(4, 4 + largo));
  const foto = paquete.subarray(4 + largo);
  return { texto, foto: foto.length ? foto : null };
}

const kb = new Intl.NumberFormat('es', { maximumFractionDigits: 1 });
const peso = (bytes) => (bytes < 1000 ? `${bytes} bytes` : `${kb.format(bytes / 1000)} KB`);

function pintarTamano() {
  const texto = $('#mensaje').value;
  const bytes = codificador.encode(texto).length;
  let detalle = `El texto ocupa <b>${peso(bytes)}</b> (${numero.format(texto.length)} letras)`;
  if (estado.foto) detalle += ` y la foto, <b>${peso(estado.foto.bytes.length)}</b>`; // PASO 8
  $('#tamano').innerHTML = `${detalle}.`;
}

$('#mensaje').addEventListener('input', pintarTamano);
// FIN PASO 7


// PASO 8: la foto, reducida
// La foto viaja dentro del enlace, así que tiene que ser chica. reducirFoto
// la dibuja en un canvas de 480 píxeles como máximo y la vuelve a guardar
// como JPEG con canvas.toBlob. Funciona con tu foto (input type="file") y
// con las de ejemplo, que vienen como data URL en ejemplos.js.

const LADO_MAXIMO = 480;

async function reducirFoto(blob) {
  const imagen = await createImageBitmap(blob);
  const escala = Math.min(1, LADO_MAXIMO / Math.max(imagen.width, imagen.height));
  const lienzo = document.createElement('canvas');
  lienzo.width = Math.round(imagen.width * escala);
  lienzo.height = Math.round(imagen.height * escala);
  lienzo.getContext('2d').drawImage(imagen, 0, 0, lienzo.width, lienzo.height);
  imagen.close();
  const jpeg = await new Promise((listo) => lienzo.toBlob(listo, 'image/jpeg', 0.62));
  return new Uint8Array(await jpeg.arrayBuffer());
}

function mostrarFoto(nombre, bytes) {
  if (estado.foto) URL.revokeObjectURL(estado.foto.url);
  estado.foto = bytes ? { nombre, bytes, url: URL.createObjectURL(new Blob([bytes], { type: 'image/jpeg' })) } : null;
  $('#foto').hidden = !estado.foto;
  if (estado.foto) {
    $('#foto-img').src = estado.foto.url;
    $('#foto-nombre').textContent = `${nombre} · reducida a ${peso(bytes.length)}`;
  }
  pintarTamano();
}

async function elegirEjemplo(i) {
  const { nombre, datos } = FOTOS_DE_EJEMPLO[i];
  const blob = await (await fetch(datos)).blob();
  mostrarFoto(nombre, await reducirFoto(blob));
  for (const boton of document.querySelectorAll('.ejemplo')) boton.setAttribute('aria-pressed', boton.dataset.ejemplo === String(i));
}

$('#foto-archivo').addEventListener('change', async (evento) => {
  const archivo = evento.target.files[0];
  if (!archivo) return;
  try {
    mostrarFoto(archivo.name, await reducirFoto(archivo));
    for (const boton of document.querySelectorAll('.ejemplo')) boton.setAttribute('aria-pressed', 'false');
  } catch {
    avisar('Ese archivo no parece una foto.');
  }
  evento.target.value = '';
});
for (const boton of document.querySelectorAll('.ejemplo')) {
  boton.addEventListener('click', () => elegirEjemplo(Number(boton.dataset.ejemplo)));
}
$('#quitar-foto').addEventListener('click', () => {
  mostrarFoto();
  for (const boton of document.querySelectorAll('.ejemplo')) boton.setAttribute('aria-pressed', 'false');
});
// FIN PASO 8


// PASO 9: cifrar con AES-GCM y armar el enlace
// La contraseña no sirve directo como llave: PBKDF2 la mezcla 600.000 veces
// con una «sal» al azar y saca una llave AES de 256 bits. Así, probar cada
// contraseña cuesta 600.000 veces más. AES-GCM cifra el paquete con un IV
// (número que se usa una sola vez) y le agrega una etiqueta de 16 bytes que
// detecta cualquier cambio. La sal y el IV no son secretos: van en el enlace.
// El enlace lleva todo después del #: esa parte nunca se manda al servidor.

const VUELTAS = 600000;

async function derivarLlave(clave, sal) {
  const base = await crypto.subtle.importKey('raw', codificador.encode(clave), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: sal, iterations: VUELTAS, hash: 'SHA-256' },
    base,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}

/** Cifra los bytes y devuelve lo que va después del #: v1.sal.iv.cifrado */
async function cifrar(bytes, clave) {
  const sal = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const llave = await derivarLlave(clave, sal);
  const cifrado = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, llave, bytes));
  return ['v1', aBase64(sal), aBase64(iv), aBase64(cifrado)].join('.');
}

const direccion = () => location.href.split('#')[0];

$('#cifrar').addEventListener('click', async () => {
  const boton = $('#cifrar');
  boton.disabled = true;
  boton.setAttribute('aria-busy', 'true');
  const inicio = performance.now();
  try {
    const fragmento = await cifrar(empaquetar($('#mensaje').value, estado.foto?.bytes), estado.clave);
    const ms = Math.round(performance.now() - inicio);
    estado.enlace = `${direccion()}#${fragmento}`;
    const datos = fragmento.split('.')[3];
    $('#cifrado').textContent = `${datos.slice(0, 180)}${datos.length > 180 ? '…' : ''}`;
    $('#cifrado').classList.add('listo');
    $('#enlace').innerHTML = '';
    const fin = document.createElement('span');
    fin.className = 'fragmento';
    fin.textContent = `#${fragmento}`;
    $('#enlace').append(direccion(), fin);
    $('.enlace').classList.add('listo');
    $('#copiar-enlace').disabled = false;
    avisar(`Cifrado en ${numero.format(ms)} ms. El enlace tiene ${numero.format(estado.enlace.length)} caracteres.`);
  } finally {
    boton.disabled = false;
    boton.removeAttribute('aria-busy');
  }
});
$('#copiar-enlace').addEventListener('click', () => copiar(estado.enlace, 'Enlace copiado'));
// FIN PASO 9


// PASO 10: abrir un enlace
// leerEnlace separa las cuatro partes y las vuelve a bytes. descifrar deriva
// la misma llave (misma contraseña, misma sal) y AES-GCM revisa la etiqueta:
// si la contraseña es otra, decrypt falla con un OperationError y no
// devuelve nada, ni siquiera una parte. La foto se muestra con un Blob.
// El menú cambia entre crear y abrir, y la página escucha hashchange.

function leerEnlace(texto) {
  const partes = texto.slice(texto.indexOf('#') + 1).split('.');
  if (partes.length !== 4 || partes[0] !== 'v1') return null;
  try {
    const [sal, iv, datos] = partes.slice(1).map(desdeBase64);
    return sal.length === 16 && iv.length === 12 && datos.length > 16 ? { sal, iv, datos } : null;
  } catch {
    return null;
  }
}

async function descifrar(recibido, clave) {
  const llave = await derivarLlave(clave, recibido.sal);
  return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: recibido.iv }, llave, recibido.datos));
}

function mostrarVista(vista) {
  for (const boton of document.querySelectorAll('[data-vista]')) {
    if (boton.dataset.vista === vista) boton.setAttribute('aria-current', 'page');
    else boton.removeAttribute('aria-current');
  }
  if (vista === 'clave') return $('#seccion-clave').focus();
  $('#seccion-crear').hidden = vista !== 'crear';
  $('#seccion-abrir').hidden = vista !== 'abrir';
  if (matchMedia('(max-width: 900px)').matches) $(`#seccion-${vista}`).focus();
}

function errorAlAbrir(texto) {
  $('#error-abrir').hidden = !texto;
  $('#error-abrir span').textContent = texto ?? '';
}

function recibir(texto) {
  estado.recibido = leerEnlace(texto);
  if ($('#pegar').value.trim() !== texto) $('#pegar').value = texto;
  $('#abierto').hidden = true;
  if (!texto.includes('#')) return errorAlAbrir(null);
  if (!estado.recibido) return errorAlAbrir('Ese enlace no es de Bóveda, o le falta una parte.');
  errorAlAbrir(null);
  $('#recibido').innerHTML = `Te mandaron un mensaje cifrado de <b>${peso(estado.recibido.datos.length)}</b>. Escribe la contraseña para abrirlo.`;
  mostrarVista('abrir');
}

$('#form-abrir').addEventListener('submit', async (evento) => {
  evento.preventDefault();
  if (!estado.recibido) return errorAlAbrir('Primero pega un enlace de Bóveda.');
  try {
    const { texto, foto } = desempaquetar(await descifrar(estado.recibido, $('#clave-abrir').value));
    errorAlAbrir(null);
    $('#abierto-texto').textContent = texto;
    const img = $('#abierto-foto');
    if (img.src) URL.revokeObjectURL(img.src);
    img.hidden = !foto;
    img.src = foto ? URL.createObjectURL(new Blob([foto], { type: 'image/jpeg' })) : '';
    $('#abierto').hidden = false;
  } catch {
    $('#abierto').hidden = true;
    errorAlAbrir('Esa no es la contraseña: AES-GCM revisó la etiqueta y no coincide. No se muestra nada.');
  }
});

$('#copiar-texto').addEventListener('click', () => copiar($('#abierto-texto').textContent, 'Texto copiado'));
$('#pegar').addEventListener('input', (evento) => recibir(evento.target.value.trim()));
window.addEventListener('hashchange', () => recibir(location.href));
for (const boton of document.querySelectorAll('[data-vista]')) {
  boton.addEventListener('click', () => mostrarVista(boton.dataset.vista));
}
// FIN PASO 10


// ARRANQUE (desde el PASO 1): la primera clave
nuevaClave();
pintarTamano(); // PASO 7
elegirEjemplo(0); // PASO 8
if (location.hash) recibir(location.href); // PASO 10
