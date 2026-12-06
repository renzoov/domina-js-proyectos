// Las pruebas de fechas.ts (paso 2). Corren con «npm test», en Node, sin navegador:
// por eso las funciones reciben «ahora» en vez de leer el reloj.
import { describe, expect, it } from 'vitest';
import { cuantosDias, DIA, diasDesde, faltan, fechaCorta, fechaLarga, tiempoDe } from './fechas';

const sabado = new Date(2026, 11, 6, 10, 42).getTime();

describe('diasDesde', () => {
  it('cuenta los días enteros', () => {
    expect(diasDesde(sabado - 4 * DIA, sabado)).toBe(4);
    expect(diasDesde(sabado - 4 * DIA + 1, sabado)).toBe(3);
  });
  it('nunca da negativo', () => {
    expect(diasDesde(sabado + DIA, sabado)).toBe(0);
  });
});

describe('tiempoDe', () => {
  it('verde hasta 2 días, ámbar de 3 a 5, rojo desde 6', () => {
    expect([0, 2, 3, 5, 6, 30].map(tiempoDe)).toEqual(['verde', 'verde', 'ambar', 'ambar', 'rojo', 'rojo']);
  });
});

describe('las fechas en castellano', () => {
  it('cuantosDias', () => {
    expect([0, 1, 4].map(cuantosDias)).toEqual(['hoy', '1 día', '4 días']);
  });
  it('fechaCorta y fechaLarga', () => {
    expect(fechaCorta('2026-12-08')).toBe('8 dic');
    expect(fechaLarga('2026-12-08')).toBe('martes 8 de diciembre');
  });
  it('faltan cuenta desde hoy, sin importar la hora', () => {
    expect(faltan('2026-12-13', sabado)).toBe(7);
    expect(faltan('2026-12-06', sabado)).toBe(0);
    expect(faltan('2026-12-05', sabado)).toBe(-1);
  });
});
