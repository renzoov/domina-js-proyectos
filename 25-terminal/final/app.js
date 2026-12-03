// ─────────────────────────────────────────────────────────────
// Terminal en el navegador: Caracol
// Proyecto 25 de domina-js: https://domina-js.pages.dev/proyectos
//
// Una terminal que guarda los archivos en el disco privado del navegador (OPFS).
// Cada comando es un generador asíncrono: en una tubería, las líneas pasan de a una.
//
// El código va en el orden en que se construye en la guía.
// Cada parte empieza con «PASO n» y termina con «FIN PASO n».
// Una línea que termina en «// PASO n» se agrega más tarde, en ese paso,
// dentro de código que ya estaba escrito.
// ─────────────────────────────────────────────────────────────

'use strict';

const $ = (selector) => document.querySelector(selector);
const pantalla = $('#pantalla');
const salida = $('#salida');
const entrada = $('#entrada');

const estado = {
  cwd: [],          // la carpeta actual, en partes: ['viajes', 'fotos'] es ~/viajes/fotos
  ocupada: false,   // hay un comando corriendo
  cortar: false,    // apretaste Ctrl+C mientras corría
  historial: [],    // los comandos que escribiste (PASO 7)
  enHistorial: 0,   // dónde estás al recorrerlo con las flechas (PASO 7)
  borrador: '',     // lo que estabas escribiendo antes de subir con ↑ (PASO 7)
  tabs: 0,          // cuántas veces seguidas apretaste Tab (PASO 8)
  familia: null,    // la familia del manual que está abierta (PASO 9)
};

/** Un error de la terminal: se muestra en rojo, sin más detalles */
class ErrorCaracol extends Error {}

const escapar = (texto) => String(texto).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

/** ~/viajes/fotos, a partir de las partes */
const rutaTexto = (partes) => (partes.length ? `~/${partes.join('/')}` : '~');

/**
 * Lo que entrega un comando es un texto, o un objeto con su html (con colores) y su texto.
 * En una tubería, el comando siguiente usa el texto.
 */
const textoDe = (linea) => (typeof linea === 'string' ? linea : linea.texto);

/** Agrega una línea a la pantalla */
function imprimir(linea, clase) {
  const div = document.createElement('div');
  if (typeof linea === 'string') div.textContent = linea;
  else if (linea.nodo) div.append(linea.nodo);
  else div.innerHTML = linea.html;
  if (clase) div.className = clase;
  salida.append(div);
  if (salida.childElementCount > 3000) salida.firstElementChild.remove();
}

const bajar = () => (pantalla.scrollTop = pantalla.scrollHeight);

function pintarPrompt() {
  const ruta = rutaTexto(estado.cwd);
  $('#prompt').innerHTML = `<span class="pr">ana@caracol</span><span class="dim">:</span><span class="pa">${escapar(ruta)}</span><span class="dim">$</span>`;
  $('#donde').textContent = ruta;
}

/** 2,1 KB */
function tamano(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  const [valor, unidad] = bytes < 1024 ** 2 ? [bytes / 1024, 'KB'] : bytes < 1024 ** 3 ? [bytes / 1024 ** 2, 'MB'] : [bytes / 1024 ** 3, 'GB'];
  return `${valor.toLocaleString('es', { maximumFractionDigits: 1 })} ${unidad}`;
}

/** 28 nov 18:02 */
function fecha(ms) {
  const d = new Date(ms);
  const mes = d.toLocaleString('es', { month: 'short' }).replace('.', '');
  return `${String(d.getDate()).padStart(2, '0')} ${mes} ${d.toTimeString().slice(0, 5)}`;
}

function avisar(texto) {
  const aviso = $('#aviso');
  aviso.textContent = texto;
  aviso.hidden = false;
  clearTimeout(avisar.espera);
  avisar.espera = setTimeout(() => (aviso.hidden = true), 5000);
}

// ── El teclado ──
$('#linea').addEventListener('submit', (evento) => {
  evento.preventDefault();
  enviar(entrada.value); // PASO 3
});

entrada.addEventListener('keydown', alTeclear);

function alTeclear(evento) {
  if (evento.key === 'ArrowUp' || evento.key === 'ArrowDown') moverHistorial(evento.key === 'ArrowUp' ? -1 : 1, evento); // PASO 7
  if (evento.key === 'Tab') tabular(evento); // PASO 8
  else estado.tabs = 0; // PASO 8
  const letra = evento.key.toLowerCase();
  if (evento.ctrlKey && letra === 'l') {
    evento.preventDefault();
    salida.replaceChildren();
  }
  // Ctrl+C sin nada elegido: corta el comando que corre, o deja la línea y empieza otra
  if (evento.ctrlKey && letra === 'c' && entrada.selectionStart === entrada.selectionEnd) {
    evento.preventDefault();
    if (estado.ocupada) estado.cortar = true;
    else {
      imprimir({ html: `${$('#prompt').innerHTML} ${escapar(entrada.value)}<span class="dim">^C</span>` });
      entrada.value = '';
      bajar();
    }
  }
}

// Un clic en la pantalla lleva al teclado (salvo que estés eligiendo texto para copiar)
pantalla.addEventListener('click', () => {
  if (!getSelection().toString()) entrada.focus();
});

// Las teclas que faltan en el teléfono: escriben un signo o hacen de Tab y de flechas
const teclas = document.querySelector('.teclas');
teclas.addEventListener('pointerdown', (evento) => evento.preventDefault()); // que el teclado no se cierre
teclas.addEventListener('click', (evento) => {
  const boton = evento.target.closest('button');
  if (!boton) return;
  if (boton.dataset.texto) entrada.setRangeText(boton.dataset.texto, entrada.selectionStart, entrada.selectionEnd, 'end');
  else alTeclear({ key: boton.dataset.tecla, ctrlKey: false, preventDefault() {} });
  entrada.focus();
});


// PASO 1: El disco del navegador
let raiz; // la carpeta raíz del disco privado (OPFS): es «~»

