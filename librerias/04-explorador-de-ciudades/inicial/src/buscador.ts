// buscador.ts: buscar ciudades aunque el nombre venga con errores, con Fuse.js. También arma lo que se
// pinta de cada resultado (qué letras coinciden) y explica por qué apareció. No toca la pantalla:
// Vitest lo prueba en Node.
import Fuse from 'fuse.js';
import type { Ciudad } from './ciudades';

// PASO 1: buscar con Fuse.js
// Fuse.js hace una «búsqueda difusa»: no busca el texto exacto, sino lo que más se le parece. Se le
// da la lista una vez, con las opciones, y arma un índice; después, cada búsqueda es rápida.
// - keys: en qué propiedades buscar. El nombre pesa más que los otros nombres (los alias).
// - threshold: cuánto error se tolera, de 0 (solo lo exacto) a 1 (cualquier cosa).
// - ignoreLocation: las letras pueden estar en cualquier parte del nombre, no solo al principio.
// - ignoreDiacritics: «bogota» es igual a «Bogotá».
// - includeScore e includeMatches: que cada resultado diga cuánto se parece y qué letras coinciden.
// Fuse da un «score» de 0 (perfecto) a 1 (nada que ver). Para mostrarlo, se da vuelta: el parecido.

// Tu código va aquí

// FIN PASO 1


// PASO 2: las letras que coinciden
// Fuse dice qué tramos del nombre coinciden con lo que escribiste: en «Barcelona», con «barselona»,
// son [0, 2] («Bar») y [4, 8] («elona»). La «c», que no coincide, queda fuera. Para pintarlo, el
// nombre se corta en pedazos, cada uno con si coincide o no: así la vista no hace cuentas.

// Tu código va aquí

// FIN PASO 2


// PASO 3: explicar el resultado, y las coordenadas
// Debajo del buscador, una línea cuenta por qué apareció la ciudad elegida. Para comparar sin que
// importen las mayúsculas ni las tildes, los dos textos se «normalizan»: normalize('NFD') separa
// la tilde de su letra («á» pasa a ser «a» + «´»), y el reemplazo borra las tildes sueltas.

// Tu código va aquí

// FIN PASO 3


// PASO 10: la tolerancia
// El threshold no tiene un valor correcto: depende de cuánto error quieras perdonar. Con 0,1,
// «barselona» no encuentra nada; con 0,6, aparecen ciudades que no se parecen tanto. La persona
// elige, y la elección se guarda en localStorage (es un texto chico: no hace falta IndexedDB).

// Tu código va aquí

// FIN PASO 10
