// Las fechas de Chamba: cuántos días lleva una tarea en su columna, y cómo se muestran los días.
// Son funciones puras (reciben «ahora» en vez de leer el reloj), así que se pueden probar con Vitest.

// PASO 2: cuántos días lleva una tarea
// diasDesde cuenta los días enteros entre dos momentos. El color de una tarea en Haciendo sale
// de esos días: verde hasta 2, ámbar de 3 a 5, rojo desde 6. Intl.DateTimeFormat escribe las fechas
// en castellano; con timeZone: 'UTC', «2026-12-08» es el 8 de diciembre en cualquier parte del mundo.
export const DIA = 24 * 60 * 60 * 1000;

export type Tiempo = 'verde' | 'ambar' | 'rojo';

export function diasDesde(desde: number, ahora: number): number {
  return Math.max(0, Math.floor((ahora - desde) / DIA));
}

export function tiempoDe(dias: number): Tiempo {
  if (dias >= 6) return 'rojo';
  if (dias >= 3) return 'ambar';
  return 'verde';
}

export function cuantosDias(dias: number): string {
  if (dias === 0) return 'hoy';
  return dias === 1 ? '1 día' : `${dias} días`;
}

const corta = new Intl.DateTimeFormat('es', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const larga = new Intl.DateTimeFormat('es', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });

/** «2026-12-08» → «8 dic» */
export function fechaCorta(iso: string): string {
  return corta.format(new Date(`${iso}T00:00:00Z`)).replace('.', '');
}

/** «2026-12-08» → «lunes 8 de diciembre» */
export function fechaLarga(iso: string): string {
  return larga.format(new Date(`${iso}T00:00:00Z`)).replace(',', '');
}

/** El día de hoy, en la zona del usuario, como «2026-12-06» */
export function hoyIso(ahora: number): string {
  const d = new Date(ahora);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Cuántos días faltan para una fecha (negativo si ya pasó) */
export function faltan(iso: string, ahora: number): number {
  return Math.round((Date.parse(`${iso}T00:00:00Z`) - Date.parse(`${hoyIso(ahora)}T00:00:00Z`)) / DIA);
}
// FIN PASO 2
