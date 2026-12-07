# Chat con salas: el proyecto terminado

**Entre dos**: un chat en tiempo real con cuatro salas. La página muestra dos pestañas a la vez, la de Ana y la de Beto, cada una con su propia conexión, y en el medio lo que pasa en el servidor. Está hecho dos veces: primero con **ws**, con las salas, el latido y la reconexión a mano; después con **Express** y **Socket.IO**, que los traen hechos. **Zod** revisa cada mensaje que llega y **pino** anota lo que pasa. Necesitas Node 22.13 o más nuevo (`node --version` te lo dice). Dentro de esta carpeta:

```sh
npm install        # una sola vez: baja ws, Socket.IO, Express, Zod y pino a node_modules/
npm run dev        # el servidor en http://localhost:3000, con el registro de pino en colores
npm start          # lo mismo, sin reiniciar al guardar y con el registro en JSON
npm test           # las pruebas del servidor de Socket.IO, con node:test
```

Para probarlo:

1. Corre `npm run dev` y abre http://localhost:3000. Escribe en la pestaña de Ana: el paquete viaja al servidor, se enciende la sala y le llega a Beto. En la terminal aparece cada cosa, en una línea de pino (el texto de los mensajes sale como `[oculto]`).
2. Cambia de sala en una de las dos: ya no se ven. En el medio está quién está en cada sala.
3. Abajo al medio, manda algo mal («una sala que no existe», «un texto vacío»…): Zod lo rechaza y el error vuelve solo a Ana.
4. Toca «Cortar» en una pestaña: se cae y reintenta sola, con la cuenta regresiva. Guarda `servidor.js` (o detén el servidor y vuelve a arrancarlo): las dos pestañas reintentan, esperando cada vez el doble, y vuelven a su sala.
5. Arriba a la derecha, cambia a **Socket.IO**: el mismo chat, por otro camino. «Cortar» también funciona: Socket.IO vuelve solo.
6. Abre http://localhost:3000 en otra pestaña del navegador: entran otra Ana y otro Beto, y se ven con los primeros.
7. En las DevTools, *Network › WS* muestra los mensajes que viajan por `/ws` (o por `/socket.io/`).

Para ver el latido en la terminal: `NIVEL=debug npm run dev` (en PowerShell, `$env:NIVEL='debug'; npm run dev`). Para que sea más seguido: `LATIDO_MS=2000`.

El código está ordenado como la guía: cada parte va entre `// PASO n` y `// FIN PASO n`, en `servidor.js`, `esquemas.js`, `registro.js`, `publico/cliente-ws.js`, `publico/cliente-io.js` y `servidor.test.js`. La página (`publico/index.html`, `estilos.css` y `app.js`) ya está hecha.

Guía paso a paso: https://domina-js.pages.dev/librerias/chat-con-salas

## Lo que no hace

- Los mensajes viven en la memoria del servidor (los últimos 30 de cada sala): al reiniciarlo, se borran.
- No hay cuentas ni contraseñas: el nombre lo pone la página. Con ws y con Socket.IO son dos mundos aparte: los de una versión no ven a los de la otra.
- No avisa «está escribiendo…», ni guarda qué leíste.
