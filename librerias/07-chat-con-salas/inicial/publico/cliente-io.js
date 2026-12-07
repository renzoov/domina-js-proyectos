// cliente-io.js: la misma conexión que cliente-ws.js, ahora con el cliente de Socket.IO.
// Tiene la misma forma (conectar() devuelve entrar, enviar, cortar y cerrar), así que app.js la usa
// sin cambiar nada: el interruptor de arriba de la página elige entre las dos.

// PASO 10: El cliente de Socket.IO
// El servidor de Socket.IO entrega su cliente en /socket.io/: se importa de ahí, sin instalar nada.
// io() se conecta a la misma dirección de la página; auth viaja con el pedido (el nombre que io.use() revisa).
// Lo que hiciste a mano en el paso 7 son opciones: reconnectionDelay (el primer intento),
// reconnectionDelayMax (el tope) y randomizationFactor (el azar). Los intentos se ven en socket.io
// (el Manager): el evento reconnect_attempt trae el número de intento.
// Al volver (connect), Socket.IO no recuerda las salas: hay que entrar de nuevo, como con ws.
// emit(evento, datos, respuesta): la respuesta es el acuse del servidor; trae el historial o los errores de Zod.
// Si la conexión está cortada, emit() no se pierde: Socket.IO lo guarda y lo manda al volver.
// cortar() cierra el transporte por debajo (como si se cayera el wifi): Socket.IO vuelve solo.

// Tu código va aquí

// FIN PASO 10