async function abrirDisco() {
  raiz = await navigator.storage.getDirectory();
  // Pide que el navegador no lo borre cuando le falte lugar. Sin await: Firefox
  // le pregunta a la persona, y la terminal no tiene por qué esperar la respuesta
  navigator.storage.persist?.().catch(() => {});
}

/** «../fotos» → las partes de la ruta completa, partiendo de la carpeta actual */
function resolver(ruta) {
  const partes = ruta.startsWith('~') || ruta.startsWith('/') ? [] : [...estado.cwd];
  for (const parte of ruta.replace(/^~/, '').split('/')) {
    if (parte === '' || parte === '.') continue;
    if (parte === '..') partes.pop();
    else partes.push(parte);
  }
  return partes;
}

/** Traduce los errores del disco a algo que se entienda */
function errorDe(error, partes, siNoCoincide) {
  if (error instanceof ErrorCaracol) return error;
  const ruta = rutaTexto(partes);
  if (error.name === 'NotFoundError') return new ErrorCaracol(`${ruta}: no existe`);
  if (error.name === 'TypeMismatchError') return new ErrorCaracol(`${ruta}: ${siNoCoincide}`);
  if (error.name === 'InvalidModificationError') return new ErrorCaracol(`${ruta}: la carpeta no está vacía (usa rm -r)`);
  if (error.name === 'TypeError') return new ErrorCaracol(`${ruta}: ese nombre no se puede usar`);
  return error;
}

/** La manija de una carpeta. Con crear, crea las que falten en el camino */
async function carpeta(partes, crear = false) {
  let actual = raiz;
  for (const [i, nombre] of partes.entries()) {
    try {
      actual = await actual.getDirectoryHandle(nombre, { create: crear });
    } catch (error) {
      throw errorDe(error, partes.slice(0, i + 1), 'no es una carpeta');
    }
  }
  return actual;
}

/** La manija de un archivo */
async function archivo(partes, crear = false) {
  const padre = await carpeta(partes.slice(0, -1));
  try {
    return await padre.getFileHandle(partes.at(-1), { create: crear });
  } catch (error) {
    throw errorDe(error, partes, 'es una carpeta');
  }
}

/** La manija de lo que haya en esa ruta, carpeta o archivo */
async function buscar(partes) {
  if (!partes.length) return raiz;
  const padre = await carpeta(partes.slice(0, -1));
  try {
    return await padre.getDirectoryHandle(partes.at(-1));
  } catch (error) {
    if (error.name !== 'TypeMismatchError') throw errorDe(error, partes);
    return padre.getFileHandle(partes.at(-1));
  }
}

async function existe(partes) {
  try {
    await buscar(partes);
    return true;
  } catch {
    return false;
  }
}

/** El archivo (un File, que es un Blob con nombre y fecha) */
async function leerArchivo(partes) {
  if (!puede(partes, 'file', 4)) throw new ErrorCaracol(`${rutaTexto(partes)}: permiso denegado`); // PASO 6
  return (await archivo(partes)).getFile();
}

async function leer(partes) {
  return (await leerArchivo(partes)).text();
}

/** Escribe un texto o un Blob. Con agregar, lo pone al final en vez de reemplazar */
async function escribir(partes, contenido, agregar = false) {
  if (await existe(partes) && !puede(partes, 'file', 2)) throw new ErrorCaracol(`${rutaTexto(partes)}: permiso denegado`); // PASO 6
  const manija = await archivo(partes, true);
  const escritor = await manija.createWritable({ keepExistingData: agregar });
  if (agregar) await escritor.seek((await manija.getFile()).size);
  await escritor.write(contenido);
  await escritor.close();
}

const orden = new Intl.Collator('es', { numeric: true });

/** Lo que hay en una carpeta, en orden: [{ nombre, tipo, manija }]. Sin los ocultos, salvo que los pidas */
async function listar(partes, ocultos = false) {
  const lista = [];
  for await (const [nombre, manija] of (await carpeta(partes)).entries()) {
    if (ocultos || !nombre.startsWith('.')) lista.push({ nombre, tipo: manija.kind, manija });
  }
  return lista.sort((a, b) => orden.compare(a.nombre, b.nombre));
}

/** La primera vez, copia los archivos de ejemplo de Ana */
async function sembrar() {
  if (await existe(['.sembrado'])) return;
  for (const [ruta, texto] of Object.entries(SEMILLA)) {
    await carpeta(ruta.split('/').slice(0, -1), true); // la carpeta, por si no existe
    await escribir(ruta.split('/'), texto);
  }
  for (const [ruta, url] of Object.entries(FOTOS_SEMILLA)) {
    const respuesta = await fetch(url);
    if (!respuesta.ok) continue;
    await carpeta(ruta.split('/').slice(0, -1), true);
    await escribir(ruta.split('/'), await respuesta.blob());
  }
  await escribir(['.sembrado'], new Date().toISOString());
}

async function arrancar() {
  try {
    await abrirDisco();
  } catch (error) {
    imprimir(`caracol: este navegador no deja guardar archivos aquí (${error.name}).`, 'err');
    imprimir('Si abriste index.html con doble clic, ábrela con un servidor: Live Server en VS Code.', 'dim');
    return;
  }
  await sembrar();
  await leerPermisos(); // PASO 6
  await leerHistorial(); // PASO 7
  conectarManual(); // PASO 9
  conectarSoltar(); // PASO 10
  pintarEspacio(); // PASO 10
  imprimir({ html: 'Caracol guarda tus archivos en este navegador. Escribe <span class="cm">cat</span> <span class="op">LEEME.txt</span> para empezar.' }); // PASO 3
  pintarPrompt();
  entrada.focus();
}
// FIN PASO 1


// PASO 2: Leer la línea
const SIGNOS = ['&&', '>>', '|', '>'];

/**
 * Parte la línea en fichas, de a una: palabras, textos entre comillas y los signos | > >> &&.
 * Es un generador: entrega cada ficha apenas la encuentra.
 */
