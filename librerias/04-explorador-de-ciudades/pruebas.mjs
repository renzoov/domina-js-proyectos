// Pruebas del explorador de ciudades, una o dos por paso.
// Las corre herramientas/proyectos.mjs (en el repositorio de domina-js): arma con Vite los archivos
// tal como quedan después de cada paso y prueba lo armado. Hay dos clases de pruebas:
//   - con «donde: 'node'», en Node: corren Vitest en la carpeta del paso, o abren la página en otra
//     pestaña para recargarla;
//   - sin «donde», en la página (código que se evalúa en ella, todas en la misma página, en orden).

import { spawn } from 'node:child_process';
import { join } from 'node:path';

/** Corre Vitest en la carpeta del paso; resuelve true si todas las pruebas pasan */
const vitest = (dir, ...args) => new Promise((listo) => {
  const hijo = spawn(process.execPath, [join(dir, 'node_modules', 'vitest', 'vitest.mjs'), 'run', ...args], { cwd: dir, stdio: 'ignore' });
  hijo.on('exit', (codigo) => listo(codigo === 0));
  hijo.on('error', () => listo(false));
});

/** Espera (dentro de la página) hasta que la condición se cumpla, o hasta 3 segundos */
const esperarHasta = (condicion) => `await (async () => {
  for (let i = 0; i < 60; i++) {
    try { if (${condicion}) return; } catch {}
    await new Promise((r) => setTimeout(r, 50));
  }
})();`;

/** Escribe en el buscador como si fuera una persona: cambia el valor y avisa con un evento input */
const escribir = (texto) => `(() => {
  const campo = document.getElementById('buscar');
  campo.focus();
  campo.value = '${texto}';
  campo.dispatchEvent(new Event('input', { bubbles: true }));
})();`;
const tecla = (key) => `document.getElementById('buscar').dispatchEvent(new KeyboardEvent('keydown', { key: '${key}', bubbles: true, cancelable: true }));`;
const opciones = `[...document.querySelectorAll('#resultados .resultado')]`;
const chips = `[...document.querySelectorAll('#favoritas .chip')].map((c) => c.dataset.id).join(',')`;
const texto = (id) => `document.getElementById('${id}').textContent`;

