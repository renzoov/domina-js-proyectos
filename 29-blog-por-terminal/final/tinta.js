#!/usr/bin/env node
// Tinta: convierte una carpeta de posts en Markdown en un sitio web estático, sin librerías.
//   node tinta.js build posts --salida sitio
// Cada post se convierte en un hilo aparte (worker_threads), así varios avanzan a la vez. Además del
// sitio, deja el plano (plano.html): qué archivo salió de cuál y cuánto tardó.
// Las plantillas (plantillas/) y lo que se copia tal cual (estaticos/) son parte de tinta, y la
// conversión de Markdown está en markdown.js. Necesita Node 22.13 o más nuevo.

import { parseArgs, styleText } from 'node:util';
import { createReadStream, existsSync, readFileSync, realpathSync, watch } from 'node:fs';
import { cp, mkdir, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { createInterface } from 'node:readline';
import { Worker, isMainThread, parentPort } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import { basename, extname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as markdown from './markdown.js';

// La carpeta de tinta (con sus plantillas), que no es la misma que la carpeta donde lo corres
const RAIZ = fileURLToPath(new URL('.', import.meta.url));
const VERSION = JSON.parse(readFileSync(join(RAIZ, 'package.json'), 'utf8')).version;
// ¿Lo corrieron (node tinta.js, o el comando tinta) o lo importaron (las pruebas, o un hilo)?
const esPrincipal = isMainThread && Boolean(process.argv[1]) && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url);

// PASO 1: el comando y sus opciones
// parseArgs lee lo que escribiste después de «tinta». Un error de uso explica qué pasó y sale con el
// código 2 (el 1 queda para cuando algo falla adentro). Los colores solo salen en una terminal de
// verdad: styleText revisa si la salida es una terminal y respeta NO_COLOR.
class ErrorDeUso extends Error {}

/** Un texto con estilo ('green', 'cyan', 'gray', 'bold'…), si la salida acepta colores */
const pintar = (estilo, texto, salida = process.stdout) => styleText(estilo, texto, { stream: salida });

/** Un mensaje de error, en rojo y por stderr, y el código con el que va a salir el comando */
function fallar(mensaje, codigo) {
  console.error(pintar('red', mensaje, process.stderr));
  process.exitCode = codigo;
}

const AYUDA = `tinta ${VERSION} · convierte una carpeta de posts en Markdown en un sitio web

Uso:
  tinta build [carpeta]     arma el sitio (si no dices la carpeta, es «posts»)
  tinta lista [carpeta]     los posts, del más nuevo al más viejo
  tinta servir [carpeta]    arma el sitio y lo muestra en http://localhost:4000

Opciones:
  -s, --salida <carpeta>    dónde queda el sitio (sitio)
  -f, --fotos <carpeta>     de dónde salen las fotos (fotos)
      --hilos <n>           cuántos posts se convierten a la vez (3)
      --url <dirección>     dónde se va a publicar, para el feed (http://localhost:4000/)
      --limpio              convierte todo de nuevo, sin mirar la caché
  -p, --puerto <n>          el puerto de «servir» (4000)
  -w, --vigilar             con «servir»: al guardar un post, arma y recarga la página
  -h, --ayuda               esta ayuda
  -v, --version             la versión de tinta`;

export function leerArgumentos(args) {
  let leido;
  try {
    leido = parseArgs({
      args,
      allowPositionals: true,
      options: {
        salida: { type: 'string', short: 's', default: 'sitio' },
        fotos: { type: 'string', short: 'f', default: 'fotos' },
        hilos: { type: 'string', default: String(Math.min(3, availableParallelism())) },
        url: { type: 'string', default: 'http://localhost:4000/' },
        limpio: { type: 'boolean', default: false },
        puerto: { type: 'string', short: 'p', default: '4000' },
        vigilar: { type: 'boolean', short: 'w', default: false },
        ayuda: { type: 'boolean', short: 'h', default: false },
        version: { type: 'boolean', short: 'v', default: false },
      },
    });
  } catch (error) {
    // Los mensajes de parseArgs están en inglés: se dice lo mismo, en castellano
    const opcion = error.message.match(/'([^']+)'/)?.[1] ?? '';
    if (error.code === 'ERR_PARSE_ARGS_UNKNOWN_OPTION') throw new ErrorDeUso(`No conozco la opción ${opcion}. Mira las que hay con tinta --ayuda`);
    if (error.code === 'ERR_PARSE_ARGS_INVALID_OPTION_VALUE') throw new ErrorDeUso(`A la opción ${opcion.split(' ')[0]} le falta su valor`);
    throw new ErrorDeUso(error.message);
  }
  const { values, positionals } = leido;
  const [comando, carpeta = 'posts', ...sobra] = positionals;
  if (sobra.length) throw new ErrorDeUso(`No sé qué hacer con «${sobra[0]}»: tinta lee una sola carpeta`);
  const hilos = Number(values.hilos);
  if (!Number.isInteger(hilos) || hilos < 1 || hilos > 16) throw new ErrorDeUso(`--hilos va de 1 a 16, y llegó «${values.hilos}»`);
  const puerto = Number(values.puerto);
  if (!Number.isInteger(puerto) || puerto < 1 || puerto > 65535) throw new ErrorDeUso(`--puerto es un número de 1 a 65535, y llegó «${values.puerto}»`);
  let url;
  try {
    url = new URL(values.url.endsWith('/') ? values.url : values.url + '/').href;
  } catch {
    throw new ErrorDeUso(`--url tiene que ser una dirección completa, como https://mochila.pe/`);
  }
  return {
    comando: values.version ? 'version' : values.ayuda || !comando ? 'ayuda' : comando,
    carpeta,
    salida: values.salida,
    fotos: values.fotos,
    hilos,
    url,
    limpio: values.limpio,
    puerto,
    vigilar: values.vigilar,
  };
}

