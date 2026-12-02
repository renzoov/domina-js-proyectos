# Editor de subtítulos: el proyecto terminado

Abre `index.html` con doble clic en tu navegador. Empieza con un video de ejemplo de 24 segundos y sus siete subtítulos; el 4 y el 5 se pisan a propósito.

- **La lista:** a la izquierda, un subtítulo por viñeta. Un clic lo elige y lleva el video a donde empieza.
- **El video:** encima van los subtítulos que tocan, con su negrita y su cursiva. «Abrir un video» carga uno tuyo: no se sube a ningún lado.
- **La línea de tiempo:** fotos del video, los subtítulos como globos y la onda del sonido.
  - Arrastra un globo para moverlo, y sus bordes para estirarlo. Los bordes se pegan a los de los globos vecinos y al cabezal.
  - Con un globo elegido, `←` y `→` lo mueven de a 0,1 s, y con `Mayús` estiran su final.
  - Un clic en la regla, las fotos o la onda lleva el video ahí. `+` y `−` (o `Ctrl` y la rueda del mouse) acercan y alejan.
  - La onda va apagada donde no hay subtítulo: así se ve si alguien habla y le falta el suyo.
- **El globo de la derecha:** el texto del subtítulo elegido, con negrita (`Ctrl+B`) y cursiva (`Ctrl+I`).
  - Sin nada seleccionado, se aplican a la palabra donde está el cursor. `Enter` hace una línea nueva, y `Esc` deja de escribir.
  - Debajo van los tiempos (se pueden escribir: `12,5` o `0:12,5`), cuánto dura, cuántas letras hay que leer por segundo, y los avisos.
- **Atajos:**
  - `J`, `K` y `L` retroceden, frenan y avanzan; otra `J` o `L` va más rápido.
  - `Enter` crea un subtítulo donde está el video, e `I` y `O` lo hacen empezar o terminar ahí.
  - `Supr` lo borra, y `Ctrl+S` descarga el `.vtt`.
- **Guardar:** cada cambio queda guardado en el navegador, con el nombre y el tamaño del video. Si vuelves a abrir el mismo video, tus subtítulos siguen ahí.
- **Abrir un .vtt:** carga subtítulos que ya tenías. De sus estilos solo quedan la negrita y la cursiva.

El código está en `app.js`, ordenado como la guía: cada parte va entre `// PASO n` y `// FIN PASO n`.

Guía paso a paso: https://domina-js.pages.dev/proyectos/editor-de-subtitulos
Demo en línea: https://domina-js-proyectos.pages.dev/22-editor-de-subtitulos/final/

## Si algo no anda

- **En Firefox, un video grabado con MediaRecorder (como los del proyecto 21) no deja saltar a otro segundo.** Esos WebM no traen índice, y Firefox se queda buscando. Ábrelo en Chrome o en Edge, o conviértelo a MP4. El video de ejemplo sí trae índice.
- **El video abre, pero sin onda:** el navegador no pudo leer su sonido, o el video no tiene. Todo lo demás funciona igual.

## Llévalo más lejos

- **Deshacer:** guarda una copia de `estado.subs` antes de cada cambio, en una pila, y vuelve a la anterior con `Ctrl+Z`.
- **Exportar también en .srt:** es casi el mismo formato. Usa coma en vez de punto en los milisegundos, no lleva la línea `WEBVTT`, y la negrita va como `<b>` igual.
- **Ver el subtítulo con el estilo del reproductor:** pon la pista en `mode = 'showing'` y deja que el navegador la dibuje. Así puedes probar `::cue` en el CSS.
- **Que los globos no se pisen al arrastrarlos:** en vez de pegarse al vecino, que lo empujen.

Video de ejemplo: fotos de Wikimedia Commons, créditos en `video/CREDITOS.md`.
Fuentes: Bangers, Atkinson Hyperlegible y JetBrains Mono, con licencia SIL Open Font License 1.1 (`fuentes/OFL.txt`).
