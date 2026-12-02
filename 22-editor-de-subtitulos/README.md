# 22. Editor de subtítulos

![Globo, un editor de subtítulos con forma de cómic: a la izquierda, los subtítulos como viñetas de papel; al centro, un video de Machu Picchu con dos subtítulos encima; a la derecha, el globo con el texto que se edita, sus tiempos y el aviso de que se pisa con el anterior; abajo, la línea de tiempo con fotos del video, los subtítulos como globos de diálogo y la onda del sonido](captura.png)

Un editor de subtítulos para tus videos. Cada subtítulo es un **globo de diálogo** sobre la línea de tiempo: lo **arrastras** para moverlo y **estiras** sus bordes para cambiar cuándo empieza y termina. El texto se escribe en un globo con **negrita y cursiva**, se maneja con **J, K y L** como en los editores de video, y al final **descargas el archivo .vtt** listo para usar. El editor avisa cuando dos subtítulos se pisan o cuando uno se lee muy rápido. El video no sale de tu navegador.

- **Nivel:** Avanzado
- **Guía paso a paso:** [domina-js.pages.dev/proyectos/editor-de-subtitulos](https://domina-js.pages.dev/proyectos/editor-de-subtitulos)
- **Demo:** [pruébalo en el navegador](https://domina-js-proyectos.pages.dev/22-editor-de-subtitulos/final/)

## Qué vas a usar

- La API de pistas de texto: `addTextTrack`, `VTTCue`, el evento `cuechange` y `getCueAsHTML`.
- Pointer Events con `setPointerCapture` para mover y estirar los globos.
- `contenteditable` con `beforeinput`, `Selection` y `Range`: la negrita y la cursiva sin `execCommand`.
- `requestAnimationFrame` para el cabezal y para reproducir hacia atrás.
- Un segundo `<video>` y un canvas para las miniaturas, y `decodeAudioData` para la onda del sonido.
- `URL.createObjectURL`, `Blob` y el atributo `download` para abrir tu video y descargar el `.vtt`.
- `localStorage` para que lo que haces quede guardado.

## Cómo abrirlo

Abre `index.html` con doble clic: no necesita servidor. Funciona en Chrome, Edge y Firefox, y en Safari 15 o más nuevo. Para usarlo con tus videos, «Abrir un video» acepta los que tu navegador pueda reproducir (MP4 o WebM).

## Carpetas

- `inicial/`: el punto de partida para seguir la guía.
- `final/`: el proyecto terminado.

## Créditos

- Video de ejemplo: armado con cuatro fotos de Wikimedia Commons, con licencias Creative Commons (autor y enlace de cada una en `final/video/CREDITOS.md`). La voz es sintética y no dice palabras.
- Fuentes: [Bangers](https://github.com/googlefonts/bangers), [Atkinson Hyperlegible](https://www.brailleinstitute.org/freefont) y [JetBrains Mono](https://github.com/JetBrains/JetBrainsMono), con licencia SIL Open Font License 1.1 (ver `final/fuentes/OFL.txt`).
