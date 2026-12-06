// La sincronía entre pestañas: si Chamba está abierta en dos pestañas, lo que cambias en una
// aparece en la otra, sin servidor y sin internet.

// PASO 11: sincronizar las pestañas
// BroadcastChannel es un canal con nombre: todas las pestañas del mismo sitio que abren «chamba»
// reciben lo que cualquiera publica (menos la que lo publicó). No se manda el tablero entero:
// solo el aviso de que cambió, con su id. La otra pestaña lo vuelve a leer de IndexedDB,
// que es la única fuente de verdad.
export interface Aviso {
  tipo: 'cambio';
  tablero: string;
}

const canal = new BroadcastChannel('chamba');

export function avisarCambio(tablero: string): void {
  canal.postMessage({ tipo: 'cambio', tablero } satisfies Aviso);
}

export function alCambiarEnOtra(hacer: (tablero: string) => void): void {
  canal.addEventListener('message', (e: MessageEvent<Aviso>) => {
    if (e.data?.tipo === 'cambio') hacer(e.data.tablero);
  });
}
// FIN PASO 11
