// vista.ts: dibuja la lista de socios, los filtros y la ficha del elegido. No cambia datos: recibe
// las filas y las muestra. Los cambios los hace main.ts.

import type { Fila } from './socios';

/** Crea un elemento con su clase y su texto (el texto siempre con textContent: viene de un archivo) */
export function crear<K extends keyof HTMLElementTagNameMap>(etiqueta: K, clase = '', texto = ''): HTMLElementTagNameMap[K] {
  const el = document.createElement(etiqueta);
  if (clase) el.className = clase;
  if (texto) el.textContent = texto;
  return el;
}

/** 2384 → «2.384» */
export const formato = (n: number): string => n.toLocaleString('es-ES', { useGrouping: 'always' });

// PASO 6: la lista de socios
// Cada socio es un botón con su foto (o sus iniciales, si el CSV no trae foto), su nombre y, debajo,
// su correo o, si tiene errores, el primero, en rosado. El elegido lleva aria-current. Todo el texto
// entra con textContent: viene de un archivo, y un nombre podría traer HTML.
// Son miles de botones: content-visibility (en el CSS) hace que el navegador no dibuje los que no se ven.

// Tu código va aquí

// FIN PASO 6


// PASO 7: filtros y búsqueda
// filtrar() deja las filas del filtro elegido (todas, las listas, las que tienen errores, o las que
// tienen un error en un campo) y, entre esas, las que coinciden con la búsqueda, sin importar las
// tildes ni las mayúsculas: «nunez» encuentra a Núñez. pintarFiltros marca el botón activo con aria-pressed.

// Tu código va aquí

// FIN PASO 7


// PASO 8: la ficha de un socio
// A la derecha, el socio elegido: su foto, un aviso con lo que hay que corregir, un campo por dato
// (el que tiene error, marcado, con su mensaje debajo y aria-invalid), la fila tal como vino en el
// archivo, con la celda mala resaltada, y sus ids: el v7 de la fila, con la hora que trae adentro,
// al lado de uno de crypto.randomUUID(), que no dice nada. Sin socio elegido, un resumen.

// Tu código va aquí

// FIN PASO 8