function* fichas(linea) {
  let i = 0;
  while (i < linea.length) {
    if (linea[i] === ' ' || linea[i] === '\t') {
      i++;
      continue;
    }
    const signo = SIGNOS.find((s) => linea.startsWith(s, i));
    if (signo) {
      yield { tipo: 'signo', valor: signo, desde: i, hasta: i + signo.length };
      i += signo.length;
      continue;
    }
    // Una palabra llega hasta un espacio o un signo; lo que va entre comillas cuenta entero
    const desde = i;
    let valor = '';
    let citada = false;
    while (i < linea.length && !' \t|>'.includes(linea[i]) && !linea.startsWith('&&', i)) {
      const c = linea[i];
      if (c === '"' || c === "'") {
        const cierre = linea.indexOf(c, i + 1);
        if (cierre < 0) throw new ErrorCaracol('faltan las comillas de cierre');
        valor += linea.slice(i + 1, cierre);
        citada = true;
        i = cierre + 1;
      } else {
        valor += c;
        i++;
      }
    }
    yield { tipo: 'palabra', valor, citada, desde, hasta: i };
  }
}

/**
 * La línea, entendida: una lista de órdenes (separadas por &&).
 * Cada orden tiene sus pasos (separados por |) y, si hay > o >>, adónde va la salida.
 */
function analizarLinea(linea) {
  const ordenes = [];
  let actual = { pasos: [], salida: null };
  let paso = null;
  let redirigir = null; // '>' o '>>', esperando el nombre del archivo
  for (const ficha of fichas(linea)) {
    if (ficha.tipo === 'palabra') {
      if (redirigir) {
        actual.salida = { ruta: ficha.valor, agregar: redirigir === '>>' };
        redirigir = null;
      } else if (actual.salida) {
        throw new ErrorCaracol(`sobra «${ficha.valor}» después del archivo`);
      } else if (!paso) {
        paso = { nombre: ficha.valor, args: [] };
        actual.pasos.push(paso);
      } else {
        paso.args.push(ficha);
      }
      continue;
    }
    if (!paso || redirigir) throw new ErrorCaracol(`falta un comando antes de ${ficha.valor}`);
    if (ficha.valor === '|') {
      if (actual.salida) throw new ErrorCaracol('la tubería va antes de > o >>');
      paso = null;
    } else if (ficha.valor === '&&') {
      ordenes.push(actual);
      actual = { pasos: [], salida: null };
      paso = null;
    } else {
      redirigir = ficha.valor;
    }
  }
  if (redirigir) throw new ErrorCaracol(`falta el archivo después de ${redirigir}`);
  if (paso === null && (actual.pasos.length || ordenes.length)) throw new ErrorCaracol('falta un comando al final');
  if (actual.pasos.length) ordenes.push(actual);
  return ordenes;
}

/** La línea con colores: comandos, opciones, textos, números y signos */
function colorear(linea) {
  let html = '';
  let hasta = 0;
  let esComando = true;
  let esArchivo = false;
  try {
    for (const ficha of fichas(linea)) {
      html += escapar(linea.slice(hasta, ficha.desde));
      let clase = 'op';
      if (ficha.tipo === 'signo') {
        clase = 'pi';
        esArchivo = ficha.valor.startsWith('>');
        esComando = !esArchivo;
      } else if (esArchivo) {
        clase = 'pa';
        esArchivo = false;
      } else if (esComando) {
        clase = 'cm';
        esComando = false;
      } else if (ficha.citada) clase = 'st';
      else if (ficha.valor.startsWith('-')) clase = 'ar';
      else if (/^\d+$/.test(ficha.valor)) clase = 'nu';
      html += `<span class="${clase}">${escapar(linea.slice(ficha.desde, ficha.hasta))}</span>`;
      hasta = ficha.hasta;
    }
    return html + escapar(linea.slice(hasta));
  } catch {
    // unas comillas sin cerrar: lo que falta va como texto
    return `${html}<span class="st">${escapar(linea.slice(hasta))}</span>`;
  }
}
// FIN PASO 2


// PASO 3: Los comandos son generadores
/**
 * Cada comando es un generador asíncrono: recibe sus argumentos y lo que le llega por la
 * tubería (otro generador), y entrega sus líneas de a una con yield.
 */
const COMANDOS = {};

async function* nada() {}

/** Las líneas de un texto, de a una */
function* lineasDe(texto) {
  const lineas = texto.split('\n');
  if (lineas.at(-1) === '') lineas.pop();
  yield* lineas;
}

COMANDOS.echo = async function* (args) {
  yield args.join(' ');
};

COMANDOS.cat = async function* (args, llega) {
  if (!args.length) {
    yield* llega;
    return;
  }
  for (const ruta of args) yield* lineasDe(await leer(resolver(ruta)));
};

COMANDOS.pwd = async function* () {
  yield rutaTexto(estado.cwd);
};

COMANDOS.clear = async function* () {
  salida.replaceChildren();
};

/** Deja que la página respire cada tantas líneas, y se detiene con Ctrl+C */
async function* conPausas(flujo) {
  let n = 0;
  for await (const linea of flujo) {
    if (estado.cortar) {
      imprimir('^C', 'dim');
      return; // al salir del for await, los generadores de antes también se cierran
    }
    yield linea;
    if (++n % 200 === 0) {
      bajar();
      await new Promise((seguir) => setTimeout(seguir));
    }
  }
}

async function ejecutar(linea) {
  for (const orden of analizarLinea(linea)) {
    // Arma la tubería: cada comando recibe el generador del anterior
    let flujo = nada();
    for (const paso of orden.pasos) {
      const comando = COMANDOS[paso.nombre];
      if (!comando) throw new ErrorCaracol(`${paso.nombre}: no existe ese comando`);
      let args = paso.args.map((ficha) => ficha.valor);
      args = await expandir(paso.args); // PASO 5
      flujo = comando(args, flujo);
    }
    // Recién aquí empieza a correr: el for await le pide líneas al último, y él a los de antes
    if (orden.salida) {
      let texto = '';
      for await (const l of conPausas(flujo)) texto += `${textoDe(l)}\n`;
      await escribir(resolver(orden.salida.ruta), texto, orden.salida.agregar);
    } else {
      for await (const l of conPausas(flujo)) imprimir(l);
    }
  }
}

