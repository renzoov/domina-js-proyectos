// Los tipos de Chamba: cómo es una tarea, una columna y un tablero.
// Todo el resto del código los importa, y TypeScript avisa si algo no calza.

// PASO 1: los tipos del tablero
// Un tipo describe la forma de un dato. No existe cuando la app corre (TypeScript lo borra),
// pero mientras escribes, el editor sabe qué tiene cada tarea y te avisa si te equivocas.
// ColumnaId es una unión de textos: una columna solo puede ser una de esas cuatro.
export type ColumnaId = 'ideas' | 'hacer' | 'haciendo' | 'hecho';
export type PersonaId = 'ana' | 'diego' | 'tomas' | 'lucho';
export type Etiqueta = 'Comida' | 'Trámites' | 'Diseño' | 'Escenario' | 'Bebidas' | 'Artesanía';

/** Una línea de la lista de una tarea */
export interface Item {
  texto: string;
  hecho: boolean;
}

export interface Tarea {
  /** El número que se ve en la tarjeta, como «CH-011» */
  id: string;
  titulo: string;
  columna: ColumnaId;
  etiqueta: Etiqueta;
  /** Quién la hace; null si todavía nadie la tomó */
  persona: PersonaId | null;
  /** El nombre de una foto de public/fotos, o null */
  foto: string | null;
  lista: Item[];
  /** El día en que vence, como «2026-12-08», o null */
  vence: string | null;
  /** Cuándo llegó a su columna (milisegundos desde 1970): de ahí salen los días en Haciendo */
  movidaEn: number;
}

export interface Tablero {
  id: string;
  nombre: string;
  /** El día del evento, como «2026-12-13» */
  fecha: string;
  /** En orden: el orden dentro de cada columna es el orden de este arreglo */
  tareas: Tarea[];
  /** El número de la próxima tarea nueva */
  siguiente: number;
}

export interface Columna {
  id: ColumnaId;
  nombre: string;
  /** Cuántas tareas puede tener a la vez; sin límite si no está */
  limite?: number;
}

// «as const» y «satisfies»: el arreglo no cambia, y TypeScript revisa que cada elemento sea una Columna
export const COLUMNAS = [
  { id: 'ideas', nombre: 'Ideas' },
  { id: 'hacer', nombre: 'Por hacer' },
  { id: 'haciendo', nombre: 'Haciendo', limite: 3 },
  { id: 'hecho', nombre: 'Hecho' },
] as const satisfies readonly Columna[];

export const PERSONAS: Record<PersonaId, string> = { ana: 'Ana', diego: 'Diego', tomas: 'Tomás', lucho: 'Lucho' };
export const ETIQUETAS: readonly Etiqueta[] = ['Comida', 'Trámites', 'Diseño', 'Escenario', 'Bebidas', 'Artesanía'];
// FIN PASO 1
