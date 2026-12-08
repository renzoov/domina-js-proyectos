// La página de La pila (ya está hecha): manda el logo y los nombres, abre el ZIP con fflate mientras
// llega y apila cada certificado apenas está entero. Lo que hace el servidor (cuánto tardó cada PDF
// y la memoria) lo lee de /api/actividad.
import { Unzip, UnzipInflate } from '/vendor/fflate.js';

const $ = (s) => document.querySelector(s);

const NOMBRES = ['Ana Quispe Mamani', 'Beto Huamán Ríos', 'Caro Rojas Vela', 'Dani Flores Paz', 'Elena Cárdenas', 'Fabricio Ñahui Condori', 'Gaby Torres', 'Hugo Mendoza Salas', 'Inés Paredes', 'Jorge Luis Villanueva Chumpitaz', 'Karina Soto', 'Łucja Kowalczyk', 'Miguel Ángel Huaycochea Taipe', 'Nadia Ríos', 'Óscar Llanos', 'Pilar Gutiérrez', 'Rosa María de los Ángeles Espinoza Quintanilla', 'Tomás Apaza', 'Nguyễn Văn An', 'Valeria Chávez', 'Wilmer Huanca', 'Ximena Lazo', 'Yolanda Ttito', 'Zoe Arce'];

// En qué paso se escribe cada ruta: para avisar qué falta
const PASO = { '/api/logo': 2, '/api/certificado': 3, '/api/certificados': 5, '/api/certificados/por-partes': 6 };

let logo = null; // el archivo que se sube (File)
let logoListo = null; // el PNG que devolvió sharp (una dirección blob:)
let armando = false;

const kb = (b) => `${(b / 1024).toFixed(1).replace('.', ',')} KB`;
const pesos = (b) => (b >= 1048576 ? `${(b / 1048576).toFixed(2).replace('.', ',')} MB` : kb(b));
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

function avisar(texto, mal = false) {
  $('#aviso').textContent = texto;
  $('#aviso').classList.toggle('mal', mal);
}

/** POST con un formulario. Si la respuesta es un error, lanza con el mensaje del servidor (o qué paso falta) */
async function enviar(ruta, datos) {
  let r;
  try {
    r = await fetch(ruta, { method: 'POST', body: datos });
  } catch {
    throw new Error('No hay servidor: ¿está corriendo npm run dev?');
  }
  if (r.ok) return r;
  const cuerpo = await r.json().catch(() => ({}));
  if (r.status === 404 && /^No existe/.test(cuerpo.error ?? '')) throw Object.assign(new Error(`Todavía no existe POST ${ruta}: se escribe en el paso ${PASO[ruta]}`), { falta: true });
  throw new Error(cuerpo.error ?? `El servidor contestó ${r.status}`);
}

async function actividad() {
  try {
    const r = await fetch('/api/actividad', { cache: 'no-store' });
    return r.ok ? await r.json() : [];
  } catch {
    return [];
  }
}

// ── Lo que se manda ──
/** Igual que limpiarNombres() del servidor (paso 4): así la página sabe qué nombre va en cada archivo */
function limpiar(texto) {
  const vistos = new Set();
  const lista = [];
  for (const linea of texto.split(/\r?\n/)) {
    const nombre = linea.normalize('NFC').replace(/\s+/g, ' ').trim();
    const clave = nombre.toLocaleLowerCase('es');
    if (!nombre || vistos.has(clave)) continue;
    vistos.add(clave);
    lista.push(nombre);
  }
  return lista;
}

function contar() {
  const n = limpiar($('#nombres').value).length;
  $('#cuantos').textContent = n === 1 ? '1 nombre' : `${n} nombres`;
}

function formulario(extra = {}) {
  const datos = new FormData($('#formulario'));
  datos.delete('modo');
  datos.set('logo', logo);
  for (const [k, v] of Object.entries(extra)) datos.set(k, v);
  return datos;
}

