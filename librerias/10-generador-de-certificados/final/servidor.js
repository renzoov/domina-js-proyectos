// La pila: el generador de certificados del Taller de carpintería de Don Lucho. Se sube un logo y
// una lista de nombres, y el servidor devuelve un ZIP con un certificado en PDF por persona.
//   - sharp deja el logo listo para el PDF (derecho, cuadrado y en PNG);
//   - pdf-lib dibuja cada certificado, con una fuente incrustada (fontkit);
//   - fflate junta los PDF en un ZIP: de una vez o por partes, mientras se arman.
// registro.js (ya está) anota cada petición, para que la página muestre lo que hace el servidor.
import express from 'express';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import { fileURLToPath } from 'node:url';
import { actividad, anotar, conRegistro } from './registro.js';

const PUERTO = Number(process.env.PUERTO ?? 3000);
const PUBLICO = fileURLToPath(new URL('publico', import.meta.url));

// PASO 1: El servidor, con Express
// express.static entrega lo que hay en publico/ (la página ya está hecha), y nada de afuera.
// La página usa fflate en el navegador, para abrir el ZIP mientras llega: el servidor le entrega
// esa librería desde node_modules, con sendFile.
// conRegistro (de registro.js) anota cada petición a /api, y /api/actividad las devuelve.
// Problema es un error que ya trae su código http: 400 (llegó algo mal) o 413 (es demasiado
// grande). Al final del archivo, el manejador de errores lo convierte en respuesta.
// Las importaciones de las librerías llegan con los pasos que las usan.
import sharp from 'sharp'; // PASO 2
import { PDFDocument, rgb } from 'pdf-lib'; // PASO 3
import fontkit from '@pdf-lib/fontkit'; // PASO 3
import { strToU8, zipSync } from 'fflate'; // PASO 5
import { Zip, ZipDeflate, ZipPassThrough } from 'fflate'; // PASO 6

const FFLATE = fileURLToPath(new URL('node_modules/fflate/esm/browser.js', import.meta.url));

const app = express();
app.use(conRegistro);
app.use(express.static(PUBLICO));
app.get('/vendor/fflate.js', (pedido, respuesta) => respuesta.type('js').sendFile(FFLATE));
app.get('/api/actividad', (pedido, respuesta) => respuesta.json(actividad));

class Problema extends Error {
  constructor(estado, mensaje) {
    super(mensaje);
    this.estado = estado;
  }
}
// FIN PASO 1

// PASO 2: El logo, con sharp
// Un formulario con un archivo llega como multipart/form-data: las partes van una tras otra,
// separadas por una frontera. Node no lo separa solo, pero la API de fetch sí: new Request()
// envuelve el pedido (Readable.toWeb lo convierte en un stream de la web) y formData() devuelve
// cada campo, con los archivos como File.
// Lo que sube la gente casi nunca está listo para un PDF: una imagen de 2400 px, de lado (el
// celular anota el giro aparte, en el EXIF), con mucho margen blanco y en JPEG, que no tiene
// transparencia. sharp lo arregla, en una cadena que corre de una vez al final:
//   - metadata() lee qué es la imagen sin decodificarla entera; si no es una imagen, lanza;
//   - rotate(), sin números, la gira según el EXIF;
//   - trim() recorta el margen: todo lo que es del color de la esquina (con un poco de tolerancia);
//   - unflatten() vuelve transparente lo blanco (ojo: también el blanco de adentro del logo);
//   - resize(400, 400) con fit 'contain' la deja cuadrada sin deformarla: lo que sobra queda
//     transparente (alpha: 0). En el certificado mide 80 puntos: 400 px alcanzan para imprimirlo;
//   - png({ palette: true }) la guarda con transparencia y con 256 colores como máximo: un logo
//     no necesita más, y el PNG pesa la tercera parte. toBuffer() devuelve los bytes.
// anotar() le cuenta a la página cómo era antes y cómo quedó.
async function leerFormulario(pedido) {
  if (!pedido.is('multipart/form-data')) throw new Problema(400, 'Se esperaba un formulario multipart/form-data');
  if (Number(pedido.headers['content-length']) > LIMITES.subida) throw new Problema(413, `La subida pasa de ${LIMITES.subida / 1e6} MB`); // PASO 7
  let cuerpo = Readable.toWeb(pedido);
  cuerpo = cuerpo.pipeThrough(hastaBytes(LIMITES.subida)); // PASO 7
  const web = new Request('http://localhost' + pedido.url, { method: 'POST', headers: pedido.headers, body: cuerpo, duplex: 'half' });
  try {
    return await web.formData();
  } catch (error) {
    if (error instanceof Problema) throw error; // PASO 7
    throw new Problema(400, 'No se pudo leer el formulario');
  }
}

