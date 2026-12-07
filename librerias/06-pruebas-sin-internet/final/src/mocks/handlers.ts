// handlers.ts: lo que contesta MSW en lugar de Open-Meteo. Cada handler dice qué pedido atiende (el
// método y la URL) y qué contesta. Los mismos handlers sirven para las pruebas (en Node, con
// servidor.ts) y para el navegador (con navegador.ts): una sola descripción de la red falsa.
import { delay, http, HttpResponse, type HttpHandler } from 'msw';
import cusco from './cusco.json';

// PASO 1: La respuesta de siempre
// http.get(url, resolver) atiende los GET a esa URL. MSW compara solo la dirección, sin lo que va
// después del «?»: el mismo handler contesta a Cusco, a Tokio y a cualquier parámetro.
// El resolver es una función que devuelve la respuesta. HttpResponse.json() arma una con el cuerpo en
// JSON, el status 200 y el encabezado Content-Type, como la de verdad.
// cusco.json es una respuesta real de Open-Meteo, guardada: así los datos de las pruebas no cambian
// cada día, y se puede escribir que el lunes hay 100 % de lluvia.
export const URL_PRONOSTICO = 'https://api.open-meteo.com/v1/forecast';

export const normal = http.get(URL_PRONOSTICO, () => HttpResponse.json(cusco));
// FIN PASO 1


// PASO 2: Cuando el servidor falla
// Tres maneras de fallar, cada una con su handler:
// - invalido: el servidor contesta 400 con el motivo en el cuerpo, como hace Open-Meteo de verdad
//   cuando le pides 30 días. El segundo argumento de HttpResponse.json() lleva el status;
// - caido: un 500 sin cuerpo. new HttpResponse(null, …) arma una respuesta sin cuerpo;
// - sinRed: HttpResponse.error() no es una respuesta con un status: es como si la conexión se cortara.
//   fetch lanza un TypeError, y axios, un error de red.
export const invalido = http.get(URL_PRONOSTICO, () =>
  HttpResponse.json({ error: true, reason: 'Forecast days is invalid. Allowed range 0 to 16. Given 30.' }, { status: 400 }),
);

export const caido = http.get(URL_PRONOSTICO, () => new HttpResponse(null, { status: 500, statusText: 'Internal Server Error' }));

export const sinRed = http.get(URL_PRONOSTICO, () => HttpResponse.error());
// FIN PASO 2


// PASO 3: Lento, vacío y la lista de escenarios
// - lento: el resolver puede ser async. await delay(10_000) espera 10 segundos antes de contestar;
//   el panel se cansa antes (a los 8), y así se prueba el tiempo máximo;
// - vacio: Open-Meteo contesta bien (200), pero sin días. Es un caso que pasa: una ciudad sin datos.
//   { ...cusco, daily: … } copia la respuesta de Cusco y cambia solo los días.
// ESCENARIOS junta los seis, con un id (el nombre de su handler), un título y un dato corto (el status),
// para la lista de la página. El orden de la lista es el de este array.
export const lento = http.get(URL_PRONOSTICO, async () => {
  await delay(10_000);
  return HttpResponse.json(cusco);
});

export const vacio = http.get(URL_PRONOSTICO, () =>
  HttpResponse.json({ ...cusco, daily: { time: [], precipitation_probability_max: [], precipitation_sum: [] } }),
);

export interface Escenario {
  id: string;
  titulo: string;
  dato: string;
  handler: HttpHandler;
}

export const ESCENARIOS: Escenario[] = [
  { id: 'normal', titulo: 'Respuesta normal', dato: '200', handler: normal },
  { id: 'invalido', titulo: 'Pedido inválido', dato: '400', handler: invalido },
  { id: 'caido', titulo: 'El servidor se cae', dato: '500', handler: caido },
  { id: 'lento', titulo: 'Muy lento', dato: '10 s', handler: lento },
  { id: 'vacio', titulo: 'Datos vacíos', dato: '200 · []', handler: vacio },
  { id: 'sinRed', titulo: 'Sin red', dato: '—', handler: sinRed },
];
// FIN PASO 3
