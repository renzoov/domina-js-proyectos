# 18. Editor de Markdown

![Plano, un editor de Markdown en azul de plano: a la izquierda la receta del ceviche en Markdown, con colores; al centro la vista previa con la foto; y a la derecha el árbol del documento dibujado como un plano, con la lista de ingredientes marcada en amarillo y el HTML peligroso tachado en rojo](captura.png)

Un editor de Markdown con **el parser escrito por ti**: lee el documento línea por línea con expresiones regulares, arma su árbol con recursión (una cita dentro de otra cita, una lista dentro de un ítem) y lo muestra en vivo. El árbol se dibuja como un plano: al tocar un nodo se seleccionan sus líneas, y al mover el cursor se marca su nodo. Todo lo que escribes se trata como texto: el HTML pegado y los enlaces `javascript:` **se quitan**, con un aviso que dice por qué (XSS).

Trae tres documentos de ejemplo, guarda los tuyos en el navegador y los exporta a una página HTML.

- **Nivel:** Avanzado
- **Guía paso a paso:** [domina-js.pages.dev/proyectos/editor-markdown](https://domina-js.pages.dev/proyectos/editor-markdown)
- **Demo:** [pruébalo en el navegador](https://domina-js-proyectos.pages.dev/18-editor-markdown/final/)

## Qué vas a usar

Expresiones regulares con grupos y `matchAll`, funciones recursivas que leen, pintan, cuentan y recorren un árbol, `escapar()` y una lista de protocolos permitidos con `new URL` contra el XSS, un `<textarea>` transparente sobre un `<pre>` con colores, `setSelectionRange` y el evento `selectionchange`, `requestAnimationFrame` para no leer en cada tecla, `localStorage` y un Blob para exportar.

## Cómo abrirlo

Abre `index.html` con doble clic: no necesita servidor.

## Carpetas

- `inicial/`: el punto de partida para seguir la guía.
- `final/`: el proyecto terminado.

## Créditos

- Fotos de los documentos de ejemplo: Wikimedia Commons, con licencias Creative Commons (autor y enlace de cada una en `final/fotos/CREDITOS.md`).
- Fuentes: [Chivo y Chivo Mono](https://github.com/Omnibus-Type), con licencia SIL Open Font License 1.1 (ver `final/fuentes/OFL.txt`).
