// ids.ts: un identificador para cada socio. Dos formas: la que ya trae el navegador y la de la librería uuid.

// PASO 3: un id para cada socio
// crypto.randomUUID() viene con el navegador y con Node: un UUID versión 4, todo al azar. Alcanza
// casi siempre, sin instalar nada. La librería uuid suma la versión 7: empieza con la hora (los
// primeros 48 bits son milisegundos desde 1970) y sigue al azar. Por eso los ids v7 se ordenan
// solos por fecha, y una base de datos los guarda en orden, más rápido. De un v7 se puede sacar
// cuándo se creó; de un v4, no.

// Tu código va aquí

// FIN PASO 3
