// Pruebas de la geometría del reloj. Solo cuentas: corren en Node.
import { describe, expect, it } from 'vitest';
import { CENTRO, RADIO, angulo, arco, punto, separar } from './reloj';

describe('el reloj (paso 4)', () => {
  it('las 00:00 están arriba, las 06:00 a la derecha y las 12:00 abajo', () => {
    expect(angulo(0)).toBeCloseTo(-Math.PI / 2);
    expect(punto(0)).toMatchObject({ x: CENTRO });
    expect(punto(0).y).toBeCloseTo(CENTRO - RADIO);
    expect(punto(360).x).toBeCloseTo(CENTRO + RADIO);
    expect(punto(720).y).toBeCloseTo(CENTRO + RADIO);
  });
  it('arco() va del inicio al fin, por el lado corto o el largo', () => {
    expect(arco(0, 360)).toBe(`M${CENTRO} ${CENTRO - RADIO} A${RADIO} ${RADIO} 0 0 1 ${CENTRO + RADIO} ${CENTRO}`);
    expect(arco(0, 1000)).toContain(' 0 1 1 ');
    expect(arco(500, 500)).toBe('');
  });
  it('separar() empuja las etiquetas que quedan muy juntas', () => {
    expect(separar([10, 20, 100, 105], 24)).toEqual([10, 34, 100, 124]);
    expect(separar([], 24)).toEqual([]);
  });
});