export const pruebas = [
  {
    paso: 1,
    donde: 'node',
    que: '«barselona» encuentra Barcelona: Fuse.js, el parecido y las letras que coinciden (Vitest)',
    codigo: async (_base, dir) => vitest(dir, 'src/buscador.test.ts', '-t', 'paso 1\\)'),
  },
  {
    paso: 2,
    donde: 'node',
    que: 'tramos() corta el nombre en pedazos que coinciden y que no (Vitest)',
    codigo: async (_base, dir) => vitest(dir, 'src/buscador.test.ts', '-t', 'paso 2\\)'),
  },
  {
    paso: 3,
    donde: 'node',
    que: 'normalizar(), explicar() y coordenadas() (Vitest)',
    codigo: async (_base, dir) => vitest(dir, 'src/buscador.test.ts', '-t', 'paso 3\\)'),
  },
  {
    paso: 4,
    que: 'hay un mapa de Leaflet con las teselas de OpenStreetMap, su atribución y los botones de zoom',
    codigo: `(async () => {
      ${esperarHasta(`document.querySelector('#mapa .leaflet-tile')`)}
      const mapa = document.getElementById('mapa');
      return mapa.classList.contains('leaflet-container')
        && !!mapa.querySelector('.leaflet-tile[src^="https://tile.openstreetmap.org/3/"]')
        && mapa.querySelector('.leaflet-control-attribution').textContent.includes('OpenStreetMap')
        && !!mapa.querySelector('.leaflet-top.leaflet-right .leaflet-control-zoom');
    })()`,
  },
  {
    paso: 5,
    que: 'al escribir «barselona» aparecen 4 resultados, con las letras que coinciden marcadas, y el primero queda marcado',
    codigo: `(async () => {
      ${escribir('barselona')}
      const lista = ${opciones};
      const primero = lista[0];
      const campo = document.getElementById('buscar');
      const ok = lista.length === 4 && !document.getElementById('resultados').hidden
        && [...primero.querySelectorAll('mark')].map((m) => m.textContent).join('|') === 'Bar|elona'
        && primero.querySelector('u').textContent === 'c' && primero.querySelector('.pais').textContent === 'España'
        && primero.querySelector('.parecido').textContent === '83 %' && primero.getAttribute('aria-selected') === 'true'
        && lista[1].getAttribute('aria-selected') === 'false' && lista[1].dataset.id === 'barcelona-ve'
        && campo.getAttribute('aria-expanded') === 'true' && campo.getAttribute('aria-activedescendant') === 'op-barcelona';
      ${escribir('')}
      return ok && document.getElementById('resultados').hidden && campo.getAttribute('aria-expanded') === 'false';
    })()`,
  },
  {
    paso: 6,
    que: 'con las flechas y Enter se elige Barcelona: la lista se cierra, aparece la ficha con la nota, y el mapa la marca',
    codigo: `(async () => {
      ${escribir('lima')}
      ${tecla('Escape')}
      const cerro = document.getElementById('resultados').hidden;
      ${escribir('barselona')}
      ${tecla('ArrowDown')}
      const campo = document.getElementById('buscar');
      const bajo = campo.getAttribute('aria-activedescendant') === 'op-barcelona-ve';
      ${tecla('ArrowUp')}
      ${tecla('Enter')}
      ${esperarHasta(`document.querySelector('#mapa .pin.elegida span').textContent === 'Barcelona'`)}
      return cerro && bajo && document.getElementById('resultados').hidden && !document.getElementById('ficha').hidden
        && ${texto('ficha-nombre')} === 'Barcelona' && ${texto('ficha-datos')} === 'España · 41,39° N · 2,17° E'
        && ${texto('nota')} === 'Escribiste una «s» donde va una «c», y Fuse.js igual la encontró.'
        && document.querySelectorAll('#mapa .pin.elegida').length === 1;
    })()`,
  },
  {
    paso: 7,
    donde: 'node',
    que: 'abrir(), listar(), guardar() y quitar() con IndexedDB, y las favoritas iniciales una sola vez (Vitest)',
    codigo: async (_base, dir) => vitest(dir, 'src/favoritas.test.ts', '-t', 'paso 7\\)'),
  },
  {
    paso: 8,
    que: 'las 4 favoritas iniciales están abajo y en el mapa; «Guardar» agrega Barcelona, y la × la quita',
    codigo: `(async () => {
      ${esperarHasta(`${chips} === 'lima,cusco,kioto,lisboa'`)}
      const ok1 = ${chips} === 'lima,cusco,kioto,lisboa' && document.querySelectorAll('#mapa .pin.favorita').length === 4
        && document.querySelector('#favoritas .quitar').getAttribute('aria-label') === 'Quitar Lima de las favoritas';
      ${escribir('barselona')}
      ${tecla('Enter')}
      const guardar = document.getElementById('guardar');
      const ok2 = guardar.getAttribute('aria-pressed') === 'false';
      guardar.click();
      ${esperarHasta(`${chips}.endsWith(',barcelona')`)}
      const ok3 = guardar.getAttribute('aria-pressed') === 'true' && guardar.textContent.trim() === 'Guardada'
        && document.querySelectorAll('#mapa .pin.favorita').length === 5;
      document.querySelector('#favoritas .chip[data-id="barcelona"] .quitar').click();
      ${esperarHasta(`${chips} === 'lima,cusco,kioto,lisboa'`)}
      return ok1 && ok2 && ok3 && ${chips} === 'lima,cusco,kioto,lisboa' && guardar.getAttribute('aria-pressed') === 'false';
    })()`,
  },
  {
    paso: 8,
    donde: 'node',
    que: 'lo guardado sigue ahí después de recargar la página',
    codigo: async (base, _dir, contexto) => {
      const p = await contexto.newPage();
      try {
        await p.goto(`${base}/index.html`);
        await p.waitForFunction(() => document.querySelectorAll('#favoritas .chip').length >= 4);
        await p.fill('#buscar', 'medelin');
        await p.keyboard.press('Enter');
        await p.click('#guardar');
        await p.waitForFunction(() => document.querySelector('#favoritas .chip:last-child')?.dataset.id === 'medellin');
        await p.reload();
        await p.waitForFunction(() => document.querySelectorAll('#favoritas .chip').length >= 5, null, { timeout: 3000 });
        const ids = await p.locator('#favoritas .chip').evaluateAll((cs) => cs.map((c) => c.dataset.id));
        await p.click('#favoritas .chip[data-id="medellin"] .quitar');
        await p.waitForFunction(() => !document.querySelector('#favoritas .chip[data-id="medellin"]'));
        return ids.at(-1) === 'medellin';
      } finally {
        await p.close();
      }
    },
  },
  {
    paso: 9,
    que: '«Bajo el capó» muestra la última búsqueda de Fuse.js y la última operación de idb, con lo que tardaron',
    codigo: `(async () => {
      ${esperarHasta(`document.querySelectorAll('#favoritas .chip').length >= 4`)}
      // Al abrir, dice cuántas leyó (o, si otra prueba ya guardó o quitó alguna, lo último que hizo)
      const inicial = ['db.getAllFromIndex(', 'db.put(', 'db.delete('].some((c) => ${texto('capo-idb-codigo')}.startsWith(c));
      ${escribir('kyoto')}
      const ok = ${texto('capo-fuse-codigo')} === "fuse.search('kyoto')" && /^\\d+ resultados? · [\\d,]+ ms$/.test(${texto('capo-fuse-dato')});
      ${tecla('Enter')}
      document.getElementById('guardar').click(); // Kioto ya era favorita: la quita
      ${esperarHasta(`${texto('capo-idb-codigo')} === "db.delete('favoritas', 'kioto')"`)}
      const quito = ${texto('capo-idb-codigo')} === "db.delete('favoritas', 'kioto')";
      document.getElementById('guardar').click(); // y la vuelve a guardar
      ${esperarHasta(`${texto('capo-idb-codigo')}.startsWith('db.put')`)}
      const puso = ${texto('capo-idb-codigo')} === "db.put('favoritas', { id: 'kioto', … })";
      return inicial && ok && quito && puso && /^\\d+ favoritas? · [\\d,]+ ms$/.test(${texto('capo-idb-dato')});
    })()`,
  },
  {
    paso: 10,
    donde: 'node',
    que: 'los tres umbrales, y leerTolerancia() desconfía de lo guardado (Vitest)',
    codigo: async (_base, dir) => vitest(dir, 'src/buscador.test.ts', '-t', 'paso 10\\)'),
  },
  {
    paso: 10,
    que: 'con poca tolerancia, «barselona» no encuentra nada; con algo, vuelven los 4; la elección queda en localStorage',
    codigo: `(async () => {
      const elegir = (id) => { const r = document.getElementById(id); r.checked = true; r.dispatchEvent(new Event('change', { bubbles: true })); };
      ${escribir('barselona')}
      elegir('tol-estricta');
      const ok1 = ${opciones}.length === 0 && localStorage.getItem('explorador-tolerancia') === 'estricta';
      elegir('tol-generosa');
      const ok2 = ${opciones}.length === 5;
      elegir('tol-normal');
      const ok3 = ${opciones}.length === 4 && localStorage.getItem('explorador-tolerancia') === 'normal';
      ${escribir('')}
      return ok1 && ok2 && ok3;
    })()`,
  },
];