async function usarLogo(archivo) {
  logo = archivo;
  const antes = URL.createObjectURL(archivo);
  $('#logo-antes').src = antes;
  $('#dato-antes').innerHTML = `<b>${esc(archivo.name)}</b><br>${kb(archivo.size)}`;
  $('#logo-despues').hidden = true;
  $('#dato-despues').textContent = 'sharp lo está arreglando…';
  try {
    const r = await enviar('/api/logo', formulario());
    const png = await r.blob();
    if (logoListo) URL.revokeObjectURL(logoListo);
    logoListo = URL.createObjectURL(png);
    $('#logo-despues').src = logoListo;
    $('#logo-despues').hidden = false;
    // Cómo era antes: lo anotó el servidor, con metadata() de sharp
    const nota = (await actividad()).findLast((e) => e.ruta === '/api/logo' && e.logo)?.logo;
    if (nota) {
      const a = nota.antes;
      $('#dato-antes').innerHTML = `<b>${esc(a.nombre)}</b><br>${a.formato} · ${a.ancho} × ${a.alto}<br>orientación ${a.orientacion}${a.orientacion === 1 ? '' : ' (de lado)'} · ${kb(a.bytes)}`;
    }
    $('#dato-despues').innerHTML = `<b>logo.png</b><br>png · 400 × 400<br>256 colores y transparencia · ${kb(png.size)}`;
    avisar('');
  } catch (error) {
    logoListo = null;
    $('#dato-despues').textContent = error.falta ? 'Falta sharp (paso 2)' : 'No quedó';
    avisar(error.message, !error.falta);
  }
}

// ── La vista previa: el certificado dibujado igual que en certificado(), con las mismas medidas ──
const lienzo = document.createElement('canvas').getContext('2d');
function ancho(texto, tam, cursiva) {
  lienzo.font = `${cursiva ? 'italic 600' : '400'} ${tam}px "Cormorant Garamond"`;
  return lienzo.measureText(texto).width;
}
const FECHA = new Intl.DateTimeFormat('es-PE', { dateStyle: 'long', timeZone: 'UTC' });

function vistaPrevia(nombre, numero, datos) {
  let tam = 46;
  while (tam > 24 && ancho(nombre, tam, true) > 600) tam -= 2;
  const motivo = `por completar el ${datos.curso} (${datos.horas} horas).`;
  let tamMotivo = 17;
  while (tamMotivo > 11 && ancho(motivo, tamMotivo) > 640) tamMotivo -= 1;
  // En el PDF la y cuenta desde abajo; en SVG, desde arriba
  const y = (v) => 595 - v;
  const texto = (t, base, size, color, medio = 421, cursiva = false) =>
    `<text x="${medio}" y="${y(base)}" text-anchor="middle" font-size="${size}" fill="${color}"${cursiva ? ' font-style="italic" font-weight="600"' : ''}>${esc(t)}</text>`;
  return `<svg viewBox="0 0 842 595" font-family="'Cormorant Garamond', serif" aria-hidden="true">
    <rect width="842" height="595" fill="#faf7ed"/>
    <rect x="22" y="22" width="798" height="551" fill="none" stroke="#1f4d3b" stroke-width="3"/>
    <rect x="32" y="32" width="778" height="531" fill="none" stroke="#1f4d3b" stroke-width=".8"/>
    <image href="${logoListo ?? $('#logo-antes').src}" x="381" y="${y(543)}" width="80" height="80"/>
    ${texto('CERTIFICADO', 419, 34, '#1f4d3b')}
    ${texto('DE PARTICIPACIÓN', 393, 14, '#6b593b')}
    ${texto('Se otorga a', 345, 17, '#1c1a17')}
    ${texto(nombre, 289, tam, '#1c1a17', 421, true)}
    <line x1="171" y1="${y(271)}" x2="671" y2="${y(271)}" stroke="#c9ba8f"/>
    ${texto(motivo, 237, tamMotivo, '#1c1a17')}
    <path d="M0 0c14-22 22 8 36-6s18-10 30 2 20-14 34-2" transform="translate(205 ${y(132)})" fill="none" stroke="#24408f" stroke-width="1.4"/>
    <line x1="150" y1="${y(113)}" x2="350" y2="${y(113)}" stroke="#1c1a17" stroke-width=".8"/>
    ${texto(datos.instructor, 95, 13, '#6b593b', 250)}
    ${texto(datos.fecha, 119, 15, '#1c1a17', 592)}
    <line x1="492" y1="${y(113)}" x2="692" y2="${y(113)}" stroke="#1c1a17" stroke-width=".8"/>
    ${texto('Fecha', 95, 13, '#6b593b', 592)}
    ${texto(`N.º ${numero}`, 47, 10, '#6b593b')}
  </svg>`;
}

