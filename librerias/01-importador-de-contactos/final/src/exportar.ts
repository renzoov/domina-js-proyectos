// exportar.ts: el CSV limpio, con las filas listas y su id, para llevarlo a otro programa.

import type { Fila } from './socios';

// PASO 11: el CSV limpio
// Papa.unparse hace el camino de vuelta: de objetos a texto CSV, con las comillas donde hacen falta
// (un nombre con coma). Sale solo lo que pasó por Zod, ya limpio: el teléfono sin espacios y la
// fecha como «1994-03-12», que cualquier programa entiende. El texto se descarga como archivo con
// un Blob y un enlace con download. El carácter invisible del principio (el BOM, \uFEFF) le avisa a Excel que es UTF-8:
// sin él, «Núñez» se ve como «NÃºÃ±ez».
import Papa from 'papaparse';

export const COLUMNAS_LIMPIAS = ['id', 'nombre', 'correo', 'telefono', 'fecha_nacimiento', 'foto'];

export function csvLimpio(filas: Fila[]): string {
  const datos = filas
    .filter((f) => f.socio && !f.descartada)
    .map((f) => ({ id: f.id, ...f.socio!, fecha_nacimiento: f.socio!.fecha, foto: f.foto ?? '' }));
  return Papa.unparse(datos, { columns: COLUMNAS_LIMPIAS, newline: '\n' });
}

/** «socios.csv» → «socios-limpio.csv» */
export const nombreLimpio = (nombre: string): string => `${nombre.replace(/\.csv$/i, '')}-limpio.csv`;

export function descargar(texto: string, nombre: string): void {
  const blob = new Blob(['\uFEFF' + texto], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const enlace = document.createElement('a');
  enlace.href = url;
  enlace.download = nombre;
  enlace.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
// FIN PASO 11