async function main(args) {
  const opciones = leerArgumentos(args);
  switch (opciones.comando) {
    case 'ayuda':
      return console.log(AYUDA);
    case 'version':
      return console.log(VERSION);
    case 'lista': return listar(opciones); // PASO 2
    case 'build': return construir(opciones); // PASO 6
    case 'servir': return servir(opciones); // PASO 11
    default:
      throw new ErrorDeUso(`No conozco el comando «${opciones.comando}». Mira los que hay con tinta --ayuda`);
  }
}
// FIN PASO 1

// PASO 2: leer los encabezados de los posts
// Cada post empieza con un encabezado entre dos líneas «---»: título, fecha, foto y resumen. Para
// listar los posts no hace falta leerlos enteros: un stream los lee línea por línea, y se cierra
// apenas termina el encabezado. Un error dice el archivo y la línea, como un compilador.
class ErrorDePost extends Error {
  constructor(ruta, linea, mensaje) {
    super(`${relative(process.cwd(), ruta)}:${linea}: ${mensaje}`);
  }
}

const FECHA = /^\d{4}-\d{2}-\d{2}$/;
const NOMBRE = /^[a-z0-9]+(?:-[a-z0-9]+)*\.md$/;

/** { datos, donde, lineas }: los pares clave: valor, en qué línea está cada uno y dónde empieza el cuerpo */
export async function leerEncabezado(ruta) {
  const archivo = createReadStream(ruta, { encoding: 'utf8' });
  const lineas = createInterface({ input: archivo, crlfDelay: Infinity });
  const datos = {};
  const donde = {};
  let n = 0;
  try {
    for await (const linea of lineas) {
      n++;
      if (n === 1) {
        if (linea.trim() !== '---') throw new ErrorDePost(ruta, 1, 'un post empieza con una línea ---, y después el encabezado');
        continue;
      }
      if (linea.trim() === '---') return { datos, donde, lineas: n };
      if (!linea.trim()) continue;
      const par = linea.match(/^([a-z]+):\s*(.*)$/);
      if (!par) throw new ErrorDePost(ruta, n, `no entiendo «${linea.trim()}»: cada línea del encabezado es «clave: valor»`);
      datos[par[1]] = par[2].trim();
      donde[par[1]] = n;
    }
  } finally {
    lineas.close();
    archivo.destroy(); // el resto no se lee: el cuerpo lo lee el hilo que lo convierte
  }
  throw new ErrorDePost(ruta, Math.max(n, 1), 'falta el --- que cierra el encabezado');
}

