// buscador.ts: buscar ciudades aunque el nombre venga con errores, con Fuse.js. También arma lo que se
// pinta de cada resultado (qué letras coinciden) y explica por qué apareció. No toca la pantalla:
// Vitest lo prueba en Node.
import Fuse from 'fuse.js';
import type { Ciudad } from './ciudades';

// PASO 1: buscar con Fuse.js
// Fuse.js hace una «búsqueda difusa»: no busca el texto exacto, sino lo que más se le parece. Se le
// da la lista una vez, con las opciones, y arma un índice; después, cada búsqueda es rápida.
// - keys: en qué propiedades buscar. El nombre pesa más que los otros nombres (los alias).
// - threshold: cuánto error se tolera, de 0 (solo lo exacto) a 1 (cualquier cosa).
// - ignoreLocation: las letras pueden estar en cualquier parte del nombre, no solo al principio.
// - ignoreDiacritics: «bogota» es igual a «Bogotá».
// - includeScore e includeMatches: que cada resultado diga cuánto se parece y qué letras coinciden.
// Fuse da un «score» de 0 (perfecto) a 1 (nada que ver). Para mostrarlo, se da vuelta: el parecido.

export interface Resultado {
  ciudad: Ciudad;
  /** De 0 a 100: cuánto se parece lo que escribiste */
  parecido: number;
  /** Los tramos del nombre que coinciden, como [desde, hasta] (los dos incluidos) */
  coincidencias: [number, number][];
}

export function crearBuscador(ciudades: Ciudad[], umbral = 0.4): Fuse<Ciudad> {
  return new Fuse(ciudades, {
    keys: [
      { name: 'nombre', weight: 0.8 },
      { name: 'alias', weight: 0.2 },
    ],
    threshold: umbral,
    ignoreLocation: true,
    ignoreDiacritics: true,
    minMatchCharLength: 2,
    includeScore: true,
    includeMatches: true,
  });
}

/** Las (como mucho) `max` ciudades que más se parecen a `texto`, de la más parecida a la menos */
export function buscar(fuse: Fuse<Ciudad>, texto: string, max = 5): Resultado[] {
  if (!texto.trim()) return [];
  return fuse.search(texto.trim(), { limit: max }).map((r) => ({
    ciudad: r.item,
    parecido: Math.round((1 - (r.score ?? 1)) * 100),
    coincidencias: (r.matches?.find((m) => m.key === 'nombre')?.indices ?? []).map(([a, b]) => [a, b] as [number, number]),
  }));
}
// FIN PASO 1

// PASO 2: las letras que coinciden
// Fuse dice qué tramos del nombre coinciden con lo que escribiste: en «Barcelona», con «barselona»,
// son [0, 2] («Bar») y [4, 8] («elona»). La «c», que no coincide, queda fuera. Para pintarlo, el
// nombre se corta en pedazos, cada uno con si coincide o no: así la vista no hace cuentas.

export interface Tramo {
  texto: string;
  coincide: boolean;
}

export function tramos(nombre: string, coincidencias: [number, number][]): Tramo[] {
  const salida: Tramo[] = [];
  let desde = 0;
  const ordenadas = [...coincidencias].sort((x, y) => x[0] - y[0]);
  for (const [a, b] of ordenadas) {
    if (a < desde) continue; // un tramo que se pisa con el anterior
    if (a > desde) salida.push({ texto: nombre.slice(desde, a), coincide: false });
    salida.push({ texto: nombre.slice(a, b + 1), coincide: true });
    desde = b + 1;
  }
  if (desde < nombre.length) salida.push({ texto: nombre.slice(desde), coincide: false });
  return salida;
}
// FIN PASO 2

// PASO 3: explicar el resultado, y las coordenadas
// Debajo del buscador, una línea cuenta por qué apareció la ciudad elegida. Para comparar sin que
// importen las mayúsculas ni las tildes, los dos textos se «normalizan»: normalize('NFD') separa
// la tilde de su letra («á» pasa a ser «a» + «´»), y el reemplazo borra las tildes sueltas.

export const normalizar = (texto: string): string =>
  texto.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim();

export function explicar(texto: string, r: Resultado): string {
  const escrito = normalizar(texto);
  const nombre = normalizar(r.ciudad.nombre);
  if (escrito === nombre) return '';
  const alias = r.ciudad.alias?.find((a) => normalizar(a) === escrito);
  if (alias) return `«${alias}» es otro nombre de ${r.ciudad.nombre}.`;
  if (escrito.length === nombre.length) {
    const distintas = [...escrito].map((letra, i) => [letra, nombre[i]]).filter(([x, y]) => x !== y);
    if (distintas.length === 1) {
      const [puesta, va] = distintas[0];
      return `Escribiste una «${puesta}» donde va una «${va}», y Fuse.js igual la encontró.`;
    }
  }
  return `«${texto.trim()}» no es igual a «${r.ciudad.nombre}», pero se parece en un ${r.parecido} %.`;
}

/** { lat: 41.3874, lng: 2.1686 } → «41,39° N · 2,17° E» */
export function coordenadas({ lat, lng }: { lat: number; lng: number }): string {
  const grados = (n: number) => Math.abs(n).toLocaleString('es', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return `${grados(lat)}° ${lat < 0 ? 'S' : 'N'} · ${grados(lng)}° ${lng < 0 ? 'O' : 'E'}`;
}
// FIN PASO 3

// PASO 10: la tolerancia
// El threshold no tiene un valor correcto: depende de cuánto error quieras perdonar. Con 0,1,
// «barselona» no encuentra nada; con 0,6, aparecen ciudades que no se parecen tanto. La persona
// elige, y la elección se guarda en localStorage (es un texto chico: no hace falta IndexedDB).

export type Tolerancia = 'estricta' | 'normal' | 'generosa';
export const UMBRALES: Record<Tolerancia, number> = { estricta: 0.1, normal: 0.4, generosa: 0.6 };
export const CLAVE = 'explorador-tolerancia';

/** La tolerancia guardada, o «normal» si no hay ninguna o no es una de las tres */
export function leerTolerancia(almacen: Pick<Storage, 'getItem'>): Tolerancia {
  const guardada = almacen.getItem(CLAVE);
  // Object.hasOwn y no «in»: «'toString' in UMBRALES» es true, porque in también mira lo heredado
  return guardada && Object.hasOwn(UMBRALES, guardada) ? (guardada as Tolerancia) : 'normal';
}
// FIN PASO 10
