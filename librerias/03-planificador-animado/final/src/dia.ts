// dia.ts: el día. Qué es una tarea, los tres momentos, el día de ejemplo, a qué hora cae cada tarea,
// moverlas de lugar y (en el paso 10) guardarlas. No toca la pantalla: Vitest lo prueba en Node.

// PASO 1: las tareas y los tres momentos
// Un día son tres listas de tareas: la mañana, la tarde y la noche. El orden de cada lista es el
// orden en que las vas a hacer. Una tarea tiene un id, un título, cuántos minutos dura, un icono y,
// si quieres, la hora a la que te gustaría empezarla (en minutos desde la medianoche: 6:30 es 390).
// Cada momento tiene su tramo del reloj (la mañana va de 6 a 12) y la hora en que empieza el día
// en ese tramo, si ninguna tarea pide otra.

export type Momento = 'manana' | 'tarde' | 'noche';
export const MOMENTOS: Momento[] = ['manana', 'tarde', 'noche'];

export const INFO: Record<Momento, { nombre: string; desde: number; hasta: number; empieza: number }> = {
  manana: { nombre: 'Mañana', desde: 6 * 60, hasta: 12 * 60, empieza: 6 * 60 + 30 },
  tarde: { nombre: 'Tarde', desde: 12 * 60, hasta: 18 * 60, empieza: 13 * 60 },
  noche: { nombre: 'Noche', desde: 18 * 60, hasta: 24 * 60, empieza: 19 * 60 },
};

export type Icono = 'correr' | 'correo' | 'tel' | 'plato' | 'globo' | 'bolsa' | 'olla' | 'planta' | 'libro' | 'punto';

export interface Tarea {
  id: string;
  titulo: string;
  minutos: number;
  icono: Icono;
  hora?: number;
}

export type Dia = Record<Momento, Tarea[]>;

export const EJEMPLO: Dia = {
  manana: [
    { id: 'correr', titulo: 'Correr en el malecón', minutos: 40, icono: 'correr', hora: 6 * 60 + 30 },
    { id: 'correos', titulo: 'Revisar los correos', minutos: 30, icono: 'correo', hora: 8 * 60 },
    { id: 'dentista', titulo: 'Llamar al dentista', minutos: 10, icono: 'tel', hora: 10 * 60 + 30 },
  ],
  tarde: [
    { id: 'almuerzo', titulo: 'Almuerzo con mamá', minutos: 60, icono: 'plato', hora: 13 * 60 },
    { id: 'ingles', titulo: 'Clase de inglés', minutos: 90, icono: 'globo', hora: 15 * 60 },
    { id: 'pan', titulo: 'Comprar pan', minutos: 15, icono: 'bolsa', hora: 17 * 60 + 30 },
  ],
  noche: [
    { id: 'lentejas', titulo: 'Cocinar lentejas', minutos: 45, icono: 'olla', hora: 19 * 60 },
    { id: 'plantas', titulo: 'Regar las plantas', minutos: 10, icono: 'planta', hora: 20 * 60 + 30 },
    { id: 'leer', titulo: 'Leer 20 páginas', minutos: 30, icono: 'libro', hora: 22 * 60 },
  ],
};

/** Una copia del día, para cambiarla sin tocar el original */
export const copiar = (dia: Dia): Dia => structuredClone(dia);

/** 390 → «06:30». Las 24:00 se escriben «00:00» */
export const hhmm = (minutos: number): string =>
  `${String(Math.floor(minutos / 60) % 24).padStart(2, '0')}:${String(minutos % 60).padStart(2, '0')}`;

/** 125 → «2 h 05», y 40 → «40 min» */
export const duracion = (minutos: number): string =>
  minutos < 60 ? `${minutos} min` : `${Math.floor(minutos / 60)} h ${String(minutos % 60).padStart(2, '0')}`;
// FIN PASO 1


// PASO 2: a qué hora cae cada tarea
// horario() recorre cada momento en orden y le pone a cada tarea su inicio y su fin. Una tarea
// empieza a la hora que pidió, salvo que la anterior todavía no termine: entonces empieza apenas
// termina la anterior, más un respiro de 15 minutos. La primera, sin hora, empieza cuando empieza su
// momento. Si una tarea termina después de que su momento se acaba, queda marcada como «pasada».
// Una hora pedida que no cae dentro del momento (las 20:30, en la mañana) no cuenta.

export const RESPIRO = 15;

export interface Bloque {
  tarea: Tarea;
  momento: Momento;
  inicio: number;
  fin: number;
  pasada: boolean;
}

