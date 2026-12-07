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
function montar(opciones?: Parameters<typeof montarPanel>[2]) {
  const raiz = document.createElement('div');
  document.body.append(raiz);
  montarPanel(raiz, porId('cusco'), opciones).cargar();
  return { raiz, ...within(raiz) };
}

describe('el panel (paso 8)', () => {
  it('mientras espera, está ocupado y lo dice', async () => {
    servidor.use(lento);
    const { raiz, getByRole } = montar();
    expect(raiz.getAttribute('aria-busy')).toBe('true');
    expect(getByRole('status').textContent).toContain('Esperando a Open-Meteo');
  });

  it('con la respuesta normal, contesta la pregunta y dice los números del gráfico', async () => {
    const { raiz, findByRole, getByText, queryByRole } = montar();
    const grafico = await findByRole('img', { name: /Cusco: probabilidad de lluvia/ });
    expect(grafico.getAttribute('aria-label')).toContain('100, 100, 51, 69, 69, 63, 51 %');
    expect(getByText('Sí:')).toBeTruthy();
    expect(within(raiz.querySelector('ul')!).getAllByRole('listitem')).toHaveLength(7);
    expect(queryByRole('alert')).toBeNull();
    expect(raiz.getAttribute('aria-busy')).toBe('false');
  });

  it('con un 400, avisa con el motivo de Open-Meteo', async () => {
    servidor.use(invalido);
    const { findByRole } = montar();
    expect((await findByRole('alert')).textContent).toContain('El servidor contestó 400: Forecast days is invalid');
  });

  it('con un 500, avisa y ofrece reintentar', async () => {
    servidor.use(caido);
    const { findByRole, getByRole } = montar();
    expect((await findByRole('alert')).textContent).toContain('500');
    expect(getByRole('button', { name: 'Reintentar' })).toBeTruthy();
  });

  it('si tarda más que el tiempo máximo, avisa que se cortó', async () => {
    servidor.use(lento);
    const { findByRole } = montar({ tiempo: 50 });
    expect((await findByRole('alert')).textContent).toContain('Tardó más de 50 ms');
  });

  it('con datos vacíos, no hay error: dice que no hay días', async () => {
    servidor.use(vacio);
    const { findByText, queryByRole } = montar();
    expect(await findByText('Sin días para mostrar')).toBeTruthy();
    expect(queryByRole('alert')).toBeNull();
  });

  it('Reintentar vuelve a pedir: sin red la primera vez, bien la segunda', async () => {
    servidor.use(http.get(URL_PRONOSTICO, () => HttpResponse.error(), { once: true }));
    const persona = userEvent.setup();
    const { findByRole, getByRole, queryByRole } = montar();
    expect((await findByRole('alert')).textContent).toContain('No hubo conexión');
    await persona.click(getByRole('button', { name: 'Reintentar' }));
    expect(await findByRole('img', { name: /Cusco: probabilidad de lluvia/ })).toBeTruthy();
    expect(queryByRole('alert')).toBeNull();
  });
});
// FIN PASO 8
