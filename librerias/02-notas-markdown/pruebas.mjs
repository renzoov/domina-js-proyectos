// Pruebas de las notas en Markdown, una por paso.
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

/** Espera (dentro de la página) hasta que la condición se cumpla, o hasta 3 segundos */
const esperarHasta = (condicion) => `await (async () => {
  for (let i = 0; i < 60; i++) {
    try { if (${condicion}) return; } catch {}
    await new Promise((r) => setTimeout(r, 50));
  }
})();`;

const abrir = (id) => `document.querySelector('#notas [data-id="${id}"]').click();`;
const modo = (m) => `document.querySelector('#modos [data-modo="${m}"]').click();`;
const escribir = (texto) => `(() => { const t = document.getElementById('texto'); t.value = ${JSON.stringify(texto)}; t.dispatchEvent(new Event('input', { bubbles: true })); })();`;
const compu = `document.getElementById('pagina-compu')`;
const tele = `document.getElementById('pagina-tele')`;

export const pruebas = [
  {
    paso: 1,
    donde: 'node',
    que: 'el título de una nota, su dirección y las tres notas de ejemplo (Vitest)',
    codigo: async (_base, dir) => vitest(dir, 'src/notas.test.ts', '-t', 'paso 1'),
  },
  {
    paso: 2,
    donde: 'node',
    que: 'marked convierte el Markdown, con tablas y casillas, y deja pasar el HTML de la trampa (Vitest)',
    codigo: async (_base, dir) => vitest(dir, 'src/convertir.test.ts', '-t', 'paso 2'),
  },
  {
    paso: 3,
    donde: 'node',
    que: 'DOMPurify le quita a la trampa el script, el onerror, el onclick y el javascript:, y dice qué quitó (Vitest)',
    codigo: async (_base, dir) => vitest(dir, 'src/convertir.test.ts', '-t', 'paso 3'),
  },
  {
    paso: 4,
    donde: 'node',
    que: 'el gancho marca dónde quitó algo y abre los enlaces de afuera en otra pestaña (Vitest)',
    codigo: async (_base, dir) => vitest(dir, 'src/convertir.test.ts', '-t', 'paso 4'),
  },
  {
    paso: 5,
    donde: 'node',
    que: 'armar() con DOMPurify, solo con marked y con el parser del 18 (Vitest)',
    codigo: async (_base, dir) => vitest(dir, 'src/convertir.test.ts', '-t', 'paso 5'),
  },
  {
    paso: 6,
    que: 'la nota de Arequipa se ve en la compu y en el teléfono, con su foto y su tabla, y cambia con cada tecla',
    codigo: `(async () => {
      ${esperarHasta(`${compu}.querySelector('h1')`)}
      const ok1 = ${compu}.querySelector('h1').textContent === 'Arequipa en dos días'
        && ${tele}.querySelector('h1').textContent === 'Arequipa en dos días'
        && ${compu}.querySelector('img').getAttribute('src') === 'fotos/arequipa.jpg'
        && ${compu}.querySelectorAll('table tbody tr').length === 2
        && document.getElementById('direccion').textContent === 'arequipa-en-dos-dias'
        && document.querySelectorAll('#notas [data-id]').length === 3
        && document.querySelector('#notas [aria-current="true"]').dataset.id === 'arequipa'
        && document.getElementById('resaltado').querySelector('.t-titulo')?.textContent === 'Arequipa en dos días';
      ${abrir('mercado')}
      const ok2 = ${tele}.querySelector('h1').textContent === 'Ceviche para el domingo' && ${compu}.querySelectorAll('input[type="checkbox"]').length === 5;
      ${escribir('# Probando\n\nCon **negrita**')}
      const ok3 = ${compu}.querySelector('h1').textContent === 'Probando' && ${tele}.querySelector('strong').textContent === 'negrita'
        && document.querySelector('#notas [aria-current="true"] b').textContent === 'Probando'
        && document.getElementById('direccion').textContent === 'probando';
      ${abrir('trampa')}
      const ok4 = !${compu}.querySelector('[onerror]') && !${compu}.querySelector('script') && ${compu}.querySelectorAll('img').length === 2;
      return ok1 && ok2 && ok3 && ok4;
    })()`,
  },
  {
    paso: 7,
    que: 'el informe dice qué quitó DOMPurify, la página lo marca, y los modos cambian la página y el informe',
    codigo: `(async () => {
      ${abrir('trampa')}
      ${modo('seguro')}
      const informe = document.getElementById('informe');
      const ok1 = informe.dataset.modo === 'seguro' && informe.querySelector('.informe-t').textContent === 'DOMPurify revisó la nota y quitó 4 cosas'
        && [...informe.querySelectorAll('li code')].some((c) => c.textContent === 'javascript:robar(document.cookie)')
        && ${compu}.querySelectorAll('.quitado').length === 3 && ${tele}.querySelector('.quitado').textContent === 'DOMPurify quitó onerror';
      ${modo('propio')}
      const ok2 = informe.dataset.modo === 'propio' && informe.querySelector('.informe-t').textContent === 'Tu parser del 18 quitó 4 cosas'
        && !${compu}.querySelector('.quitado') && document.querySelector('#modos [data-modo="propio"]').getAttribute('aria-pressed') === 'true';
      ${abrir('arequipa')}
      const ok3 = !${compu}.querySelector('table') && informe.querySelector('.informe-n').textContent.startsWith('No entiende tablas y direcciones sueltas');
      ${modo('marked')}
      const ok4 = informe.dataset.modo === 'marked' && !!${compu}.querySelector('table') && document.getElementById('app').dataset.modo === 'marked';
      ${modo('seguro')}
      return ok1 && ok2 && ok3 && ok4 && informe.querySelector('.informe-t').textContent === 'DOMPurify revisó la nota: no había nada peligroso';
    })()`,
  },
  {
    paso: 8,
    que: 'solo con marked, el onerror de la trampa corre y lee la cookie; al volver a DOMPurify, ya no',
    codigo: `(async () => {
      ${abrir('trampa')}
      ${modo('marked')}
      const robo = document.getElementById('robo');
      ${esperarHasta(`!robo.hidden`)}
      const ok1 = !robo.hidden && document.getElementById('robo-cookie').textContent.includes('sesion=ana-7f3a9c2e')
        && ${compu}.querySelector('img[onerror]') !== null;
      document.getElementById('proteger').click();
      const ok2 = robo.hidden && document.querySelector('#modos [data-modo="seguro"]').getAttribute('aria-pressed') === 'true';
      await new Promise((r) => setTimeout(r, 400));
      return ok1 && ok2 && robo.hidden;
    })()`,
  },
  {
    paso: 9,
    que: 'las notas se guardan en localStorage; una nota nueva aparece en la lista, y borrar se puede deshacer',
    codigo: `(async () => {
      ${abrir('arequipa')}
      ${escribir('# Arequipa en tres días')}
      const guardada = JSON.parse(localStorage.getItem('notas-markdown'));
      const ok1 = guardada.actual === 'arequipa' && guardada.notas.find((n) => n.id === 'arequipa').texto === '# Arequipa en tres días';
      document.getElementById('nueva').click();
      const ok2 = document.querySelectorAll('#notas [data-id]').length === 4 && ${compu}.querySelector('h1').textContent === 'Nota nueva'
        && document.activeElement === document.getElementById('texto');
      document.getElementById('borrar').click();
      const ok3 = document.querySelectorAll('#notas [data-id]').length === 3 && document.getElementById('aviso-texto').textContent === 'Borraste «Nota nueva»'
        && !document.getElementById('deshacer').hidden && JSON.parse(localStorage.getItem('notas-markdown')).notas.length === 3;
      document.getElementById('deshacer').click();
      const ok4 = document.querySelectorAll('#notas [data-id]').length === 4 && document.querySelector('#notas [aria-current="true"] b').textContent === 'Nota nueva';
      document.getElementById('borrar').click();
      return ok1 && ok2 && ok3 && ok4;
    })()`,
  },
  {
    paso: 10,
    que: '«Ver el código» muestra el HTML que llegó a la compu, con colores y los data-quitado en verde',
    codigo: `(async () => {
      ${abrir('trampa')}
      ${modo('seguro')}
      const boton = document.getElementById('ver-codigo');
      boton.click();
      const codigo = document.getElementById('codigo');
      const ok1 = !codigo.hidden && ${compu}.hidden && boton.getAttribute('aria-pressed') === 'true'
        && codigo.querySelectorAll('.t-quitado').length === 3 && codigo.textContent.includes('<h1>Me llegó por WhatsApp</h1>')
        && !codigo.querySelector('img');
      ${modo('marked')}
      const ok2 = [...codigo.querySelectorAll('.t-peligro')].some((s) => s.textContent.startsWith('onerror='));
      ${modo('seguro')}
      boton.click();
      return ok1 && ok2 && codigo.hidden && !${compu}.hidden;
    })()`,
  },
];
