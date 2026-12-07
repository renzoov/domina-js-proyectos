// dia.ts: el día. Qué es una tarea, los tres momentos, el día de ejemplo, a qué hora cae cada tarea,
// moverlas de lugar y (en el paso 10) guardarlas. No toca la pantalla: Vitest lo prueba en Node.

// PASO 1: las tareas y los tres momentos
// Un día son tres listas de tareas: la mañana, la tarde y la noche. El orden de cada lista es el
// orden en que las vas a hacer. Una tarea tiene un id, un título, cuántos minutos dura, un icono y,
// si quieres, la hora a la que te gustaría empezarla (en minutos desde la medianoche: 6:30 es 390).
// Cada momento tiene su tramo del reloj (la mañana va de 6 a 12) y la hora en que empieza el día
// en ese tramo, si ninguna tarea pide otra.

// Tu código va aquí

// FIN PASO 1


// PASO 2: a qué hora cae cada tarea
// horario() recorre cada momento en orden y le pone a cada tarea su inicio y su fin. Una tarea
// empieza a la hora que pidió, salvo que la anterior todavía no termine: entonces empieza apenas
// termina la anterior, más un respiro de 15 minutos. La primera, sin hora, empieza cuando empieza su
// momento. Si una tarea termina después de que su momento se acaba, queda marcada como «pasada».
// Una hora pedida que no cae dentro del momento (las 20:30, en la mañana) no cuenta.

// Tu código va aquí

// FIN PASO 2


// PASO 3: mover una tarea a otro lugar
// mover() es lo que pasa cuando sueltas una tarea: la saca de su lista y la pone en la lista y la
// posición que digas. No cambia el día que recibe, devuelve uno nuevo. La tarea movida olvida la hora
// que había pedido: ahora manda el lugar donde la soltaste.
// donde() dice en qué momento y en qué posición está una tarea, y vecino() calcula adónde va con el
// teclado (Alt + flecha): un lugar más arriba o más abajo, y en el borde de una lista, al final de
// la anterior o al principio de la siguiente.

// Tu código va aquí

// FIN PASO 3


// PASO 10: guardar el día y agregar tareas
// localStorage guarda texto, así que el día viaja como JSON. cargar() desconfía de lo que encuentra:
// la primera vez no hay nada, y lo guardado puede estar roto. En ese caso vuelve a una copia del día
// de ejemplo. Recibe el almacén como parámetro: en el navegador es localStorage, y en las pruebas,
// uno falso. tareaNueva() arma una tarea con un id al azar.

// Tu código va aquí

// FIN PASO 10
