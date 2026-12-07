// Pruebas del panel del clima, una o dos por paso.
// Las corre herramientas/proyectos.mjs (en el repositorio de domina-js): arma con Vite los archivos
// tal como quedan después de cada paso y prueba lo armado. Hay dos clases de pruebas:
//   - con «donde: 'node'», en Node: corren Vitest en la carpeta del paso, o abren la página en otra
//     pestaña para recargarla;
//   - sin «donde», en la página (código que se evalúa en ella, todas en la misma página, en orden).
// Las de la página le piden el pronóstico de verdad a Open-Meteo: necesitan internet. Los números
// cambian cada día, así que no los miran: miran que la página diga lo mismo que los datos.

import { spawn } from 'node:child_process';
import { join } from 'node:path';

/** Corre Vitest en la carpeta del paso; resuelve true si todas las pruebas pasan */
const vitest = (dir, ...args) => new Promise((listo) => {
  const hijo = spawn(process.execPath, [join(dir, 'node_modules', 'vitest', 'vitest.mjs'), 'run', ...args], { cwd: dir, stdio: 'ignore' });
  hijo.on('exit', (codigo) => listo(codigo === 0));
  hijo.on('error', () => listo(false));
});

/** Espera (dentro de la página) hasta que la condición se cumpla, o hasta 8 segundos (va por internet) */
const esperarHasta = (condicion) => `await (async () => {
  for (let i = 0; i < 160; i++) {
    try { if (${condicion}) return; } catch {}
    await new Promise((r) => setTimeout(r, 50));
  }
})();`;

/** Cambia un select como una persona: el valor nuevo y el evento change */
const elegir = (id, valor) => `(() => {
  const s = document.getElementById('${id}');
  s.value = '${valor}';
  s.dispatchEvent(new Event('change', { bubbles: true }));
})();`;
/** Marca el radio de fetch o de axios */
const via = (cual) => `document.getElementById('via-${cual}').click();`;
const etiqueta = (id) => `document.getElementById('${id}').getAttribute('aria-label')`;
const texto = (id) => `document.getElementById('${id}').textContent`;
const libre = `document.getElementById('panel').getAttribute('aria-busy') === 'false'`;

