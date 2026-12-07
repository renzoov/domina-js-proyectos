// Pruebas de las notas: el título, la dirección y guardarlas.
import { describe, expect, it } from 'vitest';
import { CLAVE, EJEMPLOS, cargar, direccionDe, guardar, notaNueva, tituloDe } from './notas';

describe('las notas (paso 1)', () => {
  it('el título es el primer «# »', () => {
    expect(tituloDe('Algo antes\n\n# Arequipa en dos días\n\n## Para llevar')).toBe('Arequipa en dos días');
  });
  it('sin «# », la primera línea con algo escrito; sin nada, «Sin título»', () => {
    expect(tituloDe('\n\nLista del mercado\n- pan')).toBe('Lista del mercado');
    expect(tituloDe('   \n')).toBe('Sin título');
    expect(tituloDe('## Un subtítulo')).toBe('## Un subtítulo');
  });
  it('la dirección va sin tildes, en minúsculas y con guiones', () => {
    expect(direccionDe('Arequipa en dos días')).toBe('arequipa-en-dos-dias');
    expect(direccionDe('¡Vuelos a Cusco, S/ 89!')).toBe('vuelos-a-cusco-s-89');
    expect(direccionDe('¿¿??')).toBe('nota');
  });
  it('hay tres notas de ejemplo, y la tercera es la trampa', () => {
    expect(EJEMPLOS.map((n) => tituloDe(n.texto))).toEqual(['Arequipa en dos días', 'Ceviche para el domingo', 'Me llegó por WhatsApp']);
    expect(EJEMPLOS[2].texto).toContain('onerror=');
  });
});

/** Un localStorage de mentira, para Node */
function almacenFalso(inicial: Record<string, string> = {}) {
  const datos = new Map(Object.entries(inicial));
  return { getItem: (k: string) => datos.get(k) ?? null, setItem: (k: string, v: string) => void datos.set(k, v), datos };
}

describe('guardar las notas (paso 9)', () => {
  it('la primera vez, cargar() da las de ejemplo, abiertas en la primera', () => {
    const libreta = cargar(almacenFalso());
    expect(libreta.notas).toEqual(EJEMPLOS);
    expect(libreta.actual).toBe('arequipa');
    libreta.notas[0].texto = 'cambiada';
    expect(EJEMPLOS[0].texto).not.toBe('cambiada');
  });
  it('lo que se guarda se vuelve a cargar igual', () => {
    const almacen = almacenFalso();
    const libreta = { notas: [{ id: 'a', texto: '# Una' }, { id: 'b', texto: '# Otra' }], actual: 'b' };
    guardar(almacen, libreta);
    expect(JSON.parse(almacen.datos.get(CLAVE)!)).toEqual(libreta);
    expect(cargar(almacen)).toEqual(libreta);
  });
  it('con algo roto guardado, vuelve a las de ejemplo', () => {
    expect(cargar(almacenFalso({ [CLAVE]: '{no es json' })).notas).toEqual(EJEMPLOS);
    expect(cargar(almacenFalso({ [CLAVE]: '{"notas":[]}' })).notas).toEqual(EJEMPLOS);
    expect(cargar(almacenFalso({ [CLAVE]: '{"notas":[{"id":1}]}' })).notas).toEqual(EJEMPLOS);
  });
  it('si la nota abierta ya no existe, abre la primera', () => {
    expect(cargar(almacenFalso({ [CLAVE]: '{"notas":[{"id":"a","texto":"x"}],"actual":"zzz"}' })).actual).toBe('a');
  });
  it('una nota nueva tiene un id al azar', () => {
    const [a, b] = [notaNueva(), notaNueva()];
    expect(a.id).not.toBe(b.id);
    expect(tituloDe(a.texto)).toBe('Nota nueva');
  });
});