async function enviar(linea) {
  if (estado.ocupada) return;
  entrada.value = '';
  imprimir({ html: `${$('#prompt').innerHTML} ${colorear(linea)}` });
  estado.ocupada = true;
  estado.cortar = false;
  try {
    linea = expandirHistorial(linea); // PASO 7
    await guardarEnHistorial(linea); // PASO 7
    if (linea.trim()) await ejecutar(linea);
  } catch (error) {
    imprimir(`caracol: ${error.message}`, 'err');
    if (!(error instanceof ErrorCaracol)) console.error(error);
  }
  estado.ocupada = false;
  pintarPrompt();
  pintarEspacio(); // PASO 10
  bajar();
}
// FIN PASO 3


// PASO 4: Filtros para las tuberías
/**
 * Separa las opciones (-i, -c, -n 3) de lo demás. permitidas: las letras que acepta;
 * conNumero: las que llevan un número después. Las opciones van antes que lo demás.
 */
function opciones(args, permitidas, conNumero = '') {
  const op = {};
  const resto = [];
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (!resto.length && /^-[a-z]+$/i.test(arg)) {
      for (const letra of arg.slice(1)) {
        if (!permitidas.includes(letra)) throw new ErrorCaracol(`no conozco la opción -${letra}`);
        if (conNumero.includes(letra)) {
          op[letra] = Number(args[++i]);
          if (!Number.isInteger(op[letra])) throw new ErrorCaracol(`-${letra} necesita un número`);
        } else op[letra] = true;
      }
    } else resto.push(arg);
  }
  return { op, resto };
}

/** Lo que va a filtrar un comando: los archivos que le diste, o lo que le llega por la tubería */
async function* fuente(archivos, llega) {
  if (!archivos.length) {
    yield* llega;
    return;
  }
  for (const ruta of archivos) yield* lineasDe(await leer(resolver(ruta)));
}

/** Un texto para buscar: si no es una expresión regular válida, se busca tal cual */
function patronDe(texto, sinMayusculas) {
  try {
    return new RegExp(texto, sinMayusculas ? 'gi' : 'g');
  } catch {
    return new RegExp(texto.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), sinMayusculas ? 'gi' : 'g');
  }
}

/** La línea con lo encontrado resaltado */
function resaltar(linea, patron) {
  let html = '';
  let hasta = 0;
  for (const encontrado of linea.matchAll(patron)) {
    if (!encontrado[0]) continue;
    html += `${escapar(linea.slice(hasta, encontrado.index))}<span class="pa">${escapar(encontrado[0])}</span>`;
    hasta = encontrado.index + encontrado[0].length;
  }
  return { html: html + escapar(linea.slice(hasta)), texto: linea };
}

COMANDOS.grep = async function* (args, llega) {
  const { op, resto } = opciones(args, 'icvn');
  const [buscado, ...archivos] = resto;
  if (buscado === undefined) throw new ErrorCaracol('grep: falta qué buscar');
  const patron = patronDe(buscado, op.i);
  const entradas = archivos.length ? archivos.map((ruta) => [ruta, fuente([ruta])]) : [[null, llega]];
  for (const [ruta, lineas] of entradas) {
    const prefijo = archivos.length > 1 ? `${ruta}:` : '';
    let numero = 0;
    let cuenta = 0;
    for await (const linea of lineas) {
      const texto = textoDe(linea);
      numero++;
      patron.lastIndex = 0;
      if (patron.test(texto) === Boolean(op.v)) continue;
      cuenta++;
      if (op.c) continue;
      const delante = prefijo + (op.n ? `${numero}:` : '');
      const marcada = op.v ? { html: escapar(texto), texto } : resaltar(texto, patron);
      yield { html: `<span class="dim">${escapar(delante)}</span>${marcada.html}`, texto: delante + texto };
    }
    if (op.c) yield prefijo + cuenta;
  }
};

COMANDOS.wc = async function* (args, llega) {
  const { op, resto } = opciones(args, 'lwc');
  let lineas = 0;
  let palabras = 0;
  let letras = 0;
  for await (const linea of fuente(resto, llega)) {
    const texto = textoDe(linea);
    lineas++;
    palabras += texto.split(/\s+/).filter(Boolean).length;
    letras += [...texto].length + 1;
  }
  const todas = !op.l && !op.w && !op.c;
  const columnas = [];
  if (todas || op.l) columnas.push(lineas);
  if (todas || op.w) columnas.push(palabras);
  if (todas || op.c) columnas.push(letras);
  yield columnas.map((n) => String(n).padStart(todas ? 6 : 1)).join(' ') + (resto.length === 1 ? ` ${resto[0]}` : '');
};

COMANDOS.head = async function* (args, llega) {
  const { op, resto } = opciones(args, 'n', 'n');
  const cuantas = op.n ?? 10;
  if (cuantas <= 0) return;
  let n = 0;
  for await (const linea of fuente(resto, llega)) {
    yield linea;
    // Ya tiene sus líneas: sale del for await, y el generador de antes deja de producir
    if (++n >= cuantas) return;
  }
};

COMANDOS.tail = async function* (args, llega) {
  const { op, resto } = opciones(args, 'n', 'n');
  const cuantas = op.n ?? 10;
  const ultimas = [];
  for await (const linea of fuente(resto, llega)) {
    ultimas.push(linea);
    if (ultimas.length > cuantas) ultimas.shift();
  }
  yield* ultimas;
};

COMANDOS.sort = async function* (args, llega) {
  const { op, resto } = opciones(args, 'rn');
  const lineas = [];
  for await (const linea of fuente(resto, llega)) lineas.push(linea);
  const comparar = op.n
    ? (a, b) => (parseFloat(textoDe(a)) || 0) - (parseFloat(textoDe(b)) || 0)
    : (a, b) => orden.compare(textoDe(a), textoDe(b));
  lineas.sort(comparar);
  if (op.r) lineas.reverse();
  yield* lineas;
};

COMANDOS.uniq = async function* (args, llega) {
  const { op, resto } = opciones(args, 'c');
  let anterior = null;
  let veces = 0;
  const entregar = () => (op.c ? `${String(veces).padStart(7)} ${anterior}` : anterior);
  for await (const linea of fuente(resto, llega)) {
    const texto = textoDe(linea);
    if (texto === anterior) {
      veces++;
      continue;
    }
    if (anterior !== null) yield entregar();
    anterior = texto;
    veces = 1;
  }
  if (anterior !== null) yield entregar();
};

