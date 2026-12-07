// Pruebas del planificador del día, una o dos por paso.
// Las corre herramientas/proyectos.mjs (en el repositorio de domina-js): arma con Vite los archivos
// tal como quedan después de cada paso y prueba lo armado. Hay dos clases de pruebas:
//   - con «donde: 'node'», en Node: corren Vitest en la carpeta del paso, o abren la página en otra
//     pestaña para arrastrar con el mouse de verdad;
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

const ids = (momento) => `[...document.querySelectorAll('#lista-${momento} .tarea')].map((t) => t.dataset.id).join(',')`;
const tecla = (id, key) => `document.querySelector('.tarea[data-id="${id}"]').focus();
  document.querySelector('.tarea[data-id="${id}"]').dispatchEvent(new KeyboardEvent('keydown', { key: '${key}', altKey: true, bubbles: true, cancelable: true }));`;
const texto = (id) => `document.getElementById('${id}').textContent`;
const quieta = esperarHasta(`!document.getElementById('app').dataset.animando`);

export const pruebas = [
  {
    paso: 1,
    donde: 'node',
    que: 'el día de ejemplo, las horas escritas como 06:30 y copiar el día sin tocar el original (Vitest)',
    codigo: async (_base, dir) => vitest(dir, 'src/dia.test.ts', '-t', 'paso 1\\)'),
  },
  {
    paso: 2,
    donde: 'node',
    que: 'horario(): la hora pedida, el respiro de 15 minutos y lo que se pasa de su momento (Vitest)',
    codigo: async (_base, dir) => vitest(dir, 'src/dia.test.ts', '-t', 'paso 2\\)'),
  },
  {
    paso: 3,
    donde: 'node',
    que: 'mover() devuelve un día nuevo con la tarea en su lugar, y vecino() cruza de un momento a otro (Vitest)',
    codigo: async (_base, dir) => vitest(dir, 'src/dia.test.ts', '-t', 'paso 3\\)'),
  },
  {
    paso: 4,
    donde: 'node',
    que: 'de minutos a ángulos y puntos, el «d» de cada arco y las etiquetas separadas (Vitest)',
    codigo: async (_base, dir) => vitest(dir, 'src/reloj.test.ts', '-t', 'paso 4\\)'),
  },
  {
    paso: 5,
    que: 'las tres listas tienen sus tareas con su hora, y las fotos y la tarjeta dicen cuánto tiene cada momento',
    codigo: `(async () => {
      ${esperarHasta(`document.querySelectorAll('#lista-noche .tarea').length === 3`)}
      const primera = document.querySelector('#lista-manana .tarea');
      return ${ids('manana')} === 'correr,correos,dentista' && ${ids('noche')} === 'lentejas,plantas,leer'
        && primera.querySelector('b').textContent === 'Correr en el malecón' && primera.querySelector('small').textContent === '06:30 · 40 min'
        && primera.tabIndex === 0 && !!primera.querySelector('svg')
        && ${texto('cuenta-tarde')} === '3 tareas' && ${texto('foto-tarde')} === '3 tareas · 2 h 45'
        && ${texto('total-manana')} === '1 h 20' && ${texto('total-noche')} === '1 h 25';
    })()`,
  },
  {
    paso: 6,
    que: 'el reloj tiene un arco y una etiqueta por tarea, los tres tramos y las horas, y el centro dice la hora',
    codigo: `(async () => {
      const reloj = document.getElementById('reloj');
      ${esperarHasta(`reloj.querySelectorAll('.arco').length === 9`)}
      const correr = reloj.querySelector('.arco[data-id="correr"]');
      return reloj.querySelectorAll('.arco').length === 9 && reloj.querySelectorAll('.etq').length === 9
        && reloj.querySelectorAll('.tramo').length === 3 && reloj.querySelectorAll('.hr').length === 8
        && correr.dataset.momento === 'manana' && /^M[\\d.]+ [\\d.]+ A226 226 0 0 1 /.test(correr.getAttribute('d'))
        && reloj.querySelector('.etq[data-id="plantas"]').textContent === 'Regar las plantas'
        && reloj.querySelector('title') !== null && reloj.querySelector('.ahora') !== null
        && /^\\d\\d:\\d\\d$/.test(${texto('ahora')}) && ${texto('parte')}.startsWith('de la ')
        && ${texto('siguiente-texto')} !== '';
    })()`,
  },
  {
    paso: 7,
    que: 'con Alt + ↑, «Regar las plantas» sube dentro de la noche y después pasa a la tarde, donde se pasa de las 18:00',
    codigo: `(async () => {
      ${quieta}
      ${tecla('plantas', 'ArrowUp')}
      const ok1 = ${ids('noche')} === 'plantas,lentejas,leer';
      ${tecla('plantas', 'ArrowUp')}
      const plantas = document.querySelector('.tarea[data-id="plantas"]');
      const ok2 = ${ids('tarde')} === 'almuerzo,ingles,pan,plantas' && ${ids('noche')} === 'lentejas,leer'
        && plantas.classList.contains('pasada') && plantas.querySelector('small').textContent === '18:00 · 10 min · se pasa'
        && document.activeElement === plantas && ${texto('cuenta-noche')} === '2 tareas'
        && document.querySelector('#reloj .arco[data-id="plantas"]').dataset.momento === 'tarde';
      ${tecla('correr', 'ArrowUp')}
      ${tecla('correr', 'ArrowLeft')}
      return ok1 && ok2 && ${ids('manana')} === 'correr,correos,dentista';
    })()`,
  },
  {
    paso: 7,
    donde: 'node',
    que: 'con el mouse, SortableJS lleva «Comprar pan» de la tarde a la noche, y su hora cambia',
    codigo: async (base, _dir, contexto) => {
      const p = await contexto.newPage();
      try {
        await p.setViewportSize({ width: 1440, height: 1000 });
        await p.addInitScript(() => localStorage.clear()); // empieza con el día de ejemplo
        await p.goto(`${base}/index.html`);
        await p.waitForFunction(() => document.querySelectorAll('#lista-noche .tarea').length === 3 && !document.getElementById('app').dataset.animando);
        const de = await p.locator('.tarea[data-id="pan"]').boundingBox();
        const a = await p.locator('.tarea[data-id="lentejas"]').boundingBox();
        await p.mouse.move(de.x + 40, de.y + 20);
        await p.mouse.down();
        await p.mouse.move(de.x + 50, de.y + 40, { steps: 5 });
        await p.mouse.move(a.x + 50, a.y + 10, { steps: 15 });
        await p.waitForTimeout(250);
        await p.mouse.up();
        await p.waitForTimeout(300);
        const noche = await p.locator('#lista-noche .tarea').evaluateAll((ts) => ts.map((t) => t.dataset.id).join(','));
        const tarde = await p.locator('#lista-tarde .tarea').evaluateAll((ts) => ts.map((t) => t.dataset.id).join(','));
        const hora = await p.locator('.tarea[data-id="pan"] small').textContent();
        // Dónde cae exactamente depende de dónde se suelta: basta con que haya cambiado de momento y de hora
        return noche.split(',').includes('pan') && noche.split(',').length === 4 && tarde === 'almuerzo,ingles' && hora !== '17:30 · 15 min';
      } finally {
        await p.close();
      }
    },
  },
  {
    paso: 8,
    que: '«Repetir la entrada» corre la línea de tiempo de GSAP: #app tiene data-animando mientras dura, y las tareas terminan visibles',
    codigo: `(async () => {
      ${quieta}
      const app = document.getElementById('app');
      document.getElementById('repetir').click();
      const ok1 = app.dataset.animando === 'si';
      ${quieta}
      const tarea = document.querySelector('.tarea');
      return ok1 && !app.dataset.animando && tarea.style.opacity === '1' && tarea.style.visibility === 'inherit';
    })()`,
  },
  {
    paso: 9,
    que: 'al bajar «Revisar los correos», su arco viaja de las 08:00 a las 10:55 y el registro cuenta lo que hizo cada librería',
    codigo: `(async () => {
      ${quieta}
      ${tecla('correos', 'ArrowDown')}
      const arco = () => document.querySelector('#reloj .arco[data-id="correos"]').getAttribute('d');
      await new Promise((r) => setTimeout(r, 120));
      const enCamino = arco();
      await new Promise((r) => setTimeout(r, 1200));
      const registro = [...document.querySelectorAll('#registro li')].map((li) => li.textContent);
      return enCamino !== arco() && !document.querySelector('#registro .vacio')
        && registro[0] === 'GSAP llevó su arco de las 08:00 a las 10:55 en 0,9 s.'
        && registro[1] === 'El teclado movió «Revisar los correos» dentro de la mañana, al lugar 3.'
        && ${ids('manana')} === 'correr,dentista,correos';
    })()`,
  },
  {
    paso: 10,
    donde: 'node',
    que: 'cargar() y guardar() con un almacén falso, y tareaNueva() (Vitest)',
    codigo: async (_base, dir) => vitest(dir, 'src/dia.test.ts', '-t', 'paso 10\\)'),
  },
  {
    paso: 10,
    que: 'una tarea nueva cae al final de la noche y el día se guarda en localStorage; «Volver al día de ejemplo» lo deja como al principio',
    codigo: `(async () => {
      ${quieta}
      document.getElementById('nueva-titulo').value = 'Pagar la luz';
      document.getElementById('nueva-minutos').value = '15';
      document.getElementById('nueva-momento').value = 'noche';
      document.getElementById('nueva').requestSubmit();
      const ultima = document.querySelector('#lista-noche .tarea:last-child');
      const guardado = JSON.parse(localStorage.getItem('planificador-del-dia'));
      const ok1 = ultima.querySelector('b').textContent === 'Pagar la luz' && guardado.noche.at(-1).titulo === 'Pagar la luz'
        && document.querySelector('#registro li').textContent.startsWith('Nueva «Pagar la luz» quedó en la noche, a las ')
        && document.getElementById('nueva-titulo').value === '' && document.activeElement.id === 'nueva-titulo';
      document.getElementById('reiniciar').click();
      const ok2 = ${ids('noche')} === 'lentejas,plantas,leer' && JSON.parse(localStorage.getItem('planificador-del-dia')).noche.length === 3;
      return ok1 && ok2;
    })()`,
  },
];