// ── La pila ──
const pila = { hojas: 0, cola: [], corriendo: false };

function apilar(nombre, numero, pdf, datos) {
  pila.cola.push({ nombre, numero, pdf, datos });
  if (!pila.corriendo) soltar();
}

/** Suelta las hojas de a una: si llegan todas juntas (zipSync), igual se ve que cayeron de golpe */
async function soltar() {
  pila.corriendo = true;
  while (pila.cola.length) {
    const { nombre, numero, pdf, datos } = pila.cola.shift();
    const i = pila.hojas++;
    const hoja = document.createElement('button');
    hoja.type = 'button';
    hoja.className = 'hoja';
    hoja.setAttribute('aria-label', `Abrir el PDF de ${nombre}`);
    hoja.style.setProperty('--r', `${(Math.sin(i * 2.3) * 5).toFixed(1)}deg`);
    hoja.style.setProperty('--dx', `${Math.round(Math.cos(i * 1.7) * 16)}px`);
    hoja.style.setProperty('--dy', `${Math.round(Math.sin(i * 1.1) * 10 - Math.min(i, 12))}px`);
    hoja.innerHTML = vistaPrevia(nombre, numero, datos);
    hoja.addEventListener('click', () => window.open(URL.createObjectURL(pdf), '_blank'));
    $('#vacia').hidden = true;
    $('#pila').append(hoja);
    const hojas = $('#pila').querySelectorAll('.hoja');
    if (hojas.length > 10) hojas[0].remove();
    $('#cuenta').textContent = pila.hojas;
    await new Promise((r) => setTimeout(r, 70));
  }
  pila.corriendo = false;
}

function vaciarPila() {
  pila.hojas = 0;
  pila.cola = [];
  $('#pila').querySelectorAll('.hoja').forEach((h) => h.remove());
  $('#vacia').hidden = false;
  $('#cuenta').textContent = '0';
}

// ── El código de la ruta, según cómo llega el ZIP ──
const CODIGO = {
  junto: {
    titulo: 'La ruta · zipSync (paso 5)',
    lineas: [
      'const archivos = {};',
      'for await (const { archivo, pdf }',
      '    of certificados(formulario)) {',
      '  archivos[archivo] = [pdf, { level: 0 }];',
      '}',
      "archivos['LEEME.txt'] = strToU8(leeme(n));",
      '// recién aquí sale el primer byte:',
      "respuesta.attachment('certificados.zip')",
      '  .send(Buffer.from(zipSync(archivos)));',
    ],
    llega: 7,
  },
  partes: {
    titulo: 'La ruta · Zip por partes (paso 6)',
    lineas: [
      'const zip = new Zip((error, pedazo, final) => {',
      '  respuesta.write(pedazo);   // sale apenas está',
      '  if (final) respuesta.end();',
      '});',
      'for await (const { archivo, pdf }',
      '    of certificados(formulario)) {',
      '  const entrada = new ZipPassThrough(archivo);',
      '  zip.add(entrada);',
      '  entrada.push(pdf, true);',
      '}',
      'zip.end();',
    ],
    llega: 1,
  },
};

