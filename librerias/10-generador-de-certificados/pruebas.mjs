// Pruebas de La pila, el generador de certificados, una por paso.
// Las corre herramientas/proyectos.mjs (en el repositorio de domina-js), con los archivos tal como
// quedan después de cada paso y las librerías de final/node_modules, enlazadas. Hablan con
// `node servidor.js` por http, como la página, y revisan lo que vuelve con las mismas librerías:
// sharp para el logo, pdf-lib para los PDF y fflate para el ZIP.

import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';

const lib = (dir, nombre) => createRequire(join(dir, 'package.json'))(nombre);

/** Un formulario como el de la página: el logo de ejemplo, los datos del curso y lo que se pida */
function formulario(dir, campos = {}, { logo = true } = {}) {
  const f = new FormData();
  if (logo) f.set('logo', new Blob([readFileSync(join(dir, 'publico', 'ejemplo', 'logo-taller.jpg'))], { type: 'image/jpeg' }), 'logo-taller.jpg');
  const todos = { curso: 'Taller de carpintería básica', horas: '12', fecha: '2026-12-07', instructor: 'Luis Paredes', ...campos };
  for (const [k, v] of Object.entries(todos)) {
    if (v instanceof Blob) f.set(k, v, k === 'logo' ? 'logo.png' : k);
    else f.set(k, v);
  }
  return f;
}

const enviar = (b, ruta, cuerpo) => fetch(b + ruta, { method: 'POST', body: cuerpo });
const error = async (r) => (/json/.test(r.headers.get('content-type') ?? '') ? (await r.json()).error : null);
const actividad = async (b) => (await fetch(`${b}/api/actividad`)).json();

/** Los tamaños de letra (Tf) que usa la primera página del PDF */
async function tamaños(dir, bytes) {
  const { PDFDocument, PDFArray, decodePDFRawStream } = lib(dir, 'pdf-lib');
  const doc = await PDFDocument.load(bytes);
  const contenido = doc.getPage(0).node.Contents();
  const streams = contenido instanceof PDFArray ? contenido.asArray().map((r) => doc.context.lookup(r)) : [contenido];
  const texto = streams.map((s) => Buffer.from(decodePDFRawStream(s).decode()).toString('latin1')).join('\n');
  return [...texto.matchAll(/([\d.]+) Tf/g)].map((m) => Number(m[1]));
}

const NOMBRES = 'Ana Quispe\r\n\n  Beto   Ríos \nana quispe\nNguyễn Văn An\nŁucja Kowalczyk\n';
const ARCHIVOS = ['01-ana-quispe.pdf', '02-beto-rios.pdf', '03-nguyen-van-an.pdf', '04-lucja-kowalczyk.pdf', 'LEEME.txt'];
const esPDF = (bytes) => Buffer.from(bytes.subarray(0, 5)).toString() === '%PDF-';