COMANDOS.seq = async function* (args) {
  const numeros = args.map(Number);
  if (!numeros.length || numeros.some((n) => !Number.isFinite(n))) throw new ErrorCaracol('seq: necesita números');
  const [desde, hasta] = numeros.length === 1 ? [1, numeros[0]] : numeros;
  // Solo calcula el número siguiente cuando alguien se lo pide
  for (let n = desde; n <= hasta; n++) yield String(n);
};
// FIN PASO 4


// PASO 5: Moverse por las carpetas
/** El nombre de algo, con color si es carpeta */
const nombreHtml = ({ nombre, tipo }) => (tipo === 'directory' ? `<span class="d">${escapar(nombre)}/</span>` : escapar(nombre));

COMANDOS.cd = async function* (args) {
  const partes = resolver(args[0] ?? '~');
  await carpeta(partes); // si no existe o no es carpeta, avisa
  if (!puede(partes, 'directory', 1)) throw new ErrorCaracol(`cd: ${rutaTexto(partes)}: permiso denegado`); // PASO 6
  estado.cwd = partes;
};

COMANDOS.ls = async function* (args) {
  const { op, resto } = opciones(args, 'la');
  const rutas = resto.length ? resto : ['.'];
  for (const ruta of rutas) {
    const partes = resolver(ruta);
    const manija = await buscar(partes);
    if (rutas.length > 1) yield { html: `<span class="d">${escapar(ruta)}:</span>`, texto: `${ruta}:` };
    const hijos = manija.kind === 'file' ? [{ nombre: ruta, tipo: 'file', manija, partes }] : await listar(partes, op.a);
    for (const hijo of hijos) {
      if (op.l) {
        yield await largo(hijo.partes ?? [...partes, hijo.nombre], hijo); // PASO 6
        continue; // PASO 6
      }
      yield { html: nombreHtml(hijo), texto: hijo.nombre };
    }
  }
};

COMANDOS.mkdir = async function* (args) {
  const { op, resto } = opciones(args, 'p');
  if (!resto.length) throw new ErrorCaracol('mkdir: falta el nombre');
  for (const ruta of resto) {
    const partes = resolver(ruta);
    if (!op.p && await existe(partes)) throw new ErrorCaracol(`mkdir: ${rutaTexto(partes)}: ya existe`);
    const padre = await carpeta(partes.slice(0, -1), op.p);
    await padre.getDirectoryHandle(partes.at(-1), { create: true }).catch((error) => {
      throw errorDe(error, partes, 'ya existe y es un archivo');
    });
  }
};

COMANDOS.touch = async function* (args) {
  if (!args.length) throw new ErrorCaracol('touch: falta el nombre');
  for (const ruta of args) await archivo(resolver(ruta), true);
};

COMANDOS.rm = async function* (args) {
  const { op, resto } = opciones(args, 'r');
  if (!resto.length) throw new ErrorCaracol('rm: falta qué borrar');
  for (const ruta of resto) {
    const partes = resolver(ruta);
    if (!partes.length) throw new ErrorCaracol('rm: ~ no se puede borrar');
    const manija = await buscar(partes);
    if (manija.kind === 'directory' && !op.r) throw new ErrorCaracol(`rm: ${rutaTexto(partes)} es una carpeta (usa rm -r)`);
    const padre = await carpeta(partes.slice(0, -1));
    await padre.removeEntry(partes.at(-1), { recursive: op.r });
    borrarPermisos(partes); // PASO 6
  }
};

/** El árbol de una carpeta: se llama a sí mismo para cada carpeta de adentro, con yield* */
async function* ramas(partes, sangria, cuenta) {
  const hijos = await listar(partes);
  for (const [i, hijo] of hijos.entries()) {
    const ultimo = i === hijos.length - 1;
    const rama = sangria + (ultimo ? '└── ' : '├── ');
    yield { html: `<span class="dim">${rama}</span>${nombreHtml(hijo)}`, texto: rama + hijo.nombre };
    if (hijo.tipo === 'directory') {
      cuenta.carpetas++;
      yield* ramas([...partes, hijo.nombre], sangria + (ultimo ? '    ' : '│   '), cuenta);
    } else cuenta.archivos++;
  }
}

COMANDOS.tree = async function* (args) {
  const partes = resolver(args[0] ?? '.');
  const cuenta = { carpetas: 0, archivos: 0 };
  yield { html: `<span class="d">${escapar(rutaTexto(partes))}</span>`, texto: rutaTexto(partes) };
  yield* ramas(partes, '', cuenta);
  yield { html: `<span class="dim">${cuenta.carpetas} ${cuenta.carpetas === 1 ? 'carpeta' : 'carpetas'}, ${cuenta.archivos} ${cuenta.archivos === 1 ? 'archivo' : 'archivos'}</span>`, texto: '' };
};

/** Cambia *.txt por los nombres que coinciden (salvo que vaya entre comillas) */
async function expandir(args) {
  const resultado = [];
  for (const { valor, citada } of args) {
    if (citada || !/[*?]/.test(valor)) {
      resultado.push(valor);
      continue;
    }
    const corte = valor.lastIndexOf('/') + 1;
    const delante = valor.slice(0, corte);
    const comodin = valor.slice(corte);
    const patron = new RegExp(`^${comodin.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.')}$`);
    let hijos = [];
    try {
      hijos = await listar(resolver(delante || '.'), comodin.startsWith('.'));
    } catch {}
    const nombres = hijos.filter((h) => patron.test(h.nombre)).map((h) => delante + h.nombre);
    // Si nada coincide, queda tal cual (y el comando dirá que no existe)
    resultado.push(...(nombres.length ? nombres : [valor]));
  }
  return resultado;
}
// FIN PASO 5


// PASO 6: Permisos, bit a bit
/**
 * Cada archivo tiene un modo de 9 bits: rwx de la dueña, del grupo y de los otros.
 * 0o640 = 110 100 000: la dueña lee y escribe, el grupo lee, los otros nada.
 */
