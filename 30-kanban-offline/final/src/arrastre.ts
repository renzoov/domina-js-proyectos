// Mover las tareas con el mouse (arrastrar y soltar) y con el teclado.
// Las dos formas terminan igual: llaman a alMover con la tarea, la fila y la posición.

import type { ColumnaId, Tablero } from './tipos';

export type AlMover = (id: string, columna: ColumnaId, posicion: number) => boolean;

// PASO 8: arrastrar y soltar
// Cada tarjeta es draggable. Al empezar a arrastrar (dragstart) se guarda su id en dataTransfer.
// Mientras pasa sobre una fila (dragover), preventDefault() dice «aquí se puede soltar», y una raya
// muestra dónde caería: antes de la primera tarjeta cuyo centro está a la derecha del mouse.
// Al soltar (drop), se lee el id y se llama a alMover. Como las filas se vuelven a dibujar,
// los eventos se escuchan en la raíz, una sola vez, y se busca la tarjeta con closest().
function posicionEn(fila: HTMLElement, x: number, arrastrada: string): number {
  const tarjetas = [...fila.querySelectorAll<HTMLElement>('chamba-tarea')].filter((t) => t.dataset.id !== arrastrada);
  const i = tarjetas.findIndex((t) => {
    const r = t.getBoundingClientRect();
    return x < r.left + r.width / 2;
  });
  return i < 0 ? tarjetas.length : i;
}

export function activarArrastre(raiz: HTMLElement, alMover: AlMover): void {
  let arrastrada = '';
  const raya = document.createElement('div');
  raya.className = 'raya';

  raiz.addEventListener('dragstart', (e) => {
    const tarjeta = (e.target as HTMLElement).closest<HTMLElement>('chamba-tarea');
    if (!tarjeta || !e.dataTransfer) return;
    arrastrada = tarjeta.dataset.id!;
    e.dataTransfer.setData('text/plain', arrastrada);
    e.dataTransfer.effectAllowed = 'move';
    tarjeta.classList.add('arrastrada');
  });

  raiz.addEventListener('dragover', (e) => {
    const fila = (e.target as HTMLElement).closest<HTMLElement>('[data-columna]');
    if (!fila || !arrastrada) return;
    e.preventDefault();
    const lugar = fila.querySelector<HTMLElement>('.ped')!;
    const tarjetas = [...lugar.querySelectorAll<HTMLElement>('chamba-tarea')].filter((t) => t.dataset.id !== arrastrada);
    const p = posicionEn(lugar, e.clientX, arrastrada);
    lugar.insertBefore(raya, tarjetas[p] ?? null);
  });

  raiz.addEventListener('drop', (e) => {
    const fila = (e.target as HTMLElement).closest<HTMLElement>('[data-columna]');
    const id = e.dataTransfer?.getData('text/plain');
    if (!fila || !id) return;
    e.preventDefault();
    const posicion = posicionEn(fila.querySelector<HTMLElement>('.ped')!, e.clientX, id);
    raya.remove();
    alMover(id, fila.dataset.columna as ColumnaId, posicion);
  });

  raiz.addEventListener('dragend', () => {
    raya.remove();
    raiz.querySelector('.arrastrada')?.classList.remove('arrastrada');
    arrastrada = '';
  });
}
// FIN PASO 8


// PASO 9: mover con el teclado
// Arrastrar no sirve sin mouse, así que hay otra forma: con la tarjeta enfocada, Espacio la toma,
// las flechas izquierda y derecha la mueven dentro de su fila, arriba y abajo la cambian de fila,
// y Espacio (o Enter) la suelta. Escape la devuelve a donde estaba. Cada paso se anuncia en voz
// alta con anunciar(), para quien usa lector de pantalla, y el foco sigue a la tarjeta.
import { COLUMNAS } from './tipos';
import { posicionDe } from './tablero';

interface Tomada {
  id: string;
  columna: ColumnaId;
  posicion: number;
}

export function activarTeclado(raiz: HTMLElement, obtener: () => Tablero, alMover: AlMover, anunciar: (texto: string) => void): void {
  let tomada: Tomada | null = null;
  const orden = COLUMNAS.map((c) => c.id);
  const nombre = (id: ColumnaId) => COLUMNAS.find((c) => c.id === id)!.nombre;
  const enfocar = (id: string) => {
    const tarjeta = raiz.querySelector<HTMLElement>(`chamba-tarea[data-id="${id}"]`);
    tarjeta?.classList.add('tomada');
    tarjeta?.focus();
  };

  raiz.addEventListener('keydown', (e) => {
    const tarjeta = (e.target as HTMLElement).closest<HTMLElement>('chamba-tarea');
    if (!tarjeta) return;
    const id = tarjeta.dataset.id!;
    const tablero = obtener();
    const tarea = tablero.tareas.find((t) => t.id === id);
    if (!tarea) return;

    if (!tomada) {
      if (e.key !== ' ') return;
      e.preventDefault();
      tomada = { id, columna: tarea.columna, posicion: posicionDe(tablero, id) };
      tarjeta.classList.add('tomada');
      anunciar(`Tomaste ${tarea.titulo}. Muévela con las flechas; Espacio la suelta y Escape la devuelve.`);
      return;
    }

    const fila = orden.indexOf(tarea.columna);
    const posicion = posicionDe(tablero, id);
    let destino: { columna: ColumnaId; posicion: number } | null = null;
    if (e.key === 'ArrowLeft') destino = { columna: tarea.columna, posicion: Math.max(0, posicion - 1) };
    else if (e.key === 'ArrowRight') destino = { columna: tarea.columna, posicion: posicion + 1 };
    else if (e.key === 'ArrowUp' && fila > 0) destino = { columna: orden[fila - 1], posicion };
    else if (e.key === 'ArrowDown' && fila < orden.length - 1) destino = { columna: orden[fila + 1], posicion };
    else if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      tarjeta.classList.remove('tomada');
      anunciar(`Soltaste ${tarea.titulo} en ${nombre(tarea.columna)}, en el lugar ${posicion + 1}.`);
      tomada = null;
      return;
    } else if (e.key === 'Escape') {
      const { columna, posicion: antes } = tomada;
      tomada = null;
      if (alMover(id, columna, antes)) anunciar(`${tarea.titulo} volvió a ${nombre(columna)}.`);
      raiz.querySelector<HTMLElement>(`chamba-tarea[data-id="${id}"]`)?.focus();
      return;
    }
    if (!destino) return;
    e.preventDefault();
    if (alMover(id, destino.columna, destino.posicion)) {
      const ahora = obtener();
      anunciar(`${nombre(destino.columna)}, lugar ${posicionDe(ahora, id) + 1} de ${ahora.tareas.filter((t) => t.columna === destino.columna).length}.`);
    }
    enfocar(id);
  });

  // Si el foco se va a otra parte, la tarjeta se suelta donde está
  raiz.addEventListener('focusout', (e) => {
    if (!tomada || (e.relatedTarget as HTMLElement | null)?.closest?.(`chamba-tarea[data-id="${tomada.id}"]`)) return;
    queueMicrotask(() => {
      if (tomada && document.activeElement?.closest('chamba-tarea')?.getAttribute('data-id') !== tomada.id) {
        raiz.querySelector('.tomada')?.classList.remove('tomada');
        tomada = null;
      }
    });
  });
}
// FIN PASO 9