/** Todos los posts de la carpeta, del más nuevo al más viejo */
export async function leerPosts(carpeta) {
  let nombres;
  try {
    nombres = (await readdir(carpeta)).filter((nombre) => extname(nombre) === '.md');
  } catch (error) {
    if (error.code === 'ENOENT') throw new ErrorDeUso(`No existe la carpeta ${carpeta}`);
    throw error;
  }
  if (!nombres.length) throw new ErrorDeUso(`En ${carpeta} no hay ningún archivo .md`);
  const posts = await Promise.all(nombres.map(async (archivo) => {
    const ruta = join(carpeta, archivo);
    if (!NOMBRE.test(archivo)) throw new ErrorDePost(ruta, 1, 'el nombre del archivo va a ser la dirección de la página: solo minúsculas, cifras y guiones');
    const { datos, donde, lineas } = await leerEncabezado(ruta);
    for (const clave of ['titulo', 'fecha', 'foto', 'resumen']) {
      if (!datos[clave]) throw new ErrorDePost(ruta, 1, `falta «${clave}» en el encabezado`);
    }
    if (!FECHA.test(datos.fecha) || Number.isNaN(Date.parse(datos.fecha))) throw new ErrorDePost(ruta, donde.fecha, `la fecha va como 2026-11-28, y dice «${datos.fecha}»`);
    return {
      archivo,
      ruta,
      slug: basename(archivo, '.md'),
      titulo: datos.titulo,
      fecha: datos.fecha,
      foto: datos.foto,
      alt: datos.alt ?? '',
      resumen: datos.resumen,
      etiquetas: (datos.etiquetas ?? '').split(',').map((e) => e.trim()).filter(Boolean),
      donde,
      cuerpoDesde: lineas, // el cuerpo empieza después de esta línea
    };
  }));
  return posts.toSorted((a, b) => b.fecha.localeCompare(a.fecha) || a.slug.localeCompare(b.slug));
}

async function listar(opciones) {
  const posts = await leerPosts(opciones.carpeta);
  const ancho = Math.max(...posts.map((p) => p.titulo.length));
  for (const post of posts) {
    console.log(`${pintar('cyan', post.fecha)}  ${post.titulo.padEnd(ancho)}  ${pintar('gray', post.etiquetas.join(', '))}`);
  }
  console.log(pintar('gray', `${posts.length} posts en ${opciones.carpeta}/`));
}
// FIN PASO 2

// PASO 5: las plantillas
// Las páginas salen de las plantillas de plantillas/, con huecos: {{titulo}} se cambia por el título
// escapado, y {{{cuerpo}}} (con tres llaves) por HTML que ya viene armado. Un hueco que no tiene
// dato es un error: mejor enterarse ahora que publicar una página con «undefined».
const plantillas = new Map();

/** El texto de una plantilla, leído una sola vez */
function plantilla(nombre) {
  if (!plantillas.has(nombre)) plantillas.set(nombre, readFile(join(RAIZ, 'plantillas', `${nombre}.html`), 'utf8'));
  return plantillas.get(nombre);
}

export function rellenar(texto, datos) {
  return texto.replace(/\{\{\{\s*(\w+)\s*\}\}\}|\{\{\s*(\w+)\s*\}\}/g, (_, crudo, escapado) => {
    const clave = crudo ?? escapado;
    if (!Object.hasOwn(datos, clave)) throw new Error(`La plantilla usa {{${clave}}}, y no le pasaron ese dato`);
    return crudo ? String(datos[clave]) : markdown.escapar(datos[clave]);
  });
}

// Las fechas del encabezado son días, sin hora: se leen y se muestran en UTC, para que no cambien de día
const fechaLarga = new Intl.DateTimeFormat('es', { dateStyle: 'long', timeZone: 'UTC' });
const fechaDe = (iso) => fechaLarga.format(new Date(`${iso}T00:00:00Z`));
const dosCifras = (n) => String(n).padStart(2, '0');

