// Las pruebas del buscador. Ya están hechas: cada describe dice de qué paso es.
import { describe, expect, it } from 'vitest';
import { CIUDADES } from './ciudades';
import { buscar, crearBuscador, tramos } from './buscador';
import { coordenadas, explicar, normalizar } from './buscador';
import { CLAVE, UMBRALES, leerTolerancia } from './buscador';

const nombres = (texto: string, umbral?: number) =>
  buscar(crearBuscador(CIUDADES, umbral), texto).map((r) => `${r.ciudad.nombre} (${r.ciudad.pais})`);

describe('buscar con Fuse.js (paso 1)', () => {
  it('«barselona» encuentra las dos Barcelona primero, la de España antes', () => {
    expect(nombres('barselona').slice(0, 2)).toEqual(['Barcelona (España)', 'Barcelona (Venezuela)']);
  });

  it('cada resultado dice cuánto se parece, de 0 a 100, y qué letras del nombre coinciden', () => {
    const [primero] = buscar(crearBuscador(CIUDADES), 'barselona');
    expect(primero.parecido).toBe(83);
    expect(primero.coincidencias).toEqual([[0, 2], [4, 8]]);
  });

  it('no le importan las tildes, y también busca en los otros nombres', () => {
    expect(nombres('bogota')[0]).toBe('Bogotá (Colombia)');
    expect(nombres('kyoto')[0]).toBe('Kioto (Japón)');
    expect(nombres('new york')[0]).toBe('Nueva York (Estados Unidos)');
  });

  it('devuelve como mucho 5, y nada si no se escribió nada', () => {
    expect(nombres('a').length).toBeLessThanOrEqual(5);
    expect(nombres('   ')).toEqual([]);
  });
});

describe('las letras que coinciden (paso 2)', () => {
  it('corta el nombre en tramos que coinciden y que no', () => {
    expect(tramos('Barcelona', [[0, 2], [4, 8]])).toEqual([
      { texto: 'Bar', coincide: true },
      { texto: 'c', coincide: false },
      { texto: 'elona', coincide: true },
    ]);
  });

  it('sin coincidencias, el nombre entero es un tramo que no coincide; y el orden no importa', () => {
    expect(tramos('Lima', [])).toEqual([{ texto: 'Lima', coincide: false }]);
    expect(tramos('Medellín', [[5, 6], [0, 2]]).map((t) => t.texto).join('|')).toBe('Med|el|lí|n');
  });
});

describe('explicar el resultado (paso 3)', () => {
  const primero = (texto: string) => buscar(crearBuscador(CIUDADES), texto)[0];

  it('normalizar() quita las tildes, las mayúsculas y los espacios de los costados', () => {
    expect(normalizar('  Bogotá ')).toBe('bogota');
    expect(normalizar('SÃO PAULO')).toBe('sao paulo');
  });

  it('si hay una sola letra cambiada, dice cuál', () => {
    expect(explicar('barselona', primero('barselona'))).toBe('Escribiste una «s» donde va una «c», y Fuse.js igual la encontró.');
  });

  it('si se escribió otro nombre de la ciudad, lo dice; si es igual, no dice nada', () => {
    expect(explicar('Kyoto', primero('Kyoto'))).toBe('«Kyoto» es otro nombre de Kioto.');
    expect(explicar('bogota', primero('bogota'))).toBe('');
  });

  it('si no, dice cuánto se parece', () => {
    expect(explicar('medelin', primero('medelin'))).toMatch(/^«medelin» no es igual a «Medellín», pero se parece en un \d+ %\.$/);
  });

  it('coordenadas() escribe los grados con coma, y N, S, E u O', () => {
    expect(coordenadas({ lat: 41.3874, lng: 2.1686 })).toBe('41,39° N · 2,17° E');
    expect(coordenadas({ lat: -12.0464, lng: -77.0428 })).toBe('12,05° S · 77,04° O');
  });
});

describe('la tolerancia (paso 10)', () => {
  it('con poca tolerancia, «barselona» no encuentra nada; con mucha, encuentra más', () => {
    expect(nombres('barselona', UMBRALES.estricta)).toEqual([]);
    expect(nombres('barselona', UMBRALES.normal)).toHaveLength(4);
    expect(nombres('medelin', UMBRALES.generosa).length).toBeGreaterThan(nombres('medelin', UMBRALES.normal).length);
  });

  it('leerTolerancia() devuelve la guardada, o «normal» si no hay o no es válida', () => {
    const almacen = (valor: string | null) => ({ getItem: (clave: string) => (clave === CLAVE ? valor : null) });
    expect(leerTolerancia(almacen('generosa'))).toBe('generosa');
    expect(leerTolerancia(almacen(null))).toBe('normal');
    expect(leerTolerancia(almacen('toString'))).toBe('normal');
  });
});
