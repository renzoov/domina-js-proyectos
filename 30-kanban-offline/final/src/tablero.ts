// Los cambios del tablero, como funciones puras: reciben un tablero y devuelven otro nuevo, sin tocar
// el que recibieron. Por eso se pueden probar con Vitest sin navegador, y por eso deshacer es tan simple.

import type { ColumnaId, Tablero, Tarea } from './tipos';

// PASO 6: mover, editar y borrar sin tocar el tablero
// mover saca la tarea de su lugar y la pone en la columna destino, en la posición pedida (contando
// solo las tareas de esa columna). structuredClone copia el tablero entero, así el de antes queda
// intacto. Si la tarea cambia de columna, movidaEn vuelve a ahora: sus días en Haciendo empiezan de cero.
// La fila Haciendo tiene un límite: si ya está llena, mover lanza un error con el motivo.
// editar y borrar siguen la misma regla: copian, cambian la copia y la devuelven.
import { COLUMNAS } from './tipos';

export class ErrorDeMovida extends Error {}

export function mover(tablero: Tablero, id: string, columna: ColumnaId, posicion: number, ahora: number): Tablero {
  const nuevo = structuredClone(tablero);
  const desde = nuevo.tareas.findIndex((t) => t.id === id);
  if (desde < 0) throw new ErrorDeMovida(`No existe la tarea ${id}`);
  const [tarea] = nuevo.tareas.splice(desde, 1);
  const col = COLUMNAS.find((c) => c.id === columna)!;
  const enDestino = nuevo.tareas.filter((t) => t.columna === columna);
  if (tarea.columna !== columna && 'limite' in col && enDestino.length >= col.limite) {
    throw new ErrorDeMovida(`${col.nombre} ya tiene ${col.limite} tareas: termina una antes de empezar otra`);
  }
  if (tarea.columna !== columna) tarea.movidaEn = ahora;
  tarea.columna = columna;
  // El lugar en el arreglo: antes de la tarea que hoy ocupa esa posición, o después de la última de la columna
  const p = Math.max(0, Math.min(posicion, enDestino.length));
  const vecina = enDestino[p];
  const ultima = enDestino.at(-1);
  const indice = vecina ? nuevo.tareas.indexOf(vecina) : ultima ? nuevo.tareas.indexOf(ultima) + 1 : nuevo.tareas.length;
  nuevo.tareas.splice(indice, 0, tarea);
  return nuevo;
}

/** Marca o desmarca una línea de la lista de una tarea */
export function marcar(tablero: Tablero, id: string, item: number, hecho: boolean): Tablero {
  const nuevo = structuredClone(tablero);
  const tarea = nuevo.tareas.find((t) => t.id === id);
  if (tarea?.lista[item]) tarea.lista[item].hecho = hecho;
  return nuevo;
}

/** Lo que se pide al crear una tarea */
export type Nueva = Pick<Tarea, 'titulo' | 'etiqueta' | 'persona' | 'vence'>;

/** Agrega una tarea al principio de Ideas, con el número que sigue */
export function agregar(tablero: Tablero, datos: Nueva, ahora: number): Tablero {
  const nuevo = structuredClone(tablero);
  const prefijo = nuevo.tareas[0]?.id.split('-')[0] ?? 'CH';
  const id = `${prefijo}-${String(nuevo.siguiente).padStart(3, '0')}`;
  nuevo.siguiente++;
  nuevo.tareas.unshift({ id, ...datos, columna: 'ideas', foto: null, lista: [], movidaEn: ahora });
  return nuevo;
}

/** Cambia el título, la etiqueta, la persona y el vencimiento de una tarea */
export function editar(tablero: Tablero, id: string, datos: Nueva): Tablero {
  const nuevo = structuredClone(tablero);
  const tarea = nuevo.tareas.find((t) => t.id === id);
  if (tarea) Object.assign(tarea, datos);
  return nuevo;
}

/** Saca una tarea del tablero. Su número no se vuelve a usar: siguiente no cambia */
export function borrar(tablero: Tablero, id: string): Tablero {
  const nuevo = structuredClone(tablero);
  nuevo.tareas = nuevo.tareas.filter((t) => t.id !== id);
  return nuevo;
}

/** La posición de una tarea dentro de su columna */
export function posicionDe(tablero: Tablero, id: string): number {
  const tarea = tablero.tareas.find((t) => t.id === id);
  if (!tarea) return -1;
  return tablero.tareas.filter((t) => t.columna === tarea.columna).indexOf(tarea);
}
// FIN PASO 6


// PASO 10: deshacer
// Como cada cambio devuelve un tablero nuevo, deshacer es guardar los de antes en una pila.
// Historial guarda hasta 50: hacer() apila el actual antes de cambiarlo, deshacer() lo saca y
// rehacer() vuelve a aplicar lo deshecho. Un cambio nuevo borra lo que se podía rehacer.
export class Historial {
  #atras: Tablero[] = [];
  #adelante: Tablero[] = [];
  readonly #maximo: number;

  constructor(maximo = 50) {
    this.#maximo = maximo;
  }

  hacer(antes: Tablero): void {
    this.#atras.push(antes);
    if (this.#atras.length > this.#maximo) this.#atras.shift();
    this.#adelante = [];
  }

  deshacer(actual: Tablero): Tablero | null {
    const antes = this.#atras.pop();
    if (!antes) return null;
    this.#adelante.push(actual);
    return antes;
  }

  rehacer(actual: Tablero): Tablero | null {
    const despues = this.#adelante.pop();
    if (!despues) return null;
    this.#atras.push(actual);
    return despues;
  }

  get puedeDeshacer(): boolean {
    return this.#atras.length > 0;
  }

  get puedeRehacer(): boolean {
    return this.#adelante.length > 0;
  }

  vaciar(): void {
    this.#atras = [];
    this.#adelante = [];
  }
}
// FIN PASO 10
