// Pruebas de Chamba, una (o dos) por paso.
// Las corre herramientas/proyectos.mjs (en el repositorio de domina-js): arma con Vite los archivos
// tal como quedan después de cada paso y prueba lo armado. Hay dos clases de pruebas:
//   - sin «donde», en la página (código que se evalúa en ella);
//   - con «donde: 'node'», en Node: reciben la dirección de la página, la carpeta del paso (para correr
//     tsc o Vitest ahí, como lo harías tú) y el contexto del navegador (para abrir otra pestaña).

import { spawn } from 'node:child_process';
import { join } from 'node:path';

/** Corre un comando de node_modules en la carpeta del paso; resuelve true si termina bien */
const correr = (dir, bin, args) => new Promise((listo) => {
  const hijo = spawn(process.execPath, [join(dir, 'node_modules', ...bin), ...args], { cwd: dir, stdio: 'ignore' });
  hijo.on('exit', (codigo) => listo(codigo === 0));
  hijo.on('error', () => listo(false));
});
const vitest = (dir, ...args) => correr(dir, ['vitest', 'vitest.mjs'], ['run', ...args]);

/** Espera (dentro de la página) hasta que la condición se cumpla, o hasta 2 segundos */
const esperarHasta = (condicion) => `await (async () => {
  for (let i = 0; i < 40; i++) {
    try { if (${condicion}) return; } catch {}
    await new Promise((r) => setTimeout(r, 50));
  }
})();`;

const fila = (columna) => `[...document.querySelectorAll('[data-columna="${columna}"] chamba-tarea')].map((t) => t.dataset.id)`;
const tarjeta = (id) => `document.querySelector('chamba-tarea[data-id="${id}"]')`;