/** Lo que todas las plantillas saben de un post. La lámina 01 es el más viejo */
function camposDe(post, posts) {
  return {
    slug: post.slug,
    titulo: post.titulo,
    resumen: post.resumen,
    foto: post.foto,
    alt: post.alt,
    fecha: fechaDe(post.fecha),
    fechaIso: post.fecha,
    numero: dosCifras(posts.length - posts.indexOf(post)),
    total: dosCifras(posts.length),
    version: VERSION,
  };
}

export async function paginaDePost(post, { html, palabras }, posts) {
  const i = posts.indexOf(post);
  const vecino = (otro, clase, rotulo) => (otro ? `<a class="${clase}" href="${otro.slug}.html"><small>${rotulo}</small>${markdown.escapar(otro.titulo)}</a>` : '');
  return rellenar(await plantilla('post'), {
    ...camposDe(post, posts),
    minutos: Math.max(1, Math.round(palabras / 200)),
    cuerpo: html,
    etiquetas: post.etiquetas.map((e) => `<li>${markdown.escapar(e)}</li>`).join(''),
    vecinos: vecino(posts[i + 1], 'anterior', 'LÁMINA ANTERIOR') + vecino(posts[i - 1], 'siguiente', 'LÁMINA SIGUIENTE'),
  });
}

export async function portada(posts) {
  const tarjeta = await plantilla('tarjeta');
  return rellenar(await plantilla('portada'), {
    total: posts.length,
    fecha: fechaDe(posts[0].fecha),
    fechaIso: posts[0].fecha,
    version: VERSION,
    tarjetas: posts.map((post) => rellenar(tarjeta, { ...camposDe(post, posts), etiquetas: post.etiquetas.join(' · ') })).join(''),
  });
}
// FIN PASO 5

// PASO 6: convertir en varios hilos (worker_threads)
// Un Worker corre este mismo archivo en otro hilo, con su propia memoria: ahí isMainThread es false y
// el archivo solo espera trabajo. El hilo principal reparte los posts de a uno: el hilo que termina
// recibe el siguiente. Se hablan con mensajes (postMessage), que viajan copiados.
if (!isMainThread) {
  parentPort.on('message', async ({ ruta, desde }) => {
    const texto = await readFile(ruta, 'utf8');
    const cuerpo = texto.split(/\r?\n/).slice(desde).join('\n');
    parentPort.postMessage({ html: markdown.convertir(cuerpo), palabras: cuerpo.split(/\s+/).filter(Boolean).length });
  });
}

/** Map slug → { html, palabras, hilo, ms }. alTerminar(post, hecho) avisa de cada uno, apenas está */
export function convertirEnHilos(posts, cuantos, alTerminar = () => {}) {
  if (!posts.length) return Promise.resolve(new Map());
  return new Promise((listo, fallo) => {
    const fila = [...posts];
    const hechos = new Map();
    const hilos = [];
    const terminar = (error) => {
      for (const hilo of hilos) hilo.terminate();
      if (error) fallo(error);
      else listo(hechos);
    };
    const darTrabajo = (hilo, numero) => {
      const post = fila.shift();
      if (!post) return;
      const enviado = performance.now();
      hilo.once('message', (hecho) => {
        const resultado = { ...hecho, hilo: numero, ms: Math.round(performance.now() - enviado) };
        hechos.set(post.slug, resultado);
        alTerminar(post, resultado);
        if (hechos.size === posts.length) terminar();
        else darTrabajo(hilo, numero);
      });
      hilo.postMessage({ ruta: post.ruta, desde: post.cuerpoDesde });
    };
    for (let numero = 1; numero <= Math.min(cuantos, posts.length); numero++) {
      const hilo = new Worker(new URL(import.meta.url));
      hilo.on('error', terminar);
      hilos.push(hilo);
      darTrabajo(hilo, numero);
    }
  });
}

/** Una línea de la terminal, hecha de trozos: textos o [estilo, texto]. Se guarda también para el plano */
function anotar(registro, ...trozos) {
  registro.push(trozos);
  console.log(trozos.map((t) => (typeof t === 'string' ? t : pintar(t[0], t[1]))).join(''));
}

