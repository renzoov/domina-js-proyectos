# Calendario con eventos: el proyecto terminado

Abre `index.html` con doble clic. No necesita servidor ni internet.

- Al abrir se ve la semana de hoy, con eventos de ejemplo alrededor y los feriados de Perú.
- Arrastra un evento a otro día. También puedes soltarlo en el mes de la izquierda o en «Hoy».
- Con el teclado: Tab hasta el mes y las flechas para moverte; Enter crea un evento ese día. Sobre un evento, Shift + ← → lo mueve un día.
- «Nuevo evento» abre el formulario. Las fechas se escriben como día/mes/año (las barras se ponen solas) o se eligen con el botón del calendario.
- Las pulseras de la izquierda apagan y prenden cada categoría.
- «Rueda» muestra el mes como un anillo: elige un día y el anillo gira hasta dejarlo arriba.
- «Exportar .ics» descarga lo que dejan ver las pulseras, listo para importar en Google Calendar, Outlook o el teléfono.

Todo se guarda en tu navegador, en IndexedDB. Para volver a los ejemplos, borra los datos del sitio (en Chrome: F12 › Application › Storage › Clear site data).

El código está en `app.js`, ordenado como la guía: cada parte va entre `// PASO n` y `// FIN PASO n`.

Guía paso a paso: https://domina-js.pages.dev/proyectos/calendario
Demo en línea: https://domina-js-proyectos.pages.dev/09-calendario/final/

## Llévalo más lejos

- Semana Santa: los feriados móviles se calculan con la fecha de Pascua (el algoritmo de Gauss o el «anónimo gregoriano»).
- Eventos que se repiten: cada semana o cada año, guardando la regla en vez de cada copia.
- Importar un `.ics`: leer el archivo con `file.text()` y entender `DTSTART` y `SUMMARY`.
- Achicar las fotos antes de guardarlas, con `createImageBitmap` y un `<canvas>`.

Fotos: Wikimedia Commons (CC BY, CC BY-SA y CC0), créditos en `fotos/CREDITOS.md`.
Fuentes: Big Shoulders Display y Archivo, con licencia SIL Open Font License 1.1 (`fuentes/OFL.txt`).