const modos = new Map(); // 'viajes/notas.md' → 0o640
const QUIEN = { u: 6, g: 3, o: 0 }; // cuántos bits se corre cada grupo
const BIT = { r: 4, w: 2, x: 1 };

const modoDe = (partes, tipo) => modos.get(partes.join('/')) ?? (tipo === 'directory' ? 0o755 : 0o644);

/** ¿La dueña (Ana) tiene ese permiso? Sus bits son los tres de arriba */
const puede = (partes, tipo, bit) => ((modoDe(partes, tipo) >> QUIEN.u) & bit) !== 0;

/** 0o640 → 'rw-r-----' */
function rwx(modo) {
  let texto = '';
  for (let bit = 8; bit >= 0; bit--) texto += modo & (1 << bit) ? 'rwx'[(8 - bit) % 3] : '-';
  return texto;
}

/** El modo nuevo: con un octal (640) o con letras (u+x, g-w, a=r) */
function nuevoModo(modo, texto) {
  if (/^[0-7]{3}$/.test(texto)) return parseInt(texto, 8);
  const partes = texto.match(/^([ugoa]*)([+=-])([rwx]*)$/);
  if (!partes) throw new ErrorCaracol(`chmod: no entiendo el modo «${texto}»`);
  const [, quienes, signo, letras] = partes;
  let bits = 0;
  for (const letra of letras) bits |= BIT[letra];
  let mascara = 0;
  let grupos = 0;
  for (const q of (quienes || 'a').replace('a', 'ugo')) {
    mascara |= bits << QUIEN[q];
    grupos |= 0b111 << QUIEN[q];
  }
  if (signo === '+') return modo | mascara;
  if (signo === '-') return modo & ~mascara;
  return (modo & ~grupos) | mascara;
}

async function leerPermisos() {
  modos.clear();
  let guardados = PERMISOS_SEMILLA;
  try {
    guardados = JSON.parse(await (await (await archivo(['.permisos'])).getFile()).text());
  } catch {}
  for (const [ruta, modo] of Object.entries(guardados)) modos.set(ruta, modo);
}

async function guardarPermisos() {
  await escribir(['.permisos'], JSON.stringify(Object.fromEntries(modos)));
}

function borrarPermisos(partes) {
  const clave = partes.join('/');
  for (const ruta of modos.keys()) if (ruta === clave || ruta.startsWith(`${clave}/`)) modos.delete(ruta);
  guardarPermisos();
}

COMANDOS.chmod = async function* (args) {
  const [texto, ...rutas] = args;
  if (!texto || !rutas.length) throw new ErrorCaracol('chmod: falta el modo o el archivo (chmod 640 notas.md)');
  for (const ruta of rutas) {
    const partes = resolver(ruta);
    const { kind } = await buscar(partes);
    modos.set(partes.join('/'), nuevoModo(modoDe(partes, kind), texto));
  }
  await guardarPermisos();
};

/** Una línea de ls -l: permisos, tamaño, fecha y nombre */
async function largo(partes, { nombre, tipo, manija }) {
  const modo = modoDe(partes, tipo);
  let cuanto = '';
  let cuando = '';
  if (tipo === 'file') {
    const dato = await manija.getFile();
    cuanto = tamano(dato.size);
    cuando = fecha(dato.lastModified);
  } else {
    const n = (await listar(partes)).length;
    cuanto = `${n} ${n === 1 ? 'cosa' : 'cosas'}`;
  }
  const letras = (tipo === 'directory' ? 'd' : '-') + rwx(modo);
  const pintadas = [...letras].map((l) => `<span class="pm-${l === '-' ? 'n' : l === 'd' ? 'd' : l}">${l}</span>`).join('');
  const resto = `  ${cuanto.padStart(9)}  ${cuando.padEnd(12)}  `;
  return { html: pintadas + escapar(resto) + nombreHtml({ nombre, tipo }), texto: letras + resto + nombre };
}
// FIN PASO 6


// PASO 7: El historial
async function leerHistorial() {
  try {
    estado.historial = [...lineasDe(await leer(['.historial']))];
  } catch {
    estado.historial = [];
  }
  estado.enHistorial = estado.historial.length;
}

async function guardarEnHistorial(linea) {
  estado.enHistorial = estado.historial.length;
  if (!linea.trim() || linea === estado.historial.at(-1)) return;
  estado.historial.push(linea);
  estado.enHistorial = estado.historial.length;
  try {
    await escribir(['.historial'], `${linea}\n`, true);
  } catch {}
}

/** !! repite el último comando y !n el número n */
function expandirHistorial(linea) {
  if (!linea.includes('!')) return linea;
  const nueva = linea.replace(/!(!|\d+)/g, (todo, cual) => {
    const repetido = cual === '!' ? estado.historial.at(-1) : estado.historial[Number(cual) - 1];
    if (repetido === undefined) throw new ErrorCaracol(`${todo}: no hay ese comando en el historial`);
    return repetido;
  });
  if (nueva !== linea) imprimir({ html: colorear(nueva) });
  return nueva;
}

/** ↑ y ↓: recorren el historial; abajo del todo vuelve lo que estabas escribiendo */
function moverHistorial(paso, evento) {
  evento.preventDefault();
  const { historial } = estado;
  if (estado.enHistorial === historial.length) estado.borrador = entrada.value;
  estado.enHistorial = Math.min(historial.length, Math.max(0, estado.enHistorial + paso));
  entrada.value = historial[estado.enHistorial] ?? estado.borrador;
  entrada.setSelectionRange(entrada.value.length, entrada.value.length);
}

COMANDOS.history = async function* (args) {
  const cuantos = Number(args[0]) || estado.historial.length;
  const desde = Math.max(0, estado.historial.length - cuantos);
  for (let i = desde; i < estado.historial.length; i++) {
    const linea = estado.historial[i];
    yield { html: `<span class="dim">${String(i + 1).padStart(5)}</span>  ${colorear(linea)}`, texto: `${String(i + 1).padStart(5)}  ${linea}` };
  }
};
// FIN PASO 7