export const pruebas = [
  {
    paso: 1,
    donde: 'node',
    que: 'parametros() arma la pregunta y aDias() junta la respuesta en días (Vitest)',
    codigo: async (_base, dir) => vitest(dir, 'src/clima.test.ts', '-t', 'paso 1\\)'),
  },
  {
    paso: 2,
    donde: 'node',
    que: 'etiqueta() escribe la fecha y veredicto() contesta «¿llevo paraguas?» (Vitest)',
    codigo: async (_base, dir) => vitest(dir, 'src/clima.test.ts', '-t', 'paso 2\\)'),
  },
  {
    paso: 3,
    donde: 'node',
    que: 'pedirConFetch(): la URL, res.ok, el tiempo máximo, cancelar y sin conexión (Vitest)',
    codigo: async (_base, dir) => vitest(dir, 'src/api.test.ts', '-t', 'paso 3\\)'),
  },
  {
    paso: 4,
    donde: 'node',
    que: 'pedirConAxios(): los params, el 400 que sí es error, el timeout y los interceptores (Vitest)',
    codigo: async (_base, dir) => vitest(dir, 'src/api.test.ts', '-t', 'paso 4\\)'),
  },
  {
    paso: 5,
    que: 'los dos gráficos de Chart.js muestran 7 días de Cusco y de Tokio, y están dibujados',
    codigo: `(async () => {
      ${esperarHasta(`${etiqueta('g-principal')}.startsWith('Cusco:') && ${etiqueta('g-comparar')}.startsWith('Tokio:')`)}
      const lienzo = document.getElementById('g-principal');
      const { data } = lienzo.getContext('2d').getImageData(0, 0, lienzo.width, lienzo.height);
      let pintados = 0;
      for (let i = 3; i < data.length; i += 4) if (data[i]) pintados++;
      const numeros = ${etiqueta('g-principal')}.match(/: ([\\d, ]+) %\\.$/)?.[1].split(', ') ?? [];
      return /^Cusco: probabilidad de lluvia de \\S+ \\d+ a \\S+ \\d+: /.test(${etiqueta('g-principal')})
        && numeros.length === 7 && numeros.every((n) => +n >= 0 && +n <= 100)
        && ${etiqueta('g-comparar')}.startsWith('Tokio: probabilidad de lluvia') && pintados > 2000;
    })()`,
  },
  {
    paso: 6,
    que: 'la lista tiene los 7 días del gráfico, marca los de lluvia probable, contesta la pregunta y hace llover',
    codigo: `(async () => {
      ${esperarHasta(`document.querySelectorAll('#dias li').length === 7`)}
      const filas = [...document.querySelectorAll('#dias li')];
      const numeros = filas.map((li) => parseInt(li.querySelector('em').textContent));
      const delGrafico = ${etiqueta('g-principal')}.match(/: ([\\d, ]+) %\\.$/)[1].split(', ').map(Number);
      const marcadas = filas.every((li, i) => li.classList.contains('si') === (numeros[i] >= 60) && li.style.getPropertyValue('--p') === numeros[i] + '%');
      const respuesta = document.getElementById('respuesta');
      const quePide = numeros[0] >= 60 ? 'si' : numeros[0] >= 30 ? 'quizas' : 'no';
      return numeros.join() === delGrafico.join() && marcadas && /^[A-ZÁÉ][a-záéí]{2} \\d+$/.test(filas[0].querySelector('b').textContent)
        && respuesta.dataset.respuesta === quePide && respuesta.querySelector('strong').textContent.endsWith(':')
        && document.querySelectorAll('#lluvia i').length === Math.round(numeros[0] * 0.8);
    })()`,
  },
  {
    paso: 7,
    donde: 'node',
    que: 'turnos: cada pedido nuevo cancela el anterior (Vitest)',
    codigo: async (_base, dir) => vitest(dir, 'src/api.test.ts', '-t', 'paso 7\\)'),
  },
  {
    paso: 7,
    que: 'al cambiar de ciudad dos veces seguidas, queda la última; y se puede cambiar la de comparar',
    codigo: `(async () => {
      const opciones = document.querySelectorAll('#ciudad option').length === 9 && document.getElementById('ciudad').value === 'cusco';
      ${elegir('ciudad', 'madrid')}
      ${elegir('ciudad', 'lima')}
      ${esperarHasta(`${libre} && ${etiqueta('g-principal')}.startsWith('Lima:')`)}
      await new Promise((r) => setTimeout(r, 1200));
      const lima = ${etiqueta('g-principal')}.startsWith('Lima:') && ${texto('t-principal')} === 'Lima';
      ${elegir('comparar', 'madrid')}
      ${esperarHasta(`${libre} && ${etiqueta('g-comparar')}.startsWith('Madrid:')`)}
      return opciones && lima && ${etiqueta('g-comparar')}.startsWith('Madrid:') && ${etiqueta('g-principal')}.startsWith('Lima:');
    })()`,
  },
  {
    paso: 8,
    que: 'con fetch o con axios, la misma URL y la misma respuesta; cambia la línea de código',
    codigo: `(async () => {
      ${via('fetch')}
      ${esperarHasta(`${libre} && ${texto('pet-codigo')}.startsWith('fetch(')`)}
      const conFetch = ${texto('pet-codigo')}.startsWith('fetch(url)') && /^200 · \\d+ ms$/.test(${texto('pet-dato')});
      const urlFetch = document.getElementById('pet-url').href;
      ${via('axios')}
      ${esperarHasta(`${libre} && ${texto('pet-codigo')}.startsWith('clima.get')`)}
      const urlAxios = document.getElementById('pet-url').href;
      return conFetch && ${texto('pet-codigo')} === "clima.get('/forecast', { params })"
        && /^200 · \\d+ ms$/.test(${texto('pet-dato')}) && urlAxios.includes('forecast_days=7')
        && decodeURIComponent(urlFetch) === decodeURIComponent(urlAxios);
    })()`,
  },
  {
    paso: 9,
    que: 'un 400 y un tiempo vencido, con fetch y con axios, apagan los gráficos con el mismo aviso; sin ensayo, vuelven',
    codigo: `(async () => {
      const aviso = (cual) => document.getElementById('aviso-' + cual);
      const dice = (cual) => aviso(cual).hidden ? '' : aviso(cual).querySelector('p').textContent;
      const MOTIVO = 'El servidor contestó 400: Forecast days is invalid. Allowed range 0 to 16. Given 30.';
      ${elegir('ensayo', 'dias')}
      ${esperarHasta(`dice('principal') === MOTIVO && dice('comparar') === MOTIVO`)}
      const conAxios = dice('principal') === MOTIVO && aviso('principal').closest('.tarjeta').classList.contains('apagada');
      ${via('fetch')}
      ${esperarHasta(`${libre} && ${texto('pet-codigo')}.startsWith('fetch(') && dice('principal') === MOTIVO`)}
      const conFetch = dice('principal') === MOTIVO && dice('comparar') === MOTIVO;
      ${elegir('ensayo', 'tiempo')}
      ${esperarHasta(`dice('principal').startsWith('Tardó')`)}
      const tiempoFetch = dice('principal') === 'Tardó más de 1 ms y se canceló.';
      ${via('axios')}
      ${esperarHasta(`${libre} && ${texto('pet-codigo')}.startsWith('clima.get')`)}
      ${esperarHasta(`dice('principal').startsWith('Tardó')`)}
      const tiempoAxios = dice('principal') === 'Tardó más de 1 ms y se canceló.';
      ${elegir('ensayo', 'ninguno')}
      ${esperarHasta(`aviso('principal').hidden && aviso('comparar').hidden`)}
      return conAxios && conFetch && tiempoFetch && tiempoAxios && aviso('principal').hidden && aviso('comparar').hidden
        && !document.querySelector('.tarjeta.apagada') && document.querySelectorAll('.reintentar').length === 2;
    })()`,
  },
  {
    paso: 10,
    donde: 'node',
    que: 'leerPreferencias() lee lo guardado y no confía en lo que no sirve (Vitest)',
    codigo: async (_base, dir) => vitest(dir, 'src/clima.test.ts', '-t', 'paso 10\\)'),
  },
  {
    paso: 10,
    que: 'lo que eliges queda guardado en localStorage como JSON',
    codigo: `(async () => {
      ${elegir('ciudad', 'bogota')}
      ${esperarHasta(`${libre} && ${etiqueta('g-principal')}.startsWith('Bogotá:')`)}
      const guardado = JSON.parse(localStorage.getItem('panel-del-clima') ?? 'null');
      return guardado?.ciudad === 'bogota' && guardado.comparar === document.getElementById('comparar').value
        && guardado.via === document.querySelector('#via input:checked').value;
    })()`,
  },
  {
    paso: 10,
    donde: 'node',
    que: 'al recargar la página, vuelven la ciudad, la de comparar y fetch',
    codigo: async (base, _dir, contexto) => {
      const p = await contexto.newPage();
      try {
        await p.goto(`${base}/index.html`);
        await p.waitForFunction(() => document.querySelectorAll('#ciudad option').length === 9);
        await p.selectOption('#ciudad', 'londres');
        await p.selectOption('#comparar', 'santiago');
        await p.click('label[for="via-fetch"]');
        await p.waitForFunction(() => JSON.parse(localStorage.getItem('panel-del-clima') ?? '{}').via === 'fetch');
        await p.reload();
        await p.waitForFunction(() => document.getElementById('g-principal').getAttribute('aria-label').startsWith('Londres:'), null, { timeout: 6000 });
        return (await p.inputValue('#ciudad')) === 'londres' && (await p.inputValue('#comparar')) === 'santiago'
          && (await p.isChecked('#via-fetch')) && (await p.textContent('#pet-codigo')).startsWith('fetch(');
      } finally {
        await p.close();
      }
    },
  },
];
