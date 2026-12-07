// Pruebas de clima.ts con Vitest: npm test. Cada describe dice de qué paso es.
import { describe, expect, it } from 'vitest';
import { porId } from './ciudades';
import { aDias, etiqueta, leerPreferencias, parametros, veredicto, type Dia, type Pronostico } from './clima';

/** Una semana con estas probabilidades, desde el lunes 7 de diciembre de 2026 */
const semana = (...probabilidades: number[]): Dia[] =>
  probabilidades.map((probabilidad, i) => ({ fecha: `2026-12-${String(7 + i).padStart(2, '0')}`, probabilidad, milimetros: 0 }));

describe('La pregunta y la respuesta (paso 1)', () => {
  it('parametros() pide la lluvia de 7 días en la hora de la ciudad', () => {
    expect(parametros(porId('cusco'))).toEqual({
      latitude: -13.53,
      longitude: -71.97,
      daily: 'precipitation_probability_max,precipitation_sum',
      timezone: 'auto',
      forecast_days: 7,
    });
    expect(parametros(porId('lima'), 3).forecast_days).toBe(3);
  });

  it('aDias() junta los arrays de Open-Meteo en un día por fecha, y un null cuenta como 0', () => {
    const pronostico: Pronostico = {
      timezone: 'America/Lima',
      daily: { time: ['2026-12-07', '2026-12-08'], precipitation_probability_max: [100, null], precipitation_sum: [11.2, 0.4] },
    };
    expect(aDias(pronostico)).toEqual([
      { fecha: '2026-12-07', probabilidad: 100, milimetros: 11.2 },
      { fecha: '2026-12-08', probabilidad: 0, milimetros: 0.4 },
    ]);
  });

  it('aDias() devuelve una lista vacía si la respuesta no trae días', () => {
    expect(aDias({} as Pronostico)).toEqual([]);
    expect(aDias({ timezone: 'GMT', daily: { time: [], precipitation_probability_max: [], precipitation_sum: [] } })).toEqual([]);
  });
});

describe('¿Llevo paraguas? (paso 2)', () => {
  it('etiqueta() escribe la fecha corta, con mayúscula, sin correrse de día', () => {
    expect(etiqueta('2026-12-07')).toBe('Lun 7');
    expect(etiqueta('2026-12-13')).toBe('Dom 13');
    expect(etiqueta('2026-12-09', 'largo')).toBe('miércoles');
  });

  it('veredicto(): sí, si hoy llega al 60 %, y dice si mañana también', () => {
    expect(veredicto(semana(100, 100, 51))).toEqual({ respuesta: 'si', titulo: 'Sí', detalle: 'hoy hay 100 % de probabilidad de lluvia, y mañana, 100 %.' });
    expect(veredicto(semana(60, 10)).detalle).toBe('hoy hay 60 % de probabilidad de lluvia.');
  });

  it('veredicto(): por si acaso, entre 30 y 59 %', () => {
    expect(veredicto(semana(45, 90))).toMatchObject({ respuesta: 'quizas', titulo: 'Por si acaso' });
  });

  it('veredicto(): hoy no, pero avisa el primer día de lluvia probable', () => {
    expect(veredicto(semana(10, 20, 80, 95))).toEqual({ respuesta: 'no', titulo: 'Hoy no', detalle: 'solo 10 %. El miércoles, sí: 80 %.' });
  });

  it('veredicto(): no, con la probabilidad más alta de la semana, o sin ninguna', () => {
    expect(veredicto(semana(0, 13, 4)).detalle).toBe('ningún día de la semana pasa del 13 %.');
    expect(veredicto(semana(0, 0, 0)).detalle).toBe('no se espera lluvia en toda la semana.');
    expect(veredicto([]).respuesta).toBe('nose');
  });
});

describe('Recordar lo que elegiste (paso 10)', () => {
  const con = (texto: string | null) => ({ getItem: () => texto });

  it('lee lo guardado', () => {
    expect(leerPreferencias(con('{"ciudad":"madrid","comparar":"lima","via":"fetch"}'))).toEqual({ ciudad: 'madrid', comparar: 'lima', via: 'fetch' });
  });

  it('sin nada guardado, o con un JSON roto, usa lo de siempre', () => {
    const deSiempre = { ciudad: 'cusco', comparar: 'tokio', via: 'axios' };
    expect(leerPreferencias(con(null))).toEqual(deSiempre);
    expect(leerPreferencias(con('{roto'))).toEqual(deSiempre);
    expect(leerPreferencias(con('null'))).toEqual(deSiempre);
  });

  it('cambia solo el dato que no sirve', () => {
    expect(leerPreferencias(con('{"ciudad":"atlantida","comparar":"lima","via":"xhr"}'))).toEqual({ ciudad: 'cusco', comparar: 'lima', via: 'axios' });
    expect(leerPreferencias(con('{"ciudad":"toString"}')).ciudad).toBe('cusco');
  });
});