// PASO 8: Completar con Tab
/** Lo que tienen en común al principio: 'causa', 'ceviche' → 'c' */
function prefijoComun(textos) {
  let comun = textos[0];
  for (const texto of textos) while (!texto.startsWith(comun)) comun = comun.slice(0, -1);
  return comun;
}

/**
 * Completa la última palabra de la línea: si es la primera de un comando, con los nombres
 * de los comandos; si no, con lo que hay en la carpeta. Devuelve la línea y las opciones.
 */
async function completar(linea) {
  const corte = linea.search(/\S*$/);
  const antes = linea.slice(0, corte);
  const palabra = linea.slice(corte);
  const esComando = /(^|\||&&)\s*$/.test(antes);
  let candidatos;
  if (esComando) {
    candidatos = Object.keys(COMANDOS).filter((c) => c.startsWith(palabra)).map((c) => ({ texto: c, fin: ' ', ver: c }));
  } else {
    const barra = palabra.lastIndexOf('/') + 1;
    const delante = palabra.slice(0, barra);
    const empieza = palabra.slice(barra);
    let hijos = [];
    try {
      hijos = await listar(resolver(delante || '.'), empieza.startsWith('.'));
    } catch {}
    candidatos = hijos.filter((h) => h.nombre.startsWith(empieza)).map((h) => ({
      texto: delante + h.nombre,
      fin: h.tipo === 'directory' ? '/' : ' ',
      ver: h.tipo === 'directory' ? `${h.nombre}/` : h.nombre,
    }));
  }
  if (!candidatos.length) return { linea, opciones: [] };
  if (candidatos.length === 1) return { linea: antes + candidatos[0].texto + candidatos[0].fin, opciones: [] };
  return { linea: antes + prefijoComun(candidatos.map((c) => c.texto)), opciones: candidatos.map((c) => c.ver) };
}

async function tabular(evento) {
  evento.preventDefault();
  estado.tabs++;
  const antes = entrada.value;
  const { linea, opciones } = await completar(antes);
  if (entrada.value !== antes) return; // seguiste escribiendo mientras buscaba
  entrada.value = linea;
  // Si no pudo completar más, el segundo Tab muestra las opciones
  if (linea === antes && opciones.length && estado.tabs >= 2) {
    imprimir({ html: `${$('#prompt').innerHTML} ${colorear(linea)}` });
    imprimir({ html: `<span class="opciones">${opciones.map((o) => `<span>${escapar(o)}</span>`).join('')}</span>` });
    bajar();
  }
}
// FIN PASO 8


// PASO 9: El manual al costado
const hoja = $('#hoja');
const familiaDe = (id) => FAMILIAS.find((f) => f.id === id);
const ALIAS = { '|': 'tuberias', tuberia: 'tuberias', tubería: 'tuberias', tuberías: 'tuberias', '>': 'redirigir', '>>': 'redirigir', '&&': 'encadenar' };

/** Un ejemplo con colores, que al tocarlo se copia a la línea */
const ejemploHtml = (texto) => `<button type="button" data-ejemplo="${escapar(texto)}">${colorear(texto)}</button>`;

/** Pone una hoja nueva sobre el cartón de esa familia, con la bisagra de dos cuadros */
function ponerHoja(html, familia) {
  estado.familia = familia?.id ?? null;
  $('#tablero').style.setProperty('--carton', familia?.color ?? '#2f3437');
  hoja.innerHTML = `<span class="agujeros" aria-hidden="true"><i></i><i></i></span>${html}`;
  hoja.scrollTop = 0;
  hoja.classList.remove('bisagra');
  void hoja.offsetWidth; // para que la animación vuelva a empezar
  hoja.classList.add('bisagra');
  for (const boton of document.querySelectorAll('#canto button')) {
    boton.setAttribute('aria-current', String(boton.dataset.familia === estado.familia));
  }
}

function abrirPagina(nombre) {
  const pagina = MANUAL[nombre];
  const familia = familiaDe(pagina.familia);
  let html = `<p class="seccion">${familia.nombre} · ${escapar(nombre)}</p><h2>${escapar(nombre)}</h2><p class="resumen">${pagina.resumen}</p>`;
  html += `<h3>Uso</h3><pre class="uso">${escapar(pagina.uso)}</pre>`;
  if (pagina.opciones) html += `<h3>Opciones</h3><dl>${pagina.opciones.map(([o, t]) => `<dt>${escapar(o)}</dt><dd>${t}</dd>`).join('')}</dl>`;
  if (pagina.texto) html += `<p>${pagina.texto}</p>`;
  if (pagina.ejemplos) html += `<h3>Ejemplos</h3><div class="uso">${pagina.ejemplos.map(ejemploHtml).join('')}</div>`;
  if (pagina.ver) html += `<h3>Ver también</h3><p class="ver">${pagina.ver.map((v) => `<button type="button" data-pagina="${v}">${v}</button>`).join('')}</p>`;
  ponerHoja(html, familia);
}

function abrirFamilia(id) {
  const familia = familiaDe(id);
  const nombres = Object.keys(MANUAL).filter((n) => MANUAL[n].familia === id);
  const filas = nombres.map((n) => `<button type="button" data-pagina="${n}">${n}</button><span>${MANUAL[n].resumen}</span>`).join('');
  ponerHoja(`<p class="seccion">Manual · ${nombres.length} páginas</p><h2>${familia.nombre}</h2><div class="indice">${filas}</div>`, familia);
}

function abrirPortada() {
  const ejemplos = `<div class="uso">${PORTADA.ejemplos.map(ejemploHtml).join('')}</div>`;
  ponerHoja(`<p class="seccion">Manual</p><h2>${PORTADA.titulo}</h2><p class="resumen">${PORTADA.resumen}</p><p>${PORTADA.texto}</p><h3>Para probar</h3>${ejemplos}`, null);
}

COMANDOS.man = async function* (args) {
  if (!args[0]) throw new ErrorCaracol('man: ¿de qué comando? (man grep)');
  const nombre = ALIAS[args[0]] ?? args[0];
  if (!MANUAL[nombre]) throw new ErrorCaracol(`man: no hay manual de ${args[0]}`);
  abrirPagina(nombre);
  yield { html: `<span class="dim">→ el manual de ${escapar(nombre)}, al costado</span>`, texto: '' };
};

