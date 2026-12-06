# 26. Chat en tiempo real

![Tambo, un chat con aspecto de marcador de estadio: arriba, las cuatro salas como tableros negros con números ámbar de focos (02 en #general, 04 en #recetas, 12 en #fulbito) y #viaje-cusco encendida «En vivo · 3 conectados»; abajo, la conversación de #viaje-cusco con la foto de Machu Picchu, el aviso «Mati está escribiendo…», la lista de conectados con un punto que crece según los mensajes de hoy y, al pie, la cinta que pasa lo último de las otras salas y «SERVIDOR en vivo · 29 mensajes guardados»](captura.png)

**Tambo** es un chat con cuatro salas (`#general`, `#recetas`, `#viaje-cusco` y `#fulbito`) y cinco amigos: Ana, Rosa, Lucho, Mati y Carmen. Arriba, un **marcador de estadio** dice cuántos mensajes te faltan leer en cada sala; abajo, la sala a lo ancho, quién está conectado y quién está escribiendo, y una cinta que pasa lo último de las otras salas.

Se hace en dos partes:

- **Parte A, sin servidor:** el chat funciona entre las **pestañas** de tu navegador. Abre dos, entra como Ana en una y como Rosa en la otra, y conversa. Una sola pestaña, la **líder**, guarda el historial y hace hablar a Rosa y Lucho; si la cierras, otra toma su lugar.
- **Parte B, con un servidor Node sin librerías:** el mismo chat, ahora entre computadoras. Los mensajes llegan con **Server-Sent Events**, el historial vive en **SQLite** y el servidor no le cree nada a nadie: revisa cada mensaje y frena al que manda demasiados.

- **Nivel:** Avanzado
- **Guía paso a paso:** [domina-js.pages.dev/proyectos/chat](https://domina-js.pages.dev/proyectos/chat)
- **Demo de la parte A:** [pruébalo en el navegador](https://domina-js-proyectos.pages.dev/26-chat/final/), en dos pestañas. La parte B necesita Node: se corre en tu computadora.

## Qué vas a usar

- `BroadcastChannel` para hablar entre pestañas, y **Web Locks** (`navigator.locks`) para elegir una sola pestaña líder.
- Presencia con **latidos**: cada pestaña avisa «sigo aquí» cada 5 segundos, y la que se calla, se fue.
- `node:http` para servir la página y una API, **Server-Sent Events** (`EventSource` y `text/event-stream`) para el tiempo real, con **reconexión** y `Last-Event-ID` para no perder mensajes.
- `node:sqlite` (`DatabaseSync`) con consultas preparadas para el historial, y el **event loop de Node** atendiendo muchas conexiones abiertas a la vez.
- Seguridad: texto con `textContent`, validar todo en el servidor, un límite de mensajes por persona (429), un tope al tamaño del pedido y encabezados como `Content-Security-Policy`.
- `Intl.RelativeTimeFormat` («hace 5 min»), `Intl.ListFormat` («Rosa y Lucho están escribiendo…») y `Intl.DateTimeFormat`.

## Cómo abrirlo

- **Parte A:** abre `index.html` con un servidor local: en VS Code, instala la extensión Live Server, haz clic derecho en `index.html` y elige «Open with Live Server». Así funciona en Chrome, Edge, Firefox y Safari. Con doble clic anda en Chrome y Firefox, pero no en Safari, que no deja que dos pestañas de archivos de tu computadora se hablen.
- **Parte B:** en una terminal, dentro de la carpeta, corre `node servidor.js` y abre `http://localhost:3000`. Necesitas Node 22.13 o más nuevo (por `node:sqlite`). El historial queda en `tambo.db`; bórralo para empezar de cero.

## Carpetas

- `inicial/`: el punto de partida para seguir la guía.
- `final/`: el proyecto terminado.

## Créditos

- Fotos: Wikimedia Commons, con licencias Creative Commons (autor y enlace de cada una en `final/fotos/CREDITOS.md`).
- Fuentes: [Barlow y Barlow Condensed](https://github.com/jpt/barlow) y [VT323](https://github.com/phoikoi/VT323), con licencia SIL Open Font License 1.1 (ver `final/fuentes/`).
