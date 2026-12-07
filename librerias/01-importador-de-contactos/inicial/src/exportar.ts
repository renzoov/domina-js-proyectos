// exportar.ts: el CSV limpio, con las filas listas y su id, para llevarlo a otro programa.

import type { Fila } from './socios';

// PASO 11: el CSV limpio
// Papa.unparse hace el camino de vuelta: de objetos a texto CSV, con las comillas donde hacen falta
// (un nombre con coma). Sale solo lo que pasó por Zod, ya limpio: el teléfono sin espacios y la
// fecha como «1994-03-12», que cualquier programa entiende. El texto se descarga como archivo con
// un Blob y un enlace con download. El carácter invisible del principio (el BOM, \uFEFF) le avisa a Excel que es UTF-8:
// sin él, «Núñez» se ve como «NÃºÃ±ez».

// Tu código va aquí

// FIN PASO 11
