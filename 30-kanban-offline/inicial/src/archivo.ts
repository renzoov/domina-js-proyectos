// Exportar un tablero a un archivo .json, e importarlo de vuelta (en este equipo o en otro).

import type { Tablero } from './tipos';

// PASO 12: exportar e importar
// Exportar arma un Blob con el JSON del tablero y lo descarga con un enlace temporal.
// Importar es lo delicado: el archivo viene de afuera, y JSON.parse devuelve «unknown» (cualquier
// cosa). revisarTablero mira campo por campo antes de confiar en él. Es una función de aserción
// («asserts x is Tablero»): si vuelve sin lanzar un error, TypeScript ya trata el dato como un
// Tablero. Si algo no calza, el error dice qué.

// Tu código va aquí

// FIN PASO 12