export function horario(dia: Dia): Bloque[] {
  const bloques: Bloque[] = [];
  for (const momento of MOMENTOS) {
    const { desde, hasta, empieza } = INFO[momento];
    let libre = empieza;
    dia[momento].forEach((tarea, i) => {
      const pedida = tarea.hora !== undefined && tarea.hora >= desde && tarea.hora < hasta ? tarea.hora : 0;
      const inicio = Math.max(pedida, i === 0 ? libre : libre + RESPIRO);
      const fin = inicio + tarea.minutos;
      bloques.push({ tarea, momento, inicio, fin, pasada: fin > hasta });
      libre = fin;
    });
  }
  return bloques;
}

/** Cuántos minutos de tareas tiene cada momento */
export const totales = (dia: Dia): Record<Momento, number> => ({
  manana: dia.manana.reduce((s, t) => s + t.minutos, 0),
  tarde: dia.tarde.reduce((s, t) => s + t.minutos, 0),
  noche: dia.noche.reduce((s, t) => s + t.minutos, 0),
});
// FIN PASO 2


// PASO 3: mover una tarea a otro lugar
// mover() es lo que pasa cuando sueltas una tarea: la saca de su lista y la pone en la lista y la
// posición que digas. No cambia el día que recibe, devuelve uno nuevo. La tarea movida olvida la hora
// que había pedido: ahora manda el lugar donde la soltaste.
// donde() dice en qué momento y en qué posición está una tarea, y vecino() calcula adónde va con el
// teclado (Alt + flecha): un lugar más arriba o más abajo, y en el borde de una lista, al final de
// la anterior o al principio de la siguiente.

export interface Lugar {
  momento: Momento;
  indice: number;
}

export function donde(dia: Dia, id: string): Lugar | null {
  for (const momento of MOMENTOS) {
    const indice = dia[momento].findIndex((t) => t.id === id);
    if (indice !== -1) return { momento, indice };
  }
  return null;
}

export function mover(dia: Dia, id: string, a: Lugar): Dia {
  const desde = donde(dia, id);
  if (!desde) return dia;
  const nuevo = copiar(dia);
  const [tarea] = nuevo[desde.momento].splice(desde.indice, 1);
  delete tarea.hora;
  const destino = nuevo[a.momento];
  destino.splice(Math.max(0, Math.min(a.indice, destino.length)), 0, tarea);
  return nuevo;
}

export function vecino(dia: Dia, id: string, sentido: -1 | 1): Lugar | null {
  const lugar = donde(dia, id);
  if (!lugar) return null;
  const largo = dia[lugar.momento].length;
  const indice = lugar.indice + sentido;
  if (indice >= 0 && indice < largo) return { momento: lugar.momento, indice };
  const otro = MOMENTOS[MOMENTOS.indexOf(lugar.momento) + sentido];
  if (!otro) return null; // ya está arriba de todo, o abajo de todo
  return { momento: otro, indice: sentido === 1 ? 0 : dia[otro].length };
}
// FIN PASO 3


// PASO 10: guardar el día y agregar tareas
// localStorage guarda texto, así que el día viaja como JSON. cargar() desconfía de lo que encuentra:
// la primera vez no hay nada, y lo guardado puede estar roto. En ese caso vuelve a una copia del día
// de ejemplo. Recibe el almacén como parámetro: en el navegador es localStorage, y en las pruebas,
// uno falso. tareaNueva() arma una tarea con un id al azar.

export const CLAVE = 'planificador-del-dia';

type Almacen = Pick<Storage, 'getItem' | 'setItem'>;

const esTarea = (t: unknown): t is Tarea =>
  typeof t === 'object' && t !== null
  && typeof (t as Tarea).id === 'string' && typeof (t as Tarea).titulo === 'string'
  && Number.isInteger((t as Tarea).minutos) && (t as Tarea).minutos > 0;

export function cargar(almacen: Almacen): Dia {
  try {
    const guardado = JSON.parse(almacen.getItem(CLAVE) ?? 'null') as Partial<Dia> | null;
    if (guardado && MOMENTOS.every((m) => Array.isArray(guardado[m]) && guardado[m].every(esTarea))) return guardado as Dia;
  } catch {
    // no era JSON: se queda con el ejemplo
  }
  return copiar(EJEMPLO);
}

export function guardar(almacen: Almacen, dia: Dia): void {
  almacen.setItem(CLAVE, JSON.stringify(dia));
}

export const tareaNueva = (titulo: string, minutos: number): Tarea => ({
  id: crypto.randomUUID(),
  titulo: titulo.trim() || 'Tarea nueva',
  minutos,
  icono: 'punto',
});
// FIN PASO 10
