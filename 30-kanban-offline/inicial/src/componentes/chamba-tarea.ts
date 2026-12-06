// <chamba-tarea>: la tarjeta de una tarea, como un elemento propio del HTML.
// La vista crea una por tarea y le pasa los datos con mostrar(); el componente sabe dibujarse.

import type { Tarea } from '../tipos';

// PASO 3: un componente para cada tarea
// Un Web Component es una clase que extiende HTMLElement; customElements.define le da un nombre
// con guion, y desde ahí <chamba-tarea> funciona como cualquier etiqueta. No usa Shadow DOM: así
// los estilos de estilos.css le llegan. Todo el texto entra con textContent, nunca con innerHTML:
// el título lo escribe la persona (o llega en un archivo importado) y podría traer HTML.

// Tu código va aquí

// FIN PASO 3
