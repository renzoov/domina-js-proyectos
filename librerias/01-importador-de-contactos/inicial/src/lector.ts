// lector.ts: leer el CSV con Papa Parse, de a pedazos, y recibir el archivo (elegido o soltado).

import type { Crudo } from './esquema';

// PASO 4: leer el CSV por partes
// Un CSV parece fácil («separar por comas»), hasta que un nombre trae una coma entre comillas o una
// línea termina en \r\n. Papa Parse resuelve todo eso. Con header: true, cada fila llega como un
// objeto, con los nombres de la primera línea; transformHeader los lleva a los nuestros, así sirve
// también un CSV que dice «email» o «celular». Con chunkSize lee el archivo de a pedazos (de 4 KB):
// entre pedazo y pedazo la página sigue respondiendo, y alLeer avisa cuánto va. También lee un
// texto en vez de un archivo: así se prueba con Vitest, en Node, que no tiene FileReader.

// Tu código va aquí

// FIN PASO 4


// PASO 10: soltar un archivo
// Arrastrar un archivo desde el escritorio dispara eventos en la página: dragover mientras pasa
// por encima (hay que cancelarlo con preventDefault, o el navegador abre el archivo él mismo) y
// drop al soltarlo, con el archivo en dataTransfer.files. La zona se marca mientras pasa por
// encima. Solo se aceptan CSV: un .csv, o un archivo de tipo text/csv.

// Tu código va aquí

// FIN PASO 10
