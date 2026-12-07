// @vitest-environment jsdom
// panel.test.ts: el panel entero, como lo usaría una persona, en cada escenario. La línea de arriba le
// dice a Vitest que este archivo corre en jsdom, un navegador de mentira hecho en JavaScript: hay
// document, elementos y eventos, pero nada se dibuja.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { within } from '@testing-library/dom';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { porId } from './ciudades';
import { montarPanel } from './panel';
import { servidor } from './mocks/servidor';
import { caido, invalido, lento, URL_PRONOSTICO, vacio } from './mocks/handlers';

// jsdom no dibuja: un <canvas> no tiene con qué pintar, y Chart.js no puede crear el gráfico. vi.mock()
// cambia el módulo graficos.ts entero por uno de mentira, con las mismas funciones, que no hacen nada.
// El resto del panel es el de verdad.
vi.mock('./graficos', () => ({ crearGrafico: () => ({}), mostrar: () => {} }));

afterEach(() => document.body.replaceChildren());

// PASO 8: El panel en cada escenario, con Testing Library
// montar() arma el panel en un <div> nuevo, empieza a cargar y devuelve las consultas de Testing
// Library para ese <div> (within): getByRole, findByRole, queryByRole… Buscan como una persona,
// por el rol y el nombre que se lee, no por clases ni ids: si la prueba encuentra el botón
// «Reintentar», un lector de pantalla también.
// - getBy… busca ya, y falla si no está;
// - findBy… espera (hasta un segundo) a que aparezca: para lo que llega después del pedido;
// - queryBy… devuelve null si no está: para revisar que algo NO aparezca.
// userEvent.setup() simula a la persona: click() hace los eventos de un clic de verdad.
// En la prueba de Reintentar, el handler lleva { once: true }: contesta una sola vez, y después ya no
// está. El primer pedido se encuentra sin red, y el segundo, el escenario normal.

// Tu código va aquí

// FIN PASO 8
