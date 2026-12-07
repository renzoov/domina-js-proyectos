# 7. Chat con salas

![Entre dos: a la izquierda, la pestaña de Ana en la sala general, con sus mensajes y un error de Zod en rojo; al medio, la caja del servidor con las cuatro salas, quién está en cada una y el último paquete en JSON, y debajo el esquema de Zod con lo que rechazó; a la derecha, la pestaña de Beto con la conexión cortada, reconectando en 1 segundo](captura.png)

**Entre dos.** Un chat en tiempo real con salas, visto desde las dos puntas: la pestaña de Ana, la de Beto y, en el medio, el servidor. Primero con **ws**, programando a mano las salas, el latido (ping y pong) y la reconexión con esperas que se duplican; después con **Express** y **Socket.IO**, que traen todo eso hecho. **Zod** revisa cada mensaje antes de repartirlo y **pino** lleva el registro del servidor.

- **Nivel:** Avanzado
- **Guía paso a paso:** [domina-js.pages.dev/librerias/chat-con-salas](https://domina-js.pages.dev/librerias/chat-con-salas)
- **Sin demo en línea:** es un servidor de Node, corre en tu computadora.

## Qué vas a usar

- **ws**: `WebSocketServer` con `noServer` y `handleUpgrade()`, `send()`, los eventos `message` y `close`, `ping()`, el evento `pong` y `terminate()`.
- **Socket.IO**: `io.use()`, `socket.join()` y `leave()`, `io.to(sala).emit()`, `fetchSockets()`, acuses de recibo (`emitWithAck()` en las pruebas), y del lado de la página, la reconexión con sus opciones.
- **Zod**: `z.object()`, `z.enum()`, `z.string().trim().min().max()`, mensajes propios con `{ error }`, `pick()` y `safeParse()`.
- **pino**: niveles, `child()`, `redact` y pino-pretty.
- **Express**: `express.static()`, `app.get()`, `res.json()`, frente al servidor de `node:http` hecho a mano.
- **node:test**, con socket.io-client.

## Cómo abrirlo

Necesitas [Node](https://nodejs.org) 22.13 o más nuevo. En una terminal, dentro de `final/` (o de `inicial/`, si sigues la guía):

```sh
npm install
npm run dev       # http://localhost:3000
npm test          # las pruebas del servidor
```

## Carpetas

- `inicial/`: el punto de partida para seguir la guía.
- `final/`: el proyecto terminado.

## Créditos

- Fuentes: [Sora](https://github.com/sora-xor/sora-font) y [JetBrains Mono](https://github.com/JetBrains/JetBrainsMono), con licencia SIL Open Font License 1.1 (ver `final/publico/fuentes/`).