async function construir(opciones) {
  const inicio = performance.now();
  const registro = [];
  const posts = await leerPosts(opciones.carpeta);
  anotar(registro, ['gray', '▸ leyendo '], `${posts.length} posts de ${opciones.carpeta}/ con `, ['yellow', 'fs.createReadStream']);
  let aConvertir = posts;
  aConvertir = await sinLosQueNoCambiaron(posts, opciones, registro); // PASO 10
  const cuantos = Math.min(opciones.hilos, aConvertir.length);
  if (aConvertir.length) anotar(registro, ['gray', '▸ repartiendo '], 'entre ', ['cyan', String(cuantos)], ` ${cuantos === 1 ? 'hilo' : 'hilos'} de `, ['yellow', 'worker_threads']);
  const ancho = Math.max(...posts.map((p) => p.archivo.length));
  const hechos = await convertirEnHilos(aConvertir, opciones.hilos, (post, hecho) => {
    anotar(registro, '  ', ['green', '✓'], ' ', ['red', `hilo ${hecho.hilo}`], `  ${post.archivo.padEnd(ancho)}  `, ['cyan', `${String(hecho.ms).padStart(3)} ms`]);
  });
  const bytes = await escribirSitio(posts, hechos, opciones); // PASO 7
  anotar(registro, '  ', ['green', '✓'], ` index.html y ${hechos.size} de ${posts.length} páginas · ${opciones.salida}/ pesa `, ['cyan', peso(bytes)]); // PASO 7
  await escribirFeed(posts, opciones); // PASO 8
  anotar(registro, '  ', ['green', '✓'], ` feed.xml para ${opciones.url}`); // PASO 8
  await escribirPlano(posts, hechos, opciones, registro, { bytes, ms: Math.round(performance.now() - inicio) }); // PASO 9
  await guardarHuellas(opciones); // PASO 10
  const ms = Math.round(performance.now() - inicio);
  anotar(registro, ['green', 'listo'], ` · ${hechos.size} ${hechos.size === 1 ? 'post convertido' : 'posts convertidos'} en `, ['cyan', `${ms} ms`]);
  return { posts, hechos, ms };
}
// FIN PASO 6

// PASO 7: escribir el sitio
// Cada post es una página .html con el nombre de su archivo, y la portada es index.html. Se copian
// los estilos, las fuentes y las fotos que se usan, y se borra lo que sobra de antes (la página de
// un post que ya no está). Por eso la salida nunca puede ser esta carpeta ni la de los posts.
const tamano = (n, unidad) => new Intl.NumberFormat('es', { style: 'unit', unit: unidad, maximumFractionDigits: 1 }).format(n);
const peso = (bytes) => (bytes < 1e6 ? tamano(bytes / 1e3, 'kilobyte') : tamano(bytes / 1e6, 'megabyte'));

async function pesoDe(carpeta) {
  let total = 0;
  for (const entrada of await readdir(carpeta, { recursive: true, withFileTypes: true })) {
    if (entrada.isFile()) total += (await stat(join(entrada.parentPath, entrada.name))).size;
  }
  return total;
}

