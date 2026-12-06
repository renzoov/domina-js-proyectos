// La sincronía entre pestañas: si Chamba está abierta en dos pestañas, lo que cambias en una
// aparece en la otra, sin servidor y sin internet.

// PASO 11: sincronizar las pestañas
// BroadcastChannel es un canal con nombre: todas las pestañas del mismo sitio que abren «chamba»
// reciben lo que cualquiera publica (menos la que lo publicó). No se manda el tablero entero:
// solo el aviso de que cambió, con su id. La otra pestaña lo vuelve a leer de IndexedDB,
// que es la única fuente de verdad.

// Tu código va aquí

// FIN PASO 11