COMANDOS.help = async function* () {
  for (const familia of FAMILIAS) {
    const nombres = Object.keys(MANUAL).filter((n) => MANUAL[n].familia === familia.id && COMANDOS[n]);
    if (!nombres.length) continue;
    yield { html: `<span class="pa">${familia.nombre.padEnd(10)}</span> ${nombres.map((n) => `<span class="cm">${n}</span>`).join(' ')}`, texto: `${familia.nombre}: ${nombres.join(' ')}` };
  }
  yield { html: '<span class="dim">man comando abre su manual al costado.</span>', texto: '' };
};

function conectarManual() {
  abrirPortada();
  $('#canto').addEventListener('click', (evento) => {
    const boton = evento.target.closest('button');
    if (!boton) return;
    if (estado.familia === boton.dataset.familia) abrirPortada();
    else abrirFamilia(boton.dataset.familia);
  });
  hoja.addEventListener('click', (evento) => {
    const ejemplo = evento.target.closest('[data-ejemplo]');
    const pagina = evento.target.closest('[data-pagina]');
    if (ejemplo) {
      entrada.value = ejemplo.dataset.ejemplo;
      entrada.focus();
    }
    if (pagina) {
      abrirPagina(pagina.dataset.pagina);
      hoja.focus();
    }
  });
  // Mientras escribes, la pestaña de la familia del comando se asoma
  entrada.addEventListener('input', () => {
    const comando = entrada.value.split(/\||&&/).at(-1).trim().split(/\s+/)[0];
    const familia = MANUAL[comando]?.familia;
    for (const boton of document.querySelectorAll('#canto button')) boton.classList.toggle('asoma', boton.dataset.familia === familia);
  });
}
// FIN PASO 9


// PASO 10: Fotos y espacio
COMANDOS.ver = async function* (args) {
  if (!args.length) throw new ErrorCaracol('ver: ¿qué foto? (ver cusco.jpg)');
  for (const ruta of args) {
    const partes = resolver(ruta);
    if (!/\.(jpe?g|png|gif|webp|avif|svg)$/i.test(ruta)) throw new ErrorCaracol(`ver: ${rutaTexto(partes)} no es una foto`);
    const foto = await leerArchivo(partes);
    // El archivo vive en el disco del navegador: createObjectURL le da una dirección para el <img>
    const url = URL.createObjectURL(foto);
    const figura = document.createElement('figure');
    figura.className = 'foto';
    const img = document.createElement('img');
    img.alt = partes.at(-1);
    img.src = url;
    const pie = document.createElement('figcaption');
    pie.textContent = `${partes.at(-1)} · ${tamano(foto.size)}`;
    img.addEventListener('load', () => {
      pie.textContent = `${partes.at(-1)} · ${img.naturalWidth} × ${img.naturalHeight} · ${tamano(foto.size)}`;
      URL.revokeObjectURL(url); // ya está dibujada: la dirección no hace falta más
      bajar();
    });
    figura.append(img, pie);
    yield { nodo: figura, texto: partes.at(-1) };
  }
};

/** Cuánto pesa cada carpeta. Devuelve el total: con yield* se recibe lo que devuelve la de adentro */
async function* pesos(partes) {
  let total = 0;
  for (const hijo of await listar(partes, true)) {
    if (hijo.tipo === 'directory') total += yield* pesos([...partes, hijo.nombre]);
    else total += (await hijo.manija.getFile()).size;
  }
  yield { html: `<span class="nu">${tamano(total).padStart(9)}</span>  <span class="d">${escapar(rutaTexto(partes))}</span>`, texto: `${tamano(total)}\t${rutaTexto(partes)}` };
  return total;
}

COMANDOS.du = async function* (args) {
  yield* pesos(resolver(args[0] ?? '.'));
};

COMANDOS.df = async function* () {
  const { usage = 0, quota = 0 } = await navigator.storage.estimate();
  const persistente = await navigator.storage.persisted?.();
  yield { html: '<span class="dim">disco      tamaño     usado     libre   uso</span>', texto: 'disco tamaño usado libre uso' };
  const porcentaje = quota ? ((usage / quota) * 100).toLocaleString('es', { maximumFractionDigits: 2 }) : '0';
  const fila = `opfs   ${tamano(quota).padStart(9)} ${tamano(usage).padStart(9)} ${tamano(quota - usage).padStart(9)}   ${porcentaje} %`;
  yield fila;
  yield { html: `<span class="dim">${persistente ? 'Persistente: el navegador no lo borra solo.' : 'El navegador podría borrarlo si le falta lugar.'}</span>`, texto: '' };
};

/** Arriba a la derecha: cuánto ocupa todo */
async function pintarEspacio() {
  const { usage = 0 } = await navigator.storage.estimate();
  $('#espacio').textContent = `${tamano(usage)} en este navegador`;
}

/** Arrastra archivos a la terminal: se guardan en la carpeta actual */
function conectarSoltar() {
  const terminal = $('.terminal');
  terminal.addEventListener('dragover', (evento) => {
    evento.preventDefault();
    terminal.classList.add('soltar');
  });
  terminal.addEventListener('dragleave', () => terminal.classList.remove('soltar'));
  terminal.addEventListener('drop', async (evento) => {
    evento.preventDefault();
    terminal.classList.remove('soltar');
    for (const dato of evento.dataTransfer.files) {
      const partes = [...estado.cwd, dato.name];
      try {
        await escribir(partes, dato);
        imprimir({ html: `<span class="ok">✓</span> guardé <span class="op">${escapar(dato.name)}</span> <span class="dim">(${tamano(dato.size)}) en ${escapar(rutaTexto(estado.cwd))}</span>` });
      } catch (error) {
        imprimir(`caracol: ${error.message}`, 'err');
      }
    }
    pintarEspacio();
    bajar();
  });
}
// FIN PASO 10


// ARRANQUE (desde el PASO 1): abrir el disco y dejar la terminal lista
const listo = arrancar();
