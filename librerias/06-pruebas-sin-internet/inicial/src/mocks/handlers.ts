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

// Tu código va aquí

// FIN PASO 1


// PASO 2: Cuando el servidor falla
// Tres maneras de fallar, cada una con su handler:
// - invalido: el servidor contesta 400 con el motivo en el cuerpo, como hace Open-Meteo de verdad
//   cuando le pides 30 días. El segundo argumento de HttpResponse.json() lleva el status;
// - caido: un 500 sin cuerpo. new HttpResponse(null, …) arma una respuesta sin cuerpo;
// - sinRed: HttpResponse.error() no es una respuesta con un status: es como si la conexión se cortara.
//   fetch lanza un TypeError, y axios, un error de red.

// Tu código va aquí

// FIN PASO 2


// PASO 3: Lento, vacío y la lista de escenarios
// - lento: el resolver puede ser async. await delay(10_000) espera 10 segundos antes de contestar;
//   el panel se cansa antes (a los 8), y así se prueba el tiempo máximo;
// - vacio: Open-Meteo contesta bien (200), pero sin días. Es un caso que pasa: una ciudad sin datos.
//   { ...cusco, daily: … } copia la respuesta de Cusco y cambia solo los días.
// ESCENARIOS junta los seis, con un id (el nombre de su handler), un título y un dato corto (el status),
// para la lista de la página. El orden de la lista es el de este array.

// Tu código va aquí

// FIN PASO 3
