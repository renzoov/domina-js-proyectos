# Chat en tiempo real: el proyecto terminado

Tambo tiene dos maneras de funcionar, con el mismo `index.html`:

- **Parte A, entre pestañas:** ábrelo con un servidor local, como Live Server en VS Code (con doble clic anda en Chrome y Firefox, pero no en Safari). Abre dos o tres pestañas y, arriba a la izquierda, elige quién eres en cada una: Ana en una, Rosa en otra. Lo que escribe una aparece en las demás. Debajo de «Tambo» dice «Entre pestañas · líder» en la pestaña líder: la que guarda el historial (en `localStorage`) y hace hablar a Rosa y Lucho. Cierra esa pestaña y mira cómo otra pasa a ser la líder.
- **Parte B, con el servidor:** en una terminal, dentro de esta carpeta, corre `node servidor.js` y abre `http://localhost:3000` (necesitas Node 22.13 o más nuevo). Ahora dice «Servidor en vivo»: los mensajes pasan por el servidor, que los guarda en `tambo.db` (SQLite) y se los manda a todos con Server-Sent Events. Puedes abrirlo desde otra computadora de tu red, con la IP de la tuya. Corta el servidor (`Ctrl+C`): Tambo dice «Reconectando…», y al volver a correrlo se pone al día solo.

En las dos:

- **El marcador** de arriba dice cuántos mensajes tienes sin leer en cada sala. Un clic en una sala la abre.
- **«Está escribiendo…»** aparece debajo de los mensajes mientras alguien escribe en tu sala; en el marcador, si es en otra.
- **Conectados**, a la derecha: quién tiene Tambo abierto y en cuántas pestañas. El punto crece con los mensajes que mandó hoy.
- **La cinta** de abajo pasa lo último de las otras salas y el estado de la conexión.

El código está en `app.js` (el navegador, pasos 1 a 7 y 12) y `servidor.js` (Node, pasos 8 a 11), ordenado como la guía: cada parte va entre `// PASO n` y `// FIN PASO n`. La gente, las salas, la conversación de ejemplo y las frases de Rosa y Lucho están en `guion.js`.

Para probar el servidor desde la terminal:

```
curl -N http://localhost:3000/eventos
curl -X POST http://localhost:3000/enviar -H "Content-Type: application/json" -d "{\"tipo\":\"mensaje\",\"id\":\"curl-1\",\"sala\":\"general\",\"persona\":\"carmen\",\"texto\":\"Hola desde curl\"}"
```

Guía paso a paso: https://domina-js.pages.dev/proyectos/chat
Demo de la parte A: https://domina-js-proyectos.pages.dev/26-chat/final/

## Lo que no hace

- No hay cuentas ni contraseñas: cualquiera elige quién es. En un chat de verdad, el servidor sabría quién eres por una sesión (una cookie `HttpOnly`), y no por lo que dice el mensaje.
- El límite de mensajes es por persona, y la persona la dice el que manda: alguien con malas intenciones cambiaría de nombre. Un servidor de verdad limitaría también por conexión o por IP.
- Sin `https`, cualquiera en tu red puede leer los mensajes por el camino. Para usarlo fuera de casa, va detrás de un servidor con certificado.

## Llévalo más lejos

- **Mandar fotos:** un `<input type="file">`, la foto reducida con un canvas y subida con `fetch`; el servidor la guarda en una carpeta y el mensaje lleva su nombre.
- **Leídos y no leídos de verdad:** guarda en `localStorage` la hora del último mensaje que viste en cada sala, para que el marcador se acuerde mañana.
- **WebSocket:** cambia Server-Sent Events por un WebSocket (en Deno o Bun vienen incluidos; en Node hace falta la librería `ws`) y compara: ¿qué se simplifica y qué no?
- **Notificaciones:** si la pestaña está oculta (`document.hidden`) y te nombran («@Ana»), muestra una notificación del sistema.

Fotos de ejemplo: Wikimedia Commons, créditos en `fotos/CREDITOS.md`.
Fuentes: Barlow, Barlow Condensed y VT323, con licencia SIL Open Font License 1.1 (en `fuentes/`).