async function prepararLogo(archivo) {
  if (!(archivo instanceof File) || !archivo.size) throw new Problema(400, 'Falta el logo');
  const original = Buffer.from(await archivo.arrayBuffer());
  let info;
  try {
    info = await sharp(original).metadata();
  } catch {
    throw new Problema(400, `«${archivo.name}» no es una imagen`);
  }
  if (!['jpeg', 'png', 'webp'].includes(info.format)) throw new Problema(400, `El logo tiene que ser JPG, PNG o WebP, y llegó ${info.format}`);
  if (info.width * info.height > LIMITES.pixeles) throw new Problema(413, `El logo tiene ${(info.width * info.height / 1e6).toFixed(0)} millones de píxeles: el máximo es ${LIMITES.pixeles / 1e6}`); // PASO 7
  const png = await sharp(original)
    .rotate()
    .trim({ threshold: 30 })
    .unflatten()
    .resize(400, 400, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png({ palette: true })
    .toBuffer();
  anotar({
    logo: {
      antes: { nombre: archivo.name, formato: info.format, ancho: info.width, alto: info.height, orientacion: info.orientation ?? 1, bytes: original.length },
      despues: { formato: 'png', ancho: 400, alto: 400, bytes: png.length },
    },
  });
  return png;
}

app.post('/api/logo', async (pedido, respuesta) => {
  const formulario = await leerFormulario(pedido);
  const png = await prepararLogo(formulario.get('logo'));
  respuesta.type('png').send(png);
});
// FIN PASO 2

// PASO 3: Un certificado, con pdf-lib
// En un PDF todo se mide en puntos (1/72 de pulgada): una hoja A4 apaisada mide 842 × 595. Y el
// (0, 0) está abajo a la izquierda: la y crece hacia arriba.
// Las fuentes que trae todo PDF (StandardFonts) solo saben escribir WinAnsi, las letras de Europa
// occidental: con «Łucja» o «Nguyễn» lanzan un error. Por eso el certificado lleva su propia
// fuente, Cormorant Garamond: fontkit la lee, y subset: true incrusta solo las letras que se usan.
// widthOfTextAtSize dice cuánto mide un texto en puntos: con eso se centra, x = 421 − ancho / 2.
// Cada certificado es un documento aparte: la fuente y el logo se incrustan en cada uno.
const LETRAS = {
  texto: await readFile(join(PUBLICO, 'fuentes', 'cormorant-garamond-400.ttf')),
  nombre: await readFile(join(PUBLICO, 'fuentes', 'cormorant-garamond-600-italica.ttf')),
};
const COLOR = { papel: rgb(0.98, 0.97, 0.93), verde: rgb(0.12, 0.3, 0.23), tinta: rgb(0.11, 0.1, 0.09), sepia: rgb(0.42, 0.35, 0.23), dorado: rgb(0.79, 0.73, 0.56), azul: rgb(0.14, 0.25, 0.56) };
// La firma de Don Lucho es un trazo de SVG: drawSvgPath lo convierte en curvas del PDF
const FIRMA = 'M0 0c14-22 22 8 36-6s18-10 30 2 20-14 34-2';
const FECHA = new Intl.DateTimeFormat('es-PE', { dateStyle: 'long', timeZone: 'UTC' });

async function certificado(datos, logo) {
  const pdf = await PDFDocument.create();
  pdf.setTitle(`Certificado de ${datos.nombre}`);
  pdf.registerFontkit(fontkit);
  const texto = await pdf.embedFont(LETRAS.texto, { subset: true });
  const cursiva = await pdf.embedFont(LETRAS.nombre, { subset: true });
  const imagen = await pdf.embedPng(logo);
  const hoja = pdf.addPage([842, 595]);
  const centrado = (t, y, size, font, color = COLOR.tinta, medio = 421) => hoja.drawText(t, { x: medio - font.widthOfTextAtSize(t, size) / 2, y, size, font, color });

  hoja.drawRectangle({ x: 0, y: 0, width: 842, height: 595, color: COLOR.papel });
  hoja.drawRectangle({ x: 22, y: 22, width: 798, height: 551, borderColor: COLOR.verde, borderWidth: 3 });
  hoja.drawRectangle({ x: 32, y: 32, width: 778, height: 531, borderColor: COLOR.verde, borderWidth: 0.8 });
  hoja.drawImage(imagen, { x: 381, y: 463, width: 80, height: 80 });
  centrado('CERTIFICADO', 419, 34, texto, COLOR.verde);
  centrado('DE PARTICIPACIÓN', 393, 14, texto, COLOR.sepia);
  centrado('Se otorga a', 345, 17, texto);
  let tam = 46;
  while (tam > 24 && cursiva.widthOfTextAtSize(datos.nombre, tam) > 600) tam -= 2; // PASO 4
  centrado(datos.nombre, 289, tam, cursiva);
  hoja.drawLine({ start: { x: 171, y: 271 }, end: { x: 671, y: 271 }, thickness: 1, color: COLOR.dorado });
  const motivo = `por completar el ${datos.curso} (${datos.horas} horas).`;
  let tamMotivo = 17;
  while (tamMotivo > 11 && texto.widthOfTextAtSize(motivo, tamMotivo) > 640) tamMotivo -= 1; // PASO 4
  centrado(motivo, 237, tamMotivo, texto);
  hoja.drawSvgPath(FIRMA, { x: 205, y: 132, borderColor: COLOR.azul, borderWidth: 1.4 });
  hoja.drawLine({ start: { x: 150, y: 113 }, end: { x: 350, y: 113 }, thickness: 0.8, color: COLOR.tinta });
  centrado(datos.instructor, 95, 13, texto, COLOR.sepia, 250);
  centrado(datos.fecha, 119, 15, texto, COLOR.tinta, 592);
  hoja.drawLine({ start: { x: 492, y: 113 }, end: { x: 692, y: 113 }, thickness: 0.8, color: COLOR.tinta });
  centrado('Fecha', 95, 13, texto, COLOR.sepia, 592);
  centrado(`N.º ${datos.numero}`, 47, 10, texto, COLOR.sepia);
  return pdf.save();
}

/** Un campo de texto del formulario, sin espacios de más; si falta o es muy largo, un 400 */
function campo(formulario, nombre, maximo = 120) {
  const valor = String(formulario.get(nombre) ?? '').replace(/\s+/g, ' ').trim();
  if (!valor) throw new Problema(400, `Falta «${nombre}»`);
  if (valor.length > maximo) throw new Problema(400, `«${nombre}» es muy largo: el máximo es ${maximo} letras`);
  return valor;
}

function datosDelCurso(formulario) {
  const horas = Number(campo(formulario, 'horas', 4));
  if (!Number.isInteger(horas) || horas < 1) throw new Problema(400, 'Las horas tienen que ser un número entero');
  const dia = new Date(`${campo(formulario, 'fecha', 10)}T12:00:00Z`);
  if (Number.isNaN(dia.getTime())) throw new Problema(400, 'La fecha no es válida');
  return { curso: campo(formulario, 'curso'), horas, instructor: campo(formulario, 'instructor', 60), fecha: FECHA.format(dia), año: dia.getUTCFullYear() };
}

app.post('/api/certificado', async (pedido, respuesta) => {
  const formulario = await leerFormulario(pedido);
  const logo = await prepararLogo(formulario.get('logo'));
  const curso = datosDelCurso(formulario);
  const pdf = await certificado({ ...curso, nombre: campo(formulario, 'nombre', 80), numero: `${curso.año}-001` }, logo);
  respuesta.type('pdf').send(Buffer.from(pdf));
});
// FIN PASO 3

// PASO 4: Los nombres, como vienen
// La lista llega pegada de una planilla o de un chat: con espacios de más, líneas vacías, saltos
// de línea de Windows (\r\n) y algún nombre repetido. normalize('NFC') junta las tildes que llegan
// en dos pedazos (la «a» y el acento aparte), para que «María» sea siempre la misma «María».
// Y hay nombres que no entran a 46 puntos: arriba, en certificado(), dos líneas bajan el tamaño
// hasta que el nombre (y el motivo) caben.
function limpiarNombres(texto) {
  const vistos = new Set();
  const nombres = [];
  for (const linea of String(texto ?? '').split(/\r?\n/)) {
    const nombre = linea.normalize('NFC').replace(/\s+/g, ' ').trim();
    if (!nombre) continue;
    if (nombre.length > 80) throw new Problema(400, `«${nombre.slice(0, 30)}…» es muy largo: el máximo es 80 letras`);
    const clave = nombre.toLocaleLowerCase('es');
    if (vistos.has(clave)) continue;
    vistos.add(clave);
    nombres.push(nombre);
  }
  if (!nombres.length) throw new Problema(400, 'La lista de nombres está vacía');
  if (nombres.length > LIMITES.nombres) throw new Problema(413, `Son ${nombres.length} nombres: el máximo es ${LIMITES.nombres} por vez`); // PASO 7
  return nombres;
}
// FIN PASO 4

// PASO 5: Todos, en un ZIP
// certificados() es una función generadora (async function*): arma los PDF de uno en uno y los
// entrega con yield, a medida que están. Quien la recorre con for await decide qué hacer con cada
// uno. Así sirve igual para juntarlos todos (este paso) que para mandarlos por partes (el 6).
// El nombre de cada archivo va sin tildes ni espacios: hay programas que no los leen bien en un ZIP.
// zipSync recibe { nombreDelArchivo: bytes } y devuelve el ZIP entero. Con level 0, los PDF van sin
// comprimir: ya vienen comprimidos por dentro, y comprimirlos otra vez casi no ahorra nada. El
// LEEME.txt sí se comprime. attachment() le dice al navegador que lo baje como certificados.zip.
function nombreDeArchivo(i, nombre) {
  const limpio = nombre.normalize('NFD').replace(/\p{Mn}/gu, '').replace(/ł/gi, 'l').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return `${String(i + 1).padStart(2, '0')}-${limpio}.pdf`;
}

async function* certificados(formulario) {
  const logo = await prepararLogo(formulario.get('logo'));
  const curso = datosDelCurso(formulario);
  const nombres = limpiarNombres(formulario.get('nombres'));
  for (const [i, nombre] of nombres.entries()) {
    const inicio = performance.now();
    const pdf = await certificado({ ...curso, nombre, numero: `${curso.año}-${String(i + 1).padStart(3, '0')}` }, logo);
    const archivo = nombreDeArchivo(i, nombre);
    anotar({ pdf: { archivo, nombre, bytes: pdf.length, ms: Math.round(performance.now() - inicio) } });
    yield { archivo, pdf };
  }
}

const leeme = (cuantos) => `Certificados del Taller de carpintería de Don Lucho\n\n${cuantos} certificados en PDF, uno por persona.\nCada archivo empieza con su número de orden.\n`;

app.post('/api/certificados', async (pedido, respuesta) => {
  const formulario = await leerFormulario(pedido);
  const archivos = {};
  for await (const { archivo, pdf } of certificados(formulario)) archivos[archivo] = [pdf, { level: 0 }];
  archivos['LEEME.txt'] = strToU8(leeme(Object.keys(archivos).length));
  respuesta.attachment('certificados.zip').send(Buffer.from(zipSync(archivos, { level: 6 })));
});
// FIN PASO 5

// PASO 6: Por partes
// Con zipSync, el navegador no recibe nada hasta que están todos, y el servidor los guarda todos
// en memoria mientras tanto. Zip arma el ZIP de a pedazos: cada vez que tiene uno, llama a la
// función que le pasas, y esa función lo escribe en la respuesta con write(). El primer PDF ya va
// en camino mientras se dibuja el segundo, y el servidor no tiene que guardar los 300 a la vez.
// ZipPassThrough guarda un archivo tal cual (sin comprimir) y ZipDeflate lo comprime. push(bytes,
// true) le da sus bytes y avisa que no hay más. end() escribe el índice del final.
// Los encabezados salen con el primer pedazo: si el logo está mal, todavía se puede contestar 400.
// Y si quien pidió cierra la pestaña, no tiene sentido seguir dibujando: el bucle se corta.
app.post('/api/certificados/por-partes', async (pedido, respuesta) => {
  const formulario = await leerFormulario(pedido);
  let cortado = false;
  respuesta.on('close', () => {
    cortado = !respuesta.writableFinished;
  });
  const zip = new Zip((error, pedazo, final) => {
    if (error) return respuesta.destroy(error);
    respuesta.write(pedazo);
    if (final) respuesta.end();
  });
  let cuantos = 0;
  for await (const { archivo, pdf } of certificados(formulario)) {
    if (cortado) return zip.terminate();
    if (!respuesta.headersSent) respuesta.attachment('certificados.zip');
    const entrada = new ZipPassThrough(archivo);
    zip.add(entrada);
    entrada.push(pdf, true);
    cuantos++;
  }
  const texto = new ZipDeflate('LEEME.txt', { level: 6 });
  zip.add(texto);
  texto.push(strToU8(leeme(cuantos)), true);
  zip.end();
});
// FIN PASO 6

// PASO 7: Los límites
// Un servidor que arma archivos con lo que le mandan tiene que poner topes. Si no, alguien sube
// una imagen de 30.000 × 30.000 píxeles (en PNG, de un solo color, pesa unos KB, pero abierta ocupa
// 3,6 GB) o una lista de un millón de nombres, y lo deja sin memoria. Arriba, tres líneas usan
// LIMITES: leerFormulario mira el tamaño de la subida, prepararLogo los píxeles (metadata() los
// dice sin abrir la imagen) y limpiarNombres cuántos nombres son.
// El tamaño se mira dos veces. Content-Length lo manda el navegador, y basta para cortar antes de
// leer; pero un cliente puede no mandarlo (o mentir), así que hastaBytes() además cuenta los bytes
// mientras pasan, y corta el stream al pasarse.
const LIMITES = { subida: 8_000_000, pixeles: 40_000_000, nombres: 300 };

function hastaBytes(maximo) {
  let vistos = 0;
  return new TransformStream({
    transform(pedazo, control) {
      vistos += pedazo.byteLength;
      if (vistos > maximo) control.error(new Problema(413, `La subida pasa de ${maximo / 1e6} MB`));
      else control.enqueue(pedazo);
    },
  });
}
// FIN PASO 7

// ARRANQUE (desde el PASO 1): lo que no existe, los errores y escuchar
// Un 404 en JSON para las rutas de /api que no existen. El manejador de errores tiene cuatro
// parámetros: así Express sabe que es para errores. Si la respuesta ya empezó (un ZIP por partes
// a la mitad), no se puede cambiar el código: se corta la conexión.
app.use('/api', (pedido, respuesta) => respuesta.status(404).json({ error: `No existe ${pedido.method} ${pedido.originalUrl}` }));
app.use((error, pedido, respuesta, siguiente) => {
  if (respuesta.headersSent) return respuesta.destroy(error);
  if (error instanceof Problema) return respuesta.status(error.estado).json({ error: error.message });
  console.error(error);
  respuesta.status(500).json({ error: 'Algo falló en el servidor' });
});
app.listen(PUERTO, () => console.log(`La pila: http://localhost:${PUERTO}`));
