// lector.ts: leer el CSV con Papa Parse, de a pedazos, y recibir el archivo (elegido o soltado).

import type { Crudo } from './esquema';

// PASO 4: leer el CSV por partes
// Un CSV parece fácil («separar por comas»), hasta que un nombre trae una coma entre comillas o una
// línea termina en \r\n. Papa Parse resuelve todo eso. Con header: true, cada fila llega como un
// objeto, con los nombres de la primera línea; transformHeader los lleva a los nuestros, así sirve
// también un CSV que dice «email» o «celular». Con chunkSize lee el archivo de a pedazos (de 4 KB):
// entre pedazo y pedazo la página sigue respondiendo, y alLeer avisa cuánto va. También lee un
// texto en vez de un archivo: así se prueba con Vitest, en Node, que no tiene FileReader.
import Papa from 'papaparse';

/** Una fila del CSV: su número de línea, lo que interesa (crudo), la foto y las celdas tal como vinieron */
export interface FilaCsv {
  linea: number;
  crudo: Crudo;
  foto: string | null;
  /** Cada columna del archivo con su valor, en el orden del archivo (para mostrar la fila original) */
  celdas: { columna: string; valor: string }[];
}

export interface Avance {
  parte: number;
  partes: number;
  filas: number;
}

const TAMANO_PARTE = 4 * 1024;

/** Los nombres de columna que se aceptan, en minúsculas y sin tildes */
const COLUMNAS: Record<string, string> = {
  nombre: 'nombre', nombres: 'nombre',
  correo: 'correo', email: 'correo', mail: 'correo',
  telefono: 'telefono', celular: 'telefono',
  fecha_nacimiento: 'fecha', nacimiento: 'fecha', fecha: 'fecha',
  foto: 'foto',
};
const sinTildes = (t: string) => t.normalize('NFD').replace(/\p{Diacritic}/gu, '');
export const columnaDe = (titulo: string): string => {
  const limpio = sinTildes(titulo.trim().toLowerCase()).replace(/\s+/g, '_');
  return COLUMNAS[limpio] ?? limpio;
};

/** Lee el archivo (o el texto) de a partes; alLeer recibe las filas de cada parte. Resuelve con el total de filas */
export function leerCsv(archivo: File | string, alLeer: (filas: FilaCsv[], avance: Avance) => void): Promise<number> {
  const tamano = typeof archivo === 'string' ? archivo.length : archivo.size;
  const partes = Math.max(1, Math.ceil(tamano / TAMANO_PARTE));
  let parte = 0;
  let filas = 0;
  return new Promise((listo, fallo) => {
    Papa.parse<Record<string, string | undefined>>(archivo as File, {
      header: true,
      skipEmptyLines: 'greedy',
      chunkSize: TAMANO_PARTE,
      transformHeader: columnaDe,
      chunk: ({ data, meta }) => {
        parte++;
        const nuevas = data.map((fila): FilaCsv => {
          filas++;
          const valor = (c: string) => fila[c] ?? '';
          return {
            linea: filas + 1, // la línea 1 es la de los títulos
            crudo: { nombre: valor('nombre'), correo: valor('correo'), telefono: valor('telefono'), fecha: valor('fecha') },
            foto: valor('foto') || null,
            celdas: (meta.fields ?? []).map((columna) => ({ columna, valor: valor(columna) })),
          };
        });
        alLeer(nuevas, { parte: Math.min(parte, partes), partes, filas });
      },
      complete: () => listo(filas),
      error: (error) => fallo(error),
    });
  });
}
// FIN PASO 4


// PASO 10: soltar un archivo
// Arrastrar un archivo desde el escritorio dispara eventos en la página: dragover mientras pasa
// por encima (hay que cancelarlo con preventDefault, o el navegador abre el archivo él mismo) y
// drop al soltarlo, con el archivo en dataTransfer.files. La zona se marca mientras pasa por
// encima. Solo se aceptan CSV: un .csv, o un archivo de tipo text/csv.
export const esCsv = (archivo: File): boolean => archivo.name.toLowerCase().endsWith('.csv') || archivo.type === 'text/csv';

export function activarSoltar(zona: HTMLElement, alElegir: (archivo: File) => void, alRechazar: (nombre: string) => void): void {
  zona.addEventListener('dragover', (e) => {
    e.preventDefault();
    zona.classList.add('encima');
  });
  zona.addEventListener('dragleave', (e) => {
    if (!zona.contains(e.relatedTarget as Node | null)) zona.classList.remove('encima');
  });
  zona.addEventListener('drop', (e) => {
    e.preventDefault();
    zona.classList.remove('encima');
    const archivo = e.dataTransfer?.files[0];
    if (!archivo) return;
    if (esCsv(archivo)) alElegir(archivo);
    else alRechazar(archivo.name);
  });
}
// FIN PASO 10
