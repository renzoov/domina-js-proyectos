# 21. Grabador de pantalla y cámara

![Cabina, un grabador con forma de cabina de fotos: a la izquierda, sobre una cortina roja, qué se graba (pantalla, cámara, micrófono y audio de la pestaña); al centro, tres focos de cuenta regresiva y un marco cromado con una presentación de Machu Picchu y una cara en un círculo dorado; a la derecha, las tiras de cuatro fotos de cada toma, una con el sello DESCARTADA](captura.png)

Un grabador de pantalla que **junta tu pantalla y tu cámara en un canvas** (tu cara va en un círculo que puedes arrastrar) y graba ese canvas con **MediaRecorder**. Antes de grabar, tres focos cuentan 3, 2, 1. Cada grabación deja una **tira de cuatro fotos**, como las de una cabina, con su video listo para descargar. El video se graba y se guarda en tu navegador: **nunca sale a un servidor**.

- **Nivel:** Avanzado
- **Guía paso a paso:** [domina-js.pages.dev/proyectos/grabador](https://domina-js.pages.dev/proyectos/grabador)
- **Demo:** [pruébalo en el navegador](https://domina-js-proyectos.pages.dev/21-grabador/final/)

## Qué vas a usar

- `getDisplayMedia` y `getUserMedia` para la pantalla, la cámara y el micrófono.
- `captureStream`, que convierte un canvas en un `MediaStream`.
- `MediaRecorder` con `isTypeSupported`, pausa y trozos que se juntan en un `Blob`.
- `using`, `Symbol.dispose` y `DisposableStack`, para apagar la cámara y soltar lo que arma cada grabación.
- Web Audio (`AudioContext`, `AnalyserNode` y `MediaStreamAudioDestinationNode`) para mezclar tu voz con el audio de la pestaña y medir el nivel.
- Pointer Events con `setPointerCapture` para arrastrar tu cara.
- Un Worker como reloj, que no se duerme cuando la pestaña no se ve.
- `AbortController` para cancelar la cuenta regresiva.
- `URL.createObjectURL` y el atributo `download`.

## Cómo abrirlo

Abre `index.html` con doble clic: no necesita servidor. Funciona en Chrome, Edge y Firefox, y en Safari 14.1 o más nuevo. En un teléfono no se puede compartir la pantalla, pero sí grabar la de ejemplo con tu cámara.

## Carpetas

- `inicial/`: el punto de partida para seguir la guía.
- `final/`: el proyecto terminado.

## Créditos

- Fotos de ejemplo: Wikimedia Commons, con licencias Creative Commons (autor y enlace de cada una en `final/fotos/CREDITOS.md`).
- Fuentes: [Archivo](https://github.com/Omnibus-Type/Archivo) y [JetBrains Mono](https://github.com/JetBrains/JetBrainsMono), con licencia SIL Open Font License 1.1 (ver `final/fuentes/OFL.txt`).
