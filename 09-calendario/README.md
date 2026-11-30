# 9. Calendario con eventos

![Cartelera: la semana del 7 al 13 de diciembre como el cartel de un festival, siete columnas con su evento principal en letras grandes y su foto, y a la izquierda el mes, las pulseras de colores y la luna](captura.png)

Un calendario que muestra la semana como el cartel de un festival: cada día tiene su cabeza de cartel, el evento con foto en letras enormes, y debajo el resto del día. Los eventos se crean en un `<dialog>`, se mueven de día arrastrándolos (también un viaje de varios días, entero), se guardan en el navegador con IndexedDB (fotos incluidas) y se exportan a `.ics` para Google Calendar, Outlook o el teléfono. Una segunda vista, la rueda, muestra el mes como un anillo que gira hasta dejar arriba el día elegido.

- **Nivel:** Intermedio
- **Guía paso a paso:** [domina-js.pages.dev/proyectos/calendario](https://domina-js.pages.dev/proyectos/calendario)
- **Demo:** [pruébalo en el navegador](https://domina-js-proyectos.pages.dev/09-calendario/final/)

## Qué vas a usar

Temporal (`Temporal.PlainDate`) con un plan B con `Date` en UTC, `Intl.DateTimeFormat` (con `formatRange`) e `Intl.Locale` para saber en qué día empieza la semana, `Object.groupBy`, una grilla accesible con *roving tabindex* (`role="grid"`), `<dialog>` con `showModal()` y un formulario con `method="dialog"`, `FormData` y `setCustomValidity`, IndexedDB (con Blobs para las fotos) envuelto en promesas, arrastrar y soltar con `DataTransfer`, `@property` y variables CSS para girar la rueda, SVG creado desde JavaScript, y un `.ics` armado como texto y descargado con `Blob` y `URL.createObjectURL`.

## Cómo abrirlo

Abre `index.html` con doble clic. No necesita servidor ni internet.

## Carpetas

- `inicial/`: el punto de partida para seguir la guía.
- `final/`: el proyecto terminado.

## Créditos

- Fotos: Wikimedia Commons, con licencias CC BY, CC BY-SA y CC0 (autores y enlaces en `final/fotos/CREDITOS.md`).
- Fuentes: [Big Shoulders Display](https://github.com/xotypeco/big_shoulders) y [Archivo](https://github.com/Omnibus-Type/Archivo), con licencia SIL Open Font License 1.1 (ver `final/fuentes/OFL.txt`).
