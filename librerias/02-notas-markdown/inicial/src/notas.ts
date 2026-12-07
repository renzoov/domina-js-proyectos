// notas.ts: las notas de la libreta. Qué es una nota, las de ejemplo, su título y su dirección,
// y (en el paso 9) guardarlas en el navegador. No toca la pantalla: Vitest lo prueba en Node.

// PASO 1: las notas y su título
// Una nota es solo su texto en Markdown, con un id. El título no se guarda aparte: es la primera
// línea que empieza con «# », y si no hay ninguna, la primera línea con algo escrito. Así, al
// cambiar el título en el texto, cambia en la lista sin hacer nada más.
// direccionDe() convierte el título en el pedazo de dirección que se ve en la barra del navegador
// de la compu: sin tildes, en minúsculas y con guiones («Arequipa en dos días» → arequipa-en-dos-dias).

// Tu código va aquí

// FIN PASO 1


// PASO 9: guardar las notas en el navegador
// localStorage guarda texto, así que las notas viajan como JSON. cargar() desconfía de lo que
// encuentra: puede no haber nada (la primera vez), o algo roto (otra versión de la app, o alguien
// que lo editó a mano en las DevTools). En esos casos vuelve a las notas de ejemplo.
// Recibe el almacén como parámetro: en el navegador es localStorage, y en las pruebas, uno falso.

// Tu código va aquí

// FIN PASO 9