async function escribirSitio(posts, hechos, opciones) {
  const salida = resolve(opciones.salida);
  const entrada = resolve(opciones.carpeta);
  if (salida === process.cwd() || salida === entrada || entrada.startsWith(salida + sep) || salida === RAIZ.replace(/[\\/]$/, '')) {
    throw new ErrorDeUso(`--salida no puede ser «${opciones.salida}»: tinta borra lo que sobra ahí. Usa una carpeta para el sitio, como sitio`);
  }
  await mkdir(join(salida, 'fotos'), { recursive: true });
  for (const post of posts) {
    if (!existsSync(join(opciones.fotos, post.foto))) throw new ErrorDePost(post.ruta, post.donde.foto, `no encuentro la foto ${post.foto} en ${opciones.fotos}/`);
    const hecho = hechos.get(post.slug);
    if (hecho) await writeFile(join(salida, `${post.slug}.html`), await paginaDePost(post, hecho, posts));
  }
  await writeFile(join(salida, 'index.html'), await portada(posts));
  await cp(join(RAIZ, 'estaticos'), salida, { recursive: true });
  const fotos = new Set(posts.map((p) => p.foto));
  for (const foto of fotos) await cp(join(opciones.fotos, foto), join(salida, 'fotos', foto));
  // Lo que sobra: páginas de posts que ya no están, y fotos que nadie usa
  const paginas = new Set(['index.html', 'plano.html', ...posts.map((p) => `${p.slug}.html`)]);
  for (const nombre of await readdir(salida)) if (nombre.endsWith('.html') && !paginas.has(nombre)) await rm(join(salida, nombre));
  for (const nombre of await readdir(join(salida, 'fotos'))) if (!fotos.has(nombre)) await rm(join(salida, 'fotos', nombre));
  return pesoDe(salida);
}
// FIN PASO 7

// PASO 8: el feed (RSS)
// Un lector de feeds (o un programa) revisa feed.xml para saber si hay posts nuevos. Es XML: se
// escapa igual que el HTML, los enlaces van completos (con --url) y las fechas, en el formato de
// los correos: «Sat, 28 Nov 2026 12:00:00 GMT», que es lo que da toUTCString().
async function escribirFeed(posts, opciones) {
  const e = markdown.escapar;
  const items = posts.slice(0, 20).map((post) => {
    const enlace = new URL(`${post.slug}.html`, opciones.url).href;
    return `  <item>
    <title>${e(post.titulo)}</title>
    <link>${e(enlace)}</link>
    <guid>${e(enlace)}</guid>
    <pubDate>${new Date(`${post.fecha}T12:00:00Z`).toUTCString()}</pubDate>
    <description>${e(post.resumen)}</description>
  </item>`;
  });
  const xml = `<?xml version="1.0" encoding="utf-8"?>
<rss version="2.0">
<channel>
  <title>Mochila</title>
  <link>${e(opciones.url)}</link>
  <description>Viajes por el Perú y recetas de casa, escritos por Ana.</description>
  <language>es</language>
  <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
${items.join('\n')}
</channel>
</rss>
`;
  await writeFile(join(opciones.salida, 'feed.xml'), xml);
}
// FIN PASO 8

// PASO 9: el plano del sitio
// plano.html muestra cómo se armó el sitio: los posts a la izquierda, las páginas a la derecha, y
// una flecha por cada una con los milisegundos que tardó. Abajo, lo que mostró la terminal, con
// sus colores: cada estilo de styleText es una clase de CSS. Las flechas las dibuja plano.js.
const CLASES = { green: 'ok', cyan: 'nu', gray: 'g', yellow: 'ar', red: 'op', magenta: 'cm', blue: 'dir' };

function lineaDeTerminal(trozos) {
  const html = trozos.map((t) => (typeof t === 'string' ? markdown.escapar(t) : `<span class="${CLASES[t[0]]}">${markdown.escapar(t[1])}</span>`));
  return `    <p>${html.join('')}</p>`;
}

