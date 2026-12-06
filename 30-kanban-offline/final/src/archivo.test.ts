// Las pruebas de archivo.ts (paso 12): un archivo importado puede traer cualquier cosa.
import { describe, expect, it } from 'vitest';
import { ErrorDeArchivo, leerTablero, nombreDeArchivo } from './archivo';
import { tablerosDeEjemplo } from './semilla';

const bueno = () => tablerosDeEjemplo()[0];

describe('leerTablero', () => {
  it('lee un tablero exportado', () => {
    const t = bueno();
    expect(leerTablero(JSON.stringify(t))).toEqual(t);
  });
  it('rechaza lo que no es JSON', () => {
    expect(() => leerTablero('hola')).toThrow('no es JSON');
  });
  it('rechaza un tablero sin tareas', () => {
    expect(() => leerTablero('{"id":"x","nombre":"x","fecha":"2026-12-13"}')).toThrow(ErrorDeArchivo);
  });
  it('dice qué tarea está mal', () => {
    const t = bueno() as unknown as { tareas: Record<string, unknown>[] };
    t.tareas[2].columna = 'mañana';
    expect(() => leerTablero(JSON.stringify(t))).toThrow('la tarea 3 está en una columna que no existe');
  });
  it('no acepta fotos con rutas raras', () => {
    const t = bueno() as unknown as { tareas: Record<string, unknown>[] };
    t.tareas[0].foto = '../../secreto.jpg';
    expect(() => leerTablero(JSON.stringify(t))).toThrow('foto');
  });
  it('no acepta dos tareas con el mismo número', () => {
    const t = bueno();
    t.tareas[1].id = t.tareas[0].id;
    expect(() => leerTablero(JSON.stringify(t))).toThrow('mismo número');
  });
});

describe('nombreDeArchivo', () => {
  it('sin tildes ni espacios', () => {
    expect(nombreDeArchivo({ ...bueno(), nombre: 'Mudanza de Rosa · Ñaña' })).toBe('chamba-mudanza-de-rosa-nana.json');
  });
});
