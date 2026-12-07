// servidor.test.js: las pruebas del servidor de Socket.IO, con node:test (npm test).
// Cada prueba conecta personas de mentira con socket.io-client, el mismo cliente de la página, pero en Node.

// PASO 11: Probar las salas con node:test
// El servidor se importa, no se corre: servidor.js solo escucha si lo corren, así que aquí escucha en el
// puerto 0 (el sistema elige uno libre). NIVEL=silent apaga pino: se pone antes de importar el servidor,
// por eso es un import() y no un import arriba. after() cierra todo al final: si queda algo abierto,
// node --test no termina.
// emitWithAck() es emit() con acuse, pero como promesa: se puede esperar con await.
// forceNew: cada persona con su propia conexión (si no, las que van a la misma dirección se comparten una).

// Tu código va aquí

// FIN PASO 11
