# Grabador de pantalla y cámara: el proyecto terminado

Abre `index.html` con doble clic en tu navegador.

- **Qué se graba:** la columna de la izquierda.
  - Al abrir, la pantalla es una presentación de ejemplo y la cámara es una foto de ejemplo.
  - «Elegir otra…» comparte una pestaña, una ventana o la pantalla entera. «Usar mi cámara» pide la tuya.
- **El micrófono:** al encenderlo, las barras muestran el nivel de tu voz.
- **El audio de la pestaña:** se puede encender si compartiste una pestaña marcando «Compartir audio».
- **Tu cara:** arrástrala en el video. «Mueve tu cara» la pasa a otra esquina, y con ese botón elegido las flechas la mueven de a poco (con Mayúsculas, más rápido). Puede ser un círculo o un cuadrado.
- **Grabar:** primero los tres focos cuentan 3, 2, 1 (Esc cancela). «Pausa» detiene el reloj y la grabación, y «Detener» termina.
- **Las tiras:** cada grabación deja una tira de cuatro fotos.
  - Un clic la reproduce, y «Descargar» guarda el video.
  - «Descartar» le pone un sello, y «Recuperar» se lo quita.
  - Se borran al cerrar la pestaña.
- **Atajos:** Espacio pausa y Esc detiene.

El código está en `app.js`, ordenado como la guía: cada parte va entre `// PASO n` y `// FIN PASO n`.

Guía paso a paso: https://domina-js.pages.dev/proyectos/grabador
Demo en línea: https://domina-js-proyectos.pages.dev/21-grabador/final/

## Llévalo más lejos

- **Que la duración aparezca en el reproductor:** el WebM que arma MediaRecorder no trae la duración en su cabecera, así que algunos reproductores no dejan adelantar. Hay librerías chicas que se la agregan.
- **Recortar el principio y el final:** un `<video>` con dos marcas, y volver a grabar solo ese tramo pasándolo por el canvas.
- **Un título encima:** dibujar en el lienzo, durante los primeros segundos, tu nombre y el tema del video.
- **Fondo borroso detrás de tu cara,** con `ctx.filter = 'blur(8px)'` sobre una copia de la cámara.

Fotos de ejemplo: Wikimedia Commons, créditos en `fotos/CREDITOS.md`.
Fuentes: Archivo y JetBrains Mono, con licencia SIL Open Font License 1.1 (`fuentes/OFL.txt`).