function colorear(linea) {
  return esc(linea)
    .replace(/(\/\/.*)$/, '\u0001$1\u0002')
    .replace(/('[^']*')/g, '<span class="cod-s">$1</span>')
    .replace(/\b(const|for|await|of|if|new)\b/g, '<span class="cod-k">$1</span>')
    .replace(/\b(\w+)\(/g, '<span class="cod-f">$1</span>(')
    .replace(/\b(\d+)\b/g, '<span class="cod-n">$1</span>')
    .replace(/\u0001(.*)\u0002/, (m, c) => `<span class="cod-c">${c.replace(/<[^>]+>/g, '')}</span>`);
}

function mostrarCodigo() {
  const c = CODIGO[modo()];
  $('#codigo-titulo').textContent = c.titulo;
  $('#codigo').innerHTML = c.lineas.map((l, i) => `<span class="ln" data-i="${i}">${colorear(l) || ' '}</span>`).join('');
}

function marcarLinea() {
  const ln = $(`#codigo .ln[data-i="${CODIGO[modo()].llega}"]`);
  ln?.classList.add('on');
  setTimeout(() => ln?.classList.remove('on'), 260);
}

const modo = () => new FormData($('#formulario')).get('modo');

// ── El servidor, visto desde /api/actividad ──
function pintarServidor(entrada) {
  if (!entrada) return;
  const log = $('#log');
  if (entrada.error) {
    log.innerHTML = `<li class="mal">${entrada.estado} · ${esc(entrada.error)}</li>`;
  } else if (!entrada.pdfs.length) {
    log.innerHTML = '<li class="nada">Preparando el logo y los nombres…</li>';
  } else {
    log.innerHTML = entrada.pdfs.slice().reverse().map((p) => `<li><span>${esc(p.archivo)}</span><span>${kb(p.bytes)}</span><em>${p.ms} ms</em></li>`).join('');
  }
  const m = entrada.memoria;
  if (m.length > 1) {
    const min = Math.min(...m) - 2;
    const max = Math.max(...m) + 2;
    $('#memoria').setAttribute('d', m.map((v, i) => `${i ? 'L' : 'M'}${(i / (m.length - 1)) * 300} ${50 - ((v - min) / (max - min)) * 46}`).join(''));
    $('#memoria-texto').textContent = `La memoria del proceso: de ${String(Math.min(...m)).replace('.', ',')} a ${String(Math.max(...m)).replace('.', ',')} MB${entrada.primerByte != null ? ` · el primer byte salió a los ${entrada.primerByte} ms` : ''}${entrada.ms != null ? ` de ${entrada.ms}` : ''}`;
  }
}

async function mirarServidor() {
  const ultima = (await actividad()).findLast((e) => e.ruta.startsWith('/api/certificados'));
  pintarServidor(ultima);
}

// ── Armar: el ZIP llega en pedazos; fflate lo abre mientras tanto ──
async function armar(evento) {
  evento.preventDefault();
  if (armando || !logo) return;
  const nombres = limpiar($('#nombres').value);
  const ruta = modo() === 'partes' ? '/api/certificados/por-partes' : '/api/certificados';
  const datosFormulario = new FormData($('#formulario'));
  const dia = new Date(`${datosFormulario.get('fecha')}T12:00:00Z`);
  const datos = {
    curso: String(datosFormulario.get('curso')).replace(/\s+/g, ' ').trim(),
    horas: Number(datosFormulario.get('horas')),
    instructor: String(datosFormulario.get('instructor')).replace(/\s+/g, ' ').trim(),
    fecha: Number.isNaN(dia.getTime()) ? '' : FECHA.format(dia),
    año: dia.getUTCFullYear(),
  };
  armando = true;
  $('#armar').disabled = true;
  vaciarPila();
  $('#bajar').hidden = true;
  $('#zip').classList.remove('listo');
  $('#log').innerHTML = '<li class="nada">Esperando al servidor…</li>';
  $('#cuenta-texto').textContent = `de ${nombres.length} certificados`;
  $('#zip-detalle').textContent = 'Esperando el primer byte…';
  $('#zip-primero').textContent = '';
  $('#pista').textContent = '';
  avisar('');
  const reloj = setInterval(mirarServidor, 200);
  const inicio = performance.now();
  const pedazos = [];
  let bytes = 0;
  let archivos = 0;
  try {
    const r = await enviar(ruta, formulario());
    const unzip = new Unzip();
    unzip.register(UnzipInflate);
    unzip.onfile = (f) => {
      const partes = [];
      f.ondata = (error, datosArchivo, final) => {
        if (error) throw error;
        partes.push(datosArchivo);
        if (!final) return;
        archivos++;
        if (!f.name.endsWith('.pdf')) return;
        const i = parseInt(f.name, 10) - 1;
        marcarLinea();
        apilar(nombres[i] ?? f.name, `${datos.año}-${String(i + 1).padStart(3, '0')}`, new Blob(partes, { type: 'application/pdf' }), datos);
      };
      f.start();
    };
    const lector = r.body.getReader();
    for (;;) {
      const { done, value } = await lector.read();
      if (done) break;
      if (!pedazos.length) $('#zip-primero').textContent = `El primer byte llegó a los ${Math.round(performance.now() - inicio)} ms`;
      pedazos.push(value);
      bytes += value.length;
      unzip.push(value);
      const parte = Math.min(1, archivos / (nombres.length + 1));
      $('#nivel').setAttribute('height', 190 * parte);
      $('#nivel').setAttribute('y', 230 - 190 * parte);
      $('#zip-peso').textContent = `certificados.zip · ${pesos(bytes)}`;
      $('#zip-detalle').textContent = `${archivos} archivos adentro`;
    }
    unzip.push(new Uint8Array(0), true);
    $('#nivel').setAttribute('height', 190);
    $('#nivel').setAttribute('y', 40);
    $('#zip-detalle').textContent = `${archivos} archivos: ${archivos - 1} PDF y el LEEME.txt · tardó ${Math.round(performance.now() - inicio)} ms`;
    const enlace = $('#bajar');
    if (enlace.href) URL.revokeObjectURL(enlace.href);
    enlace.href = URL.createObjectURL(new Blob(pedazos, { type: 'application/zip' }));
    enlace.hidden = false;
    $('#zip').classList.add('listo');
    $('#pista').textContent = 'Toca un certificado para abrir su PDF.';
  } catch (error) {
    avisar(error.message, !error.falta);
    $('#zip-detalle').textContent = 'No llegó el ZIP.';
  } finally {
    clearInterval(reloj);
    setTimeout(mirarServidor, 150);
    armando = false;
    $('#armar').disabled = false;
  }
}

async function verUno() {
  const nombre = limpiar($('#nombres').value)[0];
  if (!nombre || !logo) return avisar('Falta un nombre en la lista', true);
  const ventana = window.open('', '_blank');
  try {
    const r = await enviar('/api/certificado', formulario({ nombre }));
    const pdf = await r.blob();
    if (ventana) ventana.location = URL.createObjectURL(pdf);
    avisar(`El certificado de ${nombre}: ${kb(pdf.size)}, con su fuente incrustada.`);
  } catch (error) {
    ventana?.close();
    avisar(error.message, !error.falta);
  }
}

// ── Arranque ──
$('#nombres').value = NOMBRES.join('\n');
contar();
mostrarCodigo();
$('#nombres').addEventListener('input', contar);
$('#formulario').addEventListener('submit', armar);
$('#formulario').addEventListener('change', (e) => {
  if (e.target.name === 'modo') mostrarCodigo();
});
$('#uno').addEventListener('click', verUno);
$('#subir').addEventListener('change', (e) => {
  const archivo = e.target.files[0];
  if (archivo) usarLogo(archivo);
});
await document.fonts.load('italic 600 40px "Cormorant Garamond"');
await document.fonts.load('400 20px "Cormorant Garamond"');
const ejemplo = await fetch('ejemplo/logo-taller.jpg');
usarLogo(new File([await ejemplo.blob()], 'logo-taller.jpg', { type: 'image/jpeg' }));
mirarServidor();
