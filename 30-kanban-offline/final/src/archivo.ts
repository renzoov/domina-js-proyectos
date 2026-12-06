// Exportar un tablero a un archivo .json, e importarlo de vuelta (en este equipo o en otro).

import type { Tablero } from './tipos';

// PASO 12: exportar e importar
// Exportar arma un Blob con el JSON del tablero y lo descarga con un enlace temporal.
// Importar es lo delicado: el archivo viene de afuera, y JSON.parse devuelve «unknown» (cualquier
// cosa). revisarTablero mira campo por campo antes de confiar en él. Es una función de aserción
// («asserts x is Tablero»): si vuelve sin lanzar un error, TypeScript ya trata el dato como un
// Tablero. Si algo no calza, el error dice qué.
import { COLUMNAS, ETIQUETAS, PERSONAS } from './tipos';

export class ErrorDeArchivo extends Error {}

const esTexto = (x: unknown): x is string => typeof x === 'string';
const esFecha = (x: unknown) => x === null || (esTexto(x) && /^\d{4}-\d{2}-\d{2}$/.test(x));

function revisarTarea(t: unknown, i: number): void {
  const donde = `la tarea ${i + 1}`;
  if (typeof t !== 'object' || t === null) throw new ErrorDeArchivo(`${donde} no es un objeto`);
  const x = t as Record<string, unknown>;
  if (!esTexto(x.id) || !esTexto(x.titulo) || !x.titulo.trim()) throw new ErrorDeArchivo(`${donde} no tiene id o título`);
  if (!COLUMNAS.some((c) => c.id === x.columna)) throw new ErrorDeArchivo(`${donde} está en una columna que no existe: ${String(x.columna)}`);
  if (!ETIQUETAS.includes(x.etiqueta as never)) throw new ErrorDeArchivo(`${donde} tiene una etiqueta desconocida`);
  if (x.persona !== null && !(esTexto(x.persona) && x.persona in PERSONAS)) throw new ErrorDeArchivo(`${donde} es de alguien que no está en el equipo`);
  if (x.foto !== null && !(esTexto(x.foto) && /^[\w-]+\.jpg$/.test(x.foto))) throw new ErrorDeArchivo(`${donde} tiene una foto rara`);
  if (!esFecha(x.vence)) throw new ErrorDeArchivo(`${donde} tiene una fecha de vencimiento rara`);
  if (typeof x.movidaEn !== 'number') throw new ErrorDeArchivo(`${donde} no dice cuándo se movió`);
  if (!Array.isArray(x.lista) || !x.lista.every((it) => esTexto(it?.texto) && typeof it?.hecho === 'boolean')) {
    throw new ErrorDeArchivo(`la lista de ${donde} está mal`);
  }
}

export function revisarTablero(x: unknown): asserts x is Tablero {
  if (typeof x !== 'object' || x === null) throw new ErrorDeArchivo('el archivo no tiene un tablero');
  const t = x as Record<string, unknown>;
  if (!esTexto(t.id) || !esTexto(t.nombre) || !esTexto(t.fecha)) throw new ErrorDeArchivo('al tablero le falta el id, el nombre o la fecha');
  if (typeof t.siguiente !== 'number' || !Array.isArray(t.tareas)) throw new ErrorDeArchivo('al tablero le faltan las tareas');
  t.tareas.forEach(revisarTarea);
  const ids = new Set(t.tareas.map((tarea: { id: string }) => tarea.id));
  if (ids.size !== t.tareas.length) throw new ErrorDeArchivo('hay dos tareas con el mismo número');
}

/** Lee el texto de un archivo .json y devuelve el tablero, o lanza ErrorDeArchivo */
export function leerTablero(texto: string): Tablero {
  let datos: unknown;
  try {
    datos = JSON.parse(texto);
  } catch {
    throw new ErrorDeArchivo('el archivo no es JSON');
  }
  revisarTablero(datos);
  return datos;
}

/** Un nombre de archivo a partir del nombre del tablero: «chamba-feria-sabores-de-barranco.json» */
export function nombreDeArchivo(tablero: Tablero): string {
  const limpio = tablero.nombre.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return `chamba-${limpio}.json`;
}

export function exportar(tablero: Tablero): void {
  const blob = new Blob([JSON.stringify(tablero, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nombreDeArchivo(tablero);
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
// FIN PASO 12
