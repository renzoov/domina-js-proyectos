// ids.ts: un identificador para cada socio. Dos formas: la que ya trae el navegador y la de la librería uuid.

// PASO 3: un id para cada socio
// crypto.randomUUID() viene con el navegador y con Node: un UUID versión 4, todo al azar. Alcanza
// casi siempre, sin instalar nada. La librería uuid suma la versión 7: empieza con la hora (los
// primeros 48 bits son milisegundos desde 1970) y sigue al azar. Por eso los ids v7 se ordenan
// solos por fecha, y una base de datos los guarda en orden, más rápido. De un v7 se puede sacar
// cuándo se creó; de un v4, no.
import { v7 } from 'uuid';

/** Un id al azar (UUID v4), sin librerías */
export const idAlAzar = (): string => crypto.randomUUID();

/** Un id que empieza con la hora (UUID v7). Con msecs, con esa hora en vez de la de ahora */
export const idOrdenable = (msecs?: number): string => (msecs === undefined ? v7() : v7({ msecs }));

/** La versión de un UUID: el primer dígito del tercer grupo (xxxxxxxx-xxxx-7xxx-…) */
export const versionDe = (id: string): number => Number.parseInt(id[14], 16);

/** Cuándo se creó un UUID v7: sus primeros 12 dígitos hexadecimales, sin el guion */
export function fechaDeId(id: string): Date {
  if (versionDe(id) !== 7) throw new Error(`Solo un UUID v7 dice cuándo se creó, y este es v${versionDe(id)}`);
  return new Date(Number.parseInt(id.slice(0, 8) + id.slice(9, 13), 16));
}
// FIN PASO 3
