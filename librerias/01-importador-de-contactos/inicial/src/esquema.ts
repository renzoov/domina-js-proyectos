// esquema.ts: cómo tiene que ser un socio, escrito con Zod, y la función que revisa una fila del CSV.
// Todo lo demás confía en esto: una fila que pasa por revisar() trae datos limpios, con sus tipos.

// PASO 1: el esquema de un socio
// Un esquema de Zod describe la forma de un dato y sus reglas, y además lo limpia: trim() le quita
// los espacios de los costados, y transform() lo convierte (el teléfono queda sin espacios, la fecha
// pasa de «12/03/1994» a «1994-03-12»). Cada regla lleva el mensaje que verá la persona.
// z.infer saca el tipo de TypeScript del esquema: Socio se escribe una sola vez.

// Tu código va aquí

// FIN PASO 1


// PASO 2: revisar una fila
// safeParse no lanza errores: devuelve { success: true, data } o { success: false, error }.
// Cada problema (issue) dice en qué campo está (path) y su mensaje. revisar() se queda con el primero
// de cada campo, para mostrarlo junto a esa celda. El resultado es una unión: si ok es true, trae
// el socio; si no, los errores. TypeScript no te deja usar socio sin mirar ok antes.

// Tu código va aquí

// FIN PASO 2
