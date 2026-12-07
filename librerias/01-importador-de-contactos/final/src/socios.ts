// socios.ts: las filas del importador. Cada una sabe de qué línea vino, su id, sus datos limpios
// (si pasaron) y sus errores (si no). Son funciones puras: se prueban con Vitest, sin navegador.

import type { Campo, Crudo, Errores, Socio } from './esquema';
import type { FilaCsv } from './lector';

// PASO 5: las filas, revisadas y contadas
// crearFila junta lo que leyó Papa Parse, lo que dijo Zod y un id v7. Como el id empieza con la
// hora, todas las de una importación quedan ordenadas en el orden en que se leyeron.
// contar() dice cuántas hay en total, cuántas están listas y cuántos errores tiene cada campo:
// son los números de los filtros. Las descartadas no cuentan.
import { CAMPOS, revisar } from './esquema';
import { idOrdenable } from './ids';

export interface Fila extends FilaCsv {
  id: string;
  socio: Socio | null;
  errores: Errores;
  descartada: boolean;
}

export function crearFila(leida: FilaCsv, id = idOrdenable()): Fila {
  const revision = revisar(leida.crudo);
  return {
    ...leida,
    id,
    socio: revision.ok ? revision.socio : null,
    errores: revision.ok ? {} : revision.errores,
    descartada: false,
  };
}

export interface Cuentas {
  todas: number;
  listas: number;
  conErrores: number;
  porCampo: Record<Campo, number>;
}

export function contar(filas: Fila[]): Cuentas {
  const porCampo = Object.fromEntries(CAMPOS.map((c) => [c, 0])) as Record<Campo, number>;
  let todas = 0;
  let listas = 0;
  for (const fila of filas) {
    if (fila.descartada) continue;
    todas++;
    if (fila.socio) listas++;
    for (const campo of CAMPOS) if (fila.errores[campo]) porCampo[campo]++;
  }
  return { todas, listas, conErrores: todas - listas, porCampo };
}
// FIN PASO 5


// PASO 9: corregir y descartar
// Corregir no cambia la fila: devuelve una nueva, con lo que escribió la persona, revisada otra vez
// por Zod. Si ahora pasa, queda lista; si no, trae los errores nuevos. Descartar la deja afuera de
// las cuentas y de la exportación, pero sigue ahí (por si te arrepientes).
// siguienteError busca la próxima fila con errores después de una, y si llega al final, vuelve a empezar.
export function corregir(fila: Fila, crudo: Crudo): Fila {
  const revision = revisar(crudo);
  return {
    ...fila,
    crudo,
    socio: revision.ok ? revision.socio : null,
    errores: revision.ok ? {} : revision.errores,
  };
}

export const descartar = (fila: Fila, descartada = true): Fila => ({ ...fila, descartada });

export function siguienteError(filas: Fila[], desde: string | null): Fila | null {
  const conErrores = (f: Fila) => !f.socio && !f.descartada;
  const i = filas.findIndex((f) => f.id === desde);
  return filas.slice(i + 1).find(conErrores) ?? filas.slice(0, i + 1).find((f) => conErrores(f) && f.id !== desde) ?? null;
}
// FIN PASO 9
