// Pruebas de los ids: la versión de cada uno y la hora que trae el v7.
import { describe, expect, it } from 'vitest';
import { fechaDeId, idAlAzar, idOrdenable, versionDe } from './ids';

describe('los ids (paso 3)', () => {
  it('crypto.randomUUID() da un UUID versión 4', () => {
    expect(idAlAzar()).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  });
  it('idOrdenable() da un UUID versión 7', () => {
    expect(versionDe(idOrdenable())).toBe(7);
  });
  it('de un v7 se saca la hora en que se creó', () => {
    const hora = Date.UTC(2026, 11, 6, 15, 30);
    expect(fechaDeId(idOrdenable(hora)).getTime()).toBe(hora);
  });
  it('los v7 se ordenan solos, aunque se creen en el mismo milisegundo', () => {
    const ids = Array.from({ length: 50 }, () => idOrdenable());
    expect([...ids].sort()).toEqual(ids);
  });
  it('un v4 no dice cuándo se creó', () => {
    expect(() => fechaDeId(idAlAzar())).toThrow('v4');
  });
});
