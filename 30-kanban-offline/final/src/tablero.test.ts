// Las pruebas de tablero.ts: mover tareas (paso 6) y deshacer (paso 10).
import { describe, expect, it } from 'vitest';
import { agregar, borrar, editar, ErrorDeMovida, Historial, marcar, mover, posicionDe } from './tablero';
import type { Tablero, Tarea } from './tipos';

const tarea = (id: string, columna: Tarea['columna']): Tarea => ({
  id, titulo: id, columna, etiqueta: 'Comida', persona: null, foto: null, lista: [], vence: null, movidaEn: 0,
});

const ejemplo = (): Tablero => ({
  id: 't', nombre: 'Prueba', fecha: '2026-12-13', siguiente: 10,
  tareas: [tarea('A', 'ideas'), tarea('B', 'ideas'), tarea('C', 'hacer'), tarea('D', 'haciendo'), tarea('E', 'haciendo')],
});
const de = (t: Tablero, columna: Tarea['columna']) => t.tareas.filter((x) => x.columna === columna).map((x) => x.id);

describe('mover', () => {
  it('cambia de fila y pone la tarea en la posición pedida', () => {
    const t = mover(ejemplo(), 'C', 'ideas', 1, 100);
    expect(de(t, 'ideas')).toEqual(['A', 'C', 'B']);
    expect(de(t, 'hacer')).toEqual([]);
  });
  it('ordena dentro de la misma fila', () => {
    expect(de(mover(ejemplo(), 'A', 'ideas', 1, 100), 'ideas')).toEqual(['B', 'A']);
    expect(de(mover(ejemplo(), 'B', 'ideas', 0, 100), 'ideas')).toEqual(['B', 'A']);
  });
  it('una posición más grande que la fila la deja al final', () => {
    expect(de(mover(ejemplo(), 'A', 'hacer', Infinity, 100), 'hacer')).toEqual(['C', 'A']);
  });
  it('no toca el tablero que recibe', () => {
    const antes = ejemplo();
    mover(antes, 'C', 'ideas', 0, 100);
    expect(de(antes, 'hacer')).toEqual(['C']);
  });
  it('al cambiar de fila, los días empiezan de cero; al ordenar, no', () => {
    expect(mover(ejemplo(), 'C', 'haciendo', 0, 100).tareas.find((x) => x.id === 'C')!.movidaEn).toBe(100);
    expect(mover(ejemplo(), 'E', 'haciendo', 0, 100).tareas.find((x) => x.id === 'E')!.movidaEn).toBe(0);
  });
  it('Haciendo admite 3 tareas', () => {
    const tres = mover(ejemplo(), 'C', 'haciendo', 0, 100);
    expect(() => mover(tres, 'A', 'haciendo', 0, 100)).toThrow(ErrorDeMovida);
    expect(() => mover(tres, 'D', 'haciendo', 2, 100)).not.toThrow();
  });
});

describe('marcar, agregar, editar, borrar y posicionDe', () => {
  it('marcar cambia solo esa línea', () => {
    const t = ejemplo();
    t.tareas[0].lista = [{ texto: 'uno', hecho: false }, { texto: 'dos', hecho: false }];
    expect(marcar(t, 'A', 1, true).tareas[0].lista.map((i) => i.hecho)).toEqual([false, true]);
  });
  it('agregar pone la tarea nueva primera en Ideas, con el número que sigue', () => {
    const t = agregar(ejemplo(), { titulo: 'Nueva', etiqueta: 'Bebidas', persona: 'ana', vence: null }, 100);
    expect(de(t, 'ideas')[0]).toBe('A-010');
    expect(t.siguiente).toBe(11);
  });
  it('editar cambia los datos de esa tarea y deja todo lo demás', () => {
    const antes = ejemplo();
    const t = editar(antes, 'C', { titulo: 'Bien escrito', etiqueta: 'Diseño', persona: 'diego', vence: '2026-12-10' });
    const c = t.tareas.find((x) => x.id === 'C')!;
    expect([c.titulo, c.etiqueta, c.persona, c.vence, c.columna]).toEqual(['Bien escrito', 'Diseño', 'diego', '2026-12-10', 'hacer']);
    expect(antes.tareas.find((x) => x.id === 'C')!.titulo).toBe('C');
  });
  it('borrar saca la tarea, sin tocar el tablero que recibe ni el número que sigue', () => {
    const antes = ejemplo();
    const t = borrar(antes, 'B');
    expect(de(t, 'ideas')).toEqual(['A']);
    expect(t.siguiente).toBe(10);
    expect(de(antes, 'ideas')).toEqual(['A', 'B']);
  });
  it('posicionDe cuenta dentro de la fila', () => {
    expect(posicionDe(ejemplo(), 'E')).toBe(1);
  });
});

describe('Historial', () => {
  it('deshace y rehace', () => {
    const h = new Historial();
    const a = ejemplo();
    const b = mover(a, 'A', 'hacer', 0, 100);
    h.hacer(a);
    expect(h.deshacer(b)).toBe(a);
    expect(h.rehacer(a)).toBe(b);
    expect(h.puedeRehacer).toBe(false);
  });
  it('un cambio nuevo borra lo que se podía rehacer', () => {
    const h = new Historial();
    h.hacer(ejemplo());
    h.deshacer(ejemplo());
    h.hacer(ejemplo());
    expect(h.puedeRehacer).toBe(false);
  });
  it('guarda hasta el máximo', () => {
    const h = new Historial(2);
    for (let i = 0; i < 5; i++) h.hacer(ejemplo());
    expect(h.deshacer(ejemplo())).not.toBeNull();
    expect(h.deshacer(ejemplo())).not.toBeNull();
    expect(h.deshacer(ejemplo())).toBeNull();
  });
});
