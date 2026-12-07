// Pruebas del lector: Papa Parse con un texto (en Node no hay FileReader, pero leerCsv acepta texto).
import { describe, expect, it } from 'vitest';
import { columnaDe, leerCsv, type Avance, type FilaCsv } from './lector';

async function leer(texto: string) {
  const filas: FilaCsv[] = [];
  const avances: Avance[] = [];
  const total = await leerCsv(texto, (nuevas, avance) => {
    filas.push(...nuevas);
    avances.push(avance);
  });
  return { filas, avances, total };
}

describe('leer el CSV (paso 4)', () => {
  it('lleva los títulos a los nuestros, sin importar tildes ni mayúsculas', () => {
    expect(['Nombre', 'EMAIL', 'Teléfono', 'Fecha nacimiento', 'celular'].map(columnaDe)).toEqual(['nombre', 'correo', 'telefono', 'fecha', 'telefono']);
  });
  it('entiende comillas, comas adentro y finales de línea de Windows', async () => {
    const { filas, total } = await leer('nombre,email,celular,fecha_nacimiento\r\n"Ríos, Ana",ana@x.pe,987 654 321,01/02/1990\r\n\r\nBeto,beto@x.pe,912345678,03/04/2000\r\n');
    expect(total).toBe(2);
    expect(filas[0].crudo).toEqual({ nombre: 'Ríos, Ana', correo: 'ana@x.pe', telefono: '987 654 321', fecha: '01/02/1990' });
    expect(filas.map((f) => f.linea)).toEqual([2, 3]);
    expect(filas[0].celdas.map((c) => c.columna)).toEqual(['nombre', 'correo', 'telefono', 'fecha']);
  });
  it('una columna que falta llega vacía, y la foto como null', async () => {
    const { filas } = await leer('nombre,correo\nAna,ana@x.pe\n');
    expect(filas[0].crudo.telefono).toBe('');
    expect(filas[0].foto).toBeNull();
  });
  it('un archivo grande llega en varias partes, y la última dice que terminó', async () => {
    const texto = 'nombre,correo\n' + Array.from({ length: 1000 }, (_, i) => `Socio ${i},socio${i}@x.pe`).join('\n');
    const { avances, total } = await leer(texto);
    expect(total).toBe(1000);
    expect(avances.length).toBeGreaterThan(3);
    expect(avances.at(-1)).toMatchObject({ parte: avances.at(-1)!.partes, filas: 1000 });
  });
});
