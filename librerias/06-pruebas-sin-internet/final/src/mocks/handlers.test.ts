// handlers.test.ts (ya hecho): revisa los handlers de los pasos 1 a 3 y el servidor del paso 4.
// Los handlers se prueban sin red: getResponse() de MSW le pasa un pedido (un Request) a una lista de
// handlers y devuelve la respuesta que darían, o undefined si ninguno lo atiende.
import { describe, expect, it } from 'vitest';
import { getResponse } from 'msw';
import * as h from './handlers';
import * as s from './servidor';

const CUSCO = 'https://api.open-meteo.com/v1/forecast?latitude=-13.53&longitude=-71.97&forecast_days=7';
const contestar = (handler: unknown, url = CUSCO) => getResponse([handler as h.Escenario['handler']], new Request(url));

describe('handlers.ts (paso 1)', () => {
  it('normal contesta 200 con el pronóstico guardado de Cusco', async () => {
    const res = await contestar(h.normal);
    expect(res?.status).toBe(200);
    expect(res?.headers.get('content-type')).toContain('application/json');
    const cuerpo = await res!.json();
    expect(cuerpo.daily.time).toHaveLength(7);
    expect(cuerpo.daily.precipitation_probability_max).toEqual([100, 100, 51, 69, 69, 63, 51]);
  });

  it('atiende cualquier pedido a /v1/forecast, con cualquier parámetro, y ningún otro', async () => {
    expect(h.URL_PRONOSTICO).toBe('https://api.open-meteo.com/v1/forecast');
    expect((await contestar(h.normal, `${h.URL_PRONOSTICO}?latitude=35.68&longitude=139.69`))?.status).toBe(200);
    expect(await contestar(h.normal, 'https://api.open-meteo.com/v1/otra-cosa')).toBeUndefined();
  });
});

describe('handlers.ts (paso 2)', () => {
  it('invalido contesta 400 con el motivo, como Open-Meteo', async () => {
    const res = await contestar(h.invalido);
    expect(res?.status).toBe(400);
    expect((await res!.json()).reason).toMatch(/^Forecast days is invalid/);
  });

  it('caido contesta 500 sin cuerpo', async () => {
    const res = await contestar(h.caido);
    expect(res?.status).toBe(500);
    expect(await res!.text()).toBe('');
  });

  it('sinRed corta la conexión (una respuesta de tipo «error»)', async () => {
    expect((await contestar(h.sinRed))?.type).toBe('error');
  });
});

describe('handlers.ts (paso 3)', () => {
  it('vacio contesta 200, pero sin días', async () => {
    const res = await contestar(h.vacio);
    expect(res?.status).toBe(200);
    expect((await res!.json()).daily.time).toEqual([]);
  });

  it('lento tarda (no contesta en medio segundo)', async () => {
    const carrera = await Promise.race([contestar(h.lento).then(() => 'contestó'), new Promise((r) => setTimeout(r, 500, 'esperando'))]);
    expect(carrera).toBe('esperando');
  });

  it('ESCENARIOS tiene los seis, en orden, cada uno con su handler', () => {
    expect(h.ESCENARIOS.map((e) => e.id)).toEqual(['normal', 'invalido', 'caido', 'lento', 'vacio', 'sinRed']);
    expect(h.ESCENARIOS.map((e) => e.dato)).toEqual(['200', '400', '500', '10 s', '200 · []', '—']);
    for (const e of h.ESCENARIOS) expect(e.handler).toBe(h[e.id as keyof typeof h]);
  });
});

describe('servidor.ts (paso 4)', () => {
  it('fetch recibe el pronóstico guardado, sin salir a internet', async () => {
    const res = await fetch(CUSCO);
    const cuerpo = await res.json();
    expect(cuerpo.latitude).toBe(-13.532513);
    expect(cuerpo.daily.time[0]).toBe('2026-12-07');
  });

  it('servidor.use() cambia el escenario en una prueba…', async () => {
    s.servidor.use(h.caido);
    expect((await fetch(CUSCO)).status).toBe(500);
  });

  it('…y resetHandlers() lo devuelve al normal en la siguiente', async () => {
    expect((await fetch(CUSCO)).status).toBe(200);
  });

  it('un pedido que ningún handler atiende falla, en vez de salir a internet', async () => {
    await expect(fetch('https://example.com/')).rejects.toThrow();
  });
});
