// servidor.ts: MSW en Node, para las pruebas de Vitest. Vitest corre este archivo antes de cada archivo
// de pruebas (está en setupFiles, en vite.config.ts), y las pruebas lo importan para cambiar el escenario.
import { afterAll, afterEach, beforeAll } from 'vitest';
import { setupServer } from 'msw/node';
import { normal } from './handlers';

// PASO 4: Un servidor de mentira para las pruebas
// setupServer() no levanta ningún servidor: se mete entre tu código y la red. Cuando fetch o axios
// piden algo, MSW lo ve antes de que salga, y si un handler lo atiende, contesta él.
// Empieza con el escenario normal. Los tres «ganchos» de Vitest lo manejan:
// - beforeAll: listen() lo prende antes de la primera prueba. onUnhandledFrame: 'error' hace fallar
//   cualquier pedido que ningún handler atienda: ninguna prueba sale a internet sin que te enteres;
// - afterEach: resetHandlers() saca lo que una prueba agregó con servidor.use(), para que la
//   siguiente empiece con el escenario normal;
// - afterAll: close() lo apaga.
export const servidor = setupServer(normal);

beforeAll(() => servidor.listen({ onUnhandledFrame: 'error' }));
afterEach(() => servidor.resetHandlers());
afterAll(() => servidor.close());
// FIN PASO 4