export const pruebas = [
  {
    paso: 1,
    donde: 'node',
    que: 'Express entrega la página de publico/ (y nada de afuera), fflate para el navegador, /api/actividad y un 404 en JSON',
    codigo: async (b) => {
      const pagina = await fetch(`${b}/`);
      const html = await pagina.text();
      const fuera = await Promise.all(['/servidor.js', '/package.json', '/../servidor.js', '/%2e%2e/servidor.js'].map((r) => fetch(b + r)));
      const fflate = await fetch(`${b}/vendor/fflate.js`);
      const act = await fetch(`${b}/api/actividad`);
      const nada = await fetch(`${b}/api/nada`);
      return pagina.status === 200 && html.includes('La pila') && fuera.every((r) => r.status === 404)
        && fflate.status === 200 && /javascript/.test(fflate.headers.get('content-type')) && /export/.test(await fflate.text())
        && Array.isArray(await act.json()) && nada.status === 404 && typeof (await error(nada)) === 'string';
    },
  },
  {
    paso: 2,
    donde: 'node',
    que: 'POST /api/logo: sharp gira la imagen según el EXIF, recorta el margen y devuelve un PNG de 400 × 400 con transparencia; lo que no es imagen es un 400',
    codigo: async (b, dir) => {
      const sharp = lib(dir, 'sharp');
      const r = await enviar(b, '/api/logo', formulario(dir));
      const png = Buffer.from(await r.arrayBuffer());
      const info = await sharp(png).metadata();
      const esquina = await sharp(png).extract({ left: 0, top: 0, width: 1, height: 1 }).ensureAlpha().raw().toBuffer();
      // Recortado: el sello ocupa casi todo el ancho (con el margen blanco, sería un tercio)
      const { info: recorte } = await sharp(png).trim().toBuffer({ resolveWithObject: true });
      const nota = (await actividad(b)).findLast((e) => e.ruta === '/api/logo')?.logo;
      const noEsImagen = await enviar(b, '/api/logo', formulario(dir, { logo: new Blob(['{"no": "soy una imagen"}']) }, { logo: false }));
      const sinLogo = await enviar(b, '/api/logo', formulario(dir, {}, { logo: false }));
      const json = await fetch(`${b}/api/logo`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
      return r.status === 200 && r.headers.get('content-type').startsWith('image/png')
        && info.format === 'png' && info.width === 400 && info.height === 400 && info.hasAlpha && esquina[3] === 0 && recorte.width > 300
        && nota?.antes.orientacion === 6 && nota.antes.ancho === 1800 && nota.antes.formato === 'jpeg' && nota.despues.bytes === png.length
        && noEsImagen.status === 400 && /no es una imagen/.test(await error(noEsImagen))
        && sinLogo.status === 400 && json.status === 400;
    },
  },
  {
    paso: 3,
    donde: 'node',
    que: 'POST /api/certificado: un PDF A4 apaisado, con la fuente incrustada (así «Łucja» se puede escribir); sin nombre o con datos malos, un 400',
    codigo: async (b, dir) => {
      const { PDFDocument, PDFDict, PDFName } = lib(dir, 'pdf-lib');
      const r = await enviar(b, '/api/certificado', formulario(dir, { nombre: 'Łucja Kowalczyk' }));
      const bytes = new Uint8Array(await r.arrayBuffer());
      const doc = await PDFDocument.load(bytes);
      const { width, height } = doc.getPage(0).getSize();
      // Las fuentes incrustadas: su descriptor tiene el archivo de la fuente (FontFile2)
      const incrustadas = doc.context.enumerateIndirectObjects().map(([, o]) => o)
        .filter((o) => o instanceof PDFDict && o.get(PDFName.of('FontFile2'))).map((o) => String(o.get(PDFName.of('FontName'))));
      const sinNombre = await enviar(b, '/api/certificado', formulario(dir));
      const horas = await enviar(b, '/api/certificado', formulario(dir, { nombre: 'Ana', horas: 'doce' }));
      const fecha = await enviar(b, '/api/certificado', formulario(dir, { nombre: 'Ana', fecha: 'mañana' }));
      return r.status === 200 && r.headers.get('content-type').startsWith('application/pdf') && esPDF(bytes)
        && doc.getPageCount() === 1 && width === 842 && height === 595 && doc.getTitle() === 'Certificado de Łucja Kowalczyk'
        && incrustadas.length === 2 && incrustadas.every((n) => /CormorantGaramond/.test(n))
        && sinNombre.status === 400 && horas.status === 400 && fecha.status === 400;
    },
  },
  {
    paso: 4,
    donde: 'node',
    que: 'un nombre largo baja de tamaño hasta caber en 600 puntos (uno corto queda a 46), y un curso largo también se achica',
    codigo: async (b, dir) => {
      const pdf = async (campos) => new Uint8Array(await (await enviar(b, '/api/certificado', formulario(dir, campos))).arrayBuffer());
      const corto = await tamaños(dir, await pdf({ nombre: 'Ana Quispe' }));
      const largo = await tamaños(dir, await pdf({ nombre: 'Rosa María de los Ángeles Espinoza Quintanilla' }));
      const curso = await tamaños(dir, await pdf({ nombre: 'Ana', curso: 'Taller de carpintería básica para muebles de cocina, puertas, ventanas y repisas' }));
      // Los textos van en orden: CERTIFICADO, DE PARTICIPACIÓN, Se otorga a, el nombre (3) y el motivo (4)
      return corto[3] === 46 && largo[3] < 46 && largo[3] >= 24
        && corto[4] === 17 && curso[4] < 17 && curso[4] >= 11;
    },
  },
  {
    paso: 5,
    donde: 'node',
    que: 'POST /api/certificados: un ZIP con un PDF por nombre (sin repetidos ni líneas vacías, archivos sin tildes) y el LEEME.txt',
    codigo: async (b, dir) => {
      const { unzipSync } = lib(dir, 'fflate');
      const r = await enviar(b, '/api/certificados', formulario(dir, { nombres: NOMBRES }));
      const zip = new Uint8Array(await r.arrayBuffer());
      const dentro = unzipSync(zip);
      const nota = (await actividad(b)).findLast((e) => e.ruta === '/api/certificados');
      const vacia = await enviar(b, '/api/certificados', formulario(dir, { nombres: '\n  \n' }));
      return r.status === 200 && r.headers.get('content-type') === 'application/zip' && /attachment; filename="?certificados\.zip/.test(r.headers.get('content-disposition'))
        && Object.keys(dentro).join() === ARCHIVOS.join() && ARCHIVOS.slice(0, 4).every((a) => esPDF(dentro[a]))
        && /4 certificados/.test(Buffer.from(dentro['LEEME.txt']).toString())
        && nota?.pdfs.length === 4 && nota.pdfs.every((p) => p.ms >= 0 && p.bytes > 1000)
        && vacia.status === 400;
    },
  },
  {
    paso: 6,
    donde: 'node',
    que: 'POST /api/certificados/por-partes: el mismo ZIP, mandado por partes (sin Content-Length): el primer byte sale antes de que esté el segundo PDF',
    codigo: async (b, dir) => {
      const { unzipSync } = lib(dir, 'fflate');
      const r = await enviar(b, '/api/certificados/por-partes', formulario(dir, { nombres: NOMBRES }));
      const zip = new Uint8Array(await r.arrayBuffer());
      const dentro = unzipSync(zip);
      const nota = (await actividad(b)).findLast((e) => e.ruta === '/api/certificados/por-partes');
      const malo = await enviar(b, '/api/certificados/por-partes', formulario(dir, { nombres: 'Ana', logo: new Blob(['hola']) }, { logo: false }));
      return r.status === 200 && r.headers.get('content-length') === null && /attachment/.test(r.headers.get('content-disposition'))
        && Object.keys(dentro).join() === ARCHIVOS.join() && esPDF(dentro['04-lucja-kowalczyk.pdf'])
        && nota?.pdfs.length === 4 && nota.primerByte < nota.pdfs[1].listo
        && malo.status === 400 && typeof (await error(malo)) === 'string';
    },
  },
  {
    paso: 7,
    donde: 'node',
    que: 'los límites: más de 300 nombres, un logo de más de 40 millones de píxeles y una subida de más de 8 MB (con Content-Length o sin él) son un 413',
    codigo: async (b, dir) => {
      const sharp = lib(dir, 'sharp');
      const muchos = await enviar(b, '/api/certificados', formulario(dir, { nombres: Array.from({ length: 301 }, (_, i) => `Persona ${i}`).join('\n') }));
      const gigante = await sharp({ create: { width: 7000, height: 6000, channels: 3, background: '#fff' } }).png().toBuffer();
      const pixeles = await enviar(b, '/api/logo', formulario(dir, { logo: new Blob([gigante], { type: 'image/png' }) }, { logo: false }));
      const pesado = await enviar(b, '/api/logo', formulario(dir, { logo: new Blob([new Uint8Array(9_000_000)], { type: 'image/png' }) }, { logo: false }));
      // Sin Content-Length: el cuerpo va por partes, y el servidor tiene que contarlo mientras llega
      const relleno = new Uint8Array(1_000_000);
      let enviados = 0;
      const cuerpo = new ReadableStream({
        pull(control) {
          if (enviados++ < 10) control.enqueue(relleno);
          else control.close();
        },
      });
      let sinLargo;
      try {
        sinLargo = await fetch(`${b}/api/logo`, { method: 'POST', headers: { 'Content-Type': 'multipart/form-data; boundary=xyz' }, body: cuerpo, duplex: 'half' });
      } catch {
        sinLargo = { status: 0 };
      }
      const bien = await enviar(b, '/api/logo', formulario(dir));
      return muchos.status === 413 && /300/.test(await error(muchos)) && pixeles.status === 413 && /píxeles/.test(await error(pixeles))
        && pesado.status === 413 && sinLargo.status === 413 && bien.status === 200;
    },
  },
];
