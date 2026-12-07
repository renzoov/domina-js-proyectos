// navegador.ts: MSW en el navegador, con los mismos handlers que las pruebas. Acá no hay Node: MSW
// registra un Service Worker (public/mockServiceWorker.js), un programa que el navegador pone entre la
// página y la red, y que ve pasar cada pedido.
import { setupWorker } from 'msw/browser';
import { ESCENARIOS, normal, type Escenario } from './handlers';

// PASO 9: El doble, también en la página
// setupWorker() es el setupServer() del navegador: misma idea, mismos handlers. worker.start()
// registra el Service Worker y espera a que esté listo: hasta entonces, un pedido saldría a internet.
// Por eso main.ts espera arrancarMocks() antes de cargar el panel.
// - serviceWorker.url: dónde está el archivo del Service Worker. BASE_URL es la base de Vite («./»):
//   así lo encuentra aunque la página no esté en la raíz del sitio;
// - onUnhandledFrame: 'bypass': lo que ningún handler atiende (el CSS, las fuentes) sigue de largo, en
//   silencio. En las pruebas era 'error'; acá la página sí necesita bajar sus propios archivos.
// En un proyecto de verdad, esto solo corre en desarrollo (if (import.meta.env.DEV)). Acá queda también
// en la página publicada, porque la página es justamente para ver a MSW trabajando.
export const worker = setupWorker(normal);

export function arrancarMocks() {
  return worker.start({
    serviceWorker: { url: `${import.meta.env.BASE_URL}mockServiceWorker.js` },
    onUnhandledFrame: 'bypass',
  });
}
// FIN PASO 9


// PASO 10: Elegir el escenario y ver lo que pasa
// elegir() cambia la red de mentira: resetHandlers(handler) reemplaza la lista entera por ese solo
// handler. El escenario también queda en la dirección (?escenario=invalido) con history.replaceState,
// sin recargar: así, si la recargas o la compartes, abre en el mismo escenario.
// alPedir() avisa de cada pedido a Open-Meteo, con los eventos de MSW (worker.events):
// - request:start: un pedido salió de la página (lleva un requestId, el mismo en todos sus eventos);
// - request:match: un handler lo atiende (así se sabe que contesta MSW, y no internet);
// - response:mocked y response:bypass: llegó la respuesta. Con HttpResponse.error(), es de tipo «error».
// Los demás pedidos de la página (los archivos) no interesan: se filtran por la dirección.
export function escenarioDeLaDireccion(): Escenario {
  const id = new URLSearchParams(location.search).get('escenario');
  return ESCENARIOS.find((e) => e.id === id) ?? ESCENARIOS[0];
}

export function elegir(escenario: Escenario): void {
  worker.resetHandlers(escenario.handler);
  const url = new URL(location.href);
  url.searchParams.set('escenario', escenario.id);
  history.replaceState(null, '', url);
}

export type Evento =
  | { id: string; momento: 'salio'; url: URL }
  | { id: string; momento: 'contesto'; url: URL; estado: number | 'sin red'; quien: 'MSW' | 'internet' };

export function alPedir(avisar: (evento: Evento) => void): void {
  const esDelClima = (url: URL) => url.hostname === 'api.open-meteo.com';
  worker.events.on('request:start', ({ request, requestId }) => {
    const url = new URL(request.url);
    if (esDelClima(url)) avisar({ id: requestId, momento: 'salio', url });
  });
  const atendidos = new Set<string>();
  worker.events.on('request:match', ({ requestId }) => atendidos.add(requestId));
  for (const tipo of ['response:mocked', 'response:bypass'] as const) {
    worker.events.on(tipo, ({ request, requestId, response }) => {
      const url = new URL(request.url);
      const estado = response.type === 'error' ? 'sin red' : response.status;
      if (esDelClima(url)) avisar({ id: requestId, momento: 'contesto', url, estado, quien: atendidos.has(requestId) ? 'MSW' : 'internet' });
      atendidos.delete(requestId);
    });
  }
}
// FIN PASO 10
