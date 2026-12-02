# Editor de Markdown: el proyecto terminado

Abre `index.html` con doble clic en tu navegador.

- **Los documentos:** arriba, una pestaña por documento. «Nuevo» crea uno y «Borrar» quita el que está abierto. Se guardan solos en tu navegador (localStorage).
- **El editor:** escribes Markdown a la izquierda, con colores, y la vista previa se actualiza mientras escribes.
- **El árbol:** a la derecha, lo que leyó el parser, dibujado como un plano. Toca un nodo para seleccionar sus líneas; mueve el cursor y el árbol marca dónde estás.
- **La seguridad:** el HTML que pegues y los enlaces `javascript:` no pasan: se quitan, y un aviso dice qué traían de peligroso.
- **Exportar HTML:** descarga el documento como una página web.

En el teléfono se ve un panel a la vez: las pestañas de abajo cambian entre Editar, Vista previa y Árbol.

El código está en `app.js`, ordenado como la guía: cada parte va entre `// PASO n` y `// FIN PASO n`.

Guía paso a paso: https://domina-js.pages.dev/proyectos/editor-markdown
Demo en línea: https://domina-js-proyectos.pages.dev/18-editor-markdown/final/

## Llévalo más lejos

- **Tablas:** las filas con `|` son un lector más, con su expresión regular.
- **Desplazamiento enlazado:** que la vista previa siga al editor mientras bajas, usando las líneas de cada nodo.
- **Atajos:** Ctrl+B y Ctrl+I para envolver la selección en `**` y `*`.
- **Plegar ramas** del árbol, con `<details>`.

Fotos de ejemplo: Wikimedia Commons, créditos en `fotos/CREDITOS.md`.
Fuentes: Chivo y Chivo Mono, con licencia SIL Open Font License 1.1 (`fuentes/OFL.txt`).
