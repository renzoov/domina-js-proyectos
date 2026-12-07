// Pruebas de las filas: crearlas, contarlas, corregirlas, descartarlas y exportarlas.
import { describe, expect, it } from 'vitest';
import type { Crudo } from './esquema';
import { csvLimpio, nombreLimpio } from './exportar';
import type { FilaCsv } from './lector';
import { contar, corregir, crearFila, descartar, siguienteError } from './socios';

let linea = 1;
const leida = (cambios: Partial<Crudo> = {}): FilaCsv => {
  const crudo = { nombre: 'Lucía Quispe', correo: 'lucia@gmail.com', telefono: '987 654 321', fecha: '12/03/1994', ...cambios };
  return { linea: ++linea, crudo, foto: null, celdas: [] };
};

describe('las filas (paso 5)', () => {
  it('una fila buena trae su socio y un id v7', () => {
    const f = crearFila(leida());
    expect(f.socio?.telefono).toBe('987654321');
    expect(f.id[14]).toBe('7');
  });
  it('cuenta las listas, las que tienen errores y los errores de cada campo', () => {
    const filas = [crearFila(leida()), crearFila(leida({ correo: 'x' })), crearFila(leida({ correo: 'y', telefono: '1' }))];
    expect(contar(filas)).toEqual({ todas: 3, listas: 1, conErrores: 2, porCampo: { nombre: 0, correo: 2, telefono: 1, fecha: 0 } });
  });
});

describe('corregir y descartar (paso 9)', () => {
  it('corregir revisa otra vez: si ahora pasa, queda lista', () => {
    const mala = crearFila(leida({ telefono: '98765' }));
    const buena = corregir(mala, { ...mala.crudo, telefono: '987 650 001' });
    expect(buena.socio?.telefono).toBe('987650001');
    expect(buena.errores).toEqual({});
    expect(buena.id).toBe(mala.id);
    expect(mala.socio).toBeNull(); // la original no cambió
  });
  it('una descartada no cuenta', () => {
    const filas = [crearFila(leida()), descartar(crearFila(leida({ correo: 'x' })))];
    expect(contar(filas).todas).toBe(1);
  });
  it('siguienteError da la vuelta al llegar al final', () => {
    const filas = [crearFila(leida({ correo: 'a' })), crearFila(leida()), crearFila(leida({ correo: 'b' }))];
    expect(siguienteError(filas, filas[0].id)?.id).toBe(filas[2].id);
    expect(siguienteError(filas, filas[2].id)?.id).toBe(filas[0].id);
    expect(siguienteError([filas[1]], filas[1].id)).toBeNull();
  });
});

describe('el CSV limpio (paso 11)', () => {
  it('solo salen las filas listas, limpias y con su id', () => {
    const buena = crearFila(leida({ nombre: 'Quispe Mamani, Juan' }));
    const texto = csvLimpio([buena, crearFila(leida({ correo: 'x' })), descartar(crearFila(leida()))]);
    expect(texto.split('\n')).toEqual([
      'id,nombre,correo,telefono,fecha_nacimiento,foto',
      `${buena.id},"Quispe Mamani, Juan",lucia@gmail.com,987654321,1994-03-12,`,
    ]);
  });
  it('el archivo se llama como el original, con «-limpio»', () => {
    expect(nombreLimpio('socios.CSV')).toBe('socios-limpio.csv');
  });
});
