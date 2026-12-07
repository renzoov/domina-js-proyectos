// Pruebas del importador de contactos, una por paso.
// Las corre herramientas/proyectos.mjs (en el repositorio de domina-js): arma con Vite los archivos
// tal como quedan después de cada paso y prueba lo armado. Hay dos clases de pruebas:
//   - con «donde: 'node'», en Node: corren Vitest en la carpeta del paso, como lo harías tú;
//   - sin «donde», en la página (código que se evalúa en ella, todas en la misma página, en orden).

import { spawn } from 'node:child_process';
import { join } from 'node:path';

/** Corre Vitest en la carpeta del paso; resuelve true si todas las pruebas pasan */
const vitest = (dir, ...args) => new Promise((listo) => {
  const hijo = spawn(process.execPath, [join(dir, 'node_modules', 'vitest', 'vitest.mjs'), 'run', ...args], { cwd: dir, stdio: 'ignore' });
  hijo.on('exit', (codigo) => listo(codigo === 0));
  hijo.on('error', () => listo(false));
});

/** Espera (dentro de la página) hasta que la condición se cumpla, o hasta 5 segundos */
const esperarHasta = (condicion) => `await (async () => {
  for (let i = 0; i < 100; i++) {
    try { if (${condicion}) return; } catch {}
    await new Promise((r) => setTimeout(r, 50));
  }
})();`;

const texto = (sel) => `document.querySelector('${sel}')?.textContent.trim()`;
const socio = (nombre) => `[...document.querySelectorAll('#lista .socio')].find((b) => b.querySelector('b').textContent === '${nombre}')`;
const leido = `${texto('#cuantos')}?.endsWith(' socios')`;

