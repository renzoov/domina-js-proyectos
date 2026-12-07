// Pruebas de api.ts con Vitest: npm test. No usan internet: cambian fetch, y el «adaptador» de axios
// (la pieza que de verdad hace el pedido), por funciones que contestan lo que la prueba quiere.
// En el proyecto 6 vas a hacer esto mismo, pero mejor, con MSW.
import { AxiosError, type AxiosAdapter, type AxiosResponse, type InternalAxiosRequestConfig } from 'axios';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { clima, crearTurnos, ErrorClima, pedirConAxios, pedirConFetch } from './api';
import { porId } from './ciudades';
import type { Pronostico } from './clima';

const cusco = porId('cusco');
const PRONOSTICO: Pronostico = {
  timezone: 'America/Lima',
  daily: { time: ['2026-12-07'], precipitation_probability_max: [100], precipitation_sum: [11.2] },
};
const MOTIVO = 'Forecast days is invalid. Allowed range 0 to 16. Given 30.';
const json = (cuerpo: unknown, status = 200) => new Response(JSON.stringify(cuerpo), { status, headers: { 'Content-Type': 'application/json' } });

/** Lo que lanza una promesa (o falla la prueba si se cumple) */
const error = async (promesa: Promise<unknown>) => {
  try {
    await promesa;
  } catch (e) {
    return e as ErrorClima;
  }
  throw new Error('la promesa se cumplió');
};

describe('Pedir con fetch (paso 3)', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('arma la URL con los parámetros y devuelve el pronóstico', async () => {
    const fetch = vi.fn(async () => json(PRONOSTICO));
    vi.stubGlobal('fetch', fetch);
    const r = await pedirConFetch(cusco);
    expect(r.pronostico).toEqual(PRONOSTICO);
    expect(r.estado).toBe(200);
    expect(r.ms).toBeGreaterThanOrEqual(0);
    expect(r.url).toBe('https://api.open-meteo.com/v1/forecast?latitude=-13.53&longitude=-71.97&daily=precipitation_probability_max%2Cprecipitation_sum&timezone=auto&forecast_days=7');
    expect(fetch).toHaveBeenCalledWith(r.url, { signal: expect.any(AbortSignal) });
  });

  it('un 400 no es un error para fetch: hay que revisar res.ok, y el motivo viene en el cuerpo', async () => {
    vi.stubGlobal('fetch', async () => json({ error: true, reason: MOTIVO }, 400));
    const e = await error(pedirConFetch(cusco, { dias: 30 }));
    expect(e).toBeInstanceOf(ErrorClima);
    expect(e).toMatchObject({ tipo: 'respuesta', estado: 400, message: `El servidor contestó 400: ${MOTIVO}` });
  });

  it('si tarda más que el tiempo máximo, lo cancela', async () => {
    // Un fetch que nunca contesta: solo termina si lo cancelan
    vi.stubGlobal('fetch', (_url: string, { signal }: RequestInit) => new Promise((_, no) => signal!.addEventListener('abort', () => no(signal!.reason))));
    expect(await error(pedirConFetch(cusco, { tiempo: 20 }))).toMatchObject({ tipo: 'tiempo', message: 'Tardó más de 20 ms y se canceló.' });
    const turno = new AbortController();
    const pedido = pedirConFetch(cusco, { senal: turno.signal });
    turno.abort();
    expect((await error(pedido)).tipo).toBe('cancelado');
  });

  it('sin conexión, fetch lanza un TypeError: es un error de red', async () => {
    vi.stubGlobal('fetch', async () => {
      throw new TypeError('Failed to fetch');
    });
    expect(await error(pedirConFetch(cusco))).toMatchObject({ tipo: 'red', message: 'No hubo conexión con el servidor del clima.' });
  });
});

describe('Pedir con axios (paso 4)', () => {
  // El adaptador de siempre se guarda antes de cada prueba y se repone después
  let original: typeof clima.defaults.adapter;
  beforeEach(() => {
    original = clima.defaults.adapter;
  });
  afterEach(() => {
    clima.defaults.adapter = original;
  });
  /** Cambia el adaptador del cliente: recibe la config de cada pedido y contesta o falla */
  const adaptador = (fn: (config: InternalAxiosRequestConfig) => Promise<AxiosResponse>) => {
    const espia = vi.fn<AxiosAdapter>(fn);
    clima.defaults.adapter = espia;
    return espia;
  };
  const respuesta = (config: InternalAxiosRequestConfig, data: unknown, status = 200): AxiosResponse => ({ data, status, statusText: '', headers: {}, config });

  it('el cliente sabe la dirección base y el tiempo máximo', () => {
    expect(clima.defaults.baseURL).toBe('https://api.open-meteo.com/v1');
    expect(clima.defaults.timeout).toBe(8000);
  });

  it('manda los params como objeto, y devuelve la URL que armó axios y lo que tardó', async () => {
    const espia = adaptador(async (config) => respuesta(config, PRONOSTICO));
    const r = await pedirConAxios(cusco);
    expect(espia.mock.calls[0][0].params).toMatchObject({ latitude: -13.53, longitude: -71.97, forecast_days: 7 });
    expect(r.pronostico).toEqual(PRONOSTICO);
    expect(r.url).toBe('https://api.open-meteo.com/v1/forecast?latitude=-13.53&longitude=-71.97&daily=precipitation_probability_max,precipitation_sum&timezone=auto&forecast_days=7');
    expect(r.ms).toBeGreaterThanOrEqual(0);
  });

  it('un 400 sí es un error para axios, y el interceptor lo traduce a un ErrorClima', async () => {
    adaptador(async (config) => {
      throw new AxiosError('Request failed with status code 400', AxiosError.ERR_BAD_REQUEST, config, {}, respuesta(config, { error: true, reason: MOTIVO }, 400));
    });
    const e = await error(pedirConAxios(cusco, { dias: 30 }));
    expect(e).toBeInstanceOf(ErrorClima);
    expect(e).toMatchObject({ tipo: 'respuesta', estado: 400, message: `El servidor contestó 400: ${MOTIVO}` });
  });

  it('el tiempo máximo es una opción: si se pasa, axios falla con ECONNABORTED', async () => {
    const espia = adaptador(async (config) => {
      throw new AxiosError(`timeout of ${config.timeout}ms exceeded`, AxiosError.ECONNABORTED, config);
    });
    expect(await error(pedirConAxios(cusco, { tiempo: 1 }))).toMatchObject({ tipo: 'tiempo', message: 'Tardó más de 1 ms y se canceló.' });
    expect(espia.mock.calls[0][0].timeout).toBe(1);
  });

  it('sin respuesta del servidor, es un error de red', async () => {
    adaptador(async (config) => {
      throw new AxiosError('Network Error', AxiosError.ERR_NETWORK, config);
    });
    expect((await error(pedirConAxios(cusco))).tipo).toBe('red');
  });
});

describe('Uno a la vez (paso 7)', () => {
  it('cada turno nuevo cancela el anterior', () => {
    const nuevoTurno = crearTurnos();
    const primero = nuevoTurno();
    expect(primero.aborted).toBe(false);
    const segundo = nuevoTurno();
    expect(primero.aborted).toBe(true);
    expect(segundo.aborted).toBe(false);
  });
});
