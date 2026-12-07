// esquema.ts: cómo tiene que ser un socio, escrito con Zod, y la función que revisa una fila del CSV.
// Todo lo demás confía en esto: una fila que pasa por revisar() trae datos limpios, con sus tipos.

// PASO 1: el esquema de un socio
// Un esquema de Zod describe la forma de un dato y sus reglas, y además lo limpia: trim() le quita
// los espacios de los costados, y transform() lo convierte (el teléfono queda sin espacios, la fecha
// pasa de «12/03/1994» a «1994-03-12»). Cada regla lleva el mensaje que verá la persona.
// z.infer saca el tipo de TypeScript del esquema: Socio se escribe una sola vez.
import { z } from 'zod';

export const CAMPOS = ['nombre', 'correo', 'telefono', 'fecha'] as const;
export type Campo = (typeof CAMPOS)[number];
export const ETIQUETAS: Record<Campo, string> = { nombre: 'Nombre', correo: 'Correo', telefono: 'Teléfono', fecha: 'Nacimiento' };

/** «31/02/1998» → null; «12/03/1994» → «1994-03-12». Date corre el 31 de febrero al 3 de marzo: por eso se compara */
function fechaIso(texto: string): string | null {
  const [dia, mes, anio] = texto.split('/').map(Number);
  const fecha = new Date(Date.UTC(anio, mes - 1, dia));
  const existe = fecha.getUTCFullYear() === anio && fecha.getUTCMonth() === mes - 1 && fecha.getUTCDate() === dia;
  return existe ? fecha.toISOString().slice(0, 10) : null;
}

export const esquemaSocio = z.object({
  nombre: z.string().trim().min(1, 'Falta el nombre').min(3, 'El nombre es muy corto'),
  correo: z
    .string()
    .trim()
    .min(1, 'Falta el correo')
    .refine((c) => !/\s/.test(c), 'El correo no puede tener espacios')
    .refine((c) => c.includes('@'), 'Al correo le falta la @')
    .refine((c) => c.split('@').length < 3, 'El correo tiene más de una @')
    .pipe(z.email('El correo no es válido')),
  telefono: z
    .string()
    .transform((t) => t.replace(/[\s-]/g, ''))
    .pipe(
      z
        .string()
        .min(1, 'Falta el teléfono')
        .regex(/^\d*$/, 'El teléfono solo lleva números')
        .length(9, { error: (problema) => `Tiene ${String(problema.input).length} dígitos: un celular tiene 9` })
        .startsWith('9', 'Un celular empieza con 9'),
    ),
  fecha: z
    .string()
    .trim()
    .regex(/^\d{2}\/\d{2}\/\d{4}$/, 'Escríbela así: 12/03/1994')
    .transform((texto, ctx) => {
      const iso = fechaIso(texto);
      if (!iso) {
        ctx.issues.push({ code: 'custom', message: 'Esa fecha no existe', input: texto });
        return z.NEVER;
      }
      return iso;
    }),
});

/** Un socio limpio: lo que sale del esquema (el teléfono sin espacios, la fecha como «1994-03-12») */
export type Socio = z.infer<typeof esquemaSocio>;
// FIN PASO 1


// PASO 2: revisar una fila
// safeParse no lanza errores: devuelve { success: true, data } o { success: false, error }.
// Cada problema (issue) dice en qué campo está (path) y su mensaje. revisar() se queda con el primero
// de cada campo, para mostrarlo junto a esa celda. El resultado es una unión: si ok es true, trae
// el socio; si no, los errores. TypeScript no te deja usar socio sin mirar ok antes.
/** Una fila tal como viene del CSV: texto en cada campo */
export type Crudo = Record<Campo, string>;
export type Errores = Partial<Record<Campo, string>>;
export type Revision = { ok: true; socio: Socio } | { ok: false; errores: Errores };

export function revisar(crudo: Crudo): Revision {
  const resultado = esquemaSocio.safeParse(crudo);
  if (resultado.success) return { ok: true, socio: resultado.data };
  const errores: Errores = {};
  for (const problema of resultado.error.issues) {
    const campo = problema.path[0] as Campo;
    errores[campo] ??= problema.message;
  }
  return { ok: false, errores };
}
// FIN PASO 2