async function escribirPlano(posts, hechos, opciones, registro, { bytes, ms }) {
  const fila = await plantilla('plano-post');
  const pagina = await plantilla('plano-pagina');
  const elevacion = await plantilla('elevacion');
  // La línea con el comando, como la escribiste, y el cursor esperando el siguiente
  const carpeta = `~/${basename(process.cwd())}`;
  const comando = [['green', 'tú'], ' ', ['blue', carpeta], ' ', ['gray', '$'], ' ', ['magenta', 'tinta'], ...process.argv.slice(2).flatMap((a, i) => [' ', [i === 0 ? 'yellow' : a.startsWith('-') ? 'red' : 'cyan', a]])];
  const terminal = [comando, ...registro, [['green', 'listo'], ' · ', ['cyan', `${posts.length}`], ' páginas en ', ['cyan', `${ms} ms`], ` · ${opciones.salida}/ pesa `, ['cyan', peso(bytes)]]];
  const html = rellenar(await plantilla('plano'), {
    fecha: fechaDe(new Date().toISOString().slice(0, 10)),
    entrada: opciones.carpeta.replace(/[\\/]$/, ''),
    salida: opciones.salida.replace(/[\\/]$/, ''),
    totalPosts: posts.length,
    peso: peso(bytes),
    escala: `${posts.length} : ${posts.length}`,
    hilos: opciones.hilos,
    version: VERSION,
    filasPosts: posts.map((post) => rellenar(fila, { slug: post.slug, archivo: post.archivo })).join(''),
    filasPaginas: posts.map((post) => rellenar(pagina, {
      slug: post.slug,
      foto: post.foto,
      ms: hechos.get(post.slug)?.ms ?? 0,
      estado: hechos.has(post.slug) ? 'nuevo' : 'igual',
    })).join(''),
    elevaciones: posts.slice(0, 2).map((post, i) => rellenar(elevacion, {
      slug: post.slug,
      foto: post.foto,
      nota: `${i === 0 ? 'la más nueva' : `lámina ${camposDe(post, posts).numero} de ${posts.length}`} · ${hechos.has(post.slug) ? `${hechos.get(post.slug).ms} ms` : 'sin cambios'}`,
    })).join(''),
    terminal: [...terminal, comando.slice(0, 5)].map(lineaDeTerminal).join('\n').replace(/<\/p>$/, ' <span class="cur">▌</span></p>'),
  });
  await writeFile(join(opciones.salida, 'plano.html'), html);
  anotar(registro, '  ', ['green', '✓'], ' plano.html · el plano del sitio');
}
// FIN PASO 9

// PASO 10: no convertir lo que no cambió (caché)
// Para cada post se calcula una huella (SHA-256) de todo lo que cambia su página: su texto, su
// lugar entre los demás (el número de lámina y los vecinos) y la versión de las plantillas y de
// markdown.js. Si la huella es la de la última vez y la página está, no se convierte de nuevo.
const CACHE = '.tinta.json';
let huellasNuevas = {};

async function huellaDeTinta() {
  const suma = createHash('sha256').update(VERSION);
  for (const nombre of (await readdir(join(RAIZ, 'plantillas'))).sort()) suma.update(await readFile(join(RAIZ, 'plantillas', nombre)));
  suma.update(await readFile(join(RAIZ, 'markdown.js')));
  return suma.digest('hex');
}

async function sinLosQueNoCambiaron(posts, opciones, registro) {
  let anteriores = {};
  if (!opciones.limpio) {
    try {
      anteriores = JSON.parse(await readFile(join(opciones.salida, CACHE), 'utf8'));
    } catch {
      // La primera vez no hay caché (o se rompió): se convierte todo
    }
  }
  const base = await huellaDeTinta();
  huellasNuevas = {};
  const cambiaron = [];
  for (const [i, post] of posts.entries()) {
    const lugar = JSON.stringify([posts.length - i, posts[i - 1]?.slug, posts[i - 1]?.titulo, posts[i + 1]?.slug, posts[i + 1]?.titulo]);
    const huella = createHash('sha256').update(base).update(await readFile(post.ruta)).update(lugar).digest('hex');
    huellasNuevas[post.slug] = huella;
    if (anteriores[post.slug] === huella && existsSync(join(opciones.salida, `${post.slug}.html`))) {
      anotar(registro, '  ', ['gray', '· sin cambios'], `  ${post.archivo}`);
    } else {
      cambiaron.push(post);
    }
  }
  return cambiaron;
}

async function guardarHuellas(opciones) {
  await writeFile(join(opciones.salida, CACHE), JSON.stringify(huellasNuevas, null, 2));
}
// FIN PASO 10

// PASO 11: servir el sitio
// Un servidor de archivos, solo para mirar el sitio mientras escribes: lo de la carpeta de salida y
// nada más (ni los posts, ni la caché, que empieza con punto). /cusco-en-4-dias contesta con
// cusco-en-4-dias.html, como en muchos hostings.
const TIPOS = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.xml': 'application/rss+xml; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
};