export const pruebas = [
  {
    paso: 1,
    donde: 'node',
    que: 'el esquema limpia una fila buena y no deja pasar un 31 de febrero (Vitest)',
    codigo: async (_base, dir) => vitest(dir, 'src/esquema.test.ts', '-t', 'paso 1'),
  },
  {
    paso: 2,
    donde: 'node',
    que: 'revisar() dice qué campo está mal y por qué (Vitest)',
    codigo: async (_base, dir) => vitest(dir, 'src/esquema.test.ts', '-t', 'paso 2'),
  },
  {
    paso: 3,
    donde: 'node',
    que: 'los ids: un v4 al azar y un v7 que trae la hora (Vitest)',
    codigo: async (_base, dir) => vitest(dir, 'src/ids.test.ts'),
  },
  {
    paso: 4,
    donde: 'node',
    que: 'Papa Parse lee el CSV por partes, con comillas y títulos distintos (Vitest)',
    codigo: async (_base, dir) => vitest(dir, 'src/lector.test.ts'),
  },
  {
    paso: 5,
    donde: 'node',
    que: 'las filas se crean con su id y se cuentan (Vitest)',
    codigo: async (_base, dir) => vitest(dir, 'src/socios.test.ts', '-t', 'paso 5'),
  },
  {
    paso: 6,
    que: 'al abrir, la lista muestra los 2.384 socios del ejemplo, con su foto o su error, y el anillo llega al final',
    codigo: `(async () => {
      ${esperarHasta(leido)}
      const botones = document.querySelectorAll('#lista .socio');
      const valeria = ${socio('Valeria Rojas')};
      const [hechas, partes] = ${texto('#partes')}.split(' / ').map(Number);
      const ok = botones.length === 2384 && ${texto('#cuantos')} === '2.384 de 2.384 socios'
        && valeria?.classList.contains('mal') && valeria.querySelector('.txt span').textContent === 'El correo tiene más de una @'
        && ${socio('Lucía Quispe')}?.querySelector('img')?.getAttribute('src') === 'fotos/lucia-quispe.jpg'
        && !${socio('Lucía Quispe')}.classList.contains('mal')
        && partes > 10 && hechas === partes;
      if (!ok) return false;
      ${socio('Mateo Huamán')}.click();
      return ${socio('Mateo Huamán')}.getAttribute('aria-current') === 'true';
    })()`,
  },
  {
    paso: 7,
    que: 'los filtros cuentan (43 con errores, 21 de correo) y filtran; la búsqueda no mira las tildes',
    codigo: `(async () => {
      ${esperarHasta(leido)}
      const cuantos = () => document.querySelectorAll('#lista .socio').length;
      const ok1 = ${texto('#n-errores')} === '43' && ${texto('#n-listas')} === '2.341' && ${texto('#n-correo')} === '21' && ${texto('#n-telefono')} === '14' && ${texto('#n-fecha')} === '8';
      document.querySelector('[data-filtro="errores"]').click();
      const ok2 = cuantos() === 43 && document.querySelector('[data-filtro="errores"]').getAttribute('aria-pressed') === 'true';
      document.querySelector('[data-filtro="fecha"]').click();
      const ok3 = cuantos() === 8;
      document.querySelector('[data-filtro="todas"]').click();
      const buscar = document.getElementById('buscar');
      buscar.value = 'nunez';
      buscar.dispatchEvent(new Event('input', { bubbles: true }));
      const ok4 = [...document.querySelectorAll('#lista .socio b')].some((b) => b.textContent === 'Gabriel Núñez') && [...document.querySelectorAll('#lista .socio')].every((b) => b.textContent.normalize('NFD').replace(/[^a-z@. ]/gi, '').toLowerCase().includes('nunez')) && cuantos() < 2384;
      buscar.value = '';
      buscar.dispatchEvent(new Event('input', { bubbles: true }));
      return ok1 && ok2 && ok3 && ok4 && cuantos() === 2384;
    })()`,
  },
  {
    paso: 8,
    que: 'al elegir un socio, su ficha marca el campo malo, la celda original y su id v7, con el foco en lo que hay que corregir',
    codigo: `(async () => {
      ${esperarHasta(leido)}
      ${socio('Joaquín Mendoza')}.click();
      const ficha = document.getElementById('ficha');
      const tel = ficha.querySelector('input[name="telefono"]');
      const id = ficha.querySelector('.id code').textContent;
      return ${texto('#ficha h2')} === 'Joaquín Mendoza'
        && tel.getAttribute('aria-invalid') === 'true' && tel.value === '98765'
        && document.getElementById(tel.getAttribute('aria-describedby')).textContent === 'Tiene 5 dígitos: un celular tiene 9'
        && ficha.querySelector('input[name="correo"]').getAttribute('aria-invalid') === null
        && ${texto('#ficha .original mark')} === '98765'
        && id[14] === '7' && document.activeElement === tel
        && ${socio('Joaquín Mendoza')}.getAttribute('aria-current') === 'true';
    })()`,
  },
  {
    paso: 9,
    que: 'corregir el teléfono deja la fila lista y salta al siguiente error; descartar la saca de las cuentas, y se puede deshacer',
    codigo: `(async () => {
      ${esperarHasta(leido)}
      ${socio('Joaquín Mendoza')}.click();
      const ficha = document.getElementById('ficha');
      ficha.querySelector('input[name="telefono"]').value = '9876';
      ficha.querySelector('[data-accion="guardar"]').click();
      const sigueMal = ${texto('#ficha h2')} === 'Joaquín Mendoza' && ${texto('#n-errores')} === '43';
      ficha.querySelector('input[name="telefono"]').value = '987 650 001';
      ficha.querySelector('[data-accion="guardar"]').click();
      const arreglado = ${texto('#n-errores')} === '42' && ${texto('#n-listas')} === '2.342'
        && !${socio('Joaquín Mendoza')}.classList.contains('mal') && ${texto('#ficha h2')} === 'Daniela Flores';
      ficha.querySelector('[data-accion="descartar"]').click();
      const descartada = ${texto('#n-todas')} === '2.383' && ${texto('#n-errores')} === '41' && !${socio('Daniela Flores')}
        && !document.getElementById('deshacer').hidden;
      document.getElementById('deshacer').click();
      return sigueMal && arreglado && descartada && ${texto('#n-todas')} === '2.384' && ${texto('#ficha h2')} === 'Daniela Flores';
    })()`,
  },
  {
    paso: 10,
    que: 'soltar otro CSV encima lo importa (con otros títulos de columna); soltar algo que no es CSV, no',
    codigo: `(async () => {
      ${esperarHasta(leido)}
      const app = document.getElementById('app');
      const soltar = (archivo) => {
        const dt = new DataTransfer();
        dt.items.add(archivo);
        app.dispatchEvent(new DragEvent('dragover', { dataTransfer: dt, bubbles: true, cancelable: true }));
        const marcada = app.classList.contains('encima');
        app.dispatchEvent(new DragEvent('drop', { dataTransfer: dt, bubbles: true, cancelable: true }));
        return marcada;
      };
      soltar(new File(['hola'], 'notas.txt', { type: 'text/plain' }));
      const rechazado = ${texto('#aviso-texto')} === '«notas.txt» no es un CSV' && ${texto('#archivo-nombre')} === 'socios.csv';
      const csv = 'nombre,email,celular,fecha_nacimiento\\n"Ríos, Ana",ana@x.pe,987 654 321,01/02/1990\\r\\nBeto Paz,beto@@x.pe,912345678,01/01/2000\\nCarla Díaz,carla@x.pe,912 345 678,29/02/2001\\n';
      const marcada = soltar(new File([csv], 'nuevos.csv', { type: 'text/csv' }));
      ${esperarHasta(`${texto('#cuantos')} === '3 de 3 socios'`)}
      return rechazado && marcada && !app.classList.contains('encima') && ${texto('#archivo-nombre')} === 'nuevos.csv'
        && ${texto('#cuantos')} === '3 de 3 socios' && ${texto('#n-errores')} === '2' && ${texto('#n-listas')} === '1';
    })()`,
  },
  {
    paso: 11,
    que: 'el botón baja el CSV limpio: solo las filas listas, con su id, el teléfono junto y la fecha ISO',
    codigo: `(async () => {
      ${esperarHasta(leido)}
      let blob = null;
      const original = URL.createObjectURL;
      URL.createObjectURL = (b) => { blob = b; return original.call(URL, b); };
      document.getElementById('exportar').click();
      URL.createObjectURL = original;
      if (!blob) return false;
      const bytes = new Uint8Array(await blob.arrayBuffer());
      const lineas = new TextDecoder().decode(bytes).split('\\n');
      const [id, ...resto] = lineas[1].split(',');
      return bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf
        && lineas[0] === 'id,nombre,correo,telefono,fecha_nacimiento,foto' && lineas.length === 2
        && id[14] === '7' && resto.join(',') === '"Ríos, Ana",ana@x.pe,987654321,1990-02-01,'
        && ${texto('#aviso-texto')}.startsWith('Bajaste nuevos-limpio.csv: 1 socio,');
    })()`,
  },
];
