// Pruebas de «Pruebas sin internet», una por paso.
// Las corre herramientas/proyectos.mjs (en el repositorio de domina-js): arma con Vite los archivos
// tal como quedan después de cada paso y prueba lo armado. Hay dos clases de pruebas:
//   - con «donde: 'node'», en Node: corren Vitest en la carpeta del paso (los handlers, el servidor de
//     mentira, las pruebas de la API y las del panel);
//   - sin «donde», en la página (código que se evalúa en ella, todas en la misma página, en orden).
// La del paso 7 pide el pronóstico de verdad (todavía no hay MSW en la página): necesita internet. Desde
// el paso 9, contesta MSW, con los datos guardados de Cusco.

import { spawn } from 'node:child_process';
import { readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

/**
 * Corre Vitest en la carpeta del paso; resuelve true si todas las pruebas pasan y hay al menos una.
 * Con -t y ninguna prueba que coincida, Vitest termina bien: por eso se cuentan, con el reporte en JSON
 */
let corridas = 0;
const vitest = (dir, ...args) => new Promise((listo) => {
  const reporte = join(tmpdir(), `vitest-${process.pid}-${++corridas}.json`);
  const hijo = spawn(process.execPath, [join(dir, 'node_modules', 'vitest', 'vitest.mjs'), 'run', '--reporter=json', `--outputFile=${reporte}`, ...args], { cwd: dir, stdio: 'ignore' });
  hijo.on('exit', (codigo) => {
    try {
      const { numPassedTests, success } = JSON.parse(readFileSync(reporte, 'utf8'));
      listo(codigo === 0 && success && numPassedTests > 0);
    } catch {
      listo(false);
    } finally {
      rmSync(reporte, { force: true });
    }
  });
  hijo.on('error', () => listo(false));
});

/** Espera (dentro de la página) hasta que la condición se cumpla, o hasta 8 segundos */
const esperarHasta = (condicion) => `await (async () => {
  for (let i = 0; i < 160; i++) {
    try { if (${condicion}) return; } catch {}
    await new Promise((r) => setTimeout(r, 50));
  }
})();`;

const panel = `document.getElementById('panel')`;
const grafico = `${panel}.querySelector('canvas').getAttribute('aria-label')`;
const libre = `${panel}.getAttribute('aria-busy') === 'false'`;
/** Aprieta el botón del escenario con ese título */
const elegir = (titulo) => `[...document.querySelectorAll('#escenarios button')].find((b) => b.textContent.includes('${titulo}')).click();`;

export const pruebas = [
  {
    paso: 1,
    donde: 'node',
    que: 'el handler normal contesta 200 con el pronóstico guardado, a cualquier pedido a /v1/forecast (Vitest)',
    codigo: async (_base, dir) => vitest(dir, 'src/mocks/handlers.test.ts', '-t', 'paso 1\\)'),
  },
  {
    paso: 2,
    donde: 'node',
    que: 'los handlers de error: 400 con el motivo, 500 sin cuerpo y sin red (Vitest)',
    codigo: async (_base, dir) => vitest(dir, 'src/mocks/handlers.test.ts', '-t', 'paso 2\\)'),
  },
  {
    paso: 3,
    donde: 'node',
    que: 'lento tarda, vacío contesta sin días y ESCENARIOS tiene los seis en orden (Vitest)',
    codigo: async (_base, dir) => vitest(dir, 'src/mocks/handlers.test.ts', '-t', 'paso 3\\)'),
  },
  {
    paso: 4,
    donde: 'node',
    que: 'con setupServer, fetch recibe lo de MSW, servidor.use() cambia el escenario y nada sale a internet (Vitest)',
    codigo: async (_base, dir) => vitest(dir, 'src/mocks/handlers.test.ts', '-t', 'paso 4\\)'),
  },
  {
    paso: 5,
    donde: 'node',
    que: 'api.test.ts: fetch y axios con la respuesta normal, el 400, el 500 y sin red (Vitest)',
    codigo: async (_base, dir) => vitest(dir, 'src/api.test.ts', '-t', 'paso 5\\)'),
  },
  {
    paso: 6,
    donde: 'node',
    que: 'api.test.ts: el tiempo máximo, los datos vacíos y lo que se pidió (Vitest)',
    codigo: async (_base, dir) => vitest(dir, 'src/api.test.ts', '-t', 'paso 6\\)'),
  },
  {
    paso: 7,
    que: 'el panel de Cusco contesta «¿Llevo paraguas?» con el pronóstico de verdad, y el gráfico dice los 7 números',
    codigo: `(async () => {
      ${esperarHasta(`${libre} && ${grafico}?.startsWith('Cusco:')`)}
      const numeros = ${grafico}.match(/: ([\\d, ]+) %\\.$/)?.[1].split(', ') ?? [];
      return /^Cusco: probabilidad de lluvia de \\S+ \\d+ a \\S+ \\d+: /.test(${grafico})
        && numeros.length === 7 && numeros.every((n) => +n >= 0 && +n <= 100)
        && ${panel}.querySelector('.veredicto strong').textContent.endsWith(':')
        && ${panel}.querySelectorAll('.dias li').length === 7
        && ${panel}.dataset.estado === 'datos';
    })()`,
  },
  {
    paso: 8,
    donde: 'node',
    que: 'panel.test.ts: el panel en cada escenario, con Testing Library en jsdom (Vitest)',
    codigo: async (_base, dir) => vitest(dir, 'src/panel.test.ts', '-t', 'paso 8\\)'),
  },
  {
    paso: 9,
    que: 'en la página contesta MSW: el Service Worker está activo y el panel muestra los datos guardados de Cusco',
    codigo: `(async () => {
      ${esperarHasta(`${libre} && ${grafico}?.includes('100, 100, 51, 69, 69, 63, 51 %')`)}
      const registros = await navigator.serviceWorker.getRegistrations();
      return registros.some((r) => r.active?.scriptURL.endsWith('/mockServiceWorker.js'))
        && !!navigator.serviceWorker.controller
        && ${grafico} === 'Cusco: probabilidad de lluvia de Lun 7 a Dom 13: 100, 100, 51, 69, 69, 63, 51 %.';
    })()`,
  },
  {
    paso: 10,
    que: 'los escenarios: el 400 avisa con su motivo y su código, vacío dice que no hay días, y el registro anota cada pedido como de MSW',
    codigo: `(async () => {
      ${esperarHasta(`document.querySelectorAll('#escenarios button').length === 6 && ${libre}`)}
      ${elegir('Pedido inválido')}
      ${esperarHasta(`${panel}.dataset.estado === 'error' && ${libre}`)}
      const aviso = ${panel}.querySelector('[role="alert"]')?.textContent ?? '';
      const apretado = document.querySelector('#escenarios [aria-pressed="true"]')?.textContent ?? '';
      const codigo = document.getElementById('codigo').textContent;
      const direccion = new URLSearchParams(location.search).get('escenario');
      ${elegir('Datos vacíos')}
      ${esperarHasta(`${panel}.dataset.estado === 'vacio' && ${libre}`)}
      const vacio = ${panel}.dataset.estado === 'vacio' && !${panel}.querySelector('[role="alert"]');
      ${elegir('Respuesta normal')}
      ${esperarHasta(`${panel}.dataset.estado === 'datos' && ${libre}`)}
      ${esperarHasta(`document.querySelectorAll('#registro li[data-estado]').length >= 3`)}
      const lineas = [...document.querySelectorAll('#registro li')].map((li) => li.textContent);
      return aviso.includes('El servidor contestó 400: Forecast days is invalid')
        && apretado.includes('Pedido inválido') && codigo.includes('status: 400') && direccion === 'invalido'
        && vacio && ${panel}.dataset.estado === 'datos'
        && lineas.length >= 3 && lineas.slice(0, 3).every((l) => l.includes('MSW')) && lineas.some((l) => l.includes('400'))
        && document.getElementById('cuenta').textContent.endsWith(': 0');
    })()`,
  },
];