async function servir(opciones) {
  await construir(opciones);
  const carpeta = resolve(opciones.salida);
  const servidor = createServer(async (pedido, respuesta) => {
    let camino;
    try {
      camino = decodeURIComponent(new URL(pedido.url, 'http://localhost').pathname);
    } catch {
      return respuesta.writeHead(400).end();
    }
    if (camino === '/__tinta') return escucharCambios(pedido, respuesta); // PASO 12
    let archivo = resolve(carpeta, '.' + (camino.endsWith('/') ? `${camino}index.html` : camino));
    if (!extname(archivo)) archivo += '.html';
    try {
      if (!archivo.startsWith(carpeta + sep) || basename(archivo).startsWith('.')) throw new Error('fuera');
      let cuerpo = await readFile(archivo);
      if (opciones.vigilar && extname(archivo) === '.html') cuerpo = conRecarga(cuerpo); // PASO 12
      respuesta.writeHead(200, { 'Content-Type': TIPOS[extname(archivo)] ?? 'application/octet-stream', 'Cache-Control': 'no-cache' });
      respuesta.end(cuerpo);
    } catch {
      respuesta.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
      respuesta.end('<!doctype html><html lang="es"><meta charset="utf-8"><title>No existe</title><p>Esa página no existe en el sitio. <a href="/">Volver a la portada</a></p></html>');
    }
  });
  servidor.on('error', (error) => {
    console.error(pintar('red', error.code === 'EADDRINUSE' ? `El puerto ${opciones.puerto} está ocupado: prueba con --puerto ${opciones.puerto + 1}` : error.message, process.stderr));
    process.exitCode = 1;
  });
  servidor.listen(opciones.puerto, () => {
    console.log(`${pintar('green', 'Mochila')} en ${pintar('cyan', `http://localhost:${opciones.puerto}`)} · Ctrl+C para cerrar`);
    if (opciones.vigilar) vigilar(opciones); // PASO 12
  });
  return servidor;
}
// FIN PASO 11

// PASO 12: vigilar y recargar
// fs.watch avisa cuando cambia algo en la carpeta de los posts o de las fotos. Como un editor guarda
// en varios pasos (y avisa varias veces), se espera un momento de calma antes de armar de nuevo. Al
// terminar, cada página abierta se recarga sola: escucha /__tinta con un EventSource.
const oyentes = new Set();
const RECARGA = '<script>new EventSource("/__tinta").onmessage = () => location.reload();</script>';

function conRecarga(html) {
  return String(html).replace('</body>', `${RECARGA}\n</body>`);
}

function escucharCambios(pedido, respuesta) {
  respuesta.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache' });
  respuesta.write('retry: 1000\n\n');
  oyentes.add(respuesta);
  pedido.on('close', () => oyentes.delete(respuesta));
}

function vigilar(opciones) {
  let reloj;
  let cola = Promise.resolve(); // de a una vez: si guardas mientras arma, arma después
  const armar = async () => {
    try {
      await construir(opciones);
      for (const oyente of oyentes) oyente.write('data: recarga\n\n');
    } catch (error) {
      // Un post con un error no apaga el servidor: lo dice, y espera a que lo arregles
      console.error(pintar('red', error.message, process.stderr));
    }
  };
  const alCambiar = () => {
    clearTimeout(reloj);
    reloj = setTimeout(() => (cola = cola.then(armar)), 120);
  };
  for (const carpeta of [opciones.carpeta, opciones.fotos]) if (existsSync(carpeta)) watch(carpeta, alCambiar);
  console.log(pintar('gray', `vigilando ${opciones.carpeta}/ y ${opciones.fotos}/: al guardar, se arma de nuevo y la página se recarga`));
}
// FIN PASO 12

// ARRANQUE (desde el PASO 1): correr el comando y convertir los errores en mensajes
if (esPrincipal) {
  main(process.argv.slice(2)).catch((error) => {
    if (error instanceof ErrorDeUso) return fallar(error.message, 2);
    if (error instanceof ErrorDePost) return fallar(error.message, 1); // PASO 2
    console.error(error); // un error que no esperábamos: con todo su detalle
    process.exitCode = 1;
  });
}