export const pruebas = [
  {
    paso: 1,
    donde: 'node',
    que: 'los tipos existen: semilla.ts (que los usa) pasa la revisión de TypeScript',
    codigo: async (_base, dir) => {
      const { writeFileSync } = await import('node:fs');
      writeFileSync(join(dir, 'tsconfig.paso1.json'), JSON.stringify({ extends: './tsconfig.json', include: ['src/tipos.ts', 'src/semilla.ts'] }));
      return correr(dir, ['typescript', 'bin', 'tsc'], ['-p', 'tsconfig.paso1.json']);
    },
  },
  {
    paso: 2,
    donde: 'node',
    que: 'pasan las pruebas de Vitest de fechas.ts',
    codigo: async (_base, dir) => vitest(dir, 'src/fechas.test.ts'),
  },
  {
    paso: 3,
    que: '<chamba-tarea> es un elemento propio, y dibuja una tarea en Haciendo con sus días y su color',
    codigo: `(() => {
      const Clase = customElements.get('chamba-tarea');
      if (!Clase) return false;
      const t = new Clase();
      document.body.append(t);
      t.mostrar({ id: 'CH-099', titulo: '<b>Probar</b> la salsa', columna: 'haciendo', etiqueta: 'Comida', persona: 'ana', foto: null,
        lista: [{ texto: 'uno', hecho: true }, { texto: 'dos', hecho: false }], vence: null, movidaEn: Date.now() - 4 * 86400000 }, Date.now());
      const ok = t.tabIndex === 0 && t.classList.contains('ambar')
        && t.querySelector('.cab').textContent === 'CH-0994 días'
        && t.querySelector('.titulo').textContent === '<b>Probar</b> la salsa' && !t.querySelector('b')
        && t.querySelector('.pie').textContent.includes('1/2')
        && t.getAttribute('aria-label').includes('lleva 4 días en Haciendo');
      t.remove();
      return ok;
    })()`,
  },
  {
    paso: 4,
    que: 'pinta las cuatro filas de la feria, con sus números, y avisa que Haciendo está llena',
    codigo: `(() => {
      const cuenta = (c) => document.querySelector('[data-columna="' + c + '"] .cuenta').textContent;
      return ${fila('ideas')}.join() === 'CH-021,CH-022,CH-023'
        && ${fila('hacer')}.length === 4 && ${fila('hecho')}.length === 9
        && cuenta('hacer') === '4' && cuenta('haciendo') === '3'
        && document.querySelector('[data-columna="haciendo"]').classList.contains('llena')
        && ${tarjeta('CH-012')}.classList.contains('rojo')
        && document.querySelectorAll('#pestanas [data-tablero]').length === 2
        && document.getElementById('resumen').textContent === '19 tareas · faltan 7 días';
    })()`,
  },
  {
    paso: 5,
    que: 'al elegir una tarea, el panel muestra su detalle: cuánto lleva en Haciendo, quién la hace y su lista',
    codigo: `(async () => {
      ${tarjeta('CH-011')}.click();
      ${esperarHasta("document.querySelector('#panel h2')?.textContent === 'Probar la receta de anticuchos'")}
      const panel = document.getElementById('panel');
      return panel.querySelector('h2')?.textContent === 'Probar la receta de anticuchos'
        && panel.querySelector('.lleva b').textContent === '4 días'
        && panel.querySelector('.dl').textContent.includes('Lucho')
        && panel.querySelectorAll('input[type=checkbox]').length === 5
        && panel.querySelectorAll('input:checked').length === 3
        && ${tarjeta('CH-011')}.classList.contains('elegida');
    })()`,
  },
  {
    paso: 6,
    que: 'el botón del panel pasa la tarea a la fila siguiente, y Haciendo no acepta una cuarta',
    codigo: `(async () => {
      ${tarjeta('CH-021')}.click();
      ${esperarHasta("document.querySelector('#panel [data-accion=avanzar]')")}
      document.querySelector('#panel [data-accion=avanzar]').click();
      ${esperarHasta(`${fila('hacer')}.includes('CH-021')`)}
      const paso = ${fila('hacer')}.at(-1) === 'CH-021' && !${fila('ideas')}.includes('CH-021');
      document.querySelector('#panel [data-accion=avanzar]').click();
      ${esperarHasta("document.getElementById('aviso').textContent")}
      return paso && ${fila('hacer')}.includes('CH-021') && ${fila('haciendo')}.length === 3
        && document.getElementById('aviso').textContent.includes('Haciendo ya tiene 3 tareas');
    })()`,
  },
  {
    paso: 6,
    que: 'una tarea nueva se puede corregir con «Editar» (el mismo diálogo), y «Borrar» pide un segundo clic',
    codigo: `(async () => {
      const form = document.getElementById('form-nueva');
      const enviar = document.getElementById('enviar-nueva');
      document.getElementById('nueva').click();
      form.titulo.value = 'Comprar vasos mal escrito';
      form.requestSubmit(enviar);
      ${esperarHasta(`${fila('ideas')}[0] === 'CH-024'`)}
      ${tarjeta('CH-024')}.click();
      ${esperarHasta("document.querySelector('#panel [data-accion=editar]')")}
      document.querySelector('#panel [data-accion=editar]').click();
      const abierto = document.getElementById('dialogo-nueva').open && form.titulo.value === 'Comprar vasos mal escrito'
        && document.getElementById('dn-t').textContent === 'Editar CH-024' && enviar.textContent === 'Guardar cambios';
      form.titulo.value = 'Comprar vasos';
      form.vence.value = '2026-12-11';
      form.requestSubmit(enviar);
      ${esperarHasta("document.querySelector('#panel h2')?.textContent === 'Comprar vasos'")}
      const editada = ${tarjeta('CH-024')}.querySelector('.titulo').textContent === 'Comprar vasos'
        && document.querySelector('#panel .dl').textContent.includes('11 de diciembre')
        && ${fila('ideas')}[0] === 'CH-024';
      const borrar = () => document.querySelector('#panel [data-accion=borrar]');
      borrar().click();
      const pregunta = ${tarjeta('CH-024')} !== null && borrar().classList.contains('seguro');
      borrar().click();
      ${esperarHasta(`!${fila('ideas')}.includes('CH-024')`)}
      return abierto && editada && pregunta && !${fila('ideas')}.includes('CH-024')
        && document.getElementById('aviso').textContent === 'Borraste «Comprar vasos»'
        && document.getElementById('resumen').textContent.startsWith('19 tareas');
    })()`,
  },
  {
    paso: 7,
    que: 'cada cambio queda guardado en IndexedDB',
    codigo: `(async () => {
      ${tarjeta('CH-022')}.click();
      ${esperarHasta("document.querySelector('#panel [data-accion=avanzar]')")}
      document.querySelector('#panel [data-accion=avanzar]').click();
      await new Promise((r) => setTimeout(r, 300));
      const db = await new Promise((ok, no) => { const q = indexedDB.open('chamba'); q.onsuccess = () => ok(q.result); q.onerror = no; });
      const feria = await new Promise((ok, no) => { const q = db.transaction('tableros').objectStore('tableros').get('feria'); q.onsuccess = () => ok(q.result); q.onerror = no; });
      db.close();
      return feria.tareas.find((t) => t.id === 'CH-022').columna === 'hacer';
    })()`,
  },
  {
    paso: 8,
    que: 'arrastrar una tarjeta y soltarla en otra fila la mueve',
    codigo: `(async () => {
      const dt = new DataTransfer();
      ${tarjeta('CH-017')}.dispatchEvent(new DragEvent('dragstart', { bubbles: true, dataTransfer: dt }));
      const destino = document.querySelector('[data-columna="ideas"] .ped');
      destino.dispatchEvent(new DragEvent('dragover', { bubbles: true, cancelable: true, dataTransfer: dt, clientX: 5 }));
      destino.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: dt, clientX: 5 }));
      ${esperarHasta(`${fila('ideas')}[0] === 'CH-017'`)}
      return ${fila('ideas')}[0] === 'CH-017' && !${fila('hacer')}.includes('CH-017');
    })()`,
  },
  {
    paso: 9,
    que: 'con el teclado: Espacio toma la tarjeta, la flecha abajo la baja de fila y Espacio la suelta',
    codigo: `(async () => {
      const tecla = (key) => document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
      ${tarjeta('CH-023')}.focus();
      tecla(' ');
      const tomada = ${tarjeta('CH-023')}.classList.contains('tomada');
      tecla('ArrowDown');
      ${esperarHasta(`${fila('hacer')}.includes('CH-023')`)}
      const foco = document.activeElement?.dataset.id === 'CH-023';
      tecla(' ');
      return tomada && foco && ${fila('hacer')}.includes('CH-023')
        && !${tarjeta('CH-023')}.classList.contains('tomada')
        && document.getElementById('voz').textContent.includes('Soltaste');
    })()`,
  },
  {
    paso: 10,
    que: 'Deshacer devuelve el último cambio, y Rehacer lo vuelve a hacer',
    codigo: `(async () => {
      ${tarjeta('CH-016')}.click();
      ${esperarHasta("document.querySelector('#panel select')")}
      const select = document.querySelector('#panel select');
      select.value = 'ideas';
      select.dispatchEvent(new Event('change', { bubbles: true }));
      ${esperarHasta(`${fila('ideas')}.includes('CH-016')`)}
      const boton = document.getElementById('deshacer');
      if (boton.disabled) return false;
      boton.click();
      ${esperarHasta(`${fila('hacer')}.includes('CH-016')`)}
      const deshecho = ${fila('hacer')}.includes('CH-016') && !${fila('ideas')}.includes('CH-016');
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Z', ctrlKey: true, shiftKey: true, bubbles: true }));
      ${esperarHasta(`${fila('ideas')}.includes('CH-016')`)}
      return deshecho && ${fila('ideas')}.includes('CH-016');
    })()`,
  },
  {
    paso: 10,
    donde: 'node',
    que: 'pasan las pruebas de Vitest de mover y del historial',
    codigo: async (_base, dir) => vitest(dir, 'src/tablero.test.ts'),
  },
  {
    paso: 11,
    donde: 'node',
    que: 'con Chamba abierta en dos pestañas, lo que cambia en una aparece en la otra',
    codigo: async (base, _dir, contexto) => {
      const [una, otra] = [await contexto.newPage(), await contexto.newPage()];
      try {
        for (const p of [una, otra]) {
          await p.goto(`${base}/`);
          await p.click('[data-tablero="feria"]');
          await p.waitForSelector('chamba-tarea[data-id="CH-019"]');
        }
        await una.click('chamba-tarea[data-id="CH-019"]');
        await una.selectOption('#panel select', 'ideas');
        await otra.waitForSelector('[data-columna="ideas"] chamba-tarea[data-id="CH-019"]', { timeout: 2500 });
        return true;
      } finally {
        await una.close();
        await otra.close();
      }
    },
  },
  {
    paso: 12,
    que: 'importa un tablero desde un archivo .json, y rechaza uno roto con un aviso',
    codigo: `(async () => {
      const input = document.getElementById('importar');
      const subir = (texto) => {
        const dt = new DataTransfer();
        dt.items.add(new File([texto], 'casa.json', { type: 'application/json' }));
        input.files = dt.files;
        input.dispatchEvent(new Event('change', { bubbles: true }));
      };
      subir('{ esto no es json');
      ${esperarHasta("document.getElementById('aviso').textContent.includes('No se pudo importar')")}
      const rechazo = document.getElementById('aviso').textContent.includes('no es JSON');
      subir(JSON.stringify({ id: 'casa', nombre: 'Casa', fecha: '2026-12-20', siguiente: 2, tareas: [
        { id: 'CA-001', titulo: 'Pintar la sala', columna: 'hacer', etiqueta: 'Diseño', persona: 'diego', foto: null, lista: [], vence: null, movidaEn: Date.now() },
      ] }));
      ${esperarHasta("document.querySelector('#pestanas [aria-current=true]')?.textContent === 'Casa'")}
      return rechazo && document.querySelectorAll('#pestanas [data-tablero]').length === 3
        && document.querySelector('#pestanas [aria-current=true]').textContent === 'Casa'
        && ${fila('hacer')}.join() === 'CA-001';
    })()`,
  },
  {
    paso: 12,
    donde: 'node',
    que: 'pasan las pruebas de Vitest de archivo.ts',
    codigo: async (_base, dir) => vitest(dir, 'src/archivo.test.ts'),
  },
  {
    paso: 13,
    que: 'el Service Worker queda activo, con la página guardada en la caché, y la franja dice «En línea»',
    codigo: `(async () => {
      const listo = await Promise.race([navigator.serviceWorker.ready, new Promise((r) => setTimeout(() => r(null), 3000))]);
      if (!listo) return false;
      const cache = await caches.open('chamba-v1');
      return Boolean(await cache.match('./')) && document.getElementById('conexion').textContent === 'En línea';
    })()`,
  },
  {
    paso: 13,
    donde: 'node',
    que: 'sin conexión, la app vuelve a abrir (desde la caché) con los tableros guardados',
    codigo: async (base, _dir, contexto) => {
      const p = await contexto.newPage();
      try {
        await p.goto(`${base}/`);
        await p.evaluate(() => navigator.serviceWorker.ready);
        await p.waitForSelector('chamba-tarea');
        // Una recarga con el Service Worker ya a cargo: así guarda también los archivos de Vite
        await p.reload();
        await p.waitForSelector('chamba-tarea');
        await contexto.setOffline(true);
        await p.reload();
        await p.waitForSelector('chamba-tarea', { timeout: 3000 });
        const texto = await p.textContent('#conexion');
        return texto === 'Sin conexión';
      } catch {
        return false;
      } finally {
        await contexto.setOffline(false);
        await p.close();
      }
    },
  },
];
