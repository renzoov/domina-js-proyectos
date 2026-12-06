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

// Tu código va aquí

// FIN PASO 1


// PASO 2: leer los encabezados de los posts
// Cada post empieza con un encabezado entre dos líneas «---»: título, fecha, foto y resumen. Para
// listar los posts no hace falta leerlos enteros: un stream los lee línea por línea, y se cierra
// apenas termina el encabezado. Un error dice el archivo y la línea, como un compilador.

// Tu código va aquí

// FIN PASO 2


// PASO 5: las plantillas
// Las páginas salen de las plantillas de plantillas/, con huecos: {{titulo}} se cambia por el título
// escapado, y {{{cuerpo}}} (con tres llaves) por HTML que ya viene armado. Un hueco que no tiene
// dato es un error: mejor enterarse ahora que publicar una página con «undefined».

// Tu código va aquí

// FIN PASO 5


// PASO 6: convertir en varios hilos (worker_threads)
// Un Worker corre este mismo archivo en otro hilo, con su propia memoria: ahí isMainThread es false y
// el archivo solo espera trabajo. El hilo principal reparte los posts de a uno: el hilo que termina
// recibe el siguiente. Se hablan con mensajes (postMessage), que viajan copiados.

// Tu código va aquí

// FIN PASO 6


// PASO 7: escribir el sitio
// Cada post es una página .html con el nombre de su archivo, y la portada es index.html. Se copian
// los estilos, las fuentes y las fotos que se usan, y se borra lo que sobra de antes (la página de
// un post que ya no está). Por eso la salida nunca puede ser esta carpeta ni la de los posts.

// Tu código va aquí

// FIN PASO 7


// PASO 8: el feed (RSS)
// Un lector de feeds (o un programa) revisa feed.xml para saber si hay posts nuevos. Es XML: se
// escapa igual que el HTML, los enlaces van completos (con --url) y las fechas, en el formato de
// los correos: «Sat, 28 Nov 2026 12:00:00 GMT», que es lo que da toUTCString().

// Tu código va aquí

// FIN PASO 8


// PASO 9: el plano del sitio
// plano.html muestra cómo se armó el sitio: los posts a la izquierda, las páginas a la derecha, y
// una flecha por cada una con los milisegundos que tardó. Abajo, lo que mostró la terminal, con
// sus colores: cada estilo de styleText es una clase de CSS. Las flechas las dibuja plano.js.

// Tu código va aquí

// FIN PASO 9


// PASO 10: no convertir lo que no cambió (caché)
// Para cada post se calcula una huella (SHA-256) de todo lo que cambia su página: su texto, su
// lugar entre los demás (el número de lámina y los vecinos) y la versión de las plantillas y de
// markdown.js. Si la huella es la de la última vez y la página está, no se convierte de nuevo.

// Tu código va aquí

// FIN PASO 10


// PASO 11: servir el sitio
// Un servidor de archivos, solo para mirar el sitio mientras escribes: lo de la carpeta de salida y
// nada más (ni los posts, ni la caché, que empieza con punto). /cusco-en-4-dias contesta con
// cusco-en-4-dias.html, como en muchos hostings.

// Tu código va aquí

// FIN PASO 11


// PASO 12: vigilar y recargar
// fs.watch avisa cuando cambia algo en la carpeta de los posts o de las fotos. Como un editor guarda
// en varios pasos (y avisa varias veces), se espera un momento de calma antes de armar de nuevo. Al
// terminar, cada página abierta se recarga sola: escucha /__tinta con un EventSource.

// Tu código va aquí

// FIN PASO 12
