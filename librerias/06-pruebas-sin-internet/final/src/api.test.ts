// api.test.ts: las pruebas de las dos maneras de pedir (fetch y axios), contra los escenarios de MSW.
// Corren en Node: MSW (servidor.ts) contesta en lugar de Open-Meteo, y ningún pedido sale a internet.
import { describe, expect, it } from 'vitest';
import { http, HttpResponse } from 'msw';
import { pedirConAxios, pedirConFetch } from './api';
import { porId } from './ciudades';
import { aDias } from './clima';
import { servidor } from './mocks/servidor';
import { caido, invalido, lento, sinRed, URL_PRONOSTICO, vacio } from './mocks/handlers';

const cusco = porId('cusco');

// PASO 5: Probar las dos vías con cada escenario
// describe.each() repite el mismo grupo de pruebas con cada fila de la tabla: una vez con fetch y otra
// con axios. $nombre pone el nombre de la fila en el título.
// Sin hacer nada, contesta el escenario normal (el de servidor.ts). Para los otros, servidor.use()
// agrega un handler solo para esa prueba: va primero en la lista, así que gana. Al terminar la prueba,
// resetHandlers() (en servidor.ts) lo saca.
// Con rejects.toMatchObject() se revisa que la promesa falle con un ErrorClima del tipo esperado:
// las dos vías tienen que fallar igual, aunque fetch y axios lancen errores muy distintos.
describe.each([
  { nombre: 'fetch', pedir: pedirConFetch },
  { nombre: 'axios', pedir: pedirConAxios },
])('$nombre (paso 5)', ({ pedir }) => {
  it('con la respuesta normal, trae los 7 días de Cusco', async () => {
    const { pronostico, estado } = await pedir(cusco);
    expect(estado).toBe(200);
    expect(aDias(pronostico).map((d) => d.probabilidad)).toEqual([100, 100, 51, 69, 69, 63, 51]);
  });

  it('un 400 es un error de respuesta, con el motivo de Open-Meteo', async () => {
    servidor.use(invalido);
    await expect(pedir(cusco)).rejects.toMatchObject({ tipo: 'respuesta', estado: 400, message: expect.stringContaining('Forecast days is invalid') });
  });

  it('un 500 también', async () => {
    servidor.use(caido);
    await expect(pedir(cusco)).rejects.toMatchObject({ tipo: 'respuesta', estado: 500 });
  });

  it('sin red, es un error de red', async () => {
    servidor.use(sinRed);
    await expect(pedir(cusco)).rejects.toMatchObject({ tipo: 'red' });
  });
});
// FIN PASO 5


// PASO 6: Lento, vacío y lo que se pidió
// - lento tarda 10 segundos. La prueba no espera tanto: le da al pedido un tiempo máximo de 50 ms, y
//   revisa que se corte con un error de tiempo. Así se prueba el corte en un instante;
// - vacio contesta bien: el pedido no falla, pero aDias() da una lista vacía;
// - el último handler no contesta algo raro: mira el pedido. El resolver recibe { request }, el Request
//   que llegó; con new URL(request.url) se leen sus parámetros. Lo guarda en «pedido» y contesta lo
//   de siempre. Después, la prueba revisa que el panel haya pedido lo que tenía que pedir: las
//   coordenadas de Cusco, la zona horaria y 7 días.
describe.each([
  { nombre: 'fetch', pedir: pedirConFetch },
  { nombre: 'axios', pedir: pedirConAxios },
])('$nombre (paso 6)', ({ pedir }) => {
  it('si tarda más que el tiempo máximo, se corta con un error de tiempo', async () => {
    servidor.use(lento);
    await expect(pedir(cusco, { tiempo: 50 })).rejects.toMatchObject({ tipo: 'tiempo' });
  });

  it('con datos vacíos no falla: da una semana sin días', async () => {
    servidor.use(vacio);
    const { pronostico } = await pedir(cusco);
    expect(aDias(pronostico)).toEqual([]);
  });

  it('pide las coordenadas de la ciudad, la zona horaria y 7 días', async () => {
    let pedido: URL | undefined;
    servidor.use(http.get(URL_PRONOSTICO, ({ request }) => {
      pedido = new URL(request.url);
      return HttpResponse.json({ daily: { time: [], precipitation_probability_max: [], precipitation_sum: [] } });
    }));
    await pedir(cusco);
    expect(pedido?.searchParams.get('latitude')).toBe(String(cusco.lat));
    expect(pedido?.searchParams.get('longitude')).toBe(String(cusco.lng));
    expect(pedido?.searchParams.get('timezone')).toBe('auto');
    expect(pedido?.searchParams.get('forecast_days')).toBe('7');
  });
});
// FIN PASO 6
