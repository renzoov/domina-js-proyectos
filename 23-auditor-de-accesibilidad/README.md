# 23. Auditor de accesibilidad

![Radiografía, un auditor de accesibilidad: a la izquierda, un blog de viajes con la fecha gris enmarcada en naranja; a la derecha, la misma página en radiografía, con el contorno celeste de cada elemento, las fotos en negativo y nueve manchas naranjas, una por problema; al lado, el informe con los nueve hallazgos y el detalle del contraste de la fecha: 1,96 : 1, cuando necesita 4,5 : 1](captura.png)

Un auditor de accesibilidad que revisa cualquier página. Encuentra las **imágenes sin alt**, el **texto con poco contraste**, los **títulos fuera de orden**, los botones y campos **sin nombre**, los enlaces que dicen «clic aquí» y la página que no dice su idioma. Al lado de la página muestra su **radiografía**: el esqueleto de cajas que recorre, con una mancha que brilla en cada problema. Cada hallazgo trae el código del elemento y cómo arreglarlo, y con un **marcador del navegador** lo usas en cualquier sitio.

- **Nivel:** Avanzado
- **Guía paso a paso:** [domina-js.pages.dev/proyectos/auditor-de-accesibilidad](https://domina-js.pages.dev/proyectos/auditor-de-accesibilidad)
- **Demo:** [pruébalo en el navegador](https://domina-js-proyectos.pages.dev/23-auditor-de-accesibilidad/final/)

## Qué vas a usar

- `TreeWalker` y `NodeFilter` para recorrer la página, entrando en los Shadow DOM abiertos.
- Clases y herencia: cada regla es una clase que extiende `Regla`, y el auditor les pide a todas lo mismo.
- La fórmula de contraste de WCAG, con `getComputedStyle` y un canvas para leer cualquier color.
- Shadow DOM: el panel vive en un shadow root, y los estilos de la página no lo tocan.
- Canvas, `Range.getClientRects` y `ResizeObserver` para dibujar la radiografía.
- `MutationObserver` para revisar de nuevo cuando la página cambia.
- `AbortController` para soltar todos los oyentes de una vez al cerrar, y `localStorage` para recordar lo ignorado.

## Cómo abrirlo

Abre `index.html` con doble clic: no necesita servidor. Es un blog de ejemplo con nueve errores a propósito, y el auditor se abre solo a la derecha. Funciona en Chrome, Edge, Firefox y Safari.

Para usarlo en otras páginas, arrastra el enlace **Radiografía** del pie del blog a tu barra de marcadores. Algunos sitios no dejan cargar código de otro lado (su política de seguridad, CSP): ahí el marcador no hace nada.

## Carpetas

- `inicial/`: el punto de partida para seguir la guía.
- `final/`: el proyecto terminado.

## Créditos

- Fotos del blog de ejemplo: Wikimedia Commons, con licencias Creative Commons (autor y enlace de cada una en `final/fotos/CREDITOS.md`).
- Fuentes: [IBM Plex Sans Condensed e IBM Plex Mono](https://github.com/IBM/plex), con licencia SIL Open Font License 1.1 (ver `final/fuentes/OFL.txt`).
