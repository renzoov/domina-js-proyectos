// Las pruebas de las favoritas (paso 7). Ya están hechas. Node no tiene IndexedDB: fake-indexeddb
// pone una de mentira, que guarda en la memoria y funciona igual.
import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { CIUDADES, INICIALES } from './ciudades';
import { abrir, guardar, listar, quitar } from './favoritas';

const ciudad = (id: string) => CIUDADES.find((c) => c.id === id)!;
let n = 0;
/** Cada prueba usa su propia base, para no ver lo que guardó otra */
const nueva = (iniciales = INICIALES) => abrir(`prueba-${n++}`, iniciales);

describe('las favoritas en IndexedDB (paso 7)', () => {
  it('una base nueva trae las favoritas iniciales, en orden', async () => {
    const db = await nueva();
    expect((await listar(db)).map((f) => f.nombre)).toEqual(['Lima', 'Cusco', 'Kioto', 'Lisboa']);
  });

  it('guardar() agrega al final, y guardar dos veces la misma no la repite', async () => {
    const db = await nueva();
    await guardar(db, ciudad('barcelona'));
    await guardar(db, ciudad('barcelona'));
    const favoritas = await listar(db);
    expect(favoritas.map((f) => f.id)).toEqual(['lima', 'cusco', 'kioto', 'lisboa', 'barcelona']);
    expect(favoritas.at(-1)).toMatchObject({ nombre: 'Barcelona', pais: 'España', lat: 41.3874, lng: 2.1686 });
  });

  it('quitar() la borra', async () => {
    const db = await nueva();
    await quitar(db, 'cusco');
    expect((await listar(db)).map((f) => f.id)).toEqual(['lima', 'kioto', 'lisboa']);
  });

  it('las iniciales se ponen una sola vez: al volver a abrir la base, sigue lo que había', async () => {
    const nombre = `prueba-${n++}`;
    const db = await abrir(nombre, INICIALES);
    await quitar(db, 'lima');
    db.close();
    const otraVez = await abrir(nombre, INICIALES);
    expect((await listar(otraVez)).map((f) => f.id)).toEqual(['cusco', 'kioto', 'lisboa']);
  });
});
