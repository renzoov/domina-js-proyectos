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

// Tu código va aquí

// FIN PASO 5


// PASO 6: Lento, vacío y lo que se pidió
// - lento tarda 10 segundos. La prueba no espera tanto: le da al pedido un tiempo máximo de 50 ms, y
//   revisa que se corte con un error de tiempo. Así se prueba el corte en un instante;
// - vacio contesta bien: el pedido no falla, pero aDias() da una lista vacía;
// - el último handler no contesta algo raro: mira el pedido. El resolver recibe { request }, el Request
//   que llegó; con new URL(request.url) se leen sus parámetros. Lo guarda en «pedido» y contesta lo
//   de siempre. Después, la prueba revisa que el panel haya pedido lo que tenía que pedir: las
//   coordenadas de Cusco, la zona horaria y 7 días.

// Tu código va aquí

// FIN PASO 6
