// Las pruebas de Cortito, con node:test y node:assert: sin librerías.
// Se corren con `npm test` (que es `node --test`): Node busca los archivos que terminan en .test.js.
// Cada corrida usa una base de datos en memoria y un puerto libre, así que no toca tu enlaces.db.

import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';

// PASO 13: probar el servidor con node:test
// Las funciones que validan se prueban solas, con muchos casos. El servidor se prueba entero: se
// levanta en un puerto libre (el 0 le dice al sistema «dame cualquiera») y se le pide con fetch.

// Tu código va aquí

// FIN PASO 13
